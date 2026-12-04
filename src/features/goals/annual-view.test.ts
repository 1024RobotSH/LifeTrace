import { describe, expect, it } from "vitest";
import type { AnnualStatistics } from "../report/statistics-service";
import {
  buildAnnualStatCards,
  buildGoalInput,
  buildReportStatCards,
  buildYearOverviews,
  goalHint,
  goalMetaText,
  goalPercent,
  goalTone,
  goalTypeIcons,
  goalValueText,
  sourceLabels,
} from "./annual-view";
import type { GoalProgress } from "./goal-service";

function progress(overrides: Partial<GoalProgress> = {}): GoalProgress {
  return {
    goal: {
      id: "g1",
      name: "看 30 部电影",
      year: 2026,
      goalType: "quantity",
      targetValue: 30,
      unit: "部",
      weight: 1,
      dataSource: "automatic",
      dataFilter: { dataTypes: ["mediaActivities"], filters: { mediaStatus: "completed" } },
      status: "in-progress",
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    },
    automaticValue: 23,
    manualValue: 0,
    currentValue: 23,
    ratio: 23 / 30,
    completed: false,
    exceeded: false,
    ...overrides,
  };
}

function stats(year: number): AnnualStatistics {
  return {
    year,
    media: {
      newWorkCount: 3,
      activityCount: 5,
      completedCount: 2,
      typeDistribution: {},
      ratingDistribution: {
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
        unrated: 0,
      },
      averageRating: null,
    },
    knowledge: {
      recordCount: 4,
      durationHours: 12.5,
      domainDistribution: {},
      statusDistribution: {
        planned: 0,
        "in-progress": 0,
        mastered: 0,
        review: 0,
      },
    },
    travel: {
      tripCount: 3,
      travelDays: 7,
      uniqueCityCount: 2,
      uniquePlaceCount: 1,
      cityVisitCount: 2,
      placeVisitCount: 1,
      topCompanions: [],
    },
    events: { occurrenceCount: 9, items: [] },
    goals: {
      goalCount: 1,
      completedCount: 0,
      completionRate: 0,
      exceededCount: 0,
      overallProgress: 0.5,
    },
  };
}

describe("I-05 年度域纯函数", () => {
  it("目标色调与图标按类型固定，不随数值变化", () => {
    expect(goalTone("quantity")).toBe("orange");
    expect(goalTone("time")).toBe("mint");
    expect(goalTone("milestone")).toBe("blue");
    expect(goalTone("habit")).toBe("lemon");
    expect(goalTypeIcons.habit).toBe("🔄");
    expect(sourceLabels.hybrid).toBe("自动 + 手动");
  });

  it("百分比封顶 100，数值文案按类型分叉", () => {
    const item = progress();
    expect(goalPercent(item)).toBe(77);
    expect(goalPercent(progress({ ratio: 1.4 }))).toBe(100);
    expect(goalValueText(item)).toBe("23 / 30");
    expect(goalValueText(progress({
      goal: { ...item.goal, goalType: "time" },
      currentValue: 76.4,
    }))).toBe("76.4 / 30h");
    expect(goalMetaText(item)).toBe("🔢 数量型 · 自动");
    expect(goalHint(item)).toBe("还差 7 部 💪");
    expect(goalHint(progress({ ratio: 1 }))).toBe("目标达成 🎉");
  });

  it("年度统计卡只取完成影音与旅行次数，报告卡取四项", () => {
    expect(buildAnnualStatCards(stats(2026))).toEqual([
      { emoji: "🎬", num: 2, label: "完成影音" },
      { emoji: "✈️", num: 3, label: "旅行次数" },
    ]);
    expect(buildReportStatCards(stats(2026)).map((card) => card.num)).toEqual([
      2, "12.5h", 2, 9,
    ]);
  });

  it("年份概览排除所选年份，缺失统计给 0 不混入跨年数据", () => {
    const map = new Map([
      [2025, stats(2025)],
      [2024, stats(2024)],
    ]);
    const overviews = buildYearOverviews(2026, map);
    expect(overviews.map((item) => item.year)).toEqual([2025, 2024, 2023]);
    expect(overviews[0].summary).toBe("2 部影音 · 2 座城市 · 1 个目标");
    expect(overviews[2].summary).toBe("0 部影音 · 0 座城市 · 0 个目标");
  });

  it("表单到领域输入：里程碑强制 manual，自动目标不存进度值", () => {
    const automatic = new FormData();
    automatic.set("name", "看 30 部电影");
    automatic.set("goalType", "quantity");
    automatic.set("dataSource", "automatic");
    automatic.set("targetValue", "30");
    automatic.append("dataTypes", "mediaActivities");
    automatic.set("mediaStatusFilter", "completed");
    const input = buildGoalInput(automatic, 2026);
    expect(input).toMatchObject({
      name: "看 30 部电影",
      goalType: "quantity",
      dataSource: "automatic",
      weight: 1,
      dataFilter: {
        dataTypes: ["mediaActivities"],
        filters: { mediaStatus: "completed", dateField: "completionDate" },
      },
    });
    expect("currentValue" in input).toBe(false);

    const milestone = new FormData();
    milestone.set("name", "完成机器人课程");
    milestone.set("goalType", "milestone");
    milestone.set("milestones", "完成课程\n完成练习");
    const manual = buildGoalInput(milestone, 2026);
    expect(manual.dataSource).toBe("manual");
    expect(manual.milestones?.map((item) => item.title)).toEqual([
      "完成课程",
      "完成练习",
    ]);
  });
});
