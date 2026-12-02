import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState } from "../../components/delight/EmptyState";
import { Illustration } from "../../components/delight/Illustration";
import { DelightToast } from "../../components/delight/DelightToast";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import type { Attachment } from "../../db/models";
import { AttachmentGallery } from "../attachments/AttachmentField";
import {
  BackupServiceError,
  createBackupService,
  type BackupArtifact,
  type RestorePreview,
} from "./backup-service";
import {
  AttachmentServiceError,
  createAttachmentService,
  type AttachmentStorageSummary,
} from "../attachments/attachment-service";

const backupService = createBackupService(db);
const attachmentService = createAttachmentService(db);
const STORAGE_WARNING_BYTES = 100 * 1024 * 1024;
const recordLabels: Record<string, string> = {
  mediaWorks: "作品",
  mediaActivities: "影音行为",
  knowledgeRecords: "学习记录",
  travelRecords: "旅行",
  cities: "城市",
  places: "景点",
  travelVisits: "到访记录",
  companions: "同行人",
  eventDefinitions: "事件定义",
  eventOccurrences: "事件发生记录",
  annualGoals: "年度目标",
  annualReflections: "年度总结",
  annualReportSnapshots: "报告快照",
  tags: "标签",
  attachments: "附件",
  appSettings: "设置",
};

function message(error: unknown): string {
  if (
    error instanceof BackupServiceError ||
    error instanceof AttachmentServiceError
  ) {
    return error.message;
  }
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "浏览器未提供";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp: number | null): string {
  if (timestamp === null) return "还没有备份";
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

function download(artifact: BackupArtifact): void {
  const url = URL.createObjectURL(artifact.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = artifact.fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function StorageBackupPanel() {
  const [summary, setSummary] = useState<AttachmentStorageSummary>();
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [orphanIds, setOrphanIds] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<RestorePreview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const restoreInput = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    const [nextSummary, nextBackupAt, nextAttachments, orphans] =
      await Promise.all([
        attachmentService.getStorageSummary(),
        backupService.getLastBackupAt(),
        attachmentService.list(),
        attachmentService.listOrphans(),
      ]);
    setSummary(nextSummary);
    setLastBackupAt(nextBackupAt);
    setAttachments(nextAttachments);
    setOrphanIds(new Set(orphans.map((item) => item.id)));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(
      () => void reload().catch((loadError: unknown) => setError(message(loadError))),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [reload]);

  async function exportBackup(kind: "json" | "zip") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (
        kind === "json" &&
        !window.confirm(
          "JSON 备份只包含结构化数据和附件信息，不包含图片二进制文件。继续导出吗？",
        )
      ) {
        return;
      }
      const artifact =
        kind === "zip"
          ? await backupService.createZipBackup()
          : await backupService.createJsonBackup();
      download(artifact);
      setNotice(
        kind === "zip" ? "完整备份已准备好并下载。💾" : "JSON 数据备份已下载。",
      );
      await reload();
    } catch (exportError) {
      setError(message(exportError));
    } finally {
      setBusy(false);
    }
  }

  async function selectRestoreFile(file: File | undefined) {
    setPreview(undefined);
    setError("");
    if (!file) return;
    setBusy(true);
    try {
      setPreview(await backupService.prepareRestore(file));
    } catch (restoreError) {
      setError(message(restoreError));
    } finally {
      setBusy(false);
      if (restoreInput.current) restoreInput.current.value = "";
    }
  }

  async function restoreBackup() {
    if (!preview) return;
    if (!window.confirm(emotionalCopy.restoreConfirm)) return;
    setBusy(true);
    setError("");
    try {
      await backupService.restore(preview);
      window.location.reload();
    } catch (restoreError) {
      setError(message(restoreError));
      setBusy(false);
    }
  }

  async function requestPersistence() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await attachmentService.requestPersistentStorage();
      setNotice(
        result === null
          ? "当前浏览器不支持申请持久化存储。"
          : result
            ? "浏览器已允许持久化存储；这仍不能替代定期备份。"
            : "浏览器未授予持久化存储；请定期导出备份保护数据。",
      );
      await reload();
    } catch (storageError) {
      setError(message(storageError));
    } finally {
      setBusy(false);
    }
  }

  async function cleanOrphan(attachment: Attachment) {
    if (
      !window.confirm(
        `清理未被档案引用的图片「${attachment.fileName}」？此操作无法撤销。`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await attachmentService.deleteIfUnreferenced(attachment.id);
      setNotice("未被引用的图片已清理。");
      await reload();
    } catch (cleanupError) {
      setError(message(cleanupError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="storage-backup-panel" aria-labelledby="storage-title">
      <h2 id="storage-title">数据与存储</h2>
      {error && (
        <p className="storage-message error" role="alert">
          {error}
        </p>
      )}
      <DelightToast message={notice} onDone={() => setNotice("")} />

      <section className="storage-card" aria-labelledby="backup-title">
        <h3 id="backup-title">数据备份与恢复</h3>
        <p>上次完整备份：{formatDate(lastBackupAt)}</p>
        <div className="storage-actions">
          <button
            className="primary-button"
            type="button"
            disabled={busy}
            onClick={() => void exportBackup("zip")}
          >
            立即完整备份（ZIP）
          </button>
          <button
            className="secondary-button"
            type="button"
            disabled={busy}
            onClick={() => void exportBackup("json")}
          >
            导出 JSON
          </button>
          <button
            className="secondary-button"
            type="button"
            disabled={busy}
            onClick={() => restoreInput.current?.click()}
          >
            选择 ZIP 恢复
          </button>
          <input
            ref={restoreInput}
            className="storage-file-input"
            type="file"
            accept=".zip,application/zip"
            onChange={(event) =>
              void selectRestoreFile(event.currentTarget.files?.[0])
            }
          />
        </div>
        <p className="storage-hint">
          JSON 不含图片文件；ZIP 包含完整记录与图片。所有数据仅在本机处理，不会上传。
        </p>
        {preview && (
          <div className="restore-preview">
            <h4>备份内容确认</h4>
            <p>
              格式 v{preview.manifest.formatVersion} · 应用 v
              {preview.manifest.appVersion} ·{" "}
              {formatDate(Date.parse(preview.manifest.createdAt))}
            </p>
            <p>图片：{preview.attachmentCount} 张</p>
            <ul>
              {Object.entries(preview.recordCounts)
                .filter(([name, count]) => name !== "appSettings" && count > 0)
                .map(([name, count]) => (
                  <li key={name}>
                    {recordLabels[name] ?? name}：{count}
                  </li>
                ))}
            </ul>
            <p className="storage-warning">{emotionalCopy.restoreConfirm}</p>
            <button
              className="danger-button"
              type="button"
              disabled={busy}
              onClick={() => void restoreBackup()}
            >
              确认覆盖恢复
            </button>
            <button
              className="text-button"
              type="button"
              onClick={() => setPreview(undefined)}
            >
              取消
            </button>
          </div>
        )}
      </section>

      <section className="storage-card" aria-labelledby="space-title">
        <h3 id="space-title">存储空间</h3>
        {summary ? (
          <dl className="storage-stat-list">
            <div>
              <dt>图片数量</dt>
              <dd>{summary.attachmentCount}</dd>
            </div>
            <div>
              <dt>图片占用</dt>
              <dd>{formatBytes(summary.attachmentBytes)}</dd>
            </div>
            <div>
              <dt>浏览器已用</dt>
              <dd>{formatBytes(summary.usageBytes)}</dd>
            </div>
            <div>
              <dt>浏览器配额</dt>
              <dd>{formatBytes(summary.quotaBytes)}</dd>
            </div>
            <div>
              <dt>可用空间</dt>
              <dd>{formatBytes(summary.availableBytes)}</dd>
            </div>
            <div>
              <dt>持久化保护</dt>
              <dd>
                {summary.persistent === null
                  ? "浏览器未提供"
                  : summary.persistent
                    ? "已允许"
                    : "未允许"}
              </dd>
            </div>
          </dl>
        ) : (
          <p>正在读取存储信息…</p>
        )}
        {summary &&
          (summary.persistent === false ||
            (summary.availableBytes !== null &&
              summary.availableBytes < STORAGE_WARNING_BYTES)) && (
            <p className="storage-warning">
              <Illustration variant="storage-low" size="sm" float />
              <span>{emotionalCopy.storageLow}</span>
            </p>
          )}
        <p className="storage-hint">
          持久化申请不保证成功，建议仍定期备份。空间不足时文字记录仍可保存，图片会暂缓加入。
        </p>
        <button
          className="secondary-button"
          type="button"
          disabled={busy}
          onClick={() => void requestPersistence()}
        >
          申请持久化存储
        </button>
      </section>

      <section className="storage-card" aria-labelledby="attachments-title">
        <h3 id="attachments-title">附件管理</h3>
        <p>
          {summary?.orphanCount ?? 0} 张图片未被现有档案引用；共享图片会在所有记录解除引用后才可清理。
        </p>
        {attachments.length ? (
          <div className="attachment-manager-list">
            {attachments.map((attachment) => (
              <article className="attachment-manager-item" key={attachment.id}>
                <AttachmentGallery ids={[attachment.id]} />
                <div>
                  <strong>{attachment.fileName}</strong>
                  <span>{formatBytes(attachment.size)}</span>
                  <span>
                    {orphanIds.has(attachment.id) ? "未被引用" : "已关联"}
                  </span>
                </div>
                {orphanIds.has(attachment.id) && (
                  <button
                    className="text-button danger"
                    type="button"
                    disabled={busy}
                    onClick={() => void cleanOrphan(attachment)}
                  >
                    清理
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            variant="backup-success"
            size="sm"
            title="没有需要清理的图片附件"
            description="一切都井井有条，继续保持呀。"
          />
        )}
      </section>
    </section>
  );
}
