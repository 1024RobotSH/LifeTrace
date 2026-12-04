import type { AttachmentStorageSummary } from "../attachments/attachment-service";
import type { EntityBase } from "../../db/models";
import { differenceInLocalDays, formatLocalDate } from "../../utils/date";

/** I-07 屏 6 的九个设置入口。 */
export type ProfileSettingKey =
  | "backup"
  | "restore"
  | "json"
  | "storage"
  | "attachments"
  | "domains"
  | "reminder"
  | "about"
  | "clear";

export type ProfileSettingGroup = {
  title: string;
  items: Array<{
    key: ProfileSettingKey;
    icon: string;
    tone: string;
    title: string;
    hint: string;
    dangerous?: boolean;
  }>;
};

export const PROFILE_SETTING_GROUPS: ProfileSettingGroup[] = [
  {
    title: "数据管理",
    items: [
      {
        key: "backup",
        icon: "💾",
        tone: "save",
        title: "数据备份",
        hint: "ZIP 完整备份 · 含图片",
      },
      {
        key: "restore",
        icon: "📥",
        tone: "restore",
        title: "数据恢复",
        hint: "从 ZIP 备份覆盖恢复",
      },
      {
        key: "json",
        icon: "📁",
        tone: "export",
        title: "导出 JSON",
        hint: "轻量备份 · 不含图片",
      },
    ],
  },
  {
    title: "系统配置",
    items: [
      {
        key: "storage",
        icon: "📦",
        tone: "storage",
        title: "存储空间",
        hint: "配额与持久化申请",
      },
      {
        key: "attachments",
        icon: "🖼️",
        tone: "attachments",
        title: "附件管理",
        hint: "清理孤立图片",
      },
      {
        key: "domains",
        icon: "🏷️",
        tone: "domains",
        title: "领域词表",
        hint: "管理阅读领域分类",
      },
      {
        key: "reminder",
        icon: "🔔",
        tone: "reminder",
        title: "提醒偏好",
        hint: "阈值与展示方式（仅应用内）",
      },
    ],
  },
  {
    title: "关于",
    items: [
      {
        key: "about",
        icon: "💛",
        tone: "about",
        title: "关于时迹",
        hint: "隐私声明与版本信息",
      },
      {
        key: "clear",
        icon: "🗑️",
        tone: "clear",
        title: "清空所有数据",
        hint: "危险操作，需二次确认 ⚠️",
        dangerous: true,
      },
    ],
  },
];

/** 屏 6「天陪伴」：从最早记录所在自然日至今天，首日计一天。 */
export function companionshipDays(
  records: Array<Pick<EntityBase, "createdAt">>,
  now: number = Date.now(),
): number {
  if (!records.length) return 0;
  const firstRecordAt = Math.min(...records.map((record) => record.createdAt));
  const elapsed = differenceInLocalDays(
    formatLocalDate(new Date(firstRecordAt)),
    formatLocalDate(new Date(now)),
  );
  return Math.max(1, elapsed + 1);
}

export const PROFILE_SCREEN_TITLES: Record<ProfileSettingKey, string> = {
  backup: "数据备份 💾",
  restore: "数据恢复 📥",
  json: "导出 JSON 🗂️",
  storage: "存储空间 📦",
  attachments: "附件管理 🖼️",
  domains: "领域词表 🏷️",
  reminder: "提醒偏好 🔔",
  about: "关于时迹 💛",
  clear: "清空所有数据 🗑️",
};

/** 备份进行中的进度文案（屏 30）。 */
export function backupProgressText(percent: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return clamped >= 100 ? "备份完成！文件已保存 ✅" : `正在打包你的生活记录 📦 ${clamped}%`;
}

/** JSON 导出范围说明（屏 33）。 */
export function jsonExportHint(): string {
  return "业务数据全量导出；图片附件只保留元数据，不含图片本体。";
}

/** 屏 34 存储明细的 `.kv` 行。 */
export function storageRows(summary: AttachmentStorageSummary): Array<[string, string]> {
  return [
    ["图片附件", formatBytes(summary.attachmentBytes)],
    ["业务数据", formatBytes(Math.max(0, summary.usageBytes - summary.attachmentBytes))],
    ["浏览器已用", formatBytes(summary.usageBytes)],
    ["浏览器配额", formatBytes(summary.quotaBytes)],
    ["可用空间", formatBytes(summary.availableBytes)],
    ["持久化保护", persistentText(summary.persistent)],
  ];
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return "浏览器未提供";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function persistentText(value: boolean | null): string {
  if (value === null) return "浏览器未提供";
  return value ? "已通过" : "未允许";
}

export function formatShortDate(timestamp: number | null): string {
  if (timestamp === null) return "还没有备份";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
  }).format(timestamp);
}

export function formatFullDate(timestamp: number | null): string {
  if (timestamp === null) return "还没有备份";
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

/** 屏 37 提醒偏好（仅应用内，不改业务规则）。 */
export type ReminderPreferences = {
  showDue: boolean;
  showOverdue: boolean;
  leadDays: number;
  backupIntervalDays: number;
};

export const DEFAULT_REMINDER_PREFERENCES: ReminderPreferences = {
  showDue: true,
  showOverdue: true,
  leadDays: 3,
  backupIntervalDays: 30,
};

export function normalizeReminderPreferences(value: unknown): ReminderPreferences {
  if (!value || typeof value !== "object") return { ...DEFAULT_REMINDER_PREFERENCES };
  const raw = value as Record<string, unknown>;
  const leadDays = Number(raw.leadDays);
  const backupIntervalDays = Number(raw.backupIntervalDays);
  return {
    showDue: typeof raw.showDue === "boolean" ? raw.showDue : DEFAULT_REMINDER_PREFERENCES.showDue,
    showOverdue:
      typeof raw.showOverdue === "boolean"
        ? raw.showOverdue
        : DEFAULT_REMINDER_PREFERENCES.showOverdue,
    leadDays:
      Number.isInteger(leadDays) && leadDays >= 0 && leadDays <= 30
        ? leadDays
        : DEFAULT_REMINDER_PREFERENCES.leadDays,
    backupIntervalDays:
      Number.isInteger(backupIntervalDays) && backupIntervalDays >= 1 && backupIntervalDays <= 180
        ? backupIntervalDays
        : DEFAULT_REMINDER_PREFERENCES.backupIntervalDays,
  };
}

/** 屏 39 二次确认文案。 */
export function clearDataConfirmText(recordCount: number, attachmentCount: number): string {
  return `${recordCount} 条记录、${attachmentCount} 张图片将被永久删除，无法撤销。强烈建议先返回做一次完整备份 💾`;
}
