import type { GoalProgress } from "./goal-service";
import { emojiMap } from "../../emotion";
import {
  goalHint,
  goalPercent,
  goalSourceTypeLabels,
  goalTypeLabels,
  goalValueText,
  sourceLabels,
} from "./annual-view";

type Props = {
  item: GoalProgress;
  busy: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleMilestone?: (milestoneId: string, completed: boolean) => void;
};

/** 屏 24 目标详情：Hero + 进度明细 + 自动/手动口径说明 */
export default function AnnualGoalDetail({
  item,
  busy,
  onClose,
  onEdit,
  onToggleMilestone,
}: Props) {
  const { goal } = item;
  const percent = goalPercent(item);
  const dataSources =
    goal.dataFilter.dataTypes
      .map((type) => goalSourceTypeLabels[type] ?? type)
      .join(" / ") || "手动录入";
  const criterion = goal.dataFilter.filters.mediaStatus
    ? "已完成状态去重"
    : "按记录日期归属年份";
  const entryHint =
    goal.dataSource === "manual"
      ? "手动目标：点右上角「编辑」，在表单中填写当前进度即可。"
      : goal.dataSource === "hybrid"
        ? "自动部分来自档案记录；点右上角「编辑」填写手动补充值，可与自动数据分开累计。"
        : "自动统计来自档案记录：先在「档案」录入并标记完成，完成日期在本年度内才计入；需要补录时可编辑目标，改为「自动 + 手动」。";
  const bookHint =
    goal.dataFilter.filters.mediaType === "book"
      ? "书籍按「娱乐行为」中的书籍作品统计，完成一本计 1 本；若统计的是专业知识书籍，请把数据来源改为「知识学习」。"
      : "";

  return (
    <section
      className="annual-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="目标详情"
    >
      <div className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回年度"
          onClick={onClose}
        >
          ‹
        </button>
        <h2>目标详情 🎯</h2>
        <button type="button" className="sub-header-act" onClick={onEdit}>
          编辑
        </button>
      </div>

      <div className="goal-hero goal-hero-detail">
        <p className="lbl">
          {emojiMap[goal.goalType].emoji} {goal.name}
        </p>
        <div className="pct">
          {percent}
          <small>%</small>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-label={`${goal.name}进度`}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <i style={{ width: `${percent}%` }} />
        </div>
        <p className="foot">
          <span>{goalValueText(item)}</span>
          <span>{goalHint(item)}</span>
        </p>
      </div>

      <div className="blk">
        <span>进度明细 📋</span>
        <span>{sourceLabels[goal.dataSource]}统计</span>
      </div>
      <div className="kv">
        <span className="k">数据来源</span>
        <span className="v">{dataSources}</span>
      </div>
      <div className="kv">
        <span className="k">统计口径</span>
        <span className="v">{criterion}</span>
      </div>
      <div className="kv">
        <span className="k">目标类型</span>
        <span className="v">
          {emojiMap[goal.goalType].emoji} {goalTypeLabels[goal.goalType]}
        </span>
      </div>
      <div className="kv">
        <span className="k">权重</span>
        <span className="v">{goal.weight.toFixed(1)}</span>
      </div>
      <div className="kv">
        <span className="k">自动部分</span>
        <span className="v">{item.automaticValue.toFixed(1)}</span>
      </div>
      <div className="kv">
        <span className="k">手动补充</span>
        <span className="v">{item.manualValue.toFixed(1)}</span>
      </div>

      {goal.milestones?.length ? (
        <div className="goal-detail-milestones">
          {goal.milestones.map((milestone) => (
            <label key={milestone.id} className="goal-milestone-row">
              <input
                type="checkbox"
                checked={milestone.completed}
                disabled={busy}
                onChange={(event) =>
                  onToggleMilestone?.(milestone.id, event.target.checked)
                }
              />
              {milestone.title}
            </label>
          ))}
        </div>
      ) : null}

      <p className="warn-box">
        ✍️ {entryHint}
        <br />
        💡 自动与手动数据分开记录、不重复累计；修改历史记录后进度实时重算。
        {bookHint && (
          <>
            <br />
            📖 {bookHint}
          </>
        )}
      </p>
    </section>
  );
}
