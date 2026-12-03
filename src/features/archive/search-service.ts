import type { LifeTraceDatabase } from "../../db/database";
import type {
  City,
  KnowledgeRecord,
  MediaActivity,
  MediaWork,
  Place,
  TravelRecord,
} from "../../db/models";
import { createRepositories } from "../../db/repositories";
import type { CityFootprint } from "./travel-service";

export type SearchScope = "all" | "media" | "knowledge" | "travel";

export type MediaHit = {
  kind: "media";
  id: string;
  work: MediaWork;
  activityCount: number;
  lastDate?: string;
  rating?: number;
  score: number;
};

export type KnowledgeHit = {
  kind: "knowledge";
  id: string;
  record: KnowledgeRecord;
  score: number;
};

export type TravelHit = {
  kind: "travel";
  id: string;
  city: City;
  visitCount: number;
  lastVisitDate: string;
  score: number;
};

export type SearchHit = MediaHit | KnowledgeHit | TravelHit;

export type SearchIndex = {
  works: MediaWork[];
  activities: MediaActivity[];
  knowledge: KnowledgeRecord[];
  trips: TravelRecord[];
  /** 旅程 id → 该旅程到访的城市名，用于「按城市命中旅程点评」 */
  tripCityNames: Record<string, string[]>;
  places: Place[];
  footprints: CityFootprint[];
  /** 标签 id → 名称；标签功能未上线时为空表 */
  tagNames: Record<string, string>;
};

const KIND_ORDER: Record<SearchHit["kind"], number> = {
  media: 0,
  knowledge: 1,
  travel: 2,
};

/**
 * 命中强度：完全相同 > 前缀命中 > 包含命中；字段重要性由 weight 体现。
 * 标题 3、次要字段（作者 / 领域 / 地点 / 标签）2、正文（简介 / 点评 / 笔记）1。
 */
function scoreText(
  text: string | undefined,
  query: string,
  weight: number,
): number {
  if (!text) return 0;
  const value = text.toLocaleLowerCase();
  if (value === query) return 100 * weight;
  if (value.startsWith(query)) return 70 * weight;
  if (value.includes(query)) return 45 * weight;
  return 0;
}

function scoreFields(
  fields: Array<[string | undefined, number]>,
  query: string,
): number {
  return fields.reduce(
    (best, [text, weight]) => Math.max(best, scoreText(text, query, weight)),
    0,
  );
}

function joinText(values: Array<string | undefined>): string {
  return values.filter((value): value is string => Boolean(value)).join(" ");
}

function tagText(
  tagIds: string[] | undefined,
  tagNames: Record<string, string>,
): string {
  return joinText((tagIds ?? []).map((id) => tagNames[id]));
}

function recencyOf(hit: SearchHit): string {
  if (hit.kind === "media")
    return hit.lastDate ?? String(hit.work.updatedAt);
  if (hit.kind === "knowledge") return hit.record.studyDate;
  return hit.lastVisitDate;
}

/**
 * 跨域合并检索：作品（含行为点评）、知识点（含笔记）、城市（含景点与旅程点评）。
 * 纯函数，不访问数据库，便于单测与后续复用。
 */
export function searchArchive(
  index: SearchIndex,
  rawQuery: string,
  scope: SearchScope = "all",
): SearchHit[] {
  const query = rawQuery.trim().toLocaleLowerCase();
  if (!query) return [];
  const hits: SearchHit[] = [];

  if (scope === "all" || scope === "media") {
    for (const work of index.works) {
      const activities = index.activities.filter(
        (activity) => activity.workId === work.id,
      );
      const score = scoreFields(
        [
          [work.name, 3],
          [work.authorOrDirector, 2],
          [tagText(work.tagIds, index.tagNames), 2],
          [work.description, 1],
          [joinText(activities.map((activity) => activity.review)), 1],
        ],
        query,
      );
      if (!score) continue;

      const sorted = [...activities].sort((a, b) =>
        (b.completionDate ?? b.startDate ?? "").localeCompare(
          a.completionDate ?? a.startDate ?? "",
        ),
      );
      const latest = sorted[0];
      hits.push({
        kind: "media",
        id: work.id,
        work,
        activityCount: activities.length,
        lastDate: latest?.completionDate ?? latest?.startDate,
        rating: sorted.find((activity) => activity.rating)?.rating,
        score,
      });
    }
  }

  if (scope === "all" || scope === "knowledge") {
    for (const record of index.knowledge) {
      const score = scoreFields(
        [
          [record.title, 3],
          [record.domain, 2],
          [tagText(record.tagIds, index.tagNames), 2],
          [record.corePoints, 1],
          [record.personalUnderstanding, 1],
          [record.source, 1],
        ],
        query,
      );
      if (!score) continue;
      hits.push({ kind: "knowledge", id: record.id, record, score });
    }
  }

  if (scope === "all" || scope === "travel") {
    for (const footprint of index.footprints) {
      const { city } = footprint;
      const placeText = joinText(
        index.places
          .filter((place) => place.cityId === city.id)
          .map((place) => place.name),
      );
      const tripText = joinText(
        index.trips
          .filter((trip) =>
            (index.tripCityNames[trip.id] ?? []).includes(city.name),
          )
          .flatMap((trip) => [trip.name, trip.review]),
      );
      const score = scoreFields(
        [
          [city.name, 3],
          [city.region, 2],
          [placeText, 2],
          [city.notes, 1],
          [city.country, 1],
          [tripText, 1],
        ],
        query,
      );
      if (!score) continue;
      hits.push({
        kind: "travel",
        id: city.id,
        city,
        visitCount: footprint.visitCount,
        lastVisitDate: footprint.lastVisitDate,
        score,
      });
    }
  }

  return hits.sort(
    (a, b) =>
      b.score - a.score ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      recencyOf(b).localeCompare(recencyOf(a)) ||
      a.id.localeCompare(b.id),
  );
}

export function createSearchService(database: LifeTraceDatabase) {
  const { tags } = createRepositories(database);

  /** 标签维护入口尚未上线，`tags` 表通常为空；有数据时按 id → 名称参与检索。 */
  async function listTagNames(): Promise<Record<string, string>> {
    const rows = await tags.getAll();
    return Object.fromEntries(rows.map((tag) => [tag.id, tag.name]));
  }

  return { listTagNames };
}
