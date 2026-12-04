import type Dexie from "dexie";
import { currentSchema, initialSchema } from "./schema";

export function registerDatabaseMigrations(database: Dexie): void {
  database.version(1).stores(initialSchema);
  database.version(2).stores(currentSchema);
  database
    .version(3)
    .stores(currentSchema)
    .upgrade(async (transaction) => {
      const occurrences = (await transaction
        .table("eventOccurrences")
        .toArray()) as Array<{
        eventDefinitionId: string;
        occurrenceDate: string;
        deletedAt: number | null;
      }>;
      const firstDates = new Map<string, string>();
      for (const occurrence of occurrences) {
        if (occurrence.deletedAt !== null) continue;
        const current = firstDates.get(occurrence.eventDefinitionId);
        if (!current || occurrence.occurrenceDate < current) {
          firstDates.set(
            occurrence.eventDefinitionId,
            occurrence.occurrenceDate,
          );
        }
      }
      await transaction
        .table("eventDefinitions")
        .toCollection()
        .modify((definition: { id: string; firstOccurredDate?: string }) => {
          const firstOccurredDate = firstDates.get(definition.id);
          if (firstOccurredDate) {
            definition.firstOccurredDate = firstOccurredDate;
          }
        });
    });
}
