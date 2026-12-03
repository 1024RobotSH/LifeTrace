# 增量轮次 I-00 · Stage T2 迁移与零回归报告 🔧

> **状态**：Stage T2 已完成，停在 T2 验收点；**未进入 T3**（一轮一 GAP）。
> **基线**：`c3eb289`（I-00 起点）；T2 前状态 = Stage T1 结束状态（未提交）。
> **执行入口**：《时迹-LifeTrace-增量开发Prompt-V3.0.md》§5 Stage T2 / §5.1 映射表 / §6.3 / §6.4；《DESIGN.md》§A / §2.1 / §2.2 / §2.4 / §8；`DECISIONS.md` ADR-I00-02（Q2）；交接上下文 §5 / F-05。
> **回滚快照**：`.tmp-i00-t2-before/`（含 T2 前 `dist/` 构建产物与 8 个源文件），供 T2 单文件精确回滚；`git checkout` 会连 T1 改动一起回滚，故不使用。

---

## 1. 改动文件清单（8 个产品文件 + 1 个过渡文件保持不动）

| # | 文件 | 引用数（机械 / 语义） | 动作 |
|---|---|---|---|
| 1 | `src/features/phase3/phase3.css` | 172 / 11 | 按 §5.1 映射表逐处改名；`-focus` 按规则块背景裁决 |
| 2 | `src/index.css` | 59 / 2 | 同上；另落地 GAP-02：`padding` 左右 → `var(--gutter)`、`.tab-bar` 高度 → `56px + var(--safe-bottom)` |
| 3 | `src/features/archive/archive.css` | 121 / 11 | 同上 |
| 4 | `src/features/report/report.css` | 86 / 2 | 同上 |
| 5 | `src/features/backup/storage-backup.css` | 69 / 2 | 同上；含 Q2 唯一 `background:` 特殊点 |
| 6 | `src/components/delight/Illustration.tsx` | 52 / 10 | 内联 `var()` 逐处核验；含 Q2 `stroke` 特殊点 |
| 7 | `src/features/attachments/attachments.css` | 12 / 1 | 同上 |
| 8 | `src/styles/delight.css` | 7 / 2 | 同上 |
| — | `src/styles/tokens.legacy.css` | 11 处自引用 | **保持原样**（T3 删除时随之归零）；不参与 T2 迁移 |

**合计 619 处**：578 处机械改名 + 41 处语义判定。与 T1 记录的 630 处旧前缀引用核对：630 − 11（legacy 自引用）= 619 ✅；全仓扫描「未纳入映射的 legacy 变量」为空 ✅。

**明确未动**：`docs/spec/` 7 份规格（R-INC-06）、`src/db/` 与全部 `*-service.ts`（R-INC-05 业务冻结）、`tokens.css`（§A 逐字副本）、`tokens.legacy.css`、11 处 `window.confirm`、路由 / manifest / `formatVersion`。

---

## 2. 映射表（49 个 legacy 变量 → §A 标准名）

| 类别 | 映射 | 取值影响 |
|---|---|---|
| 主色 | `--color-primary`→`--orange`、`--color-primary-soft`→`--orange-l`、`--color-orange-dark`→`--orange-d` | 同值，零视觉变化 |
| 功能色 | `--color-mint/blue/coral/lemon`→`--mint/blue/coral/lemon`；`*-soft`→`*-l`；`--color-neutral-soft`→`--neutral-l` | 同值，零视觉变化 |
| 中性色 | `--color-canvas/surface/ink/ink-3/line`→`--canvas/surface/ink/ink-3/line`；`--color-ink-2`→`--ink-2` | **`--ink-2` 值变化** `#7C7C8A`→`#6B6B78`（§2.3 v2.0 修正，以 §A 为准） |
| 叠层/设计稿 | `--color-on-primary*`→`--on-primary*`、`--color-scrim`→`--scrim`、`--color-doc-backdrop`→`--doc-bg`、`--color-device-frame(-edge)`→`--frame(-edge)`、`--color-rule`→`--rule` | 同值，零视觉变化（3 处设计稿令牌见 §5 上报） |
| 圆角 | `--radius-*`→`--r-*`（9 档全映射） | 同值 |
| 间距 | `--space-*`→`--sp-*`（7 档全映射） | 同值 |
| 阴影 | `--shadow-warm`→`--shadow`、`--shadow-warm-sm`→`--shadow-s` | 同值 |
| 渐变 | `--gradient-*`→`--grad-*`（6 组） | **解析后色值相同**（§A 用字面量、旧版用 `var()`），computed style `backgroundImage` 差异 0 ✅ |
| 需重选 | `--color-primary-focus` / `--color-mint-focus` / `--color-lemon-focus` | 见 §3 |

---

## 3. 41 处语义判定明细（禁止全局 sed 的核心）

### 3.1 Q2 · `--color-primary-focus #A8592B`（21 处，ADR-I00-02）

| 用法 | 处数 | 判定 | 依据 |
|---|---|---|---|
| `color:`（浅底文字 / 强调） | 19 | → `--orange-ink` `#A8480E` | ADR-I00-02 第 1 条；交接上下文 §3 Q2；§2.2 影音标签唯一配对 5.24:1 |
| `stroke`（`Illustration.tsx:324` 心形描边） | 1 | → `--orange-ink` | ADR-I00-02 第 1 条明确含「描边」；配 `fill="var(--orange)"` |
| `background:`（`storage-backup.css:243` `.danger-button`） | 1 | → `--orange-ink`（**过渡态，见 §5 上报项 1**） | ADR-I00-02 要求逐处判定；§A 无「深色按钮底」令牌，禁止沿用 `#A8592B`、禁止 `--orange-d` |

逐处复核确认：19 处 `color:` 所在规则块的 `background` 均为 `*-soft` 浅底、`--surface` 或 transparent，**无一处是「明快填充色底」**，故 ADR-I00-02 第 2 条（`--ink-deep`）不适用，19 处统一 `--orange-ink` 成立。

### 3.2 `--color-mint-focus` / `--color-lemon-focus`（20 处，§5.1 + §2.2）

按「同一规则块内 `background` 是否为对应 `*-soft` 浅底」逐处裁决：

- **浅底上的文字 → `*-ink`**（§2.2 唯一配对，值变化为规格强制）：
  `--color-mint-soft` 底 5 处 → `--mint-ink` `#126B57`；`--color-lemon-soft` 底 3 处 → `--lemon-ink` `#7A5A00`。
- **非浅底（普通强调文字 / SVG 描边）→ `*-d`**（§5.1 同值纯改名）：
  `--mint-d` `#28B18F` 1 处；`--lemon-d` `#B8860B` 11 处（含 `Illustration.tsx` 9 处 `stroke`）。
- 依据 `DESIGN.md §2.2` 铁律「浅底必须配表中对应的深字，不得交叉混用」。

---

## 4. 验证结果

### 4.1 全套检查（§6.3）

```
npm run typecheck && npm run lint && npm test && npm run build
```

全绿：`typecheck` ✅ / `lint` ✅ / `npm test` ✅ 9 文件 **44 项**（含 TC-56 4 项）/ `npm run build` ✅（PWA precache 37 项，主 bundle 608.86 kB）。
非阻塞提示沿用 T1：`App.test.tsx` 的 React `act(...)` 警告、主 bundle 超 Vite 500 kB 阈值。

### 4.2 computed style 零回归对比（Edge headless + CDP）

T2 前 = `.tmp-i00-t2-before/dist`（T1 结束态），T2 后 = `dist`；同一 `390×844` 视口，6 路由共 **795 个元素**，逐属性对比：

| 属性 | 差异 | 明细 | 性质 |
|---|---|---|---|
| `color` | 183 处 | 170× `rgb(124,124,138)`→`rgb(107,107,120)`（`#7C7C8A`→`#6B6B78`，`--ink-2`）；13× `rgb(168,89,43)`→`rgb(168,72,14)`（`#A8592B`→`#A8480E`，Q2 重选） | **规格强制的预期变化**，有 §2.3 / ADR-I00-02 裁决依据 |
| `height` | 6 处 | `78px`→`90px`（`.tab-bar`，6 路由各 1 处） | **GAP-02 预期变化**，§8.0「56px + --safe-bottom」 |
| 其余 14 项 | **0** | `backgroundColor` / `backgroundImage` / `fontFamily` / `fontSize` / `fontWeight` / `borderRadius` / `boxShadow` / `borderColor` / `display` / `lineHeight` / `gap` / `opacity` / `textAlign` / `paddingBottom` | 零差异 ✅ |

> `--color-mint-focus` / `--lemon-focus` 的 `*-ink` 变化未出现在对比中：这些元素（状态 chip、toast、成功/错误消息、星级激活态）在 6 路由默认态下不渲染，属条件渲染，已由静态映射表逐处核验。

**结论**：除上表两类规格强制的预期变化外，**零视觉回归**；渐变替换解析值相同（`backgroundImage` 差异 0）得到实证。

### 4.3 GAP-02 落地验收（393×852 视口实测）

```
--gutter: 22px   --status-h: 54px   --safe-bottom: 34px
画布: 393px × 852px    .tab-bar 高: 90px    .page-shell 左右 padding: 22px / 22px
```

`padding: 14px 22px ...` → `14px var(--gutter) ...`（零视觉变化）；`.tab-bar` 高度 → `calc(56px + var(--safe-bottom))`。

### 4.4 引用归零统计（T3 前置依据）

| 口径 | T2 前 | T2 后 |
|---|---|---|
| 产品源码旧前缀 `var(--color-\|radius-\|space-\|gradient-\|shadow-warm)` | 619 处 / 8 文件 | **0** ✅ |
| `tokens.legacy.css` 内自引用 | 11 | 11（T3 删除文件后归零） |
| 硬编码 hex / rgb（源码，排除两个 tokens 文件） | 0 | **0** ✅ |
| 手写 `linear-gradient`（源码，排除两个 tokens 文件） | 1 | **1**（见 §5 上报项 2） |
| §A 标准名 `var()` 引用 | 160 | 781 |

### 4.5 截图归档（12 张新增，累计 30 张）

- `.screenshots/i00-after-t2/`：T2 后 `390×844` 6 路由（与 `i00-after-t1/` 逐屏对比）
- `.screenshots/i00-baseline-393x852-t2/`：T2 后 `393×852` 6 路由（GAP-02 新基线）
- 12 张全部 `mounted=true`，抽查 `01-home.png` 为完整渲染（首页卡片 + 底部 5 Tab 短名「总览 / 档案 / 事件 / 年度 / 我的」）。
- 沿用 T1 归档：`i00-before/`（I-00 前）、`i00-after-t1/`（T1 后 = T2 前）、`i00-baseline-393x852/`（T1 的 393×852 基线）。

---

## 5. R-INC-08 上报项（3 项，均未在 T2 自行折中）

> 按《增量开发Prompt V3.0》§1 R-INC-08「当 As-Is 与 To-Be 冲突、且五份文档未给出裁决路径时，停下来问我，不得自行折中」与 §6.2「每轮汇报必含本轮未解决项与遗留风险」，如实上报，请用户在 T2 验收点裁决。

### 上报项 1 — `storage-backup.css:243` `.danger-button`（Q2 唯一 `background:`）

- **T2 处理**：`background: var(--color-primary-focus)` → `var(--orange-ink)`；`color: var(--color-on-primary)` → `var(--on-primary)`（同值纯改名）。值 `#A8592B`→`#A8480E` 为同色系极小色差，视觉近乎不变。
- **冲突**：§A 将 `--orange-ink` 定义为「浅底专用深字（配 `--orange-l`）」，此处用作按钮背景属**语义 misuse**；白字 `--on-primary` 按 §2.1 铁律 2「只允许出现在 `--grad-cover-dark` 深色封面之上」亦属违规（虽实测白字在该深底上对比度约 6.5:1，可读性无碍）。
- **规格缺口**：§A / §2.1 / §2.2 均未提供「深色危险按钮底」对应令牌；ADR-I00-02 禁止沿用 `#A8592B`、禁止 `--orange-d`，两条给定规则都只针对「文字/描边」，不覆盖 `background` 填充。
- **建议解法（供裁决，T2 未执行）**：按 §2.1 表「`--coral` 唯一用途：警告强调」+ 铁律 1「明快色底上文字必须 `--ink-deep`」，改为 `background: var(--coral)` + `color: var(--ink-deep)`。这属 UI 形态整改（会显著改变视觉、需连带改文字色），超出 T2「引用迁移」范畴，故 T2 只做令牌改名并保持最小视觉变化。
- **影响**：不阻塞 T3 删除 legacy；若用户要求维持现状，`--orange-ink` 作 background 的 misuse 需在 `DECISIONS.md` 记一条 ADR。

### 上报项 2 — `src/index.css:231` `.about-card` 手写 `linear-gradient`

- **T2 处理**：仅把内部两个引用改名为 `linear-gradient(135deg, var(--coral-l), var(--orange-l))`，**保留手写结构**。
- **冲突**：§2.4 铁律「禁止在组件里手写 `linear-gradient(...)` 字面量；一律引用 6 个 `--grad-*` 令牌」；T1 计划第 104 行原定 T2 改为 `--grad-*` 令牌。
- **规格缺口**：§A 的 6 组渐变（`--grad-warm` / `--grad-warm-solid` / `--grad-cool` / `--grad-cover-*`）全为饱和色，无一对应现有「浅粉 `#FFE9EE` → 浅橙 `#FFF0E5`」；强行替换需连带把卡片内 `--ink` / `--ink-2` / `--ink-3` 文字改配 `--ink-deep`，属 UI 重建，且会显著改变视觉。
- **建议解法（供裁决）**：I-01+ 按 §7 组件规格重建 `.about-card` 时，统一改为 `--grad-warm` + `--ink-deep`；或由用户确认保留浅色卡片并为此在 §A 增补一组浅色渐变令牌（需改规格，R-INC-06 限制下须单独批准）。
- **影响**：**这是 T3 的唯一阻塞项** —— §7 完成定义第 1 条与 T3 计划要求「源码零额外 `linear-gradient`」，该处未清零前，T3 不能补上「零 `linear-gradient`」断言。请用户先裁决此项再启动 T3。

### 上报项 3 — 产品代码引用「仅设计稿展示用」令牌

- **命中**：`src/index.css:32` `background: var(--doc-bg)`；`src/index.css:63-64` `.app-shell` 外框阴影 `var(--frame)` / `var(--frame-edge)`（共 3 处）。
- **依据**：§5.1 映射表明确「§A 规定 `--doc-bg` / `--frame` / `--frame-edge` / `--rule` **仅设计稿展示用，不进产品 UI**，若产品代码引用了它们须上报（R-INC-08）」。
- **现状判定**：这三处是桌面浏览器预览时的手机外框 / 展示背景，不是 48 屏内的 UI 内容；T2 按 §5.1「同值纯改名」映射，值不变、视觉零变化。
- **建议解法（供裁决）**：I-01+ 做 48 屏 UI 对齐时，决定保留桌面展示外框（则需在 `DECISIONS.md` 记 ADR 说明为何产品代码可引用设计稿令牌），或移除该装饰。

---

## 6. 回滚方式（R-INC-01 小步可回滚）

- **T2 前状态快照**：`.tmp-i00-t2-before/src/` 保存 8 个源文件原文，`.tmp-i00-t2-before/dist/` 保存 T2 前构建产物。
- 因 T1 改动尚未提交，**禁止用 `git checkout -- <file>` 回滚 T2**（会连 T1 一起回退到 `c3eb289`）。
- 单文件回滚：
  ```
  cp .tmp-i00-t2-before/src/<相对路径> <工作区路径>
  ```
- 整轮回滚：把 `.tmp-i00-t2-before/src/` 下 8 个文件逐一复制回 `src/`，并恢复 `src/index.css` 的两处 GAP-02 改动；`.screenshots/` 归档保留作比对证据。
- 禁止 `git reset --hard` / `git clean -fd` / 整目录删除。

---

## 7. T3 前置条件（本轮不跨 GAP）

1. 产品源码旧前缀引用 = **0** ✅（已达成）。
2. 用户裁决**上报项 2**（`.about-card` 手写渐变），否则 T3 无法补「零 `linear-gradient`」断言。
3. 上报项 1 / 3 建议一并给出结论（是否记 ADR、是否留待 I-01+），以便 T3 汇报完整。
4. T3 动作：删除 `tokens.legacy.css` 与 `src/index.css` 第 2 行 import；`tokens-consistency.test.ts` 补上「零 `linear-gradient` / 零旧前缀引用」断言；跑 TC-56 / TC-57 / TC-58；全套检查 + 追加开发日志。

---

*本文为工程记录，非规格；与 `docs/spec/` 冲突时一律以 `DESIGN.md` 为准。*
