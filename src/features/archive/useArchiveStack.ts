import { useCallback, useEffect, useRef, useState } from "react";
import type { MediaType } from "../../db/models";

export type ArchiveView =
  | { kind: "media"; type?: MediaType }
  | { kind: "knowledge"; domain?: string }
  | { kind: "travel" }
  | { kind: "search" }
  | { kind: "work"; id: string }
  | { kind: "knowledgeDetail"; id: string }
  | { kind: "city"; id: string };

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
    reset,
  };
}
