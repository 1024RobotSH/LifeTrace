import { Link } from "react-router-dom";
import { EmptyState } from "../../components/delight/EmptyState";
import { emojiMap } from "../../emotion";
import { StarRating } from "../../components/delight/StarRating";
import { EMPTY_PAGE_COPY } from "../feedback/global-state";
import { formatLocalDate } from "../../utils/date";
import {
  AttachmentField,
  AttachmentGallery,
  AttachmentImage,
} from "../attachments/AttachmentField";
import {
  ArchiveForm,
  Field,
} from "./ArchiveForm";
import {
  domainVisual,
  cityVisual,
  entertainmentTypes,
  formatMonthDay,
  knowledgePlatforms,
  knowledgeResourceTypeLabels,
  knowledgeStatusLabels,
  mediaCoverGradients,
  mediaStatusLabels,
  mediaTypeLabels,
  mediaService,
  knowledgeService,
} from "./archive-constants";
import type { CityFootprintSort } from "./travel-service";
import type { EntryKind } from "./entry-view";
import type { ArchiveData } from "./useArchiveData";
import type { ArchiveView } from "./useArchiveStack";
import { canTransitionMediaStatus } from "./media-service";
import { askConfirm } from "./confirm-gate";

type ListView = Extract<ArchiveView, { kind: "media" | "knowledge" | "travel" }>;

export function ArchiveList({
  view,
  archive,
  onClose,
  onOpenCity,
  onOpenWork,
  onOpenKnowledgeDetail,
  onEntry,
}: {
  view: ListView;
  archive: ArchiveData;
  onClose: () => void;
  onOpenCity: (cityId: string) => void;
  onOpenWork: (workId: string) => void;
  onOpenKnowledgeDetail: (recordId: string) => void;
  onEntry?: (kind: EntryKind) => void;
}) {
  return (
    <section className="archive-list" aria-label={`${view.kind} 列表`}>
      {view.kind === "media" && (
        <MediaList
          archive={archive}
          onClose={onClose}
          onOpenWork={onOpenWork}
          onEntry={onEntry}
        />
      )}
      {view.kind === "knowledge" && (
        <KnowledgeList
          archive={archive}
          onClose={onClose}
          onOpenKnowledgeDetail={onOpenKnowledgeDetail}
          onOpenWork={onOpenWork}
          onEntry={onEntry}
        />
      )}
      {view.kind === "travel" && (
        <TravelList
          archive={archive}
          onClose={onClose}
          onOpenCity={onOpenCity}
          onEntry={onEntry}
        />
      )}
    </section>
  );
}

function SubHeader({
  title,
  onClose,
  actionLabel,
  onAction,
}: {
  title: string;
  onClose: () => void;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <header className="sub-header">
      <button className="bk" type="button" onClick={onClose} aria-label="返回档案">
        ‹
      </button>
      <h2>{title}</h2>
      <button
        className="icon-button"
        type="button"
        aria-label={actionLabel}
        onClick={onAction}
      >
        ＋
      </button>
    </header>
  );
}

function MediaList({
  archive,
  onClose,
  onOpenWork,
  onEntry,
}: {
  archive: ArchiveData;
  onClose: () => void;
  onOpenWork: (workId: string) => void;
  onEntry?: (kind: EntryKind) => void;
}) {
  const { activities } = archive;

  function metaOf(workId: string) {
    const list = activities
      .filter((activity) => activity.workId === workId)
      .sort((a, b) =>
        (b.completionDate ?? b.startDate ?? "").localeCompare(
          a.completionDate ?? a.startDate ?? "",
        ),
      );
    const latest = list[0];
    return {
      count: list.length,
      date: latest?.completionDate ?? latest?.startDate,
      rating: list.find((activity) => activity.rating)?.rating,
    };
  }

  return (
    <>
      <SubHeader
        title="娱乐"
        onClose={onClose}
        actionLabel="新增娱乐记录"
        onAction={() => {
          if (onEntry) {
            onEntry("media");
            return;
          }
          archive.setEditingWork(undefined);
          archive.setForm("work");
        }}
      />

      <div className="blk">
        <span>已记录 {archive.filteredWorks.length} 部作品</span>
        <span>按时间</span>
      </div>

      <div className="archive-type-chips" role="group" aria-label="作品类型">
        <button
          type="button"
          aria-pressed={!archive.mediaTypeFilter}
          className={archive.mediaTypeFilter ? "" : "active"}
          onClick={() => archive.setMediaTypeFilter("")}
        >
          全部
        </button>
        {entertainmentTypes.map((type) => (
          <button
            type="button"
            key={type}
            aria-pressed={archive.mediaTypeFilter === type}
            className={archive.mediaTypeFilter === type ? "active" : ""}
            onClick={() => archive.setMediaTypeFilter(type)}
          >
            {emojiMap[type].emoji} {mediaTypeLabels[type]}
          </button>
        ))}
      </div>

      {archive.form === "work" && (
        <ArchiveForm
          title={archive.editingWork ? "编辑作品" : "新增作品"}
          onSubmit={archive.submitWork}
          onCancel={() => {
            archive.setForm("");
            archive.setEditingWork(undefined);
          }}
        >
          <Field label="作品名称">
            <input name="name" required defaultValue={archive.editingWork?.name} />
          </Field>
          <Field label="类型">
            <select
              name="type"
              defaultValue={archive.editingWork?.type ?? "movie"}
            >
              {entertainmentTypes.map((value) => (
                <option key={value} value={value}>
                  {mediaTypeLabels[value]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="作者 / 导演">
            <input
              name="authorOrDirector"
              defaultValue={archive.editingWork?.authorOrDirector}
            />
          </Field>
          <Field label="年份">
            <input
              name="year"
              type="number"
              min="1"
              max="9999"
              defaultValue={archive.editingWork?.year}
            />
          </Field>
          <div className="archive-field">
            <span>封面图片</span>
            <AttachmentField
              key={archive.editingWork?.id ?? "new-work"}
              initialIds={
                archive.editingWork?.coverAttachmentId
                  ? [archive.editingWork.coverAttachmentId]
                  : []
              }
              inputName="coverAttachmentId"
              multiple={false}
              purpose="cover"
            />
          </div>
        </ArchiveForm>
      )}

      <div className="archive-rows">
        {archive.filteredWorks.map((work) => {
          const meta = metaOf(work.id);
          return (
            <article className="mrow" key={work.id}>
              <span
                className="mrow-cover"
                style={{ background: mediaCoverGradients[work.type] }}
                aria-hidden="true"
              >
                {work.coverAttachmentId ? (
                  <AttachmentImage
                    id={work.coverAttachmentId}
                    name={work.name}
                    className="mrow-cover-image"
                  />
                ) : (
                  emojiMap[work.type].emoji
                )}
              </span>
              <button
                type="button"
                className="mrow-main"
                onClick={() => onOpenWork(work.id)}
              >
                <span className="mrow-title">{work.name}</span>
                <span className="mrow-meta">
                  {mediaTypeLabels[work.type]}
                  {meta.count ? ` · 观看 ${meta.count} 次` : ""}
                  {meta.date ? ` · 最近 ${meta.date.slice(5).replace("-", ".")}` : ""}
                </span>
                {meta.rating ? <StarRating value={meta.rating} /> : null}
              </button>
              <div className="archive-actions compact">
                <button
                  className="text-button"
                  aria-label={`查看${work.name}详情`}
                  onClick={() => onOpenWork(work.id)}
                >
                  详情
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    archive.setEditingWork(work);
                    archive.setForm("work");
                  }}
                >
                  编辑
                </button>
                <button
                  className="text-button danger"
                  onClick={() => {
                    void askConfirm({
                      title: `删除「${work.name}」？`,
                      message: "作品及其行为记录会移入回收站，30 天内可找回。",
                      okLabel: "确认删除",
                      danger: true,
                    }).then((ok) => {
                      if (ok) {
                        void archive.perform(
                          () => mediaService.deleteWork(work.id),
                          "作品及关联行为已移入回收站。",
                        );
                      }
                    });
                  }}
                >
                  删除
                </button>
              </div>
            </article>
          );
        })}
        {!archive.filteredWorks.length && (
          <EmptyState
            variant="empty"
            size="sm"
            title="还没有收藏作品"
            description="添加一部想记录的作品吧。"
            className="archive-empty"
          />
        )}
      </div>

      {archive.selectedWork && (
        <section className="archive-subsection">
          <div className="blk">
            <span>观看记录</span>
            <button
              type="button"
              className="blk-more"
              onClick={() =>
                archive.setForm(archive.form === "activity" ? "" : "activity")
              }
            >
              ＋ 记一次
            </button>
          </div>
          {archive.form === "activity" && (
            <ArchiveForm
              title="新增行为"
              onSubmit={archive.submitActivity}
              onCancel={() => archive.setForm("")}
            >
              <input
                type="hidden"
                name="workId"
                value={archive.selectedWork.id}
              />
              <Field label="状态">
                <select name="status" defaultValue="in-progress">
                  {Object.entries(mediaStatusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="开始日期">
                <input
                  name="startDate"
                  type="date"
                  defaultValue={formatLocalDate()}
                />
              </Field>
              <Field label="完成日期">
                <input name="completionDate" type="date" />
              </Field>
              <Field label="评分">
                <select name="rating" defaultValue="">
                  <option value="">不评分</option>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} 分
                    </option>
                  ))}
                </select>
              </Field>
              {archive.selectedWork.type !== "movie" && (
                <Field label="进度">
                  <input
                    name="progress"
                    placeholder={
                      archive.selectedWork.type === "book"
                        ? "已读 20 / 共 200 页"
                        : "已看 2 / 共 12 集 或 50%"
                    }
                  />
                </Field>
              )}
              <Field label="感想">
                <textarea name="review" rows={2} />
              </Field>
              <div className="archive-field">
                <span>行为照片</span>
                <AttachmentField
                  key={archive.selectedWork.id}
                  purpose="event"
                />
              </div>
            </ArchiveForm>
          )}
          {archive.selectedActivities.length ? (
            archive.selectedActivities.map((activity) => (
              <article className="archive-activity" key={activity.id}>
                <div>
                  <span className={`status-chip status-${activity.status}`}>
                    {mediaStatusLabels[activity.status]}
                  </span>
                  <p>
                    {activity.completionDate ??
                      activity.startDate ??
                      "未设置日期"}
                    {activity.rating ? (
                      <>
                        {" · "}
                        <StarRating value={activity.rating} animate />
                      </>
                    ) : null}
                  </p>
                  {activity.progress && <small>{activity.progress}</small>}
                  {activity.review && <p>{activity.review}</p>}
                  <AttachmentGallery ids={activity.attachmentIds} />
                </div>
                <div className="archive-actions compact">
                  {(
                    [
                      "in-progress",
                      "completed",
                      "paused",
                      "abandoned",
                    ] as const
                  )
                    .filter((status) =>
                      canTransitionMediaStatus(activity.status, status),
                    )
                    .map((status) => (
                      <button
                        className="text-button"
                        key={status}
                        disabled={archive.busy}
                        onClick={() =>
                          void archive.perform(
                            () =>
                              mediaService.transitionActivity(
                                activity.id,
                                status,
                              ),
                            `状态已更新为${mediaStatusLabels[status]}。`,
                          )
                        }
                      >
                        {mediaStatusLabels[status]}
                      </button>
                    ))}
                  <button
                    className="text-button danger"
                    onClick={() =>
                      void archive.perform(
                        () => mediaService.deleteActivity(activity.id),
                        "行为记录已移入回收站。",
                      )
                    }
                  >
                    删除
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="tip">为这部作品添加第一次观看或阅读记录。</p>
          )}
        </section>
      )}
    </>
  );
}

function KnowledgeList({
  archive,
  onClose,
  onOpenKnowledgeDetail,
  onOpenWork,
  onEntry,
}: {
  archive: ArchiveData;
  onClose: () => void;
  onOpenKnowledgeDetail: (recordId: string) => void;
  onOpenWork: (workId: string) => void;
  onEntry?: (kind: EntryKind) => void;
}) {
  const { domains } = archive;
  const books = archive.works.filter(
    (work) =>
      work.type === "book" &&
      archive.activities.some(
        (activity) =>
          activity.workId === work.id && activity.status === "completed",
      ),
  );
  const readingCount = books.length + archive.filteredKnowledge.length;

  function bookMetaOf(workId: string) {
    const list = archive.activities
      .filter((activity) => activity.workId === workId)
      .sort((a, b) =>
        (b.completionDate ?? b.startDate ?? "").localeCompare(
          a.completionDate ?? a.startDate ?? "",
        ),
      );
    const latest = list[0];
    return {
      count: list.length,
      date: latest?.completionDate ?? latest?.startDate,
      rating: list.find((activity) => activity.rating)?.rating,
    };
  }

  return (
    <>
      <SubHeader
        title="阅读 📖"
        onClose={onClose}
        actionLabel="新增阅读记录"
        onAction={() => {
          if (onEntry) {
            onEntry("book");
            return;
          }
          archive.setEditingKnowledge(undefined);
          archive.setForm("knowledge");
        }}
      />

      <div className="blk">
        <span>{readingCount} 条阅读记录 · 书籍与专业知识</span>
        <span>按时间</span>
      </div>

      {books.length > 0 && (
        <>
          <div className="blk">
            <span>书籍 📚</span>
            <span>{books.length} 本</span>
          </div>
          <div className="archive-rows">
            {books.map((book) => {
              const meta = bookMetaOf(book.id);
              return (
                <article className="mrow" key={book.id}>
                  <span
                    className="mrow-cover"
                    style={{ background: mediaCoverGradients.book }}
                    aria-hidden="true"
                  >
                    {book.coverAttachmentId ? (
                      <AttachmentImage
                        id={book.coverAttachmentId}
                        name={book.name}
                        className="mrow-cover-image"
                      />
                    ) : (
                      emojiMap.book.emoji
                    )}
                  </span>
                  <button
                    type="button"
                    className="mrow-main"
                    onClick={() => onOpenWork(book.id)}
                  >
                    <span className="mrow-title">{book.name}</span>
                    <span className="mrow-meta">
                      书籍
                      {book.authorOrDirector
                        ? ` · ${book.authorOrDirector}`
                        : ""}
                      {meta.count ? ` · 阅读 ${meta.count} 次` : ""}
                      {meta.date
                        ? ` · 最近 ${meta.date.slice(5).replace("-", ".")}`
                        : ""}
                    </span>
                    {meta.rating ? <StarRating value={meta.rating} /> : null}
                  </button>
                  <div className="archive-actions compact">
                    <button
                      className="text-button"
                      aria-label={`查看${book.name}详情`}
                      onClick={() => onOpenWork(book.id)}
                    >
                      详情
                    </button>
                    <button
                      className="text-button danger"
                      onClick={() => {
                        void askConfirm({
                          title: `删除「${book.name}」？`,
                          message: "书籍及其记录会移入回收站，30 天内可找回。",
                          okLabel: "确认删除",
                          danger: true,
                        }).then((ok) => {
                          if (ok) {
                            void archive.perform(
                              () => mediaService.deleteWork(book.id),
                              "书籍已移入回收站。",
                            );
                          }
                        });
                      }}
                    >
                      删除
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <div className="blk">
        <span>专业知识 🧠</span>
        <span>{archive.filteredKnowledge.length} 条</span>
      </div>

      <div className="archive-type-chips" role="group" aria-label="领域筛选">
        <button
          type="button"
          aria-pressed={!archive.knowledgeDomainFilter}
          className={archive.knowledgeDomainFilter ? "" : "active"}
          onClick={() => archive.setKnowledgeDomainFilter("")}
        >
          全部
        </button>
        {domains.map((domain) => (
          <button
            type="button"
            key={domain.id}
            aria-pressed={archive.knowledgeDomainFilter === domain.name}
            className={archive.knowledgeDomainFilter === domain.name ? "active" : ""}
            onClick={() => archive.setKnowledgeDomainFilter(domain.name)}
          >
            {domainVisual(domain.name, domain.emoji).icon} {domain.name}
          </button>
        ))}
      </div>

      {archive.form === "knowledge" && (
        <ArchiveForm
          title={archive.editingKnowledge ? "编辑学习记录" : "新增学习记录"}
          onSubmit={archive.submitKnowledge}
          onCancel={() => {
            archive.setForm("");
            archive.setEditingKnowledge(undefined);
          }}
        >
          <Field label="名称">
            <input
              name="title"
              required
              defaultValue={archive.editingKnowledge?.title}
            />
          </Field>
          <Field label="领域">
            <select
              name="domain"
              defaultValue={archive.editingKnowledge?.domain ?? ""}
            >
              <option value="">未分类</option>
              {domains.map((domain) => (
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
              defaultValue={archive.editingKnowledge?.author}
            />
          </Field>
          <Field label="完成日期">
            <input
              name="studyDate"
              type="date"
              required
              defaultValue={
                archive.editingKnowledge?.studyDate ?? formatLocalDate()
              }
            />
          </Field>
          <Field label="评分">
            <select
              name="rating"
              defaultValue={archive.editingKnowledge?.rating ?? ""}
            >
              <option value="">未评分</option>
              {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((score) => (
                <option key={score} value={score}>
                  {score} 分
                </option>
              ))}
            </select>
          </Field>
          <Field label="内容类型">
            <select
              name="resourceType"
              defaultValue={archive.editingKnowledge?.resourceType ?? ""}
            >
              <option value="">未分类</option>
              {Object.entries(knowledgeResourceTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="平台">
            <select
              name="platform"
              defaultValue={archive.editingKnowledge?.platform ?? ""}
            >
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
              defaultValue={archive.editingKnowledge?.resourceUrl}
            />
          </Field>
          <Field label="一句话点评">
            <input
              name="review"
              defaultValue={archive.editingKnowledge?.review}
            />
          </Field>
          <div className="archive-field">
            <span>图片</span>
            <AttachmentField
              key={archive.editingKnowledge?.id ?? "new-knowledge"}
              initialIds={archive.editingKnowledge?.attachmentIds}
              purpose="event"
            />
          </div>
          <input
            type="hidden"
            name="status"
            value={archive.editingKnowledge?.status ?? "mastered"}
          />
        </ArchiveForm>
      )}

      <div className="archive-rows">
        {archive.filteredKnowledge.map((record) => {
          const visual = domainVisual(record.domain);
          return (
            <article className="mrow" key={record.id}>
              <span
                className={`mrow-cover tone-${visual.tone}`}
                aria-hidden="true"
              >
                {visual.icon}
              </span>
              <button
                type="button"
                className="mrow-main"
                onClick={() => onOpenKnowledgeDetail(record.id)}
              >
                <span className="mrow-title">{record.title}</span>
                <span className="mrow-meta">
                  {record.domain ?? "专业知识"}
                  {record.author ? ` · ${record.author}` : ""}
                  {` · 最近 ${record.studyDate.slice(5).replace("-", ".")}`}
                </span>
                {record.rating ? (
                  <StarRating value={record.rating} />
                ) : (
                  <span className={`status-chip status-${record.status}`}>
                    {knowledgeStatusLabels[record.status]}
                  </span>
                )}
              </button>
              <div className="archive-actions compact">
                <button
                  className="text-button"
                  aria-label={`查看${record.title}详情`}
                  onClick={() => onOpenKnowledgeDetail(record.id)}
                >
                  详情
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    archive.setEditingKnowledge(record);
                    archive.setForm("knowledge");
                  }}
                >
                  编辑
                </button>
                <button
                  className="text-button danger"
                  onClick={() =>
                    void archive.perform(
                      () => knowledgeService.delete(record.id),
                      "学习记录已移入回收站。",
                    )
                  }
                >
                  删除
                </button>
              </div>
            </article>
          );
        })}
        {!books.length && !archive.filteredKnowledge.length && (
          <EmptyState
            page
            variant="empty"
            size="sm"
            title={EMPTY_PAGE_COPY.title}
            description={EMPTY_PAGE_COPY.description}
            actionLabel={EMPTY_PAGE_COPY.actionLabel}
            onAction={onEntry ? () => onEntry("knowledge") : undefined}
            className="archive-empty"
          />
        )}
      </div>

      <p className="tip">
        领域分类来自「我的 → 领域词表」；需要新增领域？前往
        <Link to="/profile">我的设置</Link>。
      </p>
    </>
  );
}

function TravelList({
  archive,
  onClose,
  onOpenCity,
  onEntry,
}: {
  archive: ArchiveData;
  onClose: () => void;
  onOpenCity: (cityId: string) => void;
  onEntry?: (kind: EntryKind) => void;
}) {
  const tripCount = archive.travelStats?.tripCount ?? 0;
  const cityCount = archive.travelStats?.uniqueCityCount ?? 0;

  return (
    <>
      <SubHeader
        title="旅行足迹 ✈️"
        onClose={onClose}
        actionLabel="新增旅程"
        onAction={() => onEntry?.("travel")}
      />

      <div className="statgrid">
        <div className="sg-item">
          <span className="sg-icon" aria-hidden="true">
            🏙️
          </span>
          <span className="sg-num">{cityCount}</span>
          <span className="sg-label">去过的城市</span>
        </div>
        <div className="sg-item">
          <span className="sg-icon" aria-hidden="true">
            🧳
          </span>
          <span className="sg-num">{tripCount}</span>
          <span className="sg-label">旅行次数</span>
        </div>
      </div>

      <div className="blk">
        <span>城市足迹</span>
        <select
          className="blk-select"
          aria-label="城市排序"
          value={archive.citySort}
          onChange={(event) =>
            archive.setCitySort(event.target.value as CityFootprintSort)
          }
        >
          <option value="recent">按到访时间</option>
          <option value="count">按到访次数</option>
          <option value="name">按城市名</option>
        </select>
      </div>

      <div className="archive-rows">
        {archive.sortedCityFootprints.map((footprint) => {
          const visual = cityVisual(footprint.city.name);
          return (
            <button
              type="button"
              className="lrow"
              key={footprint.city.id}
              onClick={() => onOpenCity(footprint.city.id)}
              aria-label={`${footprint.city.name}，到访 ${footprint.visitCount} 次`}
            >
              <span
                className={`lrow-icon tone-${visual.tone}`}
                aria-hidden="true"
              >
                {visual.icon}
              </span>
              <span className="lrow-main">
                <span className="lrow-title">
                  {footprint.city.name}
                  {footprint.city.region &&
                  footprint.city.region !== footprint.city.name
                    ? ` · ${footprint.city.region}`
                    : ""}
                </span>
                <span className="lrow-meta">
                  到访 {footprint.visitCount} 次 · 最近{" "}
                  {formatMonthDay(footprint.lastVisitDate)}
                </span>
              </span>
              <span className="lrow-arrow" aria-hidden="true">
                ›
              </span>
            </button>
          );
        })}
        {!archive.sortedCityFootprints.length && (
          <EmptyState
            variant="empty"
            size="sm"
            title="还没有旅行记录"
            description="下一段旅程，等你来记录。"
            className="archive-empty"
          />
        )}
      </div>

      <p className="tip">
        点击右上角＋记录旅程；新城市与景点会自动保存，城市数按旅程去重。
      </p>

    </>
  );
}
