import { NavLink, Route, Routes } from "react-router-dom";
import { EmojiBadge } from "./components/delight/EmojiBadge";
import { emotionalCopy } from "./emotion";
import type { EmojiKey } from "./emotion";
import ArchiveWorkspace from "./features/archive/ArchivePage";
import KnowledgeDomainSettings from "./features/archive/KnowledgeDomainSettings";

function PagePlaceholder({ title, emoji }: { title: string; emoji: EmojiKey }) {
  return (
    <main className="page-shell">
      <header className="page-header">
        <EmojiBadge name={emoji} className="page-emoji" />
        <h1>{title}</h1>
      </header>
      <section className="phase-card">
        <p>{emotionalCopy.empty}</p>
        <span className="phase-label">Phase 0</span>
      </section>
    </main>
  );
}

function HomePage() {
  return <PagePlaceholder title="总览" emoji="home" />;
}

function ArchivePage() {
  return <ArchiveWorkspace />;
}

function CadencePage() {
  return <PagePlaceholder title="关键事件" emoji="cadence" />;
}

function ReportPage() {
  return <PagePlaceholder title="年度考核" emoji="report" />;
}

function ProfilePage() {
  return (
    <main className="page-shell">
      <header className="page-header">
        <EmojiBadge name="profile" className="page-emoji" />
        <h1>我的</h1>
      </header>
      <KnowledgeDomainSettings />
    </main>
  );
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
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/cadence" element={<CadencePage />} />
        <Route path="/report" element={<ReportPage />} />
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
