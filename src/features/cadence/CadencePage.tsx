import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EmojiBadge } from "../../components/delight/EmojiBadge";
import type {
  Companion,
  EventDefinition,
  EventOccurrence,
  EventPeriodUnit,
} from "../../db/models";
import { emojiMap, type EmojiKey } from "../../emotion";
import { emotionalCopy } from "../../emotion";
import { formatLocalDate } from "../../utils/date";
import { createCadenceService, type CadenceEvent } from "./cadence-service";
import { db } from "../../db/database";
import { AttachmentField, AttachmentGallery } from "../attachments/AttachmentField";
import { DelightToast } from "../../components/delight/DelightToast";

const service = createCadenceService(db);
const iconChoices: EmojiKey[] = [
  "carWash",
  "checkup",
  "camping",
  "maintenance",
  "travel",
  "book",
  "movie",
  "knowledge",
  "success",
];
const automaticLabels: Record<string, string> = {
  "last-movie": "按电影完成日期；缺少完成日期时使用开始日期",
  "last-book-completion": "按书籍行为完成日期",
  "last-knowledge-study": "按知识记录学习日期",
  "last-family-trip": "按包含指定成员的旅行结束日期",
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

export default function CadencePage() {
  const [events, setEvents] = useState<CadenceEvent[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [occurrences, setOccurrences] = useState<EventOccurrence[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [editingDefinition, setEditingDefinition] = useState<EventDefinition>();
  const [editingOccurrence, setEditingOccurrence] = useState<EventOccurrence>();
  const [showDefinitionForm, setShowDefinitionForm] = useState(false);
  const [showOccurrenceForm, setShowOccurrenceForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [nextDefinitions, nextEvents, nextCompanions] = await Promise.all([
        service.listDefinitions({ includeDisabled: true }),
        service.listEvents({ includeDisabled: true }),
        service.listCompanions(),
      ]);
      setEvents(nextEvents);
      setCompanions(nextCompanions);
      setSelectedId((current) =>
        nextDefinitions.some((definition) => definition.id === current)
          ? current
          : (nextDefinitions[0]?.id ?? ""),
      );
      setError("");
    } catch (loadError) {
      setError(message(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  const selectedEvent = events.find(
    (event) => event.definition.id === selectedId,
  );
  const eventGroups = [
    {
      title: "自动关联",
      description: "来自已有记录",
      events: events.filter((event) => event.isAutomatic),
    },
    {
      title: "独立事件",
      description: "自己创建与记录",
      events: events.filter((event) => !event.isAutomatic),
    },
  ];

  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setTimeout(() => {
      void service
        .listOccurrences(selectedId)
        .then(setOccurrences)
        .catch((loadError: unknown) => setError(message(loadError)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [selectedId, events]);

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      setShowDefinitionForm(false);
      setShowOccurrenceForm(false);
      setEditingDefinition(undefined);
      setEditingOccurrence(undefined);
      await reload();
      if (selectedId) setOccurrences(await service.listOccurrences(selectedId));
    } catch (actionError) {
      setError(message(actionError));
    } finally {
      setBusy(false);
    }
  }

  async function recordToday(event: CadenceEvent) {
    await perform(
      () =>
        service.createOccurrence({
          eventDefinitionId: event.definition.id,
          occurrenceDate: formatLocalDate(),
        }),
      "发生记录已记下。",
    );
  }

  async function submitDefinition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const periodValue = String(data.get("periodValue") ?? "");
    const periodUnit = String(
      data.get("periodUnit") ?? "days",
    ) as EventPeriodUnit;
    const reminderValue = String(data.get("reminderThresholdDays") ?? "");
    const definitionDraft = {
      name: String(data.get("name") ?? ""),
      category: String(data.get("category") ?? ""),
      iconKey: String(data.get("iconKey") ?? "maintenance") as EmojiKey,
      showOnHome: data.get("showOnHome") === "on",
      enabled: data.get("enabled") === "on",
      companionId: String(data.get("companionId") ?? "") || undefined,
      period: periodValue
        ? { unit: periodUnit, value: Number(periodValue) }
        : undefined,
      reminderThresholdDays: reminderValue ? Number(reminderValue) : undefined,
    };
    await perform(
      async () => {
        if (editingDefinition) {
          await service.updateDefinition(editingDefinition.id, definitionDraft);
        } else {
          await service.createDefinition(definitionDraft);
        }
      },
      editingDefinition ? "事件设置已更新。" : "事件已创建。",
    );
  }

  async function submitOccurrence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      occurrenceDate: String(data.get("occurrenceDate") ?? formatLocalDate()),
      notes: String(data.get("notes") ?? ""),
      companionIds: data.getAll("companionIds").map(String),
      attachmentIds: data.getAll("attachmentIds").map(String),
    };
    await perform(
      async () => {
        if (editingOccurrence) {
          await service.updateOccurrence(editingOccurrence.id, draft);
        } else {
          await service.createOccurrence({
            eventDefinitionId: selectedId,
            ...draft,
          });
        }
      },
      editingOccurrence ? "发生记录已更新。" : "发生记录已记下。",
    );
  }

  return (
    <main className="page-shell phase3-page">
      <header className="page-header">
        <EmojiBadge name="cadence" className="page-emoji" />
        <div>
          <h1>关键事件</h1>
          <p>给生活里的重要节奏留个提醒</p>
        </div>
      </header>
      {error && (
        <p className="phase3-message error" role="alert">
          {error}
        </p>
      )}
      <DelightToast message={notice} onDone={() => setNotice("")} />

      <div className="phase3-toolbar">
        <p>自动事件会从已有档案计算，不会重复生成发生记录。</p>
        <button
          className="primary-button"
          onClick={() => {
            setEditingDefinition(undefined);
            setShowDefinitionForm((value) => !value);
          }}
        >
          新增独立事件
        </button>
      </div>

      {showDefinitionForm && (
        <form
          className="phase3-form"
          onSubmit={(event) => void submitDefinition(event)}
        >
          <h2>{editingDefinition ? "编辑事件" : "新增独立事件"}</h2>
          <div className="phase3-form-grid">
            <label>
              名称
              <input
                name="name"
                required
                defaultValue={editingDefinition?.name}
                placeholder="例如：车辆保养"
              />
            </label>
            <label>
              分类
              <input
                name="category"
                defaultValue={editingDefinition?.category}
                placeholder="生活 / 健康"
              />
            </label>
            <label>
              图标
              <select
                name="iconKey"
                defaultValue={editingDefinition?.iconKey ?? "maintenance"}
              >
                {iconChoices.map((key) => (
                  <option key={key} value={key}>
                    {emojiMap[key].emoji} {emojiMap[key].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="phase3-checkbox">
              <input
                type="checkbox"
                name="showOnHome"
                defaultChecked={editingDefinition?.showOnHome ?? true}
              />
              首页展示
            </label>
            <label className="phase3-checkbox">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={editingDefinition?.enabled ?? true}
              />
              启用事件
            </label>
            <fieldset>
              <legend>目标周期（可选）</legend>
              <div className="phase3-inline-inputs">
                <select
                  aria-label="周期单位"
                  name="periodUnit"
                  defaultValue={editingDefinition?.period?.unit ?? "days"}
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
                  defaultValue={editingDefinition?.period?.value}
                  placeholder="周期数值"
                />
              </div>
            </fieldset>
            <label>
              提前提醒天数
              <input
                name="reminderThresholdDays"
                type="number"
                min="0"
                defaultValue={editingDefinition?.reminderThresholdDays}
              />
            </label>
          </div>
          <div className="phase3-actions">
            <button className="primary-button" type="submit" disabled={busy}>
              保存
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setShowDefinitionForm(false);
                setEditingDefinition(undefined);
              }}
            >
              取消
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p role="status">正在读取事件…</p>
      ) : (
        <div className="cadence-layout">
          <div className="cadence-overview">
            {eventGroups.map((group) => (
              <section className="cadence-event-group" key={group.title}>
                <header className="cadence-event-group-heading">
                  <h2>
                    <span aria-hidden="true">
                      {group.title === "自动关联" ? "🤖" : "📌"}
                    </span>
                    {group.title}
                  </h2>
                  <span>{group.description}</span>
                </header>
                <div className="cadence-event-cards">
                  {group.events.map((event) => {
                    const { definition } = event;
                    const lastOccurred = event.lastOccurredDate
                      ? `上次 ${event.lastOccurredDate} · ${event.daysSince ?? 0} 天前`
                      : "还没有记录";
                    const reminder =
                      event.reminder.kind === "due-soon"
                        ? { label: "即将到期", tone: "soon" }
                        : event.reminder.kind === "overdue"
                          ? {
                              label: `已逾期 ${event.reminder.overdueDays} 天`,
                              tone: "overdue",
                            }
                          : undefined;

                    return (
                      <article
                        className="cadence-overview-card"
                        key={definition.id}
                      >
                        <button
                          type="button"
                          aria-label={definition.name}
                          className={`cadence-list-item${selectedId === definition.id ? " selected" : ""}${definition.enabled ? "" : " disabled"}`}
                          onClick={() => setSelectedId(definition.id)}
                        >
                          <EmojiBadge
                            name={definition.iconKey}
                            decorative
                            className="cadence-event-icon"
                          />
                          <span className="cadence-event-copy">
                            <strong>{definition.name}</strong>
                            <small>
                              {lastOccurred}
                              {event.isAutomatic
                                ? ""
                                : ` · 共 ${event.occurrenceCount} 次`}
                            </small>
                            {reminder && (
                              <small className={`cadence-event-reminder ${reminder.tone}`}>
                                {reminder.label}
                              </small>
                            )}
                          </span>
                          {event.isAutomatic ? (
                            <span className="cadence-auto-label">自动</span>
                          ) : null}
                          {!definition.enabled && <small>已停用</small>}
                        </button>
                        {!event.isAutomatic && definition.enabled && (
                          <button
                            className="home-quick-button"
                            type="button"
                            disabled={busy}
                            onClick={() => void recordToday(event)}
                          >
                            {busy ? "记录中" : "今天完成"}
                          </button>
                        )}
                      </article>
                    );
                  })}
                  {!group.events.length && (
                    <p className="cadence-event-empty">还没有相关事件。</p>
                  )}
                </div>
              </section>
            ))}
          </div>

          {selectedEvent && (
            <section className="cadence-detail">
              <div className="cadence-detail-heading">
                <EmojiBadge
                  name={selectedEvent.definition.iconKey}
                  decorative
                />
                <div>
                  <h2>{selectedEvent.definition.name}</h2>
                  <p>
                    {selectedEvent.isAutomatic ? "自动关联事件" : "独立事件"} ·{" "}
                    {selectedEvent.definition.category || "未分类"}
                  </p>
                </div>
              </div>
              {selectedEvent.isAutomatic && (
                <p className="phase3-help">
                  {automaticLabels[
                    selectedEvent.definition.automaticSource ?? ""
                  ] ?? "从已有记录自动统计"}
                </p>
              )}
              {selectedEvent.definition.automaticSource ===
                "last-family-trip" && (
                <label className="phase3-setting-field">
                  关联家庭成员
                  <select
                    value={selectedEvent.definition.companionId ?? ""}
                    onChange={(event) =>
                      void perform(
                        () =>
                          service.updateDefinition(
                            selectedEvent.definition.id,
                            { companionId: event.target.value || undefined },
                          ),
                        "关联成员设置已保存。",
                      )
                    }
                  >
                    <option value="">选择成员</option>
                    {companions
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
                  <strong>{selectedEvent.lastOccurredDate ?? "—"}</strong>
                  <span>上次发生</span>
                </div>
                <div>
                  <strong>{selectedEvent.daysSince ?? "—"}</strong>
                  <span>距今（天）</span>
                </div>
                <div>
                  <strong>{selectedEvent.occurrenceCount}</strong>
                  <span>
                    {selectedEvent.isAutomatic ? "关联记录数" : "历史次数"}
                  </span>
                </div>
              </div>
              {selectedEvent.reminder.kind === "due-soon" && (
                <p className="cadence-reminder due">
                  {emotionalCopy.eventDueSoon}
                </p>
              )}
              {selectedEvent.reminder.kind === "overdue" && (
                <p className="cadence-reminder overdue">
                  {emotionalCopy.eventOverdue.replace(
                    "X",
                    String(selectedEvent.reminder.overdueDays),
                  )}
                </p>
              )}
              {selectedEvent.dueDate && (
                <p className="phase3-help">
                  下次目标日期：{selectedEvent.dueDate}
                </p>
              )}

              <div className="phase3-actions">
                {!selectedEvent.isAutomatic &&
                  selectedEvent.definition.enabled && (
                    <button
                      className="primary-button"
                      onClick={() => {
                        setEditingOccurrence(undefined);
                        setShowOccurrenceForm((value) => !value);
                      }}
                    >
                      记录发生
                    </button>
                  )}
                <button
                  className="secondary-button"
                  onClick={() => {
                    setEditingDefinition(selectedEvent.definition);
                    setShowDefinitionForm(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  编辑设置
                </button>
                {!selectedEvent.isAutomatic && (
                  <button
                    className="text-button danger"
                    onClick={() => {
                      if (
                        window.confirm(
                          `删除事件「${selectedEvent.definition.name}」及其历史记录？`,
                        )
                      ) {
                        void perform(
                          () =>
                            service.deleteDefinition(
                              selectedEvent.definition.id,
                            ),
                          "事件及历史记录已移入回收站。",
                        );
                      }
                    }}
                  >
                    删除事件
                  </button>
                )}
                {selectedEvent.isAutomatic && (
                  <button
                    className="secondary-button"
                    onClick={() =>
                      void perform(
                        () =>
                          service.updateDefinition(
                            selectedEvent.definition.id,
                            { enabled: !selectedEvent.definition.enabled },
                          ),
                        selectedEvent.definition.enabled
                          ? "自动事件已停用。"
                          : "自动事件已启用。",
                      )
                    }
                  >
                    {selectedEvent.definition.enabled
                      ? "停用自动事件"
                      : "启用自动事件"}
                  </button>
                )}
              </div>

              {showOccurrenceForm && !selectedEvent.isAutomatic && (
                <form
                  className="phase3-form"
                  onSubmit={(event) => void submitOccurrence(event)}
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
                      {companions.map((companion) => (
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
                      disabled={busy}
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

              {!selectedEvent.isAutomatic && (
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
                            className="text-button"
                            onClick={() => {
                              setEditingOccurrence(occurrence);
                              setShowOccurrenceForm(true);
                            }}
                          >
                            编辑
                          </button>
                          <button
                            className="text-button danger"
                            onClick={() => {
                              if (window.confirm("删除这条发生记录？"))
                                void perform(
                                  () => service.deleteOccurrence(occurrence.id),
                                  "发生记录已移入回收站。",
                                );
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
            </section>
          )}
        </div>
      )}
    </main>
  );
}
