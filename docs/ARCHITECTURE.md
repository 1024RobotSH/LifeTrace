# Architecture

时迹采用 React + TypeScript 移动端优先架构，业务数据保存在 Dexie/IndexedDB。

## 分层

```text
UI Components
  -> Application Services
  -> Repositories
  -> Dexie / IndexedDB
```

## 核心服务

- Statistics Service：作品数、行为数、旅行统计、目标进度和年度报告口径。
- Attachment Service：图片压缩、HEIC 降级、Blob 存储和引用扫描。
- Backup / Restore Service：JSON 导出、ZIP 完整备份、格式迁移和覆盖恢复。
- Report Service：年度统计、Markdown 报告和只读快照。
- Emotion Module：统一 emoji 映射、文案、插画、动效和可访问性属性。
