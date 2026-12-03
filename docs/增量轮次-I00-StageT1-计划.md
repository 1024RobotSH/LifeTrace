# 增量轮次 I-00 · Stage T1 改动计划（待确认）🔧

> **状态**：R-INC-03 计划态，**未修改任何源码 / `docs/spec/` / `docs/legacy/`**。
> **基准 commit**：`c3eb289 chore: V3.0 规格同步与 I-00 交接基线`（工作区干净）。
> **执行入口**：《时迹-LifeTrace-增量开发Prompt-V3.0.md》§1 R-INC-01~08、§5 Stage T1、§6.3/§6.4；《时迹-LifeTrace-UI完整实现专项-V3.0.md》§4 I-00。
> **四项裁决**：Q1~Q4 已由 `docs/DECISIONS.md` ADR-I00-01~04 与交接上下文 §3 给出最终结论，本计划直接执行，不重复询问。

---

## 0. 加载与基线复核（已完成，只读）

| 项 | 结果 |
|---|---|
| 7 份 `docs/spec/` 规格 | 已完整加载：`DESIGN.md`（含 §A / §2.2 / §7 / §8 / §11 / §16）、`PRD V3.0`、`AI-Coding-Agent-Prompt V3.0`、`UI 设计稿 V3.0`（`:root` 与全部 CSS 规格 + 48 屏结构）、`APP 图标设计稿 V3.0`、`增量开发Prompt V3.0`、`UI 完整实现专项 V3.0` |
| 3 份工程记录 | 已完整加载：`SPEC_INDEX.md`、交接上下文、首轮盘点报告、`DECISIONS.md`（另含 `DEVELOPMENT_LOG.md` / `TEST_PLAN.md` 状态） |
| 工程基线 | `npm run typecheck` ✅ / `lint` ✅ / `npm test` 9 文件 44 项 ✅ / `npm run build` ✅（PWA precache 37 项） |
| 令牌集合复核 | §A **101** 个 / `tokens.css` **79** 个 / 同名 **23** 个 / 仅旧体系 **56** 个 —— 与 F-04 一致 |
| 旧前缀引用 | 9 个文件共 630 处 `var(--color-|radius-|space-|gradient-|shadow-warm)` 出现（口径：每处引用计 1；F-05 清单按文件计数为 185，两者统计口径不同，文件清单一致） |
| `window.confirm` | 11 处（F-01，属 I-01 之后，T1 不碰） |
| Tailwind 颜色类 | 源码未使用 `text-*` / `bg-*` 等 Tailwind 颜色工具类 → Q1 修正配置层字面量不影响产品渲染 |

**同名 23 个（Stage T1 从 legacy 删除，只保留 §A 定义）**
`--shadow-brand` `--shadow-cool` `--shadow-emoji` `--shadow-trophy` `--shadow-device` `--font-family`
`--fs-38` `--fs-32` `--fs-28` `--fs-26` `--fs-24` `--fs-21` `--fs-18` `--fs-16` `--fs-14` `--fs-13` `--fs-12` `--fs-11` `--fs-10`
`--fs-art-md` `--fs-art-lg` `--fs-art-xl` `--fs-art-2xl`
其中 17 个 `--fs-*` 同值；`--font-family` 真差异（旧含 `-apple-system` / `BlinkMacSystemFont` / `Microsoft YaHei` 候选 → §A `"PingFang SC", sans-serif`）；5 个 shadow 仅空格 / `0.3` vs `0.30` 格式差异。

**仅旧体系 56 个（移入 `tokens.legacy.css`，原值不变）**
`--color-*` 33 个、`--radius-*` 9 个、`--space-*` 7 个、`--gradient-*` 6 个、`--shadow-warm` / `--shadow-warm-sm` 2 个（合计 57 个名字，其中 `--gradient-cover-warm` 是 `var(--gradient-warm-solid)` 别名，仍按原值保留；以脚本复核的 56 个唯一变量为准）。

---

## 1. Stage T1 改动文件清单（12 个文件，其中 1 个新建）

| # | 文件 | 动作（精确到位置） | 依据 |
|---|---|---|---|
| 1 | `src/styles/tokens.css` | **覆盖**为 `DESIGN.md` §A CSS 代码块逐字复制：101 个令牌，注释、顺序、空行、大小写一字不改；原 79 个旧令牌不再留在此文件 | DESIGN.md 强制声明 §A、§11、TC-56 / TC-58-1；增量 Prompt §5 T1-1；R-INC-02（已完整读取原 107 行） |
| 2 | `src/styles/tokens.legacy.css` | **新建**：原 79 个令牌删除 23 个同名后保留 56 个，原值一律不变；文件头加 `/* DEPRECATED · 仅存量引用兼容 · 禁止新增引用 · Stage T3 删除 */`；**legacy 内不得出现任何 §A 已定义变量名** | 增量 Prompt §5 T1-2/T1-3；盘点报告 §4.2；F-04 |
| 3 | `src/index.css` | ① import 顺序固定 `tokens.css` → `tokens.legacy.css` → `animations.css` → `delight.css` → 各 feature CSS → `@tailwind`（现为 `tokens.css` 后直接 `animations.css`）<br>② **GAP-02**：第 53–54 行 `min(390px,100%)` / `min(844px, calc(100svh - 40px))` → `min(393px,100%)` / `min(852px, calc(100svh - 40px))`<br>③ `--gutter` / `--status-h` / `--safe-bottom` 由新 `tokens.css` 提供，不在本文件重复定义<br>④ **不改** `:root` 的 `font-family` / `color` / `background`，也不改任何 `var(--color-*)` 引用（legacy 仍提供，保证零视觉回归） | 增量 Prompt §5 T1-4；DESIGN.md §8.0 / §8.1 R1–R6 / §11；TC-57-1；盘点报告 §4.5 |
| 4 | `src/styles/tokens-consistency.test.ts` | **同轮重写**（F-06，否则 `npm test` 必挂）：<br>① 读取 `docs/spec/DESIGN.md` §A 代码块，校验 `tokens.css` 与 §A **逐字同构**（含注释、顺序、数值）<br>② 按 Q1 扩展：校验 `tailwind.config.js` / `vite.config.ts` / `index.html` 的配置层字面量**值 == §A 对应令牌值**（含来源标注存在性）<br>③ 保留「源码 `.css`/`.tsx` 零硬编码 hex / rgb（排除 `tokens.css` 与注释）」扫描<br>④ **T1 阶段不加入**「零 `linear-gradient`」「零旧前缀引用」断言——`src/index.css:230` 仍有 1 处硬编码 `linear-gradient`、源码仍有 630 处旧 `var()`，加入必挂；两项留到 T3 验收 | F-06；ADR-I00-01（Q1）；TC-56 / TC-58-5；盘点报告 §4.4 |
| 5 | `tailwind.config.js` | Q1：19 个色值逐值就近标注 `/* 来源：DESIGN.md §A <token> */`；`fontFamily` 收敛为唯一值 `"PingFang SC", sans-serif`（原 5 候选）；字号 13 级 / 圆角 9 档经复核与 §A 同值，仅补来源标注。<br>按 ADR-I00-01「迁移时以 §A 为准统一」修 2 处漂移：`ink-2: '#7C7C8A'` → `'#6B6B78'`（§A `--ink-2`）；`primary-focus: '#F07F3E'` 精确等于 §A `--orange-d #F07F3E`，**值不变**，来源标注为 `--orange-d`（配置层 Tailwind 色名，与 T2 要裁决的 CSS 变量 `--color-primary-focus` 不同层） | ADR-I00-01（Q1）；DESIGN.md §1.1 / §A；盘点报告 F-03 |
| 6 | `vite.config.ts` | Q1：`theme_color: '#FF9A5B'` 标注来源 `--orange`（第 21 行）、`background_color: '#FFF9F3'` 标注来源 `--canvas`（第 22 行）；值经复核与 §A 同值，不改；manifest 路径 / `base` / `start_url` / `scope` 一律不动 | ADR-I00-01（Q1）；R-INC-05 |
| 7 | `index.html` | Q1：第 8 行 meta `theme-color` 以 HTML 注释标注来源 `--orange`（值不变）；<br>Q3 扩展：第 12 行 `<title>时迹 · LifeTrace</title>` → `时迹 LifeTrace`（§16.1 禁止写法、§16.6 自检项）；404 回退脚本与 `viewport-fit=cover` 不动 | DESIGN.md §16.1 / §16.4 / §16.6；ADR-I00-03（Q3）；R-INC-05 |
| 8 | `public/404.html` | Q3 扩展：第 6 行 `<title>` 产品名旧写法 → `时迹 LifeTrace`；**只改标题文本**，不碰 base 路径与跳转脚本 | DESIGN.md §16.1 / §16.6；ADR-I00-03；R-INC-05 |
| 9 | `src/App.tsx` | Q3：第 250 / 252 行 `aria-label`「关键事件」→「事件」、「年度考核」→「年度」；Tab 短名数组第 222–228 行已是短名，不改；路由结构不改 | DESIGN.md §16.2 / §16.4 / §16.6；ADR-I00-03；增量 Prompt §6.3 GAP-03 |
| 10 | `src/emotion/emoji-map.ts` | Q3：第 4 / 5 行 `label`「关键事件」→「事件」、「年度考核」→「年度」；key 名 `cadence` / `report` 与 emoji 不变 | DESIGN.md §16.2 / §16.4；ADR-I00-03 |
| 11 | `docs/USER_GUIDE.md` | Q3 扩展：第 15 行 Tab 说明「⏰ 关键事件 · 📊 年度考核」→「⏰ 事件 · 📊 年度」（该处把业务概念当 Tab 标签用，违反 §16.4）；其余章节标题中的「关键事件」「年度考核」属业务概念语境，按 §16.4 保留 | DESIGN.md §16.4 / §16.6；ADR-I00-03 |
| 12 | `docs/DEVELOPMENT_LOG.md` | **追加**「增量轮次 I-00 · Stage T1」小节（追加，禁止覆写）：改动文件、依据、检查结果、截图索引、遗留项 | 增量 Prompt §6.4；专项 §5 |

**明确不动**：`docs/spec/` 7 份规格（R-INC-06）、`docs/legacy/`（保留审计）、`src/db/` 与全部 `*-service.ts`（R-INC-05 业务冻结）、路由 path / `vite base` / manifest / `formatVersion`、任何 `window.confirm`（F-01 属 I-01 之后）、9 个 feature CSS 的旧令牌引用（T2 才迁移）。

---

## 2. 依据条款（精确索引）

| 主题 | 依据 |
|---|---|
| 令牌逐字复制与同构 | `DESIGN.md` 强制声明、§A、§11 第 1 条；`PRD V3.0` TC-56 / TC-58-1；增量 Prompt §5 T1-1、§7 完成定义第 1 条 |
| legacy 并存与同名删除 | 增量 Prompt §5 T1-2 / T1-3；盘点报告 §4.2（F-04）；`DECISIONS.md` ADR-I00-01 附带发现 |
| import 顺序 | 增量 Prompt §5 T1-4 |
| 画布 `393×852pt` 与安全区 | `DESIGN.md` §8.0 / §8.1 / §11；`PRD V3.0` TC-57-1 / FR-V3-01；增量 Prompt §4 GAP-02；盘点报告 §4.5 |
| 配置层字面量与值一致性 | `DECISIONS.md` ADR-I00-01（Q1）；盘点报告 F-03 |
| 术语清零 | `DESIGN.md` §16.1 / §16.2 / §16.4 / §16.6；`DECISIONS.md` ADR-I00-03（Q3）；增量 Prompt §6.3 GAP-03；TC-58-6 |
| 测试同轮重写 | 盘点报告 F-06 / §4.4；增量 Prompt §5 T1-5（跑全套检查） |
| 零回归与截图 | 盘点报告 §4.7；交接上下文 §5 验证项；专项 §5 |
| 迭代协议 | 增量 Prompt §1 R-INC-01~08、§6.1~6.4；专项 §4 / §5 |
| 冲突裁决链 | `SPEC_INDEX.md` §二；`DESIGN.md` §16（名词）> `PRD V3.0` > UI 设计稿（仅视觉参照） |

---

## 3. 验证办法（T1 完成定义）

1. **全套检查**：`npm run typecheck && npm run lint && npm test && npm run build`，全绿；44 项测试（含重写后的 TC-56）通过。
2. **令牌同构**：脚本比对 `tokens.css` 与 §A 代码块逐字一致（101 个令牌）；`tokens.legacy.css` 内 §A 变量名命中数 = 0。
3. **零回归截图**：T1 前用同一视口 `390×844` 截 6 路由（`/`、`/archive`、`/cadence`、`/report`、`/annual-report`、`/profile`）→ `.screenshots/i00-before/`；T1 后同视口同路由 → `.screenshots/i00-after-t1/`，逐屏对比**零视觉差异**。
   - 说明：`min(393px, 100%)` 在 390 宽视口下仍解析为 390px，故画布数值改动在零回归对比中不产生差异；在 ≥393 宽桌面预览会宽 3px，属 GAP-02 预期变化，单独记录。
   - `--font-family` 由多候选收敛为 `"PingFang SC", sans-serif`，Windows 环境可能回退系统 sans-serif，属 §1.1 强制要求，单独记录为「预期变化」并截图确认可接受。
4. **393×852 新基线**：T1 通过后单独在 `393×852pt` 视口截 6 路由 → `.screenshots/i00-baseline-393x852/`，作为 GAP-02 验收基线（与零回归截图分开）。
5. **基线记录**：记录旧前缀引用数（630 处 / 9 文件）作为 T3 归零的对照基线；记录 `--color-primary-focus` 21 处分布（19 处 `color:` + 1 处 `background:` + 1 处 `stroke`）作为 T2 迁移清单。
6. **工程记录**：向 `docs/DEVELOPMENT_LOG.md` 追加 Stage T1 小节；架构判定写入 `docs/DECISIONS.md`（如发生新裁决）。

---

## 4. 回滚方式

- **回滚边界**：以 `c3eb289` 为起点；交接前的文档同步改动已全部纳入基线 commit，T1 回滚不会混入上一轮变更。
- **T1 失败**：逐文件恢复，禁止 `git reset --hard` / `git clean -fd` / 整目录删除（R-INC-01）：
  ```
  git checkout -- src/styles/tokens.css src/styles/tokens-consistency.test.ts src/index.css \
                 src/App.tsx src/emotion/emoji-map.ts tailwind.config.js vite.config.ts \
                 index.html public/404.html docs/USER_GUIDE.md docs/DEVELOPMENT_LOG.md
  ```
  再删除本轮新建的 `src/styles/tokens.legacy.css`；`.screenshots/` 下的截图归档保留作为比对证据。
- **小步可回滚**：每个文件独立可 `git checkout -- <file>`；`tokens.css` + `tokens.legacy.css` + `index.css` import 为一组原子改动，测试重写与 T1 同轮、不得分轮（F-06）。
- **T2 失败**（未来轮次）：按 F-05 的 9 个文件逐个 `git checkout -- <file>`，禁止全局 sed。
- **T3 失败**（未来轮次）：恢复 `tokens.legacy.css` 与 import，回到 T2 末状态。

---

## 5. 后续轮次路线（本轮不跨 GAP，仅列方向）

| Stage | 内容 | 关键约束 |
|---|---|---|
| **T2 引用迁移** | F-05 的 9 个文件逐个把 `var(--color-*)` / `--radius-*` / `--space-*` / `--gradient-*` / `--shadow-warm*` 改为 §A 标准名；`--color-primary-focus` 按 Q2 重选（19 处 `color:` → `--orange-ink`）；`src/index.css:230` 硬编码 `linear-gradient` → `--grad-*` 令牌；`padding: 14px 22px` → `var(--gutter)`；`.tab-bar` 高度 → `56px + var(--safe-bottom)` | 禁止全局 sed；`storage-backup.css:243`（唯一 `background:`）与 `Illustration.tsx:324`（`stroke`）按 ADR-I00-02 **逐处判定，无法判定按 R-INC-08 在 T2 计划中上报** |
| **T3 清理** | 全仓库 legacy 变量引用数 = 0 后删除 `tokens.legacy.css` 及其 import；测试补上「零 `linear-gradient`」「零旧前缀引用」断言；跑 TC-56 / TC-57 / TC-58 | 删除前必须脚本复核引用数为 0 |

**T1 已识别但不阻断的项**（留待 T2 / I-08 / I-09）：
- 复核后 Q3 清单由交接上下文的「仅 4 处」扩展为 **7 处**：新增 `index.html:12`、`public/404.html:6` 两处产品名旧写法（§16.6 硬指标）、`docs/USER_GUIDE.md:15` 一处 Tab 标签旧名；均按已确认的 Q3 裁决执行，不重新询问。
- 配置层 `primary-focus` 的 §A 映射判定：值 `#F07F3E` 精确等于 §A `--orange-d`，T1 采用「标注来源 `--orange-d`、值不变」，并在开发日志中记录该判定；CSS 变量 `--color-primary-focus` 的重选属 Q2 / T2，两层不混淆。
- 文档层其余「年度考核」页面名、`.kv` / `.tip` / `.sel-row` 边距、45 项结构组件规格等，属 I-01 之后轮次。

---

## 6. 停止点 ⛔

按 R-INC-03 与本次指令：**输出本计划后停下，等待用户确认**。确认后只执行 Stage T1（一轮一 GAP），每 Stage 结束跑全套检查并追加开发日志；T1 未验收不进入 T2。本轮未修改任何源码或 `docs/spec/` 规格文件。

---

*本文为工程记录，非规格；与 `docs/spec/` 冲突时一律以 `DESIGN.md` 为准。*
