import type { ReactNode } from "react";

type ProfileConfirmDialogProps = {
  title: string;
  children: ReactNode;
  busy?: boolean;
  cancelLabel?: string;
  confirmLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * I-07 我的与系统域通用二次确认。
 * 复用 §7.2 #38 `.dialog-wrap` + #45 `.dialog`，替换 StorageBackupPanel 的 window.confirm。
 */
export function ProfileConfirmDialog({
  title,
  children,
  busy = false,
  cancelLabel = "再想想",
  confirmLabel = "确认",
  danger = false,
  onCancel,
  onConfirm,
}: ProfileConfirmDialogProps) {
  return (
    <div className="dialog-wrap" role="presentation">
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dico" aria-hidden="true">
          {danger ? "⚠️" : "💾"}
        </div>
        <h3>{title}</h3>
        <p>{children}</p>
        <div className="btns">
          <button type="button" className="cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`ok${danger ? " danger" : ""}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "处理中…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
