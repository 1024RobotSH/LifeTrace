# 数据模型与迁移

通用实体字段：

- `id`: UUID
- `createdAt`: 时间戳
- `updatedAt`: 时间戳
- `deletedAt`: 软删除时间戳或 `null`
- 业务日期使用本地日期字符串 `YYYY-MM-DD`

核心实体包含 `MediaWork`、`MediaActivity`、`KnowledgeRecord`、`TravelRecord`、`City`、`Place`、`TravelVisit`、`Companion`、`EventDefinition`、`EventOccurrence`、`AnnualGoal`、`AnnualReflection`、`Tag`、`Attachment` 和 `AppSetting`。

## 删除规则

- 查询、统计、搜索和备份默认排除已软删除实体。
- 启动时清理超过 30 天的软删除记录。
- 物理清理附件前必须确认没有剩余引用。
- 恢复备份时保留软删除状态。

## 备份格式版本

| formatVersion | 说明 |
|---|---|
| 1 | 当前首版数据与附件格式 |

更高版本拒绝恢复；上一版本允许迁移；更早版本明确提示不支持。
