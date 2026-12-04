import {
  backupProgressText,
  clearDataConfirmText,
  companionshipDays,
  DEFAULT_REMINDER_PREFERENCES,
  formatBytes,
  formatFullDate,
  formatShortDate,
  jsonExportHint,
  normalizeReminderPreferences,
  persistentText,
  PROFILE_SCREEN_TITLES,
  PROFILE_SETTING_GROUPS,
  storageRows,
} from "./profile-view";
import type { AttachmentStorageSummary } from "../attachments/attachment-service";

const summary: AttachmentStorageSummary = {
  attachmentCount: 42,
  attachmentBytes: 18.6 * 1024 * 1024,
  orphanCount: 3,
  usageBytes: 19.3 * 1024 * 1024,
  quotaBytes: 200 * 1024 * 1024,
  availableBytes: 180 * 1024 * 1024,
  persistent: true,
};

describe("I-07 profile-view 纯函数", () => {
  it("屏 6 九个入口全部可达且分组", () => {
    const keys = PROFILE_SETTING_GROUPS.flatMap((group) =>
      group.items.map((item) => item.key),
    );
    expect(keys).toHaveLength(9);
    expect(new Set(keys).size).toBe(9);
    expect(keys).toEqual(
      expect.arrayContaining([
        "backup",
        "restore",
        "json",
        "storage",
        "attachments",
        "domains",
        "reminder",
        "about",
        "clear",
      ]),
    );
    expect(PROFILE_SETTING_GROUPS.map((group) => group.title)).toEqual([
      "数据管理",
      "系统配置",
      "关于",
    ]);
    expect(PROFILE_SETTING_GROUPS[2].items.find((item) => item.key === "clear")?.dangerous).toBe(true);
  });

  it("屏 6 天陪伴按最早记录累计自然日而非记录日去重", () => {
    const first = new Date(2026, 0, 1, 12).getTime();
    const now = new Date(2026, 0, 3, 9).getTime();
    expect(companionshipDays([], now)).toBe(0);
    expect(
      companionshipDays(
        [{ createdAt: first }, { createdAt: first + 60_000 }],
        now,
      ),
    ).toBe(3);
    expect(companionshipDays([{ createdAt: now }], now)).toBe(1);
  });

  it("九屏标题映射齐全", () => {
    expect(Object.keys(PROFILE_SCREEN_TITLES)).toHaveLength(9);
    expect(PROFILE_SCREEN_TITLES.backup).toContain("数据备份");
    expect(PROFILE_SCREEN_TITLES.reminder).toContain("提醒偏好");
  });

  it("备份进度文案封顶并完成", () => {
    expect(backupProgressText(-10)).toContain("0%");
    expect(backupProgressText(68)).toContain("68%");
    expect(backupProgressText(120)).toContain("备份完成");
  });

  it("字节与持久化格式化", () => {
    expect(formatBytes(null)).toBe("浏览器未提供");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(persistentText(true)).toBe("已通过");
    expect(persistentText(false)).toBe("未允许");
    expect(persistentText(null)).toBe("浏览器未提供");
  });

  it("日期格式化空值与具体值", () => {
    expect(formatShortDate(null)).toBe("还没有备份");
    expect(formatFullDate(null)).toBe("还没有备份");
    expect(formatShortDate(Date.parse("2026-11-28T10:00:00"))).toContain("11");
  });

  it("屏 34 存储明细使用 .kv 键值行数据", () => {
    const rows = storageRows(summary);
    expect(rows).toHaveLength(6);
    expect(rows[0][0]).toBe("图片附件");
    expect(rows[5][0]).toBe("持久化保护");
    expect(rows[5][1]).toBe("已通过");
  });

  it("JSON 导出范围说明", () => {
    expect(jsonExportHint()).toContain("图片附件");
    expect(jsonExportHint()).toContain("元数据");
  });

  it("提醒偏好默认值与过滤", () => {
    expect(normalizeReminderPreferences(undefined)).toEqual(
      DEFAULT_REMINDER_PREFERENCES,
    );
    expect(
      normalizeReminderPreferences({ leadDays: 999, backupIntervalDays: -1 }),
    ).toEqual(DEFAULT_REMINDER_PREFERENCES);
    const valid = normalizeReminderPreferences({
      showDue: false,
      showOverdue: true,
      leadDays: 7,
      backupIntervalDays: 15,
    });
    expect(valid.showDue).toBe(false);
    expect(valid.leadDays).toBe(7);
    expect(valid.backupIntervalDays).toBe(15);
  });

  it("清空数据确认文案含高风险提示", () => {
    const text = clearDataConfirmText(286, 42);
    expect(text).toContain("286 条记录");
    expect(text).toContain("42 张图片");
    expect(text).toContain("永久删除");
    expect(text).toContain("备份");
  });
});
