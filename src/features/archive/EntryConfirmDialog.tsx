import type { ReactNode } from "react";

/** I-06 录入域二次确认（重复作品 / 进度完成 / 删除城市），复用 .dialog 通用件。 */
export function EntryConfirmDialog({
  icon = "⚠️",
  title,
  children,
  cancelLabel = "再想想",
  okLabel = "确认",
  danger = false,
  busy = false,
  onCancel,
  onConfirm,
}: {
  icon?: string;
  title: string;
  children: ReactNode;
  cancelLabel?: string;
  okLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="dialog-wrap" role="presentation">
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title}>
        <div className="dico" aria-hidden="true">
          {icon}
        </div>
        <h3>{title}</h3>
        {children}
        <div className="btns">
          <button type="button" className="cancel" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "ok danger" : "ok"}
            onClick={onConfirm}
            disabled={busy}
          >
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
