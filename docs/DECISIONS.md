# 决策记录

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
