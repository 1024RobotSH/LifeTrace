import type { FormEvent, ReactNode } from "react";

export function ArchiveForm({
  title,
  onSubmit,
  onCancel,
  children,
  submitLabel = "保存",
}: {
  title: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  children: ReactNode;
  submitLabel?: string;
}) {
  return (
    <form className="archive-form" onSubmit={onSubmit}>
      <h3>{title}</h3>
      <div className="archive-form-grid">{children}</div>
      <div className="archive-actions">
        <button className="primary-button" type="submit">
          {submitLabel}
        </button>
        <button className="secondary-button" type="button" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="archive-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
