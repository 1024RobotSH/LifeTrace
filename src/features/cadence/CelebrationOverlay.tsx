import { useEffect } from "react";
import { CelebrationBurst } from "../../components/delight/CelebrationBurst";
import { formatMonthDay } from "./cadence-view";

const CONFETTI = [
  { emoji: "🎊", style: { top: "14%", left: "16%" } },
  { emoji: "⭐", style: { top: "22%", right: "18%" } },
  { emoji: "✨", style: { top: "40%", left: "10%" } },
  { emoji: "🎈", style: { top: "48%", right: "12%" } },
  { emoji: "🌟", style: { top: "66%", left: "20%" } },
  { emoji: "🎊", style: { top: "72%", right: "22%" } },
] as const;

export type CelebrationPayload = {
  name: string;
  count: number;
  dueDate?: string;
};

type CelebrationOverlayProps = CelebrationPayload & {
  onDone: () => void;
  durationMs?: number;
};

/**
 * 屏 10 庆祝反馈（DESIGN §7.2 #14）。
 * 纯反馈层：组件内状态承载，不写 history、不入覆盖层栈（专项 §3 分类 / I-04 D3）。
 */
export function CelebrationOverlay({
  name,
  count,
  dueDate,
  onDone,
  durationMs = 2600,
}: CelebrationOverlayProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onDone]);

  return (
    <div
      className="celebrate"
      role="status"
      aria-live="polite"
      aria-label={`${name}完成一次`}
    >
      <CelebrationBurst durationMs={durationMs} />
      {CONFETTI.map((piece, index) => (
        <span
          key={`${piece.emoji}-${index}`}
          className="confetti"
          style={piece.style}
          aria-hidden="true"
        >
          {piece.emoji}
        </span>
      ))}
      <div className="trophy" aria-hidden="true">
        🏆
      </div>
      <h3>完成啦！🎉</h3>
      <p>
        「{name}」今天又完成一次
        <br />
        每一次如约而至，都值得被记住 ✨
      </p>
      <div className="stats">
        <div>
          <b>{count}</b>共完成
        </div>
        <div>
          <b>{dueDate ? formatMonthDay(dueDate) : "—"}</b>下次提醒
        </div>
        <div>
          <b>+1</b>今天 🏅
        </div>
      </div>
      <button type="button" className="celebrate-cta" onClick={onDone}>
        太棒啦 ✨
      </button>
    </div>
  );
}
