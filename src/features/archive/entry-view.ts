import type { MediaType } from "../../db/models";
import type { MediaWork } from "../../db/models";
import { emojiMap } from "../../emotion";
import { mediaTypeLabels } from "./archive-constants";

/** 屏 7 / 42–44 四类录入页签。 */
export type EntryKind = "media" | "book" | "knowledge" | "travel";

export const entryTabs: Array<{ kind: EntryKind; label: string }> = [
  { kind: "media", label: "🎬 影音" },
  { kind: "book", label: "📖 书籍" },
  { kind: "knowledge", label: "🧠 知识" },
  { kind: "travel", label: "✈️ 旅行" },
];

/** .selected 页签类名：命中即 `on`。 */
export function tabClass(kind: EntryKind, current: EntryKind): string {
  return kind === current ? "t on" : "t";
}

/** 屏 7 各类录入的字段副标题（sheet-head 第二行）。 */
export function entryCaption(kind: EntryKind): string {
  return kind === "travel"
    ? "城市与景点分开记，跨年按开始日期归属～"
    : "把这一刻好好收藏起来～";
}

/** 屏 7 / 42–44 主标题（sheet-head h1）。四类一致。 */
export const entryTitle = "记一笔 ✨";

/** 评分控件：★ 高亮 rating 颗，其余用 .off 包裹。 */
export function starParts(rating: number): { filled: string; off: string } {
  const value = Math.max(0, Math.min(5, Math.round(rating)));
  return { filled: "★".repeat(value), off: "★".repeat(5 - value) };
}

/** 屏 45 关联作品行的副文案：类型 · 作者 · 已记录次数。 */
export function workPickerMeta(
  work: MediaWork,
  activityCount: number,
): string {
  const head = `${mediaTypeLabels[work.type]}${work.authorOrDirector ? ` · ${work.authorOrDirector}` : ""}`;
  return activityCount > 0 ? `${head} · 已记录 ${activityCount} 次观看` : `${head} · 尚无记录`;
}

/** 屏 45 匹配分组头。 */
export function workPickerGroupTitle(query: string): string {
  return query.trim() ? `已有作品 · 匹配「${query.trim()}」` : "已有作品";
}

/** 屏 46 观看序号副标题：`{name} · 第 {n} 次`。 */
export function activityCaption(name: string, nth: number): string {
  return `${name} · 第 ${Math.max(1, nth)} 次`;
}

/** 保存成功文案（屏 47 toast）。 */
export const SAVED_MESSAGE = "✓ 记好啦！这一刻已收藏 ✨";

/** 屏 47「即将返回」脚注。 */
export const RETURN_HINT = "即将返回列表…";

/** 书籍阅读进度展示：`第 {chapter} 章 / 共 {total} 章`，无值给占位。 */
export function bookProgress(chapter?: number, total?: number): string {
  if (!chapter || !total) return "设置阅读进度";
  return `第 ${chapter} 章 / 共 ${total} 章`;
}

/** 旅行到访类型页签选中态。 */
export function visitTypeClass(type: "city" | "place", current: "city" | "place"): string {
  return type === current ? "pill-demo on" : "pill-demo";
}

/** 作品可选图标（屏 45 行首）。 */
export function workIcon(type: MediaType): string {
  return emojiMap[type].emoji;
}
