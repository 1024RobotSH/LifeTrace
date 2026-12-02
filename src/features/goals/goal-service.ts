import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  AnnualGoal,
  EntityBase,
  EventOccurrence,
  GoalStatisticPeriod,
  GoalType,
  KnowledgeRecord,
  MediaActivity,
  TravelRecord,
} from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import {
  requireNonEmptyString,
  validateLocalDate,
} from "../../utils/validation";

type WithoutEntityBase<Goal> = Goal extends EntityBase
  ? Omit<Goal, keyof EntityBase>
  : never;

type OptionalGoalWeight<Goal> = Goal extends AnnualGoal
  ? Omit<WithoutEntityBase<Goal>, "weight"> & { weight?: number }
  : never;

export type GoalCreateInput = OptionalGoalWeight<AnnualGoal>;

export type GoalProgress = {
  goal: AnnualGoal;
  automaticValue: number;
  manualValue: number;
  currentValue: number;
  ratio: number;
  completed: boolean;
  exceeded: boolean;
  completedPeriods?: number;
  totalPeriods?: number;
};

export type AnnualGoalSummary = {
  year: number;
  goals: GoalProgress[];
  goalCount: number;
  completedCount: number;
  exceededCount: number;
  overallProgress: number | null;
};

type GoalSource =
  "mediaActivities" | "knowledgeRecords" | "travelRecords" | "eventOccurrences";
type NormalizedRecord = {
  source: GoalSource;
  date: string;
  minutes: number;
  status?: string;
  mediaType?: string;
  domain?: string;
  scope?: string;
  eventDefinitionId?: string;
};

const goalSources: GoalSource[] = [
  "mediaActivities",
  "knowledgeRecords",
  "travelRecords",
  "eventOccurrences",
];

function isValidGoalType(value: string): value is GoalType {
  return ["quantity", "time", "milestone", "habit"].includes(value);
}

function getYearBounds(goal: AnnualGoal): { start: string; end: string } {
  const yearStart = `${goal.year}-01-01`;
  const yearEnd = `${goal.year}-12-31`;
  return {
    start:
      goal.startDate && goal.startDate > yearStart ? goal.startDate : yearStart,
    end: goal.endDate && goal.endDate < yearEnd ? goal.endDate : yearEnd,
  };
}

function periodKey(date: string, period: GoalStatisticPeriod): string {
  const parsed = new Date(`${date}T00:00:00`);
  const year = parsed.getFullYear();
  if (period === "month") {
    return `${year}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
  }
  if (period === "quarter") {
    return `${year}-Q${Math.floor(parsed.getMonth() / 3) + 1}`;
  }
  const monday = new Date(parsed);
  monday.setDate(parsed.getDate() - ((parsed.getDay() + 6) % 7));
  return formatLocalDate(monday);
}

function getPeriodCount(
  start: string,
  end: string,
  period: GoalStatisticPeriod,
): number {
  if (end < start) return 0;
  const periods = new Set<string>();
  const cursor = new Date(`${start}T00:00:00`);
  const finalDate = new Date(`${end}T00:00:00`);
  while (cursor <= finalDate) {
    periods.add(periodKey(formatLocalDate(cursor), period));
    cursor.setDate(cursor.getDate() + 1);
  }
  return periods.size;
}

function getRecordDate(
  source: GoalSource,
  row: MediaActivity | KnowledgeRecord | TravelRecord | EventOccurrence,
  dateField: unknown,
): string | undefined {
  if (source === "mediaActivities") {
    const activity = row as MediaActivity;
    if (dateField === "startDate") return activity.startDate;
    if (dateField === "completionDate") return activity.completionDate;
    return activity.status === "completed"
      ? (activity.completionDate ?? activity.startDate)
      : (activity.startDate ?? activity.completionDate);
  }
  if (source === "knowledgeRecords") {
    const record = row as KnowledgeRecord;
    return dateField === "reviewDate" ? record.reviewDate : record.studyDate;
  }
  if (source === "travelRecords") {
    const travel = row as TravelRecord;
    if (dateField === "endDate") return travel.endDate;
    return travel.startDate;
  }
  return (row as EventOccurrence).occurrenceDate;
}

export function createGoalService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const {
    annualGoals,
    eventDefinitions,
    eventOccurrences,
    knowledgeRecords,
    mediaActivities,
    mediaWorks,
    travelRecords,
  } = repositories;

  async function getNormalizedRecords(
    goal: AnnualGoal,
  ): Promise<NormalizedRecord[]> {
    const sources = goal.dataFilter.dataTypes.filter(
      (value): value is GoalSource => goalSources.includes(value as GoalSource),
    );
    if (sources.length !== goal.dataFilter.dataTypes.length) {
      throw new Error("目标包含暂不支持的数据来源，无法计算进度。");
    }

    const [activities, works, knowledge, trips, occurrences, definitions] =
      await Promise.all([
        mediaActivities.getAll(),
        mediaWorks.getAll(),
        knowledgeRecords.getAll(),
        travelRecords.getAll(),
        eventOccurrences.getAll(),
        eventDefinitions.getAll(),
      ]);
    const workById = new Map(works.map((work) => [work.id, work]));
    const definitionById = new Map(
      definitions.map((definition) => [definition.id, definition]),
    );
    const rows: NormalizedRecord[] = [];

    for (const source of sources) {
      if (source === "mediaActivities") {
        for (const activity of activities) {
          const date = getRecordDate(
            source,
            activity,
            goal.dataFilter.filters.mediaDateField ??
              goal.dataFilter.filters.dateField,
          );
          if (!date) continue;
          rows.push({
            source,
            date,
            minutes: activity.timeSpentMinutes ?? 0,
            status: activity.status,
            mediaType: workById.get(activity.workId)?.type,
          });
        }
      } else if (source === "knowledgeRecords") {
        for (const record of knowledge) {
          const date = getRecordDate(
            source,
            record,
            goal.dataFilter.filters.knowledgeDateField,
          );
          if (!date) continue;
          rows.push({
            source,
            date,
            minutes: record.durationMinutes ?? 0,
            status: record.status,
            domain: record.domain,
          });
        }
      } else if (source === "travelRecords") {
        for (const trip of trips) {
          const date = getRecordDate(
            source,
            trip,
            goal.dataFilter.filters.travelDateField,
          );
          if (!date) continue;
          rows.push({ source, date, minutes: 0, scope: trip.scope });
        }
      } else {
        for (const occurrence of occurrences) {
          const date = getRecordDate(
            source,
            occurrence,
            goal.dataFilter.filters.dateField,
          );
          if (!date) continue;
          const definition = definitionById.get(occurrence.eventDefinitionId);
          rows.push({
            source,
            date,
            minutes: 0,
            eventDefinitionId: occurrence.eventDefinitionId,
            status: definition?.category,
          });
        }
      }
    }

    const { start, end } = getYearBounds(goal);
    return rows.filter((row) => {
      if (row.date < start || row.date > end) return false;
      const filters = goal.dataFilter.filters;
      if (
        row.source === "mediaActivities" &&
        (filters.mediaStatus ?? filters.status) &&
        row.status !== (filters.mediaStatus ?? filters.status)
      )
        return false;
      if (
        row.source === "knowledgeRecords" &&
        filters.knowledgeStatus &&
        row.status !== filters.knowledgeStatus
      )
        return false;
      if (
        row.source === "mediaActivities" &&
        filters.mediaType &&
        row.mediaType !== filters.mediaType
      )
        return false;
      if (
        row.source === "knowledgeRecords" &&
        filters.domain &&
        row.domain !== filters.domain
      )
        return false;
      if (
        row.source === "travelRecords" &&
        filters.scope &&
        row.scope !== filters.scope
      )
        return false;
      if (
        row.source === "eventOccurrences" &&
        filters.eventDefinitionId &&
        row.eventDefinitionId !== filters.eventDefinitionId
      )
        return false;
      return true;
    });
  }

  async function calculateGoal(goal: AnnualGoal): Promise<GoalProgress> {
    const records =
      goal.dataSource === "manual" || goal.goalType === "milestone"
        ? []
        : await getNormalizedRecords(goal);
    const manualValue =
      goal.dataSource === "manual"
        ? goal.currentValue
        : goal.dataSource === "hybrid"
          ? goal.manualIncrement
          : 0;
    let automaticValue = 0;
    let totalPeriods: number | undefined;
    let completedPeriods: number | undefined;

    if (goal.goalType === "milestone") {
      const completed = (goal.milestones ?? []).filter(
        (item) => item.completed,
      ).length;
      const total = goal.milestones?.length ?? 0;
      const currentValue = total ? completed : manualValue;
      const ratio = total ? completed / total : currentValue > 0 ? 1 : 0;
      return {
        goal,
        automaticValue: 0,
        manualValue: currentValue,
        currentValue,
        ratio: Math.min(ratio, 1),
        completed: total > 0 ? completed === total : currentValue > 0,
        exceeded: false,
      };
    }

    if (goal.goalType === "habit") {
      const { start, end } = getYearBounds(goal);
      totalPeriods = getPeriodCount(start, end, goal.statisticPeriod ?? "week");
      const targetPerPeriod = goal.targetValue ?? 1;
      const periodCounts = new Map<string, number>();
      for (const record of records) {
        const key = periodKey(record.date, goal.statisticPeriod ?? "week");
        periodCounts.set(key, (periodCounts.get(key) ?? 0) + 1);
      }
      completedPeriods = [...periodCounts.values()].filter(
        (count) => count >= targetPerPeriod,
      ).length;
      automaticValue = completedPeriods;
      const currentValue = automaticValue + manualValue;
      const ratio = totalPeriods ? currentValue / totalPeriods : 0;
      return {
        goal,
        automaticValue,
        manualValue,
        currentValue,
        ratio: Math.min(ratio, 1),
        completed: ratio >= 1,
        exceeded: ratio > 1,
        completedPeriods: currentValue,
        totalPeriods,
      };
    }

    if (goal.goalType === "time") {
      automaticValue =
        records.reduce((sum, record) => sum + record.minutes, 0) / 60;
    } else {
      automaticValue = records.length;
    }
    const currentValue = automaticValue + manualValue;
    const targetValue = goal.targetValue ?? 0;
    const rawRatio = targetValue > 0 ? currentValue / targetValue : 0;
    return {
      goal,
      automaticValue,
      manualValue,
      currentValue,
      ratio: Math.min(rawRatio, 1),
      completed: rawRatio >= 1,
      exceeded: rawRatio > 1,
    };
  }

  function validateGoal(input: GoalCreateInput): void {
    requireNonEmptyString(input.name, "name");
    if (!Number.isInteger(input.year) || input.year < 1 || input.year > 9999) {
      throw new RangeError("目标年份无效。");
    }
    if (!isValidGoalType(input.goalType)) throw new Error("目标类型无效。");
    if (
      input.weight !== undefined &&
      (!Number.isFinite(input.weight) || input.weight <= 0)
    ) {
      throw new RangeError("目标权重必须大于 0。");
    }
    if (input.startDate) validateLocalDate(input.startDate, "startDate");
    if (input.endDate) validateLocalDate(input.endDate, "endDate");
    if (input.startDate && input.endDate && input.endDate < input.startDate) {
      throw new RangeError("目标结束日期不能早于开始日期。");
    }
    if (
      input.goalType !== "milestone" &&
      (input.targetValue === undefined ||
        !Number.isFinite(input.targetValue) ||
        input.targetValue <= 0)
    ) {
      throw new RangeError("该目标类型必须设置大于 0 的目标值。");
    }
    if (input.goalType === "time" && input.unit !== "小时") {
      throw new Error("时间型目标统一使用小时作为单位。");
    }
    if (input.goalType === "habit" && !input.statisticPeriod) {
      throw new Error("习惯型目标必须设置统计周期。");
    }
    if (input.goalType === "milestone" && !input.milestones?.length) {
      throw new Error("里程碑目标至少需要添加一个阶段。");
    }
    if (input.goalType === "milestone" && input.dataSource !== "manual") {
      throw new Error("里程碑目标使用手动阶段状态。");
    }
    if (input.dataSource === "automatic" && "currentValue" in input) {
      throw new Error("自动目标不保存手动进度。");
    }
    if (input.dataSource === "manual" && "manualIncrement" in input) {
      throw new Error("手动目标不能保存混合增量。");
    }
    if (input.dataSource === "hybrid" && "currentValue" in input) {
      throw new Error("混合目标只保存手动增量。");
    }
    if (
      input.dataSource !== "manual" &&
      (!input.dataFilter.dataTypes.length ||
        new Set(input.dataFilter.dataTypes).size !== input.dataFilter.dataTypes.length ||
        !input.dataFilter.dataTypes.every((source) =>
          goalSources.includes(source as GoalSource),
        ))
    ) {
      throw new Error("请选择有效的数据来源。");
    }
    if (input.dataSource === "manual" && input.dataFilter.dataTypes.length) {
      throw new Error("手动目标不配置自动数据来源。");
    }
    if (
      input.dataSource === "manual" &&
      "currentValue" in input &&
      (!Number.isFinite(input.currentValue) || input.currentValue < 0)
    ) {
      throw new RangeError("当前进度必须为非负数。");
    }
    if (
      input.dataSource === "hybrid" &&
      "manualIncrement" in input &&
      (!Number.isFinite(input.manualIncrement) || input.manualIncrement < 0)
    ) {
      throw new RangeError("手动补充值必须为非负数。");
    }
  }

  return {
    async list(year: number): Promise<AnnualGoal[]> {
      return (await annualGoals.getAll())
        .filter((goal) => goal.year === year)
        .sort(
          (a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name),
        );
    },

    async create(input: GoalCreateInput): Promise<AnnualGoal> {
      validateGoal(input);
      const weight = input.weight ?? 1;
      const name = input.name.trim();
      const description = input.description?.trim() || undefined;
      if (input.dataSource === "automatic") {
        return annualGoals.create({ ...input, weight, name, description });
      }
      if (input.dataSource === "manual") {
        return annualGoals.create({ ...input, weight, name, description });
      }
      return annualGoals.create({ ...input, weight, name, description });
    },

    async update(id: string, changes: Partial<AnnualGoal>): Promise<boolean> {
      const current = await annualGoals.getById(id);
      if (!current) return false;
      const merged = { ...current, ...changes } as GoalCreateInput;
      validateGoal(merged);
      if (changes.name !== undefined)
        changes.name = requireNonEmptyString(changes.name, "name");
      return annualGoals.update(id, changes);
    },

    async updateMilestone(
      goalId: string,
      milestoneId: string,
      completed: boolean,
    ): Promise<boolean> {
      const goal = await annualGoals.getById(goalId);
      if (!goal || goal.goalType !== "milestone" || !goal.milestones)
        return false;
      const milestones = goal.milestones.map((milestone) =>
        milestone.id === milestoneId ? { ...milestone, completed } : milestone,
      );
      if (!milestones.some((milestone) => milestone.id === milestoneId))
        return false;
      return annualGoals.update(goalId, { milestones });
    },

    async delete(id: string): Promise<boolean> {
      return annualGoals.softDelete(id);
    },

    async getProgress(goalId: string): Promise<GoalProgress | undefined> {
      const goal = await annualGoals.getById(goalId);
      return goal ? calculateGoal(goal) : undefined;
    },

    async getSummary(year: number): Promise<AnnualGoalSummary> {
      const goals = await this.list(year);
      const progress = await Promise.all(goals.map(calculateGoal));
      const weightTotal = progress.reduce(
        (sum, item) => sum + item.goal.weight,
        0,
      );
      const weightedProgress = progress.reduce(
        (sum, item) => sum + item.ratio * item.goal.weight,
        0,
      );
      return {
        year,
        goals: progress,
        goalCount: progress.length,
        completedCount: progress.filter((item) => item.completed).length,
        exceededCount: progress.filter((item) => item.exceeded).length,
        overallProgress: weightTotal ? weightedProgress / weightTotal : null,
      };
    },
  };
}
