import JSZip from "jszip";
import type { LifeTraceDatabase } from "../../db/database";
import type { Attachment, AttachmentBlob, AppSetting } from "../../db/models";
import { createId } from "../../utils/id";

export const CURRENT_BACKUP_FORMAT_VERSION = 2;
export const LAST_BACKUP_SETTING_KEY = "lastBackupAt";

const BACKUP_TABLE_NAMES = [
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
type BackupTableName = (typeof BACKUP_TABLE_NAMES)[number];
type BackupData = Record<BackupTableName, unknown[]>;

export type BackupManifest = {
  formatVersion: number;
  appVersion: string;
  createdAt: string;
  attachmentCount: number;
  recordCounts: Record<string, number>;
  attachmentsIncluded: boolean;
  attachmentFiles?: Array<{ attachmentId: string; path: string }>;
};

export type BackupArtifact = {
  blob: Blob;
  fileName: string;
  createdAt: number;
};

export type RestorePreview = {
  manifest: BackupManifest;
  recordCounts: Record<string, number>;
  attachmentCount: number;
  data: BackupData;
  blobs: AttachmentBlob[];
};

export class BackupServiceError extends Error {
  readonly code:
    | "invalid-archive"
    | "unsupported-format"
    | "future-format"
    | "invalid-data"
    | "missing-attachment"
    | "integrity-error";

  constructor(
    message: string,
    code: BackupServiceError["code"],
  ) {
    super(message);
    this.name = "BackupServiceError";
    this.code = code;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isManifest(value: unknown): value is BackupManifest {
  if (!isObject(value)) return false;
  return (
    Number.isInteger(value.formatVersion) &&
    typeof value.appVersion === "string" &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isInteger(value.attachmentCount) &&
    isObject(value.recordCounts) &&
    Object.values(value.recordCounts).every(
      (count) => Number.isInteger(count) && Number(count) >= 0,
    ) &&
    typeof value.attachmentsIncluded === "boolean"
  );
}

function fileDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function archivePathFor(attachment: Attachment): string {
  const extensions: Record<string, string> = {
    "image/avif": "avif",
    "image/bmp": "bmp",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = extensions[attachment.mimeType] ?? "img";
  return `attachments/${attachment.id}.${extension}`;
}

function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === "function") return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(reader.result);
      else reject(new Error("Could not read the image data."));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("Could not read the image data."));
    reader.readAsArrayBuffer(blob);
  });
}

function createManifest(
  data: BackupData,
  timestamp: number,
  attachmentsIncluded: boolean,
): BackupManifest {
  return {
    formatVersion: CURRENT_BACKUP_FORMAT_VERSION,
    appVersion: __APP_VERSION__,
    createdAt: new Date(timestamp).toISOString(),
    attachmentCount: data.attachments.length,
    recordCounts: Object.fromEntries(
      Object.entries(data).map(([name, rows]) => [name, rows.length]),
    ),
    attachmentsIncluded,
  };
}

async function collectData(
  database: LifeTraceDatabase,
  timestamp: number,
  markAsFullBackup: boolean,
): Promise<BackupData> {
  const tables = database.tables.filter((table) =>
    BACKUP_TABLE_NAMES.includes(table.name as BackupTableName),
  );
  const entries = await Promise.all(
    tables.map(
      async (table) => [table.name, await table.toArray()] as const,
    ),
  );
  const data = Object.fromEntries(entries) as BackupData;
  for (const tableName of BACKUP_TABLE_NAMES) {
    if (!Array.isArray(data[tableName])) {
      throw new BackupServiceError(
        `数据库缺少 ${tableName} 表，无法创建完整备份。`,
        "integrity-error",
      );
    }
  }

  if (markAsFullBackup) {
    const existingIndex = data.appSettings.findIndex(
      (row) => isObject(row) && row.key === LAST_BACKUP_SETTING_KEY,
    );
    const existing = existingIndex >= 0 ? data.appSettings[existingIndex] : null;
    const setting: AppSetting = {
      id:
        isObject(existing) && typeof existing.id === "string"
          ? existing.id
          : createId(),
      key: LAST_BACKUP_SETTING_KEY,
      value: timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    if (existingIndex < 0) data.appSettings.push(setting);
    else data.appSettings[existingIndex] = setting;
  }
  return data;
}

async function saveLastBackupAt(
  database: LifeTraceDatabase,
  timestamp: number,
): Promise<void> {
  const existing = await database.appSettings
    .where("key")
    .equals(LAST_BACKUP_SETTING_KEY)
    .first();
  await database.appSettings.put({
    id: existing?.id ?? createId(),
    key: LAST_BACKUP_SETTING_KEY,
    value: timestamp,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  });
}

function validateData(
  source: unknown,
  formatVersion: number,
): BackupData {
  if (!isObject(source)) {
    throw new BackupServiceError(
      "备份中的 data.json 不是有效对象。",
      "invalid-data",
    );
  }
  const allowedNames = new Set<string>(BACKUP_TABLE_NAMES);
  if (Object.keys(source).some((name) => !allowedNames.has(name))) {
    throw new BackupServiceError(
      "备份包含当前应用无法识别的数据表。",
      "invalid-data",
    );
  }
  const data = { ...source } as Record<string, unknown>;
  if (
    formatVersion === 1 &&
    data.annualReportSnapshots === undefined
  ) {
    data.annualReportSnapshots = [];
  }
  for (const tableName of BACKUP_TABLE_NAMES) {
    if (!Array.isArray(data[tableName])) {
      throw new BackupServiceError(
        `备份缺少 ${tableName} 数据或格式不正确。`,
        "invalid-data",
      );
    }
    const seenIds = new Set<string>();
    for (const row of data[tableName]) {
      if (!isObject(row) || typeof row.id !== "string" || !row.id) {
        throw new BackupServiceError(
          `${tableName} 中存在缺少 ID 的记录。`,
          "invalid-data",
        );
      }
      if (seenIds.has(row.id)) {
        throw new BackupServiceError(
          `${tableName} 中存在重复 ID。`,
          "invalid-data",
        );
      }
      seenIds.add(row.id);
      if (
        tableName === "attachments" &&
        (typeof row.fileName !== "string" ||
          typeof row.mimeType !== "string" ||
          typeof row.size !== "number" ||
          !Number.isFinite(row.size) ||
          row.size < 0)
      ) {
        throw new BackupServiceError(
          "备份中的附件元数据无效。",
          "invalid-data",
        );
      }
    }
  }
  return data as BackupData;
}

function safeLegacyPath(path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith("attachments/")) {
    return false;
  }
  const segments = path.split("/");
  return segments.length === 2 && segments[1] !== "." && segments[1] !== "..";
}

function collectAttachmentReferences(data: BackupData): Set<string> {
  const references = new Set<string>();
  const referenceTables: BackupTableName[] = [
    "mediaWorks",
    "mediaActivities",
    "knowledgeRecords",
    "travelRecords",
    "travelVisits",
    "companions",
    "eventOccurrences",
  ];
  for (const tableName of referenceTables) {
    for (const item of data[tableName]) {
      if (!isObject(item)) continue;
      if (typeof item.coverAttachmentId === "string")
        references.add(item.coverAttachmentId);
      if (typeof item.avatarAttachmentId === "string")
        references.add(item.avatarAttachmentId);
      if (Array.isArray(item.attachmentIds)) {
        for (const id of item.attachmentIds) {
          if (typeof id === "string") references.add(id);
        }
      }
    }
  }
  return references;
}

export function createBackupService(database: LifeTraceDatabase) {
  return {
    async getLastBackupAt(): Promise<number | null> {
      const setting = await database.appSettings
        .where("key")
        .equals(LAST_BACKUP_SETTING_KEY)
        .first();
      return typeof setting?.value === "number" ? setting.value : null;
    },

    async createJsonBackup(): Promise<BackupArtifact> {
      const createdAt = Date.now();
      const data = await collectData(database, createdAt, false);
      const manifest = createManifest(data, createdAt, false);
      const payload = JSON.stringify({ manifest, data }, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      return {
        blob,
        fileName: `LifeTrace-Backup-${fileDate(createdAt)}.json`,
        createdAt,
      };
    },

    async createZipBackup(): Promise<BackupArtifact> {
      const createdAt = Date.now();
      const data = await collectData(database, createdAt, true);
      const attachments = data.attachments as Attachment[];
      const blobs = await database.attachmentBlobs.toArray();
      const blobsById = new Map(
        blobs.map((entry) => [entry.attachmentId, entry.blob]),
      );
      if (
        blobsById.size !== attachments.length ||
        attachments.some((attachment) => !blobsById.has(attachment.id))
      ) {
        throw new BackupServiceError(
          "附件元数据与图片文件不一致，请先检查附件管理后再备份。",
          "integrity-error",
        );
      }

      const zip = new JSZip();
      const manifest = createManifest(data, createdAt, true);
      zip.file("manifest.json", JSON.stringify(manifest, null, 2));
      zip.file("data.json", JSON.stringify(data, null, 2));
      for (const attachment of attachments) {
        const blob = blobsById.get(attachment.id);
        if (!blob) {
          throw new BackupServiceError(
            `找不到图片 ${attachment.fileName}，备份已取消。`,
            "missing-attachment",
          );
        }
        zip.file(archivePathFor(attachment), await readBlobAsArrayBuffer(blob));
      }
      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      await saveLastBackupAt(database, createdAt);
      return {
        blob,
        fileName: `LifeTrace-Backup-${fileDate(createdAt)}.zip`,
        createdAt,
      };
    },

    async prepareRestore(file: Blob): Promise<RestorePreview> {
      let zip: JSZip;
      try {
        zip = await JSZip.loadAsync(file);
      } catch {
        throw new BackupServiceError(
          "无法读取该 ZIP 文件，请选择 LifeTrace 完整备份。",
          "invalid-archive",
        );
      }
      const manifestFile = zip.file("manifest.json");
      const dataFile = zip.file("data.json");
      if (!manifestFile || !dataFile) {
        throw new BackupServiceError(
          "备份缺少 manifest.json 或 data.json。",
          "invalid-archive",
        );
      }

      let manifestValue: unknown;
      let dataValue: unknown;
      try {
        [manifestValue, dataValue] = await Promise.all([
          manifestFile.async("string").then((value) => JSON.parse(value)),
          dataFile.async("string").then((value) => JSON.parse(value)),
        ]);
      } catch {
        throw new BackupServiceError(
          "备份清单或数据文件无法解析。",
          "invalid-archive",
        );
      }
      if (!isManifest(manifestValue)) {
        throw new BackupServiceError(
          "备份清单字段不完整或格式错误。",
          "invalid-archive",
        );
      }
      if (manifestValue.formatVersion > CURRENT_BACKUP_FORMAT_VERSION) {
        throw new BackupServiceError(
          "此备份由更新版本的 LifeTrace 创建，请升级应用后再恢复。",
          "future-format",
        );
      }
      if (
        manifestValue.formatVersion < 1 ||
        manifestValue.formatVersion < CURRENT_BACKUP_FORMAT_VERSION - 1
      ) {
        throw new BackupServiceError(
          "此备份格式已过旧，当前应用无法恢复。",
          "unsupported-format",
        );
      }
      if (!manifestValue.attachmentsIncluded) {
        throw new BackupServiceError(
          "此 ZIP 不包含图片文件，请选择完整 ZIP 备份。",
          "invalid-archive",
        );
      }

      const data = validateData(dataValue, manifestValue.formatVersion);
      const attachments = data.attachments as Attachment[];
      if (attachments.length !== manifestValue.attachmentCount) {
        throw new BackupServiceError(
          "清单中的图片数量与数据文件不一致。",
          "integrity-error",
        );
      }

      const attachmentPaths = new Map<string, string>();
      if (manifestValue.formatVersion === 1) {
        const legacyFiles = manifestValue.attachmentFiles;
        if (
          !Array.isArray(legacyFiles) ||
          legacyFiles.length !== attachments.length
        ) {
          throw new BackupServiceError(
            "旧版备份缺少图片路径映射。",
            "invalid-archive",
          );
        }
        const attachmentIds = new Set(attachments.map((item) => item.id));
        const legacyPaths = new Set<string>();
        for (const item of legacyFiles) {
          if (
            !isObject(item) ||
            typeof item.attachmentId !== "string" ||
            !safeLegacyPath(item.path) ||
            !attachmentIds.has(item.attachmentId) ||
            legacyPaths.has(item.path) ||
            attachmentPaths.has(item.attachmentId)
          ) {
            throw new BackupServiceError(
              "旧版备份中的图片路径映射无效。",
              "invalid-archive",
            );
          }
          attachmentPaths.set(item.attachmentId, item.path);
          legacyPaths.add(item.path);
        }
      } else {
        attachments.forEach((attachment) =>
          attachmentPaths.set(attachment.id, archivePathFor(attachment)),
        );
      }

      const expectedPaths = new Set(attachmentPaths.values());
      const actualPaths = Object.entries(zip.files)
        .filter(([path, entry]) => path.startsWith("attachments/") && !entry.dir)
        .map(([path]) => path);
      if (
        actualPaths.length !== attachments.length ||
        actualPaths.some((path) => !expectedPaths.has(path))
      ) {
        throw new BackupServiceError(
          "备份中的图片文件与附件清单不一致。",
          "integrity-error",
        );
      }

      const blobs: AttachmentBlob[] = [];
      for (const attachment of attachments) {
        const path = attachmentPaths.get(attachment.id);
        const zipFile = path ? zip.file(path) : null;
        if (!zipFile || zipFile.dir) {
          throw new BackupServiceError(
            `备份缺少图片 ${attachment.fileName}。`,
            "missing-attachment",
          );
        }
        const bytes = await zipFile.async("uint8array");
        if (bytes.byteLength !== attachment.size) {
          throw new BackupServiceError(
            `图片 ${attachment.fileName} 的大小与元数据不符。`,
            "integrity-error",
          );
        }
        blobs.push({
          attachmentId: attachment.id,
          blob: new Blob([
            Uint8Array.from(bytes).buffer,
          ], { type: attachment.mimeType }),
        });
      }

      const attachmentIds = new Set(attachments.map((item) => item.id));
      for (const id of collectAttachmentReferences(data)) {
        if (!attachmentIds.has(id)) {
          throw new BackupServiceError(
            `记录引用了不存在的图片（${id}），恢复已取消。`,
            "integrity-error",
          );
        }
      }

      const recordCounts = Object.fromEntries(
        Object.entries(data).map(([name, rows]) => [name, rows.length]),
      );
      for (const [tableName, count] of Object.entries(recordCounts)) {
        const reportedCount = manifestValue.recordCounts[tableName];
        if (
          (reportedCount !== undefined && reportedCount !== count) ||
          (manifestValue.formatVersion === CURRENT_BACKUP_FORMAT_VERSION &&
            reportedCount === undefined)
        ) {
          throw new BackupServiceError(
            `清单中的${tableName}数量与数据文件不一致。`,
            "integrity-error",
          );
        }
      }
      return {
        manifest: manifestValue,
        recordCounts,
        attachmentCount: attachments.length,
        data,
        blobs,
      };
    },

    async restore(preview: RestorePreview): Promise<void> {
      await database.transaction("rw", database.tables, async () => {
        const tables = database.tables.filter((table) =>
          BACKUP_TABLE_NAMES.includes(table.name as BackupTableName),
        );
        await Promise.all(tables.map((table) => table.clear()));
        await Promise.all(
          tables.map((table) =>
            table.bulkPut(preview.data[table.name as BackupTableName]),
          ),
        );
        await database.attachmentBlobs.clear();
        await database.attachmentBlobs.bulkPut(preview.blobs);
      });
    },
  };
}
