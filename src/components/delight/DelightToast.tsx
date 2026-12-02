import { useEffect, useRef } from "react";

type DelightToastProps = {
  message: string;
  type?: "success" | "info";
  durationMs?: number;
  onDone?: () => void;
};

export function DelightToast({
  message,
  type = "success",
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
    <div className="delight-toast" role="status" aria-live="polite">
      <span aria-hidden="true">{type === "success" ? "✨" : "💡"}</span>
      <span>{message}</span>
    </div>
  );
}
