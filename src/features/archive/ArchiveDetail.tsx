import { useEffect, useMemo, useState } from "react";
import type { MediaType } from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { emojiMap } from "../../emotion";
import {
  AttachmentField,
  AttachmentGallery,
  AttachmentImage,
} from "../attachments/AttachmentField";
import { ArchiveForm, Field } from "./ArchiveForm";
import {
  knowledgePlatforms,
  knowledgeResourceTypeLabels,
  mediaTypeLabels,
  searchService,
} from "./archive-constants";
import { buildKnowledgeDetail, buildWorkDetail } from "./detail-service";
import type { ArchiveData } from "./useArchiveData";

function DetailMissing({ onClose }: { onClose: () => void }) {
  return (
    <section className="archive-detail" aria-label="档案详情">
      <header className="sub-header">
        <button className="bk" type="button" onClick={onClose} aria-label="返回档案">
          ‹
        </button>
        <h2>详情</h2>
      </header>
      <p className="tip">这条记录已经不在档案里了，返回看看别的吧。</p>
    </section>
  );
}

/** 屏 8 · 作品详情：封面 + 档案信息 + 观看记录时间轴。 */
export function ArchiveWorkDetail({
  archive,
  workId,
  onClose,
  onRecord,
}: {
  archive: ArchiveData;
  workId: string;
  onClose: () => void;
  /** I-06 屏 46：记一次观看走独立覆盖层；不传则回退内联表单。 */
  onRecord?: (workId: string) => void;
}) {
  const [tagNames, setTagNames] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    void searchService.listTagNames().then((names) => {
      if (active) setTagNames(names);
    });
    return () => {
      active = false;
    };
  }, []);

  const work = archive.works.find((item) => item.id === workId);
  const detail = useMemo(
    () =>
      work
        ? buildWorkDetail({
            work,
            works: archive.works,
            activities: archive.activities,
            tagNames,
          })
        : undefined,
    [work, archive.works, archive.activities, tagNames],
  );

  if (!work || !detail) return <DetailMissing onClose={onClose} />;

  const editing = archive.form === "work";
  const adding = archive.form === "activity";

  return (
    <section className="archive-detail work-detail" aria-label="作品详情">
      <div className="detail-cover cover-work">
        <button
          className="bk"
          type="button"
          onClick={onClose}
          aria-label="返回列表"
        >
          ‹
        </button>
        {work.coverAttachmentId ? (
          <AttachmentImage
            id={work.coverAttachmentId}
            name={work.name}
            className="work-cover-image"
          />
        ) : (
          <span className="work-cover-emoji" aria-hidden="true">
            {emojiMap[work.type].emoji}
          </span>
        )}
      </div>

      <div className="detail-body">
        <h2>{work.name}</h2>
        <div className="sub">{detail.subtitle}</div>
        <div className="badges">
          {detail.badges.map((badge) => (
            <span className={`badge badge-${badge.tone}`} key={badge.label}>
              {badge.label}
            </span>
          ))}
        </div>
      </div>

      {editing && (
        <ArchiveForm
          title="编辑作品"
          onSubmit={archive.submitWork}
          onCancel={() => {
            archive.setForm("");
            archive.setEditingWork(undefined);
          }}
        >
          <Field label="作品名称">
            <input name="name" required defaultValue={work.name} />
          </Field>
          <Field label="类型">
            <select name="type" defaultValue={work.type}>
              {(Object.keys(mediaTypeLabels) as MediaType[]).map((value) => (
                <option key={value} value={value}>
                  {mediaTypeLabels[value]}
                </option>
              ))}
            </select>
          </Field>
          {work.type === "book" && (
            <Field label="类型">
              <input
                name="genre"
                placeholder="小说、传记、科普、教材…"
                defaultValue={work.genre}
              />
            </Field>
          )}
          <Field label={work.type === "book" ? "作者" : "作者 / 导演"}>
            <input
              name="authorOrDirector"
              defaultValue={work.authorOrDirector}
            />
          </Field>
          <Field label="年份">
            <input name="year" type="number" min="1" max="9999" defaultValue={work.year} />
          </Field>
          <div className="archive-field">
            <span>封面图片</span>
            <AttachmentField
              initialIds={work.coverAttachmentId ? [work.coverAttachmentId] : []}
              inputName="coverAttachmentId"
              multiple={false}
              purpose="cover"
            />
          </div>
        </ArchiveForm>
      )}

      <div className="blk sec-h">
        <span>{work.type === "book" ? "阅读记录 📜" : "观看记录 📜"}</span>
        <div className="blk-acts">
          <button
            type="button"
            className="blk-more"
            onClick={() => {
              if (onRecord) {
                onRecord(work.id);
                return;
              }
              archive.setSelectedWorkId(work.id);
              archive.setForm(adding ? "" : "activity");
            }}
          >
            ＋ 记一次
          </button>
          <button
            type="button"
            className="blk-more"
            onClick={() => {
              archive.setEditingWork(work);
              archive.setForm(editing ? "" : "work");
            }}
          >
            {editing ? "收起编辑" : "编辑作品"}
          </button>
        </div>
      </div>

      {adding && (
        <ArchiveForm
          title="新增行为"
          onSubmit={archive.submitActivity}
          onCancel={() => archive.setForm("")}
        >
          <input type="hidden" name="workId" value={work.id} />
          <input type="hidden" name="status" value="completed" />
          <Field label="完成日期">
            <input name="startDate" type="date" defaultValue={formatLocalDate()} />
          </Field>
          <Field label="完成日期">
            <input name="completionDate" type="date" />
          </Field>
          <Field label="评分">
            <select name="rating" defaultValue="">
              <option value="">不评分</option>
              {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} 分
                </option>
              ))}
            </select>
          </Field>
          <Field label="标签">
            <input name="tags" placeholder="喜剧、科幻、动作…（用逗号分隔）" />
          </Field>
          <Field label="一句话点评">
            <textarea name="review" rows={2} />
          </Field>
          <div className="archive-field">
            <span>行为照片</span>
            <AttachmentField purpose="event" />
          </div>
        </ArchiveForm>
      )}

      {detail.timeline.length ? (
        <div className="timeline">
          {detail.timeline.map((item) => (
            <div className="tl-item" key={item.id}>
              <div className="tl-dot" aria-hidden="true">
                ✓
              </div>
              <div className="tl-content">
                <div className="tl-title">
                  {item.date} · {item.statusLabel}
                  {item.stars ? ` ${item.stars}` : ""}
                </div>
                {item.progress && <div className="tl-meta">{item.progress}</div>}
                {item.review && <div className="tl-meta">“{item.review}”</div>}
                {item.attachmentIds.length > 0 && (
                  <AttachmentGallery ids={item.attachmentIds} />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="tip">
          还没有{work.type === "book" ? "阅读" : "观看"}记录，点「＋ 记一次」留下第一次吧。
        </p>
      )}

      <div className="detail-note">{detail.note}</div>
    </section>
  );
}

/** 屏 16 · 知识详情：标题徽标 + 统计栅格 + 笔记纸 + 附件九宫格。 */
export function ArchiveKnowledgeDetail({
  archive,
  recordId,
  onClose,
}: {
  archive: ArchiveData;
  recordId: string;
  onClose: () => void;
}) {
  const record = archive.knowledge.find((item) => item.id === recordId);
  const detail = useMemo(
    () =>
      record
        ? buildKnowledgeDetail({ record, records: archive.knowledge })
        : undefined,
    [record, archive.knowledge],
  );

  if (!record || !detail) return <DetailMissing onClose={onClose} />;

  const editing = archive.form === "knowledge";

  return (
    <section className="archive-detail knowledge-detail" aria-label="知识详情">
      <header className="sub-header">
        <button className="bk" type="button" onClick={onClose} aria-label="返回列表">
          ‹
        </button>
        <h2>知识详情 🧠</h2>
        <button
          className="sub-header-act"
          type="button"
          onClick={() => {
            archive.setEditingKnowledge(record);
            archive.setForm(editing ? "" : "knowledge");
          }}
        >
          {editing ? "收起" : "编辑"}
        </button>
      </header>

      <div className="detail-head">
        <h3 className="detail-title">{record.title}</h3>
        <div className="badges">
          {detail.badges.map((badge) => (
            <span className={`badge badge-${badge.tone}`} key={badge.label}>
              {badge.label}
            </span>
          ))}
        </div>
      </div>

      <div className="statgrid">
        <div className="sg-item">
          <span className="sg-icon" aria-hidden="true">
            ⭐
          </span>
          <span className="sg-num">
            {record.rating ? `${record.rating} 分` : "未评分"}
          </span>
          <span className="sg-label">评分</span>
        </div>
        <div className="sg-item">
          <span className="sg-icon" aria-hidden="true">
            📅
          </span>
          <span className="sg-num">{detail.studyCount}</span>
          <span className="sg-label">同领域记录</span>
        </div>
      </div>

      {editing && (
        <ArchiveForm
          title="编辑学习记录"
          onSubmit={archive.submitKnowledge}
          onCancel={() => {
            archive.setForm("");
            archive.setEditingKnowledge(undefined);
          }}
        >
          <Field label="名称">
            <input name="title" required defaultValue={record.title} />
          </Field>
          <Field label="领域">
            <select name="domain" defaultValue={record.domain ?? ""}>
              <option value="">未分类</option>
              {archive.domains.map((domain) => (
                <option key={domain.id} value={domain.name}>
                  {domain.emoji} {domain.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="作者">
            <input
              name="author"
              placeholder="作者 / 讲师（中英文均可）"
              defaultValue={record.author}
            />
          </Field>
          <Field label="完成日期">
            <input name="studyDate" type="date" required defaultValue={record.studyDate} />
          </Field>
          <Field label="评分">
            <select name="rating" defaultValue={record.rating ?? ""}>
              <option value="">未评分</option>
              {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((score) => (
                <option key={score} value={score}>
                  {score} 分
                </option>
              ))}
            </select>
          </Field>
          <Field label="内容类型">
            <select name="resourceType" defaultValue={record.resourceType ?? ""}>
              <option value="">未分类</option>
              {Object.entries(knowledgeResourceTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="平台">
            <select name="platform" defaultValue={record.platform ?? ""}>
              <option value="">未选择</option>
              {knowledgePlatforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
          </Field>
          <Field label="链接">
            <input
              name="resourceUrl"
              type="url"
              placeholder="选填"
              defaultValue={record.resourceUrl}
            />
          </Field>
          <Field label="一句话点评">
            <input name="review" defaultValue={record.review} />
          </Field>
          <div className="archive-field">
            <span>图片</span>
            <AttachmentField
              initialIds={record.attachmentIds}
              purpose="event"
            />
          </div>
          <input type="hidden" name="status" value={record.status} />
        </ArchiveForm>
      )}

      <div className="blk">
        <span>学习笔记 📝</span>
      </div>
      {detail.notes.length ? (
        <div className="paper-preview note-paper">
          {detail.notes.map((section) => (
            <div className="note-section" key={section.heading}>
              <h4 className="note-heading">{section.heading}</h4>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ))}
          {detail.meta.length > 0 && (
            <>
              <div className="rule" />
              <p className="note-meta">{detail.meta.join(" · ")}</p>
            </>
          )}
        </div>
      ) : (
        <p className="tip">还没有写下笔记，点页头「编辑」补充核心要点与个人理解。</p>
      )}

      <div className="blk">
        <span>图片附件 🖼️</span>
        <span>{detail.attachmentIds.length} 张</span>
      </div>
      {detail.attachmentIds.length ? (
        <div className="photo-grid">
          {detail.attachmentIds.map((id) => (
            <div className="photo-cell photo-cell-photo" key={id}>
              <AttachmentImage
                id={id}
                name={record.title}
                className="photo-cell-image"
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="tip">还没有图片附件，可在「编辑」里补充照片。</p>
      )}
    </section>
  );
}
