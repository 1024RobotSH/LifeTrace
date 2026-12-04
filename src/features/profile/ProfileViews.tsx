import { useRef, useState, type FormEvent } from "react";
import { Illustration } from "../../components/delight/Illustration";
import type { RestorePreview } from "../backup/backup-service";
import { ProfileSheet, SheetNotice } from "./ProfileSheet";
import {
  addDomain,
  defaultDomains,
  deleteDomain,
  errorMessage,
  prepareRestore,
  requestPersistentStorage,
  saveReminderPreferences,
  STORAGE_WARNING_BYTES,
  type ProfileData,
} from "./profile-data";
import {
  backupProgressText,
  clearDataConfirmText,
  DEFAULT_REMINDER_PREFERENCES,
  formatBytes,
  formatFullDate,
  formatShortDate,
  jsonExportHint,
  persistentText,
  PROFILE_SCREEN_TITLES,
  storageRows,
  type ReminderPreferences,
} from "./profile-view";

type ViewProps = {
  data: ProfileData;
  onBack: () => void;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  reload: () => Promise<void>;
};

export function BackupView({
  data,
  onBack,
  onBackup,
  busy,
}: ViewProps & { onBackup: () => void }) {
  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.backup} onBack={onBack}>
      <div className="profile-sheet-block">
        <p className="profile-sheet-hint">
          🕐 上次备份：{formatShortDate(data.lastBackupAt)}
        </p>
        <strong className="profile-sheet-lead">ZIP 完整备份 · 含图片</strong>
      </div>
      <div className="blk">
        <span>备份内容</span>
      </div>
      <div className="kv-list">
        <div className="kv">
          <span className="k">业务数据</span>
          <span className="v">{data.recordCount} 条记录</span>
        </div>
        <div className="kv">
          <span className="k">图片附件</span>
          <span className="v">
            {data.summary?.attachmentCount ?? 0} 张 · 含在 ZIP 内
          </span>
        </div>
        <div className="kv">
          <span className="k">格式版本</span>
          <span className="v">formatVersion 2</span>
        </div>
      </div>
      <p className="profile-sheet-hint">
        建议每 30 天备份一次；长期未备份时会在首页提醒 🔔
      </p>
      <button className="save-btn" type="button" disabled={busy} onClick={onBackup}>
        立即备份
      </button>
    </ProfileSheet>
  );
}

export function BackupProgressView({
  percent,
  recordCount,
  attachmentCount,
  done,
  onBack,
}: {
  percent: number;
  recordCount: number;
  attachmentCount: number;
  done: boolean;
  onBack: () => void;
}) {
  return (
    <ProfileSheet
      title={done ? "备份完成 ✅" : "正在备份 ⏳"}
      onBack={onBack}
    >
      <div className="backup-progress">
        <strong className="backup-progress-pct">{percent}%</strong>
        <p>{backupProgressText(percent)}</p>
        <div
          className="backup-progress-bar"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="blk">
        <span>进度明细</span>
      </div>
      <div className="kv-list">
        <div className="kv">
          <span className="k">业务数据</span>
          <span className="v">{done ? "✅ 已完成" : "⏳ 处理中"}</span>
        </div>
        <div className="kv">
          <span className="k">记录数</span>
          <span className="v">{recordCount} 条</span>
        </div>
        <div className="kv">
          <span className="k">图片附件</span>
          <span className="v">
            {done ? `✅ ${attachmentCount} 张` : `⏳ 0/${attachmentCount}`}
          </span>
        </div>
        <div className="kv">
          <span className="k">写入 ZIP</span>
          <span className="v">{done ? "✅ 已完成" : "等待中"}</span>
        </div>
      </div>
    </ProfileSheet>
  );
}

export function RestoreView({
  data,
  onBack,
  onNotice,
  onError,
  busy,
  setBusy,
  onConfirm,
  onPreview,
  preview,
}: ViewProps & {
  preview: RestorePreview | undefined;
  onPreview: (preview: RestorePreview) => void;
  onConfirm: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  async function selectFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    onError("");
    try {
      onPreview(await prepareRestore(file));
    } catch (error) {
      onError(errorMessage(error, "备份文件读取失败。"));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.restore} onBack={onBack}>
      <div className="profile-sheet-block">
        <button
          className="secondary-button"
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          选择 ZIP 恢复
        </button>
        <input
          ref={inputRef}
          className="storage-file-input"
          type="file"
          accept=".zip,application/zip"
          aria-label="选择 ZIP 备份文件"
          onChange={(event) => void selectFile(event.currentTarget.files?.[0])}
        />
        <p className="profile-sheet-hint">
          恢复将覆盖当前全部数据，此操作不可撤销。建议先做一次完整备份 💾
        </p>
      </div>
      {preview && (
        <div className="restore-preview">
          <h3>备份内容确认</h3>
          <p>
            格式 v{preview.manifest.formatVersion} · 应用 v
            {preview.manifest.appVersion} ·{" "}
            {formatFullDate(Date.parse(preview.manifest.createdAt))}
          </p>
          <p>图片：{preview.attachmentCount} 张</p>
          <div className="kv-list">
            {Object.entries(preview.recordCounts)
              .filter(([name, count]) => name !== "appSettings" && count > 0)
              .map(([name, count]) => (
                <div className="kv" key={name}>
                  <span className="k">{name}</span>
                  <span className="v">{count}</span>
                </div>
              ))}
          </div>
          <button
            className="danger-button"
            type="button"
            disabled={busy}
            onClick={onConfirm}
          >
            选择此备份并恢复
          </button>
          <button className="text-button" type="button" onClick={onBack}>
            取消
          </button>
        </div>
      )}
      <SheetNotice message={data.lastBackupAt === null ? "当前还没有任何备份记录。" : ""} />
      {onNotice ? null : null}
    </ProfileSheet>
  );
}

export function JsonExportView({
  data,
  onBack,
  onRequest,
}: ViewProps & { onRequest: () => void }) {
  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.json} onBack={onBack}>
      <div className="blk">
        <span>导出范围</span>
      </div>
      <div className="kv-list">
        <div className="kv">
          <span className="k">✅ 业务数据</span>
          <span className="v">作品 / 行为 / 知识 / 旅行 / 事件 / 目标</span>
        </div>
        <div className="kv">
          <span className="k">🚫 图片附件</span>
          <span className="v">仅元数据</span>
        </div>
      </div>
      <p className="profile-sheet-hint">{jsonExportHint()}</p>
      <p className="profile-sheet-hint">
        文件名：时迹数据-{new Date().toISOString().slice(0, 10)}.json
      </p>
      <button className="save-btn" type="button" onClick={onRequest}>
        导出 JSON 文件
      </button>
      <SheetNotice
        message={
          data.summary?.attachmentCount
            ? `完整图片备份请使用「数据备份」（ZIP）。`
            : ""
        }
      />
    </ProfileSheet>
  );
}

export function StorageView({
  data,
  onBack,
  onNotice,
  onError,
  busy,
  setBusy,
  reload,
  onAttachments,
}: ViewProps & { onAttachments: () => void }) {
  async function requestPersistence() {
    setBusy(true);
    onError("");
    try {
      const result = await requestPersistentStorage();
      onNotice(
        result === null
          ? "当前浏览器不支持申请持久化存储。"
          : result
            ? "浏览器已允许持久化存储；仍建议定期备份。"
            : "浏览器未授予持久化存储；请定期导出备份。",
      );
      await reload();
    } catch (error) {
      onError(errorMessage(error, "存储申请失败。"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.storage} onBack={onBack}>
      <div className="profile-sheet-block">
        <strong className="profile-sheet-lead">
          💽 已用空间 {formatBytes(data.summary?.usageBytes ?? null)}
        </strong>
        <p className="profile-sheet-hint">
          {data.summary?.attachmentCount ?? 0} 张图片 · 已压缩 WebP ·{" "}
          {data.summary?.availableBytes === null
            ? "配额未知"
            : (data.summary?.availableBytes ?? 0) < STORAGE_WARNING_BYTES
              ? "配额偏紧"
              : "配额充足 ✅"}
        </p>
      </div>
      <div className="blk">
        <span>存储明细</span>
      </div>
      <div className="kv-list">
        {data.summary
          ? storageRows(data.summary).map(([label, value]) => (
              <div className="kv" key={label}>
                <span className="k">{label}</span>
                <span className="v">{value}</span>
              </div>
            ))
          : null}
      </div>
      <p className="profile-sheet-hint">
        ⚠️ 配额不足时会先保存文字、暂停图片上传，并提示尽快备份 💾
      </p>
      <button
        className="secondary-button"
        type="button"
        disabled={busy}
        onClick={() => void requestPersistence()}
      >
        申请持久化存储 · {persistentText(data.summary?.persistent ?? null)}
      </button>
      <button className="save-btn" type="button" onClick={onAttachments}>
        🖼️ 前往附件管理
      </button>
    </ProfileSheet>
  );
}

export function AttachmentView({
  data,
  onBack,
  onClean,
  busy,
}: ViewProps & { onClean: (ids: string[]) => void }) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const orphanCount = data.orphanIds.size;
  const allSelected = orphanCount > 0 && selectedIds.size === orphanCount;

  function toggle(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <ProfileSheet
      title={PROFILE_SCREEN_TITLES.attachments}
      onBack={onBack}
      action={
        <button
          className="sub-header-act"
          type="button"
          disabled={busy || orphanCount === 0}
          onClick={() =>
            setSelectedIds(
              allSelected ? new Set() : new Set(data.orphanIds),
            )
          }
        >
          {allSelected ? "取消全选" : "全选"}
        </button>
      }
    >
      {orphanCount > 0 ? (
        <p className="warn-box">
          ⚠️ 检测到 {orphanCount} 张孤立图片（未被任何记录引用），可安全清理。
        </p>
      ) : (
        <p className="profile-sheet-hint">没有待清理的孤立图片 ✨</p>
      )}
      <div className="blk">
        <span>孤立附件 · {orphanCount} 张</span>
        {selectedIds.size > 0 ? <span>已选 {selectedIds.size} 张</span> : null}
      </div>
      <div className="photo-grid attachment-photo-grid">
        {data.attachments
          .filter((item) => data.orphanIds.has(item.id))
          .map((item) => (
            <button
              key={item.id}
              type="button"
              className={`attachment-photo-cell${selectedIds.has(item.id) ? " is-selected" : ""}`}
              aria-label={`选择图片 ${item.fileName}`}
              aria-pressed={selectedIds.has(item.id)}
              disabled={busy}
              onClick={() => toggle(item.id)}
            >
              {selectedIds.has(item.id) ? "✓" : "🖼️"}
            </button>
          ))}
        {orphanCount === 0 ? (
          <span className="attachment-photo-cell empty" aria-hidden="true">
            ＋
          </span>
        ) : null}
      </div>
      <div className="blk">
        <span>引用中的附件 · {data.attachments.length - orphanCount} 张</span>
      </div>
      <div className="photo-grid attachment-photo-grid">
        {data.attachments
          .filter((item) => !data.orphanIds.has(item.id))
          .map((item) => (
            <span key={item.id} className="attachment-photo-cell" aria-label={item.fileName}>
              📷
            </span>
          ))}
      </div>
      <button
        className="save-btn attachment-clean-button"
        type="button"
        disabled={busy || selectedIds.size === 0}
        onClick={() => onClean([...selectedIds])}
      >
        🧹 清理孤立附件{selectedIds.size ? ` · ${selectedIds.size} 张` : ""}
      </button>
      <p className="profile-sheet-hint">
        删除前会全量扫描引用，确认无其他记录使用才真正移除 🔗
      </p>
    </ProfileSheet>
  );
}

export function DomainView({
  data,
  onBack,
  onNotice,
  onError,
  busy,
  setBusy,
  reload,
}: ViewProps) {
  const [value, setValue] = useState("");
  const defaults = defaultDomains();
  const custom = data.domains.filter((domain) => !defaults.includes(domain));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = value.trim();
    if (!name) return;
    setBusy(true);
    onError("");
    try {
      await addDomain(name);
      setValue("");
      onNotice("自定义领域已保存，可在学习记录中选择。");
      await reload();
    } catch (error) {
      onError(errorMessage(error, "这个领域没能加上呢，再试一次吧～"));
    } finally {
      setBusy(false);
    }
  }

  async function remove(domain: string) {
    setBusy(true);
    onError("");
    try {
      await deleteDomain(domain);
      onNotice(`自定义领域「${domain}」已删除。`);
      await reload();
    } catch (error) {
      onError(errorMessage(error, "这个领域没能删除呢，再试一次吧～"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.domains} onBack={onBack}>
      <div className="blk">
        <span>默认领域（不可删）</span>
      </div>
      <div className="domain-chip-list">
        {defaults.map((domain) => (
          <span key={domain} className="badge">
            {domain}
          </span>
        ))}
      </div>
      <div className="blk">
        <span>自定义领域</span>
      </div>
      <div className="domain-chip-list">
        {custom.length ? (
          custom.map((domain) => (
            <button
              key={domain}
              type="button"
              className="tag-del"
              aria-label={`删除自定义领域 ${domain}`}
              disabled={busy}
              onClick={() => void remove(domain)}
            >
              {domain} <span aria-hidden="true">✕</span>
            </button>
          ))
        ) : (
          <span className="profile-sheet-hint">还没有自定义领域。</span>
        )}
      </div>
      <form className="form" onSubmit={(event) => void submit(event)}>
        <div className="field">
          <label htmlFor="profile-new-domain">添加新领域</label>
          <input
            id="profile-new-domain"
            value={value}
            placeholder="输入领域名称…"
            onChange={(event) => setValue(event.currentTarget.value)}
          />
        </div>
        <button className="save-btn" type="submit" disabled={busy}>
          ＋ 添加领域
        </button>
      </form>
      <p className="profile-sheet-hint">
        年度「领域分布」直接按此字段分组，避免同义词分裂 📊
      </p>
    </ProfileSheet>
  );
}

export function ReminderView({
  data,
  onBack,
  onNotice,
  onError,
  busy,
  setBusy,
  reload,
}: ViewProps) {
  const [prefs, setPrefs] = useState<ReminderPreferences>(
    data.preferences ?? DEFAULT_REMINDER_PREFERENCES,
  );

  function patch(next: Partial<ReminderPreferences>) {
    setPrefs((current) => ({ ...current, ...next }));
  }

  async function save() {
    setBusy(true);
    onError("");
    try {
      await saveReminderPreferences(prefs);
      onNotice("提醒偏好已保存，仅在当前应用内生效。");
      await reload();
    } catch (error) {
      onError(errorMessage(error, "提醒偏好保存失败。"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.reminder} onBack={onBack}>
      <div className="blk">
        <span>应用内提醒</span>
      </div>
      <label className="sel-row">
        <span>
          <strong>显示到期提醒</strong>
          <small>在总览页卡片上标记「即将到期」</small>
        </span>
        <input
          className="switch"
          type="checkbox"
          checked={prefs.showDue}
          onChange={(event) => patch({ showDue: event.currentTarget.checked })}
        />
      </label>
      <label className="sel-row">
        <span>
          <strong>显示逾期提醒</strong>
          <small>在事件页显示「已逾期 N 天」</small>
        </span>
        <input
          className="switch"
          type="checkbox"
          checked={prefs.showOverdue}
          onChange={(event) =>
            patch({ showOverdue: event.currentTarget.checked })
          }
        />
      </label>
      <div className="blk">
        <span>默认阈值</span>
      </div>
      <label className="sel-row">
        <span>关键事件提前提醒</span>
        <select
          value={prefs.leadDays}
          onChange={(event) => patch({ leadDays: Number(event.target.value) })}
        >
          {[0, 1, 3, 7, 14].map((days) => (
            <option key={days} value={days}>
              {days} 天
            </option>
          ))}
        </select>
      </label>
      <label className="sel-row">
        <span>备份提醒间隔</span>
        <select
          value={prefs.backupIntervalDays}
          onChange={(event) =>
            patch({ backupIntervalDays: Number(event.target.value) })
          }
        >
          {[7, 15, 30, 60].map((days) => (
            <option key={days} value={days}>
              {days} 天
            </option>
          ))}
        </select>
      </label>
      <p className="profile-sheet-hint">
        🔒 第一阶段仅应用内提醒，不申请系统通知权限。
      </p>
      <button className="save-btn" type="button" disabled={busy} onClick={() => void save()}>
        保存提醒偏好
      </button>
    </ProfileSheet>
  );
}

export function AboutView({ onBack, version }: { onBack: () => void; version: string }) {
  return (
    <ProfileSheet title={PROFILE_SCREEN_TITLES.about} onBack={onBack}>
      <div className="profile-sheet-about">
        <Illustration variant="mascot" size="sm" float />
        <h3>时迹 LifeTrace</h3>
        <p>v{version} · 本地优先的生活档案</p>
        <p>🌈 记录生活的点滴，留下时间的轨迹。</p>
        <p>🔒 所有数据保存在你的设备本地，不上传云端、无需账号登录。</p>
        <p>💾 请定期通过「数据备份」导出 ZIP，避免清除浏览器数据造成丢失。</p>
        <p>🎨 视觉与文案遵循 DESIGN.md 与 PRD V3.0 规范。</p>
        <p className="profile-sheet-hint">单用户 · 本地存储 · 零外部服务费用 ✨</p>
      </div>
    </ProfileSheet>
  );
}

export function ClearDataConfirmBody({
  recordCount,
  attachmentCount,
}: {
  recordCount: number;
  attachmentCount: number;
}) {
  return <>{clearDataConfirmText(recordCount, attachmentCount)}</>;
}
