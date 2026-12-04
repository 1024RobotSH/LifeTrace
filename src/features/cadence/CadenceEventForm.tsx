import { useState, type FormEvent } from "react";
import type { EventDefinition, EventPeriodUnit } from "../../db/models";
import { emojiMap, type EmojiKey } from "../../emotion";
import type { EventDefinitionDraft } from "./cadence-service";
import type { CadenceData } from "./useCadenceData";
import { iconChoices } from "./cadence-view";

type EventFormProps = {
  cadence: CadenceData;
  definition?: EventDefinition;
  onClose: () => void;
  onSaved: () => void;
};

/**
 * 屏 18 / 20 事件定义表单（I-04 G1：先承接原有字段，G3 按 §7.2 #18/#19/#20/#39 重绘）。
 */
export function CadenceEventForm({
  cadence,
  definition,
  onClose,
  onSaved,
}: EventFormProps) {
  const [error, setError] = useState("");
  const isEdit = Boolean(definition);
  const isAutomatic = definition?.kind === "automatic";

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
    const draft: EventDefinitionDraft = {
      name: String(data.get("name") ?? ""),
      category: String(data.get("category") ?? ""),
      iconKey: String(data.get("iconKey") ?? "maintenance") as EmojiKey,
      showOnHome: data.get("showOnHome") === "on",
      enabled: data.get("enabled") === "on",
      period: periodValue
        ? {
            unit: String(
              data.get("periodUnit") ?? "days",
            ) as EventPeriodUnit,
            value: Number(periodValue),
          }
        : undefined,
      reminderThresholdDays: data.get("reminderThresholdDays")
        ? Number(data.get("reminderThresholdDays"))
        : undefined,
    };
    if (companionId) draft.companionId = companionId;
    const ok = await cadence.saveDefinition(draft, definition?.id);
    if (ok) onSaved();
    else setError(cadence.error);
  }

  const title = isAutomatic ? "设置自动事件" : isEdit ? "编辑事件" : "新建事件";

  return (
    <div
      className="cadence-overlay cadence-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="sub-header">
        <button type="button" className="bk" aria-label="关闭" onClick={onClose}>
          ✕
        </button>
        <h2>{title}</h2>
      </div>

      <form className="phase3-form" onSubmit={(formEvent) => void submit(formEvent)}>
        <div className="phase3-form-grid">
          <label>
            事件名称
            <input
              name="name"
              required
              disabled={isAutomatic}
              defaultValue={definition?.name}
              placeholder="例如：车辆保养"
            />
          </label>
          <label>
            分类
            <input
              name="category"
              disabled={isAutomatic}
              defaultValue={definition?.category}
              placeholder="生活 / 健康"
            />
          </label>
          <label>
            图标
            <select
              name="iconKey"
              disabled={isAutomatic}
              defaultValue={definition?.iconKey ?? "maintenance"}
            >
              {iconChoices.map((key) => (
                <option key={key} value={key}>
                  {emojiMap[key].emoji} {emojiMap[key].label}
                </option>
              ))}
            </select>
          </label>
          <label>
            提前提醒天数
            <input
              name="reminderThresholdDays"
              type="number"
              min="0"
              disabled={isAutomatic}
              defaultValue={definition?.reminderThresholdDays}
            />
          </label>
          <fieldset disabled={isAutomatic}>
            <legend>目标周期（可选）</legend>
            <div className="phase3-inline-inputs">
              <select
                aria-label="周期单位"
                name="periodUnit"
                defaultValue={definition?.period?.unit ?? "days"}
              >
                <option value="days">天</option>
                <option value="months">个月</option>
                <option value="year">年</option>
              </select>
              <input
                aria-label="周期数值"
                name="periodValue"
                type="number"
                min="1"
                defaultValue={definition?.period?.value}
                placeholder="周期数值"
              />
            </div>
          </fieldset>
          <label className="phase3-checkbox">
            <input
              type="checkbox"
              name="showOnHome"
              disabled={isAutomatic}
              defaultChecked={definition?.showOnHome ?? true}
            />
            首页展示
          </label>
          <label className="phase3-checkbox">
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={definition?.enabled ?? true}
            />
            启用事件
          </label>
        </div>
        {isAutomatic && (
          <p className="phase3-help">
            自动关联事件由已有档案记录计算，只能停用或启用。
          </p>
        )}
        {error && (
          <p className="phase3-message error" role="alert">
            {error}
          </p>
        )}
        <div className="phase3-actions">
          <button
            className="primary-button"
            type="submit"
            disabled={cadence.busy}
          >
            保存事件
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={onClose}
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
