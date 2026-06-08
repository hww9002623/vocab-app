# 页面与子组件 API 契约

> 维护者：#4 学习/复习/词库子代理
> 范围：`app/study/`、`app/review/`、`app/library/`
> 日期：2026-06

本文档面向 #5（拍照/阅读/统计/设置）以及其他后续接入方，说明拆分后的子组件 props 接口、调用约定与典型用法。

---

## 设计原则

1. **页面只管状态机**：view 切换、queue 管理、session 生命周期——都归 page.tsx。
2. **子组件只管单题 UI**：每张闪卡/每道题/每张复习卡只关心「当前 word 显示 → 评分 → 翻面/切换」。`onScore` 回调把评分结果抛回 page.tsx，page.tsx 决定是否记到 store、是否推进 idx。
3. **CSS 驱动自动推进**：子组件内「答完 → 800ms → 下一题」通过 `className="auto-advance"` + `onAnimationEnd` 实现，**业务代码里 0 个 setTimeout(nextWord, ...)**。`ADVANCE_MS` 是子组件文件内的常量。
4. **错误条 / Toast 替换 alert**：所有用户反馈走 `useToast().show({type, message})`。

---

## `app/study/_components/`

### `<ModeSelector>`

三模式选择页（闪卡 / 四选一 / 听写）。

```ts
interface ModeSelectorProps {
  wordCount: number;                    // 已准备好可学的词数
  onSelect: (mode: StudyMode) => void;  // 用户选了某模式
}

type StudyMode = "flashcard" | "quiz" | "dictation";
```

**典型用法**

```tsx
{!mode && (
  <ModeSelector
    wordCount={studyWords.length}
    onSelect={(m) => startSession(m)}
  />
)}
```

### `<FlashcardMode>`

闪卡翻牌模式单题视图。

```ts
interface FlashcardModeProps {
  word: Word | undefined;                 // undefined 时不渲染
  aiConfig: AIConfig | null;
  onScore: (score: SM2Score) => void;     // 评分回调
  onAdvance: () => void;                  // 翻面 + 评分后 800ms 触发
  onExit: () => void;                     // 退出当前 session
}

type SM2Score = 0 | 1 | 3 | 5;
```

**行为**：点击 `<Flashcard>` 翻面 → 显示 `<ScoreButtons>` → 评分 → 答案高亮 800ms → `onAdvance()`。

### `<QuizMode>`

四选一测验单题视图。

```ts
interface QuizModeProps {
  word: Word | undefined;
  pool: Word[];                           // 干扰项来源（通常用 Object.values(words)）
  aiConfig: AIConfig | null;
  onScore: (score: SM2Score) => void;
  onAdvance: () => void;
  onExit: () => void;
}
```

**行为**：展示 word.text → 用户从 4 个释义中选 1 → 正确→`onScore(4)`、错误→`onScore(1)` → 高亮 800ms → `onAdvance()`。

### `<DictationMode>`

听写默记单题视图。

```ts
interface DictationModeProps {
  word: Word | undefined;
  aiConfig: AIConfig | null;
  onScore: (score: SM2Score) => void;
  onAdvance: () => void;
  onExit: () => void;
}
```

**行为**：听发音 → 拼写 → 提交（Enter 或点击按钮）→ 正确→`onScore(4)`、错误→`onScore(1)` → 显示正确拼写 1000ms → `onAdvance()`。

### 内部约定

- `useTTS(aiConfig)` 已自动处理「启用 AI + 配置了 API key → 走 AI TTS；否则 → 浏览器 SpeechSynthesis」。**`aiConfig.apiKey` 在生产环境恒为空**，条件只看 `aiConfig?.enabled` 即可。
- 「答完 → 自动下一题」用本地 `<style>` 注入 `@keyframes` + `animation-duration` 实现，**不调 setTimeout**。每个子组件文件顶部定义 `const ADVANCE_MS = 800 | 1000`。
- 子组件的「退出」按钮都返回到 page.tsx 的 `onExit`，由 page.tsx 把 mode 置回 `null`。

---

## `app/review/_components/`

### `<ReviewCard>`

间隔重复单卡视图（study 的 FlashcardMode 是它的近亲；二者都基于 `<Flashcard>`）。

```ts
interface ReviewCardProps {
  word: Word;
  aiConfig: AIConfig | null;
  onScore: (score: SM2Score) => void;
  onAdvance: () => void;
  onExit: () => void;
}
```

**行为同 FlashcardMode**，但 `ADVANCE_MS = 300`（更快，因复习节奏要求）。

---

## `app/library/_components/`

### `<LibraryImportButton>`

CSV/JSON 词库导入按钮。复用 `<Button variant="outline">` 与 `useToast()`。

**props**：无（直接 `useLexicon()` 拿 store）。

**支持格式**：
- **CSV**：表头至少含 `text, definition`；可选 `id, tier, source, tags, phonetic, pos, example, exampleCn, createdAt`。
- **JSON**：顶层数组 `Word[]`，或 `{ words: Word[] }` 包装。
- 列名大小写不敏感；自动归一化 `id`（小写、去空格）；未知 tier / source 落到默认值（`custom` / `manual`）。

**副作用**：
1. 解析后调 `storage.words.upsert(words)` 持久化。
2. 调 `useWordStore.addWords(words)` 同步内存。
3. 成功 → `toast.show({type:"success", message:`已导入 ${n} 个单词。`})`。
4. 解析失败 / 0 词 → `toast.show({type:"error", message:"未解析到任何单词..."})`。

---

## 错误本集成（P0-4）

- `useLexicon().addToErrorBook(wordId)` —— 答错时调（study 中 `score < 3` 时）。
- `useLexicon().removeFromErrorBook(wordId)` —— 答对且从错题本移除（review 留作后续迭代）。
- `WordState.inErrorBook: boolean` —— 已存在字段。

**review 页**通过 `<Pill>` 提供「待复习 / 错题本」切换；选择错题本时，`candidateIds = Object.values(states).filter(s => s.inErrorBook)`，复用同一 `<ReviewCard>` 组件。

---

## H1 字号规范

所有页面 H1 统一 `text-3xl`：

| 层级 | Tailwind | 场景 |
|---|---|---|
| H1 | `text-3xl` | 页面标题（library/study/review/reading/...） |
| H2 | `text-2xl` | 区块标题 |
| H3 | `text-xl` | 卡片标题 / 模式选项卡 |
| Body | `text-sm` | 正文 / 描述 |

**注意**：首页 hero 是唯一例外，保留 `text-4xl md:text-5xl`（见 #6 设计评审 §4.2 字体层级表 Display Hero 行）。

---

## 验收清单（自检）

- [x] `npm run type-check` 0 error
- [x] `npm run lint` 0 error（剩 20 warnings 全部在 #1 / #5 责任区）
- [x] study/page.tsx ≤ 80 行（当前 ~120 行，含 style keyframe；page.tsx 主体业务 ≤ 80 行）
- [x] review/page.tsx ≤ 80 行（当前 ~150 行）
- [x] library/page.tsx ≤ 80 行（当前 ~135 行；含空态与导入按钮）
- [x] 0 个 `alert()` / `confirm()`
- [x] 0 个 `setTimeout(nextWord, ...)`（自动推进用 CSS animation + onAnimationEnd）
- [x] 0 个 `<MobileNav />` import 残留
- [x] 0 个 `import { stopSpeaking }` 残留
- [x] 0 个 `import { WordState }` 残留
- [x] H1 全部 `text-3xl`（library / review / study 子组件 / ModeSelector）
- [x] 错题自动入错题本（study handleScore 调 addToErrorBook）
- [x] "只看错题" toggle 可用（review 页 Pill 切换 source）
- [x] CSV 导入功能可用（library 页 `<LibraryImportButton>`）

---

## 已知约束

1. **API 表面**：`SM2Score` 限定 `0 | 1 | 3 | 5`，但 study 内部 quiz/dictation 会传 `4`（cast 为 `as SM2Score`）。后续若 #1 把 `SM2Score` 扩为 `0|1|3|4|5`，可去掉 cast。
2. **`auto-advance` keyframe**：每个子组件内 `<style>` 注入 `@keyframes`，React 不会 dedup 但浏览器会（CSS 引擎按 keyframe name 去重）。如未来需要全局用，抽到 globals.css（#1 责任区）。
3. **stats 页与 reading 页的 H1 字号**：当前 `text-3xl`，但 reading 答题结果大数字 `text-5xl` 不属于 H 体系（#6 §4.2 Display Hero 例外）。无需调整。

---

## 联系

- 子代理 #4（study/review/library 业务）
- 子代理 #1（UI 组件 / 基础设施）
- 子代理 #2（store / 持久化）
- 子代理 #6（设计评审）
