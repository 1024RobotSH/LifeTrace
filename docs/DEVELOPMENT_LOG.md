# 开发日志

> 清理说明（2026-12-04）：文中引用的分轮受控变化报告、过程核对表、过程截图与 `.tmp-*` 采集脚本已统一清理。验收结论以 [`验收汇总报告.md`](验收汇总报告.md) 为唯一汇总，终版截图见 `.screenshots/i09-final/`；下文作为历史 chronological 记录保留，路径引用仅供审计追溯。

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

- 新增娱乐、知识与旅行领域服务，覆盖作品去重、行为状态机和进度语义、知识领域词表、复用旅行实体及年度统计规则。
- 将 Archive 页面接入本地 Dexie 数据，提供列表、搜索、筛选、录入、编辑、删除及关联管理。
- 在个人中心加入知识领域词表管理；补充档案服务和页面导航测试。
- 已通过：类型检查、ESLint、4 个测试文件共 15 项测试、生产构建及 PWA 资源生成。

## Phase 3

- 新增自动关联事件与独立事件服务；实现周期到期计算、应用内提醒、发生记录 CRUD 与首页快捷记录。
- 新增年度目标服务，支持自动/手动/混合值、时间换算、习惯周期、里程碑及加权总进度。
- 将首页、关键事件和年度考核 Tab 接入真实数据；补充 TC-14～TC-24 领域测试与页面交互测试。
- 已通过：类型检查、ESLint、5 个测试文件共 22 项测试、生产构建及 PWA 资源生成。

## Phase 4

- 新增年度统计聚合服务 `statistics-service`，按 PRD 4.6.2 口径汇总娱乐、知识、旅行、关键事件与年度目标；所有统计按行为生效日期/学习日期/旅行开始日期/事件发生日期归属年份，切换年份无跨年数据混入。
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

## 增量轮次 I-00 · Stage T1（GAP-01 令牌并存 / GAP-02 画布 / GAP-03 术语 / Q1 配置层）

- **执行入口**：《时迹-LifeTrace-增量开发Prompt-V3.0.md》§1 R-INC-01~08、§5 Stage T1、§6.3/§6.4；四项裁决 Q1~Q4 依 `docs/DECISIONS.md` ADR-I00-01~04 与交接上下文 §3 直接执行。基线 commit `c3eb289`（工作区干净）。计划见 `docs/增量轮次-I00-StageT1-计划.md`（R-INC-03：先出计划 → 用户确认 → 执行）。
- **GAP-01 令牌并存**：
  - `src/styles/tokens.css` 覆盖为 `DESIGN.md §A` 101 个令牌，逐字复制（注释 / 顺序 / 空行 / 大小写一字不改），由脚本从 §A 代码块直接提取以保证同构。
  - 新建 `src/styles/tokens.legacy.css`：旧 79 个令牌删除 23 个同名后保留 56 个，原值一律不变，文件头标注 `DEPRECATED · 仅存量引用兼容 · 禁止新增引用 · Stage T3 删除`；legacy 内 §A 变量名命中数为 0。
  - `src/index.css` 固定 import 顺序 `tokens.css → tokens.legacy.css → animations.css → delight.css → 各 feature CSS → @tailwind`；不改 `:root` 字体 / 颜色 / 背景定义，不改任何旧 `var()` 引用（保证零视觉回归）。
  - 集合复核：§A 101 / 旧 79 / 同名 23 / 仅旧 56 / 仅 §A 78，与 F-04 一致。
- **F-06 同轮重写 `src/styles/tokens-consistency.test.ts`**（否则覆盖 tokens.css 后 `npm test` 必挂）：改为读取 `docs/spec/DESIGN.md §A` 校验逐字同构（101 个令牌）、校验 legacy 56 个且与 §A 零交集、按 Q1 校验配置层字面量「值 == §A」及来源标注存在性、保留「源码 css/tsx 零硬编码 hex/rgb」扫描。**T1 阶段刻意不加入**「零 `linear-gradient`」「零旧前缀引用」断言（`src/index.css` 仍有 1 处硬编码渐变、源码仍有 630 处旧 `var()`，加入必挂），两项留到 T3。
- **Q1 配置层字面量来源标注与值一致性**：`tailwind.config.js` 19 个色值逐值标注 §A 来源、`fontFamily` 收敛为唯一值 `"PingFang SC", sans-serif`、修 `ink-2` 漂移 `#7C7C8A` → `#6B6B78`（§A `--ink-2`）；`vite.config.ts` 的 `theme_color` / `background_color` 与 `index.html` 的 meta `theme-color` 补来源注释，值全部不动。判定留痕：配置层 `primary-focus: #F07F3E` 精确等于 §A `--orange-d`，**T1 仅标注来源、值不变**；CSS 变量 `--color-primary-focus` 的重选属 Q2 / T2，两层不混淆。
- **GAP-02 画布**：`src/index.css` 第 53–54 行 `min(390px,100%)` / `min(844px,...)` → `min(393px,100%)` / `min(852px,...)`；`--gutter` / `--status-h` / `--safe-bottom` 由新 `tokens.css` 提供，不在本文件重复定义。393×852 视口实测：画布 `393px×852px`，三令牌分别 `22px` / `54px` / `34px`。
- **GAP-03 术语清零（Q3 提前）**：`index.html:12` 与 `public/404.html:6` 产品名「时迹 · LifeTrace」→「时迹 LifeTrace」；`src/App.tsx` 两处 Tab `aria-label`「关键事件 / 年度考核」→「事件 / 年度」；`src/emotion/emoji-map.ts` 两项 `label` 同步；`docs/USER_GUIDE.md:15` Tab 说明改为短名。业务概念语境（「关键事件」提醒、「年度考核」章节标题等）按 §16.4 保留。
  - **计划外必要连带修改（已如实留痕）**：`src/App.test.tsx` 3 处断言（34 / 37 / 177 行）以旧术语作导航链接无障碍名，改 `aria-label` 后会挂，同轮同步为「事件」/「年度」。属 F-06 同类的测试依赖同步，按已确认 Q3 裁决执行、未重新询问。
  - Q3 命中由交接清单的 4 处扩展为 7 处（新增 `index.html` / `public/404.html` 两处产品名旧写法、`docs/USER_GUIDE.md` 一处 Tab 标签旧名），依据 §16.1 / §16.6 硬指标执行。
- **零回归验证**（报告见 `.screenshots/I00-StageT1-零回归报告.md`，截图 18 张归档于 `.screenshots/i00-before/`、`i00-after-t1/`、`i00-baseline-393x852/`）：
  - 静态令牌解析：旧 79 个变量在 T1 后**缺失 0**，可解析 157 个（101 + 56）；同名 23 个中仅 `--font-family` 为真实值变化（§1.1 强制收敛，计划已标注为预期变化），`--shadow-brand` 仅格式差异渲染值相同。
  - Edge headless + CDP 抓取 6 路由 computed style 逐属性对比（795 个元素）：颜色 / 背景 / 渐变 / 圆角 / 阴影 / 字号 / 字重 / 边框 / 行高等**视觉外观属性差异 0，零视觉回归 ✅**。字体族收敛连带引起 `width`/`height` 几何值差异，属预期变化。
  - 截图方式说明：首轮 `--virtual-time-budget` 得到空白页（`main.tsx` 的 `await initializeDatabase()` 是真实 IndexedDB 异步，虚拟时间不等它完成），已改为 CDP 轮询 `.app-shell` / `.tab-bar` 挂载后再截图，18 张均 `mounted=true`。
- **全套检查**：`npm run typecheck` ✅ / `npm run lint` ✅ / `npm test` ✅（9 文件 44 项，含重写后的 TC-56 4 项）/ `npm run build` ✅（PWA precache 37 项）。非阻塞提示沿用 T1 前状态：`App.test.tsx` 的 React `act(...)` 警告、主 bundle 609.29 kB 超 Vite 500 kB 阈值。
- **T3 归零对照基线**：旧前缀 `var(--color-|radius-|space-|gradient-|shadow-warm)` 引用 630 处 / 9 文件；`src/index.css:231` 硬编码 `linear-gradient` 1 处；`--color-primary-focus` 21 处（19 `color:` + 1 `background:` + 1 `stroke`）。
- **遗留归属**：T2 逐文件迁移 F-05 的 9 个文件（禁止全局 sed）、`--color-primary-focus` 按 Q2 重选、`storage-backup.css:243`（`background:`）与 `Illustration.tsx:324`（`stroke`）逐处判定；T3 引用归零后删除 `tokens.legacy.css` 及 import 并补齐两条断言。页面内其余「年度考核」页面名、`.kv`/`.tip`/`.sel-row` 边距、45 项结构组件规格属 I-01 之后轮次。
- **明确未动**：`docs/spec/` 7 份规格（R-INC-06）、`docs/legacy/`（保留审计）、`src/db/` 与全部 `*-service.ts`（R-INC-05 业务冻结）、路由 path / `vite base` / manifest / `formatVersion`、11 处 `window.confirm`、9 个 feature CSS 的旧令牌引用。

## 增量轮次 I-00 · Stage T2（GAP-01 引用迁移 / GAP-02 安全区落地 / Q2 重选）

- **逐文件迁移 F-05 的 8 个产品文件**（禁止全局 sed）：`phase3.css`(172+11)、`index.css`(59+2)、`archive.css`(121+11)、`report.css`(86+2)、`storage-backup.css`(69+2)、`Illustration.tsx`(52+10)、`attachments.css`(12+1)、`delight.css`(7+2)。**合计 619 处** = 578 处按 §5.1 映射表机械改名 + 41 处语义判定；与 T1 记录的 630 处旧前缀引用核对（630 − 11 处 legacy 自引用 = 619）完全吻合，未映射变量 0。`tokens.legacy.css` 保持原样，其 11 处自引用留待 T3 删除时归零。
- **映射与取值影响**：`--color-*`→§A 色名、`--radius-*`→`--r-*`、`--space-*`→`--sp-*`、`--shadow-warm*`→`--shadow(-s)`、`--gradient-*`→`--grad-*` 均为同值或解析值相同（computed style `backgroundImage` 差异 0 实证）；**唯一规格强制取值变化**是 `--color-ink-2` `#7C7C8A`→`--ink-2` `#6B6B78`（§2.3 v2.0 修正）。
- **Q2 · `--color-primary-focus` 21 处重选**（ADR-I00-02）：19 处 `color:` → `--orange-ink`（逐处复核背景均为 `*-soft` 浅底 / `--surface` / transparent，无「明快填充色底」，故 ADR 第 2 条 `--ink-deep` 不适用）；`Illustration.tsx:324` 的 `stroke` → `--orange-ink`（第 1 条明确含「描边」）；`storage-backup.css:243` 唯一 `background:` → `--orange-ink` 过渡态并上报（见下）。禁止沿用 `#A8592B`、禁止 `--orange-d`，两条禁令均遵守。
- **`--color-mint-focus` / `--color-lemon-focus` 20 处按 §2.2 逐处裁决**：同一规则块内 `background` 为对应 `*-soft` 浅底的 8 处 → `--mint-ink` / `--lemon-ink`（唯一配对，不得交叉混用）；其余 12 处（普通强调文字 / SVG 描边）按 §5.1 同值纯改名 → `--mint-d` / `--lemon-d`。
- **GAP-02 落地**：`src/index.css` 的 `.page-shell` 左右 padding `22px` → `var(--gutter)`（零视觉变化）；`.tab-bar` 高度 `calc(78px + env(...))` → `calc(56px + var(--safe-bottom))`（§8.0「56px + 安全区 34px」）。393×852 视口实测：画布 `393px×852px`、`--gutter 22px` / `--status-h 54px` / `--safe-bottom 34px`、Tab Bar `90px`、页面左右 padding `22px/22px`。
- **全套检查**：`npm run typecheck` ✅ / `npm run lint` ✅ / `npm test` ✅（9 文件 44 项）/ `npm run build` ✅（PWA precache 37 项，主 bundle 608.86 kB）。非阻塞提示沿用 T1：`App.test.tsx` 的 React `act(...)` 警告、bundle 超 Vite 500 kB 阈值。
- **T2 前后零回归验证**（报告见 `.screenshots/I00-StageT2-零回归报告.md`，新增截图 12 张归档于 `.screenshots/i00-after-t2/`、`i00-baseline-393x852-t2/`，累计 30 张）：Edge headless + CDP 抓取 6 路由共 795 个元素 computed style 逐属性对比 —— `color` 差异 183 处（170 处 `--ink-2` 修正、13 处 Q2 重选，均为规格强制预期变化）、`height` 差异 6 处（`.tab-bar` 78→90px，GAP-02 预期变化），**其余 14 项属性差异全部为 0**，零视觉回归 ✅。12 张截图全部 `mounted=true`。
- **引用归零统计**：产品源码旧前缀 `var()` 引用 **630 → 0** ✅；硬编码 hex / rgb 0 ✅；手写 `linear-gradient` 仍 1 处（`index.css:231`，见上报项 2）；§A 标准名引用 160 → 781。
- **R-INC-08 上报 3 项（均未在 T2 自行折中，待用户裁决）**：
  1. `storage-backup.css:243` `.danger-button`：`--orange-ink` 作 background 属 §A 定义外 misuse，白字 `--on-primary` 违反 §2.1 铁律 2；§A 无「深色危险按钮底」令牌。建议按 §2.1 改 `--coral` + `--ink-deep`（属 UI 形态整改，超出 T2 范畴），T2 仅做令牌改名、视觉近乎不变。不阻塞 T3。
  2. `src/index.css:231` `.about-card` 手写 `linear-gradient`：§2.4 禁止另写，但 §A 6 组 `--grad-*` 全为饱和色、无一对应现有「浅粉→浅橙」，强行替换需连带改卡片内文字色、属 UI 重建。**这是 T3 的唯一阻塞项** —— 未清零前 T3 不能补「零 `linear-gradient`」断言。
  3. `src/index.css:32/63/64` 产品代码引用「仅设计稿展示用」的 `--doc-bg` / `--frame` / `--frame-edge`（§5.1 明确要求上报）；现状为桌面预览手机外框装饰，T2 按同值纯改名、视觉零变化，建议 I-01+ 决定保留（记 ADR）或移除。
- **回滚方式**：T2 前 8 个源文件与 `dist/` 构建产物快照存于 `.tmp-i00-t2-before/`；因 T1 改动尚未提交，**禁止用 `git checkout -- <file>` 回滚 T2**（会连 T1 一起回退到 `c3eb289`），须用快照逐文件 `cp` 恢复。禁止 `git reset --hard` / `git clean -fd`。
- **停止点**：按「一轮一 GAP」停在 T2 验收点，**未进入 T3**。T3 前置：产品源码引用归零已达成；上报项 2 需用户裁决后才能补齐测试断言并删除 `tokens.legacy.css`。

## 增量轮次 I-00 · Stage T3（GAP-01 清理 / 单源收口 / ADR-I00-05）

- **用户裁决执行（ADR-I00-05）**：按「按 §2.4 改 `--grad-warm` 和 `--ink-deep`」处理 T2 唯一阻塞项 —— `src/index.css` `.about-card` 手写 `linear-gradient(135deg, var(--coral-l), var(--orange-l))` → `var(--grad-warm)`；卡片内 `.about-card-title` / `.about-card-text` / `.about-card-version` 三处文字色 `--ink` / `--ink-2` / `--ink-3` → 统一 `var(--ink-deep)`。依据 §2.4 表格（`--grad-warm` 唯一文字色 `--ink-deep`）与 §2.1 铁律 1；文字层次由 `--fs-18/13/11` 保持，不引入额外色值。特写对比见 `.screenshots/i00-aboutcard-t3-before.png` / `i00-aboutcard-t3-after.png`。
- **单源清理**：删除 `src/index.css` 的 `@import "./styles/tokens.legacy.css"` 与 `src/styles/tokens.legacy.css` 文件本身（56 个旧令牌、11 处自引用随之归零）。删除后复核：§A 101 个令牌、旧前缀 `var()` 0、未定义变量 0、手写 `linear-gradient` 0、硬编码 hex/rgb 0、额外 `font-family` 值 0（3 处均为合规 `var(--font-family)` 引用）。
- **F-06 同轮重写 `tokens-consistency.test.ts`**：T1 的「legacy 56 个零交集」断言因文件删除必挂，改为 10 项 —— ① §A 逐字同构 101 ② legacy 已删除且无 import ③ 全仓零旧前缀 `var()` ④ 所有 `var()` 指向 §A（单源闭环）⑤ 零手写 `linear-gradient` ⑥ 零额外 `font-family` ⑦ 配置层值 == §A（Q1，保留）⑧ 零硬编码 hex/rgb（保留）⑨ `.about-card` §2.4 裁决固化 ⑩ TC-57 画布 393×852 与安全区三令牌静态校验。未新增 TC 编号（§16.6 / Prompt §9）。
  - 排障留痕：首轮全套检查因 `.tmp-i00-t3-before/` 快照内旧测试文件被 Vitest 收集而报 3 项失败（其 `ROOT` 指向快照目录、找不到 `docs/spec/DESIGN.md`）；已重命名为 `.test.ts.bak` 并复核所有 `.tmp-i00-*` 下无被收集测试文件，重跑全绿。
- **全套检查**：`npm run typecheck` ✅ / `npm run lint` ✅ / `npm test` ✅（9 文件 **50 项**，T2 为 44 项，+6 来自本测试文件 4 → 10 项）/ `npm run build` ✅（PWA precache 37 项，主 bundle 608.86 kB）。非阻塞提示沿用 T1：`App.test.tsx` 的 React `act(...)` 警告、bundle 超 Vite 500 kB 阈值。
- **T3 前后零回归验证**（报告见 `.screenshots/I00-StageT3-零回归报告.md`，新增截图 14 张归档于 `.screenshots/i00-after-t3/`、`i00-baseline-393x852-t3/` 及两张 `.about-card` 特写，累计 42 + 2 张）：Edge headless + CDP 抓取 6 路由共 795 元素、18 项 computed style 属性对比 —— 前 5 路由差异 **0**；`/profile` 仅 4 处差异（`backgroundImage` 1 处 + `color` 3 处），全部为用户裁决批准的 `.about-card` 预期变化，其余属性差异全为 0，**零视觉回归 ✅**。393×852 视口实测：画布 `393×852`、Tab Bar `90px`、页面左右 padding `22px/22px`、`--gutter 22px` / `--status-h 54px` / `--safe-bottom 34px` 全部生效。
- **§7 完成定义第 1 条达成**：`tokens.css` 与 §A 逐字同构、`tokens.legacy.css` 已删除、全仓旧前缀引用 0、源码零硬编码 hex/rgb / 额外 `font-family` / 额外 `linear-gradient`。第 2、3 条（画布、术语）由 T1/T2 达成并在本轮复验。
- **按 §6.4 补更新 `docs/TEST_PLAN.md`**（T1/T2 遗漏，本轮收口补齐）：Phase 0 的 TC-56 项数 5 → 10；追加「增量轮次 I-00 验收状态」小节记录 T1/T2/T3 测试项数（44/44/50）、TC-57 的 CDP 实测 + 静态断言、TC-58-1 覆盖，并明确标注 TC-57/58 完整覆盖矩阵与 §7.1/7.2 组件规格核对属 GAP-05/06 与 I-01+，不冒充完成。**追加 `docs/DECISIONS.md` 的 `ADR-I00-05`**。
- **R-INC-08 遗留项（不阻塞 T3，按 T2 结论留待 I-01+，未重新询问）**：① `storage-backup.css:243` `.danger-button`（`--orange-ink` 作 background + 白字 `--on-primary`，违反 §2.1 铁律 2）；② `src/index.css` 引用「仅设计稿展示用」`--doc-bg` / `--frame` / `--frame-edge`（§5.1）；③ 本轮新记录的既有白字实例 `.profile-hero`（`--grad-warm` + `--on-primary`）、`.primary-button`（`--orange` + `--on-primary`）等违反 §11「明快彩色底上文字全部 `--ink-deep`」，按「一轮一 GAP、不跨轮批量修改」未擅自整改，归入 GAP-06 / I-01+。④ §7 完成定义第 4/5/7 条（组件规格核对、TC-57/58 完整覆盖矩阵、《V3.0 增量收敛报告》）属 I-01 之后轮次，本轮如实标注未闭环。
- **回滚方式**：T3 前 `src/index.css` / `tokens-consistency.test.ts` / `tokens.legacy.css` / 三份文档与 `dist/` 快照存于 `.tmp-i00-t3-before/`（快照内测试文件已重命名为 `.bak`）；因 T1/T2/T3 均未提交，**禁止 `git checkout -- <file>` / `git reset --hard` / `git clean -fd`**，须用快照逐文件 `cp` 恢复。T2 快照 `.tmp-i00-t2-before/` 仍保留。
- **停止点**：按「一轮一 GAP」停在 **I-00 / T3 验收点**，**未进入 I-01**。I-00（GAP-01 令牌迁移）T1 → T2 → T3 三阶段全部闭环；下一轮须用户确认后启动。

## 增量轮次 I-01（设计系统落地：§7.1 十五项组件 / §2.2 配对 / TabBar）

- **前置**：I-00 基线提交 `d76d15d`（71 文件 +1776/−804）；`.tmp-i00-t2-before/`（46 文件）、`.tmp-i00-t3-before/`（44 文件）已按要求清理，回滚方式改为 `git revert`。
- **用户裁定 2 项**：① `.home-goal-card` 次要按钮用半透明白底 + `--ink-deep` 字；② `.danger-button` 深橙底白字保留现状，核对表标注「深底白字例外」。
- **令牌冲突上报**：裁定要求的 `--on-primary-40` 在 §A 中不存在（仅有 12/22/28 三档）。未自造令牌（会破坏 §A 同构与单源校验），取最近档 `--on-primary-28` 实现，深字对比度实测达标；如需 40 档须同步修改 `DESIGN.md §A` + `tokens.css`，属规格变更，待单独授权。
- **G1 明快底白字清零**（`4d332fd`）：16 处 `color: var(--on-primary)` → `var(--ink-deep)`。覆盖 `.primary-button`、`.profile-hero`、`.home-goal-card` 及其 6 个子规则、`.goal-overview` 4 处、`.goal-celebration`、`.report-cover`、`.home-quick-button`、筛选 chip 激活态。盘点时原报 15 处，执行中补出 `.goal-celebration` 一处（`--grad-cool` 上白字），实际 16 处。`.danger-button` 经裁定保留。
- **G2 §2.2 配对修正**（`5488a59`）：`.status-chip` 蓝底橙字 → `--blue-ink`；`.status-abandoned` 珊瑚底橙字 → `--coral-ink`；`.goal-status` 补 `--blue-ink` 不再继承 `--ink-2`。mint/lemon 两组原本正确，未动。
- **G3 尺寸回归**（`cbc350f`）：状态 chip `padding 3/8 → 2/7`、`fs-11 → fs-10`、`700 → --fw-semi`，同规则套用到 `.goal-status` / `.phase-label`；主按钮 `700 → --fw-semi`；archive/phase3 两域输入框 `padding 10/12 → 12/14`；新增 `::placeholder { color: --ink-3 }`（此前依赖浏览器默认灰）。
- **G4 TabBar**（`f49c7f2`）：非激活 `--ink-2 → --ink-3`、激活与普通态字重统一 `--fw-semi`、`padding-top 9 → 8px`、`z-index 20 → 5`（仍低于 delight 层 60）。短名已在 I-00 收口，本轮只核对。
- **守卫固化**：`tokens-consistency.test.ts` 由 10 项增至 **12 项**，新增「明快底规则块内禁止白字」「白字仅允许配 `--grad-cover-dark` / `--orange-ink` 深底」。测试总数 50 → **52 项**。
- **全套检查**：typecheck ✅ / lint ✅ / **9 文件 52 项测试** ✅ / build ✅（PWA precache 37 项）。非阻塞提示沿用：`App.test.tsx` 的 React `act(...)` 警告、主 bundle 超 500 kB。
- **受控变化验收**：Edge headless + CDP 抓 6 路由 61 个元素，关键断言全部命中 —— TabBar `z-index 5` / `padding-top 8px` / `height 90px` / 非激活 `rgb(175,175,188)` / 激活 `rgb(255,154,91)` / 字重 600；五处明快底文字均为 `rgb(31,31,39)`；状态 chip 探针实测 `blue-l+blue-ink`、10px、600、2/7。**条款外差异 0 处**。报告 `.screenshots/I01-受控变化报告.md`，截图 `.screenshots/i01-after/` 6 张。
- **核对表交付**：`docs/增量轮次-I01-组件核对表.md` —— 15 行逐项记录。结果：合规或已校正 8 项，差异记录 3 项（主卡片阴影档位、tip 字号色、空态插画档位，均属结构语义差异，标注落地轮次），无实体登记 4 项（成功按钮、图标按钮、kv、弹窗 → I-02/I-03/I-04/I-07）。**未把无实体项标成通过。**
- **遗留（不阻塞本轮）**：`.danger-button` 白字例外；`--doc-bg` / `--frame` / `--frame-edge` 设计稿专用令牌；`.home-quick-button` 的 `fs-11` / `fw700` 属 §7.2 #9 范畴，留 I-02；4 项无实体组件随对应域轮次落地。
- **回滚**：四组各自独立提交（`4d332fd` / `5488a59` / `cbc350f` / `f49c7f2`），可按组 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **I-01 验收点**，未进入 I-02（五 Tab 主屏）。

## 增量轮次 I-02（五 Tab 主屏骨架 / 边距铁律 / TabBar 复核）

- **用户裁定 2 项**：① 状态栏策略选 **A** —— 仅设备外框模式（`>430px`）渲染 `.statusbar` + `.notch`，`≤430px` 全屏交还系统，避免 standalone 双状态栏；② G3 保持原范围（两处圆角），不做首页区块组织重排。
- **盘点结论（393×852 逐元素实测）**：`.page-shell` 已是 `14px 22px 100px`，22px gutter 在位，五屏主体无真实顶死；真实缺口是设备外壳整体缺失（无 `.statusbar` / `.notch`，`--status-h: 54px` 零引用，正文从画布顶 14px 起）。另发现真实缺陷：`.archive-type-chips button.active` 多出 `margin-top: var(--sp-md)`，激活标签比同行低 12px。
- **G1 屏幕骨架**（`d3e6925`）：`App.tsx` 新增 `.notch` / `.statusbar`（9:41 + 📶 🔋，`aria-hidden`），用 `.screen` 包裹 `Routes`；`index.css` 的 `.app-shell` 改纵向 flex，新增三条组件规则（状态栏 54/0 28/fs-14/fw-semi/ink/z5；灵动岛 126×37/top11/--frame/r-pill/z6；内容区 flex:1/min-height:0/overflow hidden/relative）；`≤430px` 隐藏 chrome。
- **G2 筛选 chip 回正**（`86622ae`）：删除多余 `margin-top`，字重 `600 → var(--fw-semi)`。
- **G3 圆角回归**（`629eed4`）：`.home-shortcuts > div > a` 与 `.profile-stats` 由 `--r-sm → --r-md`（§7.2 #9 / #33）。
- **G4 守卫与记录**：新增 `src/styles/layout-guards.test.ts` **7 项**静态断言（外壳 flex、状态栏六属性、灵动岛六属性、内容区四属性、gutter 不写死、全仓无负横向 margin、≤430px 隐藏 chrome）。测试总数 52 → **59 项**（10 文件）。
- **全套检查**：typecheck ✅ / lint ✅ / **10 文件 59 项测试** ✅ / build ✅。非阻塞提示沿用：`App.test.tsx` 的 `act(...)` 警告、主 bundle 体积。
- **受控变化验收**：桌面 1280×1000（画布 393×852）+ 移动 393×852 双模式，五路由。实测 —— 画布 393×852、状态栏 54px / `0px 28px` / 14px / 600、内容区起点 54px、首元素 68px、Tab Bar 90 / 8 / z5、指示条 120×5 / bottom 7px；横向违规 **0**（`/archive` 筛选行为允许的横向滚动，容器左右各 22px，`scrollWidth 448 > 349`）。清单外差异 0。报告 `.screenshots/I02-受控变化报告.md`，截图 15 张（before 5 + after 桌面 5 + 移动 5）+ `metrics.json`。
- **核对表交付**：`docs/增量轮次-I02-主屏核对表.md` —— 五屏逐项 + §7.2 八个相关条目逐条，`.home-ind` 记「等价实现」，`.home-goal-card` 16 vs 18 与 `/report` 内嵌白卡如实登记到 I-05。
- **遗留（不阻塞本轮）**：首页 `sec-h` 区块组织与 `.feed` 形态（I-03~I-07 + I-09）；`/report` 目标卡内嵌白色空态（I-05）；`.home-quick-button` 字号字重（I-04）；提示文字 fs-12 / `--ink-2`（I-03）。
- **回滚**：G1~G4 各自独立提交（`d3e6925` / `86622ae` / `629eed4` / 收口提交），可按组 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。另有两个 chore 提交清理 `.tmp-i02/` 误入版本库并补 `.tmp-*/` 忽略规则（`6084edf` / `cf2c990`）。
- **停止点**：停在 **I-02 验收点**，未进入 I-03（档案域）。
## 增量轮次 I-03（档案域 · 10 屏）

- **范围**：屏 2 / 11 / 12 / 13 / 14 / 15 / 48 / 8 / 16 / 17，含规格首次要求但代码中不存在的结构件 `.sub-header` / `.blk` / `.mrow` / `.timeline` / `.tl-item` / `.badge` / `.detail-cover` / `.statgrid` / `.lrow`。
- **用户裁定 4 项**：① 二级页用**覆盖层**承载，不动路由表；② 旅行改**城市聚合**，动 `travel-service`；③ 搜索做跨域合并 + 最近搜索（存 `appSettings`），**热门搜索不做**（无真实数据源）；④ 详情 8/16/17 **留在 I-03**，I-06 只做录入侧时间轴追加。

### G1 · 档案入口重做与覆盖层骨架（`ed6c8a8`）

- `ArchivePage` 1402 → **229 行**，拆为 `ArchivePage` / `ArchiveList`（975）/ `ArchiveForm`（45）/ `archive-constants`（96）/ `useArchiveData`（413）/ `useArchiveStack`（70）。
- `useArchiveStack`：数组栈 + `history.pushState({archiveDepth})` / `popstate` 同步；`pop()` **先本地出栈再 `history.back()`**，保证 jsdom 与真机同路径；Esc 走同一路径；不新增路由。
- 屏 2 改分类入口：`.catgrid` 大卡 + 两半卡（`aria-label` 影音与阅读 / 专业知识 / 旅行足迹）、影音类型 chips、最近记录 `.feed`（作品 + 知识按 `updatedAt` 取 3）。
- 11：`sub-header` + `.blk` + chips + `.mrow`（52×70 封面，`mediaCoverGradients` 按类型；有 `coverAttachmentId` 用 `AttachmentImage`）；观看记录改 `.blk` + 「＋ 记一次」。
- 12：`sub-header` + `.blk`（条数 / 累计时长 + 状态下拉）+ 领域 chips + `.lrow`（40×40 图标 + 状态 chip；编辑删除下移到副文案下方，标题不再折行）。
- **踩坑 1**：`.screen` 实际占满外壳高度，TabBar 绝对定位覆盖其上（762–852），覆盖层 `inset:0` 会盖住 TabBar → 改 `inset:0 0 calc(56px + var(--safe-bottom)) 0`。
- **踩坑 2**：6 个类型 chip 在 349px 内横向滚动会裁掉「纪录片」→ 改 `flex-wrap: wrap`。

### G2 · 旅行城市聚合与城市详情（13 / 17）

- **服务增量** `travel-service`：新增 `listCityFootprints({ sort })` 与 `getCityDetail(cityId)`，并导出 `CityFootprint` / `CityVisitSummary` / `CityDetail` / `CityFootprintSort`。
  - 计数口径：城市级到访与景点级到访（按景点 `cityId` 归属）都计入，**同一旅程内重复出现只算 1 次到访**（`Set<travelId>` 去重）；`lastVisitDate` 取 `visit.visitDate || trip.startDate` 的最大值。
  - `getCityDetail` 按 `trip.id` 聚合到访时间轴，`placeCount` 用**景点 id 去重**（不用名字反查，避免同名误判）。
- **口径一致性**：测试断言 `getStatistics().uniqueCityCount === listCityFootprints().length`，并断言「足迹到访次数之和 > `cityVisitCount`」——前者证明两套算法不分叉，后者证明景点级到访被正确归属到城市。
- **屏 13 重做**：`sub-header` + `.statgrid`（去过的城市 / 旅行次数）+ `.blk`（城市足迹 + 排序 `recent` / `count` / `name`）+ `button.lrow` 城市行（`cityVisual(name)` 稳定映射图标与底色、到访次数、最近到访）+ `.tip`；旅程增删改与可复用资料管理收进两个 `<details>`，功能零丢失。
- **屏 17 新建** `ArchiveCityDetail.tsx`：`sub-header`（‹ + 城市名 + 编辑）+ `.detail-cover` 140px（`--grad-cover-mint`）+ `.blk`（到访次数 / 地方数 · 照片数）+ `.timeline` / `.tl-item`（20×20 `--mint` 圆点、竖线 `left:9px`、`2026.11.20 · 旅程名 · 景点 + 景点`）+ `photo-grid`（景点格子）。「编辑」展开内联表单，提交走既有 `updateCity`，改名后页头与列表行同步。
- **新增样式**：`.statgrid` / `.sg-item` / `.sg-num` / `.blk-select` / `button.lrow` / `.lrow-arrow` / `.timeline` / `.tl-item` / `.tl-dot` / `.tl-title` / `.tl-meta` / `.detail-cover` / `.detail-cover-emoji` / `.sub-header-act` / `.photo-grid` / `.photo-cell`，`archive.css` 950 → 1136。
- **测试**：`archive-services.test.ts` 新增 1 项城市足迹聚合用例（同旅程去重、景点归属、排序单调、与 `uniqueCityCount` 交叉校验、`getCityDetail` 时间轴倒序、缺省城市返回 `undefined`）。总数 59 → **60 项**（10 文件）。
- **全套检查**：typecheck ✅ / lint ✅ / **10 文件 60 项测试** ✅ / build ✅。
- **视觉验收**：桌面 1280×1000 与移动 393×852 双模式。实测 `statgrid` 2 列 169px / gap 11 / padding 0 22；`sg-item` r14 / padding 13 14 / `--surface` / `--shadow-s`；`sg-num` 24 / 800 / margin-top 4；`lrow` r14 / padding 13 14 / 宽 349；`lrow-icon` 40×40 / r11 / fs-18；`tl-dot` 20×20 / 50% / `--mint` / `--ink-deep` / fs-10；`detail-cover` 高 140 / `--grad-cover-mint`；`photo-cell` r14。横向溢出 `false`，覆盖层 0–762 与 TabBar 762–852 不重叠。
- **功能闭环验证**：展开「旅程记录与编辑」得 5 张旅程卡；城市详情「编辑」改名「上海市」→ 页头即时更新、封面保留、返回列表行同步为「上海市 · 老家」。
- **回滚**：G1 / G2 各自独立提交，可按组 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **G2 验收点**，未进入 G3（搜索四态 14 / 15 / 48）。

### G3 · 搜索四态（14 / 15 / 48）

- **新增 3 文件**：`search-service.ts`（跨域匹配纯函数 + 标签名读取）、`search-history.ts`（最近搜索读写与时间标签）、`ArchiveSearch.tsx`（三态一组件）；`archive-search.test.ts` **8 项**用例。
- **匹配口径**：一次检索合并三域——作品（名称 / 作者导演 / 标签 / 简介 / **行为点评全文**）、知识（标题 / 领域 / 标签 / 核心要点 / 个人理解 / 来源）、城市（城市名 / 地区 / 景点名 / 城市备注 / **该城市所属旅程的名称与点评**）。打分：完全一致 100、前缀 70、包含 45，字段权重 标题 3 / 次要 2 / 正文 1；排序 score → 类型序 → 时效 → id，保证同分稳定。
- **三态推导**：`keyword` 为空 → 14；有命中 → 15；零命中 → 48。不额外存 mode，避免状态机与输入不同步。
- **关键词跨层保持**：`useArchiveStack` 的 `search` 视图带 `q`，新增 `replace()` 替换栈顶（不产生 history 记录）。输入每次变更写入栈，进 17 或列表再返回时输入框与结果原样还原——实测「星际 → 上海 → 返回」仍 3 条、关键词仍在。
- **最近搜索**：存 `appSettings` key `archive.recentSearches`，上限 8 条、同词去重置顶、坏值降级为空表；只在提交（回车 / 点「搜索」/ `requestSubmit`）时写入，边输入边出结果不写历史；屏 14 展示前 5 条，右侧标签「今天 / 昨天 / M月D日」。
- **屏 2 入口落地**：G1 的 `D-1` 补齐——分类卡上方新增 `.search` 按钮（🔍 + 「搜索作品、城市、知识点…」），点击进 14；同时把 `openKnowledge` / `openTravel` 抽出，三个入口统一清空 `query`，避免搜索预置的关键词残留到列表筛选。
- **结构件**：`.search`（§7.2 #36）、`.chip-media` / `.chip-knowledge` / `.chip-travel`（#42 + §2.2 同底同字）、`.warn-box`（#16 `--lemon-l` + `--lemon-ink`）、`.search-empty`（#44 去卡片底整屏居中）。
- **顺带修 3 个既有问题**：
  1. 覆盖层内 `.archive-type-chips` 左边缘贴屏幕 0 位（11 / 12 也存在，G1 起未被发现）→ `.archive-overlay .archive-type-chips { padding:0 var(--gutter) 4px }`；
  2. 最近搜索行收缩为内容宽度（`button` 在块级容器内不拉伸）→ `.search-recent` 改纵向 flex；
  3. 旧 `.archive-search` 三段样式自 G1 拆分后已无消费端 → 删除（与新的 `.search` 语义冲突，首轮截图即因命名撞车导致整屏居中缩窄）。
- **踩坑**：新组件根类最初命名为 `.archive-search`，命中旧屏 2 搜索框样式（`padding:0 14px` + `align-items:center`），表现为子页头居中、结果行 267px 宽——改 `.search-view` 后恢复 349px 满宽。教训：新增 domain 组件前先 `grep` 类名。
- **全套检查**：typecheck ✅ / lint ✅ / **11 文件 68 项测试** ✅（G2 60 → 68）/ build ✅。
- **视觉验收**：桌面 1280×1000 + 移动 393×852，屏 2 / 14 / 15 / 48 各 1 张共 8 张。实测 `.search` padding 11 14 / r11 / `--shadow-s` / fs13 / 占位 `--ink-3`；结果行 349×66 / padding 13 14 / r14 / margin 0 22 9；`.chip` 2×7 / r6 / fs10 / 600 / 橙底橙字；`.warn-box` margin 0 22 12 / padding 12 14 / r11 / `--lemon` 配对；覆盖层 74–782（移动 0–762）与 TabBar 无缝衔接；横向溢出 `false`。
- **交互实测 9 项全通过**：进 14 → 输入即时出 15（3 条）→ 提交写历史 → 返回屏 2 → 重开见「星际 · 今天」→ 旅行结果进 17 并还原 → 影音结果进列表（过滤后 1 行）并还原 → 类型 chip 1/1/1/3 → 无结果 48 → CTA 回焦全选 → 清空历史 → Esc 关闭。
- **偏差（D-11 ~ D-16）**：作品 / 知识结果暂跳「对应列表 + 预置关键词」而非详情（8 / 16 属 G4，避免造不可点入口）；15 页头不放「筛选 ▾」（无枚举规格，改常驻 chip）；热门搜索不做；最近搜索存 8 显 5；48 不保留 blk / chip；屏 2 页头不加 🔍 / ＋ 图标（＋ 归 I-06）。
- **回滚**：G3 单独提交，可 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **G3 验收点**，未进入 G4（详情 8 / 16）。

### G4 · 详情 8 / 16

- **新增 3 文件**：`detail-service.ts`（两个纯聚合函数，徽标 tone 收敛 5 档）、`ArchiveDetail.tsx`（作品/知识两个详情组件 + `DetailMissing` 降级）、`archive-detail.test.ts`（9 项）。
- **口径**：作品详情 = 作品本体 + 该作品全部行为记录；副标题「类型 · 作者 · 年份」按空值降级；三徽标为状态 / 评分 / 标签（标签名走 `searchService.listTagNames()`，缺名降「未分类」）；时间轴按日期降序、星星用 `⭐` 重复；说明卡「作品数 N · 观看 M 次 · 同一作品多次观看不重复建档」。知识详情 = **同标题归并**：累计时长取组内 `durationMinutes` 之和、学习次数取组内条数（实测 90+120min → `3.5h` / `2` 次）；笔记按 `corePoints` / `personalUnderstanding` / `source` 分段，按 `\n` 拆句；元信息过滤空值。
- **表单复用**：详情页不重写提交逻辑，复用 `ArchiveForm` / `Field` 与 `archive.submitWork` / `submitActivity` / `submitKnowledge`，用 `archive.form`（`work` / `activity` / `knowledge`）控制展开，`perform()` 成功后自动 `setForm("")` 关闭。实测「＋ 记一次」保存后时间轴 2→3、新点评立即可见。
- **入口四条链路**：屏 2 最近记录（`.feed-row` 改 button + 右箭头）、11 行尾「详情」、12 行尾「详情」、15 搜索结果（**D-11 兑现**：`onOpenRecord(kind, id)` 直接 push `work` / `knowledgeDetail`，不再绕道列表）。`useArchiveStack` 早已预留这两个视图，本轮零改动。
- **D-11 关闭后的返回行为**：详情 `‹` → `nav.pop()` 回来源列表或搜索结果；搜索的 `q` 由 `replace()` 存在栈顶，返回后结果条数与关键词原样还原（实测 2 条 + 「星际」）；11 先筛「电影」再进详情返回，仍 1 行且 `aria-pressed` 不变。
- **结构件**：#30 封面 230px 深色变体（17 城市详情仍是 140px mint，用 `.cover-work` 修饰类隔离，未动 G2 视觉）、#22 徽标 5 档同底同字、#12/#13 时间轴、#31 统计栅格、**#25 `.paper-preview` 基类首次落地**（此前全仓零命中）、#17 图片格 `aspect-ratio:1`。
- **踩坑与修复**：
  1. `.paper-preview` 基类此前只在设计稿 HTML 里存在，产品代码零命中 → 首轮截图笔记纸透明无框，补齐 7 项属性后恢复白卡；
  2. `.detail-cover .bk` 写 `color:var(--on-primary)` 触发 tokens-consistency「白字须配深底」守卫（守卫按同规则块判定，深底在父级）→ 改 `color:inherit`，白字由父级 `.cover-work` 提供，不新增例外、不放宽守卫；
  3. 11 行尾加第三个按钮后 `.mrow-main` 由 ~167px 挤到 137px → 收紧 `gap:2px` + 按钮 `padding:8px 4px` 回到 173px；
  4. 注入的封面 SVG 背景色与 `--grad-cover-dark` 同色，误以为「图片没铺满」→ 换浅橙测试图后确认 `393×230 object-fit:cover` 正常。
- **G2 遗留闭环**：注入 3 个 SVG 附件 blob，封面图铺满、时间轴缩略图、16 附件格 `110×110` 滚动后完整可见，照片渲染验收完成。
- **全套检查**：typecheck ✅ / lint ✅ / **12 文件 77 项测试** ✅（G3 68 → 77）/ build ✅。
- **视觉验收**：桌面 1280×1000 + 移动 393×852，7 屏 × 2 + 1 张滚动附件图 = 15 张，`.screenshots/i03-g4/`；报告 `.screenshots/I03-G4-受控变化报告.md`。覆盖层底边 762 == TabBar 上沿 762，7 屏横向溢出全 `false`，移动态无双状态栏。
- **偏差（D-17 ~ D-23）**：16 第二徽标用状态代替「⭐ 重点」（无 isKey 字段）、时长/次数按同标题归并、8 增「编辑作品」、11/12 用显式「详情」按钮、16 不做「＋」添加位、空时间轴给 tip、paper-preview 基类 340px + 16 用 120px 变体。
- **回滚**：G4 单独提交，可 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **G4 验收点**，未进入 G5（守卫 + 核对表 + 20 张全量截图）。

### G5 · 守卫与验收收口

- **新增 2 个测试文件 + 2 份文档**：`archive-structure.test.ts`（16 项静态守卫）、`archive-page.test.tsx`（11 项行为）、`docs/增量轮次-I03-档案域核对表.md`、`.screenshots/I03-受控变化报告.md`。
- **静态守卫口径**：jsdom 没有布局引擎，只守「结构契约」——十屏必需类存在、覆盖层 `inset` 底部让位 TabBar（`calc(56px + var(--safe-bottom))`，`z-index 12 > 5`）、13 个结构组件逐项属性、十个横向承载类必带 gutter、零 `padding:0 0`、零 `#hex` / `rgb()`。与 CDP 像素采集互补，不互相替代。
- **行为守卫口径**：只守状态机——三卡入口、三列表往返、搜索三态（14/15/48）、提交写历史、结果进详情后关键词与条数还原、11 默认不展开记录面板、11 筛「电影」进出详情后 chip 与行数保持。
- **20 + 1 张双模式截图**：10 屏 × 桌面 1280×1000 / 移动 393×852，数据经页面内 IndexedDB 直写注入（3 作品 / 5 行为 / 3 知识含同名两条 / 3 城市 / 2 旅程 / 4 到访 / 3 个 SVG 附件）。实测九屏覆盖层桌面 74–782、移动 0–762，与 TabBar 间距 **0px**；十屏横向溢出全 `false`；移动态无重复状态栏。
- **本轮发现并修复 6 项**：
  1. **F-6** 17 写「1 张照片」却没有照片区 → `CityDetail` 增 `photoIds`（按到访汇总去重），17 补「旅途照片」格，数字与格子同源；
  2. **F-7** 13 出现「上海 · 上海」→ `region === name` 时省略地区；
  3. **F-8** 17 照片区落在结尾提示之后 → 顺序改为 时间轴 → 地方 → 照片 → tip；
  4. **F-9** 11 一进列表就自动展开首个作品的「观看记录」内联面板 → `useArchiveData` 不再默认选中，新建作品后仍自动选中（保住「新增 → ＋记一次」链路），并加用例锁住默认态；
  5. **F-10** 搜索聚焦时 3px 橙描边贴在内层 input 上 → 描边交给 `.search-field:focus-within`（整条框，offset 1），内层 `outline:none`；
  6. **F-11** `.photo-cell-photo` 圆角 `--r-md` → `--r-sm`（§7.2 #17）。
- **踩坑**：CDP 脚本一度把 `Runtime.evaluate` 发到浏览器级连接（无 `sessionId`），表现为「截图正常但点击报 target missing」——多 target 场景下所有页面操作必须带 `sessionId`。另：注入附件最初把 `encodeURIComponent` 的字符串喂给 `atob`，`InvalidCharacterError`；改为直接用 `new Blob([svg], {type:"image/svg+xml"})`。
- **与计划的偏差（D-24 ~ D-28）**：守卫按 D-6 的正确 `inset` 断言而非计划原文的 `inset:0`；services 的 +2 项已在 G2 落地不重复；17 补照片区、11 面板默认收起属验收期发现的缺口修复；截图多 1 张 08 滚动补充。
- **全套检查**：typecheck ✅ / lint ✅ / **14 文件 104 项测试** ✅（G4 77 → 104，+27）/ build ✅。
- **回滚**：G5 单独提交，可 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **I-03 验收点**，未进入 I-04。

## 增量轮次 I-04（事件域 · 6 屏）

> 计划与执行记录：`docs/增量轮次-I04-计划.md`（§2 裁决 D1–D6、§11 执行记录）。范围：屏 3 / 10 / 18 / 19 / 20 / 21。

### G1 · 覆盖层骨架 + 屏 3

- **单文件拆分**：`CadencePage.tsx` 691 → 193 行，抽出 `cadence-view.ts`（纯函数 113）/ `useCadenceStack.ts`（覆盖层栈 79）/ `useCadenceData.ts`（数据装配 163）/ `CadenceEventDetail.tsx`（375）/ `CadenceEventForm.tsx`（200）；新增 `cadence.css` 186 行与 `src/styles/components.css` 39 行。
- **屏 3 重做为纯列表**（D2）：`h1`「关键事件」→「事件」（§16.4 短名）；页头右缘 §7.1 图标按钮「＋」38×38 / `--r-sm` / `--surface` / `--shadow-s`；两个分组头 `🤖 自动关联` / `📌 独立事件` `--fs-16 --fw-bold` + 右侧计数（不造「管理事件」死入口，总览页那条 `Link → /cadence` 是实链，保留）；`.evt` 行 349×74 / `--r-md` / `padding:14px` / `gap:13px` / `--shadow-s`；图标 46×46 按 `iconKey` 映射 5 档浅底；状态 chip 按 §2.2 配对（逾期 `--coral-l`+`--coral-ink`、即将到期 `--lemon-l`+`--lemon-ink`）；停用事件整行 `opacity:.6` 且不渲染「今天完成」。
- **§7 通用件首落地**：`.success-button`（`--mint` / `--ink-deep` / `--fs-14` / `--fw-semi` / `--r-md` / `padding:8px 12px`）、`.chip-coral` / `.chip-lemon`。总览页「今天完成」由 `.home-quick-button`（`--fs-11 / 700 / --r-pill`）改为复用 `.success-button`，旧样式块删除 —— 关闭 I-02 登记的「成功按钮无实体」。
- **覆盖层骨架**（D1）：`.cadence-overlay` `inset:0 0 calc(56px + var(--safe-bottom)) 0` / `z-index:12`；`CadenceView` 落地 `detail` / `create` / `edit` 三支（`delete` 留 G4）；`Esc` 与硬件返回逐层关闭，关闭后 URL 仍 `/LifeTrace/cadence`。
- **功能保全**：G1 的 19 / 18 / 20 是「不丢链路」的临时载体——19 仍显示统计、历史增删改、「记录发生」；18/20 复用 `phase3-form`。G2 / G3 再按设计稿重做（D-30）。
- **四件套**：typecheck ✅ / lint ✅ / **15 文件 112 项测试** ✅（104 → 112，新增 `cadence-view.test.ts` 8 项）/ build ✅。
- **视觉验收**：桌面 1280×1000 + 移动 393×852 共 7 张（`.screenshots/i04-g1/`）；`overflowX` 双模式全 0；`.evt` 349×74、左右 22；覆盖层底边与 TabBar 差值 **0px**（桌面 782 / 移动 762）；滚到底末行 742 vs 762，留 20px。报告 `.screenshots/I04-G1-受控变化报告.md`。
- **偏差**：D-29 屏 3 底部 `tip` 随 G2 落（「小惊喜」= 屏 10 庆祝，先挂提示是半个假承诺）；D-30 19/18/20 临时载体非设计稿版式；D-31 副标题保留（与计划一致，登记备查）。
- **回滚**：G1 单独提交，可 `git revert`；禁止 `git checkout --` / `git reset --hard` / `git clean -fd`。
- **停止点**：停在 **G1 验收点**，未进入 G2。

### G2 · 屏 19 详情与屏 10 庆祝

- **屏 19 重绘**：`.sub-header` → `.event-hero`（`--grad-cool` / `--shadow-cool` / 装饰圆，`lbl` + 38px 大数字 + 左右脚注）→ `.blk`「历史记录 / 共 N 次 ＋ 补记」→ `.timeline`（`.tl-item` + 20×20 `--mint` 圆点 + 编辑/删除）→ `.save-btn`（`--grad-warm-solid` / `--ink-deep` / `--r-md` / `padding:15px`）。自动事件换 `--grad-cover-mint`，省略周期脚注，改为来源口径 + 停用/启用 + 成员关联。
- **屏 10 落地**：新增 `CelebrationOverlay`（`.celebrate` 径向渐变 / 🏆 / 完成啦！🎉 / 三项统计 / 太棒啦 ✨），2.6s 自动收起；`CelebrationBurst` 复用为落纸层。
- **修复 F-12**：`CelebrationBurst` 的 5 个彩纸色仍是 I-00 删除的 `--color-*` 旧令牌，实际渲染透明 → 改 `--orange / --mint / --blue / --coral / --lemon`（这是 I-00 遗留、屏 10 才暴露的缺陷）。
- **F-13 / F-14**：`.save-btn` 文案固定「✅ 今天完成」（忙碌只由 `disabled` 表达）；时间轴所有节点统一 ✓（原先首项 ✓、其余「·」像空节点）。
- **数据层**：`recordToday` 回读最新 `CadenceEvent` 快照供庆祝层统计，屏 3 与 19 共用 `celebrate()`。
- **四件套**：typecheck ✅ / lint ✅ / **15 文件 119 项测试** ✅（112 → 119，新增 7 项 Hero/时间轴用例；连跑 3 次全绿）/ build ✅。
- **视觉验收**：12 张（19 有记录 / 无记录 / 自动事件 / 补记表单 / 庆祝层 × 双模式 + 补记后 + 停用态）；覆盖层与 TabBar 0px、横向溢出 0、庆祝层满屏 `z-index:60`。报告 `.screenshots/I04-G2-受控变化报告.md`。
- **偏差**：D-32 删除入口迁往 20（G3 前空窗，已登记）；D-33 庆祝层用 `absolute`（`fixed` 会在桌面铺满窗口）；D-34 空态大数字降为 18px；D-35 时间轴同显照片缩略图（19 是照片唯一查看入口）；D-36 屏 3 tip 已落。
- **回滚**：G2 单独提交，可 `git revert`。
- **停止点**：停在 **G2 验收点**，未进入 G3。

### G3 · 屏 18 新建与屏 20 编辑表单

- **表单重绘**：`CadenceEventForm` 由 `phase3-form` 卡片式改为 §7.2 #39 `.sheet-head` + #20 `.form` + #18 `.field` + #19 `.save-btn`；关闭键 34×34 circle，标题 18px `--fw-extra`，新建态带副标题。
- **字段**：图标从 `<select>` 换成 9 枚 `.icon-pick`（46×46 / 选中 `--orange` + `--ink-deep`）；周期与阈值用 `.sel-row`；首页展示/启用用 §7.2 #23 `.switch`（44×25）；提示「仅应用内提醒，第一阶段不申请系统通知 🔔」。
- **双模差异**：20 追加 #16 `.warn-box`「修改周期只影响后续提醒计算，已有历史记录保持不变。」和 #28 `.danger-btn`「🗑️ 删除这个事件」；自动事件全字段只读、不渲染删除入口、保存走 `setDefinitionPatch({enabled})`。
- **删除入口预埋**：`CadencePage` 从整个栈找 `edit` 视图，`delete` 叠在 20 上时 20 保持可见，为 G4 的 `.dialog` 预留承载；G3 期间点击不删数据（D-32 延续）。
- **清理**：移除设计稿中不存在的「取消」按钮（原本滚到底才可见），删除 `cadence.css` 已无消费端的 `.cadence-overlay .phase3-form` 规则。
- **四件套**：typecheck ✅ / lint ✅ / **16 文件 124 项测试** ✅（119 → 124，新增 `CadenceEventForm.test.tsx` 5 项）/ build ✅。
- **视觉验收**：8 张（18 / 20 / 20 滚到底 / 20 自动事件 × 双模式）；覆盖层与 TabBar 0px、横向溢出 0、滚到底两按钮距 TabBar 54px。报告 `.screenshots/I04-G3-受控变化报告.md`。
- **偏差**：D-32 延续；D-37 `.warn-box` 复用 archive.css 既有实现；D-38 `.icon-pick` 46×46 取设计稿屏 18。
- **回滚**：G3 单独提交，可 `git revert`。
- **停止点**：停在 **G3 验收点**，未进入 G4。

### G4 · 屏 21 删除确认

- **通用弹窗首落地**：`components.css` 新增 §7.2 #38 `.dialog-wrap`（满铺 / flex 居中 / padding 24 / z-index 20）+ #45 `.dialog`（--surface / --r-lg / padding 22 20 / --shadow-device），`.dico` 32px、h3 16px `--fw-extra`、p 12px `--ink-2`、`.btns` gap 10 / margin-top 18。关闭 I-01「弹窗无实体」登记项。
- **D6 遮罩合成**：`::before{background:var(--ink);opacity:.42}` 等价 `rgba(58,58,68,.42)`，不写 rgba 字面量过 TC-56；双模式实测 computed 为 `rgb(58,58,68)` + `opacity .42`。
- **按钮配对**（D-39）：`.cancel` `--line`+`--ink-2`、`.ok.danger` `--coral`+`--ink-deep`，取 UI 稿屏 21 与 §2.1/§2.2；实测双按钮等宽 148×42。
- **屏 21 接线**：`CadenceDeleteDialog`（`role=alertdialog`）从屏 20 `.danger-btn` 推 `delete` 视图叠在表单上；取消 `pop` 回 20（表单仍在），确认 `deleteEvent` 后 `nav.reset()` 逐层回列表 + toast。关闭 D-32。
- **发生记录删除**：屏 19 时间轴 `.tl-action.danger` 从 `window.confirm` 切到同一 dialog（文案「删除这条发生记录？」），取消无副作用、确认 `deleteOccurrence` 后本层 `load()` 刷新。事件域两处 `window.confirm` 清零（其它 10 处按 D4 不在本轮范围）。
- **健壮性**（D-41）：`CadenceEventDetail.load()` 加 try/catch，避免卸载/DB 关闭期间读取产生未处理拒绝，129 项测试零 error。
- **四件套**：typecheck ✅ / lint ✅ / **17 文件 129 项测试** ✅（124 → 129，新增 `CadenceDeleteDialog.test.tsx` 3 项 + App 集成 2 项）/ build ✅。
- **视觉验收**：4 张（两类删除 × 双模式）；`.dialog-wrap` 满铺、`.dialog` 345×214 / r20、横向溢出 0；取消/确认行为 CDP 实测通过。报告 `.screenshots/I04-G4-受控变化报告.md`。
- **偏差**：D-39 / D-40（dialog 满铺含 TabBar 是 §7.2 #38 唯一例外）/ D-41。
- **回滚**：G4 单独提交，可 `git revert`。
- **停止点**：G4 曾停在此验收点，用户确认后已继续 G5。

### G5 · 守卫与验收收口（I-04 完成）

- **静态守卫**：新增 `cadence-structure.test.ts` 21 项——六屏结构件 CSS 实体 + TSX 消费端、§7.2 #6/#8/#18/#19/#28/#38/#39/#45 与 #42 逐项属性、D6 遮罩等值、CSS 零 `#hex`/`rgba()`/`linear-gradient`、archive 结构件只复用不重定义、页面级边距走 `--gutter`。
- **纯函数补齐**：`cadence-view.test.ts` 17 → 18 项，补 `formatPeriod` 未知单位回退、`relativeDays` 负数、自动事件 0 天「今天」、9 宫图标与四种自动来源文案。
- **页面行为**：新增 `cadence-page.test.tsx` 7 项——分组计数与实际行数一致、空组空态、点行进 19 Hero、＋进 18 并保存落 DB、19→20→21 取消无副作用、确认软删除回列表、屏 3「今天完成」写记录并出庆祝层三项统计。踩坑：服务层自动补齐 4 个预设事件，计数断言改为「头计数 == 实际行数」；`history.back()` 的 popstate 需 `waitFor(window.history.state === null)` 收口，消除 act 警告。
- **四件套**：typecheck ✅ / lint ✅ / **19 文件 160 项测试** ✅（129 → 160）/ build ✅。
- **视觉验收**：`.screenshots/i04-after/` 12 张（6 屏 × 双模式）+ `.tmp-i04/g5-accept.json`；横向溢出 0、覆盖层与 TabBar 差 0px（桌面 782 / 移动 762）、弹窗 345×214 且遮罩 `rgb(58,58,68)` + `opacity .42`、庆祝层与屏幕同框 `z-index:60`。桌面表单右侧多 15px 为 Chromium 常驻滚动条占位，非设计差异。
- **文档**：新增 `docs/增量轮次-I04-事件域核对表.md`（六屏 + §7.2 16 条 + §7.1 5 条）、`.screenshots/I04-受控变化报告.md`；`TEST_PLAN.md` 增加 I-04 覆盖说明，并澄清 TC-01～TC-05 属档案域、事件域对应 TC-14～TC-19。
- **偏差**：D-38（图标容器 46×46 取 UI 稿）、D-33（庆祝层 `absolute`）、I-08（toast 定位未动）等继续登记，不冒充完成。
- **停止点**：I-04 验收点，五组 G1→G5 全部完成；用户确认后已继续 I-05。

## I-05 年度 / 报告域（用户指令：不分阶段，一步到位）

- **计划**：`docs/增量轮次-I05-计划.md`（D1～D7 裁决、影响文件、回滚与验收要点）。
- **年度域**：新增 `annual-view.ts`（目标色调/文案/统计卡/年份概览/表单转换）、`useAnnualStack.ts`（`annualDepth`）、`AnnualGoalForm.tsx`（屏 23）、`AnnualGoalDetail.tsx`（屏 24）、`YearPicker.tsx`（屏 22）、`AnnualConfirmDialog.tsx`、`annual.css`；重写 `AnnualGoalsPage.tsx` 为屏 4 版式，保留 `goalService` 业务字段与 `CelebrationBurst` 达标庆祝。
- **报告域**：新增 `report-view.ts`、`useReportStack.ts`（`reportDepth`）、`ReportReflectionForm.tsx`（屏 25）、`ReportPreview.tsx`（屏 26）、`ReportExport.tsx`（屏 28）、`ReportSnapshots.tsx`（屏 27 + 只读快照）、`ReportConfirmDialog.tsx`、`report-overlay.css`；重写 `ReportPage.tsx` 保留统计/总结/快照/打印逻辑，四路径闭环可达。
- **通用件**：`components.css` 落地 §7.2 #41 `.kv`，关闭 I-02「.kv 边距」登记项；目标与快照删除统一走 `.dialog-wrap` / `.dialog`，事件域之外再消两处 `window.confirm`。
- **测试**：新增 6 个测试文件 30 项；全仓 **25 文件 189 项**，typecheck / lint / build 全绿。踩坑：页面测试须 `MemoryRouter` 包装；goal/snapshot 为软删除，断言用 `getAll()` / service 列表而非表 `count()`；React 受控 textarea 要用原生 value setter 触发 onChange。
- **视觉验收**：`.screenshots/i05-after/` 18 张（9 屏 × 双模式）；横向溢出 0、覆盖层与 TabBar 差 0px、`.goal-hero` 与 `.paper-preview` 左右 22px。走查发现屏 5 年份选择器贴边（父容器去 padding 后未自带 gutter），已在 `report-overlay.css` 修掉并重采；桌面报告纸右侧 37px 含 15px 滚动条占位，按 I-04 同类登记。
- **文档**：`.screenshots/I05-受控变化报告.md`、`docs/增量轮次-I05-年度报告域核对表.md`、`TEST_PLAN.md` I-05 覆盖说明。
- **偏差**：D-42（屏 26 报告纸较长需滚动看保存按钮）、D-43（桌面滚动条占位）、D-44（屏 24 数据来源 code→中文展示映射）。
- **停止点**：**I-05 验收点**，用户随后指令「开始进入 I-05，且不再细分阶段」已完成，继续 I-06。

## I-06 录入域（用户指令：不分阶段，一步到位）

- **计划**：`docs/增量轮次-I06-计划.md`（D1～D6 裁决、九屏 + 两遗留、回滚与验收要点）。
- **纯函数与栈**：新增 `entry-view.ts`（页签 / 标题 / 评分 / 作品元信息 / 保存文案）；`useArchiveStack.ts` 扩展 `entry` / `picker` / `activity` / `saved`，沿用 `pushState` / `popstate` / Esc。
- **九屏组件**：`EntryForm.tsx`（屏 7 / 42 / 43 / 44 四类切换）、`WorkPicker.tsx`（屏 45，含同名确认与建档）、`ActivityForm.tsx`（屏 46）、`EntrySaved.tsx`（屏 47，1.8s 后回来源）、`EntryConfirmDialog.tsx`、`entry.css`。
- **接线**：`ArchivePage.tsx` 页头 `＋` 进屏 7；屏 8「＋记一次」推屏 46；城市详情删除入口走 dialog；`useArchiveData.perform` 改返 `Promise<boolean>` 并暴露 `setError` / `deleteCity`。
- **闭环修正**：`showSaved()` 由 `push` 改为 `replace`，避免 1.8s 后回到残留表单；屏 45「＋ 新建同名作品」接 `mediaService.createWork` + `duplicateWork` 确认，确认后回填作品 id/name。
- **测试**：新增 `entry-view.test.ts` 10 项、`entry-structure.test.ts` 10 项、`entry-page.test.tsx` 7 项；全仓 **28 文件 216 项**，typecheck / lint / build 全绿。踩坑：城市详情异步渲染导致一次偶发失败，改 `findByRole` 修复。
- **测试环境修复**：本机 Vite 8 + Vitest 5 出现 `vitest` 模块实例分裂（setup 报 current suite、用例报 jest-dom matcher 缺失）。全仓用例统一改用 Vitest 全局 API，`setup.ts` 用 `expect.extend(matchers)`，`tsconfig.app.json` 补 `vitest/globals` 与 `@testing-library/jest-dom/vitest` 类型；业务代码零改动。
- **视觉验收**：`.screenshots/i06-after/` 18 张（9 屏 × 双模式）；横向溢出 0、覆盖层与 TabBar 差 0px（桌面 782 / 移动 762）、页签与表单走 22px gutter。CDP 几何记录 `.tmp-i06/i06-accept.json`。
- **文档**：`.screenshots/I06-受控变化报告.md`、`docs/增量轮次-I06-录入域核对表.md`、`TEST_PLAN.md` I-06 覆盖说明。
- **偏差**：D-45（列表 SubHeader 旧内联表单保留）、D-46（新建作品仅取名称、类型按页签推断）、D-47（业务 toast 与录入 toast 并存）。
- **停止点**：**I-06 验收点**，未进入 I-07（我的与系统）。

## 增量轮次 I-07：我的与系统域（一轮完成，2026-12-04）

- **计划**：`docs/增量轮次-I07-计划.md` —— 屏 6 / 29–39 九入口、屏 37/39 补 UI、只改 UI 层、不新增路由。
- **纯函数与数据层**：新增 `profile-view.ts`（九入口清单 / 标题 / 字节与日期格式 / 存储 `.kv` 行 / 提醒偏好归一化 / 清空文案）、`profile-data.ts`（封装备份/恢复/JSON/存储/附件/词表/偏好/清库，复用现有 service 不改其代码）。
- **覆盖层栈**：新增 `useProfileStack.ts`，state key `profileDepth`，pushState / popstate / Esc / replace，不新增路由。
- **组件**：`ProfileWorkspace.tsx`（屏 6 主容器 + 九入口 + 分发）、`ProfileSheet.tsx`（§7.2 #5 sub-header）、`ProfileViews.tsx`（29/30/31/33/34/35/36/37/38 各二级页）、`ProfileConfirmDialog.tsx`（§7.2 #38/#45，替换四处 `window.confirm`）、`profile.css`。
- **接线**：`App.tsx` 的 `ProfilePage` 改为 `ProfileWorkspace`，移除旧 `ProfileOverview` / `StorageBackupPanel` 内联承载；`index.css` 引入 `profile.css`。
- **屏 37 / 39**：提醒偏好以 `.switch` + `.sel-row` 收集并写 `appSettings`；清空数据真清库（与 `backup-service.restore` 同构的全表 clear），确认后回屏 1 总览空态。
- **闭环修正**：`.profile-overlay` 初版被 `.page-shell` 的 `padding-bottom` 撑到盖住 TabBar；改为显式 `bottom: calc(56px + var(--safe-bottom))` 并修掉媒体查询覆盖，底边与 TabBar 顶边差值归 0。
- **测试**：新增 `profile-view.test.ts` 9 + `profile-structure.test.ts` 7 + `profile-page.test.tsx` 5；更新 `App.test.tsx` profile 断言。全仓 **31 文件 237 项**，typecheck / lint / test / build 全绿。TC-56 12 项不变，`profile.css` 零硬编码。
- **视觉验收**：`.screenshots/i07-after/` 20 张（10 屏 × 双模式）；横向溢出 0、8 个二级覆盖层与 TabBar 差 0px（桌面 782 / 移动 762）、屏 39 dialog 双模式居中。CDP 脚本 `.tmp-i06/cdp-i07.mjs`，几何 `.tmp-i06/i07-accept.json`。
- **文档**：`.screenshots/I07-受控变化报告.md`、`docs/增量轮次-I07-我的与系统核对表.md`、`TEST_PLAN.md` I-07 覆盖说明。
- **偏差**：D-45（列表 SubHeader 旧内联表单保留，承载作者/年份与进度确认回归）、D-46（新建作品仅取名称）、D-47（双 toast 并存）；屏 37 偏好仅 UI + 持久化，未改事件域/首页提醒判定（遵循「不改业务规则」）。
- **停止点**：**I-07 验收点**，未进入 I-08（全局状态与术语复核）。

## 增量轮次 I-08：全局状态与降级（一轮完成，2026-12-04）

- **计划**：`docs/增量轮次-I08-计划.md` —— 屏 9 / 10 / 40 / 41 / 47 / 48 + GAP-03 术语清零；纯状态不新增路由、不改业务规则。
- **纯函数层**：新增 `global-state.ts`，按 `AttachmentServiceError.code` 分类 decode / quota / other，集中屏 40/41 文案、屏 9 标准文案、toast 变体、Tab 短名与禁用词表。
- **组件**：新增 `AttachmentFailureDialog.tsx`（屏 40/41 复用 §7.2 #38/#45 dialog，去备份跳 `/profile`）、`feedback.css`（空态 page 变体对齐 §7.2 #44）。
- **接线**：`AttachmentField` 按错误码分派弹窗，未知错误仍走行内提示；`DelightToast` 改用变体并把 `.delight-toast` 从 `fixed` 顶部浅底重做为 `absolute` + `bottom:110px` + `z-index:30` + nowrap，深底白字 / 成功态深薄荷底深墨字；`EmptyState` 新增 `page` 变体并支持多行说明，接入专业知识列表与搜索无结果态。
- **闭环修正**：多行说明初版用 `<span>` 包裹，命中档案域 `.archive-empty span` 的 60px 插画字号规则，导致空态文字巨大；改 `Fragment` + `<br />` 后重建重采，双模式 12 张截图正常。
- **术语清零**：新增 `glossary.test.ts`，扫描现行源码与活跃文档，Tab 短名五项、emoji-map 标签、产品全名、§16.3 实体名全部锁定；词表自身与 legacy 按 §16.6 排除。
- **测试**：新增 `global-state.test.ts` 10 + `feedback-structure.test.ts` 9 + `feedback-page.test.tsx` 5 + `glossary.test.ts` 5；全仓 **35 文件 266 项**，typecheck / lint / test / build 全绿。
- **视觉验收**：`.screenshots/i08-after/` 12 张（6 屏 × 双模式）；横向溢出 0、toast 距屏幕底 106–110px 且 z-index 30、失败弹窗 2 按钮；几何 `.tmp-i06/i08-accept.json`，脚本 `.tmp-i06/cdp-i08.mjs`（采集前注销 SW 避免缓存）。
- **文档**：`.screenshots/I08-受控变化报告.md`、`docs/增量轮次-I08-全局状态核对表.md`、`TEST_PLAN.md` I-08 覆盖说明。
- **偏差**：D-47 复核闭环（录入 `EntrySaved` 与业务 toast 不同路径）；D-48 屏 41 未照稿写「文字已经保存成功 ✅」（提交时落库，避免虚假承诺）；D-45 / D-46 顺延 I-09。
- **停止点**：**I-08 验收点**，未进入 I-09（48 屏全量验收）。

## I-09 全量验收（最终轮 · 2026-12-04）

- **计划**：`docs/增量轮次-I09-计划.md`，48 屏逐屏走查 + §7.2 45 项核对 + TC-57/TC-58 补齐，不改业务规则。
- **验收发现 F-01**：档案域仍有 4 处活跃 `window.confirm`（删除作品 / 删除旅程 / 同名覆盖 / 进度 100%），I-07/I-08 已清理 profile/feedback，档案域属遗漏。
- **收口**：新增 `confirm-gate.ts` 可注入确认网关（默认回退 window.confirm 保持单测隔离）；`ArchivePage` 挂载时注入基于 `.dialog-wrap`/`.dialog` 的 `EntryConfirmDialog`，卸载恢复；`useArchiveData` / `ArchiveList` 4 处统一走 `askConfirm()`。产品运行态零原生 confirm。
- **测试守卫**：新增 `structure-45.test.ts` 11 项，38 项直接 class + 7 项别名等价落点（home-ind→tab-bar::after、quick→home-shortcuts、setitem→按钮 class、toast→delight-toast、ring→goal-hero .bar、file-card→报告导出行、tabbar→tab-bar），合计 45 项。
- **视觉验收**：`.screenshots/i09-final/` **96 张**（48 屏 × 双模式），`.tmp-i06/cdp-i09.mjs` 全量脚本；横向溢出 0、覆盖层 gap 0px、弹窗正常。踩坑：初始 seed 事件/目标字段非法致 `/cadence` 白屏，改合法字段；39-clear 清库致后续详情屏无数据，移到采集末尾并每模式重 seed。
- **四件套**：全绿，全仓 **36 文件 277 项**（I-08 为 35/266）。
- **文档**：`.screenshots/I09-全量验收报告.md`、`docs/增量轮次-I09-全量验收核对表.md`，更新 TEST_PLAN TC-57/TC-58 矩阵。
- **最终裁决**：D-45 / D-46 由遗留转为有意设计裁决，不再顺延；D-49 屏 32 恢复覆盖确认由 I-07 证据覆盖；D-50 `.ring` 条形进度登记为别名。
- **停止点**：**V3.0 全量轮次闭环（I-00 ~ I-09 全部完成）**。
