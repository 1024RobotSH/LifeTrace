import { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import {
  createCadenceService,
  calculateEventDueDate,
} from "../cadence/cadence-service";
import { createGoalService, type GoalCreateInput } from "../goals/goal-service";

const openDatabases: LifeTraceDatabase[] = [];

async function createDatabase(): Promise<LifeTraceDatabase> {
  const database = new LifeTraceDatabase(
    `LifeTrace-Phase3-${crypto.randomUUID()}`,
  );
  await database.open();
  openDatabases.push(database);
  return database;
}

afterEach(async () => {
  await Promise.all(
    openDatabases.splice(0).map(async (database) => {
      database.close();
      await database.delete();
    }),
  );
});

function automaticGoal(
  name: string,
  options: {
    goalType?: "quantity" | "time" | "habit";
    targetValue?: number;
    dataTypes?: string[];
    filters?: Record<string, string | number | boolean | string[]>;
    statisticPeriod?: "week" | "month" | "quarter";
    weight?: number;
  } = {},
): GoalCreateInput {
  const goalType = options.goalType ?? "quantity";
  return {
    name,
    year: 2026,
    goalType,
    targetValue: options.targetValue ?? 10,
    unit: goalType === "time" ? "小时" : "次",
    weight: options.weight ?? 1,
    status: "in-progress",
    dataSource: "automatic",
    dataFilter: {
      dataTypes: options.dataTypes ?? ["mediaActivities"],
      filters: options.filters ?? {},
    },
    statisticPeriod:
      goalType === "habit" ? (options.statisticPeriod ?? "week") : undefined,
  };
}

function manualGoal(
  name: string,
  targetValue: number,
  currentValue: number,
  weight = 1,
): GoalCreateInput {
  return {
    name,
    year: 2026,
    goalType: "quantity",
    targetValue,
    unit: "次",
    weight,
    status: "in-progress",
    dataSource: "manual",
    currentValue,
    dataFilter: { dataTypes: [], filters: {} },
  };
}

describe("cadence service", () => {
  it("calculates automatic entertainment and book dates without creating occurrences", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    const movie = await repositories.mediaWorks.create({
      name: "Movie with completion date",
      type: "movie",
      tagIds: [],
    });
    const fallbackMovie = await repositories.mediaWorks.create({
      name: "Movie with start-date fallback",
      type: "movie",
      tagIds: [],
    });
    const book = await repositories.mediaWorks.create({
      name: "Book",
      type: "book",
      tagIds: [],
    });
    await repositories.mediaActivities.create({
      workId: movie.id,
      status: "completed",
      startDate: "2026-02-01",
      completionDate: "2026-02-04",
      attachmentIds: [],
    });
    await repositories.mediaActivities.create({
      workId: fallbackMovie.id,
      status: "completed",
      startDate: "2026-03-08",
      attachmentIds: [],
    });
    await repositories.mediaActivities.create({
      workId: book.id,
      status: "completed",
      startDate: "2026-03-09",
      completionDate: "2026-03-12",
      attachmentIds: [],
    });
    for (const [type, completionDate] of [
      ["series", "2026-01-11"],
      ["variety", "2026-03-10"],
      ["documentary", "2026-02-20"],
      ["short", "2026-02-21"],
      ["unknown", "2026-02-22"],
    ] as const) {
      const work = await repositories.mediaWorks.create({
        name: `${type} entertainment`,
        type,
        tagIds: [],
      });
      await repositories.mediaActivities.create({
        workId: work.id,
        status: "completed",
        completionDate,
        attachmentIds: [],
      });
    }
    const watching = await repositories.mediaWorks.create({
      name: "Still watching",
      type: "series",
      tagIds: [],
    });
    await repositories.mediaActivities.create({
      workId: watching.id,
      status: "in-progress",
      startDate: "2026-03-31",
      attachmentIds: [],
    });

    const service = createCadenceService(database, {
      today: () => "2026-04-01",
    });
    const [definitions, events] = await Promise.all([
      service.listDefinitions(),
      service.listEvents(),
    ]);
    expect(
      definitions.filter((definition) => definition.kind === "automatic"),
    ).toHaveLength(4);
    const entertainmentEvent = events.find(
      (event) => event.definition.automaticSource === "last-movie",
    );
    const bookEvent = events.find(
      (event) => event.definition.automaticSource === "last-book-completion",
    );
    expect(entertainmentEvent).toMatchObject({
      definition: { name: "上次娱乐" },
      lastOccurredDate: "2026-03-10",
      occurrenceCount: 7,
      isAutomatic: true,
    });
    expect(bookEvent?.lastOccurredDate).toBe("2026-03-12");
    expect(await database.eventOccurrences.count()).toBe(0);
  });

  it("renames the legacy movie event in place without resetting its settings", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    const legacy = await repositories.eventDefinitions.create({
      kind: "automatic",
      automaticSource: "last-movie",
      name: "上次看电影",
      iconKey: "movie",
      showOnHome: false,
      enabled: true,
      period: { unit: "months", value: 3 },
      reminderThresholdDays: 10,
    });
    const service = createCadenceService(database);

    const definitions = await service.listDefinitions();
    const entertainment = definitions.filter(
      (definition) => definition.automaticSource === "last-movie",
    );
    expect(entertainment).toHaveLength(1);
    expect(entertainment[0]).toMatchObject({
      id: legacy.id,
      name: "上次娱乐",
      showOnHome: false,
      enabled: true,
      period: { unit: "months", value: 3 },
      reminderThresholdDays: 10,
    });
  });

  it("renames the legacy family-trip event in place and preserves its settings", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    const legacy = await repositories.eventDefinitions.create({
      kind: "automatic",
      automaticSource: "last-family-trip",
      name: "上次全家旅游",
      iconKey: "travel",
      companionId: "legacy-family-member",
      showOnHome: true,
      enabled: true,
      period: { unit: "months", value: 6 },
      reminderThresholdDays: 14,
    });
    const service = createCadenceService(database);

    const definitions = await service.listDefinitions();
    const trips = definitions.filter(
      (definition) => definition.automaticSource === "last-family-trip",
    );
    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({
      id: legacy.id,
      name: "上次旅行",
      showOnHome: true,
      enabled: true,
      period: { unit: "months", value: 6 },
      reminderThresholdDays: 14,
    });
    expect(trips[0].companionId).toBeUndefined();
  });

  it("uses every travel record without companions and updates independent history and reminders", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    await repositories.knowledgeRecords.create({
      title: "控制理论",
      studyDate: "2026-05-04",
      status: "in-progress",
      tagIds: [],
      attachmentIds: [],
    });
    await repositories.travelRecords.create({
      startDate: "2026-05-01",
      endDate: "2026-05-03",
      scope: "out-of-town",
      companionText: "爸爸、妈妈、乐乐一家",
      companionIds: [],
      tagIds: [],
      attachmentIds: [],
    });
    const service = createCadenceService(database, {
      today: () => "2026-05-10",
    });
    const autoEvents = await service.listEvents();
    const tripEvent = autoEvents.find(
      (event) => event.definition.automaticSource === "last-family-trip",
    );
    expect(tripEvent).toMatchObject({
      definition: { name: "上次旅行" },
      lastOccurredDate: "2026-05-03",
      occurrenceCount: 1,
    });
    const knowledgeEvent = (await service.listEvents()).find(
      (event) => event.definition.automaticSource === "last-knowledge-study",
    );
    expect(knowledgeEvent?.lastOccurredDate).toBe("2026-05-04");

    const independent = await service.createDefinition({
      name: "车辆保养",
      iconKey: "maintenance",
      period: { unit: "days", value: 30 },
      reminderThresholdDays: 7,
      firstOccurredDate: "2025-12-15",
    });
    expect(await service.getEvent(independent.id, "2025-12-20")).toMatchObject({
      lastOccurredDate: "2025-12-15",
      occurrenceCount: 0,
    });
    const occurrence = await service.createOccurrence({
      eventDefinitionId: independent.id,
      occurrenceDate: "2026-01-01",
    });
    const dueSoon = await service.getEvent(independent.id, "2026-01-25");
    expect(dueSoon?.reminder).toEqual({ kind: "due-soon", daysUntilDue: 6 });
    expect(
      (await service.getEvent(independent.id, "2026-02-01"))?.reminder,
    ).toEqual({
      kind: "overdue",
      overdueDays: 1,
    });
    await service.updateOccurrence(occurrence.id, {
      occurrenceDate: "2026-01-10",
      notes: "已保养",
    });
    expect(
      (await service.getEvent(independent.id, "2026-01-25"))?.daysSince,
    ).toBe(15);
    await service.deleteOccurrence(occurrence.id);
    expect(
      (await service.getEvent(independent.id, "2026-01-25"))?.occurrenceCount,
    ).toBe(0);
    await expect(
      service.createOccurrence({
        eventDefinitionId: tripEvent!.definition.id,
      }),
    ).rejects.toThrow("自动关联事件不需要单独添加发生记录");
  });

  it("clips calendar month and year periods to the last valid date", () => {
    expect(
      calculateEventDueDate("2024-01-31", { unit: "months", value: 1 }),
    ).toBe("2024-02-29");
    expect(
      calculateEventDueDate("2024-02-29", { unit: "year", value: 1 }),
    ).toBe("2025-02-28");
  });
});

describe("annual goal service", () => {
  it("recalculates automatic and hybrid progress from source records", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    const movie = await repositories.mediaWorks.create({
      name: "Film",
      type: "movie",
      tagIds: [],
    });
    await repositories.mediaActivities.create({
      workId: movie.id,
      status: "completed",
      completionDate: "2026-04-01",
      timeSpentMinutes: 120,
      attachmentIds: [],
    });
    await repositories.mediaActivities.create({
      workId: movie.id,
      status: "in-progress",
      startDate: "2026-04-02",
      timeSpentMinutes: 60,
      attachmentIds: [],
    });
    const service = createGoalService(database);
    const movieGoal = await service.create(
      automaticGoal("完成电影", {
        targetValue: 3,
        filters: {
          mediaType: "movie",
          status: "completed",
          dateField: "completionDate",
        },
      }),
    );
    const timeGoal = await service.create(
      automaticGoal("观影时长", {
        goalType: "time",
        targetValue: 3,
        filters: { mediaType: "movie" },
      }),
    );
    const hybridGoal = await service.create({
      name: "混合记录",
      year: 2026,
      goalType: "quantity",
      targetValue: 5,
      unit: "次",
      weight: 1,
      status: "in-progress",
      dataSource: "hybrid",
      manualIncrement: 2,
      dataFilter: { dataTypes: ["mediaActivities"], filters: {} },
    });
    expect(await service.getProgress(movieGoal.id)).toMatchObject({
      automaticValue: 1,
      currentValue: 1,
      ratio: 1 / 3,
    });
    expect(await database.annualGoals.get(movieGoal.id)).not.toHaveProperty(
      "currentValue",
    );
    expect(await service.getProgress(timeGoal.id)).toMatchObject({
      automaticValue: 3,
      currentValue: 3,
      ratio: 1,
    });
    expect(await service.getProgress(hybridGoal.id)).toMatchObject({
      automaticValue: 2,
      manualValue: 2,
      currentValue: 4,
      ratio: 0.8,
    });

    await repositories.mediaActivities.create({
      workId: movie.id,
      status: "completed",
      completionDate: "2026-10-10",
      attachmentIds: [],
    });
    expect((await service.getProgress(movieGoal.id))?.automaticValue).toBe(2);
    await repositories.mediaActivities.create({
      workId: movie.id,
      status: "completed",
      completionDate: "2025-12-30",
      attachmentIds: [],
    });
    expect((await service.getProgress(movieGoal.id))?.automaticValue).toBe(2);
  });

  it("computes habit periods, caps weighted progress and supports milestone state", async () => {
    const database = await createDatabase();
    const repositories = createRepositories(database);
    for (const studyDate of [
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
      "2026-01-12",
      "2026-01-13",
      "2026-01-14",
    ]) {
      await repositories.knowledgeRecords.create({
        title: `Study ${studyDate}`,
        studyDate,
        durationMinutes: 30,
        status: "mastered",
        tagIds: [],
        attachmentIds: [],
      });
    }
    const service = createGoalService(database);
    const habit = await service.create(
      automaticGoal("每周学习", {
        goalType: "habit",
        targetValue: 3,
        dataTypes: ["knowledgeRecords"],
        statisticPeriod: "week",
      }),
    );
    const overachiever = await service.create(
      manualGoal("超额目标", 30, 45, 1),
    );
    const halfGoal = await service.create(manualGoal("半程目标", 10, 5, 2));
    const fullGoal = await service.create(manualGoal("完成目标", 10, 10, 1));
    const milestone = await service.create({
      name: "课程里程碑",
      year: 2026,
      goalType: "milestone",
      unit: "个阶段",
      weight: 1,
      status: "in-progress",
      dataSource: "manual",
      currentValue: 0,
      dataFilter: { dataTypes: [], filters: {} },
      milestones: [
        { id: "outline", title: "完成大纲", completed: false },
        { id: "project", title: "完成项目", completed: false },
      ],
    });

    const habitProgress = await service.getProgress(habit.id);
    expect(habitProgress).toMatchObject({
      completedPeriods: 2,
      totalPeriods: 53,
      ratio: 2 / 53,
    });
    expect(await service.getProgress(overachiever.id)).toMatchObject({
      currentValue: 45,
      ratio: 1,
      exceeded: true,
    });
    expect(await service.getProgress(halfGoal.id)).toMatchObject({
      ratio: 0.5,
    });
    expect(await service.getProgress(fullGoal.id)).toMatchObject({ ratio: 1 });
    expect((await service.getProgress(milestone.id))?.ratio).toBe(0);
    await service.updateMilestone(milestone.id, "outline", true);
    expect((await service.getProgress(milestone.id))?.ratio).toBe(0.5);

    const summary = await service.getSummary(2026);
    expect(
      summary.goals.find((item) => item.goal.name === "半程目标")?.ratio,
    ).toBe(0.5);
    expect(
      summary.goals.find((item) => item.goal.name === "完成目标")?.ratio,
    ).toBe(1);
    const expectedWeighted =
      (1 * 1 + 0.5 * 2 + 1 * 1 + 0.5 * 1 + (2 / 53) * 1) / 6;
    expect(summary.overallProgress).toBeCloseTo(expectedWeighted, 5);
  });

  it("rejects malformed or contradictory goal configuration", async () => {
    const database = await createDatabase();
    const service = createGoalService(database);
    const defaultWeightInput = automaticGoal("默认权重");
    delete defaultWeightInput.weight;
    expect((await service.create(defaultWeightInput)).weight).toBe(1);
    await expect(
      service.create({
        ...automaticGoal("Bad target", { targetValue: 0 }),
      }),
    ).rejects.toThrow();
    await expect(
      service.create(automaticGoal("Missing source", { dataTypes: [] })),
    ).rejects.toThrow();
    await expect(
      service.create(
        automaticGoal("Duplicate source", {
          dataTypes: ["mediaActivities", "mediaActivities"],
        }),
      ),
    ).rejects.toThrow();
  });
});
