import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { EmptyState } from "../../components/delight/EmptyState";
import { CelebrationBurst } from "../../components/delight/CelebrationBurst";
import { DelightToast } from "../../components/delight/DelightToast";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import { formatLocalDate } from "../../utils/date";
import {
  createCadenceService,
  type CadenceEvent,
} from "../cadence/cadence-service";
import { createBackupService } from "../backup/backup-service";
import { createGoalService, type AnnualGoalSummary } from "./goal-service";

const cadenceService = createCadenceService(db);
const backupService = createBackupService(db);
const goalService = createGoalService(db);
const BACKUP_REMINDER_AGE = 30 * 24 * 60 * 60 * 1000;

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.loadRetry;
}

export default function HomeDashboard() {
  const [events, setEvents] = useState<CadenceEvent[]>([]);
  const [summary, setSummary] = useState<AnnualGoalSummary>();
  const [backupReminder, setBackupReminder] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const prevProgressRef = useRef<number | null>(null);
  const year = new Date().getFullYear();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [nextEvents, nextSummary, nextBackupAt] = await Promise.all([
        cadenceService.listEvents({ homeOnly: true }),
        goalService.getSummary(year),
        backupService.getLastBackupAt(),
      ]);
      setEvents(nextEvents);
      setSummary(nextSummary);
      setBackupReminder(
        nextBackupAt === null ||
          Date.now() - nextBackupAt > BACKUP_REMINDER_AGE,
      );
      setError("");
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

  const currentProgress = summary?.overallProgress ?? null;
  useEffect(() => {
    const previous = prevProgressRef.current;
    if (
      currentProgress !== null &&
      currentProgress >= 1 &&
      (previous === null || previous < 1)
    ) {
      setCelebrate(true);
    }
    prevProgressRef.current = currentProgress;
  }, [currentProgress]);

  async function recordToday(event: CadenceEvent) {
    setBusyEventId(event.definition.id);
    setError("");
    setNotice("");
    try {
      await cadenceService.createOccurrence({
        eventDefinitionId: event.definition.id,
        occurrenceDate: formatLocalDate(),
      });
      setNotice(emotionalCopy.saveSuccess);
      await reload();
    } catch (saveError) {
      setError(getError(saveError));
    } finally {
      setBusyEventId("");
    }
  }

  return (
    <main className="page-shell phase3-page home-dashboard">
      <header className="page-header">
        <EmojiBadge name="home" className="page-emoji" />
        <div>
          <h1>总览</h1>
          <p>
            {new Date().getHours() < 18
              ? "今天也为自己留一点时间吧 ☀️"
              : "今天也辛苦啦，记下生活的小片段吧 🌙"}
          </p>
        </div>
      </header>
      {error && (
        <p className="phase3-message error" role="alert">
          {error}
        </p>
      )}
      <DelightToast message={notice} onDone={() => setNotice("")} />
      {loading ? (
        <p role="status">正在整理你的生活轨迹…</p>
      ) : (
        <>
          <section className="home-goal-card celebration">
            {celebrate && (
              <CelebrationBurst onDone={() => setCelebrate(false)} />
            )}
            <div className="home-section-heading">
              <div>
                <EmojiBadge name="goal" decorative />
                <h2>{year} 年目标</h2>
              </div>
              <Link to="/report">查看全部</Link>
            </div>
            {summary?.overallProgress === null || !summary ? (
              <EmptyState
                variant="goal-celebration"
                size="sm"
                title="今年还没有目标"
                description={emotionalCopy.noGoal}
                className="home-goal-empty"
              >
                <Link className="secondary-button" to="/report">
                  设定目标
                </Link>
              </EmptyState>
            ) : (
              <>
                <div className="home-goal-progress">
                  <strong>{Math.round(summary.overallProgress * 100)}%</strong>
                  <span>
                    {summary.completedCount} / {summary.goalCount} 项已完成
                  </span>
                </div>
                <div
                  className="goal-progress-track"
                  role="progressbar"
                  aria-valuenow={Math.round(summary.overallProgress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span
                    style={{ width: `${summary.overallProgress * 100}%` }}
                  />
                </div>
                {summary.overallProgress >= 1 && (
                  <p className="goal-celebration">今年的目标全部达成啦 🎉</p>
                )}
              </>
            )}
          </section>

          <section className="home-events-section">
            <div className="home-section-heading">
              <div>
                <EmojiBadge name="cadence" decorative />
                <h2>关键事件</h2>
              </div>
              <Link to="/cadence">管理事件</Link>
            </div>
            {events.length ? (
              <div className="home-event-list">
                {events.slice(0, 5).map((event) => (
                  <article
                    className="home-event-card"
                    key={event.definition.id}
                  >
                    <EmojiBadge name={event.definition.iconKey} decorative />
                    <div className="home-event-copy">
                      <strong>{event.definition.name}</strong>
                      <span>
                        {event.lastOccurredDate
                          ? `上次 ${event.lastOccurredDate} · ${event.daysSince ?? 0} 天前`
                          : "还没有记录"}
                      </span>
                      {event.reminder.kind === "due-soon" && (
                        <small className="reminder-due">
                          {emotionalCopy.eventDueSoon}
                        </small>
                      )}
                      {event.reminder.kind === "overdue" && (
                        <small className="reminder-overdue">
                          {emotionalCopy.eventOverdue.replace(
                            "X",
                            String(event.reminder.overdueDays),
                          )}
                        </small>
                      )}
                    </div>
                    {!event.isAutomatic && (
                      <button
                        className="home-quick-button"
                        disabled={busyEventId === event.definition.id}
                        onClick={() => void recordToday(event)}
                      >
                        {busyEventId === event.definition.id
                          ? "记录中"
                          : "今天完成"}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                variant="empty"
                size="sm"
                title="还没有关键事件"
                description="关键事件会出现在这里，记录生活里值得留意的节奏。"
                className="goal-empty"
              >
                <Link to="/cadence">添加关键事件</Link>
              </EmptyState>
            )}
          </section>

          <section className="home-shortcuts">
            <h2>快速记录</h2>
            <div>
              <Link to="/archive">娱乐 / 阅读</Link>
              <Link to="/archive">专业学习</Link>
              <Link to="/archive">旅行足迹</Link>
              <Link to="/cadence">关键事件</Link>
            </div>
          </section>
          {backupReminder && (
            <aside className="home-backup-reminder">
              <p>{emotionalCopy.backupReminder}</p>
              <Link to="/profile">去备份</Link>
            </aside>
          )}
        </>
      )}
    </main>
  );
}
