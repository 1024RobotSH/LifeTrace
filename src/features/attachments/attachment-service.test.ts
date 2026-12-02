import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LifeTraceDatabase } from "../../db/database";
import type { Attachment } from "../../db/models";
import {
  AttachmentServiceError,
  createAttachmentService,
  getScaledDimensions,
} from "./attachment-service";

let database: LifeTraceDatabase;
let storageDescriptor: PropertyDescriptor | undefined;

beforeEach(async () => {
  storageDescriptor = Object.getOwnPropertyDescriptor(navigator, "storage");
  database = new LifeTraceDatabase(`attachment-test-${crypto.randomUUID()}`);
  await database.open();
});

afterEach(async () => {
  database.close();
  await database.delete();
  if (storageDescriptor) {
    Object.defineProperty(navigator, "storage", storageDescriptor);
  } else {
    Reflect.deleteProperty(navigator, "storage");
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function attachment(id: string): Attachment {
  return {
    id,
    fileName: `${id}.webp`,
    mimeType: "image/webp",
    size: 12,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  };
}

describe("attachment service", () => {
  it("scales images to the purpose edge without enlarging small images", () => {
    expect(getScaledDimensions(4032, 3024, 1600)).toEqual({
      width: 1600,
      height: 1200,
    });
    expect(getScaledDimensions(120, 80, 600)).toEqual({
      width: 120,
      height: 80,
    });
  });

  it("protects shared attachments and deletes only unreferenced blobs", async () => {
    const service = createAttachmentService(database);
    await database.attachments.bulkAdd([attachment("shared"), attachment("orphan")]);
    await database.attachmentBlobs.bulkAdd([
      { attachmentId: "shared", blob: new Blob(["shared"]) },
      { attachmentId: "orphan", blob: new Blob(["orphan"]) },
    ]);
    await database.mediaWorks.add({
      id: "work",
      name: "Test",
      type: "movie",
      coverAttachmentId: "shared",
      tagIds: [],
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    });

    expect((await service.listOrphans()).map((item) => item.id)).toEqual([
      "orphan",
    ]);
    await expect(service.deleteIfUnreferenced("shared")).rejects.toMatchObject({
      code: "still-referenced",
    });
    expect(await service.deleteIfUnreferenced("orphan")).toBe(true);
    expect(await database.attachmentBlobs.get("orphan")).toBeUndefined();
    expect(await database.attachments.get("orphan")).toBeUndefined();
  });

  it("rejects non-image files before touching IndexedDB", async () => {
    const service = createAttachmentService(database);
    const file = new File(["not an image"], "notes.txt", {
      type: "text/plain",
    });

    await expect(service.create(file, "event")).rejects.toMatchObject<
      Partial<AttachmentServiceError>
    >({ code: "invalid-type" });
    expect(await database.attachments.count()).toBe(0);
  });

  it("explains unsupported HEIC decoding and does not create an attachment", async () => {
    class UnreadableImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 0;
      naturalHeight = 0;

      set src(_value: string) {
        this.onerror?.();
      }
    }
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockRejectedValue(new Error("unsupported image")),
    );
    vi.stubGlobal("Image", UnreadableImage);
    const service = createAttachmentService(database);
    const file = new File(["heic"], "camera.heic", { type: "image/heic" });

    await expect(service.create(file, "travel")).rejects.toThrow(
      "这张照片暂时读不出来呢",
    );
    expect(await database.attachments.count()).toBe(0);
  });

  it("pauses image storage when the available browser quota is too small", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue({
        width: 2000,
        height: 1000,
        close: vi.fn(),
      }),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      { drawImage: vi.fn() } as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => callback(new Blob(["compressed"], { type: "image/webp" })),
    );
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: {
        estimate: vi.fn().mockResolvedValue({ usage: 99, quota: 100 }),
        persisted: vi.fn().mockResolvedValue(false),
      },
    });
    const service = createAttachmentService(database);
    const file = new File(["large source"], "trip.png", {
      type: "image/png",
    });

    await expect(service.create(file, "travel")).rejects.toMatchObject({
      code: "quota-exceeded",
    });
    expect(await database.attachments.count()).toBe(0);
    expect(await database.attachmentBlobs.count()).toBe(0);
  });
});
