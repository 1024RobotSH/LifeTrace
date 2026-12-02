import type { LifeTraceDatabase } from "../../db/database";
import type { Attachment, AttachmentBlob } from "../../db/models";
import { createId } from "../../utils/id";

export type AttachmentPurpose = "travel" | "event" | "cover";

export type StorageEstimate = {
  usageBytes: number | null;
  quotaBytes: number | null;
  availableBytes: number | null;
  persistent: boolean | null;
};

export type AttachmentStorageSummary = StorageEstimate & {
  attachmentCount: number;
  attachmentBytes: number;
  orphanCount: number;
};

export class AttachmentServiceError extends Error {
  readonly code:
    | "invalid-type"
    | "too-large"
    | "decode-failed"
    | "quota-exceeded"
    | "still-referenced"
    | "not-found";

  constructor(
    message: string,
    code: AttachmentServiceError["code"],
  ) {
    super(message);
    this.name = "AttachmentServiceError";
    this.code = code;
  }
}

const MAX_FILE_BYTES = 40 * 1024 * 1024;
const MAX_EDGE_BY_PURPOSE: Record<AttachmentPurpose, number> = {
  travel: 1600,
  event: 1200,
  cover: 600,
};
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/avif",
  "image/bmp",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export function getScaledDimensions(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

type ReferencedRecords = {
  coverAttachmentId?: string;
  avatarAttachmentId?: string;
  attachmentIds?: string[];
};

function isHeic(file: File): boolean {
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.(heic|heif)$/i.test(file.name)
  );
}

function isAcceptedImage(file: File): boolean {
  if (ACCEPTED_IMAGE_TYPES.has(file.type.toLowerCase()) || isHeic(file)) {
    return true;
  }
  return /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
}

function decodeFailure(file: File): AttachmentServiceError {
  return new AttachmentServiceError(
    isHeic(file)
      ? "这张照片暂时读不出来呢 🥲，可以在 iPhone 设置里把相机格式改成“兼容性最佳”，或转成 JPEG 再试试～"
      : "无法读取这张图片，请尝试使用 JPEG、PNG 或 WebP 格式。",
    "decode-failed",
  );
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image decoding failed."));
    };
    image.src = url;
  });
}

async function compressImage(
  file: File,
  maxEdge: number,
): Promise<Blob> {
  let source: ImageBitmap | HTMLImageElement;
  try {
    source =
      typeof createImageBitmap === "function"
        ? await createImageBitmap(file)
        : await loadImageElement(file);
  } catch {
    try {
      source = await loadImageElement(file);
    } catch {
      throw decodeFailure(file);
    }
  }

  const width =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const height =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!width || !height) {
    if ("close" in source) source.close();
    throw decodeFailure(file);
  }

  const dimensions = getScaledDimensions(width, height, maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const context = canvas.getContext("2d");
  if (!context) {
    if ("close" in source) source.close();
    throw new AttachmentServiceError(
      "当前浏览器无法处理图片，请更新浏览器后重试。",
      "decode-failed",
    );
  }

  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(decodeFailure(file));
      },
      "image/webp",
      0.82,
    );
  });
}

function isQuotaExceeded(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

async function getReferencedAttachmentIds(
  database: LifeTraceDatabase,
): Promise<Set<string>> {
  const [
    works,
    activities,
    knowledge,
    travelRecords,
    travelVisits,
    companions,
    eventOccurrences,
  ] = await Promise.all([
    database.mediaWorks.toArray(),
    database.mediaActivities.toArray(),
    database.knowledgeRecords.toArray(),
    database.travelRecords.toArray(),
    database.travelVisits.toArray(),
    database.companions.toArray(),
    database.eventOccurrences.toArray(),
  ]);
  const referenced = new Set<string>();
  const addRecordReferences = (record: ReferencedRecords) => {
    if (record.coverAttachmentId) referenced.add(record.coverAttachmentId);
    if (record.avatarAttachmentId) referenced.add(record.avatarAttachmentId);
    record.attachmentIds?.forEach((id) => referenced.add(id));
  };
  [
    ...works,
    ...activities,
    ...knowledge,
    ...travelRecords,
    ...travelVisits,
    ...companions,
    ...eventOccurrences,
  ].forEach(addRecordReferences);
  return referenced;
}

export function createAttachmentService(database: LifeTraceDatabase) {
  return {
    async create(file: File, purpose: AttachmentPurpose): Promise<Attachment> {
      if (!isAcceptedImage(file)) {
        throw new AttachmentServiceError(
          "请选择 JPEG、PNG、WebP 或 HEIC 图片。",
          "invalid-type",
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        throw new AttachmentServiceError(
          "图片超过 40 MB，请先缩小图片后再试。",
          "too-large",
        );
      }

      const blob = await compressImage(file, MAX_EDGE_BY_PURPOSE[purpose]);
      const storage = await this.getStorageEstimate();
      if (
        storage.availableBytes !== null &&
        storage.availableBytes < blob.size
      ) {
        throw new AttachmentServiceError(
          "可用空间不足，图片暂未保存；文字记录仍可单独保存。请先备份并清理存储空间。",
          "quota-exceeded",
        );
      }

      const timestamp = Date.now();
      const attachment: Attachment = {
        id: createId(),
        fileName: file.name,
        mimeType: blob.type || "image/webp",
        size: blob.size,
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
      };
      const attachmentBlob: AttachmentBlob = {
        attachmentId: attachment.id,
        blob,
      };
      try {
        await database.transaction(
          "rw",
          database.attachments,
          database.attachmentBlobs,
          async () => {
            await database.attachments.add(attachment);
            await database.attachmentBlobs.add(attachmentBlob);
          },
        );
      } catch (error) {
        if (isQuotaExceeded(error)) {
          throw new AttachmentServiceError(
            "可用空间不足，图片暂未保存；文字记录仍可单独保存。请先备份并清理存储空间。",
            "quota-exceeded",
          );
        }
        throw error;
      }
      return attachment;
    },

    async getBlob(id: string): Promise<Blob | undefined> {
      return (await database.attachmentBlobs.get(id))?.blob;
    },

    async list(): Promise<Attachment[]> {
      return (await database.attachments.toArray()).filter(
        (attachment) => attachment.deletedAt === null,
      );
    },

    async listOrphans(): Promise<Attachment[]> {
      const [attachments, references] = await Promise.all([
        this.list(),
        getReferencedAttachmentIds(database),
      ]);
      return attachments.filter((attachment) => !references.has(attachment.id));
    },

    async deleteIfUnreferenced(id: string): Promise<boolean> {
      return database.transaction(
        "rw",
        database.tables,
        async () => {
          const references = await getReferencedAttachmentIds(database);
          if (references.has(id)) {
            throw new AttachmentServiceError(
              "这张图片仍被档案引用，不能删除。",
              "still-referenced",
            );
          }
          const [metadata, blob] = await Promise.all([
            database.attachments.get(id),
            database.attachmentBlobs.get(id),
          ]);
          if (!metadata && !blob) return false;
          await Promise.all([
            database.attachments.delete(id),
            database.attachmentBlobs.delete(id),
          ]);
          return true;
        },
      );
    },

    async getStorageEstimate(): Promise<StorageEstimate> {
      if (
        typeof navigator === "undefined" ||
        !navigator.storage ||
        typeof navigator.storage.estimate !== "function"
      ) {
        return {
          usageBytes: null,
          quotaBytes: null,
          availableBytes: null,
          persistent: null,
        };
      }
      const [estimate, persistent] = await Promise.all([
        navigator.storage.estimate(),
        typeof navigator.storage.persisted === "function"
          ? navigator.storage.persisted().catch(() => null)
          : Promise.resolve(null),
      ]);
      const usageBytes = estimate.usage ?? null;
      const quotaBytes = estimate.quota ?? null;
      return {
        usageBytes,
        quotaBytes,
        availableBytes:
          usageBytes !== null && quotaBytes !== null
            ? Math.max(0, quotaBytes - usageBytes)
            : null,
        persistent,
      };
    },

    async getStorageSummary(): Promise<AttachmentStorageSummary> {
      const [attachments, references, estimate] = await Promise.all([
        this.list(),
        getReferencedAttachmentIds(database),
        this.getStorageEstimate(),
      ]);
      return {
        ...estimate,
        attachmentCount: attachments.length,
        attachmentBytes: attachments.reduce(
          (sum, attachment) => sum + attachment.size,
          0,
        ),
        orphanCount: attachments.filter(
          (attachment) => !references.has(attachment.id),
        ).length,
      };
    },

    async requestPersistentStorage(): Promise<boolean | null> {
      if (
        typeof navigator === "undefined" ||
        !navigator.storage ||
        typeof navigator.storage.persisted !== "function" ||
        typeof navigator.storage.persist !== "function"
      ) {
        return null;
      }
      if (await navigator.storage.persisted()) return true;
      return navigator.storage.persist();
    },
  };
}
