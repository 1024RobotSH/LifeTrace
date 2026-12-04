import Dexie from "dexie";
import { cleanupExpiredSoftDeletes } from "./maintenance";
import { LifeTraceDatabase } from "./database";
import { createRepositories } from "./repositories";
import { currentSchema } from "./schema";

const openDatabases: LifeTraceDatabase[] = [];

async function createDatabase(): Promise<LifeTraceDatabase> {
  const database = new LifeTraceDatabase(
    `LifeTrace-Test-${crypto.randomUUID()}`,
  );
  await database.open();
  openDatabases.push(database);
  return database;
}

afterEach(async () => {
  await Promise.all(
    openDatabases.splice(0).map(async (database) => {
      const name = database.name;
      database.close();
      await database.delete();
      return name;
    }),
  );
});

describe("database schema and repositories", () => {
  it("creates one work with multiple activities and filters by completion year", async () => {
    const database = await createDatabase();
    let id = 0;
    const repositories = createRepositories(database, {
      createId: () => `test-${++id}`,
    });
    const work = await repositories.mediaWorks.create({
      name: "A film",
      type: "movie",
      tagIds: [],
    });

    await repositories.mediaActivities.create({
      workId: work.id,
      status: "completed",
      completionDate: "2025-12-30",
      attachmentIds: [],
    });
    await repositories.mediaActivities.create({
      workId: work.id,
      status: "completed",
      completionDate: "2026-01-03",
      attachmentIds: [],
    });
    await repositories.mediaActivities.create({
      workId: work.id,
      status: "in-progress",
      attachmentIds: [],
    });

    expect(await repositories.mediaWorks.getAll()).toHaveLength(1);
    expect(
      await repositories.mediaActivities.findBy("workId", work.id),
    ).toHaveLength(3);
    expect(
      await repositories.mediaActivities.findBy("completionDate", "2025-12-30"),
    ).toHaveLength(1);
  });

  it("hides soft-deleted records from reads and updates", async () => {
    const database = await createDatabase();
    let now = 1_000;
    const repositories = createRepositories(database, {
      now: () => now,
      createId: () => "soft-delete-record",
    });
    const work = await repositories.mediaWorks.create({
      name: "A book",
      type: "book",
      tagIds: [],
    });

    now += 10;
    expect(await repositories.mediaWorks.softDelete(work.id)).toBe(true);
    expect(await repositories.mediaWorks.getById(work.id)).toBeUndefined();
    expect(await repositories.mediaWorks.getAll()).toHaveLength(0);
    expect(
      await repositories.mediaWorks.update(work.id, { name: "Changed" }),
    ).toBe(false);
  });

  it("upgrades the Phase 0 database without losing existing settings", async () => {
    const name = `LifeTrace-Migration-${crypto.randomUUID()}`;
    const legacyDatabase = new Dexie(name);
    legacyDatabase.version(1).stores({
      appSettings: "id, key, updatedAt, deletedAt",
    });
    await legacyDatabase.open();
    await legacyDatabase.table("appSettings").add({
      id: "existing-setting",
      key: "reminder-threshold",
      value: 7,
      createdAt: 10,
      updatedAt: 10,
      deletedAt: null,
    });
    legacyDatabase.close();

    const upgradedDatabase = new LifeTraceDatabase(name);
    await upgradedDatabase.open();
    openDatabases.push(upgradedDatabase);

    expect(
      await upgradedDatabase.appSettings.get("existing-setting"),
    ).toMatchObject({
      value: 7,
    });
    expect(await upgradedDatabase.mediaWorks.count()).toBe(0);
    expect(upgradedDatabase.tables.map((table) => table.name)).toEqual(
      expect.arrayContaining([
        "mediaWorks",
        "mediaActivities",
        "knowledgeRecords",
        "travelRecords",
        "cities",
        "places",
        "travelVisits",
        "companions",
        "eventDefinitions",
        "eventOccurrences",
        "annualGoals",
        "annualReflections",
        "annualReportSnapshots",
        "tags",
        "attachments",
        "attachmentBlobs",
        "appSettings",
      ]),
    );
  });

  it("upgrades event definitions with their first occurrence and preserves history", async () => {
    const name = `LifeTrace-Event-Migration-${crypto.randomUUID()}`;
    const legacyDatabase = new Dexie(name);
    legacyDatabase.version(2).stores(currentSchema);
    await legacyDatabase.open();
    await legacyDatabase.table("eventDefinitions").add({
      id: "legacy-event",
      name: "洗车",
      iconKey: "carWash",
      showOnHome: true,
      enabled: true,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    await legacyDatabase.table("eventOccurrences").bulkAdd([
      {
        id: "later",
        eventDefinitionId: "legacy-event",
        occurrenceDate: "2026-02-01",
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
      },
      {
        id: "first",
        eventDefinitionId: "legacy-event",
        occurrenceDate: "2026-01-01",
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
      },
    ]);
    legacyDatabase.close();

    const upgradedDatabase = new LifeTraceDatabase(name);
    await upgradedDatabase.open();
    openDatabases.push(upgradedDatabase);

    expect(upgradedDatabase.verno).toBe(3);
    expect(await upgradedDatabase.eventDefinitions.get("legacy-event")).toMatchObject({
      firstOccurredDate: "2026-01-01",
    });
    expect(await upgradedDatabase.eventOccurrences.count()).toBe(2);
  });

  it("keeps records after closing and reopening the database", async () => {
    const name = `LifeTrace-Persistence-${crypto.randomUUID()}`;
    const firstConnection = new LifeTraceDatabase(name);
    await firstConnection.open();
    const repositories = createRepositories(firstConnection, {
      createId: () => "persistent-work",
    });
    await repositories.mediaWorks.create({
      name: "Persistent",
      type: "book",
      tagIds: [],
    });
    firstConnection.close();

    const reopenedConnection = new LifeTraceDatabase(name);
    await reopenedConnection.open();
    openDatabases.push(reopenedConnection);
    expect(
      await reopenedConnection.mediaWorks.get("persistent-work"),
    ).toMatchObject({
      name: "Persistent",
    });
  });

  it("purges records after 30 days and preserves attachments still referenced", async () => {
    const database = await createDatabase();
    const now = Date.UTC(2026, 6, 1);
    const expiredAt = now - 31 * 86_400_000;
    const repositories = createRepositories(database, {
      now: () => now,
      createId: () => crypto.randomUUID(),
    });

    const oldOnlyAttachment = await repositories.attachments.create({
      fileName: "orphan.webp",
      mimeType: "image/webp",
      size: 12,
    });
    const sharedAttachment = await repositories.attachments.create({
      fileName: "shared.webp",
      mimeType: "image/webp",
      size: 24,
    });
    await database.attachmentBlobs.bulkAdd([
      { attachmentId: oldOnlyAttachment.id, blob: new Blob(["orphan"]) },
      { attachmentId: sharedAttachment.id, blob: new Blob(["shared"]) },
    ]);

    const oldWork = await repositories.mediaWorks.create({
      id: "expired-work",
      name: "Expired",
      type: "movie",
      coverAttachmentId: oldOnlyAttachment.id,
      tagIds: [],
      createdAt: expiredAt - 100,
      updatedAt: expiredAt,
      deletedAt: expiredAt,
    });
    const atRetentionBoundary = await repositories.mediaWorks.create({
      id: "retention-boundary-work",
      name: "Retained at day 30",
      type: "movie",
      tagIds: [],
      createdAt: now - 30 * 86_400_000,
      updatedAt: now - 30 * 86_400_000,
      deletedAt: now - 30 * 86_400_000,
    });
    await repositories.mediaWorks.create({
      name: "Active",
      type: "book",
      coverAttachmentId: sharedAttachment.id,
      tagIds: [],
    });

    expect(await cleanupExpiredSoftDeletes(database, now)).toBe(1);
    expect(await database.mediaWorks.get(oldWork.id)).toBeUndefined();
    expect(await database.mediaWorks.get(atRetentionBoundary.id)).toBeDefined();
    expect(
      await database.attachments.get(oldOnlyAttachment.id),
    ).toBeUndefined();
    expect(
      await database.attachmentBlobs.get(oldOnlyAttachment.id),
    ).toBeUndefined();
    expect(await database.attachments.get(sharedAttachment.id)).toBeDefined();
    expect(
      await database.attachmentBlobs.get(sharedAttachment.id),
    ).toBeDefined();
  });
});
