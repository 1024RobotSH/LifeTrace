import type { AnnualStatistics } from "../report/statistics-service";
import { emojiMap } from "../../emotion";
import {
  buildAnnualStatCards,
  buildGoalInput,
  buildReportStatCards,
  buildYearOverviews,
  goalHint,
  goalMetaText,
  goalPercent,
  goalTone,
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
      completedWorkTypeDistribution: {
        book: 2,
        movie: 3,
        variety: 1,
        documentary: 2,
        series: 1,
      },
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
      resourceTypeDistribution: {
        book: 1,
        website: 1,
        video: 1,
        other: 0,
        unclassified: 1,
      },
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
      uniqueHotelCount: 2,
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
    expect(emojiMap.habit.emoji).toBe("🔄");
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
    expect(goalValueText(progress({
      goal: { ...item.goal, targetValue: 50000, unit: "元" },
      currentValue: 8000,
    }))).toBe("8000 / 50000 元");
    expect(goalMetaText(item)).toBe("🔢 数量 / 金额 · 自动");
    expect(goalHint(item)).toBe("还差 7 部 💪");
    expect(goalHint(progress({ ratio: 1 }))).toBe("目标达成 🎉");
  });

  it("年度与报告共用阅读、娱乐、旅行明细卡，不再展示累计时长", () => {
    const annualCards = buildAnnualStatCards(stats(2026));
    expect(annualCards).toEqual([
      {
        emoji: "📖",
        label: "阅读与专业知识",
        lines: [
          "读完书籍 2 本",
          "专业知识 4 项",
          "专业书籍 1 本 · 专业网站 1 项",
          "专业视频 1 项 · 其他 / 未分类 1 项",
        ],
        chart: {
          kind: "segments",
          label: "专业知识来源分布",
          items: [
            { label: "专业书籍", value: 1, tone: "orange" },
            { label: "专业网站", value: 1, tone: "mint" },
            { label: "专业视频", value: 1, tone: "blue" },
            { label: "其他", value: 1, tone: "lemon" },
          ],
        },
      },
      {
        emoji: "🎬",
        label: "娱乐作品",
        lines: [
          "完成作品 7 部",
          "电影 3 部 · 综艺 1 部",
          "纪录片 2 部 · 其他 1 部",
        ],
        chart: {
          kind: "bars",
          label: "娱乐作品类型分布",
          items: [
            { label: "电影", value: 3, tone: "orange" },
            { label: "综艺", value: 1, tone: "mint" },
            { label: "纪录片", value: 2, tone: "blue" },
            { label: "其他", value: 1, tone: "lemon" },
          ],
        },
      },
      {
        emoji: "✈️",
        label: "旅行足迹",
        lines: ["旅行 3 次 · 7 天", "城市 2 座", "景点 1 个 · 酒店 2 家"],
        chart: {
          kind: "bars",
          label: "旅行足迹分布",
          items: [
            { label: "城市", value: 2, tone: "orange" },
            { label: "景点", value: 1, tone: "mint" },
            { label: "酒店", value: 2, tone: "blue" },
          ],
        },
      },
    ]);
    expect(buildReportStatCards(stats(2026))).toEqual([
      ...annualCards,
      { emoji: "⏰", label: "关键事件", lines: ["发生 9 次"] },
    ]);
    expect(JSON.stringify(buildReportStatCards(stats(2026)))).not.toContain("累计学习时长");
  });

  it("年份概览排除所选年份，缺失统计给 0 不混入跨年数据", () => {
    const map = new Map([
      [2025, stats(2025)],
      [2024, stats(2024)],
    ]);
    const overviews = buildYearOverviews(2026, map);
    expect(overviews.map((item) => item.year)).toEqual([2025, 2024, 2023]);
    expect(overviews[0].summary).toBe("2 部娱乐 · 2 座城市 · 1 个目标");
    expect(overviews[2].summary).toBe("0 部娱乐 · 0 座城市 · 0 个目标");
  });

  it("表单到领域输入：里程碑强制 manual，自动目标不存进度值", () => {
    const automatic = new FormData();
    automatic.set("name", "看 30 部电影");
    automatic.set("goalType", "quantity");
    automatic.set("dataSource", "automatic");
    automatic.set("targetValue", "30");
    automatic.append("dataTypes", "mediaActivities");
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
