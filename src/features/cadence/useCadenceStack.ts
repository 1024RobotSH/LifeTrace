import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 事件域覆盖层栈（I-04 D1）。
 * 与 archive 的栈同构但 state key 用 `cadenceDepth`，两域互不干扰；
 * 只在栈非空时 pushState，popstate 只处理带 `cadenceDepth` 的 state。
 */
export type CadenceView =
  | { kind: "manage" }
  | { kind: "detail"; id: string }
  | { kind: "create" }
  | { kind: "edit"; id: string }
  | { kind: "delete"; id: string };

type HistoryState = { cadenceDepth?: number } | null;

export function useCadenceStack() {
  const [stack, setStack] = useState<CadenceView[]>([]);
  const depth = useRef(0);

  const push = useCallback((view: CadenceView) => {
    setStack((current) => [...current, view]);
    depth.current += 1;
    window.history.pushState({ cadenceDepth: depth.current }, "");
  }, []);

  const pop = useCallback(() => {
    if (depth.current === 0) return;
    depth.current -= 1;
    setStack((current) => current.slice(0, -1));
    window.history.back();
  }, []);

  /** 替换栈顶（不发 history），用于「编辑」在 19/20 间切换时保持同一层 */
  const replace = useCallback((view: CadenceView) => {
    setStack((current) =>
      current.length ? [...current.slice(0, -1), view] : current,
    );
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
      const next = Math.max(
        0,
        Math.min(state?.cadenceDepth ?? 0, depth.current),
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

  return {
    stack,
    top: stack[stack.length - 1],
    push,
    pop,
    replace,
    reset,
  };
}
