import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DelightToast } from "../../components/delight/DelightToast";
import type { MediaType, MediaWork } from "../../db/models";
import { emojiMap } from "../../emotion";
import { ArchiveList } from "./ArchiveList";
import { ArchiveCityDetail } from "./ArchiveCityDetail";
import {
  ArchiveKnowledgeDetail,
  ArchiveWorkDetail,
} from "./ArchiveDetail";
import { ArchiveSearch } from "./ArchiveSearch";
import {
  domainVisual,
  mediaService,
  mediaTypeLabels,
} from "./archive-constants";
import { ActivityForm } from "./ActivityForm";
import { EntryConfirmDialog } from "./EntryConfirmDialog";
import { EntryForm } from "./EntryForm";
import { EntrySaved } from "./EntrySaved";
import { WorkPicker } from "./WorkPicker";
import type { EntryKind } from "./entry-view";
import { useArchiveData } from "./useArchiveData";
import { useArchiveStack } from "./useArchiveStack";
import {
  setConfirmHandler,
  type ConfirmRequest,
} from "./confirm-gate";

type RecentFilter = "all" | "media" | "reading" | "travel";

type RecentItem = {
  key: string;
  id: string;
  kind: "work" | "knowledge" | "travel";
  category: Exclude<RecentFilter, "all">;
  title: string;
  meta: string;
  icon: string;
  tone: string;
  updatedAt: number;
};

const recentFilterOptions: Array<{
  value: RecentFilter;
  label: string;
  icon: string;
}> = [
  { value: "all", label: "全部", icon: "🗂️" },
  { value: "media", label: "娱乐", icon: "🎬" },
  { value: "reading", label: "阅读", icon: "📖" },
  { value: "travel", label: "旅行", icon: "✈️" },
];

function RecentFilterMenu({
  value,
  onChange,
}: {
  value: RecentFilter;
  onChange: (value: RecentFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const current = recentFilterOptions.find((option) => option.value === value)!;

  useEffect(() => {
    if (!open) return;
    rootRef.current
      ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
      ?.focus();
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="recent-filter" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="recent-filter-trigger"
        aria-label="记录类型筛选"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="recent-filter-options"
        onClick={() => setOpen((visible) => !visible)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="recent-filter-current-icon" aria-hidden="true">
          {current.icon}
        </span>
        <span>{current.label}</span>
        <span className="recent-filter-chevron" aria-hidden="true">
          ⌄
        </span>
      </button>

      {open && (
        <div
          id="recent-filter-options"
          className="recent-filter-menu"
          role="menu"
          aria-label="记录类型选项"
          onKeyDown={(event) => {
            if (event.key === "Tab") setOpen(false);
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const items = Array.from(
              rootRef.current?.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"]',
              ) ?? [],
            );
            const index = items.findIndex(
              (item) => item === document.activeElement,
            );
            const offset = event.key === "ArrowDown" ? 1 : -1;
            items[(index + offset + items.length) % items.length]?.focus();
          }}
        >
          {recentFilterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === value}
              aria-label={option.label}
              className="recent-filter-option"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <span className="recent-filter-option-icon" aria-hidden="true">
                {option.icon}
              </span>
              <span>{option.label}</span>
              {option.value === value && (
                <span className="recent-filter-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** I-06 录入态确认：重复作品 / 进度完成 / 删除城市。 */
type ConfirmState =
  | { kind: "deleteCity"; cityId: string; name: string; visits: number }
  | { kind: "duplicateWork"; name: string; onYes: () => void }
  | { kind: "progressDone"; onYes: () => void }
  | null;

export default function ArchivePage() {
  const archive = useArchiveData();
  const nav = useArchiveStack();
  const [searchParams] = useSearchParams();
  const deepLinkHandledRef = useRef(false);
  // 录入表单与关联选择之间共享的「关联作品」id/name。
  const [entryWorkId, setEntryWorkId] = useState("");
  const [entryWorkName, setEntryWorkName] = useState("");
  const [recentFilter, setRecentFilter] = useState<RecentFilter>("all");
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  /** I-09：通用确认请求（删除作品 / 删除旅程 / 同名覆盖 / 进度完成）。 */
  const [gateRequest, setGateRequest] = useState<
    (ConfirmRequest & { resolve: (ok: boolean) => void }) | null
  >(null);

  // 挂载时把确认网关接到 dialog 结构件，卸载时恢复原生回退（保持单测隔离）。
  useEffect(() => {
    setConfirmHandler(
      (request) =>
        new Promise<boolean>((resolve) => {
          setGateRequest({ ...request, resolve });
        }),
    );
    return () => setConfirmHandler(null);
  }, []);

  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    deepLinkHandledRef.current = true;
    const workId = searchParams.get("work");
    const recordId = searchParams.get("record");
    const tab = searchParams.get("tab");
    archive.setQuery("");
    archive.setForm("");
    if (workId) {
      archive.setMediaTypeFilter("");
      nav.push({ kind: "media" });
      nav.push({ kind: "work", id: workId });
      return;
    }
    if (recordId) {
      archive.setKnowledgeDomainFilter("");
      nav.push({ kind: "knowledge" });
      nav.push({ kind: "knowledgeDetail", id: recordId });
      return;
    }
    if (tab === "media") {
      archive.setMediaTypeFilter("");
      nav.push({ kind: "media" });
    } else if (tab === "knowledge") {
      archive.setKnowledgeDomainFilter("");
      nav.push({ kind: "knowledge" });
    } else if (tab === "travel") {
      nav.push({ kind: "travel" });
    }
  }, [archive, nav, searchParams]);

  const closeGate = useCallback(
    (ok: boolean) => {
      setGateRequest((current) => {
        current?.resolve(ok);
        return null;
      });
    },
    [],
  );

  const recent = useMemo<RecentItem[]>(() => {
    const workItems: RecentItem[] = archive.works.flatMap((work) => {
      const activities = archive.activities
        .filter(
          (item) =>
            item.workId === work.id &&
            (work.type !== "book" || item.status === "completed"),
        )
        .sort(
          (a, b) =>
            (b.completionDate ?? b.startDate ?? "").localeCompare(
              a.completionDate ?? a.startDate ?? "",
            ) || b.updatedAt - a.updatedAt,
        );
      const activity = activities[0];
      if (work.type === "book" && !activity) return [];
      const date = activity?.completionDate ?? activity?.startDate;
      return [
        {
          key: `work-${work.id}`,
          id: work.id,
          kind: "work" as const,
          category: work.type === "book" ? ("reading" as const) : ("media" as const),
          title: work.name,
          meta: `${mediaTypeLabels[work.type]}${date ? ` · ${date}` : ""}`,
          icon: emojiMap[work.type].emoji,
          tone: work.type === "book" ? "mint" : "orange",
          updatedAt: Math.max(work.updatedAt, activity?.updatedAt ?? 0),
        },
      ];
    });
    const knowledgeItems: RecentItem[] = archive.knowledge
      .filter(
        (record) => record.status === "mastered" || record.status === "review",
      )
      .map((record) => {
        const visual = domainVisual(record.domain);
        return {
          key: `knowledge-${record.id}`,
          id: record.id,
          kind: "knowledge" as const,
          category: "reading" as const,
          title: record.title,
          meta: `${record.domain ?? "未分类"} · ${record.studyDate}`,
          icon: visual.icon,
          tone: visual.tone,
          updatedAt: record.updatedAt,
        };
      });
    const travelItems: RecentItem[] = archive.trips.map((trip) => {
      const cityName = [
        ...new Set(archive.tripDetails[trip.id]?.cityNames ?? []),
      ].join("、");
      return {
        key: `travel-${trip.id}`,
        id: trip.id,
        kind: "travel" as const,
        category: "travel" as const,
        title: trip.name || cityName || "未命名旅程",
        meta: `${cityName ? `${cityName} · ` : ""}${trip.startDate}${
          trip.endDate !== trip.startDate ? ` 至 ${trip.endDate}` : ""
        }`,
        icon: "✈️",
        tone: "blue",
        updatedAt: trip.updatedAt,
      };
    });
    return [...workItems, ...knowledgeItems, ...travelItems]
      .filter(
        (item) => recentFilter === "all" || item.category === recentFilter,
      )
      .sort(
        (a, b) => b.updatedAt - a.updatedAt || a.title.localeCompare(b.title),
      )
      .slice(0, 5);
  }, [
    archive.works,
    archive.activities,
    archive.knowledge,
    archive.trips,
    archive.tripDetails,
    recentFilter,
  ]);

  function openMedia() {
    archive.setQuery("");
    archive.setMediaTypeFilter("");
    archive.setForm("");
    nav.push({ kind: "media" });
  }

  function openKnowledge() {
    archive.setQuery("");
    archive.setKnowledgeDomainFilter("");
    archive.setForm("");
    nav.push({ kind: "knowledge" });
  }

  function openTravel() {
    archive.setQuery("");
    archive.setForm("");
    nav.push({ kind: "travel" });
  }

  function openWork(id: string) {
    archive.setForm("");
    nav.push({ kind: "work", id });
  }

  function openKnowledgeDetail(id: string) {
    archive.setForm("");
    nav.push({ kind: "knowledgeDetail", id });
  }

  function openSearch() {
    archive.setForm("");
    nav.push({ kind: "search", q: "" });
  }

  /** G3 的 D-11：G4 详情落地后，搜索结果直接进 8 / 16，不再绕道列表。 */
  function openRecordFromSearch(kind: "media" | "knowledge", id: string) {
    archive.setForm("");
    if (kind === "media") openWork(id);
    else openKnowledgeDetail(id);
  }

  /** I-06 屏 7 / 42–44：四类录入覆盖层入口。 */
  function openEntry(entryKind: EntryKind = "media", workId = "", workName = "") {
    setEntryWorkId(workId);
    setEntryWorkName(workName);
    nav.push({ kind: "entry", entryKind, workId, mode: "create" });
  }

  /** I-06 屏 45：关联作品选择。 */
  function openPicker(workType?: MediaType) {
    nav.push({ kind: "picker", query: entryWorkName, workType });
  }

  /** I-06 屏 46：记一次观看（从作品详情）。 */
  function openActivity(workId: string) {
    nav.push({ kind: "activity", workId });
  }

  /**
   * I-06 屏 45：新建同名作品。重复时先弹确认，确认后强制建档；
   * 成功后回填关联字段并用 saved 之外的 replace 方式留在录入表单。
   */
  async function createWorkAndReturn(
    name: string,
    type: MediaType,
    allowDuplicate = false,
  ) {
    let created: MediaWork | undefined;
    let duplicateName = "";
    const ok = await archive.perform(async () => {
      const result = await mediaService.createWork(
        { name, type, tagIds: [] },
        allowDuplicate,
      );
      if (result.kind === "duplicate") duplicateName = result.existing.name;
      else created = result.work;
    }, "作品已保存。");

    if (duplicateName) {
      setConfirm({
        kind: "duplicateWork",
        name: duplicateName,
        onYes: () => void createWorkAndReturn(name, type, true),
      });
      return;
    }
    if (ok && created) {
      setEntryWorkId(created.id);
      setEntryWorkName(created.name);
      nav.replace({
        kind: "entry",
        entryKind: type === "book" ? "book" : "media",
        workId: created.id,
        mode: "create",
      });
    }
  }

  /** I-06 屏 47：替换当前表单栈帧，1.8s 后 pop 回来源页。 */
  function showSaved(source: EntryKind | "activity") {
    nav.replace({ kind: "saved", source });
  }

  useEffect(() => {
    if (nav.top?.kind !== "saved") return;
    const timer = window.setTimeout(() => nav.pop(), 1800);
    return () => window.clearTimeout(timer);
    // nav.pop 为稳定引用，仅随栈顶切换重设定时器。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.top?.kind]);

  return (
    <>
      <main className="page-shell archive-page">
        <header className="page-header">
          <span className="archive-page-icon" aria-hidden="true">
            🗂️
          </span>
          <div>
            <h1>档案</h1>
            <p>把喜欢、成长和旅途都好好收藏</p>
          </div>
          <button
            type="button"
            className="success-button archive-add"
            aria-label="记一笔"
            onClick={() => openEntry("media")}
          >
            ＋
          </button>
        </header>

        {archive.error && (
          <p className="archive-message error" role="alert">
            {archive.error}
          </p>
        )}

        <button
          type="button"
          className="search search-entry"
          onClick={openSearch}
        >
          <span aria-hidden="true">🔍</span>
          <span className="search-placeholder">搜索作品、城市、知识点…</span>
        </button>

        {archive.loading ? (
          <p className="archive-loading" role="status">
            正在打开本地档案…
          </p>
        ) : (
          <>
            <div className="catgrid">
              <button
                type="button"
                className="cat-card big"
                aria-label="娱乐"
                onClick={openMedia}
              >
                <span className="cat-icon" aria-hidden="true">
                  🎬
                </span>
                <span className="cat-copy">
                  <span className="cat-title">娱乐</span>
                  <span className="cat-desc">
                    电影 · 电视剧 · 综艺 · 纪录片 · 短剧
                  </span>
                </span>
                <span className="cat-count">
                  {archive.works.filter((work) => work.type !== "book").length} 部
                </span>
                <span className="cat-arrow" aria-hidden="true">
                  ›
                </span>
              </button>

              <button
                type="button"
                className="cat-card big mint"
                aria-label="阅读"
                onClick={openKnowledge}
              >
                <span className="cat-icon" aria-hidden="true">
                  📖
                </span>
                <span className="cat-copy">
                  <span className="cat-title">阅读</span>
                  <span className="cat-desc">书籍 · 专业知识</span>
                </span>
                <span className="cat-count">
                  {archive.works.filter(
                    (work) =>
                      work.type === "book" &&
                      archive.activities.some(
                        (activity) =>
                          activity.workId === work.id &&
                          activity.status === "completed",
                      ),
                  ).length +
                    archive.knowledge.filter(
                      (record) =>
                        record.status === "mastered" ||
                        record.status === "review",
                    ).length}{" "}
                  条
                </span>
                <span className="cat-arrow" aria-hidden="true">
                  ›
                </span>
              </button>

              <button
                type="button"
                className="cat-card big blue"
                aria-label="旅行足迹"
                onClick={openTravel}
              >
                <span className="cat-icon" aria-hidden="true">
                  ✈️
                </span>
                <span className="cat-copy">
                  <span className="cat-title">旅行足迹</span>
                  <span className="cat-desc">城市 · 景点 · 酒店</span>
                </span>
                <span className="cat-count">
                  {archive.travelStats?.uniqueCityCount ?? 0} 座城市
                </span>
                <span className="cat-arrow" aria-hidden="true">
                  ›
                </span>
              </button>
            </div>

            <div className="blk">
              <span>最近记录</span>
              <RecentFilterMenu
                value={recentFilter}
                onChange={setRecentFilter}
              />
            </div>
            <div className="feed">
              {recent.length ? (
                recent.map((item) => (
                  <button
                    type="button"
                    className="feed-row"
                    key={item.key}
                    onClick={() => {
                      if (item.kind === "work") openWork(item.id);
                      else if (item.kind === "knowledge") {
                        openKnowledgeDetail(item.id);
                      } else openTravel();
                    }}
                    aria-label={`查看${item.title}详情`}
                  >
                    <span
                      className={`feed-icon tone-${item.tone}`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="feed-main">
                      <span className="feed-title">{item.title}</span>
                      <span className="feed-meta">{item.meta}</span>
                    </span>
                    <span className="feed-arrow" aria-hidden="true">
                      ›
                    </span>
                  </button>
                ))
              ) : (
                <p className="tip">
                  {recentFilter === "all"
                    ? "还没有记录，先从一部电影、一本书或一段旅程开始吧。"
                    : "这个分类还没有记录。"}
                </p>
              )}
            </div>
          </>
        )}

        {archive.busy && (
          <p className="archive-loading" role="status">
            正在保存…
          </p>
        )}
        <DelightToast
          message={archive.notice}
          onDone={() => archive.setNotice("")}
        />
      </main>

      {nav.top && (
        <div className="archive-overlay" role="dialog" aria-modal="true">
          {(() => {
            const view = nav.top;
            if (view.kind === "work") {
              return (
                <ArchiveWorkDetail
                  archive={archive}
                  workId={view.id}
                  onClose={nav.pop}
                  onRecord={openActivity}
                />
              );
            }
            if (view.kind === "knowledgeDetail") {
              return (
                <ArchiveKnowledgeDetail
                  archive={archive}
                  recordId={view.id}
                  onClose={nav.pop}
                />
              );
            }
            if (view.kind === "city") {
              return (
                <ArchiveCityDetail
                  archive={archive}
                  cityId={view.id}
                  onClose={nav.pop}
                  onDelete={(cityId, name, visits) =>
                    setConfirm({ kind: "deleteCity", cityId, name, visits })
                  }
                />
              );
            }
            if (view.kind === "search") {
              return (
                <ArchiveSearch
                  archive={archive}
                  initialQuery={view.q ?? ""}
                  onQueryChange={(q) => nav.replace({ kind: "search", q })}
                  onClose={nav.pop}
                  onOpenCity={(cityId) => nav.push({ kind: "city", id: cityId })}
                  onOpenRecord={openRecordFromSearch}
                />
              );
            }
            if (
              view.kind === "media" ||
              view.kind === "knowledge" ||
              view.kind === "travel"
            ) {
              return (
                <ArchiveList
                  view={view}
                  archive={archive}
                  onClose={nav.pop}
                  onOpenCity={(cityId) => nav.push({ kind: "city", id: cityId })}
                  onOpenWork={openWork}
                  onOpenKnowledgeDetail={openKnowledgeDetail}
                  onEntry={openEntry}
                />
              );
            }
            if (view.kind === "entry") {
              const entryView = view;
              return (
                <EntryForm
                  archive={archive}
                  kind={entryView.entryKind ?? "media"}
                  workId={entryWorkId}
                  workName={entryWorkName}
                  onSwitchKind={(kind) =>
                    nav.replace({ ...entryView, entryKind: kind })
                  }
                  onPickWork={(type) =>
                    openPicker(entryView.entryKind === "book" ? "book" : type)
                  }
                  onSaved={() => showSaved(entryView.entryKind ?? "media")}
                  onClose={nav.pop}
                />
              );
            }
            if (view.kind === "picker") {
              const pickerView = view;
              return (
                <WorkPicker
                  archive={archive}
                  initialQuery={pickerView.query}
                  workType={pickerView.workType}
                  onPick={(id, name) => {
                    setEntryWorkId(id);
                    setEntryWorkName(name);
                    // 选已有作品回填后回到录入表单（屏 7/42–44）。
                    nav.pop();
                  }}
                  onCreateWork={(name) =>
                    void createWorkAndReturn(
                      name,
                      pickerView.workType ?? "movie",
                    )
                  }
                  onClose={nav.pop}
                />
              );
            }
            if (view.kind === "activity") {
              const activityView = view;
              return (
                <ActivityForm
                  archive={archive}
                  work={
                    archive.works.find((work) => work.id === activityView.workId) ?? {
                      id: activityView.workId,
                      name: "作品",
                      type: "movie",
                      tagIds: [],
                      createdAt: 0,
                      updatedAt: 0,
                      deletedAt: null,
                    }
                  }
                  nth={
                    archive.activities.filter(
                      (item) => item.workId === activityView.workId,
                    ).length + 1
                  }
                  onSaved={() => showSaved("activity")}
                  onClose={nav.pop}
                />
              );
            }
            if (view.kind === "saved") return <EntrySaved />;
            return null;
          })()}
        </div>
      )}

      {confirm?.kind === "deleteCity" && (
        <EntryConfirmDialog
          title={`确定删除「${confirm.name}」吗？`}
          danger
          okLabel="确认删除"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            void archive
              .deleteCity(confirm.cityId)
              .then((ok) => {
                if (ok) {
                  archive.setNotice("城市已移入回收站。");
                  setConfirm(null);
                  nav.pop();
                } else {
                  archive.setError("删除失败，这座城市不存在。");
                  setConfirm(null);
                }
              })
              .catch((error: unknown) => {
                archive.setError(
                  error instanceof Error ? error.message : "删除失败，请重试。",
                );
                setConfirm(null);
              });
          }}
        >
          <p>
            {confirm.visits > 0
              ? `这座城市仍有 ${confirm.visits} 次到访记录，请先解除关联后再删除。`
              : "删除后 30 天内可在回收站找回，城市下的景点也会一并移除。"}
          </p>
        </EntryConfirmDialog>
      )}
      {confirm?.kind === "duplicateWork" && (
        <EntryConfirmDialog
          title={`已存在同名作品「${confirm.name}」`}
          okLabel="仍要新增"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const action = confirm.onYes;
            setConfirm(null);
            action();
          }}
        >
          <p>选择已有作品只是关联，不会重复建档；确定要新建同名作品吗？</p>
        </EntryConfirmDialog>
      )}
      {confirm?.kind === "progressDone" && (
        <EntryConfirmDialog
          icon="✅"
          title="进度已达 100%"
          okLabel="标为已完成"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const action = confirm.onYes;
            setConfirm(null);
            action();
          }}
        >
          <p>要将这条记录的状态标记为已完成吗？</p>
        </EntryConfirmDialog>
      )}
      {gateRequest && (
        <EntryConfirmDialog
          icon={gateRequest.icon ?? "⚠️"}
          title={gateRequest.title}
          okLabel={gateRequest.okLabel}
          danger={gateRequest.danger}
          onCancel={() => closeGate(false)}
          onConfirm={() => closeGate(true)}
        >
          <p>{gateRequest.message}</p>
        </EntryConfirmDialog>
      )}
    </>
  );
}
