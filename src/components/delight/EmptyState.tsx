import type { ReactNode } from "react";
import { emotionalCopy } from "../../emotion";
import { Illustration, type IllustrationVariant } from "./Illustration";

type EmptyStateProps = {
  variant?: IllustrationVariant;
  size?: "sm" | "md" | "lg";
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
  className?: string;
};

export function EmptyState({
  variant = "empty",
  size = "md",
  title,
  description,
  actionLabel,
  onAction,
  children,
  className,
}: EmptyStateProps) {
  const classes = ["empty-state"];
  if (className) classes.push(className);
  return (
    <section className={classes.join(" ")} aria-label={title}>
      <div className="empty-illustration">
        <Illustration variant={variant} size={size} />
      </div>
      <h2>{title}</h2>
      <p>{description ?? emotionalCopy.empty}</p>
      {children ??
        (actionLabel ? (
          <button type="button" className="primary-button" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null)}
    </section>
  );
}
