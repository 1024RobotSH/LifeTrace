import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/delight/EmptyState";
import { StarRating } from "../../components/delight/StarRating";
import { DelightToast } from "../../components/delight/DelightToast";
import { emotionalCopy } from "../../emotion";
import type {
  City,
  Companion,
  KnowledgeRecord,
  MediaActivity,
  MediaType,
  MediaWork,
  Place,
  TravelRecord,
} from "../../db/models";
import { db } from "../../db/database";
import { formatLocalDate } from "../../utils/date";
import { canTransitionMediaStatus, createMediaService } from "./media-service";
import { createKnowledgeService } from "./knowledge-service";
import { createTravelService } from "./travel-service";
import {
  AttachmentField,
  AttachmentGallery,
} from "../attachments/AttachmentField";

const mediaService = createMediaService(db);
const knowledgeService = createKnowledgeService(db);
const travelService = createTravelService(db);

type ArchiveSection = "media" | "knowledge" | "travel";

const mediaTypeLabels: Record<MediaType, string> = {
  movie: "电影",
  series: "剧集",
  variety: "综艺",
  documentary: "纪录片",
  book: "书籍",
};

const mediaTypeIcons: Record<MediaType, string> = {
  movie: "🎬",
  series: "📺",
  variety: "🎤",
  documentary: "🎥",
  book: "📖",
};

const mediaStatusLabels: Record<MediaActivity["status"], string> = {
  planned: "计划中",
  "in-progress": "进行中",
  completed: "已完成",
  paused: "已暂停",
  abandoned: "已搁置",
};

const knowledgeStatusLabels: Record<KnowledgeRecord["status"], string> = {
  planned: "计划中",
  "in-progress": "学习中",
  mastered: "已掌握",
  review: "待复习",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

function ArchiveForm({
  title,
  onSubmit,
  onCancel,
  children,
  submitLabel = "保存",
}: {
  title: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  children: ReactNode;
  submitLabel?: string;
}) {
  return (
    <form className="archive-form" onSubmit={onSubmit}>
      <h3>{title}</h3>
      <div className="archive-form-grid">{children}</div>
      <div className="archive-actions">
        <button className="primary-button" type="submit">
          {submitLabel}
        </button>
        <button className="secondary-button" type="button" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="archive-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function ArchivePage() {
  const [section, setSection] = useState<ArchiveSection>("media");
  const [works, setWorks] = useState<MediaWork[]>([]);
  const [activities, setActivities] = useState<MediaActivity[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeRecord[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [trips, setTrips] = useState<TravelRecord[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [tripDetails, setTripDetails] = useState<
    Record<string, Awaited<ReturnType<typeof travelService.getTravelDetails>>>
  >({});
  const [travelStats, setTravelStats] =
    useState<Awaited<ReturnType<typeof travelService.getStatistics>>>();
  const [knowledgeStats, setKnowledgeStats] =
    useState<Awaited<ReturnType<typeof knowledgeService.getStatistics>>>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaType | "">("");
  const [knowledgeDomainFilter, setKnowledgeDomainFilter] = useState("");
  const [knowledgeStatusFilter, setKnowledgeStatusFilter] = useState("");
  const [travelScopeFilter, setTravelScopeFilter] = useState("");
  const [form, setForm] = useState("");
  const [selectedWorkId, setSelectedWorkId] = useState("");
  const [editingWork, setEditingWork] = useState<MediaWork>();
  const [editingKnowledge, setEditingKnowledge] = useState<KnowledgeRecord>();
  const [editingTrip, setEditingTrip] = useState<TravelRecord>();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [
        nextWorks,
        nextActivities,
        nextKnowledge,
        nextDomains,
        nextTrips,
        nextCities,
        nextPlaces,
        nextCompanions,
        nextTravelStats,
        nextKnowledgeStats,
      ] = await Promise.all([
        mediaService.listWorks(),
        mediaService.listActivities(),
        knowledgeService.list(),
        knowledgeService.getDomains(),
        travelService.list(),
        travelService.listCities(),
        travelService.listPlaces(),
        travelService.listCompanions(),
        travelService.getStatistics(new Date().getFullYear()),
        knowledgeService.getStatistics(new Date().getFullYear()),
      ]);
      const nextDetails = await Promise.all(
        nextTrips.map(
          async (trip) =>
            [trip.id, await travelService.getTravelDetails(trip.id)] as const,
        ),
      );
      setWorks(nextWorks);
      setActivities(nextActivities);
      setKnowledge(nextKnowledge);
      setDomains(nextDomains);
      setTrips(nextTrips);
      setCities(nextCities);
      setPlaces(nextPlaces);
      setCompanions(nextCompanions);
      setTravelStats(nextTravelStats);
      setKnowledgeStats(nextKnowledgeStats);
      setTripDetails(Object.fromEntries(nextDetails));
      setSelectedWorkId((current) =>
        nextWorks.some((work) => work.id === current)
          ? current
          : (nextWorks[0]?.id ?? ""),
      );
      setError("");
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  async function perform(
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await action();
      setNotice(successMessage);
      setForm("");
      setEditingWork(undefined);
      setEditingKnowledge(undefined);
      setEditingTrip(undefined);
      await reload();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setBusy(false);
    }
  }

  const filteredWorks = useMemo(
    () =>
      works.filter((work) => {
        const matchesQuery =
          !query ||
          `${work.name} ${work.authorOrDirector ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery && (!mediaTypeFilter || work.type === mediaTypeFilter)
        );
      }),
    [works, query, mediaTypeFilter],
  );

  const filteredKnowledge = useMemo(
    () =>
      knowledge.filter((record) => {
        const matchesQuery =
          !query ||
          `${record.title} ${record.corePoints ?? ""} ${record.source ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery &&
          (!knowledgeDomainFilter || record.domain === knowledgeDomainFilter) &&
          (!knowledgeStatusFilter || record.status === knowledgeStatusFilter)
        );
      }),
    [knowledge, query, knowledgeDomainFilter, knowledgeStatusFilter],
  );

  const filteredTrips = useMemo(
    () =>
      trips.filter((trip) => {
        const detail = tripDetails[trip.id];
        const matchesQuery =
          !query ||
          `${trip.name ?? ""} ${trip.review ?? ""} ${detail?.cityNames.join(" ") ?? ""} ${detail?.placeNames.join(" ") ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery &&
          (!travelScopeFilter || trip.scope === travelScopeFilter)
        );
      }),
    [trips, tripDetails, query, travelScopeFilter],
  );

  async function submitWork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      name: String(data.get("name") ?? ""),
      type: String(data.get("type") ?? "movie") as MediaType,
      authorOrDirector: String(data.get("authorOrDirector") ?? "") || undefined,
      year: data.get("year") ? Number(data.get("year")) : undefined,
      coverAttachmentId:
        String(data.get("coverAttachmentId") ?? "") || undefined,
    };
    await perform(
      async () => {
        if (editingWork) {
          await mediaService.updateWork(editingWork.id, draft);
          return;
        }
        const result = await mediaService.createWork(draft);
        if (result.kind === "duplicate") {
          if (
            !window.confirm(
              `已存在同名${mediaTypeLabels[draft.type]}「${result.existing.name}」。仍要新增吗？`,
            )
          ) {
            throw new Error("已取消新增重复作品。");
          }
          await mediaService.createWork(draft, true);
        }
      },
      editingWork ? "作品已更新。" : "作品已保存。",
    );
  }

  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const workId = String(data.get("workId") ?? "");
    let status = String(
      data.get("status") ?? "in-progress",
    ) as MediaActivity["status"];
    const progress = String(data.get("progress") ?? "") || undefined;
    const completionDate =
      String(data.get("completionDate") ?? "") || undefined;
    const work = works.find((item) => item.id === workId);
    if (
      progress &&
      work &&
      status !== "completed" &&
      mediaService.isProgressComplete(progress, work.type) &&
      window.confirm("进度已达 100%，要将状态标记为已完成吗？")
    ) {
      status = "completed";
    }
    await perform(async () => {
      await mediaService.createActivity({
        workId,
        status,
        startDate: String(data.get("startDate") ?? "") || undefined,
        completionDate:
          completionDate ??
          (status === "completed" ? formatLocalDate() : undefined),
        rating: data.get("rating")
          ? (Number(data.get("rating")) as 1 | 2 | 3 | 4 | 5)
          : undefined,
        progress,
        review: String(data.get("review") ?? "") || undefined,
        attachmentIds: data.getAll("attachmentIds").map(String),
      });
    }, "行为记录已保存。");
  }

  async function submitKnowledge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      title: String(data.get("title") ?? ""),
      domain: String(data.get("domain") ?? "") || undefined,
      studyDate: String(data.get("studyDate") ?? ""),
      durationMinutes: data.get("durationMinutes")
        ? Number(data.get("durationMinutes"))
        : undefined,
      status: String(
        data.get("status") ?? "in-progress",
      ) as KnowledgeRecord["status"],
      source: String(data.get("source") ?? "") || undefined,
      corePoints: String(data.get("corePoints") ?? "") || undefined,
      resourceUrl: String(data.get("resourceUrl") ?? "") || undefined,
      personalUnderstanding:
        String(data.get("personalUnderstanding") ?? "") || undefined,
      reviewDate: String(data.get("reviewDate") ?? "") || undefined,
      attachmentIds: data.getAll("attachmentIds").map(String),
    };
    await perform(
      async () => {
        if (editingKnowledge)
          await knowledgeService.update(editingKnowledge.id, draft);
        else await knowledgeService.create(draft);
      },
      editingKnowledge ? "学习记录已更新。" : "学习记录已保存。",
    );
  }

  async function submitTravel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selected = (key: string) => data.getAll(key).map(String);
    const draft = {
      name: String(data.get("name") ?? "") || undefined,
      startDate: String(data.get("startDate") ?? ""),
      endDate: String(data.get("endDate") ?? ""),
      scope: String(
        data.get("scope") ?? "out-of-town",
      ) as TravelRecord["scope"],
      cityIds: selected("cityIds"),
      placeIds: selected("placeIds"),
      companionIds: selected("companionIds"),
      review: String(data.get("review") ?? "") || undefined,
      attachmentIds: data.getAll("attachmentIds").map(String),
    };
    await perform(
      async () => {
        if (editingTrip) {
          await travelService.updateTravel(editingTrip.id, draft);
        } else {
          await travelService.createTravel(draft);
        }
      },
      editingTrip ? "旅行记录已更新。" : "旅行记录已保存。",
    );
  }

  async function createReference(
    event: FormEvent<HTMLFormElement>,
    kind: "city" | "place" | "companion",
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    await perform(async () => {
      if (kind === "city") {
        await travelService.createCity({
          name,
          region: String(data.get("region") ?? "") || undefined,
          country: String(data.get("country") ?? "") || undefined,
        });
      } else if (kind === "place") {
        await travelService.createPlace({
          name,
          cityId: String(data.get("cityId") ?? ""),
          category: String(data.get("category") ?? "") || undefined,
        });
      } else if (kind === "companion") {
        await travelService.createCompanion({
          name,
          relation: String(
            data.get("relation") ?? "friend",
          ) as Companion["relation"],
        });
      }
    }, "常用信息已保存。");
  }

  const selectedWork = works.find((work) => work.id === selectedWorkId);
  const selectedActivities = activities.filter(
    (activity) => activity.workId === selectedWorkId,
  );
  const archiveCategories = [
    {
      id: "media" as const,
      accessibleLabel: "娱乐",
      title: "影音与阅读",
      description: "电影 · 剧集 · 综艺 · 纪录片 · 书籍",
      count: `${works.length} 部作品`,
      icon: "🎬",
      tone: "orange",
    },
    {
      id: "knowledge" as const,
      accessibleLabel: "知识",
      title: "专业知识",
      description: `${knowledge.length} 条记录`,
      count: "学习与成长",
      icon: "🧠",
      tone: "mint",
    },
    {
      id: "travel" as const,
      accessibleLabel: "旅行",
      title: "旅行足迹",
      description: `${travelStats?.uniqueCityCount ?? 0} 座城市`,
      count: `${trips.length} 段旅程`,
      icon: "✈️",
      tone: "blue",
    },
  ];

  return (
    <main className="page-shell archive-page">
      <header className="page-header">
        <span className="archive-page-icon" aria-hidden="true">
          🗂️
        </span>
        <div>
          <h1>档案</h1>
          <p>把喜欢、成长和旅途都好好收藏</p>
        </div>
      </header>

      <label className="archive-search">
        <span aria-hidden="true">🔍</span>
        <span className="sr-only">搜索档案</span>
        <input
          aria-label="搜索档案"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索作品、城市、知识点…"
        />
      </label>

      <div className="archive-sections" role="tablist" aria-label="档案分类">
        {archiveCategories.map((category) => (
          <button
            key={category.id}
            role="tab"
            aria-label={category.accessibleLabel}
            aria-selected={section === category.id}
            className={
              `archive-section ${category.tone}${section === category.id ? " active" : ""}`
            }
            onClick={() => {
              setSection(category.id);
              setForm("");
            }}
          >
            <span className="archive-category-icon" aria-hidden="true">
              {category.icon}
            </span>
            <span className="archive-category-copy">
              <strong>{category.title}</strong>
              <small>{category.description}</small>
            </span>
            <span className="archive-category-count">{category.count}</span>
          </button>
        ))}
      </div>

      {error && (
        <p className="archive-message error" role="alert">
          {error}
        </p>
      )}
      <DelightToast message={notice} onDone={() => setNotice("")} />
      {loading ? (
        <p className="archive-loading" role="status">
          正在打开本地档案…
        </p>
      ) : (
        <>
          {section === "media" && (
            <section className="archive-section-content">
              <div className="archive-toolbar">
                <button
                  className="primary-button"
                  onClick={() => {
                    setEditingWork(undefined);
                    setForm("work");
                  }}
                >
                  新增作品
                </button>
              </div>
              <div className="archive-type-chips" role="group" aria-label="作品类型">
                <button
                  type="button"
                  aria-pressed={!mediaTypeFilter}
                  className={mediaTypeFilter ? "" : "active"}
                  onClick={() => setMediaTypeFilter("")}
                >
                  全部
                </button>
                {Object.entries(mediaTypeLabels).map(([value, label]) => {
                  const type = value as MediaType;
                  return (
                    <button
                      type="button"
                      key={type}
                      aria-pressed={mediaTypeFilter === type}
                      className={mediaTypeFilter === type ? "active" : ""}
                      onClick={() => setMediaTypeFilter(type)}
                    >
                      {mediaTypeIcons[type]} {label}
                    </button>
                  );
                })}
              </div>

              {form === "work" && (
                <ArchiveForm
                  title={editingWork ? "编辑作品" : "新增作品"}
                  onSubmit={submitWork}
                  onCancel={() => {
                    setForm("");
                    setEditingWork(undefined);
                  }}
                >
                  <Field label="作品名称">
                    <input
                      name="name"
                      required
                      defaultValue={editingWork?.name}
                    />
                  </Field>
                  <Field label="类型">
                    <select
                      name="type"
                      defaultValue={editingWork?.type ?? "movie"}
                    >
                      {Object.entries(mediaTypeLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="作者 / 导演">
                    <input
                      name="authorOrDirector"
                      defaultValue={editingWork?.authorOrDirector}
                    />
                  </Field>
                  <Field label="年份">
                    <input
                      name="year"
                      type="number"
                      min="1"
                      max="9999"
                      defaultValue={editingWork?.year}
                    />
                  </Field>
                  <div className="archive-field">
                    <span>封面图片</span>
                    <AttachmentField
                      key={editingWork?.id ?? "new-work"}
                      initialIds={
                        editingWork?.coverAttachmentId
                          ? [editingWork.coverAttachmentId]
                          : []
                      }
                      inputName="coverAttachmentId"
                      multiple={false}
                      purpose="cover"
                    />
                  </div>
                </ArchiveForm>
              )}

              <div className="archive-card-list">
                {filteredWorks.map((work) => (
                  <article
                    className={
                      selectedWorkId === work.id
                        ? "archive-card selected"
                        : "archive-card"
                    }
                    key={work.id}
                  >
                    <button
                      className="archive-card-main"
                      onClick={() => setSelectedWorkId(work.id)}
                    >
                      <span className="archive-card-title">{work.name}</span>
                      <span className="archive-card-meta">
                        {mediaTypeLabels[work.type]}
                        {work.authorOrDirector
                          ? ` · ${work.authorOrDirector}`
                          : ""}
                        {work.year ? ` · ${work.year}` : ""}
                      </span>
                    </button>
                    <div className="archive-actions compact">
                      <button
                        className="text-button"
                        onClick={() => {
                          setEditingWork(work);
                          setForm("work");
                        }}
                      >
                        编辑
                      </button>
                      <button
                        className="text-button danger"
                        onClick={() => {
                          if (
                            window.confirm(`删除「${work.name}」及其行为记录？`)
                          ) {
                            void perform(
                              () => mediaService.deleteWork(work.id),
                              "作品及关联行为已移入回收站。",
                            );
                          }
                        }}
                      >
                        删除
                      </button>
                    </div>
                  </article>
                ))}
                {!filteredWorks.length && (
                  <EmptyState
                    variant={query ? "no-result" : "empty"}
                    size="sm"
                    title={query ? "没有找到匹配作品" : "还没有收藏作品"}
                    description={
                      query ? "换个关键词试试吧。" : "添加一部想记录的作品吧。"
                    }
                    className="archive-empty"
                  />
                )}
              </div>

              {selectedWork && (
                <section className="archive-subsection">
                  <AttachmentGallery
                    ids={
                      selectedWork.coverAttachmentId
                        ? [selectedWork.coverAttachmentId]
                        : []
                    }
                  />
                  <div className="archive-subsection-heading">
                    <div>
                      <h2>{selectedWork.name}</h2>
                      <p>观看 / 阅读行为</p>
                    </div>
                    <button
                      className="secondary-button"
                      onClick={() =>
                        setForm(form === "activity" ? "" : "activity")
                      }
                    >
                      记录行为
                    </button>
                  </div>
                  {form === "activity" && (
                    <ArchiveForm
                      title="新增行为"
                      onSubmit={submitActivity}
                      onCancel={() => setForm("")}
                    >
                      <input
                        type="hidden"
                        name="workId"
                        value={selectedWork.id}
                      />
                      <Field label="状态">
                        <select name="status" defaultValue="in-progress">
                          {Object.entries(mediaStatusLabels).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ),
                          )}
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
                      {selectedWork.type !== "movie" && (
                        <Field label="进度">
                          <input
                            name="progress"
                            placeholder={
                              selectedWork.type === "book"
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
                          key={selectedWork.id}
                          purpose="event"
                        />
                      </div>
                    </ArchiveForm>
                  )}
                  {selectedActivities.length ? (
                    selectedActivities.map((activity) => (
                      <article className="archive-activity" key={activity.id}>
                        <div>
                          <span
                            className={`status-chip status-${activity.status}`}
                          >
                            {mediaStatusLabels[activity.status]}
                          </span>
                          {activity.status === "completed" && (
                            <span
                              key={`sparkle-${activity.status}`}
                              className="completion-sparkle"
                              aria-hidden="true"
                            >
                              ✨
                            </span>
                          )}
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
                          {activity.progress && (
                            <small>{activity.progress}</small>
                          )}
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
                                disabled={busy}
                                onClick={() =>
                                  void perform(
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
                              void perform(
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
                    <p className="archive-hint">
                      为这部作品添加第一次观看或阅读记录。
                    </p>
                  )}
                </section>
              )}
            </section>
          )}

          {section === "knowledge" && (
            <section className="archive-section-content">
              <div className="archive-stats">
                <strong>{knowledgeStats?.recordCount ?? 0}</strong>
                <span>条学习记录</span>
                <strong>{knowledgeStats?.durationMinutes ?? 0}</strong>
                <span>分钟学习</span>
              </div>
              <div className="archive-toolbar">
                <select
                  aria-label="领域筛选"
                  value={knowledgeDomainFilter}
                  onChange={(event) =>
                    setKnowledgeDomainFilter(event.target.value)
                  }
                >
                  <option value="">全部领域</option>
                  {domains.map((domain) => (
                    <option key={domain}>{domain}</option>
                  ))}
                </select>
                <select
                  aria-label="学习状态筛选"
                  value={knowledgeStatusFilter}
                  onChange={(event) =>
                    setKnowledgeStatusFilter(event.target.value)
                  }
                >
                  <option value="">全部状态</option>
                  {Object.entries(knowledgeStatusLabels).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
                <button
                  className="primary-button"
                  onClick={() => {
                    setEditingKnowledge(undefined);
                    setForm("knowledge");
                  }}
                >
                  新增学习
                </button>
              </div>
              {form === "knowledge" && (
                <ArchiveForm
                  title={editingKnowledge ? "编辑学习记录" : "新增学习记录"}
                  onSubmit={submitKnowledge}
                  onCancel={() => {
                    setForm("");
                    setEditingKnowledge(undefined);
                  }}
                >
                  <Field label="标题">
                    <input
                      name="title"
                      required
                      defaultValue={editingKnowledge?.title}
                    />
                  </Field>
                  <Field label="领域">
                    <select
                      name="domain"
                      defaultValue={editingKnowledge?.domain ?? ""}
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
                        editingKnowledge?.studyDate ?? formatLocalDate()
                      }
                    />
                  </Field>
                  <Field label="时长（分钟）">
                    <input
                      name="durationMinutes"
                      type="number"
                      min="0"
                      defaultValue={editingKnowledge?.durationMinutes}
                    />
                  </Field>
                  <Field label="状态">
                    <select
                      name="status"
                      defaultValue={editingKnowledge?.status ?? "in-progress"}
                    >
                      {Object.entries(knowledgeStatusLabels).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                  </Field>
                  <Field label="来源">
                    <input
                      name="source"
                      defaultValue={editingKnowledge?.source}
                    />
                  </Field>
                  <Field label="核心要点">
                    <textarea
                      name="corePoints"
                      rows={3}
                      defaultValue={editingKnowledge?.corePoints}
                    />
                  </Field>
                  <Field label="资料链接">
                    <input
                      name="resourceUrl"
                      type="url"
                      defaultValue={editingKnowledge?.resourceUrl}
                    />
                  </Field>
                  <Field label="个人理解">
                    <textarea
                      name="personalUnderstanding"
                      rows={3}
                      defaultValue={editingKnowledge?.personalUnderstanding}
                    />
                  </Field>
                  <Field label="复习日期">
                    <input
                      name="reviewDate"
                      type="date"
                      defaultValue={editingKnowledge?.reviewDate}
                    />
                  </Field>
                  <div className="archive-field">
                    <span>学习照片</span>
                    <AttachmentField
                      key={editingKnowledge?.id ?? "new-knowledge"}
                      initialIds={editingKnowledge?.attachmentIds}
                      purpose="event"
                    />
                  </div>
                </ArchiveForm>
              )}
              <p className="archive-hint">
                需要新增领域？前往<Link to="/profile">我的设置</Link>
                管理自定义领域。
              </p>
              <div className="archive-card-list">
                {filteredKnowledge.map((record) => (
                  <article
                    className="archive-card knowledge-card"
                    key={record.id}
                  >
                    <div className="archive-card-main">
                      <span className="archive-card-title">{record.title}</span>
                      <span className="archive-card-meta">
                        {record.domain ?? "未分类"} · {record.studyDate}
                        {record.durationMinutes !== undefined
                          ? ` · ${record.durationMinutes} 分钟`
                          : ""}
                      </span>
                      <span className={`status-chip status-${record.status}`}>
                        {knowledgeStatusLabels[record.status]}
                      </span>
                      {record.corePoints && (
                        <p className="archive-card-description">
                          {record.corePoints}
                        </p>
                      )}
                      <AttachmentGallery ids={record.attachmentIds} />
                    </div>
                    <div className="archive-actions compact">
                      <button
                        className="text-button"
                        onClick={() => {
                          setEditingKnowledge(record);
                          setForm("knowledge");
                        }}
                      >
                        编辑
                      </button>
                      <button
                        className="text-button danger"
                        onClick={() =>
                          void perform(
                            () => knowledgeService.delete(record.id),
                            "学习记录已移入回收站。",
                          )
                        }
                      >
                        删除
                      </button>
                    </div>
                  </article>
                ))}
                {!filteredKnowledge.length && (
                  <EmptyState
                    variant={query ? "no-result" : "empty"}
                    size="sm"
                    title={query ? "没有找到匹配记录" : "还没有学习记录"}
                    description={
                      query ? "换个关键词试试吧。" : "每一次学习都值得留下痕迹。"
                    }
                    className="archive-empty"
                  />
                )}
              </div>
            </section>
          )}

          {section === "travel" && (
            <section className="archive-section-content">
              <div className="archive-stats">
                <strong>{travelStats?.tripCount ?? 0}</strong>
                <span>次旅行</span>
                <strong>{travelStats?.travelDays ?? 0}</strong>
                <span>旅行天数</span>
                <strong>{travelStats?.uniqueCityCount ?? 0}</strong>
                <span>座城市</span>
              </div>
              <div className="archive-toolbar">
                <select
                  aria-label="旅行范围筛选"
                  value={travelScopeFilter}
                  onChange={(event) => setTravelScopeFilter(event.target.value)}
                >
                  <option value="">全部范围</option>
                  <option value="local">本地</option>
                  <option value="out-of-town">外地</option>
                </select>
                <button
                  className="primary-button"
                  onClick={() => {
                    setEditingTrip(undefined);
                    setForm(form === "travel" ? "" : "travel");
                  }}
                >
                  新增旅程
                </button>
              </div>
              {form === "travel" && (
                <ArchiveForm
                  title={editingTrip ? "编辑旅程" : "记录一段旅程"}
                  onSubmit={submitTravel}
                  onCancel={() => {
                    setForm("");
                    setEditingTrip(undefined);
                  }}
                >
                  <Field label="旅程名称">
                    <input
                      name="name"
                      placeholder="周末苏州行"
                      defaultValue={editingTrip?.name}
                    />
                  </Field>
                  <Field label="范围">
                    <select
                      name="scope"
                      defaultValue={editingTrip?.scope ?? "out-of-town"}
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
                      defaultValue={editingTrip?.startDate ?? formatLocalDate()}
                    />
                  </Field>
                  <Field label="结束日期">
                    <input
                      name="endDate"
                      type="date"
                      required
                      defaultValue={editingTrip?.endDate ?? formatLocalDate()}
                    />
                  </Field>
                  <fieldset className="archive-choice-group">
                    <legend>到访城市</legend>
                    {cities.map((city) => (
                      <label key={city.id}>
                        <input
                          type="checkbox"
                          name="cityIds"
                          value={city.id}
                          defaultChecked={tripDetails[
                            editingTrip?.id ?? ""
                          ]?.cityIds.includes(city.id)}
                        />
                        {city.name}
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="archive-choice-group">
                    <legend>到访景点</legend>
                    {places.map((place) => (
                      <label key={place.id}>
                        <input
                          type="checkbox"
                          name="placeIds"
                          value={place.id}
                          defaultChecked={tripDetails[
                            editingTrip?.id ?? ""
                          ]?.placeIds.includes(place.id)}
                        />
                        {place.name} ·{" "}
                        {cities.find((city) => city.id === place.cityId)?.name}
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="archive-choice-group">
                    <legend>同行人</legend>
                    {companions.map((companion) => (
                      <label key={companion.id}>
                        <input
                          type="checkbox"
                          name="companionIds"
                          value={companion.id}
                          defaultChecked={
                            editingTrip
                              ? editingTrip.companionIds.includes(companion.id)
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
                      defaultValue={editingTrip?.review}
                    />
                  </Field>
                  <div className="archive-field">
                    <span>旅途照片</span>
                    <AttachmentField
                      key={editingTrip?.id ?? "new-travel"}
                      initialIds={editingTrip?.attachmentIds}
                      purpose="travel"
                    />
                  </div>
                </ArchiveForm>
              )}

              <details className="archive-reference-manager">
                <summary>管理可复用的城市、景点和同行人</summary>
                <div className="archive-reference-grid">
                  <form
                    className="archive-inline-form"
                    onSubmit={(event) => void createReference(event, "city")}
                  >
                    <strong>新增城市</strong>
                    <input name="name" placeholder="城市名称" required />
                    <input name="region" placeholder="省 / 州" />
                    <input name="country" placeholder="国家" />
                    <button className="secondary-button" disabled={busy}>
                      保存城市
                    </button>
                  </form>
                  <form
                    className="archive-inline-form"
                    onSubmit={(event) => void createReference(event, "place")}
                  >
                    <strong>新增景点</strong>
                    <input name="name" placeholder="景点名称" required />
                    <select name="cityId" required defaultValue="">
                      <option value="" disabled>
                        选择所属城市
                      </option>
                      {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                    <input name="category" placeholder="类别（可选）" />
                    <button
                      className="secondary-button"
                      disabled={busy || !cities.length}
                    >
                      保存景点
                    </button>
                  </form>
                  <form
                    className="archive-inline-form"
                    onSubmit={(event) =>
                      void createReference(event, "companion")
                    }
                  >
                    <strong>新增同行人</strong>
                    <input name="name" placeholder="称呼" required />
                    <select name="relation">
                      <option value="family">家人</option>
                      <option value="friend">朋友</option>
                      <option value="other">其他</option>
                    </select>
                    <button className="secondary-button" disabled={busy}>
                      保存同行人
                    </button>
                  </form>
                </div>
              </details>

              <div className="archive-card-list">
                {filteredTrips.map((trip) => {
                  const detail = tripDetails[trip.id];
                  return (
                    <article className="archive-card" key={trip.id}>
                      <div className="archive-card-main">
                        <span className="archive-card-title">
                          {trip.name ||
                            detail?.cityNames.join("、") ||
                            "未命名旅程"}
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
                          <p className="archive-card-description">
                            {trip.review}
                          </p>
                        )}
                        <AttachmentGallery ids={trip.attachmentIds} />
                        {detail?.visits.map((visit) => {
                          const visitName =
                            visit.visitType === "city"
                              ? cities.find((city) => city.id === visit.cityId)
                                  ?.name
                              : places.find((place) => place.id === visit.placeId)
                                  ?.name;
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
                                  await reload();
                                }}
                              />
                            </details>
                          );
                        })}
                      </div>
                      <div className="archive-actions compact">
                        <button
                          className="text-button"
                          onClick={() => {
                            setEditingTrip(trip);
                            setForm("travel");
                          }}
                        >
                          编辑
                        </button>
                        <button
                          className="text-button danger"
                          onClick={() => {
                            if (window.confirm("删除这段旅程及其到访记录？")) {
                              void perform(
                                () => travelService.deleteTravel(trip.id),
                                "旅程已移入回收站。",
                              );
                            }
                          }}
                        >
                          删除
                        </button>
                      </div>
                    </article>
                  );
                })}
                {!filteredTrips.length && (
                  <EmptyState
                    variant={query ? "no-result" : "empty"}
                    size="sm"
                    title={query ? "没有找到匹配旅程" : "还没有旅行记录"}
                    description={
                      query ? "换个关键词试试吧。" : "下一段旅程，等你来记录。"
                    }
                    className="archive-empty"
                  />
                )}
              </div>
            </section>
          )}
        </>
      )}
      {busy && (
        <p className="archive-loading" role="status">
          正在保存…
        </p>
      )}
    </main>
  );
}
