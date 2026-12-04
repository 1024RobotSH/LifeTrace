import type {
  KnowledgeRecord,
  MediaActivity,
  MediaWork,
} from "../../db/models";
import {
  domainVisual,
  knowledgeStatusLabels,
  mediaStatusLabels,
  mediaTypeLabels,
} from "./archive-constants";

export type BadgeTone = "mint" | "lemon" | "orange" | "blue" | "coral";
export type DetailBadge = { label: string; tone: BadgeTone };

const BADGE_TONES: BadgeTone[] = ["mint", "lemon", "orange", "blue", "coral"];

function asBadgeTone(value: string): BadgeTone {
  return BADGE_TONES.includes(value as BadgeTone)
    ? (value as BadgeTone)
    : "blue";
}

const MEDIA_TONE: Record<MediaActivity["status"], BadgeTone> = {
  planned: "lemon",
  "in-progress": "blue",
  completed: "mint",
  paused: "lemon",
  abandoned: "coral",
};

const KNOWLEDGE_TONE: Record<KnowledgeRecord["status"], BadgeTone> = {
  planned: "lemon",
  "in-progress": "blue",
  mastered: "mint",
  review: "orange",
};

function dotDate(localDate?: string): string {
  return localDate ? localDate.replaceAll("-", ".") : "未设置日期";
}

/** 评分星串：整星用 ⭐，半星补 ½（如 4.5 → ⭐⭐⭐⭐½）。 */
function ratingStars(rating?: number): string {
  if (!rating) return "";
  const full = Math.floor(rating);
  return "⭐".repeat(full) + (rating % 1 ? "½" : "");
}

function splitLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 屏 8 · 作品详情的展示口径：作品本体 + 该作品的全部行为记录。 */
export type WorkTimelineItem = {
  id: string;
  date: string;
  statusLabel: string;
  stars: string;
  review?: string;
  progress?: string;
  attachmentIds: string[];
};

export type WorkDetail = {
  subtitle: string;
  badges: DetailBadge[];
  timeline: WorkTimelineItem[];
  watchCount: number;
  workCount: number;
  note: string;
};

export function buildWorkDetail({
  work,
  works,
  activities,
  tagNames,
}: {
  work: MediaWork;
  works: MediaWork[];
  activities: MediaActivity[];
  tagNames: Record<string, string>;
}): WorkDetail {
  const own = activities
    .filter((activity) => activity.workId === work.id)
    .sort((a, b) =>
      (b.completionDate ?? b.startDate ?? "").localeCompare(
        a.completionDate ?? a.startDate ?? "",
      ),
    );
  const latest = own[0];
  const rated = own.find((activity) => activity.rating);
  const tags = (work.tagIds ?? [])
    .map((id) => tagNames[id])
    .filter((name): name is string => Boolean(name));

  const subtitle = [
    mediaTypeLabels[work.type],
    work.genre,
    work.authorOrDirector,
    work.year ? String(work.year) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  const badges: DetailBadge[] = [
    {
      label: latest
        ? `${latest.status === "completed" ? "✅ " : ""}${mediaStatusLabels[latest.status]}`
        : "暂无记录",
      tone: latest ? MEDIA_TONE[latest.status] : "blue",
    },
    {
      label: rated?.rating ? `⭐ ${rated.rating.toFixed(1)}` : "⭐ 未评分",
      tone: "lemon",
    },
    {
      label: tags.length ? `🏷️ ${tags.slice(0, 2).join(" / ")}` : "🏷️ 未分类",
      tone: "orange",
    },
  ];

  const timeline: WorkTimelineItem[] = own.map((activity) => ({
    id: activity.id,
    date: dotDate(activity.completionDate ?? activity.startDate),
    statusLabel: mediaStatusLabels[activity.status],
    stars: ratingStars(activity.rating),
    review: activity.review,
    progress: activity.progress,
    attachmentIds: activity.attachmentIds ?? [],
  }));

  const workCount = works.filter(
    (item) => item.name === work.name && item.type === work.type,
  ).length;

  return {
    subtitle,
    badges,
    timeline,
    watchCount: own.length,
    workCount,
    note: `作品数 ${workCount} · 观看 ${own.length} 次 · 同一作品多次观看不重复建档 🔗`,
  };
}

/** 屏 16 · 知识详情的展示口径：同标题归为一个知识点，累计时长与次数。 */
export type NoteSection = { heading: string; paragraphs: string[] };

export type KnowledgeDetail = {
  badges: DetailBadge[];
  studyCount: number;
  notes: NoteSection[];
  meta: string[];
  attachmentIds: string[];
};

export function buildKnowledgeDetail({
  record,
  records,
}: {
  record: KnowledgeRecord;
  records: KnowledgeRecord[];
}): KnowledgeDetail {
  const group = records.filter((item) => item.title === record.title);
  const visual = domainVisual(record.domain);

  const badges: DetailBadge[] = [
    {
      label: `${visual.icon} ${record.domain ?? "未分类"}`,
      tone: asBadgeTone(visual.tone),
    },
    {
      label: knowledgeStatusLabels[record.status],
      tone: KNOWLEDGE_TONE[record.status],
    },
    ...(record.author
      ? [{ label: `✍️ ${record.author}`, tone: "blue" as BadgeTone }]
      : []),
    ...(record.platform
      ? [{ label: `📺 ${record.platform}`, tone: "lemon" as BadgeTone }]
      : []),
  ];

  const notes: NoteSection[] = [];
  if (record.corePoints?.trim())
    notes.push({
      heading: "核心要点",
      paragraphs: splitLines(record.corePoints),
    });
  if (record.review?.trim())
    notes.push({ heading: "一句话点评", paragraphs: [record.review.trim()] });
  if (record.personalUnderstanding?.trim())
    notes.push({
      heading: "个人理解",
      paragraphs: splitLines(record.personalUnderstanding),
    });
  if (record.source?.trim())
    notes.push({ heading: "资料来源", paragraphs: [record.source.trim()] });

  const meta = [
    `完成日期 ${record.studyDate}`,

    record.author ? `作者 ${record.author}` : "",
    record.platform ? `平台 ${record.platform}` : "",
    record.reviewDate ? `复习日期 ${record.reviewDate}` : "",
    record.resourceUrl ? `资料链接 ${record.resourceUrl}` : "",
  ].filter(Boolean);

  return {
    badges,
    studyCount: group.length,
    notes,
    meta,
    attachmentIds: record.attachmentIds ?? [],
  };
}
