import { useState, type FormEvent } from "react";
import type { MediaStatus } from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { AttachmentField } from "../attachments/AttachmentField";
import { domainVisual } from "./archive-constants";
import {
  entryCaption,
  entryTabs,
  entryTitle,
  tabClass,
  visitTypeClass,
  type EntryKind,
} from "./entry-view";
import type { ArchiveData } from "./useArchiveData";

/** 屏 7 / 42–44：四类录入覆盖层，字段 name 对齐 useArchiveData 的 submit 契约。 */
export function EntryForm({
  archive,
  kind,
  workId,
  workName,
  onSwitchKind,
  onPickWork,
  onSaved,
  onClose,
}: {
  archive: ArchiveData;
  kind: EntryKind;
  workId: string;
  workName: string;
  onSwitchKind: (kind: EntryKind) => void;
  onPickWork: () => void;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<MediaStatus>("completed");
  const [rating, setRating] = useState(0);
  const [visitType, setVisitType] = useState<"city" | "place">("city");
  const [more, setMore] = useState(false);

  const isKn = kind === "knowledge";
  const isTravel = kind === "travel";
  const isBook = kind === "book";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // 把本地选择状态注入隐藏字段，保证 submit* 从 FormData 读到最新值。
    const statusInput = form.querySelector<HTMLInputElement>('input[name="status"]');
    if (statusInput) statusInput.value = status;
    const ratingInput = form.querySelector<HTMLInputElement>('input[name="rating"]');
    if (ratingInput) ratingInput.value = rating ? String(rating) : "";

    // 影音/书籍是「关联作品 + 一条观看行为」，走 submitActivity；
    // 知识/旅行各自走对应 submit。返回 false 表示校验/保存失败，留在表单。
    const ok = isKn
      ? await archive.submitKnowledge(event)
      : isTravel
        ? await archive.submitTravel(event)
        : await archive.submitActivity(event);
    if (ok) onSaved();
  }

  return (
    <div className="entry-overlay" role="dialog" aria-modal="true" aria-label={entryTitle}>
      <div className="sheet-head">
        <button className="sheet-x" type="button" aria-label="关闭" onClick={onClose}>
          ✕
        </button>
        <h1>{entryTitle}</h1>
        <p>{entryCaption(kind)}</p>
      </div>

      <div className="typetabs" role="tablist" aria-label="记录类型">
        {entryTabs.map((tab) => (
          <button
            key={tab.kind}
            type="button"
            role="tab"
            aria-selected={tab.kind === kind}
            className={tabClass(tab.kind, kind)}
            onClick={() => onSwitchKind(tab.kind)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form className="form entry-form" onSubmit={submit}>
        {isKn ? (
          <>
            <div className="field">
              <label htmlFor="entry-kn-title">知识点标题</label>
              <input id="entry-kn-title" name="title" required placeholder="例如：具身智能：模仿学习" />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-domain">领域 🏷️</label>
              <select id="entry-kn-domain" name="domain" defaultValue="">
                <option value="">未分类</option>
                {archive.domains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domainVisual(domain).icon} {domain}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="entry-kn-duration">学习时长 ⏱️</label>
              <input id="entry-kn-duration" name="durationMinutes" type="number" min="0" placeholder="210" />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-date">日期 📅</label>
              <input id="entry-kn-date" name="studyDate" type="date" required defaultValue={formatLocalDate()} />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-note">笔记 📝</label>
              <textarea id="entry-kn-note" name="corePoints" rows={3} placeholder="记下你的理解…" />
            </div>
            <input type="hidden" name="status" value="in-progress" />
            <AttachmentField purpose="event" inputName="attachmentIds" />
            <p className="tip">
              ⏱️ 学习时长自动汇入「专业学习 100 小时」年度目标
            </p>
          </>
        ) : isTravel ? (
          <>
            <div className="field">
              <label>到访类型 🗺️</label>
              <div className="pill-row" role="group" aria-label="到访类型">
                <button
                  type="button"
                  className={visitTypeClass("city", visitType)}
                  aria-pressed={visitType === "city"}
                  onClick={() => setVisitType("city")}
                >
                  🏙️ 城市
                </button>
                <button
                  type="button"
                  className={visitTypeClass("place", visitType)}
                  aria-pressed={visitType === "place"}
                  onClick={() => setVisitType("place")}
                >
                  📍 景点
                </button>
              </div>
            </div>
            <div className="field">
              <label htmlFor="entry-tr-city">城市 / 地点</label>
              <input
                id="entry-tr-city"
                name={visitType === "city" ? "cityIds" : "placeIds"}
                placeholder="🔍　苏州"
                list="entry-city-options"
              />
              <datalist id="entry-city-options">
                {archive.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="entry-tr-date">到访日期 📅</label>
              <input id="entry-tr-date" name="startDate" type="date" required defaultValue={formatLocalDate()} />
              <input name="endDate" type="hidden" value={formatLocalDate()} />
              <input name="scope" type="hidden" value="out-of-town" />
            </div>
            <div className="field">
              <label>同行人 👥</label>
              <div className="tag-row">
                {archive.companions.slice(0, 4).map((companion) => (
                  <label key={companion.id} className="tag-del">
                    <input type="checkbox" name="companionIds" value={companion.id} />
                    {companion.name}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <label>照片 🖼️</label>
              <AttachmentField purpose="travel" inputName="attachmentIds" />
            </div>
          </>
        ) : (
          <>
            <div className="field">
              <label>关联作品 🔗</label>
              <button className="input input-button" type="button" onClick={onPickWork}>
                🔍　{workName || "搜索或新建作品…"}
              </button>
              <input type="hidden" name="workId" value={workId} />
              <input type="hidden" name="name" value={workName} />
            </div>
            {isBook && (
              <div className="field">
                <label htmlFor="entry-book-progress">阅读进度 📖</label>
                <input
                  id="entry-book-progress"
                  name="progress"
                  placeholder="已读 20 / 共 200 页"
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="entry-date">完成日期 📅</label>
              <input id="entry-date" name="completionDate" type="date" defaultValue={formatLocalDate()} />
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
              <label>评分 ⭐</label>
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
              <label htmlFor="entry-review">一句话点评 💬</label>
              <input
                id="entry-review"
                name="review"
                className="ph"
                placeholder={isBook ? "读完有什么感想呢？" : "看完有什么感想呢？"}
              />
            </div>
            <button
              className="more-toggle"
              type="button"
              aria-expanded={more}
              onClick={() => setMore((value) => !value)}
            >
              {more ? "▴ 收起" : "▾ 更多（花费时间、图片、标签）"}
            </button>
            {more && (
              <>
                <div className="field">
                  <label htmlFor="entry-time-spent">花费时间（分钟）⏱️</label>
                  <input
                    id="entry-time-spent"
                    name="timeSpentMinutes"
                    type="number"
                    min="0"
                    placeholder="120"
                  />
                </div>
                <div className="field">
                  <label>图片 🖼️</label>
                  <AttachmentField purpose="event" inputName="attachmentIds" />
                </div>
                <div className="field">
                  <label htmlFor="entry-tags">标签 🏷️</label>
                  <input
                    id="entry-tags"
                    name="tags"
                    placeholder="科幻，经典（用逗号分隔）"
                  />
                </div>
              </>
            )}
            <input name="type" type="hidden" value={isBook ? "book" : "movie"} />
          </>
        )}

        <button className="save-btn" type="submit" disabled={archive.busy}>
          {archive.busy ? "保存中…" : "记好啦 ✨"}
        </button>
      </form>
    </div>
  );
}
