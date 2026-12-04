# 时迹 LifeTrace · 项目功能全景分析

> 清理说明（2026-12-04）：文中引用的 I-00 交接上下文与首轮盘点报告已清理，结论统一见 [`验收汇总报告.md`](验收汇总报告.md)。
> 分析日期：2026-12-03 ｜ 基准 commit：`c3eb289 chore: V3.0 规格同步与 I-00 交接基线`
> 分析方式：逐层阅读 `src/` 源码、`docs/` 工程记录与 `docs/spec/` 7 份规格文档，并实跑全套工程检查。
> 本文为工程记录，非规格；与 `docs/spec/` 冲突时一律以 `DESIGN.md` 为准。

---

## 1. 产品定位与边界

时迹 LifeTrace 是一款**移动端优先、纯本地运行**的生活档案 PWA：记录娱乐/阅读、专业知识学习、旅行足迹、关键事件与年度目标，并据此生成年度报告。全部业务数据（含图片）只存当前浏览器的 IndexedDB，**无账号、无后端、不上传**。部署形态为 GitHub Pages 静态站点（基路径 `/LifeTrace/`），支持添加到 iPhone 主屏幕离线使用。

**明确不做的范围**（PRD §1.4 / §10.2）：账号登录与云端同步、AI 大模型总结、地图与 POI API、社交与多人协作、图片云存储、外部平台抓取、复杂财务记账、系统通知推送（提醒仅应用内）、复杂间隔重复算法、自制 emoji/贴纸。

产品为单用户模型；家庭成员与朋友只是本地档案中的「同行人」条目，不拥有账号或权限。

---

## 2. 技术架构

| 层 | 内容 |
|---|---|
| 框架 | React 19 + TypeScript 5.9 + Vite 8；react-router-dom 7（BrowserRouter，basename 取 `BASE_URL`） |
| 数据 | Dexie 4 / IndexedDB，`LifeTraceDatabase` v2 schema，17 张表；JSZip 负责备份 |
| 样式 | Tailwind 3 + `src/styles/tokens.css` 设计令牌 + 各 feature 独立 CSS |
| 可视化 | recharts（已引入，统计目前以卡片为主） |
| PWA | vite-plugin-pwa（generateSW）、manifest、Service Worker、404.html SPA 回退 |
| 测试 | Vitest 5 + Testing Library + jsdom + fake-indexeddb |

分层：`UI Components → Application Services → Repositories → Dexie / IndexedDB`。所有领域服务都是 `createXxxService(db)` 工厂函数，便于注入测试数据库。

**启动链路**（`src/main.tsx`）：`initializeDatabase()` → 打开 Dexie → `cleanupExpiredSoftDeletes()`（清理 30 天前的软删除记录并回收孤立附件）→ 渲染应用；数据库打开失败时渲染友好降级页而非白屏崩溃。

**路由与导航**：6 个路由 `/`、`/archive`、`/cadence`、`/report`、`/annual-report`、`/profile`；底部 5 个 Tab 短名「总览 / 档案 / 事件 / 年度 / 我的」。

**数据层要点**：17 张表（mediaWorks、mediaActivities、knowledgeRecords、travelRecords、cities、places、travelVisits、companions、eventDefinitions、eventOccurrences、annualGoals、annualReflections、annualReportSnapshots、tags、attachments、attachmentBlobs、appSettings）；UUID 主键；所有业务实体共享 `id / createdAt / updatedAt / deletedAt`；业务日期统一用本地日历字符串 `YYYY-MM-DD`（不按 UTC 解析）；多值关系用 Dexie 多入口索引；`Repository` 统一过滤软删除，`createRepositories()` 集中装配 15 个仓储。

---

## 3. 功能模块全景

### 3.1 总览 `/`（`HomeDashboard.tsx`）
- 年度目标整体进度卡：按权重加权、单目标贡献封顶 100%；进度首次跨到 ≥100% 触发一次 `CelebrationBurst` 彩带庆祝。
- 快速记录入口：直达档案录入与事件发生记录。
- 关键事件提醒：展示启用且 `showOnHome` 的事件到期 / 逾期天数。
- 近期动态：跨实体按时间聚合。
- 备份提醒卡：引导前往「我的」做 ZIP 备份。

### 3.2 档案 `/archive`（`ArchivePage.tsx`，1369 行，最大模块）
全局搜索框（作品 / 城市 / 知识点）+ 空状态与无结果态；三个分类：娱乐、知识、旅行。

**娱乐 · 影音与阅读**
- 作品档案与行为分离：`MediaWork`（电影 / 剧集 / 综艺 / 纪录片 / 书籍）与 `MediaActivity`（一次观看或阅读）独立存储。
- 作品按「名称 + 类型」精确查重，命中时返回 `duplicate` 由用户确认才允许重复创建。
- 行为字段：起止 / 完成日期、状态机（planned / in-progress / completed / paused / abandoned）、1–5 评分、点评、进度（集数 / 页数语义）、时长、附件。
- 状态转换由 `canTransitionMediaStatus` 校验；进度 100% 给提示但不自动改状态；作品详情内联「记录行为 / 新增行为」。
- 统计：年度新增作品数、行为数、完成数、类型分布、评分分布与平均分（未评分不计入平均）。

**知识 · 专业学习**
- 字段：标题、领域、学习日期、时长、来源、状态（planned / in-progress / mastered / review）、核心要点、个人理解、资料链接、复习日期、标签、附件。
- 领域走受控词表：默认词表 + `AppSetting` 保存的自定义领域，去重后合并，避免同义分裂；「我的」页可增删领域。
- 领域 / 状态 / 日期区间筛选；学习时长累计到时间型年度目标。

**旅行 · 旅行足迹**
- `TravelRecord`（起止日期、本地 / 外地、同行人、点评）与 `TravelVisit`（到访）分离；到访用判别联合区分 `city` 与 `place`，景点必须归属城市。
- 城市、景点、同行人均为可复用实体，带增删改与引用校验（删除被引用的城市会抛错）。
- 统计口径：旅行天数首尾日均计入；旅行按开始日期归属年份；唯一城市数 = 显式城市访问 ∪ 已访问景点所属城市；到访次数按 `TravelVisit` 记录数分别统计。

### 3.3 事件 `/cadence`（`CadencePage.tsx` + `cadence-service.ts`）
- **独立事件**：名称、分类、内置 emoji、首页显示 / 启用开关、关联成员、周期 `{ days | months | year, value }`、提前提醒天数。月 / 年周期按日历顺延（目标月无同日取月末）；提醒仅应用内计算，不申请系统通知权限。
- **自动事件**：4 个内置来源（上次观影 / 上次读完书 / 上次专业学习 / 上次家庭旅行），从档案最近行为日期实时推导，`ensureAutomaticDefinitions()` 自动补齐定义，**不生成 `EventOccurrence`**。
- 发生记录 CRUD、事件详情、历史记录列表、补录历史日期按「距今年份」展示；删除定义与发生记录均带确认。

### 3.4 年度 `/report`（`AnnualGoalsPage.tsx` + `goal-service.ts`）
- 年份切换、目标创建 / 编辑 / 删除、里程碑勾选。
- 4 种目标类型：数量型、时间型（分钟换算小时）、里程碑型（已完成阶段比例）、习惯型（按周 / 月 / 季度算达标周期比例）。
- 3 种数据来源：自动（进度实时算、不落库）、手动（保存 `currentValue`）、混合（自动值 + `manualIncrement`）。
- 整体进度按 `weight` 加权、单目标超额封顶 100%；统计范围用目标年份与可选起止日期筛选，不缓存派生值。
- 右上角 📝 进入年度报告；达标时触发庆祝动效。

### 3.5 年度报告 `/annual-report`（`ReportPage.tsx`）
- **统计**（`statistics-service.ts`）：娱乐、知识、旅行、关键事件、年度目标五组口径；一律按行为生效日期 / 学习日期 / 旅行开始日期 / 事件发生日期归属年份，切换年份无跨年数据混入。
- **总结**：六字段手动总结（最自豪 / 最大收获 / 遗憾 / 难忘经历 / 想对重要的人说 / 对明年的期待），保存为合并式更新，未传字段保留。
- **输出**：`buildReportMarkdown()` 生成 Markdown 报告、复制纯文本、导出 `.md` 文件、保存**只读快照**（存统计副本 + 总结全文 + Markdown + 应用版本，生成后不可变）、历史快照查看 / 删除。
- **打印**：浏览器原生 `window.print()` + `@media print` 专用只读视图，主报告与快照视图均可打印 / 导出 PDF，共用同一份 `stats` / `reflection` / `previewMarkdown` 保证内容一致。

### 3.6 我的 `/profile`（`App.tsx` 内 `ProfilePage` + `StorageBackupPanel`）
- **概览**：记录条数、城市数、记录天数（跨 9 类实体聚合）。
- **数据管理**（`backup-service.ts`，`CURRENT_BACKUP_FORMAT_VERSION = 2`）：
  - ZIP 完整备份：全部记录 + 被引用的图片 Blob + `manifest.json`（格式版本、应用版本、附件数、各表记录数、上次备份时间）。
  - JSON 导出：仅文字记录，不含图片二进制。
  - 恢复：先 `prepareRestore()` 生成预览，二次确认后 `restore()` 覆盖写入；高版本 `formatVersion` 拒绝且原数据不动、旧版自动迁移、无效 ZIP 不破坏现有库。
- **存储**：配额 / 持久化视图、启动时请求 `navigator.storage.persist()`、清理无引用图片。
- **系统配置**：知识领域词表管理、提醒偏好入口卡片（跳事件页）。
- **关于时迹**：吉祥物插画 + 数据本地化承诺 + 版本号。

---

## 4. 领域服务清单与关键业务口径

| 服务 | 主要能力 |
|---|---|
| `media-service.ts` | 作品查重、行为状态机与进度语义、作品 / 行为 CRUD、娱乐年度统计 |
| `knowledge-service.ts` | 受控领域词表、草稿校验、筛选、CRUD、知识年度统计 |
| `travel-service.ts` | 城市 / 景点 / 同行人 / 旅行 / 到访全套 CRUD、关联校验（事务）、旅行统计 |
| `cadence-service.ts` | 自动定义补齐、周期到期与提醒计算、事件与发生记录 CRUD、事件聚合 |
| `goal-service.ts` | 目标校验、四类进度计算、混合值、习惯周期、加权总进度 |
| `statistics-service.ts` | 五组年度统计聚合，跨年归属口径唯一实现处 |
| `report-service.ts` | 总结 CRUD、Markdown 模板、纯文本去标记、只读快照、下载 Blob |
| `attachment-service.ts` | 1600px 压缩、HEIC 拒绝、Blob 存取、引用扫描、孤立清理、配额与持久化 |
| `backup-service.ts` | JSON / ZIP 导出、manifest、恢复预览与覆盖恢复、版本兼容 |

**关键口径**：软删除统一写 `deletedAt`，启动 30 天后物理清理并只回收由此产生的孤立附件；附件被多条记录引用时删一条不删图；Dexie schema 版本（2）与 ZIP `formatVersion`（2）是两套独立版本号；自动目标与自动事件都不持久化派生值。

---

## 5. 横切能力

- **附件体系**：元数据与 Blob 分表；Canvas 压缩、HEIC 解码失败明确报错；配额不足自动暂停存图但文字照常保存；特性检测 + 降级。
- **情感化体验**：`emoji-map.ts` 集中映射语义 emoji 与文字标签；`copy.ts` 统一温暖文案；`Illustration.tsx` 内置 7 个手账风 SVG 变体；`EmptyState`、`StarRating`、`DelightToast`、`CelebrationBurst` 组件；`prefers-reduced-motion` 降级。
- **可访问性**：正文 / 标签对比度 ≥ 4.5:1（WCAG AA）；语义 emoji 带 `aria-label`、装饰 emoji 带 `aria-hidden`；打印样式保留颜色。
- **PWA 与部署**：SW 预缓存 37 项；`public/404.html` + `index.html` 恢复脚本解决 Pages 子路由刷新 404；`.nojekyll`；GitHub Actions 流水线 typecheck → lint → test → build → deploy。
- **令牌一致性测试**：`tokens-consistency.test.ts` 校验令牌完整性、字号与 `DESIGN.md` 对齐、源码无硬编码 hex/rgb。

---

## 6. 实测工程状态（2026-12-03）

| 检查 | 结果 |
|---|---|
| `npm run typecheck` | ✅ 通过 |
| `npm run lint` | ✅ 通过 |
| `npm test` | ✅ 9 个测试文件 / 44 项测试全通过（4.26s） |
| `npm run build` | ✅ 62 模块，主包 609.31 kB（gzip 185.09 kB），PWA 生成 `sw.js` 并预缓存 37 项 |
| Git | HEAD `c3eb289`，基线提交后工作区干净 |
| 验收矩阵 | `docs/TEST_PLAN.md` 记录 TC-01～TC-56 全部通过，含 iPhone 16 / iOS 27.3 实机回填 |

**两个非阻塞工程提示**：`App.test.tsx` 存在 React `act(...)` 未包裹的 stderr 警告（测试仍通过）；主 bundle 超过 500 kB，构建给出代码分割建议。二者均不影响功能。

---

## 7. 未完成的任务清单

### A. 硬前置：增量轮次 I-00（**尚未开始**，未验收不得进入 I-01）
来源：`docs/增量轮次-I00-新窗口交接上下文.md` §5、`docs/增量轮次-I00-首轮盘点报告.md` §4、`docs/DECISIONS.md` ADR-I00-01~04。

| 项 | 内容 | 状态 |
|---|---|---|
| GAP-01 | 令牌迁移三阶段：T1 并存（`tokens.css` ← `DESIGN.md` §A 101 个令牌逐字复制；`tokens.legacy.css` 保留 56 个旧令牌；固定 import 顺序）→ T2 逐文件迁移 9 个文件的旧令牌引用（禁止全局 sed）→ T3 legacy 引用归零后删除 | ⬜ |
| F-06 | `tokens-consistency.test.ts` 必须与 T1 **同轮重写**为比对 §A，否则 `npm test` 必挂 | ⬜ |
| Q1 / ADR-I00-01 | 配置层（`tailwind.config.js` / `vite.config.ts` / `index.html`）保留字面量但逐值标注来源，扩展「值 == §A」校验；`fontFamily` 收敛为唯一值；修复 `primary-focus` 配置层与令牌层取值漂移 | ⬜ |
| Q2 / ADR-I00-02 | `--color-primary-focus` 按 §2.2 重选：浅底文字 → `--orange-ink`，填充底文字 → `--ink-deep`；`storage-backup.css:243` 与 `Illustration.tsx:324` 两处需单独判定 | ⬜ |
| GAP-02 | 画布 `390×844` → `393×852pt`，引入 `--gutter:22px` / `--status-h:54px` / `--safe-bottom:34px` | ⬜ |
| GAP-03 / Q3 | 术语清零 4 处（`App.tsx:250,252`、`emoji-map.ts:4,5`），Tab 短名统一 | ⬜ |
| 验证 | T1 前后 6 路由截图零回归对比、393×852 新基线截图归档、全套检查、向 `DEVELOPMENT_LOG.md` 追加记录 | ⬜ |

### B. I-01～I-09：48 屏视觉对齐（I-00 验收后）
- 48 屏复验分布：A 24 屏（已有功能需视觉对齐）｜ B 13 屏（形态不同）｜ **C 3 屏（确实缺失）** ｜ D 8 屏（状态 / 反馈核对）。结论是「视觉对齐」，**不是补功能**。
- F-01：全仓库 **11 处 `window.confirm`**，无自定义 dialog / sheet 体系；而 UI 稿有 `dialog` / `dialog-wrap`，表单与确认屏需按 `DESIGN.md` §7 重建形态，是主要工作量。
- F-02：UI 稿 171 个 class 与源码 355 个 class 交集仅 14 个，§7.2 的 45 项结构组件基本需重建，不能只改颜色。
- 轮次：I-01 通用组件 → I-02 五主屏 + TabBar → I-03 档案 → I-04 事件 → I-05 年度 / 报告 → I-06 录入 → I-07 我的与系统 → I-08 全局复核 → I-09 TC-57 / TC-58 验收。

### C. 3 个 C 类缺失屏（只新增 UI 组件与挂载点，不改业务规则）
| 屏 | 缺口 | 轮次 |
|---|---|---|
| 37 提醒偏好 | 入口卡片已有（`App.tsx:169`），缺独立「阈值与展示方式」设置界面 | I-07 |
| 39 清空数据二次确认 | 全仓库无清空数据能力（勿与屏 32 覆盖恢复确认、附件清理混淆） | I-07 |
| 45 关联作品选择 / 新建 | `ArchivePage` 只有作品详情下内联行为表单，缺「选已有或新建」的关联流程 | I-06 |

### D. 已知限制与后续规划
- L1～L9：打印需手动勾选背景图形、emoji 依赖系统字体、HEIC 不支持、纯本地无跨设备同步、IndexedDB 配额、PWA 首次需联网、Pages 404 回退依赖、ZIP 体积随图片增长、实机性能由用户回填。
- 规划方向：跨设备同步（WebDAV / 端到端加密备份）、多年对比、深色模式、外部数据导入、趋势图与分布图（recharts 已引入）、备份加密、附件 WebP 优化。

### E. 工程小项（非阻塞）
`App.test.tsx` 的 `act(...)` 警告、主 bundle 609 kB 的代码分割。

---

## 8. 下一步建议（按 R-INC-03：先计划，确认后动手）

项目自身的迭代铁律要求「每轮先输出改动清单 + 依据条款 + 回滚方式，确认后执行」，且 `docs/spec/` 只读、业务规则冻结、一轮一 GAP、每轮跑全套检查。因此 I-00 的编码**需用户确认后才启动**。

**I-00 / Stage T1 计划要点（待确认）**
1. 改动文件：`src/styles/tokens.css`（覆盖为 §A 101 个令牌）、新建 `src/styles/tokens.legacy.css`（56 个旧令牌，加 DEPRECATED 头）、`src/index.css`（import 顺序 + 画布 + 安全区）、`src/styles/tokens-consistency.test.ts`（同轮重写）、`src/App.tsx` 与 `src/emotion/emoji-map.ts`（术语 4 处）、`tailwind.config.js` / `vite.config.ts` / `index.html`（Q1 来源标注 + 值对齐）。
2. 依据：`DESIGN.md` §A / §2.2 / §8 / §16、ADR-I00-01~04、盘点报告 F-04 / F-05 / F-06、R-INC-01~08。
3. 零回归验证：T1 前后在 6 个路由截图对比；`--font-family` 在 Windows 回退系统 sans-serif 属 §1.1 预期的变化，单独记录。
4. 回滚边界：以 `c3eb289` 为起点；T1 失败仅回滚本轮 `src/styles/`、`src/index.css`、测试文件与新建的 legacy 文件；T2 逐文件 `git checkout -- <file>`；T3 恢复 legacy 文件与 import。
5. 每个 Stage 结束执行 `npm run typecheck && npm run lint && npm test && npm run build`，并向 `docs/DEVELOPMENT_LOG.md` 追加记录。

---

*本文由功能分析任务生成；仅做只读盘点与文档产出，未修改任何源码或 `docs/spec/` 规格文件。*
