# 数据模型与迁移

业务记录采用 UUID 主键。`createdAt`、`updatedAt` 和 `deletedAt` 使用毫秒时间戳；日期字段使用本地日历字符串 `YYYY-MM-DD`，不得直接以 UTC 解析业务日期。

业务实体的通用字段为：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | UUID |
| `createdAt` | number | 创建时间戳 |
| `updatedAt` | number | 最近更新时间戳 |
| `deletedAt` | number \| null | 软删除时间；未删除为 `null` |

## 实体与关系

| 实体 | 关键字段与关系 |
|---|---|
| `MediaWork` | `name`, `type`, author/director, year, `coverAttachmentId`, description, `tagIds` |
| `MediaActivity` | `workId` → `MediaWork`; 开始/完成日期、状态、1–5 评分、点评、进度、时长、附件 IDs |
| `KnowledgeRecord` | 标题、领域、学习日期、学习时长、来源、状态、摘要、理解、资料链接、复习日期、标签和附件 IDs |
| `TravelRecord` | 日期范围、范围类型、同行人 IDs、点评、标签和附件 IDs |
| `City` | 名称、地区、国家、备注、可选经纬度 |
| `Place` | `cityId` → `City`（必填）、名称、类别、地址、备注、可选经纬度 |
| `TravelVisit` | `travelId` → `TravelRecord`; `visitType` 为 `city` 或 `place`，并关联对应 City 或 Place、到访日期、点评及附件 IDs |
| `Companion` | 称呼、本人/家庭/朋友/其他关系、备注、可选头像附件 |
| `EventDefinition` | 独立事件定义或自动事件配置；名称、分类、emoji 映射 key、首页显示和启用状态、关联成员、结构化周期、提醒阈值 |
| `EventOccurrence` | `eventDefinitionId` → `EventDefinition`、发生日期、备注、同行人 IDs、附件 IDs |
| `AnnualGoal` | 年份、目标类型、目标值、权重、数据来源与筛选、统计周期、手动值/增量、里程碑和状态 |
| `AnnualReflection` | 年份和手动总结字段 |
| `AnnualReportSnapshot` | 年份、生成时间、应用版本、统计数值副本、总结副本和 Markdown 全文 |
| `Tag` | 标签名称 |
| `Attachment` | 文件名、MIME 类型和大小等元数据 |
| `AttachmentBlob` | 独立存储的二进制 Blob，以 `attachmentId` 为主键 |
| `AppSetting` | 设置 key/value |

实体类型定义位于 `src/db/models.ts`。Dexie 表和查询索引定义位于 `src/db/schema.ts`。多对多或复用关系通过稳定 ID 字段保存；第一阶段不使用自由文本代替城市、景点、作品或同行人引用。

## 数据库版本迁移

Dexie schema 版本与 ZIP 备份 `formatVersion` 是两个独立版本号。

| Dexie 版本 | 变更 |
|---|---|
| 1 | Phase 0：创建 `appSettings` 表 |
| 2 | Phase 1：保留设置数据，新增全部业务实体表、报告快照表、附件元数据表与 Blob 表 |

迁移由 `src/db/migrations.ts` 集中注册；v1→v2 不删除或重写既有 `appSettings` 记录。

| ZIP `formatVersion` | 变更 |
|---|---|
| 1 | 首版备份结构；Phase 4 实现导出/恢复和迁移兼容时维护详细字段规则 |

## 索引与查询

- 业务表以 `id` 为主键，常用关系、状态、日期、年份和软删除时间建立索引。
- 多值字段（标签、附件、同行人 IDs）使用 Dexie 多入口索引。
- 业务 Repository 统一过滤 `deletedAt !== null` 的记录；空值 `null` 不通过 IndexedDB 索引查询，而由共享过滤逻辑处理。

## Phase 2 归档规则

- `MediaWork` 与 `MediaActivity` 分离；作品按名称和类型精确查重，用户确认后才允许重复创建。年度完成数按行为完成日期归属；作品状态转换由领域服务校验。
- `KnowledgeRecord.domain` 必须来自默认领域或 `AppSetting` 中保存的自定义领域。学习时长按学习日期归属年度统计。
- `TravelRecord` 与 `TravelVisit` 分离保存。城市访问与景点访问使用判别联合；景点必须引用城市，景点访问不会隐式新增城市访问。
- 旅行年度按开始日期归属；旅行天数首尾日均计入。唯一城市数为显式城市访问与已访问景点所属城市的并集，访问次数仍分别按 `TravelVisit` 记录统计。
- 同行人使用可复用的 `Companion` 记录；首次打开旅行档案时确保存在「我」这一默认同行人。

## Phase 3 事件与目标规则

- `EventDefinition.kind` 区分 `independent` 与 `automatic`。自动事件配置含 `automaticSource`，从影音、知识或旅行记录实时推导日期与次数，不创建 `EventOccurrence`。
- 独立事件可配置 `period: { unit, value }` 和天数提醒阈值；月/年周期按日历顺延，目标月没有同日时取月末。提醒仅在应用内计算，不申请系统通知权限。
- `AnnualGoal.dataSource` 为自动目标时不保存当前进度；手动目标保存 `currentValue`；混合目标只保存 `manualIncrement`，自动值始终从所选档案数据实时计算。
- 年度目标数量/时间进度按目标值计算；时间记录分钟转换为小时。习惯型目标按日历周、月或季度计算达标周期比例；里程碑目标按已完成阶段比例计算。
- 年度整体进度按权重加权，单个目标贡献封顶 100%。自动统计使用目标年份与可选起止日期筛选，不缓存派生进度。

本阶段为现有 Dexie 表增加非索引属性，不改变索引定义或 Dexie schema 版本。

## 删除与清理

- Repository 默认隐藏软删除实体，删除操作写入 `deletedAt`，不立即物理删除。
- 启动时清理超过 30 天的软删除记录。
- 清理后扫描仍存记录的附件引用；仅对已因清理而成为孤立附件的元数据和 Blob 执行物理删除。
- 删除城市/景点、作品/行为等关系约束和确认交互由对应领域服务实现。
- 恢复备份时保留备份内的软删除状态。
