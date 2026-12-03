---
version: 1.2.0
name: 时迹 LifeTrace
description: 轻松活泼欢快的彩色生活手账风个人档案 PWA；温暖米白画布、明快糖果色点缀、饱满圆角卡片、柔和阴影、emoji 作为统一视觉语言。
colors:
  primary: "#FF9A5B"
  primary-focus: "#A8592B"
  primary-soft: "#FFF0E5"
  mint: "#3FC9A8"
  mint-focus: "#1C7D65"
  mint-soft: "#E4F8F1"
  blue: "#417AAD"
  blue-soft: "#E7F2FE"
  coral: "#FF7A95"
  coral-soft: "#FFE9EE"
  lemon: "#FFC93C"
  lemon-focus: "#916A09"
  lemon-soft: "#FFF6DC"
  ink: "#3A3A44"
  ink-2: "#71717E"
  ink-3: "#AFAFBC"
  canvas: "#FFF9F3"
  surface: "#FFFFFF"
  line: "#F0ECE6"
  on-primary: "#FFFFFF"
  doc-backdrop: "#EFEAE3"
  device-frame: "#2b2b31"
  device-frame-edge: "#45454d"
  scrim: "rgba(255,255,255,.96)"
  shadow-warm: "0 8px 24px rgba(120,90,60,.08)"
  shadow-warm-sm: "0 3px 10px rgba(120,90,60,.07)"
  shadow-brand: "0 10px 24px rgba(255,138,110,.30)"
  shadow-device: "0 20px 50px rgba(90,70,50,.18)"
typography:
  fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Microsoft YaHei, sans-serif"
  scale:
    fs-38: 38px      # display-xl 超大展示数字
    fs-32: 32px      # display 报告年份、庆祝数字
    fs-28: 28px      # display-sm
    fs-26: 26px      # hero 页面主标题、进度百分比
    fs-24: 24px      # h2
    fs-21: 21px      # title 作品详情标题
    fs-18: 18px      # subhead 次级强调
    fs-16: 16px      # section 区块标题
    fs-14: 14px      # body-strong 列表主文案、设置项标题
    fs-13: 13px      # body 正文、输入值
    fs-12: 12px      # caption 说明、标签
    fs-11: 11px      # micro 日期、元数据
    fs-10: 10px      # micro-xs 角标
  artScale:
    fs-art-md: 25px   # 分类图标 emoji
    fs-art-lg: 60px   # 报告封面装饰
    fs-art-xl: 76px   # 详情大 emoji
    fs-art-2xl: 82px  # 庆祝奖杯
  roles:
    display: "{typography.scale.fs-32}"
    hero: "{typography.scale.fs-26}"
    title: "{typography.scale.fs-21}"
    section: "{typography.scale.fs-16}"
    body-strong: "{typography.scale.fs-14}"
    body: "{typography.scale.fs-13}"
    caption: "{typography.scale.fs-12}"
    micro: "{typography.scale.fs-11}"
rounded:
  none: 0px
  xs: 6px
  sm: 11px
  md: 14px
  lg: 20px
  xl: 26px
  device: 44px
  pill: 9999px
  circle: 50%
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 22px
  section: 34px
  doc: 44px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: 12px 24px
  button-success:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px 12px
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
    shadow: "{colors.shadow-warm-sm}"
  chip:
    rounded: "{rounded.xs}"
    padding: 2px 7px
    typography: "{typography.micro}"
  tabbar:
    backgroundColor: "{colors.scrim}"
    height: 78px
    activeColor: "{colors.primary-focus}"
---

# 时迹 LifeTrace · DESIGN.md

> 本规范是 UI 设计的**单一事实来源**，由 `时迹-LifeTrace-UI设计稿-v1.0.html` 提炼并反向约束之。依据 PRD v1.4 §9.1 视觉方向与第 17 章情感化设计规范。
> 目标：**简洁、清晰、大方、美观**，轻松活泼欢快、有温度，像一本彩色生活手账 📖。
>
> ✅ **一致性状态（2026-12-01 · v1.1 校准）**：设计稿已完成令牌化改造——正文区 **0 处硬编码颜色 / 0 处裸字号 / 0 处裸圆角**；所有色值、字号、圆角、渐变、阴影均引用 `:root` 令牌。设计稿 `:root` 与本文件 YAML 令牌一一对应。本版补齐了 6 个自引用空值令牌与 14 个被引用未定义令牌，并将字号刻度校准为设计稿实际使用的 13 级正文 + 4 级展示。新增界面必须复用这些令牌，禁止引入刻度之外的字号或圆角。
>
> ✅ **可访问性（2026-12-02 · v1.2 对比度整改）**：为满足 PRD §9.1 与 WCAG AA，正文/标签文字在其背景上对比度 ≥ 4.5:1。本轮加深 `{colors.primary-focus}` / `{colors.mint-focus}` / `{colors.lemon-focus}` / `{colors.ink-2}`、调深 `{colors.blue}`，并将彩底（primary / mint / 渐变封面、筛选 chip 选中态、主按钮 / 成功按钮）文字由白改为 `{colors.ink}`；底部 Tab 激活字色由 `{colors.primary}` 改为 `{colors.primary-focus}`、非激活由 `{colors.ink-3}` 改为 `{colors.ink-2}`。`{colors.ink-3}` 仅保留给占位符 / 禁用态（WCAG 对比度豁免）。实现见 `src/styles/tokens.css`，与本 YAML 一一对应。

## 1. Visual Theme & Atmosphere

- **基调**：轻松 😌、活泼 🐣、欢快 🎉、有温度 🧡。UI 像手账贴纸，圆润柔软、色彩明快但不刺眼。
- **密度**：中等偏疏。首页优先突出"最近发生了什么"与"接下来记什么"，不堆叠图表。
- **emoji 是视觉语言**：用于导航、分类、状态、反馈；**每屏核心区 ≤ 5–7 个**，数字不加 emoji 前缀，警告必须配文字。详见 PRD 17.2。
- **情感化**：空状态有可爱插画 + 温暖文案；成功操作有轻快微动效；尊重 `prefers-reduced-motion`。

## 2. Color Palette & Roles

### Brand & Accent
- **主交互色**（`{colors.primary}` 暖橙）：主按钮、选中 Tab、激活态、进度条（橙变体）。唯一交互主色。
- **主色 focus**（`{colors.primary-focus}`）：主色之上需要更深对比时的按下/强调态。
- **功能色**（非交互，仅作分类/状态语义）：薄荷绿 `{colors.mint}`、天蓝 `{colors.blue}`、珊瑚粉 `{colors.coral}`、柠檬黄 `{colors.lemon}`。各自配 `-soft` 浅色底用于图标容器与标签背景，配 `-focus` 深色字保证浅底上的对比度 ≥ 4.5:1。

### Surface
- **画布**（`{colors.canvas}` 米白）：屏幕主背景，温暖不冷硬。
- **次级表面**（`{colors.surface}` 纯白）：卡片、输入、导航容器。
- **桌面展示底**（`{colors.doc-backdrop}`）：仅设计稿页面外的展示背景，**不进入产品 UI**。
- **分隔线**（`{colors.line}`）：列表分隔、卡片描边、统计栏竖线。

### Text
- **墨色**（`{colors.ink}`）：标题与正文；同时是所有**彩底上的文字色**（primary / mint / 渐变封面等），不使用白字。
- **次要**（`{colors.ink-2}`，已校准至在 canvas / surface 上 ≥ 4.5:1）：说明、副标题、非激活 Tab 文字。
- **占位**（`{colors.ink-3}`，仅占位符 / 禁用态，WCAG 对比度豁免）：输入占位符、禁用项。

### Contrast（对比度）
- 正文与标签文字在其背景上对比度 **≥ 4.5:1**（WCAG AA），对应 PRD §9.1 铁律。
- **浅底**（`-soft` / canvas / surface）：文字用对应 `-focus` 深字或 `{colors.ink}`；禁止用 `{colors.ink-3}` 承载正文。
- **彩底**（`{colors.primary}` / `{colors.mint}` / 渐变封面 / 选中 chip）：文字一律用 `{colors.ink}`，不使用白字（白字在糖果色底上对比度仅 ~2:1，不达标）。
- `{colors.ink-3}` 仅用于占位符与禁用态，不用于可读正文。

> 🔴 铁律：产品界面内**不得**出现孤立十六进制色值，一律通过令牌引用；`#FFFFFF` 与 `#fff` 视为同一令牌 `{colors.on-primary}`，禁止混写。
> 🔴 铁律：新增任何文字与背景的组合，须先验证对比度 ≥ 4.5:1（装饰性图形 / 带 `aria-label` 的 emoji 除外）。

## 3. Typography Rules

### Font Family
- **全平台统一系统栈**：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`。不引入外部字体，符合第一阶段零外部依赖约束。

### Hierarchy（正文 13 级 + 展示 4 级，与 UI 设计稿 `:root` 一一对应）

正文刻度（业务文字只用这一组，通过 `--fs-*` 变量引用）：

| Token | Size | 角色 | 典型用途 |
|---|---|---|---|
| `--fs-38` | 38px | display-xl | 庆祝大数字 |
| `--fs-32` | 32px | display | 报告年份、超大展示 |
| `--fs-28` | 28px | display-sm | 次级大标题 |
| `--fs-26` | 26px | hero | 页面主标题、年度进度百分比 |
| `--fs-24` | 24px | h2 | 分区大标题 |
| `--fs-21` | 21px | title | 作品详情标题、次级页标题 |
| `--fs-18` | 18px | subhead | 次级强调 |
| `--fs-16` | 16px | section | 区块标题（关键事件/我的目标） |
| `--fs-14` | 14px | body-strong | 列表主文案、设置项标题 |
| `--fs-13` | 13px | body | 正文、输入值 |
| `--fs-12` | 12px | caption | 说明、标签、辅助文字 |
| `--fs-11` | 11px | micro | 日期、元数据、占位 |
| `--fs-10` | 10px | micro-xs | 角标 |

展示刻度（仅插画/emoji/装饰专用，不用于文字排版）：`--fs-art-md 25px`（分类图标）、`--fs-art-lg 60px`（报告封面装饰）、`--fs-art-xl 76px`（详情大 emoji）、`--fs-art-2xl 82px`（庆祝奖杯）。

> 🔴 铁律：业务文字字号**只从正文 13 级中选取**，禁止 `11.5px / 12.5px / 14.5px` 等中间值扩散。正文强调用 `--fs-14 (14px)`，不再是散落的字面量。展示级 `--fs-art-*` 仅用于 emoji/插画装饰，不得用于正文。
>
> 📌 版本说明：v1.0 曾声明"8 级字号（含 13.5px body-strong）"，与设计稿实际令牌不符；v1.1 校准为设计稿真实使用的 13 级正文 + 4 级展示刻度，`body-strong` 更正为 14px。二者现已完全一致。

## 4. Component Stylings

### Buttons
- **`button-primary`**（主操作：保存、生成报告）：背景 `{colors.primary}`，文字 `{colors.ink}`，圆角 `{rounded.pill}`，`12px 24px`。按下态 `transform: scale(.96)`。
- **`button-success`**（快捷"今天完成"）：背景 `{colors.mint}`，文字 `{colors.ink}`，圆角 `{rounded.md}`，`8px 12px`。
- **图标按钮**（返回/更多）：`38×38px`，圆角 `{rounded.sm}`，白底 + `{colors.shadow-warm-sm}`。触控目标实际可点击区 ≥ 44×44px。

### Cards
- 背景 `{colors.surface}`，圆角 `{rounded.lg}`(20px)，`padding: {spacing.lg}`，阴影 `{colors.shadow-warm-sm}`。
- **Hero 卡**（年度进度、个人中心）：渐变 `linear-gradient(135deg, {colors.primary}, {colors.coral})`，圆角 `{rounded.lg}`，阴影 `{colors.shadow-brand}`，装饰圆用 `rgba(255,255,255,.12)`。
- **报告封面**：渐变 `linear-gradient(135deg, {colors.mint}, {colors.blue})`，同圆角与阴影规范。
- 小卡/列表项：圆角 `{rounded.md}`(14px)。图标容器：`rounded.sm`(11px)，尺寸 38–50px。

### Chips & Badges
- **筛选 chip**：`{rounded.pill}`，选中态 `{colors.primary}` + `{colors.ink}` 字；未选中白底 + 柔阴影。
- **状态 chip**（即将到期/逾期）：`{rounded.xs}`(6px)，浅色底 + 对应 `-focus` 深字，如 `{colors.lemon-soft}` + `{colors.lemon-focus}`。

### Inputs
- 白底、`{rounded.sm}`、`12px 14px` 内边距、`{colors.shadow-warm-sm}`、字号 `{typography.body}`；占位用 `{colors.ink-3}`。

### Tab Bar
- 高 78px，背景 `{colors.scrim}` + 毛玻璃，顶边 1px `{colors.line}`。
- 5 个 Tab（🏠🗂️⏰📊👤）：非激活图标 `grayscale(.5) opacity(.6)`、字 `{colors.ink-2}`；激活图标原色 + `{colors.primary-focus}` 字 + `font-weight:700`。底部门禁横条 `{colors.ink}`。

### Delight & Motion（情感化组件与动效）
- **EmojiBadge**（`src/emotion`）：语义 emoji 必带 `aria-label`，纯装饰 emoji 加 `aria-hidden`；emoji 与中文标签集中映射在 `src/emotion/emoji-map.ts`，同一语义全应用同一 emoji（PRD 17.2.2）。
- **StarRating**：激活星 `{colors.lemon-focus}`，未激活星 `{colors.line}`（装饰图形，整体由外层 `aria-label="评分 X / Y"` 提供文本替代，不依赖颜色单独传达信息）。
- **DelightToast**：顶部轻提示，`{colors.mint-soft}` 底 + `{colors.mint-focus}` 字，`lifetrace-toast-in` 320ms 进入，`pointer-events: none`，仅作非阻塞正向反馈。
- **CelebrationBurst / completion-sparkle**：目标达成 / 100% 进度的撒花与星星动效，`lifetrace-confetti-fall` 1400ms、`lifetrace-sparkle` 500–700ms。
- **插画体系**（`Illustration`，`src/components/delight/Illustration.tsx`）：本地内联 SVG（无外部图床），统一 120×120 viewBox、令牌填色，变体含 `empty` / `no-result` / `goal-celebration` / `backup-success` / `storage-low` / `report-cover` / `mascot`；空状态配温暖文案 + 新增入口三件套，`mascot` 用于「我的」页关于区块；插画可带 `lifetrace-float` 3s 呼吸浮动。
- **动效铁律**：时长 200–500ms（庆祝类 ≤ 1400ms），缓动 `ease-out`；动效关键帧集中在 `src/styles/delight.css`，必须尊重 `prefers-reduced-motion`（降低动态偏好的用户关闭非必要动效）。

## 5. Layout Principles

- **间距基准**：8px。结构间距取 `{spacing.md}`(12) / `{spacing.lg}`(16) / `{spacing.xl}`(22)，区块间 `{spacing.section}`(34)，文档级 `{spacing.doc}`(44)。
- **栅格**：手机 Frame 固定 390×844；页面左右 gutter 22px；两列栅格用 `1fr 1fr` + 12px gap；快捷入口四等分 + 10px gap。
- **留白哲学**：卡片之间留呼吸感，信息分组靠"区块标题 + 统一间距"而非分割线堆砌。

## 6. Depth & Elevation

| Level | Treatment | Use |
|---|---|---|
| Flat | 无阴影 | 屏幕背景、分隔线 |
| Soft | `{colors.shadow-warm-sm}` | 所有卡片、输入、列表项 |
| Medium | `{colors.shadow-warm}` | 设计系统面板、文档头部标签 |
| Brand | `{colors.shadow-brand}` | 渐变 Hero 卡、主按钮、FAB |
| Device | `{colors.shadow-device}` | 手机外框（仅设计稿展示，非产品 UI） |

> 阴影统一为暖色调 `rgba(120,90,60,...)` 或品牌色 `rgba(255,138,110,...)`，禁止**灰色** `rgba(0,0,0,...)` 阴影进入产品卡片。

## 7. Do's and Don'ts

### Do
- ✅ 颜色/字号/圆角/阴影一律引用令牌；新增语义色先在 YAML 建 token。
- ✅ 浅色底上用 `-focus` 深色字（如柠檬底用 `{colors.lemon-focus}`）保证对比度。
- ✅ 同一语义全应用同一 emoji（PRD 17.2.2 映射表），语义 emoji 加 `aria-label`，装饰 emoji 加 `aria-hidden`。
- ✅ 空状态 = 可爱插画 + 温暖文案 + 新增入口三件套。

### Don't
- ❌ 不要散写十六进制色值，不要 `#fff` 与 `#FFFFFF` 混用。
- ❌ 不要用 11.5/12.5/14.5 等中间字号，不要出现正文 13 级刻度之外的字号；展示级 `--fs-art-*` 不得用于正文。
- ❌ 不要引入第二套圆角数值（如 13px/15px）——只用 `none/xs/sm/md/lg/xl/device/pill/circle`。
- ❌ 不要用灰黑阴影、不要让 emoji 淹没正文、不要给数字加 emoji 前缀。
- ❌ 不要引入外部 CDN / 图床 / 字体，第一阶段零外部依赖。

## 8. Responsive Behavior

### Breakpoints
| Name | Width | Key Changes |
|---|---|---|
| Phone（主目标） | 390px 基准，≤ 430px | 底部 5 Tab、单列卡片、表单纵向排列 |
| Small Phone | ≤ 360px | chips/typetabs 横向可滚动，Hero 数字缩至 32px |
| Desktop | ≥ 768px | 设计稿并排展示 Frame；产品内统计/报告可用更宽布局，内容锁宽 1200px |

### Touch Targets
- 最小 44×44px。快捷入口图标 44px、Tab 图标 22px 但整体可点击区 60px 宽、图标按钮容器 38px 需扩大点击热区至 44px。

### Safe Area
- iPhone 刘海：顶部状态栏 50px + 灵动岛占位；底部 Home Indicator 区域 78px Tab Bar 内预留 7px 横条空间。

## 9. Agent Prompt Guide

- 取色速查：主色 `{colors.primary}`、墨色 `{colors.ink}`、画布 `{colors.canvas}`、卡片 `{colors.surface}`、浅分割 `{colors.line}`。
- 直接可用提示词：「按 DESIGN.md 令牌生成一个活动卡片：白底 `{colors.surface}`、20px 圆角 `{rounded.lg}`、阴影 `{colors.shadow-warm-sm}`、标题用 `{typography.section}`、状态标签用 `{colors.lemon-soft}` 底 + `{colors.lemon-focus}` 字。」
- 情感化要求：emoji 走 PRD 17.2.2 映射表集中管理；空状态配本地 SVG 插画；微动效 200–500ms 且尊重 `prefers-reduced-motion`。
- 一致性检查：改动前应比对 `时迹-LifeTrace-UI设计稿-v1.0.html` 的设计系统面板，确保新页面复用相同令牌与组件形态。
