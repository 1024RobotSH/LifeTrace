import JSZip from "jszip";
import { Blob as NodeBlob } from "node:buffer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LifeTraceDatabase } from "../../db/database";
import type { Attachment } from "../../db/models";
import {
  BackupServiceError,
  CURRENT_BACKUP_FORMAT_VERSION,
  createBackupService,
} from "./backup-service";

const tableNames = [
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
  "appSettings",
] as const;

let database: LifeTraceDatabase;
const additionalDatabases: LifeTraceDatabase[] = [];

beforeEach(async () => {
  vi.stubGlobal("Blob", NodeBlob);
  database = new LifeTraceDatabase(`backup-test-${crypto.randomUUID()}`);
  await database.open();
});

afterEach(async () => {
  for (const extra of additionalDatabases.splice(0)) {
    extra.close();
    await extra.delete();
  }
  database.close();
  await database.delete();
  vi.unstubAllGlobals();
});

function createAttachment(id: string, bytes: string): Attachment {
  const timestamp = Date.now();
  return {
    id,
    fileName: `${id}.webp`,
    mimeType: "image/webp",
    size: new Blob([bytes]).size,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  };
}

function createEmptyData(): Record<string, unknown[]> {
  return Object.fromEntries(tableNames.map((name) => [name, []]));
}

async function createLegacyBackup(): Promise<Blob> {
  const zip = new JSZip();
  const attachment = createAttachment("legacy-photo", "legacy");
  const data = createEmptyData();
  delete data.annualReportSnapshots;
  data.attachments = [attachment];
  const manifest = {
    formatVersion: 1,
    appVersion: "0.0.0",
    createdAt: new Date().toISOString(),
    attachmentCount: 1,
    recordCounts: {},
    attachmentsIncluded: true,
    attachmentFiles: [
      {
        attachmentId: attachment.id,
        path: "attachments/legacy-cover.webp",
      },
    ],
  };
  zip.file("manifest.json", JSON.stringify(manifest));
  zip.file("data.json", JSON.stringify(data));
  zip.file("attachments/legacy-cover.webp", "legacy");
  return zip.generateAsync({ type: "blob" });
}

describe("backup service", () => {
  it("creates a complete current-format archive with referenced images", async () => {
    const attachment = createAttachment("photo-1", "image-bytes");
    await database.mediaWorks.add({
      id: "work-1",
      name: "A film",
      type: "movie",
      coverAttachmentId: attachment.id,
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    await database.attachments.add(attachment);
    await database.attachmentBlobs.add({
      attachmentId: attachment.id,
      blob: new Blob(["image-bytes"], { type: "image/webp" }),
    });

    const service = createBackupService(database);
    const artifact = await service.createZipBackup();
    const zip = await JSZip.loadAsync(artifact.blob);
    const manifest = JSON.parse(
      await zip.file("manifest.json")!.async("string"),
    ) as { formatVersion: number; attachmentCount: number };

    expect(manifest).toMatchObject({
      formatVersion: CURRENT_BACKUP_FORMAT_VERSION,
      attachmentCount: 1,
    });
    expect(
      await zip.file(`attachments/${attachment.id}.webp`)!.async("string"),
    ).toBe("image-bytes");
    expect(await service.getLastBackupAt()).toBe(artifact.createdAt);

    const jsonArtifact = await service.createJsonBackup();
    const json = JSON.parse(await jsonArtifact.blob.text()) as {
      manifest: { attachmentsIncluded: boolean };
      data: { attachments: Attachment[]; attachmentBlobs?: unknown[] };
    };
    expect(json.manifest.attachmentsIncluded).toBe(false);
    expect(json.data.attachments).toHaveLength(1);
    expect(json.data.attachmentBlobs).toBeUndefined();
    expect(await service.getLastBackupAt()).toBe(artifact.createdAt);
  });

  it("migrates the previous format's attachment path map on restore", async () => {
    const service = createBackupService(database);
    const preview = await service.prepareRestore(await createLegacyBackup());

    expect(preview.manifest.formatVersion).toBe(1);
    expect(preview.data.annualReportSnapshots).toEqual([]);
    expect(preview.blobs[0]).toMatchObject({
      attachmentId: "legacy-photo",
      blob: expect.objectContaining({ type: "image/webp", size: 6 }),
    });
  });

  it("rejects newer and malformed archives without changing existing data", async () => {
    await database.mediaWorks.add({
      id: "keep",
      name: "Keep",
      type: "book",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    const zip = new JSZip();
    zip.file(
      "manifest.json",
      JSON.stringify({
        formatVersion: CURRENT_BACKUP_FORMAT_VERSION + 1,
        appVersion: "9.0.0",
        createdAt: new Date().toISOString(),
        attachmentCount: 0,
        recordCounts: {},
        attachmentsIncluded: true,
      }),
    );
    zip.file("data.json", JSON.stringify(createEmptyData()));

    await expect(
      createBackupService(database).prepareRestore(
        await zip.generateAsync({ type: "blob" }),
      ),
    ).rejects.toMatchObject<Partial<BackupServiceError>>({
      code: "future-format",
    });
    await expect(
      createBackupService(database).prepareRestore(
        new Blob(["not a zip"]),
      ),
    ).rejects.toMatchObject<Partial<BackupServiceError>>({
      code: "invalid-archive",
    });
    expect(await database.mediaWorks.get("keep")).toBeDefined();
  });

  it("atomically replaces records and restores their image blobs", async () => {
    const source = new LifeTraceDatabase(`backup-source-${crypto.randomUUID()}`);
    additionalDatabases.push(source);
    await source.open();
    await source.mediaWorks.add({
      id: "restored",
      name: "Restored",
      type: "book",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    const attachment = createAttachment("restore-photo", "pixels");
    await source.attachments.add(attachment);
    await source.attachmentBlobs.add({
      attachmentId: attachment.id,
      blob: new Blob(["pixels"], { type: "image/webp" }),
    });
    await database.mediaWorks.add({
      id: "old",
      name: "Old data",
      type: "movie",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });

    const artifact = await createBackupService(source).createZipBackup();
    const restoreService = createBackupService(database);
    const preview = await restoreService.prepareRestore(artifact.blob);
    await restoreService.restore(preview);

    expect(await database.mediaWorks.get("old")).toBeUndefined();
    expect(await database.mediaWorks.get("restored")).toBeDefined();
    expect(
      (await database.attachmentBlobs.get(attachment.id))?.blob.type,
    ).toBe("image/webp");
    expect(
      await database.attachmentBlobs
        .get(attachment.id)
        .then((row) => row?.blob.text()),
    ).toBe("pixels");
  });

  it("keeps the existing database intact when an atomic restore write fails", async () => {
    const source = new LifeTraceDatabase(`backup-failure-${crypto.randomUUID()}`);
    additionalDatabases.push(source);
    await source.open();
    await source.mediaWorks.add({
      id: "replacement",
      name: "Replacement",
      type: "book",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    await database.mediaWorks.add({
      id: "preserved",
      name: "Preserved",
      type: "movie",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });
    const artifact = await createBackupService(source).createZipBackup();
    const restoreService = createBackupService(database);
    const preview = await restoreService.prepareRestore(artifact.blob);
    preview.data.mediaWorks = [{ name: "invalid row without a primary key" }];

    await expect(restoreService.restore(preview)).rejects.toThrow();
    expect(await database.mediaWorks.get("preserved")).toBeDefined();
    expect(await database.mediaWorks.get("replacement")).toBeUndefined();
  });
});
