import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { EmptyState } from "../../components/delight/EmptyState";
import { Illustration } from "../../components/delight/Illustration";
import { DelightToast } from "../../components/delight/DelightToast";
import { emotionalCopy } from "../../emotion";
import { db } from "../../db/database";
import type { AnnualReflection, AnnualReportSnapshot } from "../../db/models";
import { buildReportStatCards } from "../goals/annual-view";
import ReportConfirmDialog from "./ReportConfirmDialog";
import ReportExport from "./ReportExport";
import ReportPreview from "./ReportPreview";
import ReportReflectionForm, {
  type ReflectionDraft,
} from "./ReportReflectionForm";
import ReportSnapshots, { ReportSnapshotDetail } from "./ReportSnapshots";
import {
  buildReportMarkdown,
  createReportService,
  REFLECTION_FIELD_META,
  type ReflectionFields,
} from "./report-service";
import { buildSnapshotFileName, formatSnapshotDateTime } from "./report-view";
import {
  createStatisticsService,
  type AnnualStatistics,
} from "./statistics-service";
import { useReportStack } from "./useReportStack";

const statisticsService = createStatisticsService(db);
const reportService = createReportService(db);

function emptyDraft(): ReflectionDraft {
  return REFLECTION_FIELD_META.reduce((acc, meta) => {
    acc[meta.key] = "";
    return acc;
  }, {} as ReflectionDraft);
}

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

function downloadFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * 屏 5 年度报告（独立路由 /annual-report）+ 屏 25/26/27/28 覆盖层。
 * I-05：统计/总结/预览/快照/打印业务逻辑保持原样，只重绘闭环（D6）。
 */
export default function ReportPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [stats, setStats] = useState<AnnualStatistics>();
  const [reflection, setReflection] = useState<AnnualReflection>();
  const [draft, setDraft] = useState<ReflectionDraft>(emptyDraft());
  const [snapshots, setSnapshots] = useState<AnnualReportSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewAt, setPreviewAt] = useState(0);
  const nav = useReportStack();

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextStats, nextReflection, nextSnapshots] = await Promise.all([
        statisticsService.getAnnualStatistics(year),
        reportService.getReflection(year),
        reportService.listSnapshots(year),
      ]);
      setStats(nextStats);
      setReflection(nextReflection);
      setDraft(
        REFLECTION_FIELD_META.reduce((acc, meta) => {
          acc[meta.key] = nextReflection?.[meta.key] ?? "";
          return acc;
        }, {} as ReflectionDraft),
      );
      setSnapshots(nextSnapshots);
      setPreviewAt(Date.now());
    } catch (loadError) {
      setError(getError(loadError));
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  const previewMarkdown = useMemo(() => {
    if (!stats) return "";
    return buildReportMarkdown(year, stats, reflection ?? { year }, previewAt);
  }, [year, stats, reflection, previewAt]);

  async function saveReflection() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const fields: Partial<ReflectionFields> = { year };
      for (const meta of REFLECTION_FIELD_META) fields[meta.key] = draft[meta.key];
      const updated = await reportService.saveReflection(year, fields);
      setReflection(updated);
      setNotice("年度总结已保存。");
      nav.pop();
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setSaving(false);
    }
  }

  async function copyMarkdown() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await navigator.clipboard.writeText(previewMarkdown);
      setNotice("已复制 Markdown 到剪贴板。");
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setBusy(false);
    }
  }

  function exportMarkdown() {
    const { blob, fileName } = reportService.buildMarkdownDownload(
      year,
      previewMarkdown,
    );
    downloadFile(blob, fileName);
    setNotice("Markdown 报告已导出。");
  }

  function printReport() {
    window.print();
  }

  async function saveSnapshot() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reportService.createSnapshot(year);
      setSnapshots(await reportService.listSnapshots(year));
      setNotice("年度报告快照已保存 📸");
      nav.push({ kind: "snapshots", justSaved: true });
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setBusy(false);
    }
  }

  async function deleteSnapshot(snapshot: AnnualReportSnapshot) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reportService.deleteSnapshot(snapshot.id);
      setSnapshots(await reportService.listSnapshots(year));
      setNotice("快照已删除，原始数据与总结不受影响。");
      nav.pop();
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setBusy(false);
    }
  }

  const isEmpty =
    stats &&
    stats.media.activityCount === 0 &&
    stats.knowledge.recordCount === 0 &&
    stats.travel.tripCount === 0 &&
    stats.events.occurrenceCount === 0 &&
    stats.goals.goalCount === 0;

  const reportCards = stats ? buildReportStatCards(stats) : [];
  const snapshotView = nav.top?.kind === "snapshots" ? nav.top : undefined;
  const viewingView = [...nav.stack]
    .reverse()
    .find((view) => view.kind === "snapshot");
  const viewing =
    viewingView?.kind === "snapshot"
      ? snapshots.find((snapshot) => snapshot.id === viewingView.id)
      : undefined;
  const deleteView = nav.top?.kind === "delete" ? nav.top : undefined;
  const deleting =
    deleteView?.kind === "delete"
      ? snapshots.find((snapshot) => snapshot.id === deleteView.id)
      : undefined;
  const snapshotsVisible =
    Boolean(snapshotView) ||
    Boolean(viewing) ||
    (Boolean(deleting) && Boolean(viewing));

  return (
    <>
      <main className="page-shell report-page">
        <div className="no-print">
          <header className="page-header">
            <Link to="/report" className="page-back-link" aria-label="返回年度考核">
              ←
            </Link>
            <EmojiBadge name="report" className="page-emoji" />
            <div>
              <h1>年度报告</h1>
              <p>来看看这一年你的闪光时刻吧 ✨🎊</p>
            </div>
          </header>

          {error && (
            <p className="phase3-message error" role="alert">
              {error}
            </p>
          )}
          <DelightToast message={notice} onDone={() => setNotice("")} />

          <div className="report-year-toolbar">
            <label>
              报告年份
              <select
                aria-label="报告年份"
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
              >
                {Array.from({ length: 11 }, (_, index) => currentYear - 5 + index).map(
                  (value) => (
                    <option key={value} value={value}>
                      {value} 年
                    </option>
                  ),
                )}
              </select>
            </label>
            <button
              type="button"
              className="secondary-button"
              onClick={() => nav.push({ kind: "snapshots" })}
            >
              历史快照
            </button>
          </div>

          {loading ? (
            <p role="status">正在汇总这一年的数据…</p>
          ) : (
            <>
              <section className="report-cover">
                <Illustration variant="report-cover" size="md" float />
                <div>
                  <h2>{year}</h2>
                  <p>我的生活手账 · 一年的闪光时刻 ✨</p>
                </div>
              </section>

              {isEmpty && (
                <EmptyState
                  variant="empty"
                  title="这一年还没有记录呢"
                  description="去档案页写下第一条吧，每一条都会成为这一年独一无二的注脚。"
                  className="report-empty"
                >
                  <Link to="/archive" className="secondary-button">
                    去记录
                  </Link>
                </EmptyState>
              )}

              <div className="sec-h">
                <span className="title">这一年 📊</span>
                <span className="more">自动统计</span>
              </div>
              <div className="statgrid">
                {reportCards.map((card) => (
                  <div className="sg-item" key={card.label}>
                    <span className="sg-icon" aria-hidden="true">
                      {card.emoji}
                    </span>
                    <span className="sg-num">{card.num}</span>
                    <span className="sg-label">{card.label}</span>
                  </div>
                ))}
              </div>

              <div className="sec-h">
                <span className="title">写给自己 ✍️</span>
                <span className="more">手动总结</span>
              </div>
              <div className="report-reflection-cards">
                {REFLECTION_FIELD_META.map((meta) => {
                  const value = draft[meta.key]?.trim();
                  return (
                    <button
                      type="button"
                      className={`report-reflection-card${value ? " has-value" : ""}`}
                      key={meta.key}
                      onClick={() => nav.push({ kind: "reflection" })}
                    >
                      <span className="rc-title">
                        {meta.emoji} {meta.label}
                      </span>
                      <span className="rc-body">{value || meta.placeholder}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="save-btn"
                onClick={() => nav.push({ kind: "preview" })}
              >
                ✨ 生成年度报告
              </button>
            </>
          )}
        </div>

        {!loading && stats && (
          <div className="print-area" aria-hidden="true">
            <header className="print-cover">
              <h1>{year} 年度生活报告</h1>
              <p className="print-cover-subtitle">每一条记录，都是这一年独一无二的注脚。</p>
              <p className="print-meta">
                生成于 {formatSnapshotDateTime(previewAt)} · 时迹 LifeTrace v{__APP_VERSION__}
              </p>
            </header>
            <section className="print-section">
              <h2>年度统计</h2>
              <StatisticsGrid stats={stats} />
            </section>
            <section className="print-section">
              <h2>我的年度总结</h2>
              {REFLECTION_FIELD_META.map((meta) => (
                <div className="print-reflection-field" key={meta.key}>
                  <h3>
                    {meta.emoji} {meta.label}
                  </h3>
                  <p>{draft[meta.key].trim() || "—"}</p>
                </div>
              ))}
            </section>
            <section className="print-section">
              <h2>报告全文</h2>
              <pre className="print-markdown">{previewMarkdown}</pre>
            </section>
          </div>
        )}
      </main>

      {nav.top?.kind === "reflection" && (
        <ReportReflectionForm
          year={year}
          draft={draft}
          busy={saving}
          onChange={(key, value) =>
            setDraft((current) => ({ ...current, [key]: value }))
          }
          onSave={() => void saveReflection()}
          onClose={nav.pop}
        />
      )}

      {nav.top?.kind === "preview" && (
        <ReportPreview
          year={year}
          markdown={previewMarkdown}
          busy={busy}
          onClose={nav.pop}
          onExport={() => nav.push({ kind: "export" })}
          onSaveSnapshot={() => void saveSnapshot()}
        />
      )}

      {nav.top?.kind === "export" && (
        <ReportExport
          year={year}
          fileName={buildSnapshotFileName(year)}
          busy={busy}
          onClose={nav.pop}
          onCopy={() => void copyMarkdown()}
          onMarkdown={exportMarkdown}
          onPrint={printReport}
        />
      )}

      {snapshotsVisible && (
        <ReportSnapshots
          year={year}
          snapshots={snapshots}
          justSaved={Boolean(snapshotView?.justSaved)}
          busy={busy}
          onClose={nav.reset}
          onView={(snapshot) => nav.push({ kind: "snapshot", id: snapshot.id })}
          onDelete={(snapshot) => nav.push({ kind: "delete", id: snapshot.id })}
        />
      )}

      {viewing && (
        <ReportSnapshotDetail
          snapshot={viewing}
          onClose={nav.pop}
          onPrint={printReport}
        />
      )}

      {deleting && (
        <ReportConfirmDialog
          title={`删除 ${formatSnapshotDateTime(deleting.generatedAt)} 生成的快照？`}
          busy={busy}
          onCancel={nav.pop}
          onConfirm={() => void deleteSnapshot(deleting)}
        >
          删除快照不影响原始记录与年度总结，删除后不可恢复。
        </ReportConfirmDialog>
      )}
    </>
  );
}

function StatisticsGrid({ stats }: { stats: AnnualStatistics }) {
  const goalsProgress =
    stats.goals.overallProgress === null
      ? "—"
      : `${Math.round(stats.goals.overallProgress * 100)}%`;
  const cards = [
    {
      emoji: "🎬",
      title: "娱乐",
      lines: [
        `新增作品 ${stats.media.newWorkCount} 部`,
        `已完成 ${stats.media.completedCount} 条`,
        stats.media.averageRating === null
          ? "暂无评分"
          : `平均 ${stats.media.averageRating.toFixed(1)} 分`,
      ],
    },
    {
      emoji: "📖",
      title: "阅读",
      lines: [
        `新增记录 ${stats.knowledge.recordCount} 条`,
        `书籍 ${stats.media.typeDistribution.book ?? 0} 本`,
      ],
    },
    {
      emoji: "✈️",
      title: "旅行",
      lines: [
        `旅行 ${stats.travel.tripCount} 次 / ${stats.travel.travelDays} 天`,
        `到访 ${stats.travel.uniqueCityCount} 城 ${stats.travel.uniquePlaceCount} 景点`,
      ],
    },
    {
      emoji: "⏰",
      title: "关键事件",
      lines: [`发生 ${stats.events.occurrenceCount} 次`],
    },
    {
      emoji: "🎯",
      title: "年度目标",
      lines: [
        `完成 ${stats.goals.completedCount} / ${stats.goals.goalCount}`,
        `整体进度 ${goalsProgress}`,
      ],
    },
  ];
  return (
    <section className="report-stats-grid" aria-label="年度统计">
      {cards.map((card) => (
        <article className="report-stat-card" key={card.title}>
          <span className="report-stat-emoji" aria-hidden="true">
            {card.emoji}
          </span>
          <h3>{card.title}</h3>
          {card.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </article>
      ))}
    </section>
  );
}
