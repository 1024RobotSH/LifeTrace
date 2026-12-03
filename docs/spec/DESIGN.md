---
version: 3.0.0
name: 时迹 LifeTrace
status: MANDATORY
description: 时迹 LifeTrace 视觉规范唯一事实来源。所有数值为确定值，无"建议/可选/范围"。vibe coding 必须逐字复制本文件 tokens 代码块，不得自行发挥。
---

# 时迹 LifeTrace · DESIGN.md V3.0 🔒 强制版（术语统一 · 五份基准文档）

> ## 🔴 强制声明（先读这一段）
>
> **本文件是「时迹 LifeTrace」一切界面视觉的唯一事实来源（Single Source of Truth）。**
>
> - ✅ **确定性**：本文件给出的字体、颜色、字号、字重、圆角、间距、阴影、渐变**全部是唯一确定值**。不存在"建议 / 可选 / 可按 / 大约 / 范围取值"。
> - ✅ **强制复制**：vibe coding 或任何 AI 编码代理在写第一行界面代码前，**必须把本文 §A 的 CSS 代码块逐字复制**到 `src/styles/tokens.css`，一个字符都不要改。
> - ✅ **禁止发挥**：不得新增色值、不得替换字体、不得自造字号、不得调圆角、不得改用其他阴影。**任何界面里出现的视觉数值，都必须来自本文或本文定义的令牌。**
> - ✅ **冲突裁决**：本文件 > Prompt 描述 > PRD 描述 > UI 设计稿截图。若代码与截图不一致，以本文为准。
> - ✅ **验收**：TC-56 逐项校验令牌一致性与硬编码清零；不通过即视为未完成。
>
> 📌 v2.0 相对 v1.1 的关键变化：**字体/颜色从"描述 + token 引用"改为"精确值 + 唯一用途"**；修正了 v1.1 中"白字配亮色仅 2:1、不达 WCAG"的错误，改用**深墨字配明快色底**（实测 5.4–7.9:1）。
>
> 📌 **v2.1 相对 v2.0 的关键变化**：① 基准画布改为 **iPhone 16（393×852pt @3x）**，状态栏 54pt、底部安全区 34pt；② 新增**统一屏幕边距 `--gutter: 22px`**——**任何界面元素都不得两端顶死**，屏幕内所有横向内容左右必须留 ≥22px；③ 修复 `.kv`（键值行）、`.tip`、`.sel-row` 等组件贴边缺陷。**这是强制铁律，见 §8.1。**
>
> 📌 **v2.2 相对 v2.1 的关键变化（本版重点）**：① **消除令牌双源**——UI 设计稿的 `:root` 已与本文 §A **逐字同构**，设计稿中 6 个旧别名（`--cream`/`--paper`/`--r`/`--r-s`/`--pill`/`--circle`）全部迁移到 §A 标准名，重复的 `--ink-2` 定义已删除，`--grad-cover-dark` 真冲突已按本文值修正；② **§7 组件规格从 15 项扩充到 60 项**，其中 45 个关键结构组件**逐项给出尺寸/padding/圆角/配色/字号**（§7.2），vibe coding 不再需要"看图猜"；③ 修正 3 处浅底文字配对偏差，全部回到 §2.2 唯一配对表。
>
> 📌 **V3.0 相对 v2.2 的关键变化（本版重点）**：① 五份基准文档版本号统一为 **V3.0**；② 新增 **§16 术语统一表**——所有名词术语、核心词汇、Tab 名、组件名的**唯一裁决依据**，消除「唯一/唯一事实来源」「关键事件 vs 事件」「年度考核 vs 年度」等历史混用；③ 产品名统一为「时迹 LifeTrace」；④ 画布统一表述 `393×852pt`（CSS `px` / @3x 物理 `1179×2556px`）。**业务规则、数据模型、48 屏流程与 TC-01~TC-58 不变。**
>
> 🔤 **名词术语有疑问？先查 §16 术语统一表。** 本文与 UI 设计稿 / Prompt 的用词不一致时，以 §16 为准；§16 未收录的，以本文正文为准。
>
> 🔴 **截图与样式的裁决规则（v2.2 明确）**：UI 设计稿 HTML **仅供视觉参照**（看组件形态、间距气质、插画氛围），**不是样式代码来源**。唯一样式来源是本文 §A → `src/styles/tokens.css` + §7 组件规格。两者出现任何不一致，**一律以本文为准**，不得"照截图还原"。

---

## A. 令牌总表（唯一合法取值 · 逐字复制到 tokens.css）🔑

**这是本规范最核心的一段。整块复制，不要改任何一个值。**

```css
/* =============================================================
   时迹 LifeTrace · Design Tokens V3.0（术语统一 · 五份基准文档）
   来源：DESIGN.md V3.0（唯一事实来源）· 禁止修改任何取值
   ============================================================= */
:root {
  /* ---------- 1. 字体族（唯一） ---------- */
  --font-family: "PingFang SC", sans-serif;

  /* ---------- 2. 字重（唯一 5 档） ---------- */
  --fw-regular: 400;    /* 正文、说明、次要文字 */
  --fw-medium: 500;     /* 输入值、列表副文案 */
  --fw-semi: 600;       /* 按钮、chip、Tab 激活、列表主文案 */
  --fw-bold: 700;       /* 区块标题、卡片标题、普通数字 */
  --fw-extra: 800;      /* 页面主标题、Hero 大数字、报告年份、庆祝数字 */

  /* ---------- 3. 字号（正文 13 级） ---------- */
  --fs-38: 38px;  --fs-32: 32px;  --fs-28: 28px;  --fs-26: 26px;
  --fs-24: 24px;  --fs-21: 21px;  --fs-18: 18px;  --fs-16: 16px;
  --fs-14: 14px;  --fs-13: 13px;  --fs-12: 12px;  --fs-11: 11px;
  --fs-10: 10px;

  /* ---------- 4. 展示字号（仅 emoji / 插画装饰，禁用于文字） ---------- */
  --fs-art-md: 25px;   --fs-art-lg: 60px;
  --fs-art-xl: 76px;   --fs-art-2xl: 82px;

  /* ---------- 5. 明快主色（填充色；其上文字必须用 --ink-deep） ---------- */
  --orange: #FF9A5B;   /* 暖橙 🧡 主色 */
  --mint:   #3FC9A8;   /* 薄荷绿 💚 */
  --blue:   #5AA9F0;   /* 天蓝 💙 */
  --coral:  #FF7A95;   /* 珊瑚粉 🌸 */
  --lemon:  #FFC93C;   /* 柠檬黄 💛 */

  /* ---------- 6. 深色变体（按下态 / 深墨字之外的强调） ---------- */
  --orange-d: #F07F3E;
  --mint-d:   #28B18F;
  --lemon-d:  #B8860B;

  /* ---------- 7. 浅色底（标签 / 图标容器背景） ---------- */
  --orange-l: #FFF0E5;
  --mint-l:   #E4F8F1;
  --blue-l:   #E7F2FE;
  --coral-l:  #FFE9EE;
  --lemon-l:  #FFF6DC;

  /* ---------- 8. 浅底专用深字（对比度 ≥5.2:1，唯一配对） ---------- */
  --orange-ink: #A8480E;  /* 配 --orange-l */
  --mint-ink:   #126B57;  /* 配 --mint-l */
  --blue-ink:   #1B5FA8;  /* 配 --blue-l */
  --coral-ink:  #B22545;  /* 配 --coral-l */
  --lemon-ink:  #7A5A00;  /* 配 --lemon-l */

  /* ---------- 9. 中性色 ---------- */
  --canvas:   #FFF9F3;  /* 米白画布 🧈 */
  --surface:  #FFFFFF;  /* 纯白卡片 */
  --ink:      #3A3A44;  /* 正文墨色（10.75:1） */
  --ink-2:    #6B6B78;  /* 次要文字（5.02:1，已修正） */
  --ink-3:    #AFAFBC;  /* 占位 / 非激活（仅装饰性文字） */
  --ink-deep: #1F1F27;  /* 明快彩色底上的唯一文字色（6.5–10.6:1） */
  --line:     #F0ECE6;  /* 分隔线 */

  /* ---------- 10. 圆角（唯一 9 档） ---------- */
  --r-none: 0px;   --r-xs: 6px;   --r-sm: 11px;  --r-md: 14px;
  --r-lg: 20px;    --r-xl: 26px;  --r-device: 44px;
  --r-pill: 9999px; --r-circle: 50%;

  /* ---------- 11. 间距（唯一 7 档） ---------- */
  --sp-xs: 4px;  --sp-sm: 8px;  --sp-md: 12px; --sp-lg: 16px;
  --sp-xl: 22px; --sp-section: 34px; --sp-doc: 44px;

  /* ---------- 11b. 屏幕安全边距（V3.0 强制 · 禁止顶死） ---------- */
  --gutter: 22px;        /* 屏幕内容左右统一边距：所有横向内容两侧必须留 22px，不得贴边/顶死 */
  --status-h: 54px;      /* iPhone 16 状态栏/灵动岛高度 */
  --safe-bottom: 34px;   /* iPhone 16 底部 Home Indicator 安全区 */

  /* ---------- 12. 阴影（唯一 7 档，全部暖色/品牌色，无灰黑） ---------- */
  --shadow-flat:   none;
  --shadow-s:      0 3px 10px rgba(120,90,60,0.07);
  --shadow:        0 8px 24px rgba(120,90,60,0.08);
  --shadow-brand:  0 10px 24px rgba(255,138,110,0.30);
  --shadow-device: 0 20px 50px rgba(90,70,50,0.18);
  --shadow-cool:   0 10px 24px rgba(90,140,190,0.28);
  --shadow-trophy: 0 6px 14px rgba(200,138,30,0.35);

  /* ---------- 13. 渐变（唯一 6 组，禁止另写 linear-gradient） ---------- */
  --grad-warm:       linear-gradient(135deg, #FFA66D, #FF7A95);
  --grad-cool:       linear-gradient(135deg, #7FD8C4, #5AA9F0);
  --grad-warm-solid: linear-gradient(135deg, #FF9A5B, #FF7A95);
  --grad-cover-dark: linear-gradient(135deg, #5F5F6B, #3A3A44);
  --grad-cover-warm: linear-gradient(135deg, #FF9A5B, #FF7A95);
  --grad-cover-mint: linear-gradient(135deg, #3FC9A8, #5AA9F0);

  /* ---------- 14. 叠层 / 插图专用（非业务色） ---------- */
  --scrim: rgba(255,255,255,0.96);
  --on-primary: #FFFFFF;       /* 仅用于 --grad-cover-dark 深色封面之上的文字 */
  --on-primary-12: rgba(255,255,255,0.12);
  --on-primary-22: rgba(255,255,255,0.22);
  --on-primary-28: rgba(255,255,255,0.28);
  --stars-off: #E4E0D8;
  --doc-bg: #EFEAE3;           /* 仅设计稿展示背景，不进产品 UI */
  --frame: #2B2B31;            /* 仅设计稿手机外框 */
  --frame-edge: #45454D;       /* 仅设计稿手机外框 */
  --rule: #DCD5CB;             /* 仅设计稿标尺 */
  --neutral-l: #EFEAF6;
  --art-eye: #5A4A2A; --art-mouth: #5A4A2A; --art-cheek: #FFC9C9;
  --art-page-line: #C98A1E; --art-page-rule: #D8CFC0;
  --shadow-emoji: 0 3px 6px rgba(120,90,60,0.18); /* 仅供 filter:drop-shadow 的 emoji 装饰阴影，不计入 §12 业务阴影 7 档 */

  /* ---------- 15. 动效时长（唯一 4 档） ---------- */
  --dur-fast: 160ms;   /* Tab 切换、chip 选中 */
  --dur-base: 240ms;   /* 按钮、卡片、输入框 */
  --dur-celebrate: 420ms; /* 庆祝、目标达成 */
  --dur-slow: 600ms;   /* 进度环填充 */
}
```

---

## 1. 字体 Typography 🔤

### 1.1 字体族（唯一）

| 项目 | 唯一值 | 说明 |
|---|---|---|
| `font-family` | `"PingFang SC", sans-serif` | 正文、数字、按钮、标题**全部**使用这一个值。`sans-serif` 是唯一允许的兜底，不得添加 `-apple-system`、`BlinkMacSystemFont`、`Microsoft YaHei` 等其他候选。 |
| 字体数量 | 1 | 只用一个字体族，禁止引入第二字体（含数字字体）。 |
| 外部字体 | 禁止 | 不加载任何 CDN / 在线字体。字体族字符串逐字使用。 |

> 🔴 **铁律**：全应用只有上面这一条 `font-family` 字符串。AI 不得"为了更好看"换成别的字体、不得加候选、不得给数字单独设字体。

### 1.2 字重（唯一 5 档，每档用途固定）

| Token | 值 | 唯一用途 |
|---|---|---|
| `--fw-regular` | 400 | 正文、说明文字、次要文字、列表副文案 |
| `--fw-medium` | 500 | 输入值、次要强调 |
| `--fw-semi` | 600 | 按钮文字、chip 文字、Tab 激活态、列表主文案 |
| `--fw-bold` | 700 | 区块标题、卡片标题、统计数字 |
| `--fw-extra` | 800 | **所有标题类文字**：页面主标题、二级页标题、区块标题、弹窗标题、个人名、Hero 大数字、统计数字、报告年份、庆祝数字 |

> 🔴 **铁律**：禁止出现 300、900、`bold`、`bolder` 等其它字重写法。凡是"标题"或"大数字"一律用 `--fw-extra`（800）；正文/说明用 `--fw-regular`（400）。设计稿中 18 处 `font-weight:800` 均符合此规则，不得改动。

### 1.3 字号（正文 13 级 + 展示 4 级，用途唯一）

| Token | 字号 | 行高 | 字间距 | 唯一用途 |
|---|---|---|---|---|
| `--fs-38` | 38px | 1.1 | 0 | 庆祝页大数字 |
| `--fs-32` | 32px | 1.2 | 0.5px | 年度报告年份、超大展示 |
| `--fs-28` | 28px | 1.2 | 0.5px | 文档页主标题（设计稿展示用） |
| `--fs-26` | 26px | 1.2 | 0.3px | 页面主标题、年度进度百分比 |
| `--fs-24` | 24px | 1.25 | 0 | 次级标题、统计数字 |
| `--fs-21` | 21px | 1.3 | 0 | 作品详情标题、次级页标题 |
| `--fs-18` | 18px | 1.4 | 0 | 次级强调、副标题 |
| `--fs-16` | 16px | 1.4 | 0 | 区块标题、个人名 |
| `--fs-14` | 14px | 1.5 | 0 | 列表主文案、设置项标题、按钮 |
| `--fs-13` | 13px | 1.5 | 0 | 正文、输入值 |
| `--fs-12` | 12px | 1.5 | 0 | 说明、标签、辅助文字 |
| `--fs-11` | 11px | 1.45 | 0 | 日期、元数据 |
| `--fs-10` | 10px | 1.4 | 0 | 角标、chip |

展示级（**仅 emoji / 插画装饰，禁止用于任何文字**）：`--fs-art-md 25px`、`--fs-art-lg 60px`、`--fs-art-xl 76px`、`--fs-art-2xl 82px`。

> 🔴 **铁律**：业务文字字号**只能**从正文 13 级里选，禁止 `11.5 / 12.5 / 13.5 / 14.5px` 等中间值，禁止展示级字号用于文字。

---

## 2. 颜色 Color Palette 🎨

### 2.1 颜色使用铁律（最重要的一节）

本规范把颜色按**用途**严格分工，每个颜色只有一个正确用法：

| 颜色类别 | Token | 精确值 | **唯一**用途 | 其上文字**必须**用 |
|---|---|---|---|---|
| 明快主色 | `--orange` | `#FF9A5B` | 主按钮底、选中 Tab、激活态、进度条 | `--ink-deep` `#1F1F27` |
| 明快功能色 | `--mint` | `#3FC9A8` | "今天完成"按钮、成功语义 | `--ink-deep` `#1F1F27` |
| 明快功能色 | `--blue` | `#5AA9F0` | 旅行分类、冷色点缀 | `--ink-deep` `#1F1F27` |
| 明快强调色 | `--coral` | `#FF7A95` | 警告强调、庆祝点缀 | `--ink-deep` `#1F1F27` |
| 明快强调色 | `--lemon` | `#FFC93C` | 高亮、星星、即将到期强调 | `--ink-deep` `#1F1F27` |

> 🔴 **铁律 1**：明快色（`#FF9A5B / #3FC9A8 / #5AA9F0 / #FF7A95 / #FFC93C`）**只能当背景/填充**，其上文字**只能**用 `--ink-deep`（`#1F1F27`）。**禁止**在这些颜色上写白字——白字对比度仅 1.9–2.5:1，不达标。
>
> 🔴 **铁律 2**：白字 `#FFFFFF` **只允许**出现在 `--grad-cover-dark`（`#5F5F6B → #3A3A44`）深色封面之上（6.2:1 达标）。其它任何地方不得用白字配彩色/浅色底。

### 2.2 浅底深字配对（唯一，实测对比度）

| 场景 | 底色 Token + 值 | 文字 Token + 值 | 对比度 |
|---|---|---|---|
| 影音标签 | `--orange-l` `#FFF0E5` | `--orange-ink` `#A8480E` | 5.24:1 ✅ |
| 知识标签 | `--mint-l` `#E4F8F1` | `--mint-ink` `#126B57` | 5.82:1 ✅ |
| 旅行标签 | `--blue-l` `#E7F2FE` | `--blue-ink` `#1B5FA8` | 5.70:1 ✅ |
| 逾期 chip | `--coral-l` `#FFE9EE` | `--coral-ink` `#B22545` | 5.59:1 ✅ |
| 即将到期 chip | `--lemon-l` `#FFF6DC` | `--lemon-ink` `#7A5A00` | 5.92:1 ✅ |

> 🔴 **铁律**：浅底必须配表中**对应的**深字，不得交叉混用（例如柠檬底不得用薄荷深字）。

### 2.3 中性色与文字

| Token | 值 | 唯一用途 | 对比度（米白画布 `#FFF9F3` 上） |
|---|---|---|---|
| `--canvas` | `#FFF9F3` | 屏幕主背景 | — |
| `--surface` | `#FFFFFF` | 卡片、输入、Tab 容器 | — |
| `--ink` | `#3A3A44` | 标题、正文 | 10.75:1 ✅ |
| `--ink-2` | `#6B6B78` | 说明、副标题、次要文字 | 5.02:1 ✅ |
| `--ink-3` | `#AFAFBC` | 占位符、非激活标签（装饰性，不作正文） | 不校验 |
| `--ink-deep` | `#1F1F27` | **明快彩色底上的唯一文字色** | 6.5–10.6:1 ✅ |
| `--line` | `#F0ECE6` | 分隔线、卡片描边 | — |

> 📌 v2.0 修正：`--ink-2` 从 `#7C7C8A`（3.94:1 不达标）改为 `#6B6B78`（5.02:1 达标）。

### 2.4 渐变（唯一 6 组，禁止另写）

| Token | 精确值 | 唯一用途 | 文字色 |
|---|---|---|---|
| `--grad-warm` | `linear-gradient(135deg, #FFA66D, #FF7A95)` | 首页年度进度 Hero 卡、个人卡 | `--ink-deep` |
| `--grad-warm-solid` | `linear-gradient(135deg, #FF9A5B, #FF7A95)` | 品牌 Logo 块 | `--ink-deep` |
| `--grad-cool` | `linear-gradient(135deg, #7FD8C4, #5AA9F0)` | 年度报告封面 | `--ink-deep` |
| `--grad-cover-dark` | `linear-gradient(135deg, #5F5F6B, #3A3A44)` | 深色作品封面 | `--on-primary` 白字（6.2:1） |
| `--grad-cover-warm` | `linear-gradient(135deg, #FF9A5B, #FF7A95)` | 暖色作品封面 | `--ink-deep` |
| `--grad-cover-mint` | `linear-gradient(135deg, #3FC9A8, #5AA9F0)` | 冷色作品封面 | `--ink-deep` |

> 🔴 **铁律**：禁止在组件里手写 `linear-gradient(...)` 字面量；一律引用上述 6 个令牌。

---

## 3. 圆角 Rounded 📐

唯一 9 档，用途固定：

| Token | 值 | 用途 |
|---|---|---|
| `--r-none` | 0px | 分割线、图片满铺 |
| `--r-xs` | 6px | 状态 chip、小标签 |
| `--r-sm` | 11px | 图标容器、输入框、图标按钮 |
| `--r-md` | 14px | 小卡、列表项、二级按钮 |
| `--r-lg` | 20px | 主卡片、Hero 卡、弹窗 |
| `--r-xl` | 26px | 大面板、报告纸 |
| `--r-device` | 44px | 手机外框（仅设计稿） |
| `--r-pill` | 9999px | 主按钮、筛选 chip、进度条 |
| `--r-circle` | 50% | 头像、圆点、进度环 |

> 🔴 禁止出现 8/10/12/13/15/18/24px 等表外圆角。

---

## 4. 间距 Spacing 📏

唯一 7 档，8px 基准：

| Token | 值 | 用途 |
|---|---|---|
| `--sp-xs` | 4px | 图标与文字微间距 |
| `--sp-sm` | 8px | 紧凑元素间距、chip 间距 |
| `--sp-md` | 12px | 卡片内元素间距、两列 gap |
| `--sp-lg` | 16px | 卡片内边距、列表项间距 |
| `--sp-xl` | 22px | 页面左右 gutter |
| `--sp-section` | 34px | 区块之间 |
| `--sp-doc` | 44px | 文档级留白 |

### 4.1 屏幕安全边距 `--gutter`（v2.1 强制）🔴

| Token | 值 | 用途（唯一） |
|---|---|---|
| `--gutter` | 22px | **屏幕内所有横向内容的左右边距**。等价于 `--sp-xl`，但语义独立：任何直接放在 `.screen` 内、横向铺满的组件（卡片、列表行、键值行、表单、提示条、Tab 栏内容），其左右必须留 ≥ `--gutter`（22px）间隙。 |

> 🔴 **铁律（禁止顶死）**：**任何界面元素都不得左右两端直接顶到屏幕边缘。** 横向铺满的内容必须用 `padding:0 var(--gutter)` 或 `margin:0 var(--gutter)` 留白。唯一允许满铺（左右 0）的元素：作品详情大封面图、底部渐变遮罩、Snackbar/Toast 蒙层、弹窗遮罩——且这些之上若有文字/按钮，仍需内缩 `--gutter`。
>
> 🔴 **反面案例（v2.0 真实缺陷）**：`.kv{ padding:11px 0 }` 导致「数据来源」「图片附件」贴边被裁切。v2.1 已改为 `padding:11px var(--gutter)`。禁止再出现水平 padding/margin 为 0 的正文列表行。

---

## 5. 阴影 Elevation 🌫️

唯一 7 档，用途固定：

| Token | 值 | 用途 |
|---|---|---|
| `--shadow-flat` | none | 屏幕背景、分隔线 |
| `--shadow-s` | `0 3px 10px rgba(120,90,60,0.07)` | 小卡、chip、输入框 |
| `--shadow` | `0 8px 24px rgba(120,90,60,0.08)` | 主卡片、列表项 |
| `--shadow-brand` | `0 10px 24px rgba(255,138,110,0.30)` | 渐变 Hero、主按钮、FAB |
| `--shadow-cool` | `0 10px 24px rgba(90,140,190,0.28)` | 冷色封面 |
| `--shadow-trophy` | `0 6px 14px rgba(200,138,30,0.35)` | 庆祝奖杯 |
| `--shadow-device` | `0 20px 50px rgba(90,70,50,0.18)` | 设计稿手机外框 |

> 🔴 禁止灰色/黑色阴影 `rgba(0,0,0,…)`。

---

## 6. 动效 Motion ✨

唯一 4 档时长，全部尊重 `prefers-reduced-motion`：

| Token | 时长 | 用途 |
|---|---|---|
| `--dur-fast` | 160ms | Tab 切换、chip 选中 |
| `--dur-base` | 240ms | 按钮、卡片、输入框、弹窗 |
| `--dur-celebrate` | 420ms | 庆祝动效、目标达成 |
| `--dur-slow` | 600ms | 进度环填充 |

> 🔴 禁止出现 180/200/250/300/350/500ms 等表外时长。缓动曲线统一 `ease`。

---

## 7. 组件规格 Components 🧩

每个组件的**全部**属性都是确定值，逐字实现。**样式代码唯一来源是本表与 §A 令牌；UI 设计稿 HTML 仅作视觉参照，不得据其截图反推样式值。**

### 7.1 通用基础组件（15 项）

| 组件 | 规格 |
|---|---|
| **主按钮** | 背景 `--orange` / 文字 `--ink-deep` / 字重 `--fw-semi` / 字号 `--fs-14` / 圆角 `--r-pill` / padding `12px 24px` / 阴影 `--shadow-brand` / 按下 `scale(0.96)` |
| **成功按钮** | 背景 `--mint` / 文字 `--ink-deep` / 字重 `--fw-semi` / 字号 `--fs-14` / 圆角 `--r-md` / padding `8px 12px` |
| **图标按钮** | 尺寸 `38×38px` / 圆角 `--r-sm` / 背景 `--surface` / 阴影 `--shadow-s` / 可点击热区 ≥ `44×44px` |
| **主卡片** | 背景 `--surface` / 圆角 `--r-lg` / padding `--sp-lg` / 阴影 `--shadow` |
| **Hero 卡** | 背景 `--grad-warm` / 文字 `--ink-deep` / 圆角 `--r-lg` / 阴影 `--shadow-brand` / 装饰圆 `--on-primary-12` |
| **小卡/列表项** | 背景 `--surface` / 圆角 `--r-md` / 阴影 `--shadow-s` / 图标容器 `--r-sm` `40×40px` |
| **筛选 chip** | 圆角 `--r-pill` / padding `6px 13px` / 字号 `--fs-12` / 选中：背景 `--orange` + 文字 `--ink-deep` + 字重 `--fw-semi`；未选中：背景 `--surface` + 阴影 `--shadow-s` |
| **状态 chip** | 圆角 `--r-xs` / padding `2px 7px` / 字号 `--fs-10` / 字重 `--fw-semi` / 配色严格按 §2.2 配对表 |
| **输入框** | 背景 `--surface` / 圆角 `--r-sm` / padding `12px 14px` / 字号 `--fs-13` / 阴影 `--shadow-s` / 占位 `--ink-3` |
| **键值行 kv** | padding `11px var(--gutter)` / 底边 `1px --line` / 左键 `--ink-2` `flex:0 0 auto` + 不换行 / 右键 `--fw-bold` 右对齐 + `min-width:0` + 超长省略号。**左右必须有 `--gutter`（22px）边距，严禁 `padding:11px 0` 贴边。** |
| **提示文字 tip** | margin `12px var(--gutter) 0` / 居中 / 字号 `--fs-11` / 色 `--ink-3`。禁止贴边。 |
| **设置选择器行 sel-row** | 直接放在 screen 内时 `margin:0 var(--gutter) 12px`；在 `.form`（已有 `--gutter`）内时用默认 `margin-bottom:12px`。 |
| **Tab Bar** | 高 `56px + --safe-bottom`（= `90px`）/ 背景 `--scrim` + 毛玻璃 / 顶边 `1px --line` / 非激活图标 `grayscale(0.5) opacity(0.6)`、文字 `--ink-3` / 激活：图标原色 + 文字 `--orange` + 字重 `--fw-semi` / 5 个 Tab / Home Indicator 位于底部安全区内 |
| **空状态插画** | 本地内联 SVG / 配色用 `--art-*` 令牌 / 尺寸 `--fs-art-lg` / 配温暖文案 + 新增入口 |
| **弹窗** | 圆角 `--r-lg` / 背景 `--surface` / 阴影 `--shadow` / 遮罩 `rgba(58,58,68,0.42)`（唯一允许的中性遮罩，v2.2 与设计稿统一）/ 时长 `--dur-base` |

### 7.2 关键结构组件（45 项 · v2.2 全规格）

下表 45 个组件覆盖 UI 设计稿 v2.2 的全部关键结构。每项均为确定值，未写明者继承父级。**所有横向边距必须用 `var(--gutter)`，禁止硬编码 22px**；与 §7.1 重复者以本节结构值为准、语义仍见 §7.1。

| # | 组件（class） | 确定规格 |
|---|---|---|
| 1 | 状态栏 `.statusbar` | 高 `var(--status-h)`（54px）/ `padding:0 28px` / `flex-shrink:0` / `position:relative;z-index:5` / 字号 `--fs-14` / 字重 `--fw-semi` / 色 `--ink`；状态图标组 `gap:6px`、`--fs-12` |
| 2 | 灵动岛 `.notch` | `126×37px` / `top:11px` 水平居中 / 背景 `--frame` / 圆角 `--r-pill` / `z-index:6`；**禁止刘海造型** |
| 3 | 屏幕内容区 `.screen` | `flex:1` / `overflow:hidden` / `position:relative`；其内部所有横向内容必须 `margin:0 var(--gutter)` 或 `padding:0 var(--gutter)`（§8.1 R1–R6） |
| 4 | Home Indicator `.home-ind` | `120×5px` / `bottom:7px` 水平居中 / 圆角 `--r-pill` / 背景 `--ink` / `opacity:0.85` / 位于 `--safe-bottom`（34px）安全区内 |
| 5 | 二级页头 `.sub-header` | `padding:6px var(--gutter) 12px` / flex `gap:12px` / 底边 `1px var(--line)`；返回键 `.bk` `34×34px` 圆 `--surface` `--shadow-s` `--fs-18`；标题 `--fs-18` `--fw-extra`；操作文字 `--fs-12` `--fw-semi` `--orange-ink` |
| 6 | 区块标题 `.blk` | `margin:16px var(--gutter) 8px` / 字号 `--fs-12` / 色 `--ink-2` / 字重 `--fw-bold` / `letter-spacing:0.3px` / flex 两端对齐 |
| 7 | 设置项 `.setitem` | 背景 `--surface` / 圆角 `--r-md` / `padding:13px 14px` / `gap:12px` / `--shadow-s` / 底部间距 `9px`；图标 `38×38px` `--r-sm` `--fs-18`；标题 `--fs-14` `--fw-semi`；说明 `--fs-11` `--ink-3` |
| 8 | 目标 Hero 卡 `.goal-hero` | `margin:14px var(--gutter) 0` / `padding:18px` / 背景 `--grad-warm` / 文字 `--ink-deep` / 圆角 `--r-lg` / `--shadow-brand` / `overflow:hidden`；装饰圆 `120×120px` `--on-primary-12`；百分比 `--fs-38` `--fw-extra`；标签 `--fs-13` `opacity:0.92` |
| 9 | 快捷入口 `.quick` | 4 等分 grid / `gap:10px` / `padding:0 var(--gutter)`；单项 `--surface` `--r-md` `padding:13px 4px 10px` `--shadow-s` 居中；图标 `44×44px` `--r-md` `--fs-21`；文字 `--fs-12` `--ink-2` |
| 10 | 分类栅格 `.catgrid` | `padding:0 var(--gutter)` / 2 列 grid / `gap:12px`；大卡 `span 2` `--r-lg` `padding:16px` `gap:14px` `--shadow-s`；半卡 `span 1` `--r-lg` `padding:15px` `--shadow-s` |
| 11 | 媒体记录行 `.mrow` | `padding:12px var(--gutter)` / flex `gap:12px`；封面 `52×70px` `--r-sm` `--fs-26` `flex-shrink:0`；标题 `--fs-14` `--fw-bold`；副文案 `--fs-12` `--ink-2` |
| 12 | 时间线容器 `.timeline` | `padding:6px var(--gutter)`；竖向排列，节点见 #13 |
| 13 | 时间线节点 `.tl-item` | flex `gap:12px` / `padding-bottom:16px` / `position:relative`；竖线 `left:9px;top:20px;bottom:0;width:2px` 背景 `--line`，末项隐藏；圆点 `20×20px` `--r-circle` 背景 `--mint` / 色 `--ink-deep` / `--fs-10` / `z-index:1` |
| 14 | 庆祝页 `.celebrate` | 全屏 flex 居中 / 背景 `radial-gradient(circle at 50% 35%, var(--lemon-l), var(--canvas) 70%)` / `overflow:hidden`；奖杯 `--fs-art-2xl` + `--shadow-trophy`；标题 `--fs-24` `--fw-extra` `--orange-ink`；说明 `--fs-13` `--ink-2` |
| 15 | Toast 提示 `.toast` | `bottom:110px` 水平居中 / 背景 `rgba(58,58,68,0.92)` / 文字 `--on-primary` / 圆角 `--r-pill` / `padding:11px 20px` / `--fs-12` `--fw-semi` / `--shadow-device` / `z-index:30` / `white-space:nowrap`；成功态背景 `--mint-d` |
| 16 | 警告框 `.warn-box` | `margin:0 var(--gutter) 12px` / 背景 `--lemon-l` / 圆角 `--r-sm` / `padding:12px 14px` / `--fs-12` / 文字 `--lemon-ink`（§2.2 唯一配对，**禁止 `--lemon-d`**）/ `line-height:1.6`；错误态背景 `--coral-l` + 文字 `--coral-ink` |
| 17 | 照片九宫格 `.photo-grid` | `padding:0 var(--gutter)` / 3 列 grid / `gap:9px`；单元格 `aspect-ratio:1` `--r-sm` 背景 `--grad-cool` `--fs-26`；添加位背景 `--canvas`、虚线 `1.5px var(--line)`、色 `--ink-3` `--fs-24` |
| 18 | 表单字段 `.field` | `margin-bottom:14px`；label `display:block` `--fs-12` `--ink-2` `--fw-semi` `margin-bottom:6px`；输入框见 §7.1，占位 `--ink-3` |
| 19 | 保存按钮 `.save-btn` | `margin:6px var(--gutter)` / 背景 `--grad-warm-solid` / 文字 `--ink-deep` / 圆角 `--r-md` / `padding:15px` 居中 / `--fs-14` `--fw-bold` / `--shadow-brand` |
| 20 | 表单容器 `.form` | `padding:0 var(--gutter)`；内部 `.sel-row` 用默认 `margin-bottom:12px`，不再重复加边距 |
| 21 | 类型页签 `.typetabs` | `padding:0 var(--gutter)` / flex `gap:8px` / `overflow:hidden` / `margin-bottom:16px`；单项 `padding:7px 14px` `--r-sm` 背景 `--surface` `--shadow-s` `--fs-12` `white-space:nowrap`；选中 `--orange` 底 + `--ink-deep` 字 + `--fw-semi` |
| 22 | 徽标 `.badge` | `--fs-11` / `padding:5px 11px` / 圆角 `--r-pill` / 字重 `--fw-semi` / 配色按 §2.2 唯一配对表 |
| 23 | 开关 `.switch` | `44×25px` / 圆角 `--r-pill` / 背景 `--line` / `flex-shrink:0` / `position:relative`；滑块 `19×19px` `--r-circle` 背景 `--surface` `--shadow-s` `top:3px;left:3px`，过渡 `--dur-fast`；开启态背景 `--mint`、滑块 `left:22px`；触控热区 ≥ `44×44px` |
| 24 | 进度环 `.ring` | `104×104px` `--r-circle` / 背景 `conic-gradient(var(--mint) 0 N%, var(--line) N% 100%)`；内圆 `78×78px` `--r-circle` 背景 `--surface`；中心数字 `--fs-24` `--fw-extra` / `margin:0 auto 12px`；填充动效 `--dur-slow` |
| 25 | 年度报告纸 `.paper-preview` | `margin:8px var(--gutter)` / 背景 `--surface` / 圆角 `--r-md` / 阴影 `--shadow` / `padding:20px` / `min-height:340px` / 边框 `1px var(--line)`；年份 `--fs-26` `--fw-extra` `letter-spacing:2px` 居中；副标题 `--fs-11` `--ink-2`；分隔线 `1px var(--line)` |
| 26 | 文件卡 `.file-card` | `margin:0 var(--gutter) 10px` / 背景 `--surface` / 圆角 `--r-md` / `--shadow-s` / `padding:14px` / flex `gap:12px`；图标位 `42×42px` `--r-sm` 背景 `--blue-l` `--fs-21`；标题 `--fs-13` `--fw-bold`；说明 `--fs-11` `--ink-2` |
| 27 | 可删标签 `.tag-del` | `inline-flex` `gap:7px` / 背景 `--mint-l` / 文字 `--mint-ink` / 圆角 `--r-pill` / `padding:7px 12px` / `--fs-12` `--fw-semi` / `margin:0 8px 8px 0`；删除图标 `opacity:0.7` |
| 28 | 危险按钮 `.danger-btn` | `margin:10px var(--gutter)` / 背景 `--coral-l` / 文字 `--coral-ink` / 圆角 `--r-md` / `padding:14px` 居中 / `--fs-13` `--fw-bold` |
| 29 | 年度网格 `.year-grid` | `padding:0 var(--gutter)` / 2 列 grid / `gap:10px`；单项背景 `--surface` `--r-md` `padding:15px` 居中 `--shadow-s` `--fs-14` `--fw-bold`；选中 `--grad-warm-solid` 底 + `--ink-deep` 字 |
| 30 | 详情大封面 `.detail-cover` | 高 `230px` / 背景 `--grad-cover-dark` / 文字 `--on-primary` / flex 居中 / **唯一允许左右满铺**；大 emoji `--fs-art-xl` + `filter:drop-shadow(var(--shadow-emoji))`；返回键 `top:56px;left:var(--gutter)` `34×34px` `--r-circle` 背景 `--on-primary-22` |
| 31 | 统计栅格 `.statgrid` | `padding:0 var(--gutter)` / 2 列 grid / `gap:11px`；单项 `--surface` `--r-md` `padding:13px 14px` `--shadow-s`；图标 `--fs-18`；数字 `--fs-24` `--fw-extra` `margin-top:4px;line-height:1`；标签 `--fs-11` `--ink-2` |
| 32 | 我的 Hero 卡 `.profile-hero` | `margin:2px var(--gutter) 6px` / `padding:16px` / flex `gap:14px` / 背景 `--grad-warm` / 文字 `--ink-deep` / 圆角 `--r-lg` / `--shadow-brand` / `overflow:hidden`；装饰圆 `100×100px` `--on-primary-12`；头像 `56×56px` `--r-circle` 背景 `--on-primary-28` `--fs-28`；昵称 `--fs-16` `--fw-extra` |
| 33 | 我的统计条 `.profile-stats` | `margin:0 var(--gutter) 6px` / 背景 `--surface` / 圆角 `--r-md` / `padding:12px 0` / `--shadow-s` / flex 均分；子格 `flex:1;text-align:center` 右分隔线 `1px var(--line)`（末格无）；数字 `--fs-18` `--fw-extra`；标签 `--fs-11` `--ink-2` |
| 34 | 年度报告封面 `.report-cover` | `margin:6px var(--gutter) 0` / 高 `150px` / 背景 `--grad-cool` / 文字 `--ink-deep` / 圆角 `--r-lg` / `--shadow-cool` / `overflow:hidden` 竖向居中；年份 `--fs-32` `--fw-extra` `letter-spacing:2px`；副标题 `--fs-13` `opacity:0.92`；装饰 emoji `--fs-art-lg` `opacity:0.25` 右下 |
| 35 | 信息流行 `.feed` | `padding:0 var(--gutter)`；行 flex `gap:12px` `padding:11px 0` 底边 `1px var(--line)`（末行无）；图标 `38×38px` `--r-sm` `--fs-18` `flex-shrink:0`；主文案 `--fs-13` `--fw-semi`；副文案 `--fs-11` `--ink-2` |
| 36 | 搜索框 `.search` | `margin:0 var(--gutter) 4px` / 背景 `--surface` / 圆角 `--r-sm` / `padding:11px 14px` / flex `gap:9px` / `--shadow-s` / 占位色 `--ink-3` / `--fs-13` |
| 37 | 设置分组 `.setgroup` | `padding:0 var(--gutter)` / `margin-bottom:18px`；组标题 `--fs-12` `--ink-3` `--fw-semi` `padding:0 6px 7px` |
| 38 | 弹窗遮罩 `.dialog-wrap` | `position:absolute;inset:0` / 背景 `rgba(58,58,68,0.42)` / flex 居中 / `padding:24px` / `z-index:20`；唯一允许满铺，其内文字/按钮仍需内缩 |
| 39 | 弹出层页头 `.sheet-head` | `padding:8px var(--gutter) 12px` / `text-align:center` / `position:relative`；标题 `--fs-18` `--fw-extra`；关闭键 `left:var(--gutter);top:6px` `34×34px` `--r-circle` 背景 `--surface` `--shadow-s` `--fs-16` `--ink-2` |
| 40 | 列表项 `.lrow` | 背景 `--surface` / 圆角 `--r-md` / `--shadow-s` / `padding:13px 14px` / `margin:0 var(--gutter) 9px` / flex `gap:12px`；图标 `40×40px` `--r-sm` `--fs-18`；主文案 `--fs-13` `--fw-bold`；副文案 `--fs-11` `--ink-2` |
| 41 | 键值行 `.kv` | `padding:11px var(--gutter)` / 底边 `1px var(--line)`（末行无）/ `gap:12px` / `--fs-12`；左键 `--ink-2` `flex:0 0 auto;white-space:nowrap`；右键 `--fw-bold` `text-align:right;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`。**严禁 `padding:11px 0` 贴边** |
| 42 | 状态 chip `.chip` | `--fs-10` `--fw-semi` / `padding:2px 7px` / 圆角 `--r-xs` / 配色严格按 §2.2；快捷入口图标变体 `64×52px` `--r-md` `--shadow-s` |
| 43 | Tab Bar `.tabbar` | `position:absolute;bottom:0;left:0;right:0` / 高 `56px + var(--safe-bottom)`（90px）/ 背景 `--scrim` + `backdrop-filter:blur(10px)` / 顶边 `1px var(--line)` / `padding-top:8px` / flex `space-around` / `z-index:5`；非激活图标 `grayscale(0.5) opacity(0.6)` + 文字 `--ink-3`，激活图标原色 + 文字 `--orange` + `--fw-semi`；5 个 Tab |
| 44 | 空状态 `.empty` | 全屏 flex 居中 / `padding:0 40px` / `text-align:center`；插画 `170×150px` `margin-bottom:20px`（内联 SVG、`--art-*` 令牌）；标题 `--fs-16` `--fw-bold`；说明 `--fs-12` `--ink-2` `margin-top:8px;line-height:1.7` |
| 45 | 弹窗 `.dialog` | 背景 `--surface` / 圆角 `--r-lg` / `padding:22px 20px` / `width:100%` / `--shadow-device` / 居中；图标 `--fs-32` `margin-bottom:8px`；标题 `--fs-16` `--fw-extra`；说明 `--fs-12` `--ink-2`；按钮区 `gap:10px`、`margin-top:18px`；动效 `--dur-base` |

---

## 8. 布局 Layout 📱

### 8.0 基准设备：iPhone 16（v2.1 确定）

| 项目 | 确定值 |
|---|---|
| 基准机型 | **iPhone 16**（6.1 英寸） |
| 逻辑画布（pt / CSS px） | `393×852pt`（CSS `px`；@3x `1179×2556px`） |
| 物理分辨率 | `1179×2556px`（@3x） |
| 状态栏 / 灵动岛高度 | `--status-h` = `54px`（灵动岛药丸 `126×37px` 居中） |
| 底部 Home Indicator 安全区 | `--safe-bottom` = `34px` |
| 页面左右 gutter | `--gutter`（22px） |
| 两列栅格 | `1fr 1fr` + `--sp-md`（12px）gap |
| 快捷入口 | 四等分 + 10px gap（唯一固定值） |
| 卡片间距 | `--sp-lg`（16px） |
| 区块间距 | `--sp-section`（34px） |
| 断点 | Phone 基准 `≤430px`；小屏 `≤360px`（chips 横向滚动、Hero 数字降为 `--fs-32`）；桌面 `≥768px`（内容锁宽 `1200px`） |
| 触控热区 | 最小 `44×44px` |
| 底部 Tab Bar | 高 `56px + --safe-bottom`（90px），内容区 56px + 安全区 34px，Home Indicator 居中于安全区 |
| CSS 安全区适配 | 使用 `env(safe-area-inset-top/right/bottom/left)`；PWA `viewport-fit=cover`。横向 padding 取 `max(var(--gutter), env(safe-area-inset-left/right))` |

### 8.1 🔴 禁止顶死铁律（v2.1 核心，强制验收）

**问题定义**：界面元素（尤其是列表行、键值行、卡片、表单）的横向内容直接顶到屏幕左右边缘、无留白，或文字被边缘裁切——称为"顶死"。这是缺陷，禁止出现。

**强制规则**：

| # | 规则 | 实现 |
|---|---|---|
| R1 | 所有横向铺满的屏幕内容，左右必须留 `--gutter`（22px） | 容器用 `padding:0 var(--gutter)` 或 `margin:0 var(--gutter)` |
| R2 | 键值行、列表行、提示文字、选择器行一律不得贴边 | `.kv` / `.tip` / `.sel-row` 按 §7 规格实现 |
| R3 | 明快色卡片内部文字也不得贴卡片边缘 | 卡片内 padding 用 `--sp-lg`（16px） |
| R4 | 唯一允许满铺的元素 | 作品详情大封面图、满宽渐变遮罩、弹窗/Toast 遮罩（其上文字仍需内缩 `--gutter`） |
| R5 | 长文本不得溢出挤压 | 键值行右侧值 `min-width:0` + `text-overflow:ellipsis`；左侧键 `flex:0 0 auto` |
| R6 | iPhone 16 全屏适配 | 画布 393×852；状态栏 54；底部安全区 34；`viewport-fit=cover` |

**验收方法**：逐屏目视检查 48 屏，任意正文/卡片左右边缘距屏幕边缘必须 ≈22px；自动化可用脚本解析每个 `.screen` 直接子元素的有效左右 padding/margin，要求 ≥16px。

---

## 9. 无障碍 Accessibility ♿

| 规则 | 确定值 |
|---|---|
| 正文对比度 | ≥ `4.5:1`（本文所有正文配对已实测达标，见 §2.2、§2.3） |
| 大文本对比度 | ≥ `3:1`（≥24px 或 ≥18.66px 粗体） |
| 语义 emoji | 加 `aria-label` |
| 装饰 emoji | 加 `aria-hidden="true"` |
| 动效 | 必须实现 `@media (prefers-reduced-motion: reduce)` 关闭动画 |
| 触控热区 | ≥ `44×44px` |

---

## 10. Do / Don't 🚦

### Do ✅
- 每个视觉数值都从 §A 令牌代码块里取。
- 明快彩色底一律配 `--ink-deep` 深墨字。
- 浅底配 §2.2 表中指定的深字。
- 新组件先在此文件定义令牌与规格，再写代码。
- 深色封面（唯一例外）用白字。

### Don't ❌
- 不得新增任何色值 / 字体 / 字号 / 圆角 / 阴影 / 渐变 / 时长。
- 不得在明快色或浅色底上写白字。
- 不得散写十六进制色值、`linear-gradient(...)` 字面量、`font-weight` 数字（除令牌）。
- 不得混用 `#fff` 与 `#FFFFFF`（统一 `#FFFFFF`）。
- 不得引入外部 CDN / 图床 / 在线字体。
- 不得用灰色/黑色阴影（遮罩 `rgba(0,0,0,0.4)` 除外）。
- 不得 emoji 淹没正文、不得给数字加 emoji 前缀。

---

## 11. vibe coding 强制验收清单 ✅

AI 编码代理完成界面后，必须逐条自检，**全部打勾才算完成**：

- [ ] `src/styles/tokens.css` 与本文 §A 代码块**逐字一致**（含注释、顺序、数值）。
- [ ] 全项目搜索 `font-family`，结果**只有** `"PingFang SC", sans-serif` 一个值。
- [ ] 全项目搜索 `#[0-9A-Fa-f]{3,8}`，除 `tokens.css` 外**零命中**。
- [ ] 全项目搜索 `linear-gradient`，除 `tokens.css` 外**零命中**。
- [ ] 全项目搜索 `font-weight`，除令牌外无 `300/900/bold/bolder`；`800` 仅用于 §1.2 规定用途。
- [ ] 明快彩色底上的文字**全部**是 `--ink-deep`（无白字）。
- [ ] 浅底 chip 文字按 §2.2 配对表逐一核对。
- [ ] 圆角值全部在 9 档内，字号全部在 13+4 级内，时长全部在 4 档内。
- [ ] 阴影无 `rgba(0,0,0,…)`（弹窗遮罩除外）。
- [ ] `@media (prefers-reduced-motion: reduce)` 已实现。
- [ ] **【v2.1 新增】基准画布为 iPhone 16 `393×852pt`（CSS `px`），状态栏 `54px`、底部安全区 `34px`、`viewport-fit=cover` 已配置。**
- [ ] **【v2.1 新增】`--gutter:22px` 已定义；逐屏检查所有横向内容左右边距 ≈22px，无"顶死"、无文字裁切。**
- [ ] **【v2.1 新增】`.kv` / `.tip` / `.sel-row` 按 §7 规格留出左右边距；键值行长文本不溢出挤压。**
- [ ] **【v2.2 新增】令牌零双源：代码中不存在 `--cream` / `--paper` / `--r` / `--r-s` / `--pill` / `--circle` 旧别名，统一使用 `--canvas` / `--surface` / `--r-lg` / `--r-md` / `--r-pill` / `--r-circle`；`--ink-2` 只定义一次。**
- [ ] **【v2.2 新增】`--grad-cover-dark` 为 `--grad-cover-dark: linear-gradient(135deg, #5F5F6B, #3A3A44)`，未回退到 `var(--ink-2)` 写法。**
- [ ] **【v2.2 新增】§7.2 的 45 个关键结构组件按表实现；`.warn-box` 用 `--lemon-ink`、`.celebrate h3` / `.sub-header .act` 用 `--orange-ink`，浅底配对零偏差。**
- [ ] TC-56 自动化校验通过。

---

## 12. 变更记录 📝

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-12-01 | 初版，从 UI 设计稿提炼令牌。 |
| v1.1 | 2026-12-01 | 补齐自引用/缺失令牌，字号校准为 13+4 级。 |
| v2.0 | 2026-12-03 | 强制版重写：字体固定单值、颜色精确 hex + 唯一用途、浅底深字配对表、明快色底深墨字、§A 令牌块与 §11 验收清单。 |
| v2.1 | 2026-12-03 | **iPhone 16 安全边距版**：① 基准画布改 `393×852pt`（CSS `px`）、状态栏 `54px`、灵动岛 `126×37px`、底部安全区 `34px`、`viewport-fit=cover`；② 新增 `--gutter:22px` 强制屏幕边距令牌；③ 新增 §8.1「禁止顶死铁律」R1–R6 与目视/脚本验收方法；④ 修复 `.kv`/`.tip`/`.sel-row` 贴边缺陷并写入 §7 组件规格（键值行长文本防溢出）；⑤ 更新 §11 验收清单 3 条。对应 UI 设计稿 `v2.1.html`。 |
| **v2.2** | **2026-12-03** | **令牌同构 · 45 组件全规格**：① 消除令牌双源——§A 新增 `--shadow-emoji`（插图专用、不计入业务阴影 7 档），UI 设计稿 `:root` 改为与 §A 逐字同构，6 个旧别名统一迁移、重复 `--ink-2` 删除、`--grad-cover-dark` 真冲突按规范值修正；② §7 重组为 §7.1 通用基础组件（15 项）+ §7.2 关键结构组件（**45 项全规格**），组件规格总量 60 项；③ 修正 3 处浅底配对偏差（`.warn-box`→`--lemon-ink`、`.celebrate h3`/`.sub-header .act`→`--orange-ink`）；④ 弹窗遮罩统一为 `rgba(58,58,68,0.42)`；⑤ 明确「截图仅供视觉参照、tokens.css + §7 是唯一样式来源」裁决规则；⑥ §11 新增 3 条验收。对应 UI 设计稿 `V3.0.html`、Prompt `V3.0`。 |
| **V3.0** | **2026-12-03** | **五份基准文档版本统一 + 术语消歧**：版本号与 Prompt / UI 设计稿统一为 `V3.0`；新增 §16 术语统一表（名词裁决唯一依据）；统一「唯一事实来源」；Tab 中文名以 UI 稿短名为准（总览/档案/事件/年度/我的）；产品名统一「时迹 LifeTrace」；画布统一 `393×852pt`；§A 令牌、§7 的 60 项组件规格、§8 iPhone 16 铁律与 TC-01~TC-58 全部沿用 v2.2。 |

> 📌 本文件取代 `DESIGN.md` v2.2 / v2.1 / v2.0 / v1.1。备份：`.workbuddy/DESIGN-v2.2-backup.md`、`.workbuddy/DESIGN-v2.1-backup.md`、`.workbuddy/DESIGN-v2.0-backup.md`、`.workbuddy/DESIGN-v1.1-backup.md`。

---

## 16. 术语统一表 Glossary 🔤（V3.0 新增 · 名词裁决唯一依据）

> **铁律**：五份基准文档（PRD V3.0 / 本 DESIGN.md / Prompt V3.0 / UI 设计稿 V3.0 / APP 图标设计稿 V3.0）中出现的任何名词术语，以本表为准。代码命名（类名、变量名、文件名）也必须与本表一致。**禁止同义词混用**。

### 16.1 产品与文档

| 标准用词 | 含义 | 禁止写法 |
|---|---|---|
| **时迹 LifeTrace** | 产品全名（中英文之间一个半角空格） | ~~时迹 · LifeTrace~~、~~时迹·LifeTrace~~、~~LifeTrace 时迹~~ |
| **时迹** | 产品中文简称，用于标题/文案 | — |
| **DESIGN.md** | 视觉规范唯一事实来源（Single Source of Truth），当前 **V3.0** | ~~视觉单一事实来源~~、~~视觉规范唯一依据~~、~~样式来源~~（指规范时） |
| **唯一事实来源** | 规范/数据的唯一权威出处，统一用词 | ~~单一事实来源~~ |
| **tokens.css** | `src/styles/tokens.css`，逐字复制 §A 得到的**样式代码唯一来源** | ~~样式令牌文件~~（非标准） |
| **UI 设计稿** | `时迹-LifeTrace-UI设计稿-V3.0.html`，**仅作视觉参照** | ~~设计稿截图可作为样式依据~~（禁止） |
| **V3.0 基准文档** | 共五份：PRD / DESIGN.md / Prompt / UI 设计稿 / APP 图标设计稿，版本均为 V3.0 | ~~三件套~~、~~四件套~~（范围未定义，禁止使用） |
| **PRD** | `时迹-LifeTrace-PRD-V3.0.md`，产品功能与业务规则依据 | — |
| **Prompt** | `时迹-LifeTrace-AI-Coding-Agent-Prompt-V3.0.md`，实施约束与开发流程 | — |

### 16.2 五个底部 Tab（以 UI 稿短名为准）

| Tab # | 标准中文名 | 英文/代号 | emoji | 页面标题 | 说明 |
|---|---|---|---|---|---|
| 1 | **总览** | Home | 🏠 | 总览 | 首页、年度进度、关键事件卡、快捷入口 |
| 2 | **档案** | Archive | 🗂️ | 档案 | 影音/知识/旅行分类入口 |
| 3 | **事件** | Cadence | ⏰ | 事件 | Tab 标签用「事件」；业务实体与功能说明仍称「关键事件」 |
| 4 | **年度** | Report | 📊 | 年度 | Tab 标签用「年度」；业务功能说明仍称「年度考核」「年度报告」 |
| 5 | **我的** | Profile | 👤 | 我的 | 个人中心，含设置/备份/系统配置 |

> 📌 **消歧规则**：「事件」「年度」是**Tab 标签与一级页头标题**；「关键事件」「年度考核」是**业务概念与页面内区块标题**。二者并存不冲突，但 Tab 标签与一级页头一律用短名，见 §16.4。

### 16.3 业务实体（代码名 ↔ 中文名）

| 代码实体 | 标准中文名 | 说明 |
|---|---|---|
| `MediaWork` | 作品 | 作品本身（一部电影、一本书） |
| `MediaActivity` | 行为 | 一次观看/阅读行为 |
| `KnowledgeRecord` | 知识记录 | 专业知识条目 |
| `TravelRecord` | 旅行记录 | 一次旅行 |
| `City` / `Place` | 城市 / 景点 | 景点归属城市 |
| `TravelVisit` | 到访 | 含 `visitType`：`city` / `place` |
| `Companion` | 同行人 | — |
| `EventDefinition` | 关键事件定义 | 事件规则（周期/阈值） |
| `EventOccurrence` | 关键事件记录 | 一次完成记录 |
| `AnnualGoal` | 年度目标 | — |
| `AnnualReflection` | 年度总结 | — |
| `Tag` | 标签 | — |
| `Attachment` | 附件 | 图片等 |
| `AppSetting` | 应用设置 | — |

> 📌 正文中「观看/阅读行为」「事件定义」「发生记录」为 §16.3 实体的描述性简称，标准中文名以 §16.3 表为准。

### 16.4 易混词裁决表（五份基准文档统一）

| 场景 | ✅ 标准用词 | ❌ 禁止/历史混用 | 裁决 |
|---|---|---|---|
| 底部导航第 3 项 | **事件**（Tab 标签）/ **关键事件**（业务概念） | ~~关键事件 Cadence~~（作 Tab 标签时） | Tab 用 UI 稿短名 |
| 底部导航第 4 项 | **年度**（Tab 标签、页面名称「年度页」）/ **年度考核 / 年度报告**（业务概念） | ~~年度考核 KPI & Report~~、~~年度考核页~~ | Tab 与页面名用短名；"年度考核"仅作业务概念 |
| 规范权威性 | **唯一事实来源** | ~~单一事实来源~~、~~唯一依据~~ | 与 Single Source of Truth 对应 |
| 产品名 | **时迹 LifeTrace** | ~~时迹 · LifeTrace~~ | UI 稿 title 与本文一致 |
| 画布表述 | **`393×852pt`**（CSS `px`，@3x `1179×2556px`） | ~~390×844~~、~~393×852px 单写~~（未注明 pt） | iPhone 16 基准 |
| 顶部刘海 | **灵动岛**（`126×37px`） | ~~刘海屏~~、~~ notch 屏~~ | iPhone 16 机型 |
| 分隔线 | **键值行**（kv） | ~~KV 行~~、~~key-value 行~~ | §7 组件名 |
| 表单选择器 | **选择器行**（sel-row） | ~~设置行~~、~~选择项~~ | §7 组件名 |
| 提示小字 | **提示文字**（tip） | ~~脚注~~、~~说明文字~~ | §7 组件名 |
| 成功反馈 | **庆祝反馈**（celebrate） | ~~成功页~~、~~完成动画~~ | §7.2 组件名 |
| 深色封面 | **详情大封面**（detail-cover） | ~~大图~~、~~头图~~ | §7.2 组件名 |

### 16.5 色彩名（与令牌一一对应，禁止自造）

| 标准色名 | Token | Hex |
|---|---|---|
| 暖橙 | `--orange` | `#FF9A5B` |
| 薄荷绿 | `--mint` | `#3FC9A8` |
| 天蓝 | `--blue` | `#5AA9F0` |
| 珊瑚粉 | `--coral` | `#FF7A95` |
| 柠檬黄 | `--lemon` | `#FFC93C` |
| 温暖米白 | `--canvas` | `#FFF9F3` |
| 深墨字 | `--ink-deep` | `#1F1F27` |

### 16.6 文档级术语自检（随 TC-58 执行，不新增 TC 编号）

> 📌 本节为文档与命名自检项，**不占用 TC 编号**；由 TC-58-6 触发执行，与 TC-56（令牌一致性）职责分离。

- [ ] 除 §16.1 / §16.4 中带删除线的禁止写法示例外，全项目搜索「单一事实来源」= 0 命中。
- [ ] 除 §16.1 中带删除线的禁止写法示例外，全项目搜索「时迹 · LifeTrace」= 0 命中。
- [ ] 底部 Tab 标签仅为「总览 / 档案 / 事件 / 年度 / 我的」五项。
- [ ] 代码实体名与 §16.3 表一致，无同义别名。
- [ ] 「关键事件」「年度考核」仅出现在业务概念语境，不作为 Tab 标签。

