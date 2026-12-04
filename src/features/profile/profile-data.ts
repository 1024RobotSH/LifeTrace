import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type { Attachment } from "../../db/models";
import {
  BackupServiceError,
  createBackupService,
  type BackupArtifact,
  type RestorePreview,
} from "../backup/backup-service";
import {
  AttachmentServiceError,
  createAttachmentService,
  type AttachmentStorageSummary,
} from "../attachments/attachment-service";
import {
  createKnowledgeService,
  type KnowledgeDomain,
} from "../archive/knowledge-service";
import {
  DEFAULT_REMINDER_PREFERENCES,
  normalizeReminderPreferences,
  type ReminderPreferences,
} from "./profile-view";

const backupService = createBackupService(db);
const attachmentService = createAttachmentService(db);
const knowledgeService = createKnowledgeService(db);
const repositories = createRepositories(db);

export const REMINDER_PREFERENCES_KEY = "reminder-preferences";
export const STORAGE_WARNING_BYTES = 100 * 1024 * 1024;

export type ProfileData = {
  summary: AttachmentStorageSummary | null;
  lastBackupAt: number | null;
  domains: KnowledgeDomain[];
  attachments: Attachment[];
  orphanIds: Set<string>;
  preferences: ReminderPreferences;
  recordCount: number;
};

export function errorMessage(error: unknown, fallback: string): string {
  if (
    error instanceof BackupServiceError ||
    error instanceof AttachmentServiceError ||
    error instanceof Error
  ) {
    return error.message;
  }
  return fallback;
}

export async function loadReminderPreferences(): Promise<ReminderPreferences> {
  const setting = await repositories.appSettings.findBy(
    "key",
    REMINDER_PREFERENCES_KEY,
  );
  return normalizeReminderPreferences(setting[0]?.value);
}

export async function loadProfileData(): Promise<ProfileData> {
  const [summary, lastBackupAt, domains, attachments, orphans, setting, counts] =
    await Promise.all([
      attachmentService.getStorageSummary(),
      backupService.getLastBackupAt(),
      knowledgeService.getDomains(),
      attachmentService.list(),
      attachmentService.listOrphans(),
      repositories.appSettings.findBy("key", REMINDER_PREFERENCES_KEY),
      Promise.all([
        repositories.mediaWorks.getAll(),
        repositories.mediaActivities.getAll(),
        repositories.knowledgeRecords.getAll(),
        repositories.travelRecords.getAll(),
        repositories.travelVisits.getAll(),
        repositories.eventOccurrences.getAll(),
        repositories.annualGoals.getAll(),
        repositories.annualReflections.getAll(),
      ]),
    ]);

  return {
    summary,
    lastBackupAt,
    domains,
    attachments,
    orphanIds: new Set(orphans.map((item) => item.id)),
    preferences: normalizeReminderPreferences(setting[0]?.value),
    recordCount: counts.reduce((sum, rows) => sum + rows.length, 0),
  };
}

export async function createBackup(kind: "zip" | "json"): Promise<BackupArtifact> {
  return kind === "zip"
    ? backupService.createZipBackup()
    : backupService.createJsonBackup();
}

export async function prepareRestore(file: Blob): Promise<RestorePreview> {
  return backupService.prepareRestore(file);
}

export async function restoreBackup(preview: RestorePreview): Promise<void> {
  await backupService.restore(preview);
}

export async function requestPersistentStorage(): Promise<boolean | null> {
  return attachmentService.requestPersistentStorage();
}

export async function deleteOrphan(id: string): Promise<void> {
  await attachmentService.deleteIfUnreferenced(id);
}

export async function addDomain(input: {
  name: string;
  emoji: string;
}): Promise<KnowledgeDomain[]> {
  return knowledgeService.addDomain(input);
}

export async function updateDomain(
  id: string,
  patch: { name?: string; emoji?: string },
): Promise<KnowledgeDomain[]> {
  return knowledgeService.updateDomain(id, patch);
}

export async function deleteDomain(id: string): Promise<KnowledgeDomain[]> {
  return knowledgeService.removeDomain(id);
}

export async function saveReminderPreferences(
  preferences: ReminderPreferences,
): Promise<void> {
  const existing = await repositories.appSettings.findBy(
    "key",
    REMINDER_PREFERENCES_KEY,
  );
  if (existing[0]) {
    await repositories.appSettings.update(existing[0].id, {
      value: preferences,
    });
    return;
  }
  await repositories.appSettings.create({
    key: REMINDER_PREFERENCES_KEY,
    value: preferences,
  });
}

/** 屏 39：与 backup-service.restore 同构的全表清空，不改备份格式与业务规则。 */
export async function clearAllData(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
}

export function defaultPreferences(): ReminderPreferences {
  return { ...DEFAULT_REMINDER_PREFERENCES };
}

/** 触发浏览器下载备份文件。 */
export function downloadBackup(artifact: BackupArtifact): void {
  const url = URL.createObjectURL(artifact.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = artifact.fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
