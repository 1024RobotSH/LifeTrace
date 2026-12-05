import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/delight/EmptyState";
import { CelebrationBurst } from "../../components/delight/CelebrationBurst";
import { DelightToast } from "../../components/delight/DelightToast";
import { emojiMap, emotionalCopy } from "../../emotion";
import { db } from "../../db/database";
import {
  createStatisticsService,
  type AnnualStatistics,
} from "../report/statistics-service";
import AnnualConfirmDialog from "./AnnualConfirmDialog";
import AnnualGoalDetail from "./AnnualGoalDetail";
import AnnualGoalForm from "./AnnualGoalForm";
import StatChartView from "./StatChartView";
import YearPicker from "./YearPicker";
import {
  buildAnnualStatCards,
  buildGoalInput,
  buildYearOverviews,
  goalMetaText,
  goalPercent,
  goalTone,
  goalValueText,
  type YearOverview,
} from "./annual-view";
import { createGoalService, type GoalProgress } from "./goal-service";
import { useAnnualStack } from "./useAnnualStack";

const service = createGoalService(db);
const statisticsService = createStatisticsService(db);

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

/**
 * 屏 4 年度（Tab 主屏）+ 屏 22/23/24 覆盖层。
 * I-05：年份切换不混入跨年数据（D6），子视图走覆盖层栈（D1/D3），
 * 目标业务字段与既有 goalService 保持不变（D6），达标庆祝沿用屏 10。
 */
export default function AnnualGoalsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [items, setItems] = useState<GoalProgress[]>([]);
  const [overallProgress, setOverallProgress] = useState<number | null>(null);
  const [stats, setStats] = useState<AnnualStatistics>();
  const [overviews, setOverviews] = useState<YearOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const prevProgressRef = useRef<number | null>(overallProgress);
  const prevGoalProgressRef = useRef(new Map<string, number>());
  const nav = useAnnualStack();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [summary, nextStats] = await Promise.all([
        service.getSummary(year),
        statisticsService.getAnnualStatistics(year),
      ]);
      setItems(summary.goals);
      setOverallProgress(summary.overallProgress);
      setStats(nextStats);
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

  useEffect(() => {
    let cancelled = false;
    const years = [1, 2, 3].map((offset) => year - offset);
    void Promise.all(
      years.map((value) => statisticsService.getAnnualStatistics(value)),
    )
      .then((results) => {
        if (cancelled) return;
        const map = new Map(results.map((item) => [item.year, item]));
        setOverviews(buildYearOverviews(year, map));
      })
      .catch(() => {
        if (!cancelled) setOverviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  useEffect(() => {
    const previous = prevProgressRef.current;
    if (
      overallProgress !== null &&
      overallProgress >= 1 &&
      (previous === null || previous < 1)
    ) {
      setCelebrate(true);
    }
    prevProgressRef.current = overallProgress;
  }, [overallProgress]);

  useEffect(() => {
    const previous = prevGoalProgressRef.current;
    if (
      previous.size > 0 &&
      items.some((item) => {
        const percent = goalPercent(item);
        const previousPercent = previous.get(item.goal.id);
        return (
          previousPercent !== undefined &&
          previousPercent < 100 &&
          percent >= 100
        );
      })
    ) {
      setCelebrate(true);
    }
    prevGoalProgressRef.current = new Map(
      items.map((item) => [item.goal.id, goalPercent(item)]),
    );
  }, [items]);

  const editView = [...nav.stack]
    .reverse()
    .find((view) => view.kind === "edit");
  const editing = editView?.kind === "edit"
    ? items.find((item) => item.goal.id === editView.id)?.goal
    : undefined;
  const detailView = [...nav.stack]
    .reverse()
    .find((view) => view.kind === "detail");
  const detail = detailView?.kind === "detail"
    ? items.find((item) => item.goal.id === detailView.id)
    : undefined;
  const deleteView = nav.top?.kind === "delete" ? nav.top : undefined;
  const deleting = deleteView
    ? items.find((item) => item.goal.id === deleteView.id)?.goal
    : undefined;
  const formVisible =
    nav.top?.kind === "form" ||
    nav.top?.kind === "edit" ||
    (nav.top?.kind === "delete" && Boolean(editing));

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      await reload();
      return true;
    } catch (actionError) {
      setError(getError(actionError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function selectYear(next: number) {
    setYear(next);
    nav.reset();
  }

  async function submitForm(data: FormData) {
    const draft = buildGoalInput(data, year, editing);
    const ok = await perform(
      () => (editing ? service.update(editing.id, draft) : service.create(draft)),
      editing ? "年度目标已更新。" : "年度目标已创建。",
    );
    if (ok) nav.pop();
  }

  const cards = stats ? buildAnnualStatCards(stats) : [];

  return (
    <>
      <main className="page-shell phase3-page annual-page">
        <header className="page-header annual-header">
          <button
            type="button"
            className="annual-year"
            aria-label="切换年份"
            onClick={() => nav.push({ kind: "year" })}
          >
            <strong>{year}</strong>
            <span>年度 ▾</span>
          </button>
          <Link
            to="/annual-report"
            className="report-entry"
            aria-label="年度报告"
          >
            <span aria-hidden="true">📝</span>
            <span>年度报告</span>
          </Link>
        </header>

        {error && (
          <p className="phase3-message error" role="alert">
            {error}
          </p>
        )}
        <DelightToast message={notice} onDone={() => setNotice("")} />

        <section className="goal-hero">
          <p className="lbl">🏆 年度整体进度</p>
          {overallProgress === null ? (
            <EmptyState
              variant="goal-celebration"
              size="sm"
              title="还没有设定今年的目标呢"
              description="立一个适合自己的小目标，慢慢来就好。"
              className="goal-empty"
            >
              <button className="secondary-button" onClick={() => nav.push({ kind: "form" })}>
                创建第一个目标
              </button>
            </EmptyState>
          ) : (
            <>
              <div className="pct">
                {Math.round(overallProgress * 100)}
                <small>%</small>
              </div>
              <div
                className="bar"
                role="progressbar"
                aria-label="年度整体进度"
                aria-valuenow={Math.round(overallProgress * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i style={{ width: `${overallProgress * 100}%` }} />
              </div>
              <div className="foot">
                <span>加权平均 · 共 {items.length} 个目标</span>
                <span>离目标更近一步 💪</span>
              </div>
            </>
          )}
        </section>

        <div className="sec-h">
          <span className="title">我的目标 🎯</span>
          <button
            type="button"
            className="more"
            aria-label="新增目标"
            onClick={() => nav.push({ kind: "form" })}
          >
            ＋ 新建
          </button>
        </div>

        {loading ? (
          <p className="tip" role="status">
            正在计算目标进度…
          </p>
        ) : items.length ? (
          items.map((item) => (
            <article className="goal" key={item.goal.id}>
              <div className="g">
                <div className="top">
                  <span
                    className={`ic tone-${goalTone(item.goal.goalType)}`}
                    aria-hidden="true"
                  >
                    {emojiMap[item.goal.goalType].emoji}
                  </span>
                  <span className="nm">
                    <h2>{item.goal.name}</h2>
                  </span>
                  <span className="val">{goalValueText(item)}</span>
                </div>
                <div
                  className={`bar${item.goal.goalType === "quantity" ? " o" : item.goal.goalType === "milestone" ? " b" : ""}`}
                  role="progressbar"
                  aria-label={`${item.goal.name}进度`}
                  aria-valuenow={goalPercent(item)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <i style={{ width: `${goalPercent(item)}%` }} />
                </div>
                <div className="meta">
                  <span>{goalMetaText(item)}</span>
                  <span>{goalPercent(item)}%</span>
                </div>
              </div>
              <button
                type="button"
                className="goal-open"
                aria-label={item.goal.name}
                onClick={() => nav.push({ kind: "detail", id: item.goal.id })}
              />
            </article>
          ))
        ) : (
          <p className="tip">这一年还没有目标，点「＋ 新建」定一个吧。</p>
        )}

        <div className="sec-h">
          <span className="title">年度统计 📈</span>
          <Link to="/annual-report" className="more">
            生成报告 ›
          </Link>
        </div>
        <div className="statgrid">
          {cards.map((card) => (
            <div className="sg-item" key={card.label}>
              <span className="sg-icon" aria-hidden="true">
                {card.emoji}
              </span>
              <span className="sg-title">{card.label}</span>
              <span className="sg-lines">
                {card.lines.map((line) => (
                  <span className="sg-line" key={line}>{line}</span>
                ))}
              </span>
              {card.chart && <StatChartView chart={card.chart} />}
            </div>
          ))}
        </div>
      </main>

      {nav.top?.kind === "year" && (
        <YearPicker
          year={year}
          overviews={overviews}
          onSelect={selectYear}
          onClose={nav.pop}
        />
      )}

      {formVisible && (
        <AnnualGoalForm
          year={year}
          editing={editing}
          busy={busy}
          onSubmit={(data) => void submitForm(data)}
          onClose={nav.pop}
          onDelete={
            editing
              ? () => nav.push({ kind: "delete", id: editing.id })
              : undefined
          }
        />
      )}

      {detail && nav.top?.kind === "detail" && (
        <AnnualGoalDetail
          item={detail}
          busy={busy}
          onClose={nav.pop}
          onEdit={() => nav.push({ kind: "edit", id: detail.goal.id })}
          onToggleMilestone={(milestoneId, checked) => {
            void perform(
              () =>
                service.updateMilestone(detail.goal.id, milestoneId, checked),
              "里程碑进度已更新。",
            );
          }}
        />
      )}

      {deleting && (
        <AnnualConfirmDialog
          title={`确定删除「${deleting.name}」吗？`}
          busy={busy}
          onCancel={nav.pop}
          onConfirm={() => {
            void perform(() => service.delete(deleting.id), "目标已移入回收站。").then(
              (ok) => {
                if (ok) nav.reset();
              },
            );
          }}
        >
          删除后该目标的进度不再计入年度统计。
          <br />
          删除后 30 天内仍保留在本地，之后将彻底清除。
        </AnnualConfirmDialog>
      )}

      {celebrate && (
        <div className="celebrate" role="dialog" aria-label="目标达成">
          <CelebrationBurst onDone={() => setCelebrate(false)} />
          <div className="trophy" aria-hidden="true">
            🏆
          </div>
          <h3>目标达成！🎉</h3>
          <p>这一年，你又向自己靠近了一步。</p>
          <div className="stats">
            <div>
              <b>{items.length}</b>
              个目标
            </div>
            <div>
              <b>{Math.round(overallProgress * 100)}%</b>
              整体进度
            </div>
            <div>
              <b>{stats?.goals.completedCount ?? 0}</b>
              已完成
            </div>
          </div>
          <button
            type="button"
            className="celebrate-cta"
            onClick={() => setCelebrate(false)}
          >
            太棒啦 ✨
          </button>
        </div>
      )}
    </>
  );
}
