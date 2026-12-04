import { useCallback, useEffect, useRef, useState } from "react";
import type { ProfileSettingKey } from "./profile-view";

/**
 * 我的与系统域覆盖层栈（I-07）。
 * 与档案 / 年度 / 事件域同构，state key 用 `profileDepth`，与其他域互不干扰。
 * 不新增路由：屏 29–39 全部作为屏 6 之上的覆盖层视图。
 */
export type ProfileView =
  | { kind: "settings"; key: ProfileSettingKey }
  | { kind: "backup-progress" }
  | { kind: "backup-done" }
  | { kind: "json-confirm" }
  | { kind: "restore-confirm" }
  | { kind: "attachment-clean"; id: string; name: string }
  | { kind: "clear-confirm" };

type HistoryState = { profileDepth?: number } | null;

export function useProfileStack() {
  const [stack, setStack] = useState<ProfileView[]>([]);
  const depth = useRef(0);

  const push = useCallback((view: ProfileView) => {
    setStack((current) => [...current, view]);
    depth.current += 1;
    window.history.pushState({ profileDepth: depth.current }, "");
  }, []);

  const pop = useCallback(() => {
    if (depth.current === 0) return;
    depth.current -= 1;
    setStack((current) => current.slice(0, -1));
    window.history.back();
  }, []);

  /** 替换栈顶（不新增 history 记录）：用于进度 → 完成等原地状态切换。 */
  const replace = useCallback((view: ProfileView) => {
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
      const next = Math.max(0, Math.min(state?.profileDepth ?? 0, depth.current));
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

  return { stack, top: stack[stack.length - 1], push, pop, replace, reset };
}
