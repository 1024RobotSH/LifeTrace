import { useState, type FormEvent } from "react";
import { emojiMap } from "../../emotion";
import type { AnnualGoal, GoalDataSource, GoalType } from "../../db/models";
import { goalTone, goalTypeLabels, sourceLabels, statusLabels } from "./annual-view";

const sourceOptions = [
  { value: "mediaActivities", label: "娱乐行为" },
  { value: "knowledgeRecords", label: "知识学习" },
  { value: "travelRecords", label: "旅行记录" },
  { value: "eventOccurrences", label: "独立事件" },
] as const;

type Props = {
  year: number;
  editing?: AnnualGoal;
  busy: boolean;
  onSubmit: (data: FormData) => void;
  onClose: () => void;
  onDelete?: () => void;
};

/**
 * 屏 23 新建 / 编辑年度目标。
 * UI 按 §7.2 #39 / #20 / #18 / #19 重绘；业务字段与既有 goalService 完全一致。
 */
export default function AnnualGoalForm({
  year,
  editing,
  busy,
  onSubmit,
  onClose,
  onDelete,
}: Props) {
  const [goalType, setGoalType] = useState<GoalType>(
    editing?.goalType ?? "quantity",
  );
  const [dataSource, setDataSource] = useState<GoalDataSource>(
    editing?.dataSource ?? "automatic",
  );
  const [selectedSources, setSelectedSources] = useState<string[]>(
    editing?.dataFilter.dataTypes ?? ["mediaActivities"],
  );
  const [unit, setUnit] = useState(editing?.unit ?? "次");
  const isAmount = goalType === "quantity" && unit.trim() === "元";
  const effectiveDataSource = isAmount ? "manual" : dataSource;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget));
  }

  return (
    <section className="annual-overlay" role="dialog" aria-modal="true" aria-label="年度目标表单">
      <div className="sheet-head">
        <button
          type="button"
          className="sheet-x"
          aria-label="关闭目标表单"
          onClick={onClose}
        >
          ✕
        </button>
        <h1>{editing ? "编辑目标 🎯" : "新建目标 🎯"}</h1>
        <p>给这一年定个小目标</p>
      </div>
      <form className="form" onSubmit={(event) => void submit(event)}>
        <div className="field">
          <label htmlFor="goal-name">目标名称</label>
          <input
            id="goal-name"
            name="name"
            required
            defaultValue={editing?.name}
            placeholder="例如：看 30 部电影"
          />
        </div>
        <div className="field">
          <span className="field-label">目标类型</span>
          <div className="goal-type-pick" role="radiogroup" aria-label="目标类型">
            {(Object.keys(goalTypeLabels) as GoalType[]).map((type) => (
              <label className={`goal-type-chip tone-${goalTone(type)}`} key={type}>
                <input
                  type="radio"
                  name="goalType"
                  value={type}
                  checked={goalType === type}
                  onChange={() => {
                    setGoalType(type);
                    if (type === "milestone") setDataSource("manual");
                  }}
                />
                <span>
                  {emojiMap[type].emoji}{" "}
                  {goalTypeLabels[type].replace("型", "")}
                </span>
              </label>
            ))}
          </div>
        </div>
        {goalType !== "milestone" && (
          <div className="field">
            <span className="field-label">数据来源</span>
            <div className="sel-row">
              <select
                aria-label="进度来源"
                name="dataSource"
                value={effectiveDataSource}
                onChange={(event) =>
                  setDataSource(event.target.value as GoalDataSource)
                }
              >
                {Object.entries(sourceLabels).map(([value, label]) => (
                  <option
                    key={value}
                    value={value}
                    disabled={isAmount && value !== "manual"}
                  >
                    {label}
                  </option>
                ))}
              </select>
              <span className="sel-hint">改 ▾</span>
            </div>
          </div>
        )}
        {goalType !== "milestone" && (
          <div className="field">
            <label htmlFor="goal-target">
              {goalType === "habit"
                ? "每周期要求次数"
                : isAmount
                  ? "年度目标金额（元）"
                  : "目标值"}
            </label>
            <input
              id="goal-target"
              name="targetValue"
              type="number"
              min="0.01"
              step="any"
              required
              defaultValue={
                editing?.targetValue ?? (goalType === "habit" ? 3 : 1)
              }
            />
          </div>
        )}
        {goalType === "quantity" && (
          <div className="field">
            <label htmlFor="goal-unit">单位</label>
            <input
              id="goal-unit"
              name="unit"
              list="goal-unit-options"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="如：次、部、元"
            />
            <datalist id="goal-unit-options">
              <option value="次" />
              <option value="部" />
              <option value="本" />
              <option value="元" />
              <option value="公里" />
            </datalist>
            <p className="field-help">
              {isAmount
                ? "金额目标按元手动累计。例如：副业收入目标 50000 元，到账后更新累计收入。"
                : "次数、数量与金额均可累计；收入目标可将单位设为“元”。"}
            </p>
          </div>
        )}
        {goalType === "habit" && (
          <div className="field">
            <label htmlFor="goal-period">统计周期</label>
            <select
              id="goal-period"
              name="statisticPeriod"
              defaultValue={editing?.statisticPeriod ?? "week"}
            >
              <option value="week">每周</option>
              <option value="month">每月</option>
              <option value="quarter">每季度</option>
            </select>
          </div>
        )}
        {goalType === "milestone" && (
          <div className="field">
            <label htmlFor="goal-milestones">里程碑（每行一个阶段）</label>
            <textarea
              id="goal-milestones"
              name="milestones"
              required
              rows={4}
              defaultValue={editing?.milestones
                ?.map((item) => item.title)
                .join("\n")}
              placeholder={"完成课程\n完成练习项目"}
            />
            <div className="field">
              <label htmlFor="goal-current">当前完成阶段</label>
              <input
                id="goal-current"
                name="currentValue"
                type="number"
                min="0"
                defaultValue={0}
              />
            </div>
          </div>
        )}
        {effectiveDataSource === "manual" && goalType !== "milestone" && (
          <div className="field">
            <label htmlFor="goal-current-manual">
              {isAmount ? "当前累计收入（元）" : "当前进度"}
            </label>
            <input
              id="goal-current-manual"
              name="currentValue"
              type="number"
              min="0"
              step="any"
              defaultValue={
                editing && "currentValue" in editing ? editing.currentValue : 0
              }
            />
          </div>
        )}
        {effectiveDataSource === "hybrid" && goalType !== "milestone" && (
          <div className="field">
            <label htmlFor="goal-manual-increment">手动补充值</label>
            <input
              id="goal-manual-increment"
              name="manualIncrement"
              type="number"
              min="0"
              step="any"
              defaultValue={
                editing && "manualIncrement" in editing
                  ? editing.manualIncrement
                  : 0
              }
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="goal-year">年份</label>
          <input
            id="goal-year"
            name="year"
            type="number"
            min="1"
            max="9999"
            defaultValue={editing?.year ?? year}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="goal-weight">权重（默认，用于年度加权进度）</label>
          <input
            id="goal-weight"
            name="weight"
            type="number"
            min="0.01"
            step="any"
            required
            defaultValue={editing?.weight ?? 1}
          />
        </div>
        <div className="field">
          <label htmlFor="goal-status">目标状态</label>
          <select
            id="goal-status"
            name="goalStatus"
            defaultValue={editing?.status ?? "in-progress"}
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="goal-start">开始日期</label>
          <input
            id="goal-start"
            name="startDate"
            type="date"
            defaultValue={editing?.startDate ?? `${year}-01-01`}
          />
        </div>
        <div className="field">
          <label htmlFor="goal-end">截止日期</label>
          <input
            id="goal-end"
            name="endDate"
            type="date"
            defaultValue={editing?.endDate ?? `${year}-12-31`}
          />
        </div>
        <div className="field">
          <label htmlFor="goal-description">目标说明</label>
          <textarea
            id="goal-description"
            name="description"
            rows={2}
            defaultValue={editing?.description}
          />
        </div>
        {effectiveDataSource !== "manual" && goalType !== "milestone" && (
          <fieldset className="goal-source-picker">
            <legend>自动统计的数据来源（可多选）</legend>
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
          </fieldset>
        )}
        {effectiveDataSource !== "manual" &&
          goalType !== "milestone" &&
          selectedSources.includes("mediaActivities") && (
            <div className="field">
              <label htmlFor="goal-media-type">娱乐类型</label>
              <select
                id="goal-media-type"
                name="mediaType"
                defaultValue={
                  editing?.dataFilter.filters.mediaType?.toString() ?? ""
                }
              >
                <option value="">全部娱乐</option>
                <option value="movie">电影</option>
                <option value="series">剧集</option>
                <option value="variety">综艺</option>
                <option value="documentary">纪录片</option>
                <option value="book">书籍</option>
              </select>
              <p className="field-help">
                书籍也按「娱乐行为」统计：在档案中完成一本计 1 本；专业知识书籍请改用「知识学习」来源。
              </p>
            </div>
          )}
        {effectiveDataSource !== "manual" &&
          goalType !== "milestone" &&
          selectedSources.includes("knowledgeRecords") && (
            <div className="field">
              <label htmlFor="goal-domain">知识领域筛选</label>
              <input
                id="goal-domain"
                name="domainFilter"
                defaultValue={editing?.dataFilter.filters.domain?.toString()}
                placeholder="留空表示全部领域"
              />
            </div>
          )}
        <p className="tip tip-form">
          {isAmount
            ? "金额目标使用手动累计，不关联娱乐、知识或事件记录。"
            : "自动目标实时计算、不存进度值；手动目标才存储录入值 ✍️"}
        </p>
        <button className="save-btn" type="submit" disabled={busy}>
          {busy ? "保存中…" : "保存目标"}
          <span aria-hidden="true"> ✨</span>
        </button>
        {editing && onDelete && (
          <button className="danger-btn" type="button" onClick={onDelete}>
            删除这个目标
          </button>
        )}
      </form>
    </section>
  );
}
