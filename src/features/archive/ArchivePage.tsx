import { useMemo } from "react";
import { DelightToast } from "../../components/delight/DelightToast";
import type { MediaType } from "../../db/models";
import { ArchiveList } from "./ArchiveList";
import { ArchiveCityDetail } from "./ArchiveCityDetail";
import {
  ArchiveKnowledgeDetail,
  ArchiveWorkDetail,
} from "./ArchiveDetail";
import { ArchiveSearch } from "./ArchiveSearch";
import {
  domainVisual,
  mediaTypeIcons,
  mediaTypeLabels,
} from "./archive-constants";
import { useArchiveData } from "./useArchiveData";
import { useArchiveStack } from "./useArchiveStack";

type RecentItem = {
  key: string;
  id: string;
  kind: "work" | "knowledge";
  title: string;
  meta: string;
  icon: string;
  tone: string;
  updatedAt: number;
};

export default function ArchivePage() {
  const archive = useArchiveData();
  const nav = useArchiveStack();

  const recent = useMemo<RecentItem[]>(() => {
    const workItems: RecentItem[] = archive.works.map((work) => {
      const activity = [...archive.activities]
        .filter((item) => item.workId === work.id)
        .sort((a, b) =>
          (b.completionDate ?? b.startDate ?? "").localeCompare(
            a.completionDate ?? a.startDate ?? "",
          ),
        )[0];
      const date = activity?.completionDate ?? activity?.startDate;
      return {
        key: `work-${work.id}`,
        id: work.id,
        kind: "work" as const,
        title: work.name,
        meta: `${mediaTypeLabels[work.type]}${date ? ` · ${date}` : ""}`,
        icon: mediaTypeIcons[work.type],
        tone: "orange",
        updatedAt: work.updatedAt,
      };
    });
    const knowledgeItems: RecentItem[] = archive.knowledge.map((record) => {
      const visual = domainVisual(record.domain);
      return {
        key: `knowledge-${record.id}`,
        id: record.id,
        kind: "knowledge" as const,
        title: record.title,
        meta: `${record.domain ?? "未分类"} · ${record.studyDate}`,
        icon: visual.icon,
        tone: visual.tone,
        updatedAt: record.updatedAt,
      };
    });
    return [...workItems, ...knowledgeItems]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 3);
  }, [archive.works, archive.activities, archive.knowledge]);

  function openMedia(type?: MediaType) {
    archive.setQuery("");
    archive.setMediaTypeFilter(type ?? "");
    archive.setForm("");
    nav.push({ kind: "media", type });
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
                className="cat-card big" aria-label="影音与阅读"
                onClick={() => openMedia()}
              >
                <span className="cat-icon" aria-hidden="true">
                  🎬
                </span>
                <span className="cat-copy">
                  <span className="cat-title">影音与阅读</span>
                  <span className="cat-desc">
                    电影 · 剧集 · 综艺 · 纪录片 · 书籍
                  </span>
                </span>
                <span className="cat-count">{archive.works.length} 部</span>
                <span className="cat-arrow" aria-hidden="true">
                  ›
                </span>
              </button>

              <button
                type="button"
                className="cat-card half" aria-label="专业知识"
                onClick={openKnowledge}
              >
                <span className="cat-icon" aria-hidden="true">
                  🧠
                </span>
                <span className="cat-title">专业知识</span>
                <span className="cat-desc">
                  {archive.knowledge.length} 条记录
                </span>
              </button>

              <button
                type="button"
                className="cat-card half" aria-label="旅行足迹"
                onClick={openTravel}
              >
                <span className="cat-icon" aria-hidden="true">
                  ✈️
                </span>
                <span className="cat-title">旅行足迹</span>
                <span className="cat-desc">
                  {archive.travelStats?.uniqueCityCount ?? 0} 座城市
                </span>
              </button>
            </div>

            <div className="blk">
              <span>影音类型</span>
              <button
                type="button"
                className="blk-more"
                onClick={() => openMedia()}
              >
                全部 ›
              </button>
            </div>
            <div className="archive-type-chips" role="group" aria-label="影音类型">
              <button type="button" onClick={() => openMedia()}>
                全部
              </button>
              {(Object.keys(mediaTypeLabels) as MediaType[]).map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => openMedia(type)}
                >
                  {mediaTypeIcons[type]} {mediaTypeLabels[type]}
                </button>
              ))}
            </div>

            <div className="blk">
              <span>最近记录</span>
              <span>按时间</span>
            </div>
            <div className="feed">
              {recent.length ? (
                recent.map((item) => (
                  <button
                    type="button"
                    className="feed-row"
                    key={item.key}
                    onClick={() =>
                      item.kind === "work"
                        ? openWork(item.id)
                        : openKnowledgeDetail(item.id)
                    }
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
                  还没有记录，先从一部电影或一本书开始吧。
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
          {nav.top.kind === "work" ? (
            <ArchiveWorkDetail
              archive={archive}
              workId={nav.top.id}
              onClose={nav.pop}
            />
          ) : nav.top.kind === "knowledgeDetail" ? (
            <ArchiveKnowledgeDetail
              archive={archive}
              recordId={nav.top.id}
              onClose={nav.pop}
            />
          ) : nav.top.kind === "city" ? (
            <ArchiveCityDetail
              archive={archive}
              cityId={nav.top.id}
              onClose={nav.pop}
            />
          ) : nav.top.kind === "search" ? (
            <ArchiveSearch
              archive={archive}
              initialQuery={nav.top.q ?? ""}
              onQueryChange={(q) => nav.replace({ kind: "search", q })}
              onClose={nav.pop}
              onOpenCity={(cityId) => nav.push({ kind: "city", id: cityId })}
              onOpenRecord={openRecordFromSearch}
            />
          ) : nav.top.kind === "media" ||
            nav.top.kind === "knowledge" ||
            nav.top.kind === "travel" ? (
            <ArchiveList
              view={nav.top}
              archive={archive}
              onClose={nav.pop}
              onOpenCity={(cityId) => nav.push({ kind: "city", id: cityId })}
              onOpenWork={openWork}
              onOpenKnowledgeDetail={openKnowledgeDetail}
            />
          ) : null}
        </div>
      )}
    </>
  );
}
