# 增量轮次 I-00 · Stage T1 零回归验证报告

> 生成时间：2026-12-03 · 基线 commit `c3eb289` · 验证视口 `390×844`（零回归）/ `393×852`（GAP-02 新基线）
> 方法：Edge headless + CDP（`Page.navigate` → 轮询 `.app-shell` / `.tab-bar` 挂载 → `Page.captureScreenshot` / `Runtime.evaluate` computed style）

---

## 1. 截图归档（18 张）

| 目录 | 视口 | 内容 | 用途 |
|---|---|---|---|
| `.screenshots/i00-before/` | 390×844 | 基线 `c3eb289` 的 6 路由 | T1 前对照 |
| `.screenshots/i00-after-t1/` | 390×844 | T1 后 6 路由 | 零回归对比 |
| `.screenshots/i00-baseline-393x852/` | 393×852 | T1 后 6 路由 | GAP-02 新基线 |

6 路由：`01-home` `/`、`02-archive` `/archive`、`03-cadence` `/cadence`、`04-report` `/report`、`05-annual-report` `/annual-report`、`06-profile` `/profile`。

> 说明：首轮用 `--virtual-time-budget` 截图得到空白米白页——`main.tsx` 的 `await initializeDatabase()` 是真实 IndexedDB 异步，虚拟时间预算不等它完成。已改为 CDP 精确等待 `.app-shell` 与 `.tab-bar` 挂载后再截图，18 张均 `mounted=true`。

## 2. 零回归结论 ✅

### 2.1 令牌解析等价性（静态）

| 项 | 结果 |
|---|---|
| 旧体系变量 | 79 个 |
| T1 后可解析变量 | 157 个（§A 101 + legacy 56） |
| 旧变量在 T1 后缺失 | **0** ✅ |
| `tokens.legacy.css` 内 §A 变量名命中 | **0** ✅ |
| `tokens.css` 与 `DESIGN.md §A` | 逐字同构（含注释/顺序/空行/大小写） ✅ |

同名 23 个中，仅 `--font-family` 为真实值变化（旧多候选栈 → `"PingFang SC", sans-serif`，`DESIGN.md §1.1` 强制）；`--shadow-brand` 仅空白与 `0.3`/`0.30` 格式差异，渲染值相同；其余 21 个同值。

### 2.2 computed style 逐属性对比（6 路由）

| 路由 | 元素数（前/后） | 视觉外观差异 |
|---|---|---|
| 01-home | 129 / 129 | **0** |
| 02-archive | 92 / 92 | **0** |
| 03-cadence | 107 / 107 | **0** |
| 04-report | 76 / 76 | **0** |
| 05-annual-report | 205 / 205 | **0** |
| 06-profile | 186 / 186 | **0** |
| **合计** | **795 / 795** | **0 ✅ 零视觉回归** |

对比属性：`color` / `backgroundColor` / `backgroundImage` / `fontSize` / `fontWeight` / `borderRadius` / `boxShadow` / `borderColor` / `display` / `lineHeight` / `gap` / `opacity` / `textAlign`（按 `tag|class` 聚合，消除「近期动态」卡片等数据顺序噪声）。

**预期变化（非回归，已在 T1 计划标注）**：
1. `--font-family` 收敛导致 Windows 环境字体回退，所有元素的 `fontFamily` 计算值变化；连带引起 `width`/`height` 等几何值差异（文本度量变化）。颜色、背景、渐变、圆角、阴影、字号、字重等外观属性差异均为 0。
2. `min(393px, 100%)` 在 390 宽视口下仍解析为 390px，故零回归对比中画布数值无差异；≥393 宽视口下宽 3px 属 GAP-02 预期。

## 3. GAP-02 验收（393×852 视口）

| 项 | 实测值 | 期望 |
|---|---|---|
| `.app-shell` 宽度 | `393px` | 393 ✅ |
| `.app-shell` 高度 | `852px` | 852 ✅ |
| `--gutter` | `22px` | 22px ✅ |
| `--status-h` | `54px` | 54px ✅ |
| `--safe-bottom` | `34px` | 34px ✅ |
| `--font-family` | `"PingFang SC", sans-serif` | §A ✅ |

## 4. 全套检查

| 命令 | 结果 |
|---|---|
| `npm run typecheck` | ✅ |
| `npm run lint` | ✅ |
| `npm test` | ✅ 9 文件 44 项全通过（含重写后的 TC-56 4 项） |
| `npm run build` | ✅ PWA precache 37 项 |

非阻塞提示（T1 前已存在，未新增）：`App.test.tsx` 的 React `act(...)` 警告；主 bundle 609.29 kB 超过 Vite 500 kB 提示阈值。

## 5. T3 归零对照基线

| 项 | 数值 |
|---|---|
| 旧前缀 `var(--color-|radius-|space-|gradient-|shadow-warm` 引用 | 630 处 / 9 文件 |
| `src/index.css` 硬编码 `linear-gradient` | 1 处（第 231 行，T2 迁移 / T3 断言） |
| `--color-primary-focus` 引用 | 21 处（19 `color:` + 1 `background:` + 1 `stroke`，T2 按 Q2 重选） |

---

*本报告为工程记录，非规格；与 `docs/spec/` 冲突时一律以 `DESIGN.md` 为准。*
