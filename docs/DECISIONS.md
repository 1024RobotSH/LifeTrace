# 决策记录

> 清理说明（2026-12-04）：文中引用的 I-00 交接上下文与首轮盘点报告已清理，裁决结论本身保持有效；验收结论统一见 [`验收汇总报告.md`](验收汇总报告.md)。

## Phase 0 默认决策

- 当前仓库使用项目名 `LifeTrace` 和 `/LifeTrace/` GitHub Pages 基路径。
- 图标以本地 SVG 作为首阶段占位资源；PWA 正式图标可在后续视觉阶段替换。
- emoji 统一在 `src/emotion/emoji-map.ts` 管理；新增语义时同步更新此文档和映射表。
- 不支持的系统 emoji 降级为相近静态图标或等价文本。
- 无需用户确认的需求歧义暂不改变。

## Phase 5 决策（2026-12-02）

### ADR-01 可访问性对比度整改（WCAG AA）
- **背景**：审计发现正文 / 标签文字对比度多处 < 4.5:1（白字在糖果色底 ~2:1、`-focus` 字在 `-soft` 底 2.4–3.0:1、`ink-2` 次要文字 4.11、底部 Tab 文字 2.08），违反 PRD §9.1 与 WCAG AA。
- **决策**：保持色相不变、最小幅度加深令牌——`primary-focus` `#F07F3E`→`#A8592B`、`mint-focus` `#28B18F`→`#1C7D65`、`lemon-focus` `#B8860B`→`#916A09`、`ink-2` `#7C7C8A`→`#71717E`、`blue` `#5AA9F0`→`#417AAD`；所有彩底（primary / mint / 渐变封面 / 选中 chip）文字由白改 `ink`；底部 Tab 激活字色改 `primary-focus`、非激活改 `ink-2`；`ink-3` 仅留作占位符 / 禁用态。
- **理由**：糖果色底配白字物理上无法达到 4.5:1，改深字是唯一不改色相基调的方案；加深 `-focus` 使浅底标签达标；改动集中在 `src/styles/tokens.css`，全局自动收敛。
- **后果**：文字层次略加深、标签强调色更稳重、主按钮文字由白变深——外观中等变化，换取全应用文字可读。

### ADR-02 emoji 集中映射与无障碍
- **决策**：所有 emoji 与中文标签集中在 `src/emotion/emoji-map.ts`；语义 emoji（`EmojiBadge`）必带 `aria-label`，装饰 emoji（空状态插画旁、庆祝动效）必带 `aria-hidden`；评分 / 状态不得仅靠 emoji 颜色或形状区分，须同时有文字说明。
- **理由**：集中映射保证同一语义全应用一致；`aria-label` / `aria-hidden` 满足屏幕阅读器，避免装饰 emoji 被朗读打断。

### ADR-03 情感化文案统一
- **决策**：重试 / 加载失败 / 图片保存失败等反馈文案统一走 `src/emotion/copy.ts` 的 `emotionalCopy`（`retryHint` / `loadRetry` / `attachmentSaveRetry` / `attachmentLinkRetry`），替代"操作失败，请重试。"等命令式冷漠表达。
- **理由**：PRD 第 17 章要求有温度的语气；统一字段避免散落硬编码，便于后续语气调整。

### ADR-04 动效与空状态插画体系
- **决策**：动效关键帧集中在 `src/styles/delight.css`，时长 200–500ms（庆祝类 ≤ 1400ms），缓动 `ease-out`，尊重 `prefers-reduced-motion`；空状态一律配本地 SVG 插画 + 温暖文案 + 新增入口三件套，不引入外部图床。
- **理由**：零外部依赖约束；集中管理保证动效风格一致；`prefers-reduced-motion` 尊重前庭功能障碍用户。

## 增量轮次 I-00 前置裁决（2026-12-03）

> **来源**：用户对《增量轮次-I00-首轮盘点报告》§4.8 的 Q1~Q4 答复。四项均为**已确认的最终结论**，I-00 起直接执行，无需再次询问；完整上下文见 `docs/增量轮次-I00-新窗口交接上下文.md`。

### ADR-I00-01 配置层硬编码（Q1）
- **决策**：`tailwind.config.js` / `vite.config.ts` / `index.html` 中的主题色、字体等**保留字面量**（CSS 变量在这些文件中不可用），但每个值必须就近标注来源 `/* 来源：DESIGN.md §A <token> */`；`fontFamily` 收敛为唯一值 `"PingFang SC", sans-serif`；`tokens-consistency.test.ts` 扩展为校验「配置层字面量值 == §A 对应令牌值」，而非简单禁止硬编码。
- **新增发现**：`tailwind.config.js:8` 的 `primary-focus: '#F07F3E'` 与 `tokens.css` 的 `--color-primary-focus: #A8592B` **取值不一致**（v1.5 ADR-01 只改了 CSS、未同步配置层）。Q1 的扩展测试必须能捕获这类「配置层 / 令牌层漂移」，迁移时一律以 §A 为准统一。
- **理由**：构建配置与 HTML meta 无法读取 CSS 变量，删除字面量会破坏构建；用「来源标注 + 值一致性校验」既保留可运行性，又把硬编码纳入唯一事实来源的约束。

### ADR-I00-02 `--color-primary-focus` 重选（Q2）
- **决策**：确认按 `DESIGN.md` §2.2 浅底深字配对表重选，**禁止机械替换**：
  - 浅底上的文字 / 描边 / 强调（当前绝大多数 `color:` 用法）→ `--orange-ink` `#A8480E`（§2.2 影音标签唯一配对，5.24:1 ✅）；
  - 明快填充色底上的文字 → `--ink-deep` `#1F1F27`（§2.1 铁律 1）；
  - 禁止沿用 `#A8592B`，禁止改成 `--orange-d` `#F07F3E`（填充色，作浅底文字对比度不达标）。
- **需单独裁决的两处**：`storage-backup.css:243` 是唯一 `background:` 用法，`Illustration.tsx:324` 是 `stroke`；两者须按 §2.1 / §2.2 逐处判定，无法判定则按 R-INC-08 上报，不得自行折中。
- **理由**：该色值是 v1.5 ADR-01 的加深产物，§A 中无对应值；§2.2 是浅底配对的唯一事实来源。

### ADR-I00-03 GAP-03 术语清零提前（Q3）
- **决策**：确认提前到 **I-00**，与 Stage T1/T2 同轮完成。改动仅 4 处：`App.tsx:250,252`、`src/emotion/emoji-map.ts:4,5`；底部 5 Tab 中文名统一为短名「总览 / 档案 / 事件 / 年度 / 我的」，「关键事件」「年度考核」仅作业务概念名保留（DESIGN.md §16.2）。
- **理由**：改动少、零业务风险；提前可避免 I-01~I-08 的 UI 实现继续携带旧名，减少返工。

### ADR-I00-04 开 I-00 前先提交基线 commit（Q4）
- **决策**：确认。交接前的全部未提交变更（README、tokens-consistency.test.ts、7 个旧路径删除、`docs/spec/`、`docs/legacy/`、盘点报告、本决策记录、交接上下文）合并为**一次基线提交**；提交后工作区应干净。
- **理由**：I-00 的令牌迁移存在 T1/T2/T3 回滚需求，必须让回滚边界不包含上一轮的文档同步改动；此后所有 I-00 改动以该 commit 为起点。
- **后果**：首轮冻结（R-INC-03 的「首轮只输出差异报告」）**已解除**；新窗口从 I-00 起按「先出计划 → 确认 → 执行」推进，不再重跑盘点。

### ADR-I00-05 `.about-card` 手写渐变按 §2.4 整改（T3 阻塞项裁决，2026-12-03）

- **背景**：T2 的 R-INC-08 上报项 2 —— `src/index.css:231` `.about-card` 手写 `linear-gradient(135deg, var(--coral-l), var(--orange-l))`（浅粉→浅橙），违反 `DESIGN.md` §2.4「禁止在组件里手写 `linear-gradient(...)` 字面量」；§A 的 6 组 `--grad-*` 全为饱和色，无一对应现有浅色渐变，替换需连带改卡片文字色，属 UI 形态整改。该项是 T3 唯一阻塞项（未清零前不能补「零 `linear-gradient`」断言）。
- **用户裁决**：「按 §2.4 改 `--grad-warm` 和 `--ink-deep`，T3 开始」。
- **决策**：`.about-card` 背景改为 `var(--grad-warm)`（`linear-gradient(135deg, #FFA66D, #FF7A95)`）；卡片内 `.about-card-title` / `.about-card-text` / `.about-card-version` 三处文字色由 `--ink` / `--ink-2` / `--ink-3` 统一收敛为 `--ink-deep`（`#1F1F27`）。依据 §2.4 表格（`--grad-warm` 唯一文字色 `--ink-deep`）与 §2.1 铁律 1（明快彩色底上文字只能用 `--ink-deep`，禁止白字）。
- **理由**：整改后饱和底配深字，三行文字对比度由不足（尤其 `--ink-3` 浅灰）提升到 6.5–10.6:1；文字层次改由既有字号 `--fs-18` / `--fs-13` / `--fs-11` 区分，不引入任何额外色值。
- **后果**：「我的」页「关于时迹」卡片由浅粉橙变为饱和橙粉渐变，属**用户已批准的预期视觉变化**；T3 零回归对比中 6 路由 795 元素仅此 4 处差异（1 处 `backgroundImage` + 3 处 `color`），其余 18 项属性差异全为 0。
- **同轮处置的另两项 T2 上报（不阻塞 T3，按 T2 结论留待 I-01+，不再询问）**：
  1. `storage-backup.css:243` `.danger-button`（`--orange-ink` 作 background + 白字 `--on-primary`，违反 §2.1 铁律 2）—— T3 不自行折中，待 I-01+ 按 §2.1 决定 `--coral` + `--ink-deep` 或新增「深色危险按钮底」令牌。
  2. `src/index.css` 引用「仅设计稿展示用」的 `--doc-bg` / `--frame` / `--frame-edge`（§5.1 要求上报）—— 现状为桌面预览手机外框装饰、视觉零变化，待 I-01+ 决定保留（记 ADR）或移除。
- **测试固化**：`tokens-consistency.test.ts` 新增断言锁定 `.about-card` 背景为 `var(--grad-warm)` 且三处文字色为 `var(--ink-deep)`，防止后续回退；同轮新增「零手写 `linear-gradient`」「零额外 `font-family`」「全仓零旧前缀 `var()`」「所有 `var()` 指向 §A」四条断言。

