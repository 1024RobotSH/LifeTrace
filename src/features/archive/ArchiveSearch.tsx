import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "../../components/delight/EmptyState";
import { emojiMap } from "../../emotion";
import {
  cityVisual,
  domainVisual,
  formatHours,
  formatMonthDay,
  mediaTypeLabels,
  searchHistory,
  searchService,
} from "./archive-constants";
import {
  formatRecentLabel,
  RECENT_SEARCH_VISIBLE,
  type RecentSearch,
} from "./search-history";
import { searchArchive, type SearchHit, type SearchScope } from "./search-service";
import type { ArchiveData } from "./useArchiveData";

const SCOPE_LABELS: Array<{ value: SearchScope; label: string }> = [
  { value: "all", label: "全部" },
  { value: "media", label: "娱乐" },
  { value: "knowledge", label: "知识" },
  { value: "travel", label: "旅行" },
];

const HIT_TYPE_LABELS: Record<SearchHit["kind"], string> = {
  media: "娱乐",
  knowledge: "阅读",
  travel: "旅行",
};

const HOT_SEARCHES = ["星际穿越", "模仿学习", "苏州", "洗车"];

function dotDate(localDate: string): string {
  return localDate.replaceAll("-", ".");
}

function hitVisual(hit: SearchHit) {
  if (hit.kind === "media")
    return { icon: emojiMap[hit.work.type].emoji, tone: "orange" };
  if (hit.kind === "knowledge") return domainVisual(hit.record.domain);
  return cityVisual(hit.city.name);
}

function hitTitle(hit: SearchHit): string {
  if (hit.kind === "media") return hit.work.name;
  if (hit.kind === "knowledge") return hit.record.title;
  return hit.city.name;
}

function hitMeta(hit: SearchHit): string {
  if (hit.kind === "media") {
    const parts = [mediaTypeLabels[hit.work.type]];
    if (hit.activityCount) parts.push(`观看 ${hit.activityCount} 次`);
    if (hit.lastDate) parts.push(dotDate(hit.lastDate));
    return parts.join(" · ");
  }
  if (hit.kind === "knowledge") {
    const { record } = hit;
    return `${record.domain ?? "未分类"} · ${formatHours(
      record.durationMinutes,
    )} · ${dotDate(record.studyDate)}`;
  }
  const visits = hit.visitCount ? `${hit.visitCount} 次到访` : "暂无到访记录";
  return hit.lastVisitDate
    ? `${visits} · 最近 ${formatMonthDay(hit.lastVisitDate)}`
    : visits;
}

export function ArchiveSearch({
  archive,
  initialQuery,
  onQueryChange,
  onClose,
  onOpenCity,
  onOpenRecord,
}: {
  archive: ArchiveData;
  initialQuery: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
  onOpenCity: (cityId: string) => void;
  onOpenRecord: (kind: "media" | "knowledge", id: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<SearchScope>("all");
  const [recent, setRecent] = useState<RecentSearch[]>([]);
  const [tagNames, setTagNames] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void searchHistory.list().then((rows) => {
      if (active) setRecent(rows);
    });
    void searchService.listTagNames().then((names) => {
      if (active) setTagNames(names);
    });
    return () => {
      active = false;
    };
  }, []);

  const index = useMemo(
    () => ({
      works: archive.works,
      activities: archive.activities,
      knowledge: archive.knowledge,
      trips: archive.trips,
      tripCityNames: Object.fromEntries(
        Object.entries(archive.tripDetails).map(([tripId, detail]) => [
          tripId,
          detail.cityNames,
        ]),
      ),
      places: archive.places,
      footprints: archive.cityFootprints,
      tagNames,
    }),
    [
      archive.works,
      archive.activities,
      archive.knowledge,
      archive.trips,
      archive.tripDetails,
      archive.places,
      archive.cityFootprints,
      tagNames,
    ],
  );

  const hits = useMemo(
    () => searchArchive(index, query, scope),
    [index, query, scope],
  );

  const keyword = query.trim();
  const mode = !keyword ? "input" : hits.length ? "results" : "empty";

  function applyQuery(next: string) {
    setQuery(next);
    onQueryChange(next);
  }

  async function commit() {
    if (!keyword) {
      inputRef.current?.focus();
      return;
    }
    const rows = await searchHistory.record(keyword);
    setRecent(rows);
    onQueryChange(keyword);
    inputRef.current?.blur();
  }

  async function clearRecent() {
    await searchHistory.clear();
    setRecent([]);
  }

  function openHit(hit: SearchHit) {
    if (hit.kind === "travel") {
      onOpenCity(hit.id);
      return;
    }
    onOpenRecord(hit.kind, hit.id);
  }

  function focusInput() {
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  return (
    <section className="search-view" aria-label="档案搜索">
      <header className="sub-header">
        <button
          className="bk"
          type="button"
          onClick={onClose}
          aria-label="返回档案"
        >
          ‹
        </button>
        <h2>{mode === "input" ? "搜索 🔍" : "搜索结果"}</h2>
        {mode === "input" && (
          <button
            className="sub-header-act"
            type="button"
            onClick={() => void commit()}
          >
            搜索
          </button>
        )}
      </header>

      <form
        className="search search-field"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void commit();
        }}
      >
        <span aria-hidden="true">🔍</span>
        <input
          ref={inputRef}
          type="text"
          name="archive-search"
          value={query}
          placeholder="输入作品、城市或知识点…"
          aria-label="搜索作品、城市或知识点"
          autoFocus
          autoComplete="off"
          onChange={(event) => applyQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            aria-label="清空关键词"
            onClick={() => {
              applyQuery("");
              focusInput();
            }}
          >
            ✕
          </button>
        )}
      </form>

      {mode === "input" && (
        <>
          {recent.length > 0 && (
            <>
              <div className="blk">
                <span>最近搜索 🕐</span>
                <button
                  type="button"
                  className="blk-more"
                  onClick={() => void clearRecent()}
                >
                  清空
                </button>
              </div>
              <div className="search-recent">
                {recent.slice(0, RECENT_SEARCH_VISIBLE).map((item) => (
                  <button
                    key={`${item.query}-${item.searchedAt}`}
                    type="button"
                    className="lrow"
                    onClick={() => applyQuery(item.query)}
                  >
                    <span
                      className="lrow-icon tone-canvas"
                      aria-hidden="true"
                    >
                      🔍
                    </span>
                    <span className="lrow-main">
                      <span className="lrow-title">{item.query}</span>
                    </span>
                    <span className="search-ago">
                      {formatRecentLabel(item.searchedAt)}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="blk">
            <span>热门搜索 🔥</span>
          </div>
          <div className="search-hot tag-row" role="group" aria-label="热门搜索">
            {HOT_SEARCHES.map((keyword) => (
              <button
                key={keyword}
                type="button"
                className="tag-del"
                onClick={() => applyQuery(keyword)}
              >
                {keyword}
              </button>
            ))}
          </div>
          <p className="tip">
            搜索覆盖：作品名 / 城市 / 知识点 / 标签 / 点评全文 🔎
          </p>
        </>
      )}

      {mode === "results" && (
        <>
          <div className="blk">
            <span>找到 {hits.length} 条相关记录</span>
          </div>
          <div
            className="archive-type-chips"
            role="group"
            aria-label="结果类型"
          >
            {SCOPE_LABELS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={scope === option.value}
                className={scope === option.value ? "active" : ""}
                onClick={() => setScope(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="search-hits">
            {hits.map((hit) => {
              const visual = hitVisual(hit);
              return (
                <button
                  key={`${hit.kind}-${hit.id}`}
                  type="button"
                  className="lrow search-hit"
                  onClick={() => openHit(hit)}
                >
                  <span
                    className={`lrow-icon tone-${visual.tone}`}
                    aria-hidden="true"
                  >
                    {visual.icon}
                  </span>
                  <span className="lrow-main">
                    <span className="lrow-title">
                      {hitTitle(hit)}
                      <span className={`chip chip-${hit.kind}`}>
                        {HIT_TYPE_LABELS[hit.kind]}
                      </span>
                    </span>
                    <span className="lrow-meta">{hitMeta(hit)}</span>
                  </span>
                  <span className="lrow-arrow" aria-hidden="true">
                    ›
                  </span>
                </button>
              );
            })}
          </div>
          <div className="warn-box">
            🔎 没有找到想要的？换个关键词，或到「我的 → 领域词表」检查分类名称。
          </div>
        </>
      )}

      {mode === "empty" && (
        <div className="search-empty">
          <EmptyState
            page
            variant="no-result"
            size="sm"
            title="没有找到相关记录 🐣"
            description="换个关键词试试看吧～也可以在「我的 → 领域词表」检查分类名称是否一致 🌱"
            actionLabel="🔎 换个关键词"
            onAction={focusInput}
          />
        </div>
      )}
    </section>
  );
}
