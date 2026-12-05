import type { EventDefinition } from "../../db/models";
import type { CadenceEvent } from "./cadence-service";
import {
  automaticLabels,
  buildEventChips,
  buildEventHero,
  buildEventMeta,
  buildHomeEventPresentation,
  buildOccurrenceStats,
  buildTimeline,
  formatDottedDate,
  formatMonthDay,
  formatPeriod,
  iconChoices,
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
    const overdue = event({ reminder: { kind: "overdue", overdueDays: 5 } });
    expect(buildEventChips(overdue)).toEqual([
      { label: "已逾期 5 天", tone: "coral" },
    ]);
    expect(buildEventChips(overdue, { showOverdue: false })).toEqual([]);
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

describe("cadence-view：屏 19 Hero 与时间轴（I-04 §5 G2）", () => {
  it("buildEventHero：有记录给「23 天前」+ 日期次数 + 周期提醒", () => {
    expect(
      buildEventHero(
        event({
          lastOccurredDate: "2026-11-11",
          occurrenceCount: 12,
          definition: definition({ period: { unit: "days", value: 30 } }),
          reminder: { kind: "due-soon", daysUntilDue: 7 },
        }),
        "2026-12-04",
      ),
    ).toEqual({
      label: "📅 上次发生",
      value: "23",
      unit: "天前",
      footLeft: "11月11日 · 共 12 次",
      footRight: "每 30 天 · 还有 7 天",
      note: "",
    });
  });

  it("buildEventHero：今天发生说「今天」，逾期给逾期天数", () => {
    const hero = buildEventHero(
      event({
        lastOccurredDate: "2026-12-04",
        daysSince: 0,
        definition: definition({ period: { unit: "days", value: 14 } }),
        reminder: { kind: "overdue", overdueDays: 3 },
      }),
      "2026-12-04",
    );
    expect(hero.value).toBe("今天");
    expect(hero.unit).toBe("");
    expect(hero.footRight).toBe("每 14 天 · 逾期 3 天");
  });

  it("buildEventHero：自动事件不给周期文案，只给来源口径", () => {
    const hero = buildEventHero(
      event({
        isAutomatic: true,
        lastOccurredDate: "2026-11-30",
        definition: definition({
          kind: "automatic",
          automaticSource: "last-movie",
        }),
        reminder: { kind: "due-soon", daysUntilDue: 2 },
      }),
      "2026-12-04",
    );
    expect(hero.footRight).toBe("");
    expect(hero.note).toBe(
      "按全部娱乐类型的完成日期；缺少完成日期时使用开始日期，不含书籍",
    );
  });

  it("buildEventHero：无记录走空态，不显示日期与周期", () => {
    const hero = buildEventHero(
      event({
        lastOccurredDate: undefined,
        definition: definition({ period: { unit: "days", value: 30 } }),
      }),
      "2026-12-04",
    );
    expect(hero.value).toBe("还没有记录");
    expect(hero.footLeft).toBe("");
    expect(hero.footRight).toBe("");
  });

  it("formatDottedDate 只转换合法日期", () => {
    expect(formatDottedDate("2026-11-08")).toBe("2026.11.08");
    expect(formatDottedDate("2026-11")).toBe("");
    expect(formatDottedDate(undefined)).toBe("");
  });

  it("buildTimeline：标题带日期与事件名，副文案拼备注/同行/照片张数", () => {
    expect(
      buildTimeline(
        [
          {
            id: "o1",
            occurrenceDate: "2026-12-04",
            notes: "常规保养",
            attachmentIds: ["a1", "a2"],
            companionIds: ["c1", "c2"],
          },
          {
            id: "o2",
            occurrenceDate: "2026-11-08",
            notes: "",
            attachmentIds: [],
            companionIds: [],
          },
        ],
        {
          name: "洗车",
          today: "2026-12-04",
          companionNames: { c1: "小林", c2: "阿岚" },
        },
      ),
    ).toEqual([
      {
        id: "o1",
        title: "2026.12.04 · 洗车",
        meta: "今天 · 常规保养 · 同行 小林、阿岚 · 2 张照片",
        attachmentIds: ["a1", "a2"],
      },
      {
        id: "o2",
        title: "2026.11.08 · 洗车",
        meta: "距今 26 天",
        attachmentIds: [],
      },
    ]);
  });

  it("buildTimeline：同行人缺失时丢掉该段，不出现空括号", () => {
    const [item] = buildTimeline(
      [
        {
          id: "o1",
          occurrenceDate: "2026-12-01",
          attachmentIds: [],
          companionIds: ["missing"],
        },
      ],
      { name: "体检", today: "2026-12-04", companionNames: {} },
    );
    expect(item.meta).toBe("距今 3 天");
  });
});

describe("cadence-view：G5 收口补齐的边界分支", () => {
  it("formatPeriod 未知单位回退到「天」，relativeDays 负数不说「-1 天前」", () => {
    expect(formatPeriod({ unit: "weeks", value: 2 })).toBe("每 2 天");
    expect(relativeDays(-1)).toBe("今天");
  });

  it("buildEventMeta：daysSince 为 0 时自动事件说「今天」", () => {
    expect(
      buildEventMeta(
        event({ isAutomatic: true, lastOccurredDate: TODAY, daysSince: 0 }),
        TODAY,
      ),
    ).toBe(`上次 12月4日 · 今天`);
  });

  it("iconChoices 是表单 9 宫且无重复，automaticLabels 覆盖四种来源", () => {
    expect(iconChoices).toHaveLength(9);
    expect(new Set(iconChoices).size).toBe(9);
    expect(Object.keys(automaticLabels)).toEqual([
      "last-movie",
      "last-book-completion",
      "last-knowledge-study",
      "last-family-trip",
    ]);
  });
});

describe("cadence-view：详情完成统计", () => {
  it("按发生日期统计今年、本月与累计次数", () => {
    expect(
      buildOccurrenceStats(
        [
          { occurrenceDate: "2026-12-05" },
          { occurrenceDate: "2026-12-01" },
          { occurrenceDate: "2026-11-30" },
          { occurrenceDate: "2025-12-31" },
        ],
        "2026-12-05",
      ),
    ).toEqual({
      year: "2026",
      yearCount: 3,
      monthCount: 2,
      totalCount: 4,
    });
  });
});

describe("cadence-view：总览快速打卡边界", () => {
  const periodicEvent = () =>
    event({
      lastOccurredDate: "2026-05-01",
      daysSince: 9,
      dueDate: "2026-05-31",
      definition: definition({
        period: { unit: "days", value: 30 },
        reminderThresholdDays: 7,
      }),
    });

  it("展示上次与下次两行，并在提醒日前禁用", () => {
    const result = buildHomeEventPresentation(periodicEvent(), "2026-05-10");
    expect(result).toMatchObject({
      lastLine: "上次 5月1日 · 距今 9 天",
      nextLine: "下次 5月31日",
      completeLabel: "今天完成",
      completeDisabled: true,
      disabledReason: "到 5月24日 可再次完成",
    });
  });

  it("到提醒日重新使能，但打卡当天即使阈值覆盖全周期也保持禁用", () => {
    expect(
      buildHomeEventPresentation(periodicEvent(), "2026-05-24")
        .completeDisabled,
    ).toBe(false);
    const sameDay = event({
      ...periodicEvent(),
      daysSince: 0,
      definition: definition({
        period: { unit: "days", value: 30 },
        reminderThresholdDays: 30,
      }),
    });
    expect(buildHomeEventPresentation(sameDay, "2026-05-01")).toMatchObject({
      completeLabel: "今天已完成",
      completeDisabled: true,
    });
  });

  it("无周期事件当天禁用、次日恢复；新事件可立即完成", () => {
    const withoutPeriod = event({
      lastOccurredDate: "2026-05-01",
      dueDate: undefined,
      daysSince: 1,
    });
    expect(
      buildHomeEventPresentation(withoutPeriod, "2026-05-01")
        .completeDisabled,
    ).toBe(true);
    expect(
      buildHomeEventPresentation(withoutPeriod, "2026-05-02"),
    ).toMatchObject({ completeDisabled: false, nextLine: "下次 未设周期" });
    expect(
      buildHomeEventPresentation(
        event({ lastOccurredDate: undefined, dueDate: undefined }),
        "2026-05-02",
      ),
    ).toMatchObject({
      lastLine: "还没有记录",
      nextLine: "",
      completeDisabled: false,
    });
  });
});
