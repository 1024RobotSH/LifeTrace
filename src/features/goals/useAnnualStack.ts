import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 年度域覆盖层栈（I-05 D1）。
 * 与事件域 / 档案域同构，state key 用 `annualDepth`，与其他域互不干扰。
 */
export type AnnualView =
  | { kind: "year" }
  | { kind: "form" }
  | { kind: "edit"; id: string }
  | { kind: "detail"; id: string }
  | { kind: "delete"; id: string };

type HistoryState = { annualDepth?: number } | null;

export function useAnnualStack() {
  const [stack, setStack] = useState<AnnualView[]>([]);
  const depth = useRef(0);

  const push = useCallback((view: AnnualView) => {
    setStack((current) => [...current, view]);
    depth.current += 1;
    window.history.pushState({ annualDepth: depth.current }, "");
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
      const next = Math.max(0, Math.min(state?.annualDepth ?? 0, depth.current));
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
