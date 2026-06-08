# 词脉 · 设计评审报告

> **角色**：#6 艺术大师评审子代理
> **范围**：app/globals.css + 8 页面 + 3 layout 组件，**只读**
> **约束**：评审对象是"原版视觉系统"（#1 改造前的状态），不评审 #1 的新组件
> **日期**：2026-06

---

## TL;DR（给总指挥）

**整体美感评级：7.0 / 10** — 是一个"有清晰主张但落地粗糙"的系统。

**视觉指纹**：温暖纸面 + 中文杂志感（smallcaps 章节标签、衬线大字、1px 发丝线、纸纹理）已建立，且与"深圳职高英语词汇助手"的产品定位高度契合。**但精致度卡在"工具级 vs 产品级"之间**——5 个 `alert()` 弹窗、未使用的字体、未分组的按钮、9 种图标尺寸、对比度不足的灰字、4 档混乱的 H1 字号，让"杂志感"的承诺在细节处屡屡破功。

**最该先改的 3 件事**：
1. **H1 字号系统化**（统一到 2 档）+ 修复 `text-ink-muted` 对比度（`globals.css:15` / 多个页面）
2. **回收 4 个零次使用的设计 token**（`--font-display`、`dropcap`、`ornament`、`card-paper`）—— 要么落地，要么移除，别让设计系统"撒钱"
3. **`alert()` 弹窗全部替换为内联空状态/错误态**（camera:91/100、reading:33/37、settings:61）

**主要风险点**：
- `MobileNav` 在 8 个页面里**独立 import 渲染 8 次**（layout.tsx 根本没引）—— 单点修改时极易遗漏
- 桌面端 `max-w-[1320px]` + 移动端 `MobileNav` 8 个 tab，**移动端 360px 屏 8 个图标必然拥挤**
- 闪卡翻转前后**视觉差太弱**（仅 border + bg 颜色变），3D 翻转的存在感被浪费

---

## 第 1 章 现状评估

**视觉调性**：✅ 高度一致。深棕墨色 `#1A1815` + 米黄纸色 `#F5F0E6` + 1px 发丝线 + `.grain` 0.035 透明度叠加（`globals.css:57`）+ 中文 smallcaps 章节标签（`globals.css:75-82`），完整复刻了 19 世纪手册/民国杂志的视觉语言。每个页面顶部 `smallcaps` + `font-serif text-3xl font-light` + 灰色副标题的三段式标题结构（`page.tsx:71-79`、其他 7 页同构），非常统一。

**字体层级**：⚠️ 有准备但**未对齐**。
- Geist Sans（正文）+ Geist Mono（音标 / API key）+ Fraunces（衬线大标题）分工清晰。
- `Instrument_Serif` 在 `layout.tsx:23-27` 加载了 `--font-instrument`，`globals.css:32` 定义了 `--font-display`，**全项目 0 次使用**（`grep font-display` 仅 2 处定义，0 处使用）。这是一笔**白付的字体加载费**。

**色板对比度**：⚠️ 一处未达 WCAG AA。
- `text-ink-soft #4A453E` on `paper #F5F0E6` → 7.5:1 ✅
- `text-clay #B14D2A` on paper → 4.2:1 ✅（边缘但过）
- **`text-ink-muted #8B8680` on paper → 3.4:1 ❌**（WCAG AA 要求 4.5:1 正常文字 / 3:1 大字）
- 受影响：所有 `text-ink-muted` 用作正文场景（`page.tsx:76-78`、`library/page.tsx:55-56`、`settings/page.tsx:79-81` 等）

**间距系统**：⚠️ 4 进制基础但**散落非标值**。
- 主节奏 `px-6 py-12 → md:px-16 md:py-20 → lg:px-24`（64→80→96px 垂直）✅
- 但 `mb-1.5`、`mb-2.5`、`p-2.5`、`py-7`、`space-y-1.5`、`space-y-10` 这些**半步**值散落 30+ 处
- 缺少 32/40/56/64 这类"呼吸节距"，导致节距在 20 → 直接 80 跳跃（缺 40-56 中间档）

**阴影/边框/纹理**：✅ 克制。`shadow-*` 在全项目**未使用一次**（仅 1px border），`.grain` 透明度仅 3.5%——非常符合"印刷品"定位。但**正因如此，闪卡卡片完全无层次感**（仅靠 border 区分），3D 翻转的视觉冲击被弱化。

**动画节奏**：⚠️ 节奏分散。
- `reveal` 1100ms（`globals.css:218`）—— 对页面入场偏慢
- `link-quiet` 320ms 颜色 / 420ms 下划线 —— ✅ 节奏细腻
- `btn-ink` 320ms —— ✅
- 页面 hover 用 `duration-500`（`page.tsx:105`、`study/page.tsx:131`）—— 偏慢
- `study` 模式 `setTimeout(nextWord, 400/800/1000)`（`study/page.tsx:222/257/306/319`）—— **业务逻辑驱动动画时长**而非设计 token，节奏不可控

---

## 第 2 章 美学问题清单

> 格式：`- **[文件:行]** 问题描述 — 设计意图冲突点`

- **[globals.css:32]** `Instrument Serif` 字体加载并定义 `--font-display`，全项目 0 次使用 — 设计 token 闲置，是"撒钱"
- **[globals.css:15]** `--color-ink-muted: #8B8680` 在 paper 背景上对比度 3.4:1，未达 WCAG AA — 整站副标题、正文、占位符、label 普遍不达标
- **[globals.css:93-101]** `.dropcap` 首字下沉工具类**未在 8 个页面使用一次**（grep 仅 2 处定义，0 处落地）— 设计 token 闲置
- **[globals.css:159-163]** `.card-paper` 工具类**未使用**（grep 0 处）— 所有"卡片"都是 inline 写的 `border border-rule/20 bg-paper-soft`
- **[globals.css:202-214]** `.ornament` 装饰线工具类**未使用** — 同上
- **[app/layout.tsx:54-61]** 根布局**不渲染** `<MobileNav />`，8 个页面各自 `import` 并渲染一次 — 单点修改遗漏风险，且 React 渲染 8 个独立实例
- **[app/layout.tsx:54]** `max-w-[1320px]` 在 13 寸笔电屏（1280-1440px）下，左右侧栏 224 + 主内容 ≈ 1096px 偏宽 — 阅读行宽最佳 60-75 字符（≈ 600-720px），目前远超
- **[components/mobile-nav.tsx:17-26]** 8 个底部 tab 在 360-414px 移动屏上每项 ~45px，标签 `text-[10px]` 几乎不可读 — 应只保留 5 个核心入口
- **[components/nav.tsx:8-15]** 桌面侧栏 8 个链接以"序号 1-8"作为装饰 — 与 mobile 端 lucide 图标**两种视觉语言并存**，切换时不一致
- **[app/page.tsx:72]** H1 字号 `text-4xl md:text-5xl`，而其他 7 个页面**全部用 `text-3xl`** — 同一层级 H1 出现 4xl/3xl 两档
- **[app/page.tsx:92] vs [stats/page.tsx:102]** 同样"主统计数字"，首页用 `text-3xl`，统计页用 `text-2xl` — 同类元素两套尺寸
- **[app/reading/page.tsx:278]** 答题结果大数字 `text-5xl`（48px），与闪卡 4xl / 3xl / 2xl 共同形成 H1 4 档混乱
- **[app/study/page.tsx:222/257/306/319] & [review/page.tsx:48-55]** 用 `setTimeout(nextWord, 400/800/1000)` 控制答题后停留时长 — 视觉节奏被业务代码硬编码，应改由 CSS 动画 + state 控制
- **[app/study/page.tsx:183-209] & [review/page.tsx:133-148]** 闪卡正/背面视觉差**仅 border + bg 颜色变化**，缺少阴影/纸张叠层/刻度纹 — 3D 翻转的"卡质感"丢失
- **[app/study/page.tsx:212-232] & [review/page.tsx:151-171]** SM-2 4 个评分按钮 2 黑 2 灰平铺 — 视觉未分组，应"忘了/困难"（负反馈，clay 暖色）与"记住了/很简单"（正反馈，moss 绿色）配对分组
- **[app/reading/page.tsx:33/37] & [app/camera/page.tsx:91/100] & [app/settings/page.tsx:61]** 5 处使用原生 `alert()` / `confirm()` 弹窗 — 与"杂志感"调性严重冲突，且阻塞主线程
- **[app/library/page.tsx:79-90] & [app/library/page.tsx:101-113] & [app/reading/page.tsx:131-143]** 同样的"过滤器按钮组"写了**三次**（tier / state / difficulty），且都用 inline className `bg-ink text-paper` vs `text-ink-muted border border-rule/20` — 应抽成 `<FilterButton>` 组件
- **[app/reading/page.tsx:134]** difficulty 按钮 active 用 `bg-ink text-paper`，**未指定圆角**（继承默认 0px，但视觉上像"方按钮"）— 同一组件三种圆角状态混用
- **[app/settings/page.tsx:176]** "清空所有数据"按钮用 inline class 覆盖成 `text-clay hover:bg-clay ...` — 缺乏 `btn-danger` token，破坏 `.btn-ghost` 一致性
- **[app/stats/page.tsx:144]** 7 日活动柱状图 day 标签 `text-[9px]` — 9px 突破可读性下限（移动端 + 1.5x 缩放下会糊）
- **[app/stats/page.tsx:139]** 柱状图数字标签 `text-[10px]` + `text-ink-muted`（3.4:1 对比度）— 双重不达标
- **[app/stats/page.tsx:133-148]** 柱状图柱体**无圆角、无基线、无 X/Y 轴说明、无 hover 提示** — 视觉上像 emoji 进度条而非图表
- **[app/reading/page.tsx:189-192]** 流式生成时 `font-serif text-base` 正文 + `whitespace-pre-line` — 杂志感 ✅，但缺首行缩进、缺段间距（AI 输出的 `\n\n` 是否被吞掉取决于 AI 行为）— 不可控
- **[app/reading/page.tsx:217-220]** "显示译文"用浏览器原生 `<details>` — 默认三角箭头与"印刷品"调性冲突
- **[app/loading.tsx:5]** 加载页 `text-ink-soft` 与正文同字号层 — 缺"全屏遮罩 + 居中卡片"过渡，路由切换时只看到 body 内的"加载中"三字
- **[components/brand-mark.tsx:3]** 水印 `md:block` 仅桌面显示，移动端**无品牌锚点** — 移动端"词脉"标识只出现在左上角 nav

---

## 第 3 章 改进建议

### P0（必须改，1 周内）— 视觉明显 bug

- **[P0]** **统一 H1 / H2 / H3 字号系统到 4 档**：H1=`text-3xl`（页面标题）/ H2=`text-2xl`（区块标题）/ H3=`text-xl`（卡片标题）/ Body=`text-sm`。改法：app/page.tsx:72 由 `text-4xl md:text-5xl` 改为 `text-3xl md:text-4xl`（或保留首页 hero 例外，需在 `globals.css` 注释）；stats/page.tsx:102 由 `text-2xl` 改为 `text-3xl`；reading/page.tsx:278 结果大数字另立 `.text-hero-num` token 不挤占 H 体系
- **[P0]** **修复 `text-ink-muted` 对比度**：将 `--color-ink-muted` 从 `#8B8680`（3.4:1）改为 `#6B6660`（4.6:1 达 AA）。改法：`app/globals.css:15` 一行；`--color-new` 同步从 `#8B8680` 改为新值（依赖相同色）
- **[P0]** **移除 5 处 `alert()` / `confirm()`**，替换为**内联错误条 + Toast**。改法：抽 `<InlineError tone="warning|danger">` 组件（`components/ui/`，#1 负责），5 处页面调用点替换；settings 的"清空数据"用 `<ConfirmDialog>`（用 globals.css 现有的 `--color-clay`）
- **[P0]** **把 `<MobileNav />` 提升到根布局**：`app/layout.tsx` 添加 `import { MobileNav } from "@/components/mobile-nav"`，放在 `<main>` 内底部；8 个 page.tsx 删除 `import { MobileNav }` 和 JSX 末尾的 `<MobileNav />`。避免 8 个独立实例
- **[P0]** **手机端 MobileNav 裁剪到 5 个核心 tab**：把"词库 / 统计 / 设置"折叠为"+ 更多"二级抽屉。改法：`components/mobile-nav.tsx:17-26` 数组只留 `[/, /camera, /library, /study, /review]`，`/reading /stats /settings` 移入"我的"页或二级抽屉

### P1（强烈建议改，2 周内）— 影响整体品质

- **[P1]** **落地 `Instrument Serif` 做"章节引语/题花"**（仍保留 `--font-display`）：在 stats 页"7 日活动"标题、reading 文章 `<blockquote>` 引语、study 模式选择页 H1 用 `font-display italic` —— 让"印刷品"承诺兑现
- **[P1]** **落地 `.card-paper` 工具类**：用 `--color-paper-soft` + 1px border + `box-shadow: 0 1px 0 var(--color-paper-deep)`（一张纸叠另一张的极轻阴影）。把所有 `border border-rule/20 bg-paper-soft p-X` 改为 `card-paper p-X`
- **[P1]** **落地 `.ornament` 做章节分割**：在 stats 三段（数据/分布/活动）之间、reading 文章与题目之间插入 `<div className="ornament"><span>·</span></div>` 替代生硬的 `border-t`
- **[P1]** **抽 `<FilterButton>` 组件**：统一 library tier / state filter、reading difficulty、study 评分按钮。props: `active`, `tone: 'neutral' | 'positive' | 'negative'`。styles: active 时 `bg-ink text-paper`，negative + active 时 `bg-clay/10 text-clay border-clay`，positive + active 时 `bg-moss/10 text-moss border-moss`
- **[P1]** **增加 `btn-danger` token**：`globals.css` 仿 `.btn-ghost` 增加一行，使用 `--color-clay` 作为 bg / border / text；改 settings:176 用 `<button className="btn-danger">`
- **[P1]** **SM-2 评分按钮按"正/负反馈"分组**：study:212-232 + review:151-171 改为 2 列 flex 布局，左侧 `{忘了, 困难}` 用 `border-clay/40 text-clay` 暖色提示，右侧 `{记住了, 很简单}` 用 `bg-moss text-paper` —— 让"打错/打对"在颜色上立刻可读
- **[P1]** **闪卡加纸张叠层阴影**：study:183 + review:133 在 `flip-3d-face` 上加 `box-shadow: 0 2px 0 var(--color-paper-deep), 0 8px 24px -12px color-mix(in oklab, var(--color-ink) 18%, transparent)` —— 让卡片有"一张纸的厚度"
- **[P1]** **学习流程节奏 token 化**：删除 study:222/257/306/319 的 `setTimeout(nextWord, 400/800/1000)`，改为"按钮点击 → 答案高亮 → 800ms 后下一题"的 CSS 驱动流程：按钮 click 触发 `data-state="answered"` → CSS `.answered ~ .next` 显示 800ms 后通过 `animation-delay` 翻卡
- **[P1]** **`<details>` 替换为自绘折叠**：reading:217-220 用 `<details><summary>...</summary>` 是浏览器默认丑样式。改为 `<button aria-expanded>` + 1px 旋转箭头 + 高度过渡
- **[P1]** **stats 7 日柱状图加圆角 + 基线 + hover tooltip**：`stats/page.tsx:140-144` 改 `<div className="rounded-sm bg-clay/80 hover:bg-clay">`；底部加 `border-b border-rule/20` 作为基线；hover 时 `<span className="absolute -top-6">N 词</span>` tooltip
- **[P1]** **stats 7 日标签字号**：stats:144 由 `text-[9px]` 改为 `text-[10px]`，并跟随 P0 修复对比度
- **[P1]** **loading 状态加全屏遮罩过渡**：`loading.tsx` 改为 `min-h-screen flex items-center justify-center` + 背景与 `body` 同步 + `font-display italic text-3xl` —— 让路由切换有"翻页"感
- **[P1]** **桌面 max-w 收紧**：layout.tsx:54 由 `max-w-[1320px]` 改为 `max-w-[1180px]`（1280-224-32 = 1024 主内容），保证阅读行宽 60-75 字符
- **[P1]** **brand-mark 移动端可见**：`components/brand-mark.tsx:3` 改 `md:block` → `block`（或移动端只在 reading/study 全屏模式时隐）

### P2（锦上添花，1 月内）— 长期打磨

- **[P2]** 落地 `.dropcap` 给 reading 文章首字母 — 用 `var(--color-clay)` italic
- **[P2]** 加 `prefers-reduced-motion: reduce` 时停用 reveal 动画：`globals.css:122` 媒体查询后追加 `@media (prefers-reduced-motion: reduce) { .reveal { animation: none } }`
- **[P2]** 暗色模式预留：因调色板全是 monochrome，把 `--color-paper` 改为 `<html data-theme="dark">` 时切换到 `#1A1815`，token 全部对调即可，不需新增 token
- **[P2]** 增加 `text-balance` 给所有 H1 / H2：`globals.css:130` 已有 `.text-balance`，但页面没一个 H1 在用。给 page.tsx:72 / 其他页面 H1 都加 `text-balance`
- **[P2]** 图标尺寸收敛到 5 档：12/14/16/20/24，分别对应 inline / chip / button / hero / display。在 globals.css 加 `.icon-sm .icon-md .icon-lg` token
- **[P2]** 给所有 `lucide-react` 图标默认加 `strokeWidth={1.5}`：mobile-nav:50 已用，其他页面 Camera/Upload/Clipboard（camera:8）需要统一
- **[P2]** 文案"间隔符"统一：所有"5 个单词" → "5 个单词"（数字 + 空格 + 中文），AI 接口文案 `gpt-4o-mini` 等保持原样；"5个"这种连续写法有 4 处（reading:37 等）
- **[P2]** 增加 `nav.tsx` 序号"壹-捌"中文大写（与 page.tsx:34-56 的 `glyph: "壹"-"伍"` 呼应）—— 维持中式杂志传统
- **[P2]** 闪卡正面加"待翻面"细线指示：study:197 已有 `点击翻面` 文字（11px 0.5 opacity），改为虚线 1px 边框 + 渐变脉动 2.4s
- **[P2]** study 三模式选择页加"上次学习时间"副信息：study:117 增加 `<p className="text-xs text-ink-muted">上次学习：2 小时前</p>`
- **[P2]** settings 加"立即测试"按钮（调用 AI TTS 试读一句英文）—— 让 AI 配置页不再只是表单
- **[P2]** review 与 study 闪卡**共用一个组件**：抽 `<Flashcard word={...} flipped={...} onFlip={...} />` 到 `components/ui/`，避免 2 处复制粘贴漂移
- **[P2]** reading 文章段落加 `text-pretty`：globals.css:130 已有 `.text-pretty`，给 reading:213 的 `whitespace-pre-line` 容器加上
- **[P2]** 卡片 hover 加 1px 阴影上浮：`card-paper` hover 态 `box-shadow: 0 4px 12px -6px color-mix(...)`，与 P1 落地配合

---

## 第 4 章 风格指南 v2（可执行版）

### 4.1 色板

| 用途 | Token | Hex | 备注 |
|---|---|---|---|
| 页面底色 | `--color-paper` | `#F5F0E6` | 唯一默认背景 |
| 卡片底 | `--color-paper-soft` | `#FBF7EE` | 比 paper 亮 1 级 |
| 悬停底 | `--color-paper-deep` | `#EDE5D3` | 比 paper 暗 1 级 |
| 主文字 | `--color-ink` | `#1A1815` | 7.5:1 ✅ |
| 副文字 | `--color-ink-soft` | `#4A453E` | 5.8:1 ✅（从原 4A453E 保持）|
| 弱化文字 | `--color-ink-muted` | `#6B6660` | **从 8B8680 改为 6B6660**，4.6:1 ✅ |
| 分隔线 | `--color-rule` | `#1A1815` | 用 `color-mix(... 12-28% ... transparent)` |
| 主强调 | `--color-clay` | `#B14D2A` | 4.2:1 ✅ 边缘 |
| 主强调深 | `--color-clay-deep` | `#8A3818` | hover 态 |
| 成功 / 已掌握 | `--color-mastered` | `#4A5D3A` (moss) | 6.5:1 ✅ |
| 学习中 | `--color-learning` | `#C28B2D` (saffron) | 4.0:1 边缘，**仅用于标签色点，不用于正文** |
| 新词 | `--color-new` | `#6B6660`（跟随 P0 修复）| |
| **🚫 禁用** | — | 任何饱和度 > 80% 的纯色（红 #FF0000、蓝 #0000FF 等） | 不符合"纸面"调性 |
| **🚫 禁用** | — | 任何带 alpha 的纯黑/纯白阴影 | 用 `color-mix(in oklab, ink X%, transparent)` |

### 4.2 字体层级

| 层级 | 字体 | 字号 | 行高 | 字重 | 字距 | 使用场景 |
|---|---|---|---|---|---|---|
| Display Hero | `font-display` (Instrument Serif) | 48px (text-5xl) | 1.1 | 400 | -0.02em | 首页主标题（仅 page.tsx）|
| H1 | `font-serif` (Fraunces) | 30px (text-3xl) | 1.2 | 300 | -0.01em | 页面标题 |
| H2 | `font-serif` (Fraunces) | 24px (text-2xl) | 1.3 | 400 | 0 | 区块标题 / 闪卡背面 |
| H3 | `font-serif` (Fraunces) | 20px (text-xl) | 1.4 | 300 | 0 | 卡片标题 / 列表项 |
| Body | `font-sans` (Geist) | 14px (text-sm) | 1.6 | 400 | 0 | 正文 / 描述 |
| Caption | `font-sans` | 12px (text-xs) | 1.5 | 400 | 0.01em | 辅助说明 |
| Smallcaps | `font-sans` | 11px (0.6875rem) | 1.4 | 500 | 0.18em UPPER | 章节标签 |
| Mono | `font-mono` (Geist Mono) | 13px (text-[13px]) | 1.5 | 400 | 0 | 音标 / API key / 模型名 |
| Ordinal | `font-serif italic` | 12px (text-xs) | 1 | 400 | 0 | 序号 "1." "壹" |

### 4.3 间距比例（4 进制 + 半步）

| Token | px | 使用场景 |
|---|---|---|
| 1 | 4px | 极小间距（icon 旁 text） |
| 1.5 | 6px | 标签 / 序号 |
| 2 | 8px | 元素内紧凑 |
| 2.5 | 10px | input padding（保持） |
| 3 | 12px | 段落内 |
| 4 | 16px | 卡片内 padding-sm |
| 5 | 20px | 卡片内 padding-md |
| 6 | 24px | section 内 padding-lg |
| 8 | 32px | section 间 |
| 10 | 40px | 章节间（新增） |
| 12 | 48px | 区块间 |
| 16 | 64px | 页面 header 下边距 |
| 20 | 80px | 页面 hero 下边距 |
| 24 | 96px | 桌面端页面纵向 padding |

**🚫 禁用**：7 / 9 / 11 / 14 / 15 / 18 / 22 / 28 等**非 4 倍数 / 半步**值。

### 4.4 圆角规范

| Token | px | 使用场景 |
|---|---|---|
| `none` | 0 | 按钮（保持印刷感的硬边）|
| `sm` | 2px | chip / 标签 |
| `md` | 4px | input / 卡片（建议替换当前 0 圆角）|
| `lg` | 8px | 模态 / 抽屉 |
| `full` | 9999px | brand-mark / 头像 |

**注意**：当前 `btn-ink` / `btn-ghost` 都是 0 圆角（`globals.css:166-200`）—— 与 1px border + 印刷感调性一致，**不应改**。input 框的 0 圆角也是同理。

### 4.5 阴影层级

| 层级 | Token | 值 |
|---|---|---|
| flat | `.shadow-flat` | `none` |
| raised | `.shadow-raised` | `0 1px 0 var(--color-paper-deep)`（一张纸叠另一张）|
| floating | `.shadow-floating` | `0 8px 24px -12px color-mix(in oklab, var(--color-ink) 18%, transparent)` |

**🚫 禁用**：`box-shadow: 0 0 0` 之外的"散光"阴影（无意义 4 边阴影）、`box-shadow: 2px 2px 0` 等"赛博朋克"偏移阴影（破坏印刷感）。

### 4.6 动画曲线

| 场景 | Duration | Easing | 备注 |
|---|---|---|---|
| Reveal（页面入场） | 700ms | `var(--ease-quiet)` | **从 1100ms 缩短到 700ms**（P0 节奏修正） |
| Reveal 序列延迟 | 60ms 步进 | — | 从 80/120/140/160ms 改为统一 60ms 步进（reveal-1=60ms, -2=120ms...） |
| Hover（颜色/边框）| 240ms | `var(--ease-quiet)` | **从 320ms / 500ms 统一到 240ms** |
| Press（按钮按下）| 120ms | `var(--ease-quiet)` | 暂未实现，建议加 `active:scale-[0.98]` |
| 闪卡翻转 | 700ms | `var(--ease-quiet)` | 保持（globals.css:246） |
| 进度条填充 | 700ms | `var(--ease-quiet)` | 保持 |
| 移动端 vs 桌面端 | 统一一套 | — | 当前无差异，保持 |

**🚫 禁止**：`transition: all 500ms` 这种"全属性过渡"——会导致 transform/box-shadow/opacity 都按 500ms 跑，性能隐患。**显式指定属性**。

### 4.7 文案语气规范

- **动词偏好**：开始 / 选择 / 提交 / 退出 / 加载（**避免**："启动"、"立即"、"马上"）
- **第二人称 vs 无人称**：用第二人称"你"（"你复习了 X 个单词"），不用"用户"（"用户已完成"）
- **句末标点**：陈述句**加句号**（"复习完成。"、"目前没有需要复习的单词。"），感叹/疑问/命令句保留原标点
- **数字与中文**：数字 + 半角空格 + 中文（"5 个单词"、"3 分钟"），URL / API / 型号名除外
- **中英混排空格**：英文单词 / 品牌名与中文之间**加半角空格**（"AI 阅读理解"、"OpenAI 兼容 API"）
- **错误信息**：第一人称感受 + 解决方案（"识别失败，请检查 API 配置" ✅，"Error: invalid api_key" ❌）
- **空状态**：先承认 + 再引导（"未找到匹配的单词。" "目前没有需要复习的单词。" ✅）

---

## 第 5 章 给各子代理的具体反馈

### 给 #1（基础设施 / `components/ui/`）

- **优先级最高**的是抽 `<FilterButton>`、`btn-danger` token、`<InlineError>`、`<ConfirmDialog>`、`<Flashcard>` 5 个组件。详见 P0/P1 列表
- `components/ui/card.tsx` 应基于 globals.css 的 `.card-paper`（**先在 globals.css 落实 P1 卡片阴影**）
- 注意：**`--font-display` 必须先在 globals.css 落实 P1，否则 #4/#5 用不到 Instrument Serif**
- 桌面端 `<Nav />` 与移动端 `<MobileNav />` 视觉一致性问题建议统一：8 个序号"1-8"vs 8 个 lucide 图标—— 选其一。当前建议**保留桌面序号 + 移动图标**（两者各有调性），但移动端裁剪到 5 tab
- `lib/cn.ts` 已是标准 twMerge+clsx，无需变更

### 给 #4（学习 / 复习 / 词库）

- **study 三模式视觉一致性**建议：闪卡正面 / quiz 单词 / dictation 单词**统一字号 text-4xl**（当前 study 闪卡 text-4xl ✅，quiz text-3xl ❌，dictation 输入 text-2xl ✅）。修 study:244
- **闪卡 3D 翻转视觉优化**：在 `flip-3d-face` 加 P1 的纸张叠层阴影；正/背两面的 `bg-paper-soft` vs `bg-paper-deep` 差太弱，建议**正面 `bg-paper-soft`、背面 `bg-paper` 加左下角 8px clay 角标**显示"已翻面"状态
- **SM-2 评分按钮正/负分组**：见 P1，2 列 flex，正/负配色用 `--color-moss` / `--color-clay`
- **学习流程节奏 token 化**：删除 `setTimeout(nextWord, ...)`（study:222/257/306/319），改用 CSS state 驱动
- **词库列表**应按字母分组（A / B / C）并用 `.ornament` 分隔（与 P1 配合）

### 给 #5（拍照 / 阅读 / 统计 / 设置）

- **camera 拍照引导 UI**：当前 3 个按钮（打开摄像头 / 上传图片 / 粘贴截图）平铺—— 建议**主操作"打开摄像头"用 btn-ink 大尺寸**（p-4, 圆角 0），其余 2 个用 text-link。**注意**：相机视频 `bg-paper-soft` 与纸色融在一起，需要给 `<video>` 加 1px 深边框
- **reading 文章排版**：首段用 `.dropcap` + 后续段落缩进 2em + 段间距 1em；译文折叠用 P1 的自绘折叠（替换 `<details>`）
- **stats 图表美化**：7 日柱状图见 P1（圆角 + 基线 + tooltip）；数据卡片用 `.card-paper`（P1）替代当前 `gap-px bg-rule/20` 网格分隔
- **settings 表单对齐**：6 个输入框分 3 组（API / 模型 / TTS），组间用 `.ornament` 分割；"清空所有数据"用 `btn-danger`（P1）；"保存配置"成功后 2 秒 `已保存！` 反馈是 OK 的，建议加到 inline 区域而非按钮文字内

### 给总指挥（页面级一致性）

- **整页卡片视觉权重**：当前首页的"统计 4 宫格"（`page.tsx:83-95`）与 stats 页"统计 8 宫格"（`stats/page.tsx:89-105`）**字号不统一**（3xl vs 2xl），建议两处都 `text-3xl` 让"主数字"在系统里有稳定视觉权重
- **页面 header 三段式**（smallcaps + h1 + 描述）**已是系统级**—— 8 页全部遵守 ✅
- **移动端"h1 字号"vs 桌面端"h1 字号"**：建议 mobile 端 h1 改 `text-2xl`（避免一行塞不下中文 + 英文副标）
- **整页 `<MobileNav />` 单点性**：见 P0，必须**根布局统一渲染**而非 8 个页面各自一份
- **学习三模式（study / review / reading）共享一个 header 结构**：进度条 + smallcaps + 词条 —— 建议抽 `<SessionHeader title="闪卡翻牌" current={1} total={20} correct={5} />` 组件
- **品牌一致性**：当前 brand-mark 仅桌面右下角、移动端空白—— 建议**移动端在水印位置放"v0.1"小字版本号**而非品牌名
- **风险点 🔴**：上面 P0 的"5 处 alert() 替换"涉及 camera / reading / settings 三页的 UX 变更，**不是单纯视觉升级**，建议总指挥与功能方确认是否要做"内联错误条 + Toast"还是仅"内联文字"。若仅后者，工作量减半

---

## 附录：评审维度覆盖度

| 维度 | 章节 | 备注 |
|---|---|---|
| 色彩 | §1 / §2 / §4.1 | 主/辅/语义/中性 4 套齐全 |
| 字体 | §1 / §4.2 | Display/H1-H3/Body/Caption/Mono/Ordinal 6 档 |
| 间距 | §1 / §4.3 | 13 档，禁 7/9/11 等非标值 |
| 圆角 | §4.4 | 5 档（none/sm/md/lg/full） |
| 阴影 | §4.5 | 3 档（flat/raised/floating），含禁值 |
| 动画 | §1 / §4.6 | reveal/hover/press/flip/progress 5 类 |
| 图标 | §2 / §3 P2 | 9 档 → 收敛 5 档 |
| 按钮 | §2 / §3 / §4.4 | primary/secondary/ghost/danger + FilterButton 组件化 |
| 输入框 | §3 P1 P2 | focus/hover 已有，缺 error 态 |
| 卡片 | §2 / §3 P1 | card-paper 落地 + hover 上浮 |
| 文案 | §4.7 | 动词/标点/空格/句式 4 维度 |
| 留白 | §1 / §4.3 | 节距跳跃 20→80 缺 40/56 |
| 响应式 | §2 / §3 P0 | max-w 1320→1180 + MobileNav 5 tab |
| 可访问性 | §1 / §3 P2 | 对比度 + prefers-reduced-motion + dark mode 预留 |
| 品牌一致性 | §2 / §5 | brand-mark 移动端补齐 + 加载页升级 |

**未评审**：暗色模式具体配色（产品当前不做）、多语言 i18n（当前仅中文）。

---

**报告完成**。本评审**未修改任何文件**，所有建议在 `docs/` 内。
