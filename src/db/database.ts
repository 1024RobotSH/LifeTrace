import Dexie, { type EntityTable } from "dexie";

export type SoftDeletedEntity = {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export type AppSetting = SoftDeletedEntity & {
  key: string;
  value: unknown;
};

export class LifeTraceDatabase extends Dexie {
  appSettings!: EntityTable<AppSetting, "id">;

  constructor() {
    super("LifeTrace");

    this.version(1).stores({
      appSettings: "id, key, updatedAt, deletedAt",
    });
  }
}

export const db = new LifeTraceDatabase();
