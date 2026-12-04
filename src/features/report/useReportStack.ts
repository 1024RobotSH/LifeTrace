import { useCallback, useEffect, useRef, useState } from "react";

/** 报告域覆盖层栈（I-05 D1），state key `reportDepth` 与其他域互不干扰 */
export type ReportView =
  | { kind: "reflection" }
  | { kind: "preview" }
  | { kind: "export" }
  | { kind: "snapshots"; justSaved?: boolean }
  | { kind: "snapshot"; id: string }
  | { kind: "delete"; id: string };

type HistoryState = { reportDepth?: number } | null;

export function useReportStack() {
  const [stack, setStack] = useState<ReportView[]>([]);
  const depth = useRef(0);

  const push = useCallback((view: ReportView) => {
    setStack((current) => [...current, view]);
    depth.current += 1;
    window.history.pushState({ reportDepth: depth.current }, "");
  }, []);

  const pop = useCallback(() => {
    if (depth.current === 0) return;
    depth.current -= 1;
    setStack((current) => current.slice(0, -1));
    window.history.back();
  }, []);

  const reset = useCallback(() => {
    const steps = depth.current;
    if (steps === 0) return;
    depth.current = 0;
    setStack([]);
    window.history.go(-steps);
  }, []);

  useEffect(() => {
    function handlePop(event: PopStateEvent) {
      const state = event.state as HistoryState;
      const next = Math.max(0, Math.min(state?.reportDepth ?? 0, depth.current));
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

  return { stack, top: stack[stack.length - 1], push, pop, reset };
}
