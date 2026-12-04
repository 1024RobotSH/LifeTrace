import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { DelightToast } from "../../components/delight/DelightToast";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type { EntityBase } from "../../db/models";
import type { RestorePreview } from "../backup/backup-service";
import {
  errorMessage,
  clearAllData,
  createBackup,
  defaultPreferences,
  downloadBackup,
  loadProfileData,
  restoreBackup,
  deleteOrphan,
  type ProfileData,
} from "./profile-data";
import { ProfileConfirmDialog } from "./ProfileConfirmDialog";
import { PROFILE_SETTING_GROUPS, type ProfileSettingKey } from "./profile-view";
import {
  AboutView,
  AttachmentView,
  BackupProgressView,
  BackupView,
  ClearDataConfirmBody,
  DomainView,
  JsonExportView,
  ReminderView,
  RestoreView,
  StorageView,
} from "./ProfileViews";
import { useProfileStack } from "./useProfileStack";

const FALLBACK = "这一步好像没成功呢，再试一次吧～";
const repositories = createRepositories(db);

function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

type ProfileStats = { records: number; cities: number; activeDays: number };

/** 屏 6 概览统计：口径与 I-02 的 ProfileOverview 一致，不在本轮改业务规则。 */
function ProfileOverview() {
  const [stats, setStats] = useState<ProfileStats>();

  useEffect(() => {
    let active = true;
    void Promise.all([
      repositories.mediaWorks.getAll(),
      repositories.mediaActivities.getAll(),
      repositories.knowledgeRecords.getAll(),
      repositories.travelRecords.getAll(),
      repositories.travelVisits.getAll(),
      repositories.places.getAll(),
      repositories.eventOccurrences.getAll(),
      repositories.annualGoals.getAll(),
      repositories.annualReflections.getAll(),
    ])
      .then(
        ([
          works,
          activities,
          knowledge,
          trips,
          visits,
          places,
          occurrences,
          goals,
          reflections,
        ]) => {
          if (!active) return;
          const placeById = new Map(places.map((place) => [place.id, place]));
          const cityIds = new Set<string>();
          for (const visit of visits) {
            if (visit.visitType === "city") cityIds.add(visit.cityId);
            else {
              const cityId = placeById.get(visit.placeId)?.cityId;
              if (cityId) cityIds.add(cityId);
            }
          }
          const records: EntityBase[] = [
            ...works,
            ...activities,
            ...knowledge,
            ...trips,
            ...visits,
            ...occurrences,
            ...goals,
            ...reflections,
          ];
          setStats({
            records: records.length,
            cities: cityIds.size,
            activeDays: new Set(
              records.map((record) => localDateKey(record.createdAt)),
            ).size,
          });
        },
      )
      .catch(() => {
        if (active) setStats({ records: 0, cities: 0, activeDays: 0 });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="profile-hero">
        <div className="profile-avatar" aria-hidden="true">
          🧑‍🚀
        </div>
        <div>
          <strong>你好，生活记录家 👋</strong>
          <p>本地数据 · 无需登录 · 隐私由你掌控 🔒</p>
        </div>
      </section>
      <section className="profile-stats" aria-label="个人记录概览">
        <div>
          <strong>{stats?.records ?? "—"}</strong>
          <span>条记录</span>
        </div>
        <div>
          <strong>{stats?.cities ?? "—"}</strong>
          <span>座城市</span>
        </div>
        <div>
          <strong>{stats?.activeDays ?? "—"}</strong>
          <span>记录天数</span>
        </div>
      </section>
    </>
  );
}

export default function ProfileWorkspace() {
  const navigate = useNavigate();
  const nav = useProfileStack();
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [restorePreview, setRestorePreview] = useState<RestorePreview>();
  const [progress, setProgress] = useState(0);

  const reload = useCallback(async () => {
    try {
      setData(await loadProfileData());
      setError("");
    } catch (loadError) {
      setError(errorMessage(loadError, FALLBACK));
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  const open = useCallback(
    (key: ProfileSettingKey) => {
      setError("");
      if (key === "clear") {
        nav.push({ kind: "clear-confirm" });
        return;
      }
      nav.push({ kind: "settings", key });
    },
    [nav],
  );

  async function startBackup() {
    setBusy(true);
    setError("");
    setProgress(0);
    nav.push({ kind: "backup-progress" });
    const timer = window.setInterval(() => {
      setProgress((value) => Math.min(90, value + 15));
    }, 120);
    try {
      const artifact = await createBackup("zip");
      downloadBackup(artifact);
      window.clearInterval(timer);
      setProgress(100);
      await reload();
      nav.replace({ kind: "backup-done" });
    } catch (backupError) {
      window.clearInterval(timer);
      setError(errorMessage(backupError, FALLBACK));
      nav.pop();
    } finally {
      setBusy(false);
    }
  }

  async function exportJson() {
    setBusy(true);
    setError("");
    try {
      const artifact = await createBackup("json");
      downloadBackup(artifact);
      setNotice("JSON 数据备份已下载。");
      await reload();
      nav.pop();
    } catch (exportError) {
      setError(errorMessage(exportError, FALLBACK));
    } finally {
      setBusy(false);
    }
  }

  async function confirmRestore() {
    if (!restorePreview) return;
    setBusy(true);
    setError("");
    try {
      await restoreBackup(restorePreview);
      window.location.reload();
    } catch (restoreError) {
      setError(errorMessage(restoreError, FALLBACK));
      setBusy(false);
    }
  }

  async function confirmCleanOrphan(id: string) {
    setBusy(true);
    setError("");
    try {
      await deleteOrphan(id);
      setNotice("未被引用的图片已清理。");
      await reload();
      nav.pop();
    } catch (cleanError) {
      setError(errorMessage(cleanError, FALLBACK));
    } finally {
      setBusy(false);
    }
  }

  async function confirmClear() {
    setBusy(true);
    setError("");
    try {
      await clearAllData();
      setNotice("所有数据已清空。🗑️");
      nav.reset();
      navigate("/", { replace: true });
    } catch (clearError) {
      setError(errorMessage(clearError, FALLBACK));
      setBusy(false);
    }
  }

  const viewProps = {
    data: data ?? {
      summary: null,
      lastBackupAt: null,
      domains: [],
      attachments: [],
      orphanIds: new Set<string>(),
      preferences: defaultPreferences(),
      recordCount: 0,
    },
    onBack: nav.pop,
    onNotice: setNotice,
    onError: setError,
    busy,
    setBusy,
    reload,
  };

  const top = nav.top;
  const currentSetting =
    top?.kind === "settings" ? top.key : undefined;

  return (
    <main className="page-shell profile-workspace">
      <header className="page-header">
        <EmojiBadge name="profile" className="page-emoji" />
        <h1>我的</h1>
      </header>
      <ProfileOverview />
      {error && (
        <p className="profile-overview-error" role="alert">
          {error}
        </p>
      )}
      <DelightToast message={notice} onDone={() => setNotice("")} />

      {PROFILE_SETTING_GROUPS.map((group) => (
        <section
          className="setgroup"
          key={group.title}
          aria-label={group.title}
        >
          <h2>{group.title}</h2>
          {group.items.map((item) => (
            <button
              className={`setitem profile-setting-link${item.dangerous ? " danger" : ""}`}
              type="button"
              key={item.key}
              onClick={() => open(item.key)}
            >
              <span
                className={`profile-setting-icon ${item.tone}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="profile-setting-copy">
                <strong>{item.title}</strong>
                <small>{item.hint}</small>
              </span>
              <span className="profile-setting-chevron" aria-hidden="true">
                ›
              </span>
            </button>
          ))}
        </section>
      ))}

      {top?.kind === "settings" && currentSetting === "backup" && (
        <div className="profile-overlay">
          <BackupView
            {...viewProps}
            onBackup={() => void startBackup()}
            busy={busy}
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "restore" && (
        <div className="profile-overlay">
          <RestoreView
            {...viewProps}
            preview={restorePreview}
            onPreview={setRestorePreview}
            onConfirm={() => nav.push({ kind: "restore-confirm" })}
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "json" && (
        <div className="profile-overlay">
          <JsonExportView
            {...viewProps}
            onRequest={() => nav.push({ kind: "json-confirm" })}
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "storage" && (
        <div className="profile-overlay">
          <StorageView
            {...viewProps}
            onAttachments={() => open("attachments")}
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "attachments" && (
        <div className="profile-overlay">
          <AttachmentView
            {...viewProps}
            onClean={(id, name) =>
              nav.push({ kind: "attachment-clean", id, name })
            }
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "domains" && (
        <div className="profile-overlay">
          <DomainView {...viewProps} />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "reminder" && (
        <div className="profile-overlay">
          <ReminderView
            key={`${viewProps.data.preferences.leadDays}-${viewProps.data.preferences.backupIntervalDays}`}
            {...viewProps}
          />
        </div>
      )}
      {top?.kind === "settings" && currentSetting === "about" && (
        <div className="profile-overlay">
          <AboutView onBack={nav.pop} version={__APP_VERSION__} />
        </div>
      )}
      {(top?.kind === "backup-progress" || top?.kind === "backup-done") && (
        <div className="profile-overlay">
          <BackupProgressView
            percent={progress}
            recordCount={data?.recordCount ?? 0}
            attachmentCount={data?.summary?.attachmentCount ?? 0}
            done={top.kind === "backup-done"}
            onBack={nav.reset}
          />
        </div>
      )}

      {top?.kind === "json-confirm" && (
        <ProfileConfirmDialog
          title="确认导出 JSON？"
          cancelLabel="再想想"
          confirmLabel="确认导出"
          onCancel={nav.pop}
          onConfirm={() => void exportJson()}
        >
          JSON 备份只包含结构化数据和附件信息，不包含图片二进制文件。继续导出吗？
        </ProfileConfirmDialog>
      )}
      {top?.kind === "restore-confirm" && (
        <ProfileConfirmDialog
          title="确认覆盖恢复？"
          cancelLabel="取消"
          confirmLabel="确认恢复"
          danger
          busy={busy}
          onCancel={nav.pop}
          onConfirm={() => void confirmRestore()}
        >
          {restorePreview?.manifest
            ? `当前设备上的 ${data?.recordCount ?? 0} 条记录将被备份中的数据完全覆盖。恢复失败时会保留原数据不改动。`
            : "恢复将覆盖当前全部数据，此操作不可撤销。"}
        </ProfileConfirmDialog>
      )}
      {top?.kind === "attachment-clean" && (
        <ProfileConfirmDialog
          title="清理这张图片？"
          cancelLabel="再想想"
          confirmLabel="确认清理"
          danger
          busy={busy}
          onCancel={nav.pop}
          onConfirm={() => void confirmCleanOrphan(top.id)}
        >
          {`清理未被档案引用的图片「${top.name}」？此操作无法撤销。`}
        </ProfileConfirmDialog>
      )}
      {top?.kind === "clear-confirm" && (
        <ProfileConfirmDialog
          title="真的要清空所有数据吗？"
          cancelLabel="我再想想"
          confirmLabel="确认清空"
          danger
          busy={busy}
          onCancel={nav.pop}
          onConfirm={() => void confirmClear()}
        >
          <ClearDataConfirmBody
            recordCount={data?.recordCount ?? 0}
            attachmentCount={data?.summary?.attachmentCount ?? 0}
          />
        </ProfileConfirmDialog>
      )}
      {top?.kind === "settings" && currentSetting === "clear" ? null : null}
    </main>
  );
}
