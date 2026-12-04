import { useState, type FormEvent } from "react";
import type { EventDefinition, EventPeriodUnit } from "../../db/models";
import { emojiMap } from "../../emotion";
import { formatLocalDate } from "../../utils/date";
import type { EventDefinitionDraft } from "./cadence-service";
import type { CadenceData } from "./useCadenceData";
import { iconChoices } from "./cadence-view";

type EventFormProps = {
  cadence: CadenceData;
  definition?: EventDefinition;
  onClose: () => void;
  onSaved: () => void;
  /** 屏 20 → 屏 21；G3 预埋入口，确认层由 G4 落地 */
  onDelete?: () => void;
};

/**
 * 屏 18 新建 / 屏 20 编辑事件定义（I-04 G3）。
 * 版式：§7.2 #39 sheet-head + #20 form + #18 field + #19 save-btn；
 * 20 追加 #16 warn-box 与 #28 danger-btn。
 */
export function CadenceEventForm({
  cadence,
  definition,
  onClose,
  onSaved,
  onDelete,
}: EventFormProps) {
  const [error, setError] = useState("");
  const isEdit = Boolean(definition);
  const isAutomatic = definition?.kind === "automatic";
  const title = isAutomatic
    ? "设置自动事件 ⚙️"
    : isEdit
      ? "编辑事件 ⚙️"
      : "新建事件 ⏰";

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setError("");
    const data = new FormData(formEvent.currentTarget);

    if (isAutomatic && definition) {
      const ok = await cadence.setDefinitionPatch(
        definition.id,
        { enabled: data.get("enabled") === "on" },
        "事件设置已更新。",
      );
      if (ok) onSaved();
      else setError(cadence.error);
      return;
    }

    const periodValue = String(data.get("periodValue") ?? "");
    const companionId = String(data.get("companionId") ?? "");
    const firstOccurredDate = String(data.get("firstOccurredDate") ?? "");
    const draft: EventDefinitionDraft = {
      name: String(data.get("name") ?? ""),
      category: String(data.get("category") ?? ""),
      iconKey: String(data.get("iconKey") ?? "maintenance") as
        EventDefinitionDraft["iconKey"],
      showOnHome: data.get("showOnHome") === "on",
      enabled: data.get("enabled") === "on",
      firstOccurredDate: firstOccurredDate || undefined,
      period: periodValue
        ? {
            unit: String(
              data.get("periodUnit") ?? "days",
            ) as EventPeriodUnit,
            value: Number(periodValue),
          }
        : undefined,
      reminderThresholdDays:
        periodValue && data.get("reminderThresholdDays")
          ? Number(data.get("reminderThresholdDays"))
          : undefined,
    };
    if (companionId) draft.companionId = companionId;
    const ok = await cadence.saveDefinition(draft, definition?.id);
    if (ok) onSaved();
    else setError(cadence.error);
  }

  return (
    <div
      className="cadence-overlay cadence-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="sheet-head">
        <button
          type="button"
          className="sheet-x"
          aria-label="关闭"
          onClick={onClose}
        >
          ✕
        </button>
        <h1>{title}</h1>
        {!isEdit && <p>给重要的事设置一个节奏</p>}
      </div>

      <form className="form" onSubmit={(formEvent) => void submit(formEvent)}>
        <div className="field">
          <label htmlFor="cadence-name">事件名称</label>
          <input
            id="cadence-name"
            name="name"
            required
            disabled={isAutomatic}
            defaultValue={definition?.name}
            placeholder="例如：车辆保养"
          />
        </div>

        <div className="field">
          <span className="field-label">图标</span>
          <div className="icon-pick-row" role="radiogroup" aria-label="图标">
            {iconChoices.map((key) => {
              const emoji = emojiMap[key].emoji;
              return (
                <label className="icon-pick" key={key}>
                  <input
                    type="radio"
                    name="iconKey"
                    value={key}
                    aria-label={`${emoji} ${emojiMap[key].label}`}
                    defaultChecked={
                      (definition?.iconKey ?? "maintenance") === key
                    }
                    disabled={isAutomatic}
                  />
                  <span aria-hidden="true">{emoji}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label htmlFor="cadence-category">分类（可选）</label>
          <input
            id="cadence-category"
            name="category"
            disabled={isAutomatic}
            defaultValue={definition?.category}
            placeholder="生活 / 健康"
          />
        </div>

        <div className="field">
          <span className="field-label">重复周期 🔁</span>
          <div className="sel-row">
            <span>每</span>
            <input
              aria-label="周期数值"
              name="periodValue"
              type="number"
              min="1"
              disabled={isAutomatic}
              defaultValue={definition?.period?.value}
              placeholder="周期数值"
            />
            <select
              aria-label="周期单位"
              name="periodUnit"
              disabled={isAutomatic}
              defaultValue={definition?.period?.unit ?? "days"}
            >
              <option value="days">天</option>
              <option value="months">个月</option>
              <option value="year">年</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="cadence-reminder">提醒阈值</label>
          <div className="sel-row">
            <input
              id="cadence-reminder"
              name="reminderThresholdDays"
              type="number"
              min="0"
              disabled={isAutomatic}
              defaultValue={
                definition
                  ? definition.reminderThresholdDays
                  : cadence.preferences.leadDays
              }
              placeholder="提前天数"
            />
            <span>天</span>
          </div>
          <p className="tip tip-form">
            仅应用内提醒，第一阶段不申请系统通知 🔔
          </p>
        </div>

        {!isAutomatic && (
          <div className="field">
            <label htmlFor="cadence-first-occurred">首次发生日期</label>
            <input
              id="cadence-first-occurred"
              name="firstOccurredDate"
              type="date"
              required
              defaultValue={definition?.firstOccurredDate ?? formatLocalDate()}
            />
          </div>
        )}

        <label className="sel-row switch-row">
          <span>首页展示</span>
          <input
            className="switch"
            type="checkbox"
            role="switch"
            name="showOnHome"
            disabled={isAutomatic}
            defaultChecked={definition?.showOnHome ?? true}
          />
        </label>
        <label className="sel-row switch-row">
          <span>启用事件</span>
          <input
            className="switch"
            type="checkbox"
            role="switch"
            name="enabled"
            defaultChecked={definition?.enabled ?? true}
          />
        </label>

        {isAutomatic && (
          <p className="tip tip-form">
            自动关联事件由已有档案记录计算，名称与图标不可修改。
          </p>
        )}
        {isEdit && !isAutomatic && (
          <p className="warn-box">
            ⚠️ 修改周期只影响后续提醒计算，已有历史记录保持不变。
          </p>
        )}
        {error && (
          <p className="warn-box error" role="alert">
            {error}
          </p>
        )}

        <button className="save-btn" type="submit" disabled={cadence.busy}>
          {isAutomatic ? "保存设置 ✨" : isEdit ? "保存修改 ✨" : "保存事件 ✨"}
        </button>
        {isEdit && !isAutomatic && onDelete && (
          <button
            className="danger-btn"
            type="button"
            disabled={cadence.busy}
            onClick={onDelete}
          >
            🗑️ 删除这个事件
          </button>
        )}
      </form>
    </div>
  );
}
