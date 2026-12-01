import type Dexie from "dexie";
import type { Table } from "dexie";
import type { EntityBase } from "./models";

const RETENTION_DAYS = 30;
const MILLISECONDS_PER_DAY = 86_400_000;
type ReferencingEntity = {
  id: string;
  attachmentIds?: string[];
  coverAttachmentId?: string;
  avatarAttachmentId?: string;
};

function collectAttachmentIds(entity: ReferencingEntity): string[] {
  return [
    ...(entity.attachmentIds ?? []),
    ...(entity.coverAttachmentId ? [entity.coverAttachmentId] : []),
    ...(entity.avatarAttachmentId ? [entity.avatarAttachmentId] : []),
  ];
}

export async function cleanupExpiredSoftDeletes(
  database: Dexie,
  now: number = Date.now(),
): Promise<number> {
  const cutoff = now - RETENTION_DAYS * MILLISECONDS_PER_DAY;
  const softDeleteTables = database.tables.filter((table) =>
    table.schema.indexes.some((index) => index.name === "deletedAt"),
  ) as Array<Table<EntityBase, string>>;
  const attachmentTable = database.table("attachments") as Table<
    EntityBase,
    string
  >;
  const blobTable = database.table("attachmentBlobs") as Table<
    { attachmentId: string },
    string
  >;

  return database.transaction("rw", database.tables, async () => {
    const expiredByTable = await Promise.all(
      softDeleteTables.map((table) =>
        table.where("deletedAt").below(cutoff).toArray(),
      ),
    );
    const expiredEntities = expiredByTable.flat();
    const expiredIdsByTable = expiredByTable.map((entities) =>
      entities.map((entity) => entity.id),
    );
    const candidateAttachmentIds = new Set<string>();
    expiredEntities.forEach((entity) => {
      collectAttachmentIds(entity).forEach((id) => candidateAttachmentIds.add(id));
    });
    const attachmentTableIndex = softDeleteTables.findIndex(
      (table) => table.name === "attachments",
    );
    if (attachmentTableIndex >= 0) {
      expiredByTable[attachmentTableIndex].forEach((entity) =>
        candidateAttachmentIds.add(entity.id),
      );
    }

    await Promise.all(
      softDeleteTables.map((table, index) =>
        table.bulkDelete(expiredIdsByTable[index]),
      ),
    );

    const survivingEntities = (
      await Promise.all(softDeleteTables.map((table) => table.toArray()))
    ).flat();
    const survivingReferences = new Set(
      survivingEntities.flatMap(collectAttachmentIds),
    );
    const orphanAttachmentIds = [...candidateAttachmentIds].filter(
      (id) => !survivingReferences.has(id),
    );

    await Promise.all([
      attachmentTable.bulkDelete(orphanAttachmentIds),
      blobTable.bulkDelete(orphanAttachmentIds),
    ]);

    return expiredEntities.length;
  });
}
