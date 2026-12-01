import Dexie, { type Table } from "dexie";
import type {
  AnnualGoal,
  AnnualReflection,
  AnnualReportSnapshot,
  AppSetting,
  Attachment,
  AttachmentBlob,
  City,
  Companion,
  EventDefinition,
  EventOccurrence,
  KnowledgeRecord,
  MediaActivity,
  MediaWork,
  Place,
  Tag,
  TravelRecord,
  TravelVisit,
} from "./models";
import { registerDatabaseMigrations } from "./migrations";

export class LifeTraceDatabase extends Dexie {
  mediaWorks!: Table<MediaWork, string>;
  mediaActivities!: Table<MediaActivity, string>;
  knowledgeRecords!: Table<KnowledgeRecord, string>;
  travelRecords!: Table<TravelRecord, string>;
  cities!: Table<City, string>;
  places!: Table<Place, string>;
  travelVisits!: Table<TravelVisit, string>;
  companions!: Table<Companion, string>;
  eventDefinitions!: Table<EventDefinition, string>;
  eventOccurrences!: Table<EventOccurrence, string>;
  annualGoals!: Table<AnnualGoal, string>;
  annualReflections!: Table<AnnualReflection, string>;
  annualReportSnapshots!: Table<AnnualReportSnapshot, string>;
  tags!: Table<Tag, string>;
  attachments!: Table<Attachment, string>;
  attachmentBlobs!: Table<AttachmentBlob, string>;
  appSettings!: Table<AppSetting, string>;

  constructor(name = "LifeTrace") {
    super(name);
    registerDatabaseMigrations(this);
  }
}

export const db = new LifeTraceDatabase();

export async function initializeDatabase(): Promise<void> {
  await db.open();
  const { cleanupExpiredSoftDeletes } = await import("./maintenance");
  await cleanupExpiredSoftDeletes(db);
}
