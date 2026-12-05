import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { EmptyState } from "../../components/delight/EmptyState";
import { CelebrationBurst } from "../../components/delight/CelebrationBurst";
import { DelightToast } from "../../components/delight/DelightToast";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type { MediaType } from "../../db/models";
import { emotionalCopy } from "../../emotion";
import type { EmojiKey } from "../../emotion";
import { differenceInLocalDays, formatLocalDate } from "../../utils/date";
import {
  createCadenceService,
  type CadenceEvent,
} from "../cadence/cadence-service";
import {
  CelebrationOverlay,
  type CelebrationPayload,
} from "../cadence/CelebrationOverlay";
import { createBackupService } from "../backup/backup-service";
import { loadReminderPreferences } from "../profile/profile-data";
import { createGoalService, type AnnualGoalSummary } from "./goal-service";
import { buildHomeEventPresentation } from "../cadence/cadence-view";
import { EntryConfirmDialog } from "../archive/EntryConfirmDialog";

const repositories = createRepositories(db);
const cadenceService = createCadenceService(db);
const backupService = createBackupService(db);
const goalService = createGoalService(db);
const DAY_IN_MS = 24 * 60 * 60 * 1000;

type RecentActivity = {
  id: string;
  title: string;
  category: string;
  date: string;
  href: string;
  icon: EmojiKey;
  iconTone: "orange" | "mint" | "blue" | "lemon";
};

const mediaLabels: Record<MediaType, string> = {
  movie: "电影",
  series: "电视剧",
  variety: "综艺",
  documentary: "纪录片",
  short: "短剧",
  unknown: "未知",
  book: "书籍",
};

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.loadRetry;
}

async function loadRecentActivities(): Promise<RecentActivity[]> {
  const [works, activities, knowledge, trips, definitions, occurrences] =
    await Promise.all([
      repositories.mediaWorks.getAll(),
      repositories.mediaActivities.getAll(),
      repositories.knowledgeRecords.getAll(),
      repositories.travelRecords.getAll(),
      repositories.eventDefinitions.getAll(),
      repositories.eventOccurrences.getAll(),
    ]);

  const worksById = new Map(works.map((work) => [work.id, work]));
  const definitionsById = new Map(
    definitions.map((definition) => [definition.id, definition]),
  );
  const items: RecentActivity[] = [];

  for (const activity of activities) {
    const date = activity.completionDate ?? activity.startDate;
    if (!date) continue;
    const work = worksById.get(activity.workId);
    items.push({
      id: `media-${activity.id}`,
      title: work?.name ?? "娱乐记录",
      category: work
        ? work.type === "book"
          ? "阅读"
          : mediaLabels[work.type]
        : "娱乐",
      date,
      href: work
        ? `/archive?tab=media&work=${encodeURIComponent(work.id)}`
        : "/archive?tab=media",
      icon: work?.type === "book" ? "book" : "movie",
      iconTone: "orange",
    });
  }

  for (const record of knowledge) {
    items.push({
      id: `knowledge-${record.id}`,
      title: record.title,
      category: "阅读",
      date: record.studyDate,
      href: `/archive?tab=knowledge&record=${encodeURIComponent(record.id)}`,
      icon: "knowledge",
      iconTone: "mint",
    });
  }

  for (const trip of trips) {
    items.push({
      id: `travel-${trip.id}`,
      title: trip.name || "旅行足迹",
      category: "旅行",
      date: trip.startDate,
      href: "/archive?tab=travel",
      icon: "travel",
      iconTone: "blue",
    });
  }

  for (const occurrence of occurrences) {
    const definition = definitionsById.get(occurrence.eventDefinitionId);
    items.push({
      id: `event-${occurrence.id}`,
      title: definition?.name ?? "关键事件",
      category: "关键事件",
      date: occurrence.occurrenceDate,
      href: "/cadence",
      icon: definition?.iconKey ?? "cadence",
      iconTone: "lemon",
    });
  }

  return items
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
}

function formatRecentDate(date: string): string {
  const daysAgo = differenceInLocalDays(date, formatLocalDate());
  if (daysAgo === 0) return "今天";
  if (daysAgo === 1) return "昨天";
  const [, month, day] = date.split("-");
  return `${Number(month)}月${Number(day)}日`;
}

export default function HomeDashboard() {
  const [events, setEvents] = useState<CadenceEvent[]>([]);
  const [summary, setSummary] = useState<AnnualGoalSummary>();
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [backupReminder, setBackupReminder] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationPayload>();
  const [pendingEvent, setPendingEvent] = useState<CadenceEvent>();
  const [undo, setUndo] = useState<{
    occurrenceId: string;
    eventId: string;
    eventName: string;
  }>();
  const prevProgressRef = useRef<number | null>(null);
  const year = new Date().getFullYear();
  const today = formatLocalDate();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [
        nextEvents,
        nextSummary,
        nextBackupAt,
        nextRecentActivities,
        nextPreferences,
      ] = await Promise.all([
        cadenceService.listEvents({ homeOnly: true }),
        goalService.getSummary(year),
        backupService.getLastBackupAt(),
        loadRecentActivities(),
        loadReminderPreferences(),
      ]);
      setEvents(nextEvents);
      setSummary(nextSummary);
      setRecentActivities(nextRecentActivities);
      setBackupReminder(
        nextBackupAt === null ||
          Date.now() - nextBackupAt >
            nextPreferences.backupIntervalDays * DAY_IN_MS,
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
  const now = new Date();
  const greeting =
    now.getHours() < 11
      ? "早上好"
      : now.getHours() < 18
        ? "下午好"
        : "晚上好";
  const greetingEmoji = now.getHours() < 18 ? "☀️" : "🌙";
  const todayLabel = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
  }).format(now);
  const weekdayLabel = new Intl.DateTimeFormat("zh-CN", {
    weekday: "long",
  }).format(now);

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

  async function confirmRecordToday() {
    if (!pendingEvent) return;
    const event = pendingEvent;
    setBusyEventId(event.definition.id);
    setError("");
    setNotice("");
    setUndo(undefined);
    try {
      const occurrence = await cadenceService.createOccurrence({
        eventDefinitionId: event.definition.id,
        occurrenceDate: today,
      });
      const updated = await cadenceService.getEvent(event.definition.id);
      setPendingEvent(undefined);
      setUndo({
        occurrenceId: occurrence.id,
        eventId: event.definition.id,
        eventName: event.definition.name,
      });
      if (updated) {
        setCelebration({
          name: event.definition.name,
          count: updated.occurrenceCount,
          dueDate: updated.dueDate,
        });
      }
      setNotice(`已记录「${event.definition.name}」今天完成`);
      await reload();
    } catch (saveError) {
      setPendingEvent(undefined);
      setError(getError(saveError));
    } finally {
      setBusyEventId("");
    }
  }

  async function undoCompletion() {
    if (!undo) return;
    const target = undo;
    setBusyEventId(target.eventId);
    setError("");
    try {
      const deleted = await cadenceService.deleteOccurrence(target.occurrenceId);
      if (!deleted) throw new Error("本次完成记录不存在或已撤销。");
      setUndo(undefined);
      setNotice(`已撤销「${target.eventName}」本次完成`);
      await reload();
    } catch (undoError) {
      setError(getError(undoError));
    } finally {
      setBusyEventId("");
    }
  }

  return (
    <main className="page-shell phase3-page home-dashboard">
      <header className="home-greeting">
        <h1>
          {greeting} <span aria-hidden="true">{greetingEmoji}</span>
        </h1>
        <p>
          {todayLabel} · {weekdayLabel} · 今天想记录点什么呢？
        </p>
      </header>
      {error && (
        <p className="phase3-message error" role="alert">
          {error}
        </p>
      )}
      {!celebration && (
        <DelightToast
          message={notice}
          durationMs={undo ? 8000 : 2400}
          actionLabel={undo ? "撤销" : undefined}
          onAction={() => void undoCompletion()}
          onDone={() => {
            setNotice("");
            setUndo(undefined);
          }}
        />
      )}
      {pendingEvent && (
        <EntryConfirmDialog
          icon="✅"
          title={`确认完成「${pendingEvent.definition.name}」？`}
          cancelLabel="取消"
          okLabel="确认完成"
          busy={busyEventId === pendingEvent.definition.id}
          onCancel={() => setPendingEvent(undefined)}
          onConfirm={() => void confirmRecordToday()}
        >
          <p>将记录为今天（{todayLabel}）完成，完成后可在提示中撤销。</p>
        </EntryConfirmDialog>
      )}
      {celebration && (
        <CelebrationOverlay
          {...celebration}
          onDone={() => setCelebration(undefined)}
        />
      )}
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

          <section className="home-shortcuts">
            <h2>快捷记录</h2>
            <div>
              <Link to="/archive?tab=media">
                <span className="home-shortcut-icon orange">🎬</span>
                <span>娱乐</span>
              </Link>
              <Link to="/archive?tab=knowledge">
                <span className="home-shortcut-icon mint">🧠</span>
                <span>知识</span>
              </Link>
              <Link to="/archive?tab=travel">
                <span className="home-shortcut-icon blue">✈️</span>
                <span>旅行</span>
              </Link>
              <Link to="/cadence">
                <span className="home-shortcut-icon lemon">⏰</span>
                <span>事件</span>
              </Link>
            </div>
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
                {events.slice(0, 5).map((event) => {
                  const presentation = buildHomeEventPresentation(event, today);
                  const reminderText =
                    event.reminder.kind === "due-soon"
                      ? emotionalCopy.eventDueSoon
                      : event.reminder.kind === "overdue"
                        ? emotionalCopy.eventOverdue.replace(
                            "X",
                            String(event.reminder.overdueDays),
                          )
                        : "";
                  return (
                    <article
                      className="home-event-card"
                      key={event.definition.id}
                    >
                      <EmojiBadge
                        name={event.definition.iconKey}
                        decorative
                        className="home-event-icon"
                      />
                      <div className="home-event-copy">
                        <strong>{event.definition.name}</strong>
                        <span>{presentation.lastLine}</span>
                        {presentation.nextLine && (
                          <span
                            className={
                              event.reminder.kind === "overdue"
                                ? "reminder-overdue"
                                : event.reminder.kind === "due-soon"
                                  ? "reminder-due"
                                  : ""
                            }
                          >
                            {presentation.nextLine}
                            {reminderText ? ` · ${reminderText}` : ""}
                          </span>
                        )}
                      </div>
                      {!event.isAutomatic && (
                        <button
                          className="success-button home-complete-button"
                          disabled={
                            busyEventId === event.definition.id ||
                            presentation.completeDisabled
                          }
                          title={
                            presentation.disabledReason ||
                            `确认记录${event.definition.name}今天完成`
                          }
                          onClick={() => setPendingEvent(event)}
                        >
                          {busyEventId === event.definition.id
                            ? "记录中"
                            : presentation.completeLabel}
                        </button>
                      )}
                    </article>
                  );
                })}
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

          <section className="home-recent-section">
            <div className="home-section-heading">
              <div>
                <EmojiBadge name="archive" decorative />
                <h2>近期动态</h2>
              </div>
              <Link to="/archive">全部</Link>
            </div>
            {recentActivities.length ? (
              <div className="home-recent-list">
                {recentActivities.map((activity) => (
                  <Link
                    className="home-recent-item"
                    key={activity.id}
                    to={activity.href}
                    aria-label={`查看${activity.title}详情`}
                  >
                    <EmojiBadge
                      name={activity.icon}
                      decorative
                      className={`home-recent-icon ${activity.iconTone}`}
                    />
                    <div className="home-recent-copy">
                      <strong>{activity.title}</strong>
                      <span>
                        {formatRecentDate(activity.date)} · {activity.category}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                variant="empty"
                size="sm"
                title="最近还没有新记录"
                description="记下一个生活片段，它就会出现在这里。"
              />
            )}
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
