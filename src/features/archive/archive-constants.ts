import type {
  KnowledgeRecord,
  MediaActivity,
  MediaType,
} from "../../db/models";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import { createMediaService } from "./media-service";
import { createKnowledgeService } from "./knowledge-service";
import { createTravelService } from "./travel-service";
import { createSearchHistory } from "./search-history";
import { createSearchService } from "./search-service";

export const mediaService = createMediaService(db);
export const knowledgeService = createKnowledgeService(db);
export const travelService = createTravelService(db);
export const searchService = createSearchService(db);
export const searchHistory = createSearchHistory(db);

export const mediaTypeLabels: Record<MediaType, string> = {
  movie: "电影",
  series: "剧集",
  variety: "综艺",
  documentary: "纪录片",
  book: "书籍",
};

export const mediaTypeIcons: Record<MediaType, string> = {
  movie: "🎬",
  series: "📺",
  variety: "🎤",
  documentary: "🎥",
  book: "📖",
};

export const mediaStatusLabels: Record<MediaActivity["status"], string> = {
  planned: "计划中",
  "in-progress": "进行中",
  completed: "已完成",
  paused: "已暂停",
  abandoned: "已搁置",
};

export const knowledgeStatusLabels: Record<KnowledgeRecord["status"], string> = {
  planned: "计划中",
  "in-progress": "学习中",
  mastered: "已掌握",
  review: "待复习",
};

export const mediaCoverGradients: Record<MediaType, string> = {
  movie: "var(--grad-cover-dark)",
  series: "var(--grad-cover-mint)",
  variety: "var(--orange-l)",
  documentary: "var(--grad-cover-warm)",
  book: "var(--grad-cover-warm)",
};

const domainPalette = [
  { icon: "🤖", tone: "mint" },
  { icon: "📐", tone: "blue" },
  { icon: "🧭", tone: "lemon" },
  { icon: "📊", tone: "coral" },
];

export function domainVisual(domain?: string) {
  if (!domain) return { icon: "🧠", tone: "blue" };
  let hash = 0;
  for (const char of domain) hash = (hash + char.charCodeAt(0)) % 997;
  return domainPalette[hash % domainPalette.length];
}

export function formatHours(minutes?: number): string {
  if (!minutes) return "0h";
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

/** 本地日期 `YYYY-MM-DD` → `M月D日`；空值给占位符。 */
export function formatMonthDay(localDate?: string): string {
  if (!localDate) return "—";
  const [, month, day] = localDate.split("-");
  if (!month || !day) return localDate;
  return `${Number(month)}月${Number(day)}日`;
}

const cityPalette = [
  { icon: "🏙️", tone: "blue" },
  { icon: "🌿", tone: "mint" },
  { icon: "⛰️", tone: "orange" },
  { icon: "🌊", tone: "lemon" },
  { icon: "🏛️", tone: "coral" },
];

/** 按城市名稳定映射图标与底色，同一城市每次渲染一致。 */
export function cityVisual(name?: string) {
  if (!name) return cityPalette[0];
  let hash = 0;
  for (const char of name) hash = (hash + char.charCodeAt(0)) % 997;
  return cityPalette[hash % cityPalette.length];
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : emotionalCopy.retryHint;
}

