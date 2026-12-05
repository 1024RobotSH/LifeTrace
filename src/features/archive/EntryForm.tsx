import { useState, type FormEvent } from "react";
import type { MediaType, TravelRecord } from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { AttachmentField } from "../attachments/AttachmentField";
import {
  domainVisual,
  entertainmentTypes,
  knowledgePlatforms,
  knowledgeResourceTypeLabels,
  mediaTypeLabels,
} from "./archive-constants";
import { StarPicker } from "./StarPicker";
import {
  entryCaption,
  entryTabs,
  entryTitle,
  tabClass,
  type EntryKind,
} from "./entry-view";
import type { ArchiveData } from "./useArchiveData";

function RepeatFields({
  label,
  itemLabel,
  name,
  values,
  onChange,
  placeholder,
  listId,
}: {
  label: string;
  itemLabel: string;
  name: "placeNames" | "hotelNames";
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  listId?: string;
}) {
  function remove(index: number) {
    onChange(
      values.length === 1 ? [""] : values.filter((_, i) => i !== index),
    );
  }

  return (
    <div
      className="field archive-field travel-field travel-repeat"
      role="group"
      aria-label={label}
    >
      <span>{label}</span>
      {values.map((value, index) => (
        <div className="travel-repeat-row" key={index}>
          <input
            aria-label={`${itemLabel} ${index + 1}`}
            name={name}
            value={value}
            placeholder={placeholder}
            list={listId}
            onChange={(event) =>
              onChange(
                values.map((item, i) =>
                  i === index ? event.target.value : item,
                ),
              )
            }
          />
          <button
            type="button"
            className="text-button danger travel-remove"
            aria-label={`删除${itemLabel} ${index + 1}`}
            onClick={() => remove(index)}
          >
            删除
          </button>
        </div>
      ))}
      <button
        type="button"
        className="link-btn travel-add"
        onClick={() => onChange([...values, ""])}
      >
        ＋ 添加{itemLabel}
      </button>
    </div>
  );
}

/** 记一笔与旅程编辑共用：新城市/景点按名称复用或自动建档。 */
export function TravelFields({
  archive,
  trip,
  idPrefix,
}: {
  archive: ArchiveData;
  trip?: TravelRecord;
  idPrefix: string;
}) {
  const details = trip ? archive.tripDetails[trip.id] : undefined;
  const legacyCompanionText = trip?.companionIds
    .flatMap((id) => {
      const companion = archive.companions.find((item) => item.id === id);
      return companion ? [companion.name] : [];
    })
    .join("、");
  const [rating, setRating] = useState(trip?.rating ?? 0);
  const [placeNames, setPlaceNames] = useState(() => {
    const names = [...new Set(details?.placeNames ?? [])];
    return names.length ? names : [""];
  });
  const [hotelNames, setHotelNames] = useState(() =>
    trip?.hotelNames?.length ? trip.hotelNames : [""],
  );

  return (
    <>
      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-city`}>城市 🏙️</label>
        <input
          id={`${idPrefix}-city`}
          name="cityName"
          required
          defaultValue={details?.cityNames[0] ?? ""}
          placeholder="例如：苏州"
          list={`${idPrefix}-city-options`}
        />
        <datalist id={`${idPrefix}-city-options`}>
          {archive.cities.map((city) => (
            <option key={city.id} value={city.name}>
              {city.region}
            </option>
          ))}
        </datalist>
        <input name="scope" type="hidden" value={trip?.scope ?? "out-of-town"} />
      </div>

      <RepeatFields
        label="景点 📍"
        itemLabel="景点"
        name="placeNames"
        values={placeNames}
        onChange={setPlaceNames}
        placeholder="景点名称（选填）"
        listId={`${idPrefix}-place-options`}
      />
      <datalist id={`${idPrefix}-place-options`}>
        {archive.places.map((place) => (
          <option key={place.id} value={place.name}>
            {archive.cities.find((city) => city.id === place.cityId)?.name}
          </option>
        ))}
      </datalist>

      <RepeatFields
        label="酒店 🏨"
        itemLabel="酒店"
        name="hotelNames"
        values={hotelNames}
        onChange={setHotelNames}
        placeholder="酒店名称（选填）"
      />

      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-start`}>开始日期 📅</label>
        <input
          id={`${idPrefix}-start`}
          name="startDate"
          type="date"
          required
          defaultValue={trip?.startDate ?? formatLocalDate()}
        />
      </div>
      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-end`}>结束日期 📅</label>
        <input
          id={`${idPrefix}-end`}
          name="endDate"
          type="date"
          required
          defaultValue={trip?.endDate ?? formatLocalDate()}
        />
      </div>

      <div className="field archive-field travel-field">
        <label>城市综合评价 ⭐</label>
        <StarPicker value={rating} onChange={setRating} name="城市综合评价 ⭐" />
        <input type="hidden" name="rating" value={rating ? String(rating) : ""} />
      </div>

      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-parking`}>停车 🅿️</label>
        <input
          id={`${idPrefix}-parking`}
          name="parking"
          defaultValue={trip?.parking}
          placeholder="选填，如停车场、位置或费用"
        />
      </div>

      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-companions`}>同行人 👥</label>
        <input
          id={`${idPrefix}-companions`}
          name="companionText"
          autoComplete="off"
          defaultValue={trip?.companionText ?? legacyCompanionText}
          placeholder="例如：爸爸、妈妈、乐乐一家（选填）"
        />
      </div>

      <div className="field archive-field travel-field">
        <label htmlFor={`${idPrefix}-review`}>一句话点评 💬</label>
        <input
          id={`${idPrefix}-review`}
          name="review"
          defaultValue={trip?.review}
          placeholder="这座城市最让你难忘的是什么？"
        />
      </div>
      <div className="field archive-field travel-field">
        <label>图片 🖼️</label>
        <AttachmentField
          initialIds={trip?.attachmentIds}
          purpose="travel"
          inputName="attachmentIds"
        />
      </div>
    </>
  );
}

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
  onPickWork: (type: MediaType) => void;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(0);
  /** 知识作者独立受控，避免浏览器表单恢复或其他页签日期值串入。 */
  const [knowledgeAuthor, setKnowledgeAuthor] = useState("");
  /** 直接输入的作品名；选已有作品时由 workName 回填。 */
  const [name, setName] = useState(workName);
  const pickedWork = archive.works.find((work) => work.id === workId);
  const [type, setType] = useState<MediaType>(pickedWork?.type ?? "movie");
  /** 关联作品变化时在渲染阶段同步名称与类型（避免 effect 级联渲染）。 */
  const [syncedWork, setSyncedWork] = useState({ id: workId, name: workName });
  if (syncedWork.id !== workId || syncedWork.name !== workName) {
    setSyncedWork({ id: workId, name: workName });
    setName(workName);
    if (pickedWork) setType(pickedWork.type);
  }

  const isKn = kind === "knowledge";
  const isTravel = kind === "travel";
  const isBook = kind === "book";
  /** 从书籍页签切回娱乐时，把 book 归一到可选的娱乐类型。 */
  const mediaType = entertainmentTypes.includes(type) ? type : "movie";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // 评分是本地状态，写回隐藏字段，保证 submit* 从 FormData 读到最新值。
    const ratingInput = form.querySelector<HTMLInputElement>('input[name="rating"]');
    if (!isTravel && ratingInput) {
      ratingInput.value = rating ? String(rating) : "";
    }

    // 娱乐/书籍是「作品 + 一条完成记录」，走 submitActivity；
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
            onClick={() => {
              setRating(0);
              setKnowledgeAuthor("");
              onSwitchKind(tab.kind);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form key={kind} className="form entry-form" onSubmit={submit}>
        {isKn ? (
          <>
            <div className="field">
              <label htmlFor="entry-kn-title">名称 🧠</label>
              <input
                id="entry-kn-title"
                name="title"
                required
                placeholder="例如：具身智能：模仿学习"
              />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-domain">领域 🏷️</label>
              <select id="entry-kn-domain" name="domain" defaultValue="">
                <option value="">未分类</option>
                {archive.domains.map((domain) => (
                  <option key={domain.id} value={domain.name}>
                    {domainVisual(domain.name, domain.emoji).icon} {domain.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="entry-kn-author">作者 ✍️</label>
              <input
                id="entry-kn-author"
                name="author"
                type="text"
                inputMode="text"
                autoComplete="off"
                value={knowledgeAuthor}
                onChange={(event) => setKnowledgeAuthor(event.target.value)}
                placeholder="作者 / 讲师（中英文均可）"
              />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-date">完成日期 📅</label>
              <input
                id="entry-kn-date"
                name="studyDate"
                type="date"
                required
                defaultValue={formatLocalDate()}
              />
            </div>
            <div className="field">
              <label>评分 ⭐</label>
              <StarPicker value={rating} onChange={setRating} />
              <input type="hidden" name="rating" value={rating ? String(rating) : ""} />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-resource-type">内容类型 📚</label>
              <select id="entry-kn-resource-type" name="resourceType" defaultValue="">
                <option value="">未分类</option>
                {Object.entries(knowledgeResourceTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="entry-kn-platform">平台 📺</label>
              <select id="entry-kn-platform" name="platform" defaultValue="">
                <option value="">未选择</option>
                {knowledgePlatforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="entry-kn-link">链接 🔗</label>
              <input
                id="entry-kn-link"
                name="resourceUrl"
                type="url"
                placeholder="选填，如 https://www.bilibili.com/video/..."
              />
            </div>
            <div className="field">
              <label htmlFor="entry-kn-review">一句话点评 💬</label>
              <input
                id="entry-kn-review"
                name="review"
                placeholder="学完之后最想说的一句话…"
              />
            </div>
            <div className="field">
              <label>图片 🖼️</label>
              <AttachmentField purpose="event" inputName="attachmentIds" />
            </div>
            <input type="hidden" name="status" value="mastered" />
          </>
        ) : isTravel ? (
          <TravelFields archive={archive} idPrefix="entry-tr" />
        ) : (
          <>
            <div className="field">
              <label htmlFor="entry-work-name">{isBook ? "书名 📖" : "名称 🎬"}</label>
              <input
                id="entry-work-name"
                name="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={isBook ? "例如：人类简史" : "例如：星际穿越"}
              />
              <button
                className="link-btn"
                type="button"
                onClick={() => onPickWork(isBook ? "book" : mediaType)}
              >
                🔍 从已有{isBook ? "书" : "作品"}中选择
              </button>
              <input
                type="hidden"
                name="workId"
                value={name.trim() === workName.trim() ? workId : ""}
              />
            </div>
            {isBook ? (
              <>
                <div className="field">
                  <label htmlFor="entry-book-genre">类型 🏷️</label>
                  <input
                    id="entry-book-genre"
                    name="genre"
                    placeholder="例如：小说、传记、科普、教材…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="entry-book-author">作者 ✍️</label>
                  <input
                    id="entry-book-author"
                    name="authorOrDirector"
                    placeholder="作者（中英文均可）"
                  />
                </div>
              </>
            ) : (
              <div className="field">
                <label htmlFor="entry-media-type">类型 🎞️</label>
                <select id="entry-media-type" name="type" value={mediaType} onChange={(event) => setType(event.target.value as MediaType)}>
                  {entertainmentTypes.map((value) => (
                    <option key={value} value={value}>
                      {mediaTypeLabels[value]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="entry-date">完成日期 📅</label>
              <input id="entry-date" name="completionDate" type="date" defaultValue={formatLocalDate()} />
              <input name="startDate" type="hidden" value={formatLocalDate()} />
            </div>
            {!isBook && (
              <div className="field">
                <label htmlFor="entry-tags">标签 🏷️</label>
                <input
                  id="entry-tags"
                  name="tags"
                  placeholder="喜剧、科幻、动作…（用逗号分隔）"
                />
              </div>
            )}
            <div className="field">
              <label>评分 ⭐</label>
              <StarPicker value={rating} onChange={setRating} />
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
            <div className="field">
              <label>图片 🖼️</label>
              <AttachmentField purpose="event" inputName="attachmentIds" />
            </div>
            <input name="status" type="hidden" value="completed" />
            {isBook && <input name="type" type="hidden" value="book" />}
          </>
        )}

        <button className="save-btn" type="submit" disabled={archive.busy}>
          {archive.busy ? "保存中…" : "记好啦 ✨"}
        </button>
      </form>
    </div>
  );
}
