# I-00 / Stage T3 零回归与收口报告

- **日期**：2026-12-03
- **轮次**：增量轮次 I-00 · Stage T3（GAP-01 清理 / 单源收口）
- **基线**：T1 / T2 均未提交，git 回滚边界 `c3eb289`；T3 前源文件与 `dist/` 快照存于 `.tmp-i00-t3-before/`
- **用户裁决**：「按 §2.4 改 `--grad-warm` 和 `--ink-deep`，T3 开始」→ `ADR-I00-05`

---

## 1. 改动文件清单（3 个源码/测试 + 3 份工程文档）

| 组 | 文件 | 动作 | 依据 |
|---|---|---|---|
| 用户裁决 | `src/index.css` | `.about-card` 手写 `linear-gradient` → `var(--grad-warm)`；三处文字色 `--ink`/`--ink-2`/`--ink-3` → `var(--ink-deep)`；加来源注释 | §2.4 表格、§2.1 铁律 1、§11、ADR-I00-05 |
| 单源清理 | `src/index.css` | 删除 `@import "./styles/tokens.legacy.css"` | §5 Stage T3、§7.1 |
| | `src/styles/tokens.legacy.css` | **删除文件**（56 个旧令牌、11 处自引用随之归零） | §5 Stage T3 |
| 测试 | `src/styles/tokens-consistency.test.ts` | 同轮重写：4 项 → **10 项**（详见 §5） | F-06、§5 Stage T3、§7.1、§6.3 |
| 工程记录 | `docs/DEVELOPMENT_LOG.md` | 追加「增量轮次 I-00 · Stage T3」小节（禁止覆写） | §6.4 |
| | `docs/DECISIONS.md` | 追加 `ADR-I00-05` | §6.4 |
| | `docs/TEST_PLAN.md` | 按 §6.4 补更新 TC-56 项数 + 追加 I-00 验收状态小节（T1/T2 遗漏，本轮收口补齐） | §6.4 |

**明确未动**：`docs/spec/` 7 份规格（R-INC-06）、`docs/legacy/`、`src/db/` 与全部 `*-service.ts`（R-INC-05 业务冻结）、路由 path / `vite base` / manifest / `formatVersion`、T2 已迁移的 9 个 feature 样式、11 处 `window.confirm`、T2 上报项 1 / 3（留待 I-01+，见 §7）。

---

## 2. 用户裁决执行（T2 唯一阻塞项已解除）

| 项 | T2 状态 | T3 状态 |
|---|---|---|
| `index.css:231` 手写 `linear-gradient(135deg, var(--coral-l), var(--orange-l))` | 违反 §2.4，T3 阻塞项 | `background: var(--grad-warm)` ✅ |
| `.about-card-title` `color: var(--ink)` | 明快底上非 `--ink-deep` | `var(--ink-deep)` ✅ |
| `.about-card-text` `color: var(--ink-2)` | 同上 | `var(--ink-deep)` ✅ |
| `.about-card-version` `color: var(--ink-3)` | 浅灰，饱和底上几乎不可读 | `var(--ink-deep)` ✅ |

`--grad-warm = linear-gradient(135deg, #FFA66D, #FF7A95)`，`--ink-deep = #1F1F27`；文字层次由 `--fs-18 / --fs-13 / --fs-11` 保持，不引入额外色值。特写截图见 `.screenshots/i00-aboutcard-t3-before.png` 与 `i00-aboutcard-t3-after.png`。

---

## 3. 全套检查（§6.3）

```
npm run typecheck  ✅
npm run lint       ✅
npm test           ✅  9 个测试文件 / 50 项（T2 为 44 项，+6 来自测试 4 → 10 项）
npm run build      ✅  PWA precache 37 项，主 bundle 608.86 kB
```

- 非阻塞提示（沿用 T1/T2）：`src/App.test.tsx` 的 React `act(...)` 警告；主 bundle 超 Vite 500 kB 提示阈值。
- 排障留痕：首轮全套检查因 `.tmp-i00-t3-before/` 快照内的旧 `tokens-consistency.test.ts` 被 Vitest 收集而报 3 项失败（其 `ROOT` 指向快照目录、找不到 `docs/spec/DESIGN.md`）。已将该快照文件重命名为 `.test.ts.bak`，复核所有 `.tmp-i00-*` 下无被收集的测试文件后重跑，全绿。正式测试文件自始至终 10 项全通过。

---

## 4. T3 前后零回归对比（Edge headless + CDP）

同一 `390×844` 视口，T3 前（= T2 后，`.tmp-i00-t3-before/dist`）vs T3 后（`dist`），6 路由共 **795 个元素**，逐元素比对 18 项 computed style 属性（color / backgroundColor / backgroundImage / fontFamily / fontSize / fontWeight / borderRadius / boxShadow / borderColor / display / lineHeight / gap / opacity / textAlign / height / paddingBottom / paddingLeft / paddingRight）：

| 路由 | 元素数 | 差异 |
|---|---|---|
| `/` 总览 | 129 | **0** |
| `/archive` 档案 | 92 | **0** |
| `/cadence` 事件 | 107 | **0** |
| `/report` 年度 | 76 | **0** |
| `/annual-report` 年度报告 | 205 | **0** |
| `/profile` 我的 | 186 | **4**（全部为用户批准的 `.about-card` 变化） |

`/profile` 的 4 处差异明细：

```
backgroundImage :: SECTION|about-card
  linear-gradient(135deg, rgb(255,233,238), rgb(255,240,229))
  → linear-gradient(135deg, rgb(255,166,109), rgb(255,122,149))
color :: H2|about-card-title    rgb(58,58,68)   → rgb(31,31,39)
color :: P|about-card-text      rgb(107,107,120) → rgb(31,31,39)
color :: P|about-card-version   rgb(175,175,188) → rgb(31,31,39)
```

**结论**：删除 `tokens.legacy.css` 后所有变量仍由 §A 提供，除用户裁决的 4 处预期变化外，18 项属性零差异 —— **零视觉回归 ✅**。

### GAP-02 / 393×852 视口实测

```
--gutter 22px / --status-h 54px / --safe-bottom 34px
画布 393px × 852px / Tab Bar 90px / 页面左右 padding 22px / 22px
```

---

## 5. 引用归零与 §7 完成定义第 1 条

| 指标 | T1 基线 | T2 后 | **T3 后** |
|---|---|---|---|
| `tokens.css` 与 §A 逐字同构 | ✅ 101 | ✅ 101 | ✅ 101 |
| `tokens.legacy.css` | 56 个旧令牌 | 56 个 | **已删除** |
| 产品源码旧前缀 `var()` 引用 | 630 | 0 | **0** |
| 未定义变量（指向 §A 之外的 `var()`） | 11（legacy 自引用） | 11 | **0（单源闭环）** |
| 手写 `linear-gradient` | 1 | 1 | **0** |
| 硬编码 hex / rgb | 0 | 0 | **0** |
| 额外 `font-family` 值 | 0 | 0 | **0**（3 处均为合规 `var(--font-family)` 引用） |
| `tokens.css` 中 `--font-family` | `"PingFang SC", sans-serif` | 同 | 同（全项目唯一值） |

`tokens-consistency.test.ts` 的 10 项断言：

1. `tokens.css` 与 §A 逐字同构（101）
2. `tokens.legacy.css` 已删除且 `index.css` 无 import
3. 全仓旧前缀 `var()` 引用数为 0
4. 所有 `var()` 均指向 §A 已定义令牌（单源闭环）
5. 源码零手写 `linear-gradient`（§2.4 / §11）
6. 源码零额外 `font-family` 值（§11）
7. 配置层字面量值 == §A（Q1 / ADR-I00-01，19 色值 + manifest + meta + 来源标注 + 字体族收敛）
8. 源码零硬编码 hex / rgb
9. `.about-card` 按 §2.4 用 `--grad-warm` 且三处文字为 `--ink-deep`（ADR-I00-05 固化）
10. TC-57：画布 `393×852` 与安全区三令牌静态校验（§8 / GAP-02）

> 未新增 TC 编号（§16.6 / Prompt §9）；全部引用既有 TC-56 / TC-57 / TC-58-1。

---

## 6. 截图归档（累计 42 张 + 2 张特写）

| 目录 | 视口 | 张数 | 说明 |
|---|---|---|---|
| `.screenshots/i00-before/` | 390×844 | 6 | T1 前基线 |
| `.screenshots/i00-after-t1/` | 390×844 | 6 | T1 后 |
| `.screenshots/i00-baseline-393x852/` | 393×852 | 6 | T1 后 GAP-02 基线 |
| `.screenshots/i00-after-t2/` | 390×844 | 6 | T2 后 |
| `.screenshots/i00-baseline-393x852-t2/` | 393×852 | 6 | T2 后 GAP-02 基线 |
| `.screenshots/i00-after-t3/` | 390×844 | 6 | **T3 后（本轮）** |
| `.screenshots/i00-baseline-393x852-t3/` | 393×852 | 6 | **T3 后 GAP-02 基线（本轮）** |
| `i00-aboutcard-t3-before.png` / `i00-aboutcard-t3-after.png` | 390×844 | 2 | **`.about-card` 整改前后特写** |

本轮 14 张全部 `mounted=true`（CDP 轮询 `.app-shell` / `.tab-bar` 挂载后截图，绕开 `await initializeDatabase()` 的真实 IndexedDB 异步）。

---

## 7. 遗留项与 R-INC-08 上报（不阻塞 T3，留待 I-01+）

1. **`.danger-button`**（`storage-backup.css:243`）：`--orange-ink` 作 background + 白字 `--on-primary`，违反 §2.1 铁律 2；§A 无「深色危险按钮底」令牌。T3 未自行折中，待 I-01+ 裁决。
2. **设计稿令牌进产品代码**：`src/index.css:32/63/64` 引用 `--doc-bg` / `--frame` / `--frame-edge`（§5.1 要求上报），现状为桌面预览手机外框装饰、视觉零变化，待 I-01+ 决定保留（记 ADR）或移除。
3. **§2.1 白字合规的其它既有实例**：`.profile-hero`（`--grad-warm` + `--on-primary`）、`.primary-button`（`--orange` + `--on-primary`）等仍为白字配明快底，违反 §11「明快彩色底上的文字全部是 `--ink-deep`（无白字）」。本轮按「一轮一 GAP、不跨轮批量修改」**不擅自整改**，归入 GAP-06 / I-01+ 组件规格对齐轮次统一处理。
4. **§7 完成定义未在本轮闭环的条目**（如实标注，不冒充完成）：第 4 条（§7.1 15 项 + §7.2 45 项组件规格逐项核对）、第 5 条（TC-57 / TC-58 及其子项完整覆盖矩阵，属 GAP-05）、第 7 条（《V3.0 增量收敛报告》）均属 I-01 之后轮次。I-00 / GAP-01 的三个 Stage 至此全部闭环。

---

## 8. 回滚方式

T1 / T2 / T3 改动**均未提交**，`git checkout -- <file>` 会一路退回 `c3eb289`（连 T1/T2 一起退），故必须用快照逐文件恢复：

```bash
# 逐个恢复 T3 改动（按需）
cp .tmp-i00-t3-before/src/index.css src/index.css
cp .tmp-i00-t3-before/src/styles/tokens-consistency.test.ts.bak src/styles/tokens-consistency.test.ts
cp .tmp-i00-t3-before/src/styles/tokens.legacy.css src/styles/tokens.legacy.css
cp .tmp-i00-t3-before/docs/DEVELOPMENT_LOG.md docs/DEVELOPMENT_LOG.md
cp .tmp-i00-t3-before/docs/DECISIONS.md docs/DECISIONS.md
cp .tmp-i00-t3-before/docs/TEST_PLAN.md docs/TEST_PLAN.md
```

**禁止** `git reset --hard` / `git clean -fd` / 整目录删除（R-INC-01）。T2 快照 `.tmp-i00-t2-before/` 仍保留；两个快照目录内的 `.test.ts` 已重命名为 `.bak`，避免被 Vitest 收集。

---

## 9. 停止点

按「一轮一 GAP」，**T3 已完成，停在 I-00 / T3 验收点**，未进入 I-01。I-00（GAP-01 令牌迁移）三个 Stage T1 → T2 → T3 全部闭环；下一轮须由用户确认后启动，且不得跨轮批量修改。
