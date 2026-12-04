import { useState, type FormEvent } from "react";
import type { MediaStatus, MediaWork } from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { AttachmentField } from "../attachments/AttachmentField";
import { activityCaption } from "./entry-view";
import type { ArchiveData } from "./useArchiveData";

/** 屏 46：记录一次观看。workId 固定，字段对齐 submitActivity。 */
export function ActivityForm({
  archive,
  work,
  nth,
  onSaved,
  onClose,
}: {
  archive: ArchiveData;
  work: MediaWork;
  nth: number;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<MediaStatus>("completed");
  const [rating, setRating] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const statusInput = form.querySelector<HTMLInputElement>('input[name="status"]');
    if (statusInput) statusInput.value = status;
    const ratingInput = form.querySelector<HTMLInputElement>('input[name="rating"]');
    if (ratingInput) ratingInput.value = rating ? String(rating) : "";
    const ok = await archive.submitActivity(event);
    if (ok) onSaved();
  }

  return (
    <div className="entry-overlay" role="dialog" aria-modal="true" aria-label="记一次观看">
      <div className="sheet-head">
        <button className="sheet-x" type="button" aria-label="关闭" onClick={onClose}>
          ✕
        </button>
        <h1>记一次观看 🎬</h1>
        <p>{activityCaption(work.name, nth)}</p>
      </div>

      <form className="form entry-form" onSubmit={submit}>
        <input type="hidden" name="workId" value={work.id} />
        <div className="field">
          <label htmlFor="act-date">观看日期 📅</label>
          <input id="act-date" name="completionDate" type="date" defaultValue={formatLocalDate()} />
          <input name="startDate" type="hidden" value={formatLocalDate()} />
        </div>
        <div className="field">
          <label>状态 🔄</label>
          <div className="pill-row" role="group" aria-label="状态">
            {(
              [
                ["planned", "💭 想看"],
                ["in-progress", "⏳ 进行中"],
                ["completed", "✅ 已完成"],
              ] as Array<[MediaStatus, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={status === value ? "pill-demo on" : "pill-demo"}
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <input type="hidden" name="status" value={status} />
        </div>
        <div className="field">
          <label>本次评分 ⭐</label>
          <div className="star-row" role="group" aria-label="评分">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={value <= rating ? "star" : "star off"}
                aria-label={`${value} 星`}
                aria-pressed={value === rating}
                onClick={() => setRating(value)}
              >
                ★
              </button>
            ))}
          </div>
          <input type="hidden" name="rating" value={rating ? String(rating) : ""} />
        </div>
        <div className="field">
          <label htmlFor="act-review">一句话点评 💬</label>
          <textarea id="act-review" name="review" rows={3} placeholder="这次看完有什么感想？" />
        </div>
        <div className="field">
          <label>照片 🖼️</label>
          <AttachmentField purpose="event" inputName="attachmentIds" />
        </div>

        <button className="save-btn" type="submit" disabled={archive.busy}>
          {archive.busy ? "保存中…" : "记好啦 ✨"}
        </button>
      </form>
      <p className="tip">
        同一作品多次观看不重复建档，作品数去重、行为数按记录计 🔗
      </p>
    </div>
  );
}
