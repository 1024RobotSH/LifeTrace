import { RETURN_HINT, SAVED_MESSAGE } from "./entry-view";

/** 屏 47：紧凑确认卡 + 自动返回进度；1.8s 后由父层 pop。 */
export function EntrySaved() {
  return (
    <div
      className="entry-overlay entry-saved"
      role="status"
      aria-live="polite"
      aria-label={SAVED_MESSAGE}
    >
      <div className="saved-toast">
        <span className="saved-icon" aria-hidden="true">
          ✓
        </span>
        <div className="saved-copy">
          <strong>记好啦！</strong>
          <span>这一刻已好好收藏 ✨</span>
        </div>
        <div className="saved-fade">
          <span>{RETURN_HINT}</span>
          <span className="saved-progress" aria-hidden="true">
            <span />
          </span>
        </div>
      </div>
    </div>
  );
}
