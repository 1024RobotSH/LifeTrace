import { useEffect, useRef } from "react";
import {
  toastClassName,
  type ToastVariant,
} from "../../features/feedback/global-state";

type DelightToastProps = {
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
  onDone?: () => void;
};

export function DelightToast({
  message,
  variant = "success",
  durationMs = 2400,
  onDone,
}: DelightToastProps) {
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => onDoneRef.current?.(), durationMs);
    return () => window.clearTimeout(timer);
  }, [message, durationMs]);

  if (!message) return null;
  return (
    <div className={toastClassName(variant)} role="status" aria-live="polite">
      <span aria-hidden="true">{variant === "success" ? "✨" : "💡"}</span>
      <span className="delight-toast-text">{message}</span>
    </div>
  );
}
