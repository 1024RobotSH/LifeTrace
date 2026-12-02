import type { ReactNode } from "react";

export type IllustrationVariant =
  | "empty"
  | "no-result"
  | "goal-celebration"
  | "backup-success"
  | "storage-low"
  | "report-cover"
  | "mascot";

type IllustrationProps = {
  variant: IllustrationVariant;
  size?: "sm" | "md" | "lg";
  float?: boolean;
  className?: string;
};

function EmptyIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <rect
        x="30"
        y="64"
        width="60"
        height="34"
        rx="6"
        fill="var(--color-surface)"
        stroke="var(--color-blue)"
        strokeWidth="3"
      />
      <line
        x1="60"
        y1="64"
        x2="60"
        y2="98"
        stroke="var(--color-blue)"
        strokeWidth="2"
      />
      <ellipse
        cx="60"
        cy="46"
        rx="26"
        ry="24"
        fill="var(--color-lemon-soft)"
        stroke="var(--color-lemon)"
        strokeWidth="3"
      />
      <path
        d="M40 50 q-8 6 -2 14"
        stroke="var(--color-lemon)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M80 50 q8 6 2 14"
        stroke="var(--color-lemon)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="51" cy="42" r="2.5" fill="var(--color-ink)" />
      <circle cx="69" cy="42" r="2.5" fill="var(--color-ink)" />
      <path d="M57 48 l3 4 3 -4 z" fill="var(--color-primary)" />
      <circle cx="45" cy="50" r="3" fill="var(--color-coral)" opacity="0.5" />
      <circle cx="75" cy="50" r="3" fill="var(--color-coral)" opacity="0.5" />
    </svg>
  );
}

function NoResultIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <circle
        cx="52"
        cy="52"
        r="22"
        fill="var(--color-blue-soft)"
        stroke="var(--color-blue)"
        strokeWidth="5"
      />
      <line
        x1="68"
        y1="68"
        x2="88"
        y2="88"
        stroke="var(--color-blue)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="44" cy="46" r="2" fill="var(--color-blue)" />
      <circle cx="58" cy="50" r="1.5" fill="var(--color-blue)" />
    </svg>
  );
}

function GoalCelebrationIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <path
        d="M30 24 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z"
        fill="var(--color-lemon)"
      />
      <path
        d="M92 20 l2.5 5.5 5.5 0.8 -4 3.8 1 5.4 -5 -2.6 -5 2.6 1 -5.4 -4 -3.8 5.5 -0.8 z"
        fill="var(--color-coral)"
      />
      <path
        d="M42 40 h36 v10 a18 18 0 0 1 -36 0 z"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="2.5"
      />
      <path
        d="M42 42 q-10 0 -10 8 q0 8 10 8"
        fill="none"
        stroke="var(--color-lemon-focus)"
        strokeWidth="3"
      />
      <path
        d="M78 42 q10 0 10 8 q0 8 -10 8"
        fill="none"
        stroke="var(--color-lemon-focus)"
        strokeWidth="3"
      />
      <rect
        x="54"
        y="68"
        width="12"
        height="10"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="2.5"
      />
      <rect
        x="46"
        y="78"
        width="28"
        height="8"
        rx="3"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function BackupSuccessIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <rect
        x="30"
        y="44"
        width="60"
        height="44"
        rx="6"
        fill="var(--color-mint-soft)"
        stroke="var(--color-mint)"
        strokeWidth="3"
      />
      <path d="M30 56 h60" stroke="var(--color-mint)" strokeWidth="3" />
      <path d="M56 44 v12 M64 44 v12" stroke="var(--color-mint)" strokeWidth="3" />
      <path
        d="M48 66 l8 8 16 -16"
        fill="none"
        stroke="var(--color-mint-focus)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StorageLowIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <circle
        cx="60"
        cy="60"
        r="34"
        fill="var(--color-coral-soft)"
        stroke="var(--color-coral)"
        strokeWidth="3"
      />
      <path
        d="M44 50 l8 3"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M76 50 l-8 3"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="48" cy="60" r="3" fill="var(--color-ink)" />
      <circle cx="72" cy="60" r="3" fill="var(--color-ink)" />
      <path
        d="M52 74 q8 -6 16 0"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M86 44 q4 8 0 12 q-4 -4 0 -12 z" fill="var(--color-blue)" />
    </svg>
  );
}

function ReportCoverIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <rect
        x="28"
        y="30"
        width="64"
        height="60"
        rx="8"
        fill="var(--color-mint-soft)"
        stroke="var(--color-mint)"
        strokeWidth="3"
      />
      <rect x="28" y="30" width="64" height="16" rx="8" fill="var(--color-mint)" />
      <line
        x1="40"
        y1="22"
        x2="40"
        y2="34"
        stroke="var(--color-mint)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1="80"
        y1="22"
        x2="80"
        y2="34"
        stroke="var(--color-mint)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1="40"
        y1="58"
        x2="80"
        y2="58"
        stroke="var(--color-mint)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <line
        x1="40"
        y1="68"
        x2="70"
        y2="68"
        stroke="var(--color-mint)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <line
        x1="40"
        y1="78"
        x2="76"
        y2="78"
        stroke="var(--color-mint)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M90 28 l2 4.5 4.5 0.7 -3.2 3.1 0.8 4.5 -4.1 -2.2 -4.1 2.2 0.8 -4.5 -3.2 -3.1 4.5 -0.7 z"
        fill="var(--color-lemon)"
      />
    </svg>
  );
}

function MascotIllustration(): ReactNode {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <ellipse
        cx="60"
        cy="70"
        rx="30"
        ry="32"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="3"
      />
      <path
        d="M40 44 l-5 -16 l11 7 z"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M80 44 l5 -16 l-11 7 z"
        fill="var(--color-lemon)"
        stroke="var(--color-lemon-focus)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="64" r="3" fill="var(--color-ink)" />
      <circle cx="70" cy="64" r="3" fill="var(--color-ink)" />
      <circle cx="42" cy="74" r="3.5" fill="var(--color-coral)" opacity="0.55" />
      <circle cx="78" cy="74" r="3.5" fill="var(--color-coral)" opacity="0.55" />
      <path
        d="M54 74 q6 6 12 0"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M60 90 C 48 78, 38 84, 38 94 C 38 104, 60 112, 60 112 C 60 112, 82 104, 82 94 C 82 84, 72 78, 60 90 Z"
        fill="var(--color-primary)"
        stroke="var(--color-primary-focus)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const VARIANTS: Record<IllustrationVariant, () => ReactNode> = {
  empty: EmptyIllustration,
  "no-result": NoResultIllustration,
  "goal-celebration": GoalCelebrationIllustration,
  "backup-success": BackupSuccessIllustration,
  "storage-low": StorageLowIllustration,
  "report-cover": ReportCoverIllustration,
  mascot: MascotIllustration,
};

export function Illustration({
  variant,
  size = "md",
  float = false,
  className,
}: IllustrationProps) {
  const Render = VARIANTS[variant];
  const sizeClass =
    size === "sm" ? "illustration--sm" : size === "lg" ? "illustration--lg" : "";
  const classes = ["illustration"];
  if (sizeClass) classes.push(sizeClass);
  if (float) classes.push("illustration-float");
  if (className) classes.push(className);
  return (
    <span className={classes.join(" ")} aria-hidden="true">
      <svg viewBox="0 0 120 120">{Render()}</svg>
    </span>
  );
}
