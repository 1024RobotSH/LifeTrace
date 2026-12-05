import type {
  KnowledgeRecord,
  KnowledgeResourceType,
  MediaActivity,
  MediaType,
} from "../../db/models";
import { db } from "../../db/database";
import { emotionalCopy } from "../../emotion";
import { createMediaService } from "./media-service";
import {
  createKnowledgeService,
  type KnowledgeDomain,
} from "./knowledge-service";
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
  series: "电视剧",
  variety: "综艺",
  documentary: "纪录片",
  short: "短剧",
  unknown: "未知",
  book: "书籍",
};

/** 娱乐（不含书籍）的可选类型；书籍走独立录入页签。 */
export const entertainmentTypes: MediaType[] = [
  "movie",
  "series",
  "variety",
  "documentary",
  "short",
  "unknown",
];

/** 专业知识来源平台。 */
export const knowledgePlatforms = ["B站", "YouTube", "官网"] as const;

export const knowledgeResourceTypeLabels: Record<KnowledgeResourceType, string> = {
  book: "专业书籍",
  website: "专业网站",
  video: "专业视频",
  other: "其他",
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
  short: "var(--grad-cover-mint)",
  unknown: "var(--neutral-l)",
  book: "var(--grad-cover-warm)",
};

const domainPalette = [
  { icon: "🤖", tone: "mint" },
  { icon: "📐", tone: "blue" },
  { icon: "🧭", tone: "lemon" },
  { icon: "📊", tone: "coral" },
];

/** 领域名 → 用户自选 emoji，由 useArchiveData 加载领域词表后写入。 */
const domainEmojiRegistry = new Map<string, string>();

export function setDomainEmojis(domains: KnowledgeDomain[]): void {
  domainEmojiRegistry.clear();
  for (const domain of domains) {
    domainEmojiRegistry.set(domain.name, domain.emoji);
  }
}

/**
 * 优先使用调用方传入或已登记的用户自选 emoji；都没有时回退到按名哈希，
 * 保证历史 / 未登记的领域名仍有稳定图标，底色保持哈希分布以增加区分度。
 */
export function domainVisual(domain?: string, emoji?: string) {
  if (!domain) return { icon: "🧠", tone: "blue" };
  let hash = 0;
  for (const char of domain) hash = (hash + char.charCodeAt(0)) % 997;
  const fallback = domainPalette[hash % domainPalette.length];
  return {
    icon: emoji ?? domainEmojiRegistry.get(domain) ?? fallback.icon,
    tone: fallback.tone,
  };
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

