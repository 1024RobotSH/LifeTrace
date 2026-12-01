import { emotionalCopy } from "../../emotion";

type EmptyStateProps = {
  title: string;
  actionLabel: string;
  onAction: () => void;
};

export function EmptyState({ title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section className="empty-state" aria-label={title}>
      <div className="empty-illustration" aria-hidden="true">
        🐣
      </div>
      <h2>{title}</h2>
      <p>{emotionalCopy.empty}</p>
      <button type="button" className="primary-button" onClick={onAction}>
        {actionLabel}
      </button>
    </section>
  );
}
