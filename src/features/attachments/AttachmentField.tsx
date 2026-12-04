import { useEffect, useRef, useState } from "react";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import type { Attachment } from "../../db/models";
import {
  createAttachmentService,
  type AttachmentPurpose,
} from "./attachment-service";
import {
  classifyAttachmentError,
  type DialogFailure,
} from "../feedback/global-state";
import { AttachmentFailureDialog } from "../feedback/AttachmentFailureDialog";

const attachmentService = createAttachmentService(db);

export function AttachmentImage({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const [url, setUrl] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    void attachmentService.getBlob(id).then((blob) => {
      if (!blob) return;
      objectUrl = URL.createObjectURL(blob);
      if (active) setUrl(objectUrl);
      else URL.revokeObjectURL(objectUrl);
    }).catch(() => {
      if (active) setUnavailable(true);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);

  if (unavailable) return <span>图片暂时无法读取</span>;
  return url ? (
    <img className={className} src={url} alt={name} />
  ) : (
    <span aria-hidden="true">🖼️</span>
  );
}

export function AttachmentGallery({ ids }: { ids: string[] }) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.all(
      ids.map(async (id) => {
        const attachment = await db.attachments.get(id);
        return attachment?.deletedAt === null ? attachment : undefined;
      }),
    ).then((items) => {
      if (active) {
        setAttachments(items.filter((item): item is Attachment => !!item));
        setError("");
      }
    }).catch((loadError: unknown) => {
      if (active)
        setError(
          loadError instanceof Error
            ? loadError.message
            : "图片暂时无法读取。",
        );
    });
    return () => {
      active = false;
    };
  }, [ids]);

  if (!attachments.length && !error) return null;
  return (
    <>
      {error && <p className="attachment-error" role="alert">{error}</p>}
      <div className="attachment-gallery">
        {attachments.map((attachment) => (
          <figure key={attachment.id} className="attachment-thumbnail">
            <AttachmentImage id={attachment.id} name={attachment.fileName} />
            <figcaption>{attachment.fileName}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

export function AttachmentField({
  initialIds = [],
  purpose,
  multiple = true,
  inputName = "attachmentIds",
  onChange,
}: {
  initialIds?: string[];
  purpose: AttachmentPurpose;
  multiple?: boolean;
  inputName?: string | null;
  onChange?: (ids: string[]) => void | Promise<void>;
}) {
  const [ids, setIds] = useState(initialIds);
  const [library, setLibrary] = useState<Attachment[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialogFailure, setDialogFailure] = useState<DialogFailure | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showLibrary) return;
    const timer = window.setTimeout(() => {
      void attachmentService
        .list()
        .then(setLibrary)
        .catch((loadError: unknown) =>
          setError(
            loadError instanceof Error
              ? loadError.message
              : "无法读取已有图片。",
          ),
        );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [showLibrary]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    let nextIds = multiple ? [...ids] : [];
    try {
      for (const file of Array.from(files)) {
        if (!multiple && nextIds.length) break;
        const attachment = await attachmentService.create(file, purpose);
        const updatedIds = [...nextIds, attachment.id];
        await onChange?.(updatedIds);
        nextIds = updatedIds;
        setIds(updatedIds);
        setLibrary((current) => [...current, attachment]);
      }
    } catch (uploadError) {
      const failure = classifyAttachmentError(uploadError);
      if (failure.kind === "decode" || failure.kind === "quota") {
        setDialogFailure(failure);
        setError("");
      } else {
        setDialogFailure(null);
        setError(failure.message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const updatedIds = ids.filter((item) => item !== id);
    try {
      await onChange?.(updatedIds);
      setIds(updatedIds);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : emotionalCopy.attachmentLinkRetry,
      );
    }
  }

  async function toggleExisting(id: string, selected: boolean) {
    const nextIds = selected
      ? multiple
        ? [...new Set([...ids, id])]
        : [id]
      : ids.filter((item) => item !== id);
    try {
      await onChange?.(nextIds);
      setIds(nextIds);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : emotionalCopy.attachmentLinkRetry,
      );
    }
  }

  return (
    <div className="attachment-field" role="group" aria-label="图片附件">
      <div className="attachment-gallery">
        {ids.map((id) => (
          <figure className="attachment-thumbnail" key={id}>
            <AttachmentImage id={id} name="已选图片" />
            <button
              type="button"
              className="attachment-remove"
              aria-label="从此记录移除图片"
              onClick={() => void remove(id)}
            >
              移除
            </button>
          </figure>
        ))}
      </div>
      <label className="attachment-pick">
        <span>{busy ? "正在处理图片…" : "添加图片"}</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.heic,.heif"
          multiple={multiple}
          disabled={busy}
          onChange={(event) => {
            void addFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
      </label>
      <button
        className="secondary-button attachment-library-toggle"
        type="button"
        onClick={() => setShowLibrary((current) => !current)}
      >
        {showLibrary ? "收起已有图片" : "选择已有图片"}
      </button>
      {showLibrary && (
        <div className="attachment-library">
          {library.length ? (
            library.map((attachment) => (
              <label className="attachment-library-item" key={attachment.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(attachment.id)}
                  disabled={
                    !multiple &&
                    ids.length > 0 &&
                    !ids.includes(attachment.id)
                  }
                  onChange={(event) =>
                    void toggleExisting(
                      attachment.id,
                      event.currentTarget.checked,
                    )
                  }
                />
                <span className="attachment-library-thumb">
                  <AttachmentImage
                    id={attachment.id}
                    name={attachment.fileName}
                  />
                </span>
                <span>{attachment.fileName}</span>
              </label>
            ))
          ) : (
            <p>还没有可复用的图片。</p>
          )}
        </div>
      )}
      {inputName &&
        ids.map((id) => (
          <input key={id} type="hidden" name={inputName} value={id} />
        ))}
      {error && (
        <p className="attachment-error" role="alert">
          {error}
        </p>
      )}
      {dialogFailure && (
        <AttachmentFailureDialog
          failure={dialogFailure}
          onCancel={() => setDialogFailure(null)}
          onRetry={() => {
            setDialogFailure(null);
            fileInputRef.current?.click();
          }}
        />
      )}
    </div>
  );
}
