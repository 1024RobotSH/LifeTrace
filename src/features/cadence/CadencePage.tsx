import { useState } from "react";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import { DelightToast } from "../../components/delight/DelightToast";
import { formatLocalDate } from "../../utils/date";
import { CadenceDeleteDialog } from "./CadenceDeleteDialog";
import { CadenceEventDetail } from "./CadenceEventDetail";
import { CadenceEventForm } from "./CadenceEventForm";
import {
  CelebrationOverlay,
  type CelebrationPayload,
} from "./CelebrationOverlay";
import { buildEventChips, buildEventMeta, iconTone } from "./cadence-view";
import { useCadenceData } from "./useCadenceData";
import { useCadenceStack } from "./useCadenceStack";
import type { CadenceEvent } from "./cadence-service";

/**
 * 屏 3 事件（Tab 主屏）。
 * I-04 D2：原「左列表 + 右详情」改为单列列表，详情迁入覆盖层 19；
 * 覆盖层与硬件返回键同步（D1），庆祝反馈用组件内状态（D3）。
 */
export default function CadencePage() {
  const cadence = useCadenceData();
  const nav = useCadenceStack();
  const [celebration, setCelebration] = useState<CelebrationPayload>();
  const today = formatLocalDate();

  /** 记一次并弹庆祝；失败时不弹（错误由数据层给出） */
  function celebrate(event: CadenceEvent) {
    void cadence.recordToday(event).then((updated) => {
      if (!updated) return;
      setCelebration({
        name: event.definition.name,
        count: updated.occurrenceCount,
        dueDate: updated.dueDate,
      });
    });
  }

  const groups: Array<{
    title: string;
    icon: string;
    events: CadenceEvent[];
  }> = [
    {
      title: "自动关联",
      icon: "🤖",
      events: cadence.events.filter((event) => event.isAutomatic),
    },
    {
      title: "独立事件",
      icon: "📌",
      events: cadence.events.filter((event) => !event.isAutomatic),
    },
  ];

  // 屏 21 叠在 20 之上时，20 仍需留在栈底保持可见（G4 的 dialog 盖在其上）
  const editView = [...nav.stack]
    .reverse()
    .find((view) => view.kind === "edit");
  const editing =
    editView?.kind === "edit"
      ? cadence.events.find((event) => event.definition.id === editView.id)
      : undefined;
  const formVisible =
    nav.top?.kind === "create" ||
    nav.top?.kind === "edit" ||
    (nav.top?.kind === "delete" && Boolean(editing));

  const deleteTarget = nav.top?.kind === "delete" ? nav.top : undefined;
  const deleting = deleteTarget
    ? cadence.events.find((event) => event.definition.id === deleteTarget.id)
    : undefined;

  return (
    <>
      <main className="page-shell phase3-page cadence-page">
        <header className="page-header">
          <EmojiBadge name="cadence" className="page-emoji" />
          <div>
            <h1>事件</h1>
            <p>给生活里的重要节奏留个提醒</p>
          </div>
          <button
            type="button"
            className="icon-button cadence-add"
            aria-label="新建独立事件"
            onClick={() => nav.push({ kind: "create" })}
          >
            ＋
          </button>
        </header>

        {cadence.error && (
          <p className="phase3-message error" role="alert">
            {cadence.error}
          </p>
        )}
        <DelightToast message={cadence.notice} onDone={cadence.clearNotice} />

        {cadence.loading ? (
          <p className="tip" role="status">
            正在读取事件…
          </p>
        ) : (
          <div className="cadence-groups">
            {groups.map((group) => (
              <section className="evt-group" key={group.title}>
                <div className="evt-head">
                  <span className="evt-head-title">
                    <span aria-hidden="true">{group.icon}</span>
                    {group.title}
                  </span>
                  {group.title === "独立事件" ? (
                    <button
                      type="button"
                      className="evt-head-more evt-manage"
                      onClick={() => nav.push({ kind: "manage" })}
                    >
                      管理事件
                    </button>
                  ) : (
                    <span className="evt-head-more">
                      {group.events.length} 个
                    </span>
                  )}
                </div>
                {group.events.length ? (
                  group.events.map((event) => (
                    <EventRow
                      key={event.definition.id}
                      event={event}
                      today={today}
                      busy={cadence.busy}
                      showOverdue={cadence.preferences.showOverdue}
                      onOpen={() =>
                        nav.push({ kind: "detail", id: event.definition.id })
                      }
                      onDone={() => celebrate(event)}
                    />
                  ))
                ) : (
                  <p className="evt-empty">还没有相关事件。</p>
                )}
              </section>
            ))}
            <p className="tip">点按「今天完成」有小惊喜哦 🎉</p>
          </div>
        )}
      </main>

      {nav.top?.kind === "manage" && (
        <section
          className="cadence-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="管理事件"
        >
          <div className="sub-header">
            <button
              type="button"
              className="bk"
              aria-label="返回事件"
              onClick={nav.pop}
            >
              ‹
            </button>
            <h2>管理事件</h2>
          </div>
          <div className="cadence-manage-list">
            {cadence.events.filter((event) => !event.isAutomatic).length ? (
              cadence.events
                .filter((event) => !event.isAutomatic)
                .map((event) => (
                  <article className="evt" key={event.definition.id}>
                    <button
                      type="button"
                      className="evt-open"
                      aria-label={`编辑事件 ${event.definition.name}`}
                      onClick={() =>
                        nav.push({ kind: "edit", id: event.definition.id })
                      }
                    >
                      <span
                        className={`evt-icon tone-${iconTone(event.definition.iconKey)}`}
                        aria-hidden="true"
                      >
                        <EmojiBadge name={event.definition.iconKey} decorative />
                      </span>
                      <span className="evt-info">
                        <span className="evt-title">{event.definition.name}</span>
                        <span className="evt-meta">
                          {buildEventMeta(event, today)}
                        </span>
                      </span>
                      <span className="evt-head-more">编辑 ›</span>
                    </button>
                  </article>
                ))
            ) : (
              <p className="evt-empty">还没有独立事件。</p>
            )}
          </div>
        </section>
      )}

      {nav.top?.kind === "detail" && (
        <CadenceEventDetail
          eventId={nav.top.id}
          cadence={cadence}
          onClose={nav.pop}
          onEdit={(id) => nav.push({ kind: "edit", id })}
          onCelebrated={(updated) =>
            setCelebration({
              name: updated.definition.name,
              count: updated.occurrenceCount,
              dueDate: updated.dueDate,
            })
          }
        />
      )}
      {formVisible && (
        <CadenceEventForm
          cadence={cadence}
          definition={
            nav.top?.kind === "create" ? undefined : editing?.definition
          }
          onClose={nav.pop}
          onSaved={nav.pop}
          onDelete={
            editing
              ? () => nav.push({ kind: "delete", id: editing.definition.id })
              : undefined
          }
        />
      )}
      {deleting && (
        <CadenceDeleteDialog
          title={`确定删除「${deleting.definition.name}」吗？`}
          busy={cadence.busy}
          onCancel={nav.pop}
          onConfirm={() => {
            void cadence.deleteEvent(deleting.definition.id).then((ok) => {
              if (ok) nav.reset();
            });
          }}
        >
          将一并删除该事件的 {deleting.occurrenceCount} 次历史记录。
          <br />
          删除后 30 天内仍保留在本地，之后将彻底清除。
        </CadenceDeleteDialog>
      )}
      {celebration && (
        <CelebrationOverlay
          {...celebration}
          onDone={() => setCelebration(undefined)}
        />
      )}
    </>
  );
}

type EventRowProps = {
  event: CadenceEvent;
  today: string;
  busy: boolean;
  showOverdue: boolean;
  onOpen: () => void;
  onDone: () => void;
};

function EventRow({
  event,
  today,
  busy,
  showOverdue,
  onOpen,
  onDone,
}: EventRowProps) {
  const { definition } = event;
  const chips = buildEventChips(event, { showOverdue });
  return (
    <article className={`evt${definition.enabled ? "" : " is-off"}`}>
      <button
        type="button"
        className="evt-open"
        aria-label={definition.name}
        onClick={onOpen}
      >
        <span
          className={`evt-icon tone-${iconTone(definition.iconKey)}`}
          aria-hidden="true"
        >
          <EmojiBadge name={definition.iconKey} decorative />
        </span>
        <span className="evt-info">
          <span className="evt-name">
            <span className="evt-title">{definition.name}</span>
            {chips.map((chip) => (
              <span className={`chip chip-${chip.tone}`} key={chip.label}>
                {chip.label}
              </span>
            ))}
          </span>
          <span className="evt-meta">{buildEventMeta(event, today)}</span>
        </span>
      </button>
      {event.isAutomatic ? (
        <span className="evt-auto">自动</span>
      ) : definition.enabled ? (
        <button
          type="button"
          className="success-button"
          disabled={busy}
          onClick={onDone}
        >
          {busy ? "记录中" : "今天完成"}
        </button>
      ) : (
        <span className="evt-auto">已停用</span>
      )}
    </article>
  );
}
