import { useCallback, useEffect, useRef, useState } from "react";
import type { MediaType } from "../../db/models";
import type { EntryKind } from "./entry-view";

export type ArchiveView =
  | { kind: "media"; type?: MediaType }
  | { kind: "knowledge"; domain?: string }
  | { kind: "travel" }
  | { kind: "search"; q?: string }
  | { kind: "work"; id: string }
  | { kind: "knowledgeDetail"; id: string }
  | { kind: "city"; id: string }
  /** I-06 录入域：四类录入覆盖层、关联作品选择、记一次观看、保存反馈。 */
  | { kind: "entry"; entryKind?: EntryKind; workId?: string; mode?: "create" | "edit" }
  | { kind: "picker"; query?: string; workType?: MediaType }
  | { kind: "activity"; workId: string }
  | { kind: "saved"; source: EntryKind | "activity" };

type HistoryState = { archiveDepth?: number } | null;

export function useArchiveStack() {
  const [stack, setStack] = useState<ArchiveView[]>([]);
  const depth = useRef(0);

  const push = useCallback((view: ArchiveView) => {
    setStack((current) => [...current, view]);
    depth.current += 1;
    window.history.pushState({ archiveDepth: depth.current }, "");
  }, []);

  const pop = useCallback(() => {
    if (depth.current === 0) return;
    depth.current -= 1;
    setStack((current) => current.slice(0, -1));
    window.history.back();
  }, []);

  /** 替换栈顶（不产生新的 history 记录）：搜索关键词随输入实时写入栈，返回时还原。 */
  const replace = useCallback((view: ArchiveView) => {
    setStack((current) =>
      current.length ? [...current.slice(0, -1), view] : current,
    );
  }, []);

  useEffect(() => {
    function handlePop(event: PopStateEvent) {
      const state = event.state as HistoryState;
      const next = Math.max(
        0,
        Math.min(state?.archiveDepth ?? 0, depth.current),
      );
      depth.current = next;
      setStack((current) => current.slice(0, next));
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") pop();
    }

    window.addEventListener("popstate", handlePop);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("popstate", handlePop);
      window.removeEventListener("keydown", handleKey);
    };
  }, [pop]);

  const reset = useCallback(() => {
    const steps = depth.current;
    if (steps === 0) return;
    depth.current = 0;
    setStack([]);
    window.history.go(-steps);
  }, []);

  return {
    stack,
    top: stack[stack.length - 1],
    push,
    pop,
    replace,
    reset,
  };
}
