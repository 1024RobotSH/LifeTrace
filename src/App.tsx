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

const attachmentService = createAttachmentService(db);
let startupStorageTask: Promise<void> | undefined;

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
      <StorageBackupPanel />
      <KnowledgeDomainSettings />
      <section className="about-card" aria-label="关于时迹">
        <Illustration variant="mascot" size="md" float />
        <h2 className="about-card-title">关于时迹</h2>
        <p className="about-card-text">
          把每一天的小片段，收进一本只属于你的手账。
          所有数据都保存在你的设备上，安心记录，随时回看。
        </p>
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
  { path: "/cadence", label: "关键事件", emoji: "cadence" },
  { path: "/report", label: "年度考核", emoji: "report" },
  { path: "/profile", label: "我的", emoji: "profile" },
];

export default function App() {
  return (
    <div className="app-shell">
      <StorageBootstrapNotice />
      <Routes>
        <Route path="/" element={<HomeDashboard />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/cadence" element={<CadenceWorkspace />} />
        <Route path="/report" element={<AnnualGoalsPage />} />
        <Route path="/annual-report" element={<ReportPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
      <nav className="tab-bar" aria-label="主导航">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.path === "/"}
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
