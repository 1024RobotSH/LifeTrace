import { Fragment } from "react";
import { useNavigate } from "react-router-dom";
import { FAILURE_DIALOG_COPY, type DialogFailure } from "./global-state";

type AttachmentFailureDialogProps = {
  failure: DialogFailure;
  onCancel: () => void;
  onRetry: () => void;
};

/**
 * 屏 40 / 41：HEIC 解码失败与存储配额不足降级。
 * 复用 §7.2 #38 `.dialog-wrap` + #45 `.dialog`；点遮罩不关闭（与 I-04 确认弹窗一致）。
 */
export function AttachmentFailureDialog({
  failure,
  onCancel,
  onRetry,
}: AttachmentFailureDialogProps) {
  const navigate = useNavigate();
  const copy = FAILURE_DIALOG_COPY[failure.kind];

  function confirm() {
    if (copy.confirmAction === "backup") {
      navigate("/profile");
      return;
    }
    onRetry();
  }

  return (
    <div className="dialog-wrap" role="presentation">
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={copy.title}
      >
        <div className="dico" aria-hidden="true">
          {copy.icon}
        </div>
        <h3>{copy.title}</h3>
        <p>
          {copy.lines.map((line, index) => (
            <Fragment key={line}>
              {index > 0 && <br />}
              {line}
            </Fragment>
          ))}
        </p>
        <div className="btns">
          <button type="button" className="cancel" onClick={onCancel}>
            {copy.cancelLabel}
          </button>
          <button type="button" className="ok" onClick={confirm}>
            {copy.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
