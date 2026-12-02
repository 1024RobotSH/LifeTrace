# 开发日志

## Phase 0

- 创建 React + TypeScript + Vite 工程骨架。
- 建立 Tailwind、视觉令牌、PWA、Dexie、Vitest 和 GitHub Actions 基础配置。
- 建立五个主导航页面骨架和「我的」个人中心入口。
- 建立 emotion、delight、数据库、文档和测试目录。
- 已通过：TypeScript 类型检查、ESLint、Vitest（2 项）和生产构建。
- 已生成 PWA manifest 与 Service Worker 资源。
- 已完成本地 SVG 应用图标占位和空状态插画占位。
- 修复 GitHub Actions `npm ci` 失败：移除失效的 OXLint 模板残留，重建 npm 官方注册表 lockfile，并将部署 Node.js 升级到 22。

## Phase 1

- 定义所有 PRD 核心实体与实体关系类型。
- 将 Dexie schema 从 v1 升级到 v2，保留 v1 `appSettings` 数据。
- 增加统一软删除 Repository、30 天清理和孤立附件回收。
- 增加 UUID、本地日期与字段校验工具。
- 验证迁移、本地持久化、软删除，以及 TC-01～TC-03 的基础存储行为。
- 已通过：干净依赖安装、类型检查、ESLint、10 项自动化测试和生产构建。

## Phase 2

- 新增影音、知识与旅行领域服务，覆盖作品去重、行为状态机和进度语义、知识领域词表、复用旅行实体及年度统计规则。
- 将 Archive 页面接入本地 Dexie 数据，提供列表、搜索、筛选、录入、编辑、删除及关联管理。
- 在个人中心加入知识领域词表管理；补充档案服务和页面导航测试。
- 已通过：类型检查、ESLint、4 个测试文件共 15 项测试、生产构建及 PWA 资源生成。

## Phase 3

- 新增自动关联事件与独立事件服务；实现周期到期计算、应用内提醒、发生记录 CRUD 与首页快捷记录。
- 新增年度目标服务，支持自动/手动/混合值、时间换算、习惯周期、里程碑及加权总进度。
- 将首页、关键事件和年度考核 Tab 接入真实数据；补充 TC-14～TC-24 领域测试与页面交互测试。
- 已通过：类型检查、ESLint、5 个测试文件共 22 项测试、生产构建及 PWA 资源生成。

## Phase 4

- 新增年度统计聚合服务 `statistics-service`，按 PRD 4.6.2 口径汇总影音、知识、旅行、关键事件与年度目标；所有统计按行为生效日期/学习日期/旅行开始日期/事件发生日期归属年份，切换年份无跨年数据混入。
- 新增报告服务 `report-service`：年度手动总结 CRUD（合并式更新，未传字段保留）、Markdown 报告模板生成、纯文本去标记、只读快照的生成/列表/查看/删除；快照保存统计数值副本、总结全文、Markdown 全文与应用版本，生成后不可变，删除不影响原始数据。
- 新增独立报告页 `/annual-report`：年份切换、统计卡片预览、六字段总结编辑、复制纯文本 / 导出 Markdown / 保存快照操作栏、历史快照只读查看。
- 年度考核页右上角新增 📝 年度报告入口（TC-55），设置相关操作仍统一在「我的」页。
- 补充 TC-25～TC-28 自动化测试（`report-services.test.ts`，7 项）。
- 范围说明：按用户决定，本阶段暂不实现浏览器打印/保存 PDF（TC-28 中该项延后），其余预览、复制纯文本、导出 Markdown 与快照均已完成。
- 已通过：类型检查、ESLint、8 个测试文件共 39 项测试、生产构建及 PWA 资源生成。

## Phase 5（5.1 + 5.2：情感化体验完善）

- 5.1a 新增手账风 SVG 插画库 `Illustration`（`src/components/delight/Illustration.tsx`），内置 `empty` / `no-result` / `goal-celebration` / `backup-success` / `storage-low` / `report-cover` 六个变体，统一 120×120 容器，全部以 `var(--color-*)` 令牌填色、无硬编码色值，装饰性元素默认 `aria-hidden="true"`。
- 5.1b 改造 `EmptyState` 组件支持 `variant` / `size` 切换插画；接入报告页、首页、年度考核页、档案页（含无结果态）、备份面板的空状态，统一"插画 + 引导文案 + 操作入口"三件套（TC-47）。
- 5.2a 在 `animations.css` 补充 `lifetrace-float` / `lifetrace-sparkle` / `lifetrace-confetti-fall` / `lifetrace-toast-in` 关键帧，复用全局 `prefers-reduced-motion` 降级；新建 `delight.css` 承载插画、评分、庆祝彩带、轻提示等动效样式并在 `index.css` 导入。
- 5.2b 新增 `StarRating`（评分逐颗点亮，带 `aria-label`）与 `DelightToast`（保存成功顶部轻提示，自动消失且 `pointer-events: none` 不阻塞操作）组件；媒体行为标记完成显示 ✨ 闪烁（`completion-sparkle`），目标进度条保留 `width` 柔和过渡；七个页面的成功提示统一替换为 `DelightToast`（TC-48 微交互、TC-50 文本替代）。
- 5.2c 新增 `CelebrationBurst` 组件（彩带飘落 + 弹跳星星，约 1.8s 自动卸载）；在年度考核页与首页以 `useRef` 边沿检测整体进度跨到 ≥100% 时触发一次，不重复打扰（TC-48）。
- 范围说明：5.1 + 5.2 完成情感化体验；5.3 文案核对、5.4 可访问性审计与对比度整改、5.5 文档大同步见下方收尾块；打印 PDF 与插画缺口补齐均已在收尾阶段完成（见下方记录）。
- 已通过：类型检查、ESLint、8 个测试文件共 39 项测试、生产构建及 PWA 资源生成。

## Phase 5 收尾（5.3 文案核对 / 5.4 可访问性 / 5.5 文档同步）

- **5.3 文案核对**：在 `src/emotion/copy.ts` 新增 `retryHint` / `loadRetry` / `attachmentSaveRetry` / `attachmentLinkRetry` 四个统一字段，替换 11 处"操作失败，请重试。"等命令式冷漠文案为温暖表达，覆盖档案、年度考核、报告、附件、备份、节奏与首页。
- **5.4 可访问性审计与整改**：
  - 对比度（TC-49）：用 WCAG 相对亮度公式全量扫描 `src/styles`，确认实际渲染组合多处 < 4.5:1。保持色相、最小幅度加深 5 个令牌（`primary-focus` / `mint-focus` / `lemon-focus` / `ink-2` / `blue`），并将彩底文字由白改 `ink`、底部 Tab 激活字改 `primary-focus`、非激活改 `ink-2`；`ink-3` 仅留占位符 / 禁用态。整改后正文 / 标签文字对比度均 ≥ 4.5:1，浏览器走查确认文字清晰、无白字消失、无布局破坏。
  - emoji 无障碍（TC-50）：审计通过——`EmojiBadge` 语义 emoji 带 `aria-label`、装饰 emoji 带 `aria-hidden`；`StarRating` 外层 `aria-label="评分 X / Y"`、星星 `aria-hidden`；`DelightToast` / `CelebrationBurst` 装饰 emoji `aria-hidden`；emoji 集中映射于 `src/emotion/emoji-map.ts`。
- **5.5 文档大同步**：`docs/DESIGN.md` 令牌表与 `src/styles/tokens.css` 对齐（5 个色值 + 组件文字色 + 新增 Contrast 与 Delight & Motion 小节，版本 1.1.0 → 1.2.0）；`docs/DECISIONS.md` 新增 Phase 5 四条 ADR（对比度整改 / emoji 无障碍 / 文案统一 / 动效与插画体系）；`README.md` 补充功能、技术栈文档索引与可访问性说明。
- 范围说明：打印 PDF 已实现（见下方记录）。
- **打印 PDF（TC-28）**：采用浏览器原生 `window.print()` + `@media print` 方案，零依赖、中文由系统字体渲染无编码问题。`ReportPage` 主视图新增「打印 / 导出 PDF」按钮，屏幕内容包 `.no-print` 隐藏，新增 `.print-area` 只读打印视图（封面 + 年度统计 + 年度总结 + 报告全文 Markdown，与屏幕同一份 `stats` / `reflection` / `previewMarkdown` 数据，保证内容与统计一致）；快照只读视图同样支持打印（`.report-printable` 展开滚动容器避免 `max-height` 截断）。`report.css` 新增 `@media print` 块：隐藏 `.tab-bar` 与 `.no-print`、重置画布白底铺满、统计卡片去阴影改轻边框、章节 `page-break-inside: avoid` 防跨页截断、`print-color-adjust: exact` 保留颜色。浏览器走查确认主报告与快照两处打印按钮均能触发打印对话框、`.print-area` 内容完整且屏幕隐藏。顺带将 `package.json` 版本由占位 `0.0.0` 升为 `1.2.0`，`__APP_VERSION__` 全局自洽（关于页 / 打印封面 / 快照版本号统一）。
- **插画补齐**：将 3 个预留但未接入的插画落地——`ReportPage` 报告封面改用 `report-cover` SVG 插画（替换 📅 emoji 占位）；`StorageBackupPanel` 存储不足警告接入 `storage-low` SVG 插画（与文案并排 flex 布局）；`Illustration` 组件新增 `mascot` 变体（黄色吉祥物抱心），并在 `ProfilePage` 新增「关于时迹」区块（吉祥物 + 数据本地化承诺文案 + 版本号 v1.2.0），配 `.about-card` 渐变卡片样式。浏览器走查确认 3 处插画渲染正常、布局无破坏。
- 已通过：类型检查、ESLint、8 个测试文件共 39 项测试、生产构建及 PWA 资源生成。

## Phase 6（测试、部署与交付）

- **TC-56 令牌一致性自动化测试**：新增 `src/styles/tokens-consistency.test.ts`（5 项）——校验 tokens.css 令牌完整性、正文字号与 DESIGN.md 字号表一一对应、展示字号一致、DESIGN.md 引用色值均已定义（shadow 例外映射到 `--shadow-*`）、源码无硬编码 hex/rgb（排除 tokens.css 与注释）。铁律驱动：修复 `report.css` 打印样式中 5 处硬编码 `#fff` 为 `var(--color-surface)`。
- **TC-01～TC-56 全量覆盖矩阵**：在 `docs/TEST_PLAN.md` 新增 Phase 6 章节，逐条标注 56 条用例的覆盖方式（🤖 自动化 38 / 👁️ 人工走查 14）与状态；52 条已通过，4 条（TC-39/40/42 及 TC-41 实机项）待 iPhone 实机回填。
- **GitHub Pages SPA 刷新 404 修复**：新增 `public/404.html`（子路由刷新时存原始路径到 sessionStorage 并重定向到 base 根）、`index.html` 挂载前 `history.replaceState` 恢复路由、`public/.nojekyll`（禁用 Jekyll）。全量核对路径一致性：vite base、manifest start_url/scope/icons、BrowserRouter basename、404.html base 均带 `/LifeTrace/` 前缀。
- **PWA 离线验证**：生产构建后 `dist/sw.js` precache 清单确认含 `index.html`、`404.html`、`illustrations/empty-state.svg`、`icon-192/512.svg`、`manifest.webmanifest`（共 14 项）；`vite preview` 上浏览器走查三项全 PASS（SW 注册激活 / 预缓存资源齐全 / 离线刷新应用壳与空状态插画正常显示）。
- **16.2 优雅降级代码层检查**：IndexedDB 初始化失败 → `main.tsx` 友好提示页不崩溃；Canvas 图片压缩 → `attachment-service.ts` 特性检测 + 明确错误；`navigator.storage.persist` → 特性检测 + `.catch(() => null)`；emoji → `emoji-map.ts` 集中映射 + 每项配 `label` 文本替代；Service Worker → `autoUpdate` 失败静默、应用仍可用。全部通过。
- **交付文档**：新增 `docs/USER_GUIDE.md`（功能说明 / 备份恢复 / iPhone 加主屏 / 常见问题）、`docs/IPHONE_TEST_CHECKLIST.md`（TC-39～43 + 16.1 性能指标，待用户真机回填）、`docs/KNOWN_LIMITS.md`（9 条已知限制 + 后续规划方向）。
- 实际部署由用户执行（GitHub Settings 配 Pages 源 + 推送 main），Agent 已确保 `.github/workflows/deploy.yml`（typecheck → lint → test → build → upload-pages-artifact → deploy-pages@v4）与路径配置正确。
- 已通过：类型检查、ESLint、9 个测试文件共 44 项测试、生产构建及 PWA 资源生成。
## Phase 6 收尾：iPhone 实机反馈修复

- 用户已在 `docs/IPHONE_TEST_CHECKLIST.md` 回填 iPhone 16 / iOS 27.3 实机结果：TC-39～TC-43 全部通过，PRD 16.1 五项性能指标全部达标（冷启动 2s / 滚动无卡顿 / 保存 1s / 统计 0.5s / ZIP 备份 8s），emoji 渲染正常。`docs/TEST_PLAN.md` Phase 6 矩阵汇总已同步为「56 条全部通过」。
- 修复实机反馈的 2 个轻微 UI 问题（窄屏文字换行）：
  - 总览页「去备份」：`.home-backup-reminder p` 加 `flex:1; min-width:0`，`.home-backup-reminder a` 加 `flex-shrink:0; white-space:nowrap`（`src/features/backup/storage-backup.css`）。
  - 年度考核页「年度报告」：`.report-entry` 加 `flex-shrink:0; white-space:nowrap`（`src/features/report/report.css`）。
  - 两处均为 flex 容器中按钮被相邻长文案挤压所致，修复纯 CSS、走令牌、无硬编码，通过 TC-56 一致性测试。
- 已通过：ESLint、9 个测试文件共 44 项测试。