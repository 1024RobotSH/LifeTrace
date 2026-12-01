import type Dexie from "dexie";
import { currentSchema, initialSchema } from "./schema";

export function registerDatabaseMigrations(database: Dexie): void {
  database.version(1).stores(initialSchema);
  database.version(2).stores(currentSchema);
}
