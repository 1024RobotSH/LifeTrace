import type { EmojiKey } from "../../emotion";
import {
  differenceInLocalDays,
  formatLocalDate,
  parseLocalDate,
} from "../../utils/date";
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
  "last-movie": "按全部娱乐类型的完成日期；缺少完成日期时使用开始日期，不含书籍",
  "last-book-completion": "按书籍行为完成日期",
  "last-knowledge-study": "按知识记录学习日期",
  "last-family-trip": "按所有旅行记录的结束日期，无需指定同行人",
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

/** "2026-11-08" → "2026.11.08"（时间轴日期）；非法/空值返回空串 */
export function formatDottedDate(date?: string): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  return date.replaceAll("-", ".");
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

export type HomeEventPresentation = {
  lastLine: string;
  nextLine: string;
  completeLabel: "今天完成" | "今天已完成";
  completeDisabled: boolean;
  disabledReason: string;
};

function shiftLocalDate(date: string, days: number): string {
  const shifted = parseLocalDate(date);
  shifted.setDate(shifted.getDate() + days);
  return formatLocalDate(shifted);
}

/** 总览快速打卡：当天不可重复；有周期时到提醒日恢复，无周期时次日恢复。 */
export function buildHomeEventPresentation(
  event: CadenceEvent,
  today: string,
): HomeEventPresentation {
  const last = event.lastOccurredDate;
  const days = last
    ? Math.max(0, event.daysSince ?? differenceInLocalDays(last, today))
    : 0;
  const lastLine = last
    ? `上次 ${formatMonthDay(last)} · 距今 ${days} 天`
    : "还没有记录";
  const nextLine =
    !event.isAutomatic && last
      ? event.dueDate
        ? `下次 ${formatMonthDay(event.dueDate)}`
        : "下次 未设周期"
      : "";

  const reminderDate = event.dueDate
    ? shiftLocalDate(
        event.dueDate,
        -(event.definition.reminderThresholdDays ?? 0),
      )
    : undefined;
  const completedToday = last === today;
  const waitingForReminder =
    !completedToday &&
    Boolean(reminderDate) &&
    differenceInLocalDays(today, reminderDate!) > 0;
  const disabledReason = completedToday
    ? event.definition.period
      ? "今天已记录，到下一次提醒日可再次完成"
      : "今天已记录，明天可再次完成"
    : waitingForReminder
      ? `到 ${formatMonthDay(reminderDate)} 可再次完成`
      : "";

  return {
    lastLine,
    nextLine,
    completeLabel: completedToday ? "今天已完成" : "今天完成",
    completeDisabled: completedToday || waitingForReminder,
    disabledReason,
  };
}

export type OccurrenceStats = {
  year: string;
  yearCount: number;
  monthCount: number;
  totalCount: number;
};

/** 按发生日期汇总详情统计，与历史记录的增删改保持一致。 */
export function buildOccurrenceStats(
  occurrences: Array<{ occurrenceDate: string }>,
  today: string,
): OccurrenceStats {
  const year = today.slice(0, 4);
  const month = today.slice(0, 7);
  return {
    year,
    yearCount: occurrences.filter((item) =>
      item.occurrenceDate.startsWith(year),
    ).length,
    monthCount: occurrences.filter((item) =>
      item.occurrenceDate.startsWith(month),
    ).length,
    totalCount: occurrences.length,
  };
}

export type EventChip = { label: string; tone: "coral" | "lemon" };

/** 状态 chip：逾期 → coral，即将到期 → lemon（DESIGN §2.2 唯一配对） */
export function buildEventChips(
  event: CadenceEvent,
  { showOverdue = true }: { showOverdue?: boolean } = {},
): EventChip[] {
  if (event.reminder.kind === "overdue") {
    return showOverdue
      ? [{ label: `已逾期 ${event.reminder.overdueDays} 天`, tone: "coral" }]
      : [];
  }
  if (event.reminder.kind === "due-soon") {
    return [{ label: "即将到期", tone: "lemon" }];
  }
  return [];
}

/** 屏 19 Hero 文案（DESIGN §7.2 #8 结构 / UI 稿屏 19 口径） */
export type EventHero = {
  /** 左上标签 */
  label: string;
  /** 大数字：「23」/「今天」/「还没有记录」 */
  value: string;
  /** 大数字后缀：「天前」；「今天」与空态为空串 */
  unit: string;
  /** 左下：「11月8日 · 共 12 次」 */
  footLeft: string;
  /** 右下：「每 30 天 · 还有 7 天」；自动事件与无周期事件为空串 */
  footRight: string;
  /** 自动事件的数据来源口径；独立事件为空串 */
  note: string;
};

/**
 * 屏 19 Hero：把「上次发生 / 距今天数 / 次数 / 周期 / 提醒」压成一份文案模型。
 * - 自动事件不给周期文案（周期对自动事件无意义，D-②）
 * - 逾期与即将到期只在独立事件且设有周期时出现
 */
export function buildEventHero(event: CadenceEvent, today: string): EventHero {
  const note = event.isAutomatic
    ? (automaticLabels[event.definition.automaticSource ?? ""] ?? "")
    : "";
  const last = event.lastOccurredDate;
  if (!last) {
    return {
      label: "📅 上次发生",
      value: "还没有记录",
      unit: "",
      footLeft: "",
      footRight: "",
      note,
    };
  }

  const days = event.daysSince ?? differenceInLocalDays(last, today);
  let footRight = "";
  if (!event.isAutomatic && event.definition.period) {
    footRight = formatPeriod(event.definition.period);
    if (event.reminder.kind === "overdue") {
      footRight += ` · 逾期 ${event.reminder.overdueDays} 天`;
    } else if (event.reminder.kind === "due-soon") {
      footRight += ` · 还有 ${event.reminder.daysUntilDue} 天`;
    }
  }

  return {
    label: "📅 上次发生",
    value: days <= 0 ? "今天" : String(days),
    unit: days <= 0 ? "" : "天前",
    footLeft: `${formatMonthDay(last)} · 共 ${event.occurrenceCount} 次`,
    footRight,
    note,
  };
}

/** 屏 19 时间轴节点文案 */
export type TimelineItem = {
  id: string;
  /** 「2026.11.08 · 洗车」 */
  title: string;
  /** 「距今 23 天 · 常规保养 · 同行 小林 · 2 张照片」 */
  meta: string;
  /** 需要渲染缩略图的附件 id（空数组表示只有文字） */
  attachmentIds: string[];
};

/**
 * 屏 19 时间轴：只做文案拼装，排序沿用服务层（日期倒序）。
 * 0 天说「今天」，避免出现「距今 0 天」。
 */
export function buildTimeline(
  occurrences: Array<{
    id: string;
    occurrenceDate: string;
    notes?: string;
    attachmentIds: string[];
    companionIds: string[];
  }>,
  options: {
    name: string;
    today: string;
    companionNames: Record<string, string>;
  },
): TimelineItem[] {
  return occurrences.map((occurrence) => {
    const days = Math.max(
      0,
      differenceInLocalDays(occurrence.occurrenceDate, options.today),
    );
    const parts = [days === 0 ? "今天" : `距今 ${days} 天`];
    if (occurrence.notes) parts.push(occurrence.notes);
    const names = occurrence.companionIds
      .map((id) => options.companionNames[id])
      .filter((name): name is string => Boolean(name));
    if (names.length) parts.push(`同行 ${names.join("、")}`);
    if (occurrence.attachmentIds.length) {
      parts.push(`${occurrence.attachmentIds.length} 张照片`);
    }
    return {
      id: occurrence.id,
      title: `${formatDottedDate(occurrence.occurrenceDate)} · ${options.name}`,
      meta: parts.join(" · "),
      attachmentIds: occurrence.attachmentIds,
    };
  });
}
