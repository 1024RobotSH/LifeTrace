import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import { differenceInLocalDays, formatLocalDate } from "../../utils/date";

export const RECENT_SEARCH_KEY = "archive.recentSearches";
/** 存储上限 */
export const RECENT_SEARCH_LIMIT = 8;
/** 屏 14 展示条数 */
export const RECENT_SEARCH_VISIBLE = 5;

export type RecentSearch = {
  query: string;
  searchedAt: number;
};

function parseRecentSearches(value: unknown): RecentSearch[] {
  if (!Array.isArray(value)) return [];
  const rows: RecentSearch[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.query !== "string" || !record.query.trim()) continue;
    if (
      typeof record.searchedAt !== "number" ||
      !Number.isFinite(record.searchedAt)
    ) {
      continue;
    }
    rows.push({ query: record.query.trim(), searchedAt: record.searchedAt });
    if (rows.length === RECENT_SEARCH_LIMIT) break;
  }
  return rows;
}

export function createSearchHistory(
  database: LifeTraceDatabase,
  now: () => number = Date.now,
) {
  const { appSettings } = createRepositories(database, { now });

  async function read(): Promise<RecentSearch[]> {
    const setting = (await appSettings.findBy("key", RECENT_SEARCH_KEY))[0];
    return setting ? parseRecentSearches(setting.value) : [];
  }

  async function write(rows: RecentSearch[]): Promise<void> {
    const setting = (await appSettings.findBy("key", RECENT_SEARCH_KEY))[0];
    if (setting) {
      await appSettings.update(setting.id, { value: rows });
      return;
    }
    await appSettings.create({ key: RECENT_SEARCH_KEY, value: rows });
  }

  async function list(): Promise<RecentSearch[]> {
    return read();
  }

  /** 记录一次提交（回车或点「搜索」）；相同关键词去重后置顶，超出上限截断。 */
  async function record(rawQuery: string): Promise<RecentSearch[]> {
    const query = rawQuery.trim();
    if (!query) return read();
    const current = await read();
    const key = query.toLocaleLowerCase();
    const next = [
      { query, searchedAt: now() },
      ...current.filter((item) => item.query.toLocaleLowerCase() !== key),
    ].slice(0, RECENT_SEARCH_LIMIT);
    await write(next);
    return next;
  }

  async function clear(): Promise<void> {
    await write([]);
  }

  return { list, record, clear };
}

/** 最近搜索右侧时间标签：今天 / 昨天 / M月D日。 */
export function formatRecentLabel(
  searchedAt: number,
  reference: number = Date.now(),
): string {
  const today = formatLocalDate(new Date(reference));
  const day = formatLocalDate(new Date(searchedAt));
  const diff = differenceInLocalDays(day, today);
  if (diff <= 0) return "今天";
  if (diff === 1) return "昨天";
  const [, month, date] = day.split("-");
  return `${Number(month)}月${Number(date)}日`;
}
