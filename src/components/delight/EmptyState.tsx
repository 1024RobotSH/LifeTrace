import { Fragment, type ReactNode } from "react";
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
  /** 页面级空态：§7.2 #44 全屏居中 + 170×150 插画；默认卡片式不变。 */
  page?: boolean;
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
  page = false,
}: EmptyStateProps) {
  const classes = ["empty-state"];
  if (page) classes.push("empty-state--page");
  if (className) classes.push(className);
  return (
    <section className={classes.join(" ")} aria-label={title}>
      <div className="empty-illustration">
        <Illustration variant={variant} size={size} />
      </div>
      <h2>{title}</h2>
      <p>
        {(description ?? emotionalCopy.empty)
          .split("\n")
          .map((line, index) => (
            <Fragment key={`${line}-${index}`}>
              {index > 0 && <br />}
              {line}
            </Fragment>
          ))}
      </p>
      {children ??
        (actionLabel ? (
          <button type="button" className="primary-button" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null)}
    </section>
  );
}
