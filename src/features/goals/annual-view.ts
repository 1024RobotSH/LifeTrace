import type {
  AnnualGoal,
  GoalDataSource,
  GoalStatus,
  GoalType,
} from "../../db/models";
import type { AnnualStatistics } from "../report/statistics-service";
import type { GoalCreateInput, GoalProgress } from "./goal-service";

/** 年度域纯函数：版式取值与文案口径唯一来源（I-05 D6 不改业务规则） */

export const goalTypeLabels: Record<GoalType, string> = {
  quantity: "数量型",
  time: "时间型",
  milestone: "里程碑型",
  habit: "习惯型",
};

export const goalTypeIcons: Record<GoalType, string> = {
  quantity: "🔢",
  time: "⏱️",
  milestone: "🏁",
  habit: "🔄",
};

export const sourceLabels: Record<GoalDataSource, string> = {
  automatic: "自动",
  manual: "手动",
  hybrid: "自动 + 手动",
};

/** 自动统计数据源的中文标签，只用于屏 24 明细展示 */
export const goalSourceTypeLabels: Record<string, string> = {
  mediaActivities: "娱乐行为",
  knowledgeRecords: "知识学习",
  travelRecords: "旅行记录",
  eventOccurrences: "独立事件",
};

export const statusLabels: Record<GoalStatus, string> = {
  "not-started": "未开始",
  "in-progress": "进行中",
  completed: "已完成",
  paused: "已暂停",
};

export type GoalTone = "orange" | "mint" | "blue" | "lemon" | "coral";

/** 目标卡图标底色按类型固定，与 §2.2 浅底深字配对 */
export function goalTone(type: GoalType): GoalTone {
  if (type === "time") return "mint";
  if (type === "milestone") return "blue";
  if (type === "habit") return "lemon";
  return "orange";
}

export function goalPercent(item: GoalProgress): number {
  return Math.min(100, Math.max(0, Math.round(item.ratio * 100)));
}

export function goalValueText(item: GoalProgress): string {
  const goal = item.goal;
  if (goal.goalType === "milestone") {
    return `${item.currentValue} / ${goal.milestones?.length ?? 0}`;
  }
  if (goal.goalType === "habit") {
    return `${item.completedPeriods ?? 0} / ${item.totalPeriods ?? 0}`;
  }
  if (goal.goalType === "time") {
    return `${item.currentValue.toFixed(1)} / ${goal.targetValue}h`;
  }
  return `${item.currentValue.toFixed(0)} / ${goal.targetValue}`;
}

export function goalMetaText(item: GoalProgress): string {
  const goal = item.goal;
  if (goal.goalType === "habit" && goal.statisticPeriod) {
    const period = { week: "本周", month: "本月", quarter: "本季度" }[
      goal.statisticPeriod
    ];
    return `${goalTypeIcons[goal.goalType]} ${goalTypeLabels[goal.goalType]} · ${period}`;
  }
  return `${goalTypeIcons[goal.goalType]} ${goalTypeLabels[goal.goalType]} · ${sourceLabels[goal.dataSource]}`;
}

/** 屏 24 Hero 脚注：达标给庆祝文案，未达标给剩余量 */
export function goalHint(item: GoalProgress): string {
  if (item.ratio >= 1) return "目标达成 🎉";
  const goal = item.goal;
  if (goal.goalType === "milestone") {
    return `还差 ${Math.max(0, (goal.milestones?.length ?? 0) - item.currentValue)} 个阶段 💪`;
  }
  if (goal.goalType === "habit") {
    return `还差 ${Math.max(0, (item.totalPeriods ?? 0) - (item.completedPeriods ?? 0))} 个周期 💪`;
  }
  const remaining = Math.max(0, goal.targetValue - item.currentValue);
  const value =
    goal.goalType === "time" ? remaining.toFixed(1) : remaining.toFixed(0);
  return `还差 ${value} ${goal.unit ?? "次"} 💪`;
}

export type StatCard = { emoji: string; num: string | number; label: string };

/** 屏 4 年度统计：只取「完成影音 / 旅行次数」两张，与 UI 稿一致 */
export function buildAnnualStatCards(stats: AnnualStatistics): StatCard[] {
  return [
    { emoji: "🎬", num: stats.media.completedCount, label: "完成影音" },
    { emoji: "✈️", num: stats.travel.tripCount, label: "旅行次数" },
  ];
}

/** 屏 5 报告统计：四项口径直接取 service，不在此重算 */
export function buildReportStatCards(stats: AnnualStatistics): StatCard[] {
  return [
    { emoji: "🎬", num: stats.media.completedCount, label: "部影音作品" },
    { emoji: "🧠", num: `${stats.knowledge.durationHours}h`, label: "累计学习时长" },
    { emoji: "✈️", num: stats.travel.uniqueCityCount, label: "座城市足迹" },
    { emoji: "⏰", num: stats.events.occurrenceCount, label: "关键事件次数" },
  ];
}

export type YearOverview = { year: number; label: string; summary: string };

/** 屏 22 年份概览：所选年份不重复列出，缺失统计给 0，不混入跨年数据 */
export function buildYearOverviews(
  selectedYear: number,
  statsByYear: Map<number, AnnualStatistics>,
): YearOverview[] {
  return [0, 1, 2, 3]
    .map((offset) => selectedYear - offset)
    .filter((year) => year !== selectedYear)
    .map((year) => {
      const stats = statsByYear.get(year);
      return {
        year,
        label: `${year} 年`,
        summary: `${stats?.media.completedCount ?? 0} 部影音 · ${stats?.travel.uniqueCityCount ?? 0} 座城市 · ${stats?.goals.goalCount ?? 0} 个目标`,
      };
    });
}

/** 屏 23 表单到领域输入的唯一转换处，业务字段与既有 goalService 一致 */
export function buildGoalInput(
  data: FormData,
  year: number,
  editing?: AnnualGoal,
): GoalCreateInput {
  const selectedType = (String(data.get("goalType") ?? "quantity") ||
    "quantity") as GoalType;
  const selectedDataSource =
    selectedType === "milestone"
      ? "manual"
      : (String(data.get("dataSource") ?? "automatic") as GoalDataSource);
  const milestoneLines = String(data.get("milestones") ?? "")
    .split(/\r?\n/)
    .map((value) => value.trim())
    .filter(Boolean);
  const milestones =
    selectedType === "milestone"
      ? milestoneLines.map((title) => {
          const existing = editing?.milestones?.find(
            (item) => item.title === title,
          );
          return (
            existing ?? { id: crypto.randomUUID(), title, completed: false }
          );
        })
      : undefined;
  const dataTypes =
    selectedDataSource === "manual" ? [] : data.getAll("dataTypes").map(String);
  const mediaType = String(data.get("mediaType") ?? "");
  const mediaStatus = String(data.get("mediaStatusFilter") ?? "");
  const domain = String(data.get("domainFilter") ?? "");
  const knowledgeStatus = String(data.get("knowledgeStatusFilter") ?? "");
  const scope = String(data.get("scopeFilter") ?? "");
  const filters: Record<string, string | number | boolean | string[]> = {};
  if (mediaType) filters.mediaType = mediaType;
  if (mediaStatus) filters.mediaStatus = mediaStatus;
  if (domain) filters.domain = domain;
  if (knowledgeStatus) filters.knowledgeStatus = knowledgeStatus;
  if (scope) filters.scope = scope;
  if (mediaStatus === "completed") filters.dateField = "completionDate";
  const shared = {
    name: String(data.get("name") ?? ""),
    year: Number(data.get("year") ?? year),
    goalType: selectedType,
    targetValue:
      selectedType === "milestone"
        ? undefined
        : Number(data.get("targetValue")),
    unit: selectedType === "time" ? "小时" : String(data.get("unit") ?? "次"),
    startDate: String(data.get("startDate") ?? "") || undefined,
    endDate: String(data.get("endDate") ?? "") || undefined,
    description: String(data.get("description") ?? "") || undefined,
    weight: data.get("weight") ? Number(data.get("weight")) : 1,
    dataFilter: { dataTypes, filters },
    statisticPeriod:
      selectedType === "habit"
        ? (String(data.get("statisticPeriod") ?? "week") as
            | "week"
            | "month"
            | "quarter")
        : undefined,
    milestones,
    status: String(data.get("goalStatus") ?? "in-progress") as GoalStatus,
  };
  if (selectedType === "milestone") {
    return {
      ...shared,
      goalType: "milestone",
      dataSource: "manual",
      dataFilter: { dataTypes: [], filters: {} },
      currentValue: Number(data.get("currentValue") ?? 0),
    };
  }
  if (selectedDataSource === "manual") {
    return {
      ...shared,
      goalType: selectedType,
      dataSource: "manual",
      dataFilter: { dataTypes: [], filters: {} },
      currentValue: Number(data.get("currentValue") ?? 0),
    };
  }
  if (selectedDataSource === "hybrid") {
    return {
      ...shared,
      goalType: selectedType,
      dataSource: "hybrid",
      manualIncrement: Number(data.get("manualIncrement") ?? 0),
    };
  }
  return { ...shared, goalType: selectedType, dataSource: "automatic" };
}
