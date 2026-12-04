import { describe, expect, it } from "vitest";
import type { EventDefinition } from "../../db/models";
import type { CadenceEvent } from "./cadence-service";
import {
  buildEventChips,
  buildEventMeta,
  formatMonthDay,
  formatPeriod,
  iconTone,
  relativeDays,
} from "./cadence-view";

const TODAY = "2026-12-04";

function definition(overrides: Partial<EventDefinition> = {}): EventDefinition {
  return {
    id: "event-1",
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    name: "洗车",
    iconKey: "carWash",
    showOnHome: true,
    enabled: true,
    ...overrides,
  } as EventDefinition;
}

function event(overrides: Partial<CadenceEvent> = {}): CadenceEvent {
  return {
    definition: definition(),
    lastOccurredDate: "2026-11-08",
    occurrenceCount: 12,
    reminder: { kind: "none" },
    isAutomatic: false,
    ...overrides,
  };
}

describe("cadence-view：屏 3 文案与状态映射（I-04 §5 G1）", () => {
  it("formatMonthDay 去掉前导零，非法值返回空串", () => {
    expect(formatMonthDay("2026-11-08")).toBe("11月8日");
    expect(formatMonthDay("2026-01-01")).toBe("1月1日");
    expect(formatMonthDay(undefined)).toBe("");
    expect(formatMonthDay("坏日期")).toBe("");
  });

  it("formatPeriod 三种单位与空值", () => {
    expect(formatPeriod({ unit: "days", value: 30 })).toBe("每 30 天");
    expect(formatPeriod({ unit: "months", value: 6 })).toBe("每 6 个月");
    expect(formatPeriod({ unit: "year", value: 1 })).toBe("每 1 年");
    expect(formatPeriod(undefined)).toBe("");
  });

  it("relativeDays 把 0 天说成今天", () => {
    expect(relativeDays(0)).toBe("今天");
    expect(relativeDays(1)).toBe("1 天前");
  });

  it("buildEventMeta：无记录", () => {
    expect(
      buildEventMeta(event({ lastOccurredDate: undefined }), TODAY),
    ).toBe("还没有记录");
  });

  it("buildEventMeta：自动事件按档案日期口径", () => {
    expect(
      buildEventMeta(
        event({ isAutomatic: true, lastOccurredDate: "2026-11-30" }),
        TODAY,
      ),
    ).toBe("上次 11月30日 · 距今 4 天");
  });

  it("buildEventMeta：独立事件有周期显示周期，无周期显示次数", () => {
    expect(
      buildEventMeta(
        event({ definition: definition({ period: { unit: "months", value: 6 } }) }),
        TODAY,
      ),
    ).toBe("26 天前 · 每 6 个月");
    expect(buildEventMeta(event(), TODAY)).toBe("26 天前 · 共 12 次");
  });

  it("buildEventChips：逾期 coral、即将到期 lemon、无提醒为空", () => {
    expect(
      buildEventChips(event({ reminder: { kind: "overdue", overdueDays: 5 } })),
    ).toEqual([{ label: "已逾期 5 天", tone: "coral" }]);
    expect(
      buildEventChips(event({ reminder: { kind: "due-soon", daysUntilDue: 3 } })),
    ).toEqual([{ label: "即将到期", tone: "lemon" }]);
    expect(buildEventChips(event())).toEqual([]);
  });

  it("iconTone：已知图标走既定浅底，未知回落 neutral", () => {
    expect(iconTone("movie")).toBe("orange");
    expect(iconTone("book")).toBe("mint");
    expect(iconTone("carWash")).toBe("blue");
    expect(iconTone("camping")).toBe("lemon");
    expect(iconTone("checkup")).toBe("coral");
    expect(iconTone("maintenance")).toBe("neutral");
    expect(iconTone("unknown-icon")).toBe("neutral");
  });
});
