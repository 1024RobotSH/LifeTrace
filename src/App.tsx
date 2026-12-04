import { useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { EmojiBadge } from "./components/delight/EmojiBadge";
import type { EmojiKey } from "./emotion";
import { createAttachmentService } from "./features/attachments/attachment-service";
import ArchiveWorkspace from "./features/archive/ArchivePage";
import ProfileWorkspace from "./features/profile/ProfileWorkspace";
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
          <Route path="/profile" element={<ProfileWorkspace />} />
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
