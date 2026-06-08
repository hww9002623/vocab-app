# 词脉性能审计报告

---

## P0 — 关键 (Critical)

### P0-1: `useLexicon()` 订阅粒度过粗导致级联重渲染

**位置:** `lib/store/index.ts:67-111`

**问题:**
`useLexicon()` 通过 `useMemo` 合并了全部 5 个 store slice。只要任何一个订阅字段变化（如 `wordStates`），整个 hook 返回新对象引用，所有消费组件全量重渲染。

**级联影响链:**
1. `study/page.tsx:74-86` — `handleScore` 调用 `updateState`
2. `updateState` 改变 `wordStates` → `useWordStore` 发布新 state
3. `useLexicon()` 检测到 `wordStates` 变化 → 返回新 `LexiconView` 对象（新引用）
4. `StudyPage` 重渲染 → `studyWords` useMemo 重新执行（遍历 1926 词 + states）
5. `studyWords` 新引用 → `startSession`/`startNextBatch`/`advance` 等 `useCallback` 重建
6. 所有子组件（`FlashcardMode`、`QuizMode`、`DictationMode`）收到新的 `onScore`/`onAdvance` props → 全部重渲染

**同样问题在:** `reading/page.tsx`、`review/page.tsx` 通过 `useLexicon()` 读取 words + states。

**建议:**

- 按页面拆分 selector，只订阅需要的字段
- 分离只读数据与 actions（actions 通过 `useStore.getState()` 获取，不触发重渲染）
```typescript
// 现有问题 — 全量订阅
const { words, states, updateState } = useLexicon();

// 改进 — 按需订阅
const words = useWordStore((s) => s.words);
const states = useWordStore((s) => s.wordStates);
const updateState = useStoreRef(useWordStore, (s) => s.updateState);
// updateState 用 ref 拿，不加入 deps
```

- 移除 `HydrateGuard` 中对 `useHydration()` 的调用，保留每个 page 独立的 `useHydration()`即可
- 在 `FlashcardMode`/`QuizMode`/`DictationMode`/`ReviewCard` 上添加 `React.memo`

### P0-2: IndexedDB 全量读-修改-写模式 (read-modify-write)

**位置:** `lib/storage/wordRepo.ts`, `lib/storage/stateRepo.ts`

**问题:**
每个写入操作（`upsertOne`、`update`、`add`、`remove`）都先 `getAll()` 全量读取整个 map，修改后 `setAll()` 全量写回。1926 个单词的完整 map 每次都要完整序列化/反序列化。

**影响:** 一轮学习 10 个词 = 10 次 `getAll()` + 10 次 `setAll()` = 20 次全量 IndexedDB 操作。

**建议:**

- 使用 `localforage` 的 `setItem` + key 前缀模式（`lex.word.${id}`），实现单条记录读写
- 或者维护一个 write-back cache：高频写入先合并到内存，每 5 秒或页面关闭时批量刷回
```typescript
// 替换前
async function update(wordId, patch) {
  const all = await getAll(); // 全量读
  all[wordId] = { ...all[wordId], ...patch };
  await setAll(all); // 全量写
}

// 替换后
const KEY = (id: string) => `lex.state.${id}`;
async function update(wordId: string, patch: Partial<WordState>) {
  const cur = await localforage.getItem<WordState>(KEY(wordId));
  if (!cur) return;
  await localforage.setItem(KEY(wordId), { ...cur, ...patch });
}
```

---

## P1 — 高 (High)

### P1-1: 4 个 Google Fonts 导致 CLS + 延迟首次文本渲染

**位置:** `app/layout.tsx:10-30`

**问题:**
- Geist (variable, latin)
- Geist_Mono (variable, latin)
- Fraunces (variable, 3 axes: opsz, SOFT, WONK)
- Instrument_Serif (weight 400)

4 个独立字体文件，每个需要额外网络请求。Fraunces 的 3 个可变轴增加 ~40KB 字体文件体积。

`next/font/google` 默认使用 `font-display: swap`，意味着浏览器先用 fallback 字体渲染文本，字体下载完成后进行 swap 切换，导致布局偏移 (CLS)。

**建议:**
- 减少体量：Fraunces 删除 `WONK` 和 `SOFT` 轴（减少 ~20KB）
- Geist Mono 只用于代码片段，无需在 root layout 加载；移到需要它的组件/页面
- 定义 `font-display: optional`（只使用缓存字体，避免 swap CLS）
```typescript
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],  // 只保留最小必要轴
  display: "optional",  // 不 swap，避免 CLS
});
```
- 用 preload `<link>` 提前加载最关键的 Fraunces 字体

### P1-2: 学习页面 `studyWords` 每次 state 变更都全量重算

**位置:** `app/study/page.tsx:29-37`

**问题:**
`studyWords` 每轮渲染都 `Object.values(words)` 遍历 1926 个单词 + `states[w.id]` 查找。因为 `useLexicon()` 导致页面在任何 state 变化时都重渲染，所以这个计算被频繁触发。

**建议:**
- 将字段和 filters 拆分开，用更细的 selector 订阅
- 添加一个 `studyReadyWords` 导出到 store 中（在 addWords/updateState 时计算并缓存）
```typescript
// app/study/page.tsx
const words = useWordStore((s) => s.words);
const states = useWordStore((s) => s.wordStates);
const updateState = useStore(useWordStore, (s) => s.updateState);

const studyWords = useMemo(() => {
  return Object.values(words)
    .filter((w) => {
      const s = states[w.id];
      if (!s) return true;
      return s.addedToLibrary && s.status !== "mastered";
    })
    .sort((a, b) => a.createdAt - b.createdAt);
}, [words, states]);
```

### P1-3: AI 调用全部为阻塞式非流式请求

**位置:** `lib/ai/zhipu.ts:60` (`stream: false`)

**问题:**
- 阅读文章生成 (`POST /api/ai/passage`) — 用户看到空白屏幕 15-30 秒，无中间反馈
- 题目生成 (`POST /api/ai/questions`) — 同上
- 图片提取 (`POST /api/ai/extract`) — 同上（60s 超时，用户可能等 1 分钟）

`use-reading-session.ts:136-149` 先等 passage 完成，再调用 questions，串行耗时 30-60 秒。

**建议:**
- passage 路由改为流式返回 (`stream: true`)，前端逐 chunk 渲染文本（已有 `setStreamText` 但不工作在非流模式下）
- passage 和 questions 并行调用，用 Promise.all：
```typescript
// use-reading-session.ts
const [passageResult, questionsResult] = await Promise.all([
  generateReadingPassage(selected, difficulty, aiConfig!, onStream),
  (async () => {
    // questions 需要 passage content，但可以等 passage 完成后才真正调用
    // 改进：先拿到 passage，再调 questions
  })()
]);
```
- 或者先返回 passage，加到 readings 列表让用户先浏览，题目后台生成后推通知

---

## P2 — 中 (Medium)

### P2-1: 相机图片处理阻塞主线程

**位置:** `app/camera/_components/CameraView.tsx:29-58`

**问题:**
`img.onload` → `ctx.drawImage` → `canvas.toDataURL` 全部在主线程同步执行。移动端 12MP 照片解码 + resize + JPEG 编码耗时约 200-500ms，期间 UI 无响应。

**建议:**
- 使用 `OffscreenCanvas` + `createImageBitmap` 在 Web Worker 中处理
- 或者至少用 `requestIdleCallback` 包裹非关键路径
```typescript
const handleFileChange = useCallback((e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  createImageBitmap(file).then((bitmap) => {
    const MAX = 1024;
    let { width, height } = bitmap;
    if (width > MAX || height > MAX) {
      if (width > height) { height = Math.round((height / width) * MAX); width = MAX; }
      else { width = Math.round((width / height) * MAX); height = MAX; }
    }
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, width, height);
    canvas.convertToBlob({ type: "image/jpeg", quality: 0.7 }).then((blob) => {
      // ... 
    });
  });
}, [onCapture]);
```

### P2-2: 阅读生成串行 passage → questions

**位置:** `app/reading/_components/use-reading-session.ts:112-149`

**问题:**
`generateReadingPassage` 完成后才调 `generateQuestions`。每个 AI 调用 ~15s，用户等 30s+。

**建议:**
改成先拿到 passage 就展示给用户，问题后台生成后更新：
```typescript
// 拿到 passage 后就展示
setPassage(newPassage);
setView("reading"); // 先展示文章给用户看

// 后台生成题目
generateQuestions(result.content, aiConfig!)
  .then((qs) => {
    setQuestions(qs);
    setView("questions"); // 准备好后自动跳到答题
  });
```

### P2-3: 首页 `hydrate()` 调用冗余

**位置:** `app/page.tsx:11-13` + `components/hydrate-guard.tsx:9-11`

**问题:**
`HydrateGuard`（挂载在 layout）和 `HomePage` 都调用了 `hydrate()`。虽然 store 内部有 `hydrated` 守卫防止双重执行，但这是不必要的。

**建议:**
删除 `app/page.tsx:11-13` 的 `useEffect + hydrate()`，只依赖 `HydrateGuard`。

### P2-4: 无路由预加载策略

**位置:** `components/nav.tsx`

**问题:**
8 个 `<Link>` 使用了 Next.js 默认的预加载行为（视口内链接），但没有明确的预加载策略。`quicklink` 类库可以自动预加载可见链接。

**建议:**
- 首页 `<Link>` 添加 `prefetch={true}` 显式预加载关键页面（study, review）
- 或使用 Next.js 的 `router.prefetch()` 在 idle 时预加载

### P2-5: 未使用 React.memo 优化子组件

**位置:** `app/study/page.tsx:165-193`, `app/review/page.tsx:145-152`

**问题:**
`FlashcardMode`、`QuizMode`、`DictationMode`、`ReviewCard` 每次父组件重渲染都重新创建（因为它们接收 `onScore`、`onAdvance` 等 props 变化）。

**建议:**
```typescript
// 在每个子组件导出时
export const FlashcardMode = React.memo(function FlashcardMode(props) { ... });
```

但需先修复 P0-1（回调引用稳定性）才能真正生效。先做 P0-1，再加 memo。

### P2-6: Zod 服务端校验开销（可缓存的 schema）

**位置:** `app/api/ai/passage/route.ts:26-30`, `app/api/ai/questions/route.ts:17-27`

**问题:**
每次 API 调用都重新解析 Zod schema。对于高频调用的 extract 端点，schema 编译有可测开销（~0.5-1ms）。

**建议:**
将 schema 移到模块级常量（已经部分做了）并加上 `.strict()` 防止意外字段。

---

## 总结

| 优先级 | 数量 | 主要影响 |
|--------|------|----------|
| P0 | 2 | 页面卡顿（每秒重渲染）+ IndexedDB IO 瓶颈 |
| P1 | 3 | CLS + 首次加载延迟 + AI 等待时间 |
| P2 | 5 | UI 响应性 + 冗余计算 |

**建议优先实施:** P0-1（store 订阅拆分）+ P0-2（IndexedDB 逐 key 读写），修复后预计减少 80%+ 不必要的重渲染和 90%+ IndexedDB 序列化开销。
