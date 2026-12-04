import { useCallback, useEffect, useState } from "react";
import type { Companion, EventDefinition } from "../../db/models";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import { formatLocalDate } from "../../utils/date";
import {
  defaultPreferences,
  loadReminderPreferences,
} from "../profile/profile-data";
import {
  createCadenceService,
  type CadenceEvent,
  type EventDefinitionDraft,
} from "./cadence-service";

const service = createCadenceService(db);

export type OccurrenceDraft = {
  occurrenceDate: string;
  notes: string;
  companionIds: string[];
  attachmentIds: string[];
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

/**
 * 事件域数据层（I-04 §4.2）。
 * 页 3 / 19 / 18 / 20 共用同一份装载与提交逻辑，避免各屏各自拼装。
 */
export function useCadenceData() {
  const [events, setEvents] = useState<CadenceEvent[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preferences, setPreferences] = useState(defaultPreferences);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [nextEvents, nextCompanions, nextPreferences] = await Promise.all([
        service.listEvents({ includeDisabled: true }),
        service.listCompanions(),
        loadReminderPreferences(),
      ]);
      setEvents(nextEvents);
      setCompanions(nextCompanions);
      setPreferences(nextPreferences);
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

  /** 统一提交包装：成功提示 + 重新装载；返回是否成功，便于调用方决定是否关层 */
  const perform = useCallback(
    async (action: () => Promise<unknown>, success: string) => {
      setBusy(true);
      setError("");
      try {
        await action();
        setNotice(success);
        await reload();
        return true;
      } catch (actionError) {
        setError(message(actionError));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [reload],
  );

  /** 记一次「今天完成」；成功时回读最新事件快照，供庆祝层展示次数与下次提醒 */
  const recordToday = useCallback(
    async (event: CadenceEvent): Promise<CadenceEvent | undefined> => {
      const ok = await perform(
        () =>
          service.createOccurrence({
            eventDefinitionId: event.definition.id,
            occurrenceDate: formatLocalDate(),
          }),
        "发生记录已记下。",
      );
      return ok ? service.getEvent(event.definition.id) : undefined;
    },
    [perform],
  );

  const saveDefinition = useCallback(
    (draft: EventDefinitionDraft, id?: string) =>
      perform(
        () =>
          id
            ? service.updateDefinition(id, draft)
            : service.createDefinition(draft),
        id ? "事件设置已更新。" : "事件已创建。",
      ),
    [perform],
  );

  const setDefinitionPatch = useCallback(
    (id: string, patch: Partial<EventDefinition>, success: string) =>
      perform(
        () =>
          service.updateDefinition(
            id,
            patch as Parameters<typeof service.updateDefinition>[1],
          ),
        success,
      ),
    [perform],
  );

  const deleteEvent = useCallback(
    (id: string) =>
      perform(
        () => service.deleteDefinition(id),
        "事件及历史记录已移入回收站。",
      ),
    [perform],
  );

  const saveOccurrence = useCallback(
    (definitionId: string, draft: OccurrenceDraft, id?: string) =>
      perform(
        () =>
          id
            ? service.updateOccurrence(id, draft)
            : service.createOccurrence({ eventDefinitionId: definitionId, ...draft }),
        id ? "发生记录已更新。" : "发生记录已记下。",
      ),
    [perform],
  );

  const deleteOccurrence = useCallback(
    (id: string) =>
      perform(() => service.deleteOccurrence(id), "发生记录已移入回收站。"),
    [perform],
  );

  return {
    events,
    companions,
    preferences,
    loading,
    busy,
    error,
    notice,
    clearNotice: useCallback(() => setNotice(""), []),
    clearError: useCallback(() => setError(""), []),
    reload,
    recordToday,
    saveDefinition,
    setDefinitionPatch,
    deleteEvent,
    saveOccurrence,
    deleteOccurrence,
  };
}

export type CadenceData = ReturnType<typeof useCadenceData>;
