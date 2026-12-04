import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import type { EventOccurrence } from "../../db/models";
import { emotionalCopy } from "../../emotion";
import { formatLocalDate } from "../../utils/date";
import { createCadenceService, type CadenceEvent } from "./cadence-service";
import { db } from "../../db/database";
import {
  AttachmentField,
  AttachmentGallery,
} from "../attachments/AttachmentField";
import type { CadenceData } from "./useCadenceData";
import {
  automaticLabels,
  buildEventMeta,
  formatPeriod,
} from "./cadence-view";

const service = createCadenceService(db);

type EventDetailProps = {
  eventId: string;
  cadence: CadenceData;
  onClose: () => void;
  onEdit: (id: string) => void;
};

/**
 * 屏 19 事件详情（I-04 G1：先承接原侧栏详情，G2 按 DESIGN §7.2 #8/#12 重绘）。
 */
export function CadenceEventDetail({
  eventId,
  cadence,
  onClose,
  onEdit,
}: EventDetailProps) {
  const [event, setEvent] = useState<CadenceEvent>();
  const [occurrences, setOccurrences] = useState<EventOccurrence[]>([]);
  const [editingOccurrence, setEditingOccurrence] = useState<EventOccurrence>();
  const [showOccurrenceForm, setShowOccurrenceForm] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const detail = await service.getEventDetail(eventId);
    if (!detail) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setEvent(detail.event);
    setOccurrences(detail.occurrences);
  }, [eventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // cadence.events 变化（新增/编辑/今天完成）时同步刷新详情
  }, [load, cadence.events]);

  async function submitOccurrence(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const data = new FormData(formEvent.currentTarget);
    const ok = await cadence.saveOccurrence(
      eventId,
      {
        occurrenceDate: String(data.get("occurrenceDate") ?? formatLocalDate()),
        notes: String(data.get("notes") ?? ""),
        companionIds: data.getAll("companionIds").map(String),
        attachmentIds: data.getAll("attachmentIds").map(String),
      },
      editingOccurrence?.id,
    );
    if (ok) {
      setShowOccurrenceForm(false);
      setEditingOccurrence(undefined);
      await load();
    }
  }

  if (missing) {
    return (
      <div className="cadence-overlay">
        <div className="sub-header">
          <button className="bk" aria-label="返回事件" onClick={onClose}>
            ‹
          </button>
          <h2>事件不存在</h2>
        </div>
        <p className="tip">这个事件可能已被删除。</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="cadence-overlay">
        <div className="sub-header">
          <button className="bk" aria-label="返回事件" onClick={onClose}>
            ‹
          </button>
          <h2>事件详情</h2>
        </div>
        <p className="tip" role="status">
          正在读取事件…
        </p>
      </div>
    );
  }

  const { definition } = event;
  const isAutomatic = event.isAutomatic;

  return (
    <div
      className="cadence-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${definition.name}详情`}
    >
      <div className="sub-header">
        <button className="bk" aria-label="返回事件" onClick={onClose}>
          ‹
        </button>
        <h2>
          {definition.name}{" "}
          <EmojiBadge name={definition.iconKey} decorative />
        </h2>
        <button
          type="button"
          className="sub-header-act"
          onClick={() => onEdit(definition.id)}
        >
          编辑
        </button>
      </div>

      <div className="cadence-detail">
        <p className="phase3-help">
          {isAutomatic ? "自动关联事件" : "独立事件"} ·{" "}
          {definition.category || "未分类"}
        </p>
        <p className="phase3-help">
          {isAutomatic
            ? (automaticLabels[definition.automaticSource ?? ""] ??
              "从已有记录自动统计")
            : buildEventMeta(event, formatLocalDate())}
        </p>
        {definition.period && (
          <p className="phase3-help">周期：{formatPeriod(definition.period)}</p>
        )}

        {definition.automaticSource === "last-family-trip" && (
          <label className="phase3-setting-field">
            关联家庭成员
            <select
              value={definition.companionId ?? ""}
              onChange={(changeEvent) =>
                void cadence.setDefinitionPatch(
                  definition.id,
                  { companionId: changeEvent.target.value || undefined },
                  "关联成员设置已保存。",
                )
              }
            >
              <option value="">选择成员</option>
              {cadence.companions
                .filter((companion) => companion.relation === "family")
                .map((companion) => (
                  <option key={companion.id} value={companion.id}>
                    {companion.name}
                  </option>
                ))}
            </select>
          </label>
        )}

        <div className="cadence-stat-row">
          <div>
            <strong>{event.lastOccurredDate ?? "—"}</strong>
            <span>上次发生</span>
          </div>
          <div>
            <strong>{event.daysSince ?? "—"}</strong>
            <span>距今（天）</span>
          </div>
          <div>
            <strong>{event.occurrenceCount}</strong>
            <span>{isAutomatic ? "关联记录数" : "历史次数"}</span>
          </div>
        </div>
        {event.reminder.kind === "due-soon" && (
          <p className="cadence-reminder due">{emotionalCopy.eventDueSoon}</p>
        )}
        {event.reminder.kind === "overdue" && (
          <p className="cadence-reminder overdue">
            {emotionalCopy.eventOverdue.replace(
              "X",
              String(event.reminder.overdueDays),
            )}
          </p>
        )}
        {event.dueDate && (
          <p className="phase3-help">下次目标日期：{event.dueDate}</p>
        )}

        <div className="phase3-actions">
          {!isAutomatic && definition.enabled && (
            <button
              className="primary-button"
              type="button"
              onClick={() => {
                setEditingOccurrence(undefined);
                setShowOccurrenceForm((value) => !value);
              }}
            >
              记录发生
            </button>
          )}
          {isAutomatic && (
            <button
              className="secondary-button"
              type="button"
              disabled={cadence.busy}
              onClick={() =>
                void cadence.setDefinitionPatch(
                  definition.id,
                  { enabled: !definition.enabled },
                  definition.enabled ? "自动事件已停用。" : "自动事件已启用。",
                )
              }
            >
              {definition.enabled ? "停用自动事件" : "启用自动事件"}
            </button>
          )}
          {!isAutomatic && (
            <button
              className="text-button danger"
              type="button"
              onClick={() => {
                if (
                  window.confirm(`删除事件「${definition.name}」及其历史记录？`)
                ) {
                  void cadence
                    .deleteEvent(definition.id)
                    .then((ok) => ok && onClose());
                }
              }}
            >
              删除事件
            </button>
          )}
        </div>

        {showOccurrenceForm && !isAutomatic && (
          <form
            className="phase3-form"
            onSubmit={(formEvent) => void submitOccurrence(formEvent)}
          >
            <h3>{editingOccurrence ? "编辑发生记录" : "记录一次发生"}</h3>
            <label>
              发生日期
              <input
                name="occurrenceDate"
                type="date"
                required
                defaultValue={
                  editingOccurrence?.occurrenceDate ?? formatLocalDate()
                }
              />
            </label>
            <label>
              备注
              <textarea
                name="notes"
                rows={2}
                defaultValue={editingOccurrence?.notes}
              />
            </label>
            <fieldset>
              <legend>关联人员（可选）</legend>
              <div className="phase3-checkbox-list">
                {cadence.companions.map((companion) => (
                  <label key={companion.id}>
                    <input
                      type="checkbox"
                      name="companionIds"
                      value={companion.id}
                      defaultChecked={editingOccurrence?.companionIds.includes(
                        companion.id,
                      )}
                    />
                    {companion.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="phase3-setting-field">
              <span>事件照片</span>
              <AttachmentField
                key={editingOccurrence?.id ?? "new-occurrence"}
                initialIds={editingOccurrence?.attachmentIds}
                purpose="event"
              />
            </div>
            <div className="phase3-actions">
              <button
                className="primary-button"
                type="submit"
                disabled={cadence.busy}
              >
                保存
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setShowOccurrenceForm(false);
                  setEditingOccurrence(undefined);
                }}
              >
                取消
              </button>
            </div>
          </form>
        )}

        {!isAutomatic && (
          <section className="occurrence-history">
            <h3>历史记录</h3>
            {occurrences.length ? (
              occurrences.map((occurrence) => (
                <article key={occurrence.id} className="occurrence-row">
                  <div>
                    <strong>{occurrence.occurrenceDate}</strong>
                    {occurrence.notes && <p>{occurrence.notes}</p>}
                    <AttachmentGallery ids={occurrence.attachmentIds} />
                  </div>
                  <div className="phase3-actions compact">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        setEditingOccurrence(occurrence);
                        setShowOccurrenceForm(true);
                      }}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="text-button danger"
                      onClick={() => {
                        if (window.confirm("删除这条发生记录？")) {
                          void cadence
                            .deleteOccurrence(occurrence.id)
                            .then((ok) => ok && load());
                        }
                      }}
                    >
                      删除
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="phase3-help">
                还没有发生记录，想起来时再补记也可以。
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
