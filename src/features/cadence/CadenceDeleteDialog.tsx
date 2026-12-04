import type { ReactNode } from "react";

type CadenceDeleteDialogProps = {
  /** 标题，如「确定删除「洗车」吗？」 */
  title: string;
  /** 说明文案，可含 <br /> 分行 */
  children: ReactNode;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * 屏 21 删除确认（I-04 G4）。
 * §7.2 #38 `.dialog-wrap` + #45 `.dialog`；D6 遮罩用 --ink + opacity 等价 rgba(58,58,68,.42)。
 * 按设计稿只认「再想想 / 确认删除」两个按钮，点遮罩不关闭。
 */
export function CadenceDeleteDialog({
  title,
  children,
  busy = false,
  onCancel,
  onConfirm,
}: CadenceDeleteDialogProps) {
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
