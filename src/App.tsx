import { useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { EmojiBadge } from "./components/delight/EmojiBadge";
import { Illustration } from "./components/delight/Illustration";
import type { EmojiKey } from "./emotion";
import { createAttachmentService } from "./features/attachments/attachment-service";
import StorageBackupPanel from "./features/backup/StorageBackupPanel";
import ArchiveWorkspace from "./features/archive/ArchivePage";
import KnowledgeDomainSettings from "./features/archive/KnowledgeDomainSettings";
import HomeDashboard from "./features/goals/HomeDashboard";
import CadenceWorkspace from "./features/cadence/CadencePage";
import AnnualGoalsPage from "./features/goals/AnnualGoalsPage";
import ReportPage from "./features/report/ReportPage";
import { db } from "./db/database";
import { createRepositories } from "./db/repositories";
import type { EntityBase } from "./db/models";

const attachmentService = createAttachmentService(db);
const profileRepositories = createRepositories(db);
let startupStorageTask: Promise<void> | undefined;

type ProfileStats = {
  records: number;
  cities: number;
  activeDays: number;
};

function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function ProfileOverview() {
  const [stats, setStats] = useState<ProfileStats>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([
      profileRepositories.mediaWorks.getAll(),
      profileRepositories.mediaActivities.getAll(),
      profileRepositories.knowledgeRecords.getAll(),
      profileRepositories.travelRecords.getAll(),
      profileRepositories.travelVisits.getAll(),
      profileRepositories.places.getAll(),
      profileRepositories.eventOccurrences.getAll(),
      profileRepositories.annualGoals.getAll(),
      profileRepositories.annualReflections.getAll(),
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
          setError("");
        },
      )
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "无法读取个人概览数据。",
          );
        }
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
      {error && (
        <p className="profile-overview-error" role="alert">
          个人概览加载失败：{error}
        </p>
      )}
    </>
  );
}

function initializeStorageAtStartup(): Promise<void> {
  if (!startupStorageTask) {
    startupStorageTask = (async () => {
      const estimate = await attachmentService.getStorageEstimate();
      if (estimate.persistent === false) {
        await attachmentService.requestPersistentStorage();
      }
    })();
  }
  return startupStorageTask;
}

function ArchivePage() {
  return <ArchiveWorkspace />;
}

function ProfilePage() {
  return (
    <main className="page-shell">
      <header className="page-header">
        <EmojiBadge name="profile" className="page-emoji" />
        <h1>我的</h1>
      </header>
      <ProfileOverview />
      <StorageBackupPanel>
        <KnowledgeDomainSettings />
        <NavLink
          to="/cadence"
          className="profile-setting-card profile-setting-summary profile-setting-link"
        >
          <span className="profile-setting-icon reminder" aria-hidden="true">
            🔔
          </span>
          <span className="profile-setting-copy">
            <strong>提醒偏好</strong>
            <small>按关键事件设置提前提醒</small>
          </span>
          <span className="profile-setting-chevron" aria-hidden="true">
            ›
          </span>
        </NavLink>
      </StorageBackupPanel>
      <section className="about-card" aria-label="关于时迹">
        <Illustration variant="mascot" size="sm" float />
        <h2 className="about-card-title">关于时迹</h2>
        <p className="about-card-text">只属于你的手账 · 数据本地存储，不上传</p>
        <p className="about-card-version">时迹 LifeTrace · v{__APP_VERSION__}</p>
      </section>
    </main>
  );
}

function StorageBootstrapNotice() {
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db.isOpen()) return;
    let active = true;
    void initializeStorageAtStartup().catch((storageError: unknown) => {
        if (active) {
          setError(
            storageError instanceof Error
              ? storageError.message
              : "无法检查浏览器存储状态。",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return error ? (
    <p className="storage-startup-error" role="alert">
      存储检查失败：{error}
    </p>
  ) : null;
}

const tabs: Array<{ path: string; label: string; emoji: EmojiKey }> = [
  { path: "/", label: "总览", emoji: "home" },
  { path: "/archive", label: "档案", emoji: "archive" },
  { path: "/cadence", label: "事件", emoji: "cadence" },
  { path: "/report", label: "年度", emoji: "report" },
  { path: "/profile", label: "我的", emoji: "profile" },
];

export default function App() {
  return (
    <div className="app-shell">
      {/* §7.2 #1/#2 设备外框 chrome：≤430px 全屏模式由系统状态栏接管，CSS 中隐藏 */}
      <div className="notch" aria-hidden="true" />
      <div className="statusbar" aria-hidden="true">
        <span>9:41</span>
        <span className="statusbar-icons">📶 🔋</span>
      </div>
      <StorageBootstrapNotice />
      {/* §7.2 #3 屏幕内容区 */}
      <div className="screen">
        <Routes>
          <Route path="/" element={<HomeDashboard />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/cadence" element={<CadenceWorkspace />} />
          <Route path="/report" element={<AnnualGoalsPage />} />
          <Route path="/annual-report" element={<ReportPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </div>
      <nav className="tab-bar" aria-label="主导航">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.path === "/"}
            aria-label={
              tab.path === "/cadence"
                ? "事件"
                : tab.path === "/report"
                  ? "年度"
                  : undefined
            }
            className={({ isActive }) => `tab-item${isActive ? " active" : ""}`}
          >
            <EmojiBadge name={tab.emoji} decorative className="tab-emoji" />
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
