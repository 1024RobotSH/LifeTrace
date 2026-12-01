import type { Table } from "dexie";
import type { EntityBase } from "../models";
import type { LifeTraceDatabase } from "../database";
import { Repository } from "./repository";

type RepositoryDatabase = Pick<
  LifeTraceDatabase,
  | "mediaWorks"
  | "mediaActivities"
  | "knowledgeRecords"
  | "travelRecords"
  | "cities"
  | "places"
  | "travelVisits"
  | "companions"
  | "eventDefinitions"
  | "eventOccurrences"
  | "annualGoals"
  | "annualReflections"
  | "annualReportSnapshots"
  | "tags"
  | "attachments"
  | "appSettings"
>;

export function createRepositories(
  database: RepositoryDatabase,
  dependencies: { now?: () => number; createId?: () => string } = {},
) {
  const create = <T extends EntityBase>(table: Table<T, string>) =>
    new Repository(table, dependencies.now, dependencies.createId);

  return {
    mediaWorks: create(database.mediaWorks),
    mediaActivities: create(database.mediaActivities),
    knowledgeRecords: create(database.knowledgeRecords),
    travelRecords: create(database.travelRecords),
    cities: create(database.cities),
    places: create(database.places),
    travelVisits: create(database.travelVisits),
    companions: create(database.companions),
    eventDefinitions: create(database.eventDefinitions),
    eventOccurrences: create(database.eventOccurrences),
    annualGoals: create(database.annualGoals),
    annualReflections: create(database.annualReflections),
    annualReportSnapshots: create(database.annualReportSnapshots),
    tags: create(database.tags),
    attachments: create(database.attachments),
    appSettings: create(database.appSettings),
  };
}

export { Repository } from "./repository";
