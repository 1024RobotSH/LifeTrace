import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  AutomaticEventSource,
  Companion,
  EntityCreate,
  EventDefinition,
  EventOccurrence,
  EventPeriodUnit,
} from "../../db/models";
import { emojiMap, type EmojiKey } from "../../emotion";
import { differenceInLocalDays, formatLocalDate } from "../../utils/date";
import {
  requireNonEmptyString,
  validateLocalDate,
} from "../../utils/validation";

export type EventDefinitionDraft = Pick<EventDefinition, "name" | "iconKey"> &
  Partial<
    Pick<
      EventDefinition,
      | "category"
      | "showOnHome"
      | "enabled"
      | "firstOccurredDate"
      | "companionId"
      | "period"
      | "reminderThresholdDays"
    >
  >;

type EventOccurrenceDraft = Pick<EventOccurrence, "eventDefinitionId"> &
  Partial<
    Pick<
      EventOccurrence,
      "occurrenceDate" | "notes" | "attachmentIds" | "companionIds"
    >
  >;

export type CadenceReminder =
  | { kind: "none" }
  | { kind: "due-soon"; daysUntilDue: number }
  | { kind: "overdue"; overdueDays: number };

export type CadenceEvent = {
  definition: EventDefinition;
  lastOccurredDate?: string;
  occurrenceCount: number;
  daysSince?: number;
  dueDate?: string;
  reminder: CadenceReminder;
  isAutomatic: boolean;
};

const automaticEventDefaults: Array<{
  source: AutomaticEventSource;
  name: string;
  iconKey: EmojiKey;
}> = [
  // 内部 source 键保留以兼容旧数据，对外口径已扩展为全部娱乐类型。
  { source: "last-movie", name: "上次娱乐", iconKey: "movie" },
  { source: "last-book-completion", name: "上次读完书", iconKey: "book" },
  {
    source: "last-knowledge-study",
    name: "上次专业学习",
    iconKey: "knowledge",
  },
  // 内部 source 键保留以兼容旧数据，对外规则已改为任意旅行。
  { source: "last-family-trip", name: "上次旅行", iconKey: "travel" },
];

function isAutomatic(
  definition: EventDefinition,
): definition is EventDefinition & {
  kind: "automatic";
  automaticSource: AutomaticEventSource;
} {
  return definition.kind === "automatic";
}

function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00`);
  parsed.setDate(parsed.getDate() + days);
  return formatLocalDate(parsed);
}

export function calculateEventDueDate(
  lastOccurredDate: string,
  period: { unit: EventPeriodUnit; value: number },
): string {
  validateLocalDate(lastOccurredDate, "lastOccurredDate");
  if (!Number.isInteger(period.value) || period.value < 1) {
    throw new RangeError("事件周期必须是大于 0 的整数。");
  }
  if (period.unit === "days") return addDays(lastOccurredDate, period.value);

  const [year, month, day] = lastOccurredDate.split("-").map(Number);
  const targetMonthIndex =
    year * 12 +
    month -
    1 +
    (period.unit === "year" ? 12 * period.value : period.value);
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = (targetMonthIndex % 12) + 1;
  const monthEnd = new Date(0);
  monthEnd.setHours(0, 0, 0, 0);
  monthEnd.setFullYear(targetYear, targetMonth, 0);
  const targetDay = Math.min(day, monthEnd.getDate());
  return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}

function getReminder(
  today: string,
  lastOccurredDate: string | undefined,
  period: EventDefinition["period"],
  threshold: number | undefined,
): Pick<CadenceEvent, "daysSince" | "dueDate" | "reminder"> {
  if (!lastOccurredDate || !period) return { reminder: { kind: "none" } };
  const daysSince = differenceInLocalDays(lastOccurredDate, today);
  const dueDate = calculateEventDueDate(lastOccurredDate, period);
  const daysPastDue = differenceInLocalDays(dueDate, today);
  if (daysPastDue > 0) {
    return {
      daysSince,
      dueDate,
      reminder: { kind: "overdue", overdueDays: daysPastDue },
    };
  }
  const daysUntilDue = Math.max(0, -daysPastDue);
  if (threshold !== undefined && daysUntilDue <= threshold) {
    return {
      daysSince,
      dueDate,
      reminder: { kind: "due-soon", daysUntilDue },
    };
  }
  return { daysSince, dueDate, reminder: { kind: "none" } };
}

function chooseLatest(dates: string[]): string | undefined {
  return dates.filter(Boolean).sort((a, b) => b.localeCompare(a))[0];
}

export function createCadenceService(
  database: LifeTraceDatabase,
  options: { today?: () => string } = {},
) {
  const repositories = createRepositories(database);
  const {
    companions,
    eventDefinitions,
    eventOccurrences,
    knowledgeRecords,
    mediaActivities,
    mediaWorks,
    travelRecords,
  } = repositories;
  const today = options.today ?? (() => formatLocalDate());

  async function ensureAutomaticDefinitions(): Promise<void> {
    await database.transaction("rw", database.eventDefinitions, async () => {
      const definitions = await eventDefinitions.getAll();
      const bySource = new Map(
        definitions.flatMap((definition) =>
          isAutomatic(definition)
            ? [[definition.automaticSource, definition] as const]
            : [],
        ),
      );
      for (const preset of automaticEventDefaults) {
        const existing = bySource.get(preset.source);
        if (!existing) {
          const input: EntityCreate<EventDefinition> = {
            kind: "automatic",
            automaticSource: preset.source,
            name: preset.name,
            iconKey: preset.iconKey,
            showOnHome: true,
            enabled: true,
          };
          await eventDefinitions.create(input);
          continue;
        }

        const isTrip = preset.source === "last-family-trip";
        const shouldRename =
          (preset.source === "last-movie" && existing.name === "上次看电影") ||
          (isTrip && ["上次全家旅游", "上次全家旅行"].includes(existing.name));
        if (shouldRename || (isTrip && existing.companionId)) {
          // 原地升级旧事件，保留 id、周期、提醒和首页设置，避免生成重复项。
          await eventDefinitions.update(existing.id, {
            name: shouldRename ? preset.name : existing.name,
            companionId: isTrip ? undefined : existing.companionId,
          });
        }
      }
    });
  }

  async function getAutomaticDate(
    definition: EventDefinition & {
      kind: "automatic";
      automaticSource: AutomaticEventSource;
    },
  ): Promise<{ latest?: string; count: number }> {
    switch (definition.automaticSource) {
      case "last-movie": {
        const [works, activities] = await Promise.all([
          mediaWorks.getAll(),
          mediaActivities.getAll(),
        ]);
        const entertainmentIds = new Set(
          works.filter((work) => work.type !== "book").map((work) => work.id),
        );
        const rows = activities.filter(
          (activity) =>
            entertainmentIds.has(activity.workId) &&
            activity.status === "completed",
        );
        return {
          latest: chooseLatest(rows.flatMap((row) => {
            const date = row.completionDate ?? row.startDate;
            return date ? [date] : [];
          })),
          count: rows.length,
        };
      }
      case "last-book-completion": {
        const [works, activities] = await Promise.all([
          mediaWorks.getAll(),
          mediaActivities.getAll(),
        ]);
        const bookIds = new Set(
          works.filter((work) => work.type === "book").map((work) => work.id),
        );
        const rows = activities.filter(
          (activity) =>
            bookIds.has(activity.workId) &&
            activity.status === "completed" &&
            activity.completionDate,
        );
        return {
          latest: chooseLatest(rows.map((row) => row.completionDate!)),
          count: rows.length,
        };
      }
      case "last-knowledge-study": {
        const records = await knowledgeRecords.getAll();
        return {
          latest: chooseLatest(records.map((record) => record.studyDate)),
          count: records.length,
        };
      }
      case "last-family-trip": {
        const trips = await travelRecords.getAll();
        return {
          latest: chooseLatest(trips.map((trip) => trip.endDate)),
          count: trips.length,
        };
      }
    }
  }

  async function toCadenceEvent(
    definition: EventDefinition,
    date = today(),
  ): Promise<CadenceEvent> {
    if (isAutomatic(definition)) {
      const automatic = await getAutomaticDate(definition);
      return {
        definition,
        lastOccurredDate: automatic.latest,
        occurrenceCount: automatic.count,
        ...getReminder(
          date,
          automatic.latest,
          definition.period,
          definition.reminderThresholdDays,
        ),
        isAutomatic: true,
      };
    }
    const occurrences = await eventOccurrences.findBy(
      "eventDefinitionId",
      definition.id,
    );
    const latest = chooseLatest([
      definition.firstOccurredDate ?? "",
      ...occurrences.map((occurrence) => occurrence.occurrenceDate),
    ]);
    return {
      definition,
      lastOccurredDate: latest,
      occurrenceCount: occurrences.length,
      ...getReminder(
        date,
        latest,
        definition.period,
        definition.reminderThresholdDays,
      ),
      isAutomatic: false,
    };
  }

  return {
    async listDefinitions(options: { includeDisabled?: boolean } = {}) {
      await ensureAutomaticDefinitions();
      const definitions = await eventDefinitions.getAll();
      return definitions
        .filter((definition) => options.includeDisabled || definition.enabled)
        .sort(
          (a, b) =>
            Number(isAutomatic(a)) - Number(isAutomatic(b)) ||
            a.name.localeCompare(b.name),
        );
    },

    async createDefinition(
      draft: EventDefinitionDraft,
    ): Promise<EventDefinition> {
      const name = requireNonEmptyString(draft.name, "name");
      if (!(draft.iconKey in emojiMap))
        throw new Error("请选择应用内置的事件图标。");
      validatePeriod(draft.period, draft.reminderThresholdDays);
      if (draft.firstOccurredDate) {
        validateLocalDate(draft.firstOccurredDate, "firstOccurredDate");
      }
      if (draft.companionId && !(await companions.getById(draft.companionId))) {
        throw new Error("关联成员不存在或已删除。");
      }
      return eventDefinitions.create({
        kind: "independent",
        name,
        iconKey: draft.iconKey,
        category: draft.category?.trim() || undefined,
        showOnHome: draft.showOnHome ?? true,
        enabled: draft.enabled ?? true,
        firstOccurredDate: draft.firstOccurredDate,
        companionId: draft.companionId,
        period: draft.period,
        reminderThresholdDays: draft.reminderThresholdDays,
      });
    },

    async updateDefinition(
      id: string,
      changes: Partial<EventDefinitionDraft> & {
        enabled?: boolean;
        showOnHome?: boolean;
      },
    ): Promise<boolean> {
      const current = await eventDefinitions.getById(id);
      if (!current) return false;
      if (changes.name !== undefined)
        changes.name = requireNonEmptyString(changes.name, "name");
      if (changes.iconKey && !(changes.iconKey in emojiMap)) {
        throw new Error("请选择应用内置的事件图标。");
      }
      const period =
        changes.period === undefined ? current.period : changes.period;
      const threshold =
        changes.reminderThresholdDays === undefined
          ? current.reminderThresholdDays
          : changes.reminderThresholdDays;
      validatePeriod(period, threshold);
      if (changes.firstOccurredDate) {
        validateLocalDate(changes.firstOccurredDate, "firstOccurredDate");
      }
      if (
        changes.companionId &&
        !(await companions.getById(changes.companionId))
      ) {
        throw new Error("关联成员不存在或已删除。");
      }
      return eventDefinitions.update(id, changes);
    },

    async deleteDefinition(id: string): Promise<boolean> {
      const current = await eventDefinitions.getById(id);
      if (!current) return false;
      if (isAutomatic(current))
        throw new Error("自动关联事件不能删除，可在设置中停用。");
      return database.transaction(
        "rw",
        database.eventDefinitions,
        database.eventOccurrences,
        async () => {
          const occurrences = await eventOccurrences.findBy(
            "eventDefinitionId",
            id,
          );
          for (const occurrence of occurrences)
            await eventOccurrences.softDelete(occurrence.id);
          return eventDefinitions.softDelete(id);
        },
      );
    },

    async createOccurrence(
      draft: EventOccurrenceDraft,
    ): Promise<EventOccurrence> {
      const definition = await eventDefinitions.getById(
        draft.eventDefinitionId,
      );
      if (!definition || !definition.enabled)
        throw new Error("事件不存在或已停用。");
      if (isAutomatic(definition))
        throw new Error("自动关联事件不需要单独添加发生记录。");
      const occurrenceDate = draft.occurrenceDate ?? today();
      validateLocalDate(occurrenceDate, "occurrenceDate");
      const companionIds = [...new Set(draft.companionIds ?? [])];
      const selectedCompanions = await Promise.all(
        companionIds.map((id) => companions.getById(id)),
      );
      if (selectedCompanions.some((companion) => !companion)) {
        throw new Error("选择的关联成员不存在或已删除。");
      }
      return eventOccurrences.create({
        eventDefinitionId: definition.id,
        occurrenceDate,
        notes: draft.notes?.trim() || undefined,
        attachmentIds: draft.attachmentIds ?? [],
        companionIds,
      });
    },

    async updateOccurrence(
      id: string,
      changes: Partial<Omit<EventOccurrenceDraft, "eventDefinitionId">>,
    ): Promise<boolean> {
      const current = await eventOccurrences.getById(id);
      if (!current) return false;
      if (changes.occurrenceDate)
        validateLocalDate(changes.occurrenceDate, "occurrenceDate");
      if (changes.companionIds) {
        const selected = await Promise.all(
          changes.companionIds.map((item) => companions.getById(item)),
        );
        if (selected.some((companion) => !companion)) {
          throw new Error("选择的关联成员不存在或已删除。");
        }
        changes.companionIds = [...new Set(changes.companionIds)];
      }
      if (changes.notes !== undefined)
        changes.notes = changes.notes.trim() || undefined;
      return eventOccurrences.update(id, changes);
    },

    async deleteOccurrence(id: string): Promise<boolean> {
      return eventOccurrences.softDelete(id);
    },

    async getEvent(
      id: string,
      date?: string,
    ): Promise<CadenceEvent | undefined> {
      const definition = await eventDefinitions.getById(id);
      if (!definition) return undefined;
      return toCadenceEvent(definition, date);
    },

    async listEvents(
      options: {
        homeOnly?: boolean;
        includeDisabled?: boolean;
        date?: string;
      } = {},
    ) {
      await ensureAutomaticDefinitions();
      const definitions = await eventDefinitions.getAll();
      const selected = definitions.filter(
        (definition) =>
          (options.includeDisabled || definition.enabled) &&
          (!options.homeOnly || definition.showOnHome),
      );
      return Promise.all(
        selected.map((definition) => toCadenceEvent(definition, options.date)),
      );
    },

    /** 详情页一次取全：定义 + 发生记录 + 同行人姓名索引（I-04 §4.3） */
    async getEventDetail(id: string): Promise<
      | {
          event: CadenceEvent;
          occurrences: EventOccurrence[];
          companionNames: Record<string, string>;
        }
      | undefined
    > {
      const definition = await eventDefinitions.getById(id);
      if (!definition) return undefined;
      const [event, occurrenceRows, allCompanions] = await Promise.all([
        toCadenceEvent(definition),
        eventOccurrences.findBy("eventDefinitionId", id),
        companions.getAll(),
      ]);
      return {
        event,
        occurrences: occurrenceRows.sort(
          (a, b) =>
            b.occurrenceDate.localeCompare(a.occurrenceDate) ||
            b.updatedAt - a.updatedAt,
        ),
        companionNames: Object.fromEntries(
          allCompanions.map((companion) => [companion.id, companion.name]),
        ),
      };
    },

    async listOccurrences(definitionId: string): Promise<EventOccurrence[]> {
      return (
        await eventOccurrences.findBy("eventDefinitionId", definitionId)
      ).sort(
        (a, b) =>
          b.occurrenceDate.localeCompare(a.occurrenceDate) ||
          b.updatedAt - a.updatedAt,
      );
    },

    async listCompanions(): Promise<Companion[]> {
      return (await companions.getAll()).sort((a, b) =>
        a.name.localeCompare(b.name),
      );
    },
  };
}

function validatePeriod(
  period: EventDefinition["period"],
  threshold: number | undefined,
): void {
  if (period && (!Number.isInteger(period.value) || period.value < 1)) {
    throw new RangeError("事件周期必须是大于 0 的整数。");
  }
  if (
    threshold !== undefined &&
    (!Number.isInteger(threshold) || threshold < 0 || !period)
  ) {
    throw new RangeError("提醒阈值必须是非负整数，且需要先设置目标周期。");
  }
}
