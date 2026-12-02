import { useEffect, useMemo } from "react";

const CONFETTI_COLORS = [
  "--color-primary",
  "--color-mint",
  "--color-blue",
  "--color-coral",
  "--color-lemon",
] as const;

type CelebrationBurstProps = {
  onDone?: () => void;
  durationMs?: number;
};

export function CelebrationBurst({
  onDone,
  durationMs = 1800,
}: CelebrationBurstProps) {
  const confetti = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => ({
        id: index,
        left: `${(index * 7 + 4) % 100}%`,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        delay: `${(index % 5) * 80}ms`,
        duration: `${1200 + (index % 4) * 200}ms`,
      })),
    [],
  );

  const sparkles = useMemo(
    () => [
      { id: "s1", left: "18%", emoji: "✨", delay: "0ms" },
      { id: "s2", left: "72%", emoji: "🎉", delay: "180ms" },
      { id: "s3", left: "46%", emoji: "✨", delay: "360ms" },
    ],
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => onDone?.(), durationMs);
    return () => window.clearTimeout(timer);
  }, [onDone, durationMs]);

  return (
    <div className="celebration-confetti" aria-hidden="true">
      {confetti.map((piece) => (
        <i
          key={piece.id}
          style={{
            left: piece.left,
            background: `var(${piece.color})`,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
          }}
        />
      ))}
      {sparkles.map((sparkle) => (
        <span
          key={sparkle.id}
          className="celebration-star"
          style={{ left: sparkle.left, animationDelay: sparkle.delay }}
        >
          {sparkle.emoji}
        </span>
      ))}
    </div>
  );
}
