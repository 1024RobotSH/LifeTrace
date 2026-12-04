import { useRef } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/delight/EmptyState";
import { emojiMap } from "../../emotion";
import { StarRating } from "../../components/delight/StarRating";
import { EMPTY_PAGE_COPY } from "../feedback/global-state";
import type { MediaType, TravelRecord } from "../../db/models";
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
  formatHours,
  formatMonthDay,
  knowledgeStatusLabels,
  mediaCoverGradients,
  mediaStatusLabels,
  mediaTypeLabels,
  mediaService,
  knowledgeService,
  travelService,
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
          onEntry={onEntry}
        />
      )}
      {view.kind === "travel" && (
        <TravelList
          archive={archive}
          onClose={onClose}
          onOpenCity={onOpenCity}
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
  const { works, activities } = archive;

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
        title="影音与阅读"
        onClose={onClose}
        actionLabel="新增观看行为"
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
        <span>已记录 {works.length} 部作品</span>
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
        {(Object.keys(mediaTypeLabels) as MediaType[]).map((type) => (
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
              {(Object.keys(mediaTypeLabels) as MediaType[]).map((value) => (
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
  onEntry,
}: {
  archive: ArchiveData;
  onClose: () => void;
  onOpenKnowledgeDetail: (recordId: string) => void;
  onEntry?: (kind: EntryKind) => void;
}) {
  const { domains, knowledgeStats } = archive;
  const totalHours = formatHours(knowledgeStats?.durationMinutes);

  return (
    <>
      <SubHeader
        title="专业知识"
        onClose={onClose}
        actionLabel="新增学习记录"
        onAction={() => {
          if (onEntry) {
            onEntry("knowledge");
            return;
          }
          archive.setEditingKnowledge(undefined);
          archive.setForm("knowledge");
        }}
      />

      <div className="blk">
        <span>
          {knowledgeStats?.recordCount ?? archive.knowledge.length} 条记录 ·
          累计 {totalHours}
        </span>
        <select
          className="blk-select"
          aria-label="学习状态筛选"
          value={archive.knowledgeStatusFilter}
          onChange={(event) =>
            archive.setKnowledgeStatusFilter(event.target.value)
          }
        >
          <option value="">全部状态</option>
          {Object.entries(knowledgeStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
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
            key={domain}
            aria-pressed={archive.knowledgeDomainFilter === domain}
            className={archive.knowledgeDomainFilter === domain ? "active" : ""}
            onClick={() => archive.setKnowledgeDomainFilter(domain)}
          >
            {domainVisual(domain).icon} {domain}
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
          <Field label="标题">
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
                <option key={domain}>{domain}</option>
              ))}
            </select>
          </Field>
          <Field label="学习日期">
            <input
              name="studyDate"
              type="date"
              required
              defaultValue={
                archive.editingKnowledge?.studyDate ?? formatLocalDate()
              }
            />
          </Field>
          <Field label="时长（分钟）">
            <input
              name="durationMinutes"
              type="number"
              min="0"
              defaultValue={archive.editingKnowledge?.durationMinutes}
            />
          </Field>
          <Field label="状态">
            <select
              name="status"
              defaultValue={archive.editingKnowledge?.status ?? "in-progress"}
            >
              {Object.entries(knowledgeStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="来源">
            <input
              name="source"
              defaultValue={archive.editingKnowledge?.source}
            />
          </Field>
          <Field label="核心要点">
            <textarea
              name="corePoints"
              rows={3}
              defaultValue={archive.editingKnowledge?.corePoints}
            />
          </Field>
          <Field label="资料链接">
            <input
              name="resourceUrl"
              type="url"
              defaultValue={archive.editingKnowledge?.resourceUrl}
            />
          </Field>
          <Field label="个人理解">
            <textarea
              name="personalUnderstanding"
              rows={3}
              defaultValue={archive.editingKnowledge?.personalUnderstanding}
            />
          </Field>
          <Field label="复习日期">
            <input
              name="reviewDate"
              type="date"
              defaultValue={archive.editingKnowledge?.reviewDate}
            />
          </Field>
          <div className="archive-field">
            <span>学习照片</span>
            <AttachmentField
              key={archive.editingKnowledge?.id ?? "new-knowledge"}
              initialIds={archive.editingKnowledge?.attachmentIds}
              purpose="event"
            />
          </div>
        </ArchiveForm>
      )}

      <div className="archive-rows">
        {archive.filteredKnowledge.map((record) => {
          const visual = domainVisual(record.domain);
          return (
            <article className="lrow" key={record.id}>
              <span
                className={`lrow-icon tone-${visual.tone}`}
                aria-hidden="true"
              >
                {visual.icon}
              </span>
              <div className="lrow-main">
                <span className="lrow-title">{record.title}</span>
                <span className="lrow-meta">
                  {record.domain ?? "未分类"} ·{" "}
                  {formatHours(record.durationMinutes)} · {record.studyDate}
                </span>
                <div className="archive-actions compact lrow-actions">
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
              </div>
              <span className={`status-chip status-${record.status}`}>
                {knowledgeStatusLabels[record.status]}
              </span>
            </article>
          );
        })}
        {!archive.filteredKnowledge.length && (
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
}: {
  archive: ArchiveData;
  onClose: () => void;
  onOpenCity: (cityId: string) => void;
}) {
  const tripCount = archive.travelStats?.tripCount ?? 0;
  const cityCount = archive.travelStats?.uniqueCityCount ?? 0;
  const travelManagerRef = useRef<HTMLDetailsElement>(null);

  function openTravelForm(trip?: TravelRecord) {
    archive.setEditingTrip(trip);
    archive.setForm("travel");
    if (travelManagerRef.current) travelManagerRef.current.open = true;
  }

  return (
    <>
      <SubHeader
        title="旅行足迹 ✈️"
        onClose={onClose}
        actionLabel="新增旅程"
        onAction={() => openTravelForm()}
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
        城市与景点可复用，统计「去过的城市数」按城市级到访去重 🗺️
      </p>

      <details ref={travelManagerRef} className="archive-reference-manager">
        <summary>旅程记录与编辑（{tripCount}）</summary>

        <div className="archive-toolbar">
          <select
            aria-label="旅行范围筛选"
            value={archive.travelScopeFilter}
            onChange={(event) => archive.setTravelScopeFilter(event.target.value)}
          >
            <option value="">全部范围</option>
            <option value="local">本地</option>
            <option value="out-of-town">外地</option>
          </select>
          <button
            className="primary-button"
            onClick={() => openTravelForm()}
          >
            新增旅程
          </button>
        </div>

        {archive.form === "travel" && (
          <ArchiveForm
            title={archive.editingTrip ? "编辑旅程" : "记录一段旅程"}
            onSubmit={archive.submitTravel}
            onCancel={() => {
              archive.setForm("");
              archive.setEditingTrip(undefined);
            }}
          >
            <Field label="旅程名称">
              <input
                name="name"
                placeholder="周末苏州行"
                defaultValue={archive.editingTrip?.name}
              />
            </Field>
            <Field label="范围">
              <select
                name="scope"
                defaultValue={archive.editingTrip?.scope ?? "out-of-town"}
              >
                <option value="out-of-town">外地旅行</option>
                <option value="local">本地出游</option>
              </select>
            </Field>
            <Field label="开始日期">
              <input
                name="startDate"
                type="date"
                required
                defaultValue={archive.editingTrip?.startDate ?? formatLocalDate()}
              />
            </Field>
            <Field label="结束日期">
              <input
                name="endDate"
                type="date"
                required
                defaultValue={archive.editingTrip?.endDate ?? formatLocalDate()}
              />
            </Field>
            <fieldset className="archive-choice-group">
              <legend>到访城市</legend>
              {archive.cities.map((city) => (
                <label key={city.id}>
                  <input
                    type="checkbox"
                    name="cityIds"
                    value={city.id}
                    defaultChecked={archive.tripDetails[
                      archive.editingTrip?.id ?? ""
                    ]?.cityIds.includes(city.id)}
                  />
                  {city.name}
                </label>
              ))}
            </fieldset>
            <fieldset className="archive-choice-group">
              <legend>到访景点</legend>
              {archive.places.map((place) => (
                <label key={place.id}>
                  <input
                    type="checkbox"
                    name="placeIds"
                    value={place.id}
                    defaultChecked={archive.tripDetails[
                      archive.editingTrip?.id ?? ""
                    ]?.placeIds.includes(place.id)}
                  />
                  {place.name} ·{" "}
                  {
                    archive.cities.find((city) => city.id === place.cityId)
                      ?.name
                  }
                </label>
              ))}
            </fieldset>
            <fieldset className="archive-choice-group">
              <legend>同行人</legend>
              {archive.companions.map((companion) => (
                <label key={companion.id}>
                  <input
                    type="checkbox"
                    name="companionIds"
                    value={companion.id}
                    defaultChecked={
                      archive.editingTrip
                        ? archive.editingTrip.companionIds.includes(companion.id)
                        : companion.relation === "self"
                    }
                  />
                  {companion.name}
                </label>
              ))}
            </fieldset>
            <Field label="旅途感想">
              <textarea
                name="review"
                rows={2}
                defaultValue={archive.editingTrip?.review}
              />
            </Field>
            <div className="archive-field">
              <span>旅途照片</span>
              <AttachmentField
                key={archive.editingTrip?.id ?? "new-travel"}
                initialIds={archive.editingTrip?.attachmentIds}
                purpose="travel"
              />
            </div>
          </ArchiveForm>
        )}

        <div className="archive-card-list">
          {archive.filteredTrips.map((trip) => {
            const detail = archive.tripDetails[trip.id];
            return (
              <article className="archive-card" key={trip.id}>
                <div className="archive-card-main">
                  <span className="archive-card-title">
                    {trip.name || detail?.cityNames.join("、") || "未命名旅程"}
                  </span>
                  <span className="archive-card-meta">
                    {trip.startDate}
                    {trip.endDate !== trip.startDate
                      ? ` 至 ${trip.endDate}`
                      : ""}{" "}
                    · {trip.scope === "local" ? "本地" : "外地"}
                  </span>
                  <span className="archive-card-meta">
                    {[...new Set(detail?.placeNames ?? [])].join("、")}
                    {detail?.companionNames.length
                      ? ` · 与${detail.companionNames.join("、")}同行`
                      : ""}
                  </span>
                  {trip.review && (
                    <p className="archive-card-description">{trip.review}</p>
                  )}
                  <AttachmentGallery ids={trip.attachmentIds} />
                  {detail?.visits.map((visit) => {
                    const visitName =
                      visit.visitType === "city"
                        ? archive.cities.find(
                            (city) => city.id === visit.cityId,
                          )?.name
                        : archive.places.find(
                            (place) => place.id === visit.placeId,
                          )?.name;
                    return (
                      <details
                        className="archive-visit-attachments"
                        key={visit.id}
                      >
                        <summary>{visitName ?? "到访记录"}照片</summary>
                        <AttachmentField
                          key={visit.id}
                          initialIds={visit.attachmentIds}
                          purpose="travel"
                          inputName={null}
                          onChange={async (ids) => {
                            await travelService.updateVisitAttachments(
                              visit.id,
                              ids,
                            );
                            await archive.reload();
                          }}
                        />
                      </details>
                    );
                  })}
                </div>
                <div className="archive-actions compact">
                  <button
                    className="text-button"
                    onClick={() => openTravelForm(trip)}
                  >
                    编辑
                  </button>
                  <button
                    className="text-button danger"
                    onClick={() => {
                      void askConfirm({
                        title: "删除这段旅程？",
                        message: "旅程及其到访记录会移入回收站，30 天内可找回。",
                        okLabel: "确认删除",
                        danger: true,
                      }).then((ok) => {
                        if (ok) {
                          void archive.perform(
                            () => travelService.deleteTravel(trip.id),
                            "旅程已移入回收站。",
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
          {!archive.filteredTrips.length && (
            <EmptyState
              variant="empty"
              size="sm"
              title="还没有旅行记录"
              description="下一段旅程，等你来记录。"
              className="archive-empty"
            />
          )}
        </div>
      </details>

      <details className="archive-reference-manager">
        <summary>管理可复用的城市、景点和同行人</summary>
        <div className="archive-reference-grid">
          <form
            className="archive-inline-form"
            onSubmit={(event) => void archive.createReference(event, "city")}
          >
            <strong>新增城市</strong>
            <input name="name" placeholder="城市名称" required />
            <input name="region" placeholder="省 / 州" />
            <input name="country" placeholder="国家" />
            <button className="secondary-button" disabled={archive.busy}>
              保存城市
            </button>
          </form>
          <form
            className="archive-inline-form"
            onSubmit={(event) => void archive.createReference(event, "place")}
          >
            <strong>新增景点</strong>
            <input name="name" placeholder="景点名称" required />
            <select name="cityId" required defaultValue="">
              <option value="" disabled>
                选择所属城市
              </option>
              {archive.cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
            <input name="category" placeholder="类别（可选）" />
            <button
              className="secondary-button"
              disabled={archive.busy || !archive.cities.length}
            >
              保存景点
            </button>
          </form>
          <form
            className="archive-inline-form"
            onSubmit={(event) =>
              void archive.createReference(event, "companion")
            }
          >
            <strong>新增同行人</strong>
            <input name="name" placeholder="称呼" required />
            <select name="relation">
              <option value="family">家人</option>
              <option value="friend">朋友</option>
              <option value="other">其他</option>
            </select>
            <button className="secondary-button" disabled={archive.busy}>
              保存同行人
            </button>
          </form>
        </div>
      </details>
    </>
  );
}
