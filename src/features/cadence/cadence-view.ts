import type { EmojiKey } from "../../emotion";
import { differenceInLocalDays } from "../../utils/date";
import type { CadenceEvent } from "./cadence-service";

/** 屏 18/20 可选图标：与数据层 `createDefinition` 的 emojiMap 校验一致 */
export const iconChoices: EmojiKey[] = [
  "carWash",
  "checkup",
  "camping",
  "maintenance",
  "travel",
  "book",
  "movie",
  "knowledge",
  "success",
];

/** 自动事件口径说明（屏 19 副文案） */
export const automaticLabels: Record<string, string> = {
  "last-movie": "按电影完成日期；缺少完成日期时使用开始日期",
  "last-book-completion": "按书籍行为完成日期",
  "last-knowledge-study": "按知识记录学习日期",
  "last-family-trip": "按包含指定成员的旅行结束日期",
};

/** 图标浅底五档：只为换色，不承载业务语义（DESIGN §7.2 #42 同底同字） */
export type IconTone = "orange" | "mint" | "blue" | "lemon" | "coral" | "neutral";

const toneByIcon: Partial<Record<EmojiKey, IconTone>> = {
  movie: "orange",
  tv: "orange",
  variety: "orange",
  documentary: "orange",
  book: "mint",
  knowledge: "mint",
  robot: "mint",
  success: "mint",
  travel: "blue",
  carWash: "blue",
  city: "blue",
  place: "blue",
  camping: "lemon",
  checkup: "coral",
  rating: "coral",
  maintenance: "neutral",
};

export function iconTone(iconKey: string): IconTone {
  return toneByIcon[iconKey as EmojiKey] ?? "neutral";
}

/** "2026-11-08" → "11月8日"；非法/空值返回空串 */
export function formatMonthDay(date?: string): string {
  if (!date) return "";
  const [, month, day] = date.split("-");
  const monthNumber = Number(month);
  const dayNumber = Number(day);
  if (!monthNumber || !dayNumber) return "";
  return `${monthNumber}月${dayNumber}日`;
}

const periodUnitLabels: Record<string, string> = {
  days: "天",
  months: "个月",
  year: "年",
};

/** { unit: "days", value: 30 } → "每 30 天" */
export function formatPeriod(period?: {
  unit: string;
  value: number;
}): string {
  if (!period) return "";
  return `每 ${period.value} ${periodUnitLabels[period.unit] ?? "天"}`;
}

/** 距今文案：0 天说「今天」，避免出现「0 天前」 */
export function relativeDays(days: number): string {
  return days <= 0 ? "今天" : `${days} 天前`;
}

/**
 * 屏 3 行副文案。
 * - 无记录：「还没有记录」
 * - 自动事件：「上次 11月30日 · 距今 1 天」（事件源是档案日期）
 * - 独立事件有周期：「23 天前 · 每 30 天」
 * - 独立事件无周期：「23 天前 · 共 12 次」
 */
export function buildEventMeta(event: CadenceEvent, today: string): string {
  const last = event.lastOccurredDate;
  if (!last) return "还没有记录";
  const days = event.daysSince ?? differenceInLocalDays(last, today);
  if (event.isAutomatic) {
    return `上次 ${formatMonthDay(last)} · ${days <= 0 ? "今天" : `距今 ${days} 天`}`;
  }
  const tail = event.definition.period
    ? formatPeriod(event.definition.period)
    : `共 ${event.occurrenceCount} 次`;
  return `${relativeDays(days)} · ${tail}`;
}

export type EventChip = { label: string; tone: "coral" | "lemon" };

/** 状态 chip：逾期 → coral，即将到期 → lemon（DESIGN §2.2 唯一配对） */
export function buildEventChips(event: CadenceEvent): EventChip[] {
  if (event.reminder.kind === "overdue") {
    return [{ label: `已逾期 ${event.reminder.overdueDays} 天`, tone: "coral" }];
  }
  if (event.reminder.kind === "due-soon") {
    return [{ label: "即将到期", tone: "lemon" }];
  }
  return [];
}
