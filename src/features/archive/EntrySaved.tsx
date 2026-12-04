import { RETURN_HINT, SAVED_MESSAGE } from "./entry-view";

/** 屏 47：保存成功反馈，toast + 「即将返回」脚注；1.8s 后由父层 pop。 */
export function EntrySaved() {
  return (
    <div className="entry-overlay entry-saved" role="status" aria-live="polite">
      <div className="saved-toast" role="status">
        {SAVED_MESSAGE}
      </div>
      <div className="saved-fade">
        <span>{RETURN_HINT}</span>
      </div>
    </div>
  );
}
