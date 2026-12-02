import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type {
  AnnualGoal,
  GoalDataSource,
  GoalStatisticPeriod,
  GoalType,
  GoalStatus,
} from "../../db/models";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { EmptyState } from "../../components/delight/EmptyState";
import { CelebrationBurst } from "../../components/delight/CelebrationBurst";
import { DelightToast } from "../../components/delight/DelightToast";
import { emotionalCopy } from "../../emotion";
import { db } from "../../db/database";
import {
  createGoalService,
  type GoalCreateInput,
  type GoalProgress,
} from "./goal-service";

const service = createGoalService(db);
const typeLabels: Record<GoalType, string> = {
  quantity: "数量型",
  time: "时间型",
  milestone: "里程碑",
  habit: "习惯型",
};
const sourceLabels: Record<GoalDataSource, string> = {
  automatic: "自动统计",
  manual: "手动更新",
  hybrid: "自动 + 手动补充",
};
const statusLabels: Record<GoalStatus, string> = {
  "not-started": "未开始",
  "in-progress": "进行中",
  completed: "已完成",
  paused: "已暂停",
};
const sourceOptions = [
  { value: "mediaActivities", label: "影音行为" },
  { value: "knowledgeRecords", label: "知识学习" },
  { value: "travelRecords", label: "旅行记录" },
  { value: "eventOccurrences", label: "独立事件" },
] as const;

function getError(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

function progressText(item: GoalProgress): string {
  if (item.goal.goalType === "milestone") {
    return `${item.currentValue} / ${item.goal.milestones?.length ?? 0} 个阶段`;
  }
  if (item.goal.goalType === "habit") {
    return `${item.completedPeriods ?? 0} / ${item.totalPeriods ?? 0} 个周期达标`;
  }
  const suffix =
    item.goal.goalType === "time" ? " 小时" : ` ${item.goal.unit ?? "次"}`;
  if (item.goal.dataSource === "hybrid") {
    return `自动 ${item.automaticValue.toFixed(1)}${suffix} + 手动 ${item.manualValue.toFixed(1)}${suffix}`;
  }
  return `${item.currentValue.toFixed(item.goal.goalType === "time" ? 1 : 0)} / ${item.goal.targetValue}${suffix}`;
}

export default function AnnualGoalsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [items, setItems] = useState<GoalProgress[]>([]);
  const [overallProgress, setOverallProgress] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<AnnualGoal>();
  const [goalType, setGoalType] = useState<GoalType>("quantity");
  const [dataSource, setDataSource] = useState<GoalDataSource>("automatic");
  const [selectedSources, setSelectedSources] = useState<string[]>([
    "mediaActivities",
  ]);
  const [celebrate, setCelebrate] = useState(false);
  const prevProgressRef = useRef<number | null>(overallProgress);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const summary = await service.getSummary(year);
      setItems(summary.goals);
      setOverallProgress(summary.overallProgress);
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

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      setShowForm(false);
      setEditingGoal(undefined);
      await reload();
    } catch (actionError) {
      setError(getError(actionError));
    } finally {
      setBusy(false);
    }
  }

  function startCreate() {
    setEditingGoal(undefined);
    setGoalType("quantity");
    setDataSource("automatic");
    setSelectedSources(["mediaActivities"]);
    setShowForm(true);
  }

  function startEdit(goal: AnnualGoal) {
    setEditingGoal(goal);
    setGoalType(goal.goalType);
    setDataSource(goal.dataSource);
    setSelectedSources(goal.dataFilter.dataTypes);
    setShowForm(true);
  }

  function buildInput(data: FormData): GoalCreateInput {
    const selectedType = (String(data.get("goalType") ?? goalType) ||
      goalType) as GoalType;
    const selectedDataSource =
      selectedType === "milestone"
        ? "manual"
        : (String(data.get("dataSource") ?? dataSource) as GoalDataSource);
    const milestoneLines = String(data.get("milestones") ?? "")
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean);
    const milestones =
      selectedType === "milestone"
        ? milestoneLines.map((title) => {
            const existing = editingGoal?.milestones?.find(
              (item) => item.title === title,
            );
            return (
              existing ?? { id: crypto.randomUUID(), title, completed: false }
            );
          })
        : undefined;
    const dataTypes =
      selectedDataSource === "manual"
        ? []
        : data.getAll("dataTypes").map(String);
    const mediaType = String(data.get("mediaType") ?? "");
    const mediaStatus = String(data.get("mediaStatusFilter") ?? "");
    const domain = String(data.get("domainFilter") ?? "");
    const knowledgeStatus = String(data.get("knowledgeStatusFilter") ?? "");
    const scope = String(data.get("scopeFilter") ?? "");
    const filters: Record<string, string | number | boolean | string[]> = {};
    if (mediaType) filters.mediaType = mediaType;
    if (mediaStatus) filters.mediaStatus = mediaStatus;
    if (domain) filters.domain = domain;
    if (knowledgeStatus) filters.knowledgeStatus = knowledgeStatus;
    if (scope) filters.scope = scope;
    if (mediaStatus === "completed") {
      filters.dateField = "completionDate";
    }
    const shared = {
      name: String(data.get("name") ?? ""),
      year: Number(data.get("year") ?? year),
      goalType: selectedType,
      targetValue:
        selectedType === "milestone"
          ? undefined
          : Number(data.get("targetValue")),
      unit: selectedType === "time" ? "小时" : String(data.get("unit") ?? "次"),
      startDate: String(data.get("startDate") ?? "") || undefined,
      endDate: String(data.get("endDate") ?? "") || undefined,
      description: String(data.get("description") ?? "") || undefined,
      weight: data.get("weight") ? Number(data.get("weight")) : 1,
      dataFilter: { dataTypes, filters },
      statisticPeriod:
        selectedType === "habit"
          ? (String(
              data.get("statisticPeriod") ?? "week",
            ) as GoalStatisticPeriod)
          : undefined,
      milestones,
      status: String(data.get("goalStatus") ?? "in-progress") as GoalStatus,
    };
    if (selectedType === "milestone") {
      return {
        ...shared,
        goalType: "milestone",
        dataSource: "manual",
        dataFilter: { dataTypes: [], filters: {} },
        currentValue: Number(data.get("currentValue") ?? 0),
      };
    }
    if (selectedDataSource === "manual") {
      return {
        ...shared,
        goalType: selectedType,
        dataSource: "manual",
        dataFilter: { dataTypes: [], filters: {} },
        currentValue: Number(data.get("currentValue") ?? 0),
      };
    }
    if (selectedDataSource === "hybrid") {
      return {
        ...shared,
        goalType: selectedType,
        dataSource: "hybrid",
        manualIncrement: Number(data.get("manualIncrement") ?? 0),
      };
    }
    return { ...shared, goalType: selectedType, dataSource: "automatic" };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = buildInput(data);
    await perform(
      async () => {
        if (editingGoal) await service.update(editingGoal.id, draft);
        else await service.create(draft);
      },
      editingGoal ? "年度目标已更新。" : "年度目标已创建。",
    );
  }

  const currentYear = new Date().getFullYear();

  return (
    <main className="page-shell phase3-page">
      <header className="page-header">
        <EmojiBadge name="report" className="page-emoji" />
        <div>
          <h1>年度考核</h1>
          <p>设一个适合自己的小目标，慢慢来就好</p>
        </div>
        <Link to="/annual-report" className="report-entry" aria-label="生成年度报告">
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
      <div className="goal-year-toolbar">
        <label>
          目标年份
          <select
            aria-label="目标年份"
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          >
            {Array.from(
              { length: 11 },
              (_, index) => currentYear - 5 + index,
            ).map((value) => (
              <option key={value} value={value}>
                {value} 年
              </option>
            ))}
          </select>
        </label>
        <button className="primary-button" onClick={startCreate}>
          新增目标
        </button>
      </div>

      <section className="goal-overview celebration">
        {celebrate && <CelebrationBurst onDone={() => setCelebrate(false)} />}
        <span className="goal-overview-label">年度目标整体进度</span>
        {overallProgress === null ? (
          <EmptyState
            variant="goal-celebration"
            size="sm"
            title="还没有设定今年的目标呢"
            description="立一个适合自己的小目标，慢慢来就好。"
            className="goal-empty"
          >
            <button className="secondary-button" onClick={startCreate}>
              创建第一个目标
            </button>
          </EmptyState>
        ) : (
          <>
            <div className="goal-progress-number">
              {Math.round(overallProgress * 100)}%
            </div>
            <div
              className="goal-progress-track"
              role="progressbar"
              aria-valuenow={Math.round(overallProgress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${overallProgress * 100}%` }} />
            </div>
            <p>按目标权重加权计算，单项目标进度最高按 100% 计入。</p>
            {overallProgress >= 1 && (
              <p className="goal-celebration" role="status">
                所有目标都达成啦，太棒了！ 🎉
              </p>
            )}
          </>
        )}
      </section>

      {showForm && (
        <form
          className="phase3-form goal-form"
          onSubmit={(event) => void submit(event)}
        >
          <h2>{editingGoal ? "编辑年度目标" : "创建年度目标"}</h2>
          <div className="phase3-form-grid">
            <label>
              目标名称
              <input
                name="name"
                required
                defaultValue={editingGoal?.name}
                placeholder="例如：每周学习三次"
              />
            </label>
            <label>
              年份
              <input
                name="year"
                type="number"
                min="1"
                max="9999"
                defaultValue={editingGoal?.year ?? year}
                required
              />
            </label>
            <label>
              目标类型
              <select
                name="goalType"
                value={goalType}
                disabled={Boolean(editingGoal)}
                onChange={(event) => {
                  const next = event.target.value as GoalType;
                  setGoalType(next);
                  if (next === "milestone") setDataSource("manual");
                }}
              >
                {Object.entries(typeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {goalType !== "milestone" && (
              <label>
                进度来源
                <select
                  name="dataSource"
                  value={dataSource}
                  disabled={Boolean(editingGoal)}
                  onChange={(event) =>
                    setDataSource(event.target.value as GoalDataSource)
                  }
                >
                  {Object.entries(sourceLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {goalType !== "milestone" && (
              <label>
                {goalType === "habit" ? "每周期要求次数" : "目标值"}
                <input
                  name="targetValue"
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  defaultValue={
                    editingGoal?.targetValue ?? (goalType === "habit" ? 3 : 1)
                  }
                />
              </label>
            )}
            {goalType === "quantity" && (
              <label>
                单位
                <input name="unit" defaultValue={editingGoal?.unit ?? "次"} />
              </label>
            )}
            {goalType === "time" && (
              <label>
                单位
                <input value="小时（来源分钟自动换算）" readOnly />
              </label>
            )}
            {goalType === "habit" && (
              <label>
                统计周期
                <select
                  name="statisticPeriod"
                  defaultValue={editingGoal?.statisticPeriod ?? "week"}
                >
                  <option value="week">每周</option>
                  <option value="month">每月</option>
                  <option value="quarter">每季度</option>
                </select>
              </label>
            )}
            {goalType === "milestone" && (
              <label className="phase3-span-all">
                里程碑（每行一个阶段）
                <textarea
                  name="milestones"
                  required
                  rows={4}
                  defaultValue={editingGoal?.milestones
                    ?.map((item) => item.title)
                    .join("\n")}
                  placeholder={"完成课程\n完成练习项目"}
                />
              </label>
            )}
            {dataSource === "manual" && goalType !== "milestone" && (
              <label>
                当前进度
                <input
                  name="currentValue"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={
                    editingGoal && "currentValue" in editingGoal
                      ? editingGoal.currentValue
                      : 0
                  }
                />
              </label>
            )}
            {dataSource === "hybrid" && goalType !== "milestone" && (
              <label>
                手动补充值
                <input
                  name="manualIncrement"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={
                    editingGoal && "manualIncrement" in editingGoal
                      ? editingGoal.manualIncrement
                      : 0
                  }
                />
              </label>
            )}
            <label>
              权重
              <input
                name="weight"
                type="number"
                min="0.01"
                step="any"
                required
                defaultValue={editingGoal?.weight ?? 1}
              />
            </label>
            <label>
              开始日期
              <input
                name="startDate"
                type="date"
                defaultValue={editingGoal?.startDate ?? `${year}-01-01`}
              />
            </label>
            <label>
              截止日期
              <input
                name="endDate"
                type="date"
                defaultValue={editingGoal?.endDate ?? `${year}-12-31`}
              />
            </label>
            <label>
              目标状态
              <select
                name="goalStatus"
                defaultValue={editingGoal?.status ?? "in-progress"}
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="phase3-span-all">
              目标说明
              <textarea
                name="description"
                rows={2}
                defaultValue={editingGoal?.description}
              />
            </label>
          </div>
          {dataSource !== "manual" && goalType !== "milestone" && (
            <fieldset className="goal-source-picker">
              <legend>自动统计的数据来源（可多选）</legend>
              <div>
                {sourceOptions.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      name="dataTypes"
                      value={option.value}
                      checked={selectedSources.includes(option.value)}
                      onChange={(event) => {
                        setSelectedSources((current) =>
                          event.target.checked
                            ? [...current, option.value]
                            : current.filter((value) => value !== option.value),
                        );
                      }}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {dataSource !== "manual" &&
            goalType !== "milestone" &&
            selectedSources.includes("mediaActivities") && (
              <div className="goal-filters">
                <label>
                  影音类型
                  <select
                    name="mediaType"
                    defaultValue={
                      editingGoal?.dataFilter.filters.mediaType?.toString() ??
                      ""
                    }
                  >
                    <option value="">全部影音</option>
                    <option value="movie">电影</option>
                    <option value="series">剧集</option>
                    <option value="variety">综艺</option>
                    <option value="documentary">纪录片</option>
                    <option value="book">书籍</option>
                  </select>
                </label>
                <label>
                  行为状态
                  <select
                    name="mediaStatusFilter"
                    defaultValue={
                      editingGoal?.dataFilter.filters.mediaStatus?.toString() ??
                      editingGoal?.dataFilter.filters.status?.toString() ??
                      (goalType === "quantity" ? "completed" : "")
                    }
                  >
                    <option value="">全部状态</option>
                    <option value="completed">已完成</option>
                    <option value="in-progress">进行中</option>
                  </select>
                </label>
              </div>
            )}
          {dataSource !== "manual" &&
            goalType !== "milestone" &&
            selectedSources.includes("knowledgeRecords") && (
              <div className="goal-filters">
                <label>
                  知识领域筛选
                  <input
                    name="domainFilter"
                    defaultValue={editingGoal?.dataFilter.filters.domain?.toString()}
                    placeholder="留空表示全部领域"
                  />
                </label>
                <label>
                  学习状态
                  <select
                    name="knowledgeStatusFilter"
                    defaultValue={
                      editingGoal?.dataFilter.filters.knowledgeStatus?.toString() ??
                      ""
                    }
                  >
                    <option value="">全部状态</option>
                    <option value="planned">计划中</option>
                    <option value="in-progress">学习中</option>
                    <option value="mastered">已掌握</option>
                    <option value="review">待复习</option>
                  </select>
                </label>
              </div>
            )}
          {dataSource !== "manual" &&
            goalType !== "milestone" &&
            selectedSources.includes("travelRecords") && (
              <div className="goal-filters">
                <label>
                  旅行范围
                  <select
                    name="scopeFilter"
                    defaultValue={
                      editingGoal?.dataFilter.filters.scope?.toString() ?? ""
                    }
                  >
                    <option value="">全部范围</option>
                    <option value="local">本地</option>
                    <option value="out-of-town">外地</option>
                  </select>
                </label>
              </div>
            )}
          <div className="phase3-actions">
            <button className="primary-button" type="submit" disabled={busy}>
              保存目标
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingGoal(undefined);
              }}
            >
              取消
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p role="status">正在计算目标进度…</p>
      ) : items.length ? (
        <div className="goal-list">
          {items.map((item) => (
            <article className="goal-card" key={item.goal.id}>
              <div className="goal-card-heading">
                <div>
                  <span className="goal-type-label">
                    {typeLabels[item.goal.goalType]}
                  </span>
                  <h2>{item.goal.name}</h2>
                </div>
                <span className={`goal-status status-${item.goal.status}`}>
                  {statusLabels[item.goal.status]}
                </span>
              </div>
              <p className="goal-description">
                {item.goal.description ||
                  `${sourceLabels[item.goal.dataSource]} · 权重 ${item.goal.weight}`}
              </p>
              <div className="goal-card-value">
                <strong>{progressText(item)}</strong>
                {item.goal.goalType !== "milestone" &&
                  item.goal.goalType !== "habit" && (
                    <span>
                      目标 {item.goal.targetValue} {item.goal.unit}
                    </span>
                  )}
              </div>
              <div
                className="goal-progress-track"
                role="progressbar"
                aria-valuenow={Math.round(item.ratio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${item.ratio * 100}%` }} />
              </div>
              {item.exceeded && (
                <p className="goal-exceeded">
                  超额完成，实际进度{" "}
                  {item.currentValue.toFixed(
                    item.goal.goalType === "time" ? 1 : 0,
                  )}{" "}
                  {item.goal.unit} 🎉
                </p>
              )}
              {item.goal.goalType === "milestone" &&
                item.goal.milestones?.map((milestone) => (
                  <label className="milestone-row" key={milestone.id}>
                    <input
                      type="checkbox"
                      checked={milestone.completed}
                      onChange={(event) =>
                        void perform(
                          () =>
                            service.updateMilestone(
                              item.goal.id,
                              milestone.id,
                              event.target.checked,
                            ),
                          "里程碑进度已更新。",
                        )
                      }
                    />
                    {milestone.title}
                  </label>
                ))}
              {item.goal.dataSource === "hybrid" && (
                <p className="goal-source-note">
                  自动计算{" "}
                  {item.automaticValue.toFixed(
                    item.goal.goalType === "time" ? 1 : 0,
                  )}{" "}
                  + 手动补充{" "}
                  {item.manualValue.toFixed(
                    item.goal.goalType === "time" ? 1 : 0,
                  )}
                </p>
              )}
              <div className="phase3-actions">
                <button
                  className="text-button"
                  onClick={() => startEdit(item.goal)}
                >
                  编辑
                </button>
                <button
                  className="text-button danger"
                  onClick={() => {
                    if (window.confirm(`删除年度目标「${item.goal.name}」？`))
                      void perform(
                        () => service.delete(item.goal.id),
                        "目标已移入回收站。",
                      );
                  }}
                >
                  删除
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </main>
  );
}
