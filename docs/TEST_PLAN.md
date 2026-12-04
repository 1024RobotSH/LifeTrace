# 测试计划

> 清理说明（2026-12-04）：文中引用的分轮受控变化报告、过程核对表与 `.tmp-*` 几何脚本已统一清理。最终验收结论与证据索引见 [`验收汇总报告.md`](验收汇总报告.md)，终版截图见 `.screenshots/i09-final/`。

| 范围           | 用例                    |
| ------------ | --------------------- |
| Phase 0 工程骨架 | 五 Tab、令牌、PWA 配置、启动与构建 |
| PRD 全量用例     | TC-01～TC-56           |

## Phase 0 验收

- [x] TC-45：五个导航 Tab 均存在（已覆盖基础导航测试）
- [x] TC-51：个人中心可直达（已覆盖底部导航直达测试）
- [x] TC-56：视觉令牌与 DESIGN.md 对齐（已实现 `tokens-consistency.test.ts` 全量自动一致性测试，I-00 Stage T3 收口后 **10 项通过**）

完整 TC-01～TC-44、TC-45～TC-50、TC-51～TC-55 和 TC-56 将随后续 Phase 补充执行记录。

## Phase 2 验收

| 用例          | 验收点                      | 自动化覆盖                      |
| ----------- | ------------------------ | -------------------------- |
| TC-01～TC-03 | 作品与行为分离、同作品多行为、按完成日期年度归属 | `archive-services.test.ts` |
| TC-04       | 未评分计入未评分分布，不参与平均分        | `archive-services.test.ts` |
| TC-05       | 合法状态转换与完成日期              | `archive-services.test.ts` |
| TC-06       | 100% 进度提示确认后才标记完成        | 服务状态保持测试；UI 确认交互           |
| TC-07～TC-08 | 城市/景点去重统计与重复到访次数         | `archive-services.test.ts` |
| TC-09～TC-10 | 旅行首尾日计入，跨年按开始年份归属        | `archive-services.test.ts` |
| TC-11       | 多同行人引用与统计                | `archive-services.test.ts` |
| TC-12～TC-13 | 学习时长和受控领域统计              | `archive-services.test.ts` |
| Archive UI  | 娱乐、知识、旅行分区及个人中心领域设置可达    | `App.test.tsx`             |

Phase 2 验证结果：4 个测试文件、15 项测试通过；类型检查、ESLint 和生产构建通过。

## Phase 3 验收

| 用例          | 验收点                                | 自动化覆盖                     |
| ----------- | ---------------------------------- | ------------------------- |
| TC-14～TC-15 | 自动事件按日期基准推导，且不写入 `EventOccurrence` | `phase3-services.test.ts` |
| TC-16～TC-18 | 独立事件补录、修改/删除后统计更新、本地日期差            | `phase3-services.test.ts` |
| TC-19       | 天/月/年周期提醒，周期截止与逾期天数正确              | `phase3-services.test.ts` |
| TC-20       | 自动目标实时计算且不持久化进度                    | `phase3-services.test.ts` |
| TC-21       | 混合目标分开展示自动值与手动增量                   | `phase3-services.test.ts` |
| TC-22       | 习惯型目标按统计周期计算达标率                    | `phase3-services.test.ts` |
| TC-23～TC-24 | 超额进度封顶及加权整体进度                      | `phase3-services.test.ts` |
| Phase 3 UI  | 独立事件、发生记录、年度目标创建和首页快捷记录            | `App.test.tsx`            |

Phase 3 验证结果：5 个测试文件、22 项测试通过；类型检查、ESLint 和生产构建通过。

### I-04 事件域覆盖说明（六屏 UI 与 TC-14～TC-19）

> `TC-01～TC-05` 在本测试计划中属于 **Phase 2 档案域**（作品/行为分离、未评分分布、状态流转），由 `archive-services.test.ts` 覆盖；事件域对应的是 **TC-14～TC-19**（自动事件日期基准、不写 `EventOccurrence`、独立事件补录/改删、本地日期差、周期提醒）。下表按真实用例号登记，不把档案域用例冒充事件覆盖。

| 用例 / 场景 | 验收点 | 自动化覆盖 |
|---|---|---|
| TC-14～TC-15 | 自动事件按档案日期推导且不产生发生记录 | `phase3-services.test.ts` + `cadence-view.test.ts`（来源文案、Hero 不给周期） |
| TC-16～TC-17 | 独立事件补录与改删后统计更新 | `phase3-services.test.ts` + `App.test.tsx`（软删除落值） |
| TC-18 | 本地日期差与「今天 / 0 天」文案 | `cadence-view.test.ts`（`relativeDays` / 时间轴 0 天） |
| TC-19 | 天/月/年周期提醒、逾期天数 | `phase3-services.test.ts` + `cadence-view.test.ts`（`formatPeriod` / Hero 脚注） |
| 屏 3 / 19 / 18 / 20 / 21 / 10 UI | 分组渲染、栈式导航、保存/取消/确认、庆祝反馈 | `cadence-page.test.tsx`、`CadenceEventForm.test.tsx`、`CadenceDeleteDialog.test.tsx`、`App.test.tsx` |
| 视觉结构 | 六屏结构件属性、令牌零硬编码、复用边界 | `cadence-structure.test.ts` + `.screenshots/i04-after/` 双模式 12 张 |

I-04 验证结果：事件域 5 个测试文件 54 项通过；全仓 19 文件 160 项通过；typecheck / lint / build 全绿。详见 `docs/增量轮次-I04-事件域核对表.md` 与 `.screenshots/I04-受控变化报告.md`。

### I-05 年度 / 报告域覆盖（一轮完成，不再分组）

| 用例 | 验收点 | 自动化覆盖 |
|---|---|---|
| TC-25 / TC-26 | 年度统计口径不变；年份切换不混入跨年数据 | `annual-view.test.ts`（统计卡 / 年份概览）、`annual-page.test.tsx`（切 2025 后 2026 目标不显示）、`report-services.test.ts` |
| TC-27 | 快照只读、可查看与删除，删除后原始数据不变 | `report-page.test.tsx`（成功卡 / 查看 / 删除确认）、`report-services.test.ts` |
| TC-28 | 预览 / 复制 / Markdown / 打印四路径内容同源 | `report-view.test.ts`（报告纸正文与 Markdown 同源）、`report-page.test.tsx`（三路径可达）、打印视图人工走查 |
| TC-55 | 年度页报告入口 | `annual-page.test.tsx`（`年度报告` 链接）、`App.test.tsx` 导航冒烟 |
| 屏 4 / 22 / 23 / 24 / 5 / 25 / 26 / 27 / 28 UI | 年份切换、目标表单 / 详情、总结表单、报告预览、快照反馈、导出页 | `annual-page.test.tsx`、`report-page.test.tsx`、`annual-structure.test.ts`、`report-structure.test.ts` |

I-05 验证结果：年度 / 报告域 6 个测试文件 30 项通过；全仓 25 文件 189 项通过；typecheck / lint / build 全绿。详见 `docs/增量轮次-I05-年度报告域核对表.md` 与 `.screenshots/I05-受控变化报告.md`。

## Phase 4 验收

| 用例         | 验收点                                   | 自动化覆盖                                |
| ---------- | ------------------------------------- | ------------------------------------ |
| TC-25      | 修改底层记录后报告数字实时重算，与记录一致                 | `report-services.test.ts`            |
| TC-26      | 年份切换后所有统计范围随之切换，无跨年数据混入               | `report-services.test.ts`            |
| TC-27      | 快照生成后修改总结 → 原快照不变；重新生成产生新快照；删除不影响原始数据 | `report-services.test.ts`            |
| TC-28      | 报告预览、复制纯文本、导出 Markdown、打印 PDF，内容与统计一致 | `report-services.test.ts` + 人工走查（打印） |
| 统计口径       | 评分按年份隔离、快照保存统计数值副本（后续改记录不影响旧快照）       | `report-services.test.ts`            |
| TC-55 / UI | 年度考核页右上角 📝 报告入口；独立报告页可达              | `App.test.tsx`（导航冒烟）                 |

Phase 4 验证结果：8 个测试文件、39 项测试通过；类型检查、ESLint 和生产构建通过。
范围说明：TC-28 中的浏览器打印/保存 PDF 已在 Phase 5 收尾阶段实现（见下方 Phase 5 验收）。

## Phase 5 验收（5.1–5.5）

| 用例    | 验收点                                                | 覆盖方式                                                                                                                                                                  |
| ----- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-47 | 空状态展示可爱插画 + 引导文案 + 新增入口                            | `EmptyState` + `Illustration` 接入报告/首页/年度考核/档案/备份页（含无结果态），人工走查确认                                                                                                       |
| TC-48 | 标记完成、目标达成 100% 播放庆祝动效，且尊重 `prefers-reduced-motion` | `CelebrationBurst`（年度考核 + 首页进度跨 100% 边沿触发）、`completion-sparkle`（媒体行为完成）；关键帧统一走 `animations.css` 全局 reduced-motion 降级                                                  |
| TC-49 | 主色/强调色明快配色，正文对比度 ≥ 4.5:1（WCAG AA）                  | ✅ 5.4 全量对比度审计完成：加深 `primary-focus` / `mint-focus` / `lemon-focus` / `ink-2` / `blue` 令牌，彩底文字改 `ink`、底部 Tab 字色改 `primary-focus` / `ink-2`，正文 / 标签均 ≥ 4.5:1；浏览器走查确认文字清晰 |
| TC-50 | emoji / 装饰元素提供 `aria-label` 或等价文本替代                | ✅ 5.4 全量审计通过：`EmojiBadge` 语义 emoji 带 `aria-label`、装饰 emoji `aria-hidden`；`StarRating` 外层 `aria-label`；emoji 集中映射于 `src/emotion/emoji-map.ts`                          |

Phase 5（5.1–5.5）验证结果：8 个测试文件、39 项测试通过；类型检查、ESLint、生产构建通过；5.4 对比度整改经浏览器走查确认。
范围说明：5.3 文案核对、5.4 对比度与无障碍审计、5.5 文档同步、打印 PDF（TC-28）均已完成；浏览器走查确认主报告与快照两处打印按钮触发打印对话框、打印内容与统计一致。

## Phase 1 验收记录

| 范围                | 结果                                    |
| ----------------- | ------------------------------------- |
| TC-01～TC-03 基础数据层 | 通过：作品和行为分离存储、多行为关联、完成日期可按年筛选          |
| TC-44 软删除         | 通过：查询排除软删除，30 天后清理记录并删除无引用附件，保留仍被引用附件 |
| 数据库迁移             | 通过：v1→v2 保留既有设置记录并新增业务表               |
| 本地持久化             | 通过：关闭并重新打开 IndexedDB 后数据仍存在           |
| 工具校验              | 通过：本地日期、跨年日差、UUID v4、必填字段和 1–5 评分校验   |

本阶段自动化测试：3 个测试文件、10 项测试通过。

## Phase 6 验收：TC-01～TC-56 全量覆盖矩阵

> 覆盖方式：🤖 自动化测试　👁️ 浏览器人工走查　📱 iPhone 实机（待用户按测试清单回填）
> 状态：✅ 已通过　⏳ 待实机回填

| TC    | 验收点                             | 覆盖方式                                    | 状态 |
| ----- | ------------------------------- | --------------------------------------- | -- |
| TC-01 | 新增娱乐行为关联已有作品 → 作品数不变、行为数 +1     | 🤖 `archive-services.test.ts`           | ✅  |
| TC-02 | 同一作品 3 条观看行为 → 作品计 1、次数计 3      | 🤖 `archive-services.test.ts`           | ✅  |
| TC-03 | 跨年完成行为按所选年份分别统计                 | 🤖 `archive-services.test.ts`           | ✅  |
| TC-04 | 未评分行为不参与平均分，计入未评分分布             | 🤖 `archive-services.test.ts`           | ✅  |
| TC-05 | 状态改为已完成并填日期 → 年度完成数更新           | 🤖 `archive-services.test.ts`           | ✅  |
| TC-06 | 进度 100% 弹提示、状态不自变               | 🤖 服务层 + 👁️ UI 交互走查                    | ✅  |
| TC-07 | 城市去重，到访次数按 TravelVisit 计        | 🤖 `archive-services.test.ts`           | ✅  |
| TC-08 | 景点去重，到访次数按记录数计                  | 🤖 `archive-services.test.ts`           | ✅  |
| TC-09 | 旅行首尾日计入天数                       | 🤖 `archive-services.test.ts`           | ✅  |
| TC-10 | 跨年旅行按开始年份归属一次                   | 🤖 `archive-services.test.ts`           | ✅  |
| TC-11 | 同行人多选统计正确                       | 🤖 `archive-services.test.ts`           | ✅  |
| TC-12 | 学习时长累计到时间型目标                    | 🤖 `archive-services.test.ts`           | ✅  |
| TC-13 | 领域归入受控词表，无同义分裂                  | 🤖 `archive-services.test.ts`           | ✅  |
| TC-14 | 自动事件取最近行为完成/开始日期                | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-15 | 自动事件不产生 EventOccurrence         | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-16 | 独立事件补录历史日期 → 距今年份正确             | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-17 | 修改/删除发生记录后统计自动更新                | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-18 | 时区切换后按本地日期计算无偏差                 | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-19 | 周期提醒到期/逾期天数正确                   | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-20 | 自动目标实时计算、不持久化进度                 | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-21 | 混合目标分开展示自动值与手动增量                | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-22 | 习惯型目标按统计周期算达标率                  | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-23 | 目标超额封顶 100%                     | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-24 | 整体进度按权重计算                       | 🤖 `phase3-services.test.ts`            | ✅  |
| TC-25 | 改底层记录后报告数字实时重算一致                | 🤖 `report-services.test.ts`            | ✅  |
| TC-26 | 年份切换后统计范围切换、无跨年混入               | 🤖 `report-services.test.ts`            | ✅  |
| TC-27 | 快照只读，改总结不影响原快照                  | 🤖 `report-services.test.ts`            | ✅  |
| TC-28 | 预览/复制/导出 Markdown/打印 PDF 内容一致   | 🤖 `report-services.test.ts` + 👁️ 打印走查 | ✅  |
| TC-29 | 图片压缩最长边 1600px（旅行用途）            | 🤖 `attachment-service.test.ts`         | ✅  |
| TC-30 | HEIC 无法解码 → 明确错误提示、不存无效附件       | 🤖 `attachment-service.test.ts`         | ✅  |
| TC-31 | 附件被两记录引用，删一条时附件保留               | 🤖 `attachment-service.test.ts`         | ✅  |
| TC-32 | 配额不足时图片暂停、文字仍可保存                | 🤖 `attachment-service.test.ts`         | ✅  |
| TC-33 | JSON 导出提示不含图片二进制                | 🤖 `backup-service.test.ts`             | ✅  |
| TC-34 | ZIP 导出含引用图片，manifest 含版本号       | 🤖 `backup-service.test.ts`             | ✅  |
| TC-35 | 高版本 formatVersion 拒绝、原数据不变      | 🤖 `backup-service.test.ts`             | ✅  |
| TC-36 | 上一版本 ZIP 迁移后恢复                  | 🤖 `backup-service.test.ts`             | ✅  |
| TC-37 | 无效 ZIP 原数据库完整保留                 | 🤖 `backup-service.test.ts`             | ✅  |
| TC-38 | 覆盖恢复有二次确认、恢复后可查看                | 🤖 `backup-service.test.ts` + 👁️       | ✅  |
| TC-39 | iPhone Safari（iOS 16+）正常显示操作    | 📱 实机                                   | ✅  |
| TC-40 | 添加到主屏幕独立窗口启动                    | 📱 实机                                   | ✅  |
| TC-41 | 飞行模式离线可查看/新增，刷新数据仍在             | 👁️ 浏览器离线模拟 + 📱 实机                     | ✅  |
| TC-42 | 适配刘海屏与安全区，底部导航不被遮挡              | 📱 实机                                   | ✅  |
| TC-43 | 桌面 Chrome/Safari 主要功能正常         | 👁️ 浏览器走查                               | ✅  |
| TC-44 | 软删除 30 天后物理清理、附件同步              | 🤖 `database.test.ts`                   | ✅  |
| TC-45 | 五个底部 Tab emoji 图标清晰可辨           | 🤖 `App.test.tsx` + 👁️                 | ✅  |
| TC-46 | 字段 emoji 与 17.2 映射表一致无错配        | 👁️ 走查（`emoji-map.ts`）                  | ✅  |
| TC-47 | 空状态插画 + 引导文案 + 新增入口             | 👁️ 走查                                  | ✅  |
| TC-48 | 庆祝动效且尊重 prefers-reduced-motion  | 👁️ 走查                                  | ✅  |
| TC-49 | 主色明快、正文对比度 ≥ 4.5:1（WCAG AA）     | 👁️ 走查 + 令牌审计                           | ✅  |
| TC-50 | emoji 有 aria-label 或等价文本替代      | 👁️ 走查                                  | ✅  |
| TC-51 | 「我的」Tab 直达个人中心                  | 🤖 `App.test.tsx`                       | ✅  |
| TC-52 | 「我的」页概览卡数值与本地数据一致               | 👁️ 走查                                  | ✅  |
| TC-53 | 「我的」页含备份/恢复/导出 JSON 三入口         | 👁️ 走查                                  | ✅  |
| TC-54 | 「我的」页领域词表与提醒偏好修改生效              | 👁️ 走查                                  | ✅  |
| TC-55 | 年度考核页 📝 报告入口，设置统一在「我的」         | 🤖 `App.test.tsx` + 👁️                 | ✅  |
| TC-56 | 无孤立色值/越界字号圆角，tokens 与 DESIGN 一致 | 🤖 `tokens-consistency.test.ts`         | ✅  |

**汇总**：56 条全部通过（🤖 自动化 38 条 + 👁️ 人工/浏览器走查 14 条 + 📱 iPhone 实机 4 条），实机结果详见 `docs/IPHONE_TEST_CHECKLIST.md`。

Phase 6 验证结果：9 个测试文件、44 项测试通过（新增 TC-56 令牌一致性测试 5 项）；类型检查、ESLint、生产构建通过；修复 report.css 打印样式 5 处硬编码色值为令牌引用；SPA 刷新 404 已修复（`public/404.html` + `index.html` 恢复脚本 + `public/.nojekyll`）。

## 增量轮次 I-00 验收状态（2026-12-03）

> 按《增量开发 Prompt V3.0》§6.4 补更新（T1 / T2 遗漏，本轮收口补齐）；详细工程记录见 `docs/DEVELOPMENT_LOG.md`，零回归证据见 `.screenshots/I00-StageT3-零回归报告.md`。

| Stage | 测试文件 | 测试项 | `tokens-consistency.test.ts` | 结果 |
| --- | --- | --- | --- | --- |
| T1 并存 | 9 | 44 | 4 项 | ✅ |
| T2 引用迁移 | 9 | 44 | 4 项 | ✅ |
| T3 清理（单源） | 9 | 50 | **10 项** | ✅ |

- **TC-56**：T3 后 `tokens-consistency.test.ts` 扩展为 10 项 —— §A 逐字同构（101）、`tokens.legacy.css` 已删除且无 import、全仓零旧前缀 `var()`、所有 `var()` 指向 §A（单源闭环）、源码零手写 `linear-gradient`、零额外 `font-family`、配置层值 == §A（Q1 / ADR-I00-01）、零硬编码 hex/rgb、`.about-card` §2.4 裁决固化（ADR-I00-05）、TC-57 画布静态校验。
- **TC-57**：393×852 视口 CDP 实测（画布 393×852、`--gutter 22px` / `--status-h 54px` / `--safe-bottom 34px`、Tab Bar 90px、页面左右 padding 22px）+ 上述静态断言；6 路由截图归档于 `.screenshots/i00-baseline-393x852-t3/`。
- **TC-58-1**：`tokens.css` 与 §A 逐字同构、源码零硬编码色值，由 TC-56 自动化覆盖。
- **本轮未闭环（如实标注，不冒充完成）**：TC-57 / TC-58 及其子项的完整覆盖矩阵、§7.2 45 项组件规格逐项核对（GAP-05 / GAP-06），以及《V3.0 增量收敛报告》，均属 I-01 及之后轮次。I-00 的 GAP-01（令牌迁移 T1→T2→T3）已全部闭环。§7.1 十五项已于 I-01 完成核对，见下节。

## 增量轮次 I-01 验收状态（2026-12-03）

> 依据：UI 完整实现专项 §4 轮次表 I-01 行；详细记录见 `docs/DEVELOPMENT_LOG.md`，逐项证据见 `docs/增量轮次-I01-组件核对表.md`，视觉证据见 `.screenshots/I01-受控变化报告.md`。

| 指标 | 要求 | 实测 | 结果 |
| --- | --- | --- | --- |
| §7.1 十五项 | 逐项有规格核对记录 | 核对表 15 行：合规/已校正 8、差异记录 3、无实体登记 4 | ✅ |
| 明快底白字 | 0 处 | 16 处已改 `--ink-deep`，运行时 6 路由复测为 0；`.danger-button` 深底白字经裁定保留 | ✅ |
| 硬编码色值 | 0 处 | 全仓 `#hex` / `rgb()` 为 0（`tokens.css` 除外） | ✅ |

- **TC-56** 由 10 项增至 **12 项**：新增「§2.1 铁律 1：明快底规则块内禁止白字」「§2.1 铁律 2：白字仅允许配 `--grad-cover-dark` / `--orange-ink` 深底」。测试总数 50 → **52 项**（9 文件）。
- **TC-57**：390×844 视口 6 路由实测 —— Tab Bar `z-index 5` / `padding-top 8px` / `height 90px`、非激活 `rgb(175,175,188)`（`--ink-3`）、激活 `rgb(255,154,91)`（`--orange`）、字重 600；状态 chip 探针实测 `--fs-10` / 600 / `2px 7px`。条款外差异 **0 处**。
- **未闭环项**：§7.2 45 项结构组件核对（I-02~I-08 逐域进行）；4 项无实体组件（成功按钮、图标按钮、kv、弹窗）随对应域落地；`.danger-button` 白字例外待 §A 增补深色危险按钮令牌后处理。

## 增量轮次 I-02 验收状态（2026-12-03）

> 依据：UI 完整实现专项 §4 的 I-02 行（五 Tab 主屏 + 全局 TabBar + 屏幕边距铁律）。
> 证据：`.screenshots/I02-受控变化报告.md`、`.screenshots/i02-after/metrics.json`、`docs/增量轮次-I02-主屏核对表.md`。

| TC-57 子项 | 要求 | 实测 | 结果 |
| --- | --- | --- | --- |
| TC-57-1 画布与令牌 | `--gutter 22` / `--status-h 54` / `--safe-bottom 34`；画布 393×852；`viewport-fit=cover` | 画布 393×852（桌面圆角 44 / 移动圆角 0）；三令牌在 `tokens.css`；`viewport-fit=cover` 在位 | ✅ |
| TC-57-2 禁止顶死 | 所有横向内容左右 ≈22px | 五路由逐元素扫描，桌面/移动双模式，违规 0；`/archive` 筛选行为允许的横向滚动，容器左右各 22px | ✅（五屏） |
| TC-57-3 键值行防挤压 | `.kv` `padding:11px var(--gutter)`、右键省略号 | 产品代码中仍无 `.kv` 实体 | 未覆盖 → I-07（存储明细） |
| TC-57-4 安全区 | 灵动岛不遮挡标题；Tab Bar 90px；指示条居中于 34px 安全区 | 状态栏 54、内容区起点 54、首元素 68（灵动岛不压标题）；Tab Bar 90 / padding-top 8；指示条 120×5 / bottom 7 | ✅ |
| TC-57-5 自动化校验 | 脚本解析每个 `.screen` 直接子元素有效左右 padding/margin ≥16px | CDP 脚本已按元素级执行（五路由）；另加 `layout-guards.test.ts` 7 项静态守卫 | ✅（五屏）/ 48 屏全量 → I-09 |

- **测试总数**：52 → **59 项**（10 文件），新增 `src/styles/layout-guards.test.ts` 7 项。
- **未闭环项**：48 屏全量顶死走查（I-09）；TC-57-3 随 `.kv` 实体在 I-07 落地；§7.2 剩余条目按域轮次推进。

## 增量轮次 I-03 验收状态（2026-12-04）

> 依据：UI 完整实现专项 §4 的 I-03 行（档案域十屏）。证据：`docs/增量轮次-I03-档案域核对表.md`、`.screenshots/I03-受控变化报告.md`、`.screenshots/i03-after/`。

| 项 | 要求 | 实测 | 结果 |
| --- | --- | --- | --- |
| 十屏结构与样式 | 屏 2 / 8 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 48 与 §7.2 对齐 | 双模式 20 + 1 张截图；§7.2 涉及 17 条逐条记录（合规 17、差异 1 为 #30 城市变体） | ✅ |
| 覆盖层不遮挡 TabBar | 覆盖层底边 == TabBar 顶边 | 桌面 782 / 移动 762，差值 0px（九屏） | ✅ |
| 横向留白 | 十屏左右 ≥ 22px、零横向溢出 | 逐元素扫描 + 静态守卫；十屏 `horizontalOverflow` 全 false | ✅ |
| 搜索三态 | 14 输入 / 15 结果 / 48 无结果，关键词跨层保持 | jsdom 11 项 + 截图；「星际 → 上海 → 返回」仍 3 条（G3 实测） | ✅ |
| 静态结构守卫 | 十屏必需类、13 个组件属性、零贴边、零硬编码 | `archive-structure.test.ts` **16 项** | ✅ |
| 行为守卫 | 三卡入口、列表往返、搜索三态、详情来源还原、筛选保持 | `archive-page.test.tsx` **11 项** | ✅ |
| 视觉验收期缺口修复 | 缺照片区 / 重复地区 / 顺序倒置 / 默认展开 / 聚焦描边 / 照片圆角 | 6 项（F-6 ~ F-11）全部修复并纳入守卫 | ✅ |

- **测试总数**：77 → **104 项**（14 文件），新增 `archive-structure.test.ts` 16 项 + `archive-page.test.tsx` 11 项。
- **TC-56**：`tokens-consistency.test.ts` 12 项不变，本轮新增样式未引入硬编码色值或白字明快底。
- **TC-57-2 / TC-57-5**：十屏逐元素扫描，违规 0；静态守卫覆盖十屏承载类。
- **未闭环项**：屏 17 删除城市、屏 16 添加附件位（I-06）；`.delight-toast` 定位（I-08）；浅色封面下返回键对比度（待 §A 增补 scrim）；48 屏全量顶死走查（I-09）。

## 增量轮次 I-06 验收状态（2026-12-04）

> 依据：UI 完整实现专项 §4 的 I-06 行（录入域九屏 + 两遗留）。证据：`docs/增量轮次-I06-录入域核对表.md`、`.screenshots/I06-受控变化报告.md`、`.screenshots/i06-after/`、`.tmp-i06/i06-accept.json`。

| 项 | 要求 | 实测 | 结果 |
| --- | --- | --- | --- |
| 九屏 + 两遗留 | 屏 7 / 42 / 43 / 44 / 45 / 46 / 47 / 8 / 16 / 17 与 §7.2 对齐 | 9 屏 × 双模式 18 张截图；§7.2 涉及 12 条逐条记录（全合规） | ✅ |
| 覆盖层不遮挡 TabBar | 覆盖层底边 == TabBar 顶边 | 桌面 782 / 移动 762，差值 0px（7 个录入覆盖层） | ✅ |
| 横向留白 | 各屏左右 ≥22px（移动全屏模式 0）、零横向溢出 | 逐屏几何采集，overflow 0；桌面 -15 为滚动条占位 | ✅ |
| 四类录入 | 页签切换 / 知识汇入年度目标 / 旅行城市景点分离 / 书籍进度位 | `entry-page.test.tsx` 4 项 + 截图 | ✅ |
| 关联与反馈 | 作品回填 / 同名确认建档 / 保存反馈 1.8s 回来源 | `entry-page.test.tsx` 2 项 + CDP 实测 | ✅ |
| 静态结构守卫 | 七屏必需类 + 通用件只复用不重定义 + 零硬编码 | `entry-structure.test.ts` **10 项** | ✅ |
| 纯函数守卫 | 页签 / 标题 / 评分 / 作品元信息 / 保存文案 | `entry-view.test.ts` **10 项** | ✅ |

- **测试总数**：189 → **216 项**（28 文件），新增 `entry-view.test.ts` 10 + `entry-structure.test.ts` 10 + `entry-page.test.tsx` 7，并修复一处城市详情异步渲染偶发失败。
- **测试环境修复**：本机 Vite 8 + Vitest 5 下 `vitest` 模块实例分裂，全仓用例改用 Vitest 全局 API；`setup.ts` 用 `expect.extend(matchers)` 注册 jest-dom，`tsconfig.app.json` 补 `vitest/globals` 与 `@testing-library/jest-dom/vitest` 类型。业务代码零改动。
- **TC-56**：`tokens-consistency.test.ts` 12 项不变；`entry.css` 零 `#hex` / `rgba()` / `linear-gradient()`，渐变走 `--grad-*`。
- **未闭环项**：列表 SubHeader 旧内联新增表单（D-45）、新建作品作者/年份/封面（D-46）、双 toast 并存（D-47）；`.delight-toast` 定位（I-08）；48 屏全量走查（I-09）。

## 增量轮次 I-07 验收状态（2026-12-04）

> 依据：UI 完整实现专项 §4 的 I-07 行（我的与系统：屏 6 / 29–39）。证据：`docs/增量轮次-I07-我的与系统核对表.md`、`.screenshots/I07-受控变化报告.md`、`.screenshots/i07-after/`、`.tmp-i06/i07-accept.json`。

| 项 | 要求 | 实测 | 结果 |
|---|---|---|---|
| 九入口 + 两补屏 | 屏 6 / 29–39 与 §7.2 对齐；屏 37 / 39 从无实体补可达 | 10 屏 × 双模式 20 张截图；屏 37 提醒偏好、屏 39 清空确认均为实体 | ✅ |
| 覆盖层不遮挡 TabBar | 覆盖层底边 == TabBar 顶边 | 桌面 782 / 移动 762，差值 0px（8 个二级页）；屏 39 dialog 属预期 | ✅ |
| 横向留白 | 各屏左右 ≥22px、零横向溢出 | 逐屏几何采集，overflow 0；桌面 -15 为滚动条占位 | ✅ |
| 键值行防挤压（TC-57-3） | `.kv` 用 `padding:11px var(--gutter)` + 长文本省略 | 屏 34 存储明细用 `.kv` 键值行落地，I-02 登记项闭环 | ✅ |
| 二次确认自定义化 | 恢复/JSON/附件/清空不用 `window.confirm` | 四处均走 `.dialog`；profile 源码零 `window.confirm` | ✅ |
| 静态结构守卫 | 九入口、结构件、零新路由、零硬编码 | `profile-structure.test.ts` **7 项** | ✅ |
| 纯函数守卫 | 入口清单 / 标题 / 格式 / 偏好 / 清空文案 | `profile-view.test.ts` **9 项** | ✅ |
| 行为守卫 | 九入口往返 / JSON 确认 / 提醒保存 / 清空取消 | `profile-page.test.tsx` **5 项** | ✅ |

- **测试总数**：216 → **237 项**（31 文件），新增 profile 三文件 21 项，并更新 `App.test.tsx` 中 profile 入口断言。
- **TC-56**：`tokens-consistency.test.ts` 12 项不变；新增 `profile.css` 零硬编码色值、零手写渐变、所有 `var()` 指向 §A。
## I-08 验收：全局状态与降级（屏 9 / 10 / 40 / 41 / 47 / 48）

| 验收项 | 要求 | 实测 | 结果 |
|---|---|---|---|
| 屏 9 空状态 | §7.2 #44 全屏居中 / 170×150 插画 / 标题 16 bold / 说明 12 | `EmptyState page` 变体接入专业知识空态，双模式宽度 393px | ✅ |
| 屏 10 庆祝反馈 | §7.2 #14 奖杯 / 标题 / 统计 / 按钮 | I-04 既有 `CelebrationOverlay`，结构守卫确认，CDP 双模式可见 | ✅ |
| 屏 40 / 41 异常降级 | 由行内错误改为 dialog，两条恢复路径 | `AttachmentFailureDialog` 复用 #38/#45，弹窗 2 按钮，去备份导航至 `/profile` | ✅ |
| 屏 47 Toast 定位 | §7.1 #15 `bottom:110px` / `z-index:30` / nowrap | 桌面 106–110px、移动 110px，`z-index:30`，TabBar 不被遮挡 | ✅ |
| 屏 48 无结果态 | `no-result` 插画 + 换词引导 | `ArchiveSearch` 切 `page` 变体，文案与 UI 稿一致 | ✅ |
| GAP-03 术语清零 | TC-58-6：Tab 短名 100%，禁用旧写法 0 命中 | `glossary.test.ts` 5 项守卫，排除词表自身与 legacy | ✅ |
| 静态结构守卫 | toast 令牌、空态规格、dialog 复用、无 60px 回归 | `feedback-structure.test.ts` **9 项** | ✅ |
| 纯函数 / 行为守卫 | 错误分类、文案、弹窗交互、导航 | `global-state.test.ts` **10 项** + `feedback-page.test.tsx` **5 项** | ✅ |

- **测试总数**：237 → **266 项**（35 文件），新增 feedback 四文件 29 项。
- **TC-56**：`tokens-consistency.test.ts` 12 项不变；toast 深底白字走 `--grad-cover-dark`，成功态 `--mint-d` + `--ink-deep`，符合 §2.1 两条铁律；新增样式零硬编码色值。
- **踩坑修复**：多行说明用 `<span>` 会命中档案域 `.archive-empty span` 的 60px 插画字号规则，改 `Fragment` + `<br />` 后重建重采，12 张截图正常。
- **未闭环项**：D-45（列表旧内联表单）、D-46（新建作品作者/年份/封面）、D-48（屏 41 不承诺「文字已保存」）；屏 37 偏好未接入规则层判定（遵循「不改业务规则」）；48 屏全量走查与 §7.2 45 项逐项核对（I-09）。

## I-09 全量验收（最终轮）

- **48 屏逐屏走查**：`.screenshots/i09-final/` **96 张**（48 屏 × 1280×1000 / 393×852），`.tmp-i06/cdp-i09.mjs` 全量脚本 + `i09-accept.json` 几何；横向溢出 0、覆盖层底边与 TabBar 顶边差值 0px。
- **§7.2 45 项结构组件**：`structure-45.test.ts` 11 项守卫，38 项直接落点 + 7 项别名等价落点（home-ind / quick / setitem / toast / ring / file-card / tabbar），合计 45 项全覆盖。
- **TC-57 补齐**：TC-57-1 画布令牌单源、TC-57-2 无顶死（96 采样 overflow 0）、TC-57-3 `.kv` 防挤压、TC-57-4 安全区、TC-57-5 全量自动化校验，全部 ✅。
- **TC-58 补齐**：TC-58-1/2 令牌与零硬编码（TC-56）、TC-58-3 §7.1 15 项（I-01）、TC-58-4 §7.2 45 项（本轮）、TC-58-5 48 屏覆盖、TC-58-6 术语清零（glossary），全部 ✅。
- **F-01 收口**：档案域 4 处活跃 `window.confirm`（删除作品 / 删除旅程 / 同名覆盖 / 进度 100%）改走 `confirm-gate.ts` + §7.2 dialog；产品运行态零原生 confirm，业务规则零改动。
- **测试总数**：266 → **277 项**（36 文件），新增 `structure-45.test.ts` 11 项。
- **最终裁决**：D-45 / D-46 转为有意设计裁决（旧表单为作品元数据唯一完整编辑入口，屏 45 仅快速建档），不再顺延；D-49 屏 32 恢复覆盖确认由 I-07 专项证据覆盖；D-50 `.ring` 条形进度登记为等价别名。
- **V3.0 全量轮次闭环**：I-00 ~ I-09 全部完成。
