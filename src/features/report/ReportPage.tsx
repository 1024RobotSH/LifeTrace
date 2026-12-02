import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { EmptyState } from "../../components/delight/EmptyState";
import { Illustration } from "../../components/delight/Illustration";
import { DelightToast } from "../../components/delight/DelightToast";
import { emotionalCopy } from "../../emotion";
import { db } from "../../db/database";
import type { AnnualReflection, AnnualReportSnapshot } from "../../db/models";
import {
  buildReportMarkdown,
  createReportService,
  REFLECTION_FIELD_META,
  stripMarkdown,
  type ReflectionFields,
} from "./report-service";
import {
  createStatisticsService,
  type AnnualStatistics,
} from "./statistics-service";

const statisticsService = createStatisticsService(db);
const reportService = createReportService(db);

type ReflectionDraft = Record<
  (typeof REFLECTION_FIELD_META)[number]["key"],
  string
>;

function emptyDraft(): ReflectionDraft {
  return REFLECTION_FIELD_META.reduce((acc, meta) => {
    acc[meta.key] = "";
    return acc;
  }, {} as ReflectionDraft);
}

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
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

export default function ReportPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [stats, setStats] = useState<AnnualStatistics>();
  const [reflection, setReflection] = useState<AnnualReflection>();
  const [draft, setDraft] = useState<ReflectionDraft>(emptyDraft());
  const [snapshots, setSnapshots] = useState<AnnualReportSnapshot[]>([]);
  const [viewing, setViewing] = useState<AnnualReportSnapshot>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewAt, setPreviewAt] = useState(0);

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
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setSaving(false);
    }
  }

  async function copyPlainText() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await navigator.clipboard.writeText(stripMarkdown(previewMarkdown));
      setNotice("已复制纯文本到剪贴板。");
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
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setBusy(false);
    }
  }

  async function deleteSnapshot(snapshot: AnnualReportSnapshot) {
    if (!window.confirm(`删除 ${formatDateTime(snapshot.generatedAt)} 生成的快照？`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reportService.deleteSnapshot(snapshot.id);
      setSnapshots(await reportService.listSnapshots(year));
      if (viewing?.id === snapshot.id) setViewing(undefined);
      setNotice("快照已删除，原始数据与总结不受影响。");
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

  if (viewing) {
    return (
      <main className="page-shell report-page">
        <header className="page-header no-print">
          <button
            className="text-button"
            onClick={() => setViewing(undefined)}
            aria-label="返回报告"
          >
            ← 返回
          </button>
          <h1>{viewing.year} 年度报告快照</h1>
        </header>
        <div className="no-print report-snapshot-toolbar">
          <p className="report-meta">
            生成于 {formatDateTime(viewing.generatedAt)} · 应用版本 {viewing.appVersion}
          </p>
          <button className="secondary-button" onClick={printReport}>
            打印 / 导出 PDF
          </button>
          <p className="report-readonly-hint">此为只读历史快照，不可编辑。</p>
        </div>
        <pre className="report-snapshot-content report-printable">{viewing.markdown}</pre>
      </main>
    );
  }

  return (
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
      </div>

      {loading ? (
        <p role="status">正在汇总这一年的数据…</p>
      ) : (
        <>
          <section className="report-cover">
            <Illustration variant="report-cover" size="md" float />
            <div>
              <h2>{year} 年度生活报告</h2>
              <p>每一条记录，都是这一年独一无二的注脚。</p>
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

          {stats && <StatisticsGrid stats={stats} />}

          <section className="report-section">
            <h2>✍️ 我的年度总结</h2>
            <div className="report-form">
              {REFLECTION_FIELD_META.map((meta) => (
                <label key={meta.key} className="report-field">
                  <span className="report-field-label">
                    {meta.emoji} {meta.label}
                  </span>
                  <textarea
                    rows={3}
                    value={draft[meta.key]}
                    placeholder={meta.placeholder}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [meta.key]: event.target.value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>
            <button className="primary-button" onClick={() => void saveReflection()} disabled={saving}>
              {saving ? "保存中…" : "保存总结"}
            </button>
          </section>

          <section className="report-section">
            <h2>📄 报告预览</h2>
            <pre className="report-preview">{previewMarkdown}</pre>
            <div className="report-actions">
              <button className="secondary-button" onClick={() => void copyPlainText()} disabled={busy}>
                复制纯文本
              </button>
              <button className="secondary-button" onClick={exportMarkdown} disabled={busy}>
                导出 Markdown
              </button>
              <button className="secondary-button" onClick={printReport}>
                打印 / 导出 PDF
              </button>
              <button className="primary-button" onClick={() => void saveSnapshot()} disabled={busy}>
                保存快照
              </button>
            </div>
          </section>

          <section className="report-section">
            <h2>📸 历史快照</h2>
            {snapshots.length === 0 ? (
              <p className="report-meta">还没有保存过 {year} 年的报告快照。</p>
            ) : (
              <ul className="report-snapshot-list">
                {snapshots.map((snapshot) => (
                  <li key={snapshot.id} className="report-snapshot-item">
                    <div>
                      <strong>{formatDateTime(snapshot.generatedAt)}</strong>
                      <span className="report-meta"> · v{snapshot.appVersion}</span>
                    </div>
                    <div className="report-snapshot-actions">
                      <button className="text-button" onClick={() => setViewing(snapshot)}>
                        查看
                      </button>
                      <button
                        className="text-button danger"
                        onClick={() => void deleteSnapshot(snapshot)}
                      >
                        删除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      </div>
      {!loading && stats && (
        <div className="print-area" aria-hidden="true">
          <header className="print-cover">
            <h1>{year} 年度生活报告</h1>
            <p className="print-cover-subtitle">每一条记录，都是这一年独一无二的注脚。</p>
            <p className="print-meta">
              生成于 {formatDateTime(previewAt)} · 时迹 LifeTrace v{__APP_VERSION__}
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
      emoji: "🧠",
      title: "专业知识",
      lines: [
        `新增记录 ${stats.knowledge.recordCount} 条`,
        `累计学习 ${stats.knowledge.durationHours} 小时`,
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
