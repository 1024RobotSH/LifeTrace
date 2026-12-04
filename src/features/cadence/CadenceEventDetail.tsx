import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import type { EventOccurrence } from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { createCadenceService, type CadenceEvent } from "./cadence-service";
import { db } from "../../db/database";
import {
  AttachmentField,
  AttachmentGallery,
} from "../attachments/AttachmentField";
import type { CadenceData } from "./useCadenceData";
import { buildEventHero, buildTimeline } from "./cadence-view";
import { CadenceDeleteDialog } from "./CadenceDeleteDialog";

const service = createCadenceService(db);

type EventDetailProps = {
  eventId: string;
  cadence: CadenceData;
  onClose: () => void;
  onEdit: (id: string) => void;
  /** 「今天完成」成功后交给页层弹庆祝（D3：庆祝层用组件内状态） */
  onCelebrated: (event: CadenceEvent) => void;
};

/**
 * 屏 19 事件详情（I-04 G2）。
 * 结构：二级页头 → Hero（#8 结构 / 渐变随事件类型）→ 历史记录（#6 + #12/#13）→ 保存按钮（#19）。
 * 自动事件只读：不给「补记」与「今天完成」，改给停用/启用与（旅行事件）家庭成员选择。
 */
export function CadenceEventDetail({
  eventId,
  cadence,
  onClose,
  onEdit,
  onCelebrated,
}: EventDetailProps) {
  const [event, setEvent] = useState<CadenceEvent>();
  const [occurrences, setOccurrences] = useState<EventOccurrence[]>([]);
  const [editingOccurrence, setEditingOccurrence] = useState<EventOccurrence>();
  const [showOccurrenceForm, setShowOccurrenceForm] = useState(false);
  const [deletingOccurrence, setDeletingOccurrence] =
    useState<EventOccurrence>();
  const [missing, setMissing] = useState(false);
  const today = formatLocalDate();

  const load = useCallback(async () => {
    try {
      const detail = await service.getEventDetail(eventId);
      if (!detail) {
        setMissing(true);
        return;
      }
      setMissing(false);
      setEvent(detail.event);
      setOccurrences(detail.occurrences);
    } catch {
      // 详情读取失败（含页面卸载 / DB 关闭期间）不抛未处理拒绝，由数据层错误提示兜底
    }
  }, [eventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // cadence.events 变化（新增/编辑/今天完成）时同步刷新详情
  }, [load, cadence.events]);

  const companionNames = useMemo(
    () =>
      Object.fromEntries(
        cadence.companions.map((companion) => [companion.id, companion.name]),
      ),
    [cadence.companions],
  );

  async function submitOccurrence(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const data = new FormData(formEvent.currentTarget);
    const ok = await cadence.saveOccurrence(
      eventId,
      {
        occurrenceDate: String(data.get("occurrenceDate") ?? today),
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
  const hero = buildEventHero(event, today);
  const timeline = buildTimeline(occurrences, {
    name: definition.name,
    today,
    companionNames,
  });

  return (
    <>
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

        <section
          className={[
            "event-hero",
            isAutomatic ? "event-hero-auto" : "",
            event.lastOccurredDate ? "" : "event-hero-empty",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label="上次发生"
        >
          <p className="lbl">{hero.label}</p>
          <p className="pct">
            {hero.value}
            {hero.unit && <small>{hero.unit}</small>}
          </p>
          {(hero.footLeft || hero.footRight) && (
            <p className="foot">
              <span>{hero.footLeft}</span>
              <span>{hero.footRight}</span>
            </p>
          )}
          {hero.note && <p className="hero-note">{hero.note}</p>}
        </section>

        {isAutomatic ? (
          <>
            {definition.automaticSource === "last-family-trip" && (
              <label className="sel-row cadence-companion-select">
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
                  <option value="">未指定</option>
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
            <button
              type="button"
              className="secondary-button cadence-auto-toggle"
              disabled={cadence.busy}
              onClick={() =>
                void cadence.setDefinitionPatch(
                  definition.id,
                  { enabled: !definition.enabled },
                  definition.enabled ? "自动事件已停用。" : "自动事件已启用。",
                )
              }
            >
              {definition.enabled ? "停用这个自动事件" : "启用这个自动事件"}
            </button>
            <p className="tip">
              自动事件由档案记录自动统计，不在这里手动补记。
            </p>
          </>
        ) : (
          <>
            <div className="blk">
              <span>历史记录 📜</span>
              <span className="blk-actions">
                <span>共 {event.occurrenceCount} 次</span>
                <button
                  type="button"
                  className="blk-more"
                  disabled={!definition.enabled}
                  onClick={() => {
                    setEditingOccurrence(undefined);
                    setShowOccurrenceForm((value) => !value);
                  }}
                >
                  ＋ 补记
                </button>
              </span>
            </div>

            {showOccurrenceForm && (
              <form
                className="occurrence-form"
                onSubmit={(formEvent) => void submitOccurrence(formEvent)}
              >
                <p className="occurrence-form-title">
                  {editingOccurrence ? "编辑发生记录" : "补记一次发生"}
                </p>
                <label className="occ-field">
                  发生日期
                  <input
                    name="occurrenceDate"
                    type="date"
                    required
                    defaultValue={editingOccurrence?.occurrenceDate ?? today}
                  />
                </label>
                <label className="occ-field">
                  备注
                  <textarea
                    name="notes"
                    rows={2}
                    placeholder="做了什么、和谁一起"
                    defaultValue={editingOccurrence?.notes}
                  />
                </label>
                {cadence.companions.length > 0 && (
                  <fieldset className="occ-field occ-companions">
                    <legend>同行（可选）</legend>
                    <div className="occ-companion-list">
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
                )}
                <div className="occ-field">
                  <span className="occ-label">照片</span>
                  <AttachmentField
                    key={editingOccurrence?.id ?? "new-occurrence"}
                    initialIds={editingOccurrence?.attachmentIds}
                    purpose="event"
                  />
                </div>
                <div className="occ-actions">
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={cadence.busy}
                  >
                    保存
                  </button>
                  <button
                    className="text-button"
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

            {timeline.length ? (
              <div className="timeline">
                {timeline.map((item) => (
                  <div className="tl-item" key={item.id}>
                    <span className="tl-dot" aria-hidden="true">
                      ✓
                    </span>
                    <div className="tl-content">
                      <p className="tl-title">{item.title}</p>
                      <p className="tl-meta">{item.meta}</p>
                      {item.attachmentIds.length > 0 && (
                        <AttachmentGallery ids={item.attachmentIds} />
                      )}
                      <div className="tl-actions">
                        <button
                          type="button"
                          className="tl-action"
                          onClick={() => {
                            const target = occurrences.find(
                              (occurrence) => occurrence.id === item.id,
                            );
                            if (!target) return;
                            setEditingOccurrence(target);
                            setShowOccurrenceForm(true);
                          }}
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          className="tl-action danger"
                          onClick={() => {
                            const target = occurrences.find(
                              (occurrence) => occurrence.id === item.id,
                            );
                            if (target) setDeletingOccurrence(target);
                          }}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="tip">还没有发生记录，想起来时再补记也可以。</p>
            )}

            {definition.enabled ? (
              <button
                type="button"
                className="save-btn"
                disabled={cadence.busy}
                onClick={() =>
                  void cadence.recordToday(event).then((updated) => {
                    if (updated) onCelebrated(updated);
                  })
                }
              >
                ✅ 今天完成
              </button>
            ) : (
              <p className="tip">事件已停用，启用后可继续记录。</p>
            )}
          </>
        )}
      </div>
      {deletingOccurrence && (
        <CadenceDeleteDialog
          title="删除这条发生记录？"
          busy={cadence.busy}
          onCancel={() => setDeletingOccurrence(undefined)}
          onConfirm={() => {
            void cadence.deleteOccurrence(deletingOccurrence.id).then((ok) => {
              if (!ok) return;
              setDeletingOccurrence(undefined);
              void load();
            });
          }}
        >
          删除后 30 天内仍保留在本地，之后将彻底清除。
        </CadenceDeleteDialog>
      )}
    </>
  );
}
