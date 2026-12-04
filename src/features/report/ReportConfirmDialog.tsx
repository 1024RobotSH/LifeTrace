import type { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** 报告域删除快照确认：复用 §7.2 #38 / #45 通用弹窗 */
export default function ReportConfirmDialog({
  title,
  children,
  busy = false,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <div className="dialog-wrap" role="presentation">
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dico" aria-hidden="true">
          ⚠️
        </div>
        <h3>{title}</h3>
        <p>{children}</p>
        <div className="btns">
          <button type="button" className="cancel" onClick={onCancel}>
            再想想
          </button>
          <button
            type="button"
            className="ok danger"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "删除中…" : "确认删除"}
          </button>
        </div>
      </div>
    </div>
  );
}
