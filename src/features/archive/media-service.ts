import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  MediaActivity,
  MediaStatus,
  MediaType,
  MediaWork,
} from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import {
  requireNonEmptyString,
  validateLocalDate,
  validateNonNegativeNumber,
  validateRating,
} from "../../utils/validation";

const allowedTransitions: Record<MediaStatus, readonly MediaStatus[]> = {
  planned: ["in-progress", "completed", "abandoned"],
  "in-progress": ["completed", "paused", "abandoned"],
  paused: ["in-progress", "abandoned"],
  completed: ["in-progress", "abandoned"],
  abandoned: ["planned", "in-progress"],
};

export type MediaWorkDraft = Pick<MediaWork, "name" | "type"> &
  Partial<
    Pick<
      MediaWork,
      | "genre"
      | "authorOrDirector"
      | "year"
      | "coverAttachmentId"
      | "description"
      | "tagIds"
    >
  >;

export type MediaActivityDraft = Pick<MediaActivity, "workId" | "status"> &
  Partial<
    Pick<
      MediaActivity,
      | "startDate"
      | "completionDate"
      | "rating"
      | "review"
      | "progress"
      | "timeSpentMinutes"
      | "attachmentIds"
    >
  >;

export type MediaStatistics = {
  workCount: number;
  activityCount: number;
  completedCount: number;
  annualCompletedCount: number;
  ratingDistribution: Record<"1" | "2" | "3" | "4" | "5" | "unrated", number>;
  averageRating: number | null;
};

export type DuplicateWorkResult = {
  kind: "duplicate";
  existing: MediaWork;
};

export type CreatedWorkResult = {
  kind: "created";
  work: MediaWork;
};

export function canTransitionMediaStatus(
  current: MediaStatus,
  next: MediaStatus,
): boolean {
  return allowedTransitions[current].includes(next);
}

export function parseMediaProgress(
  progress: string | undefined,
  mediaType: MediaType,
): number | undefined {
  if (!progress?.trim()) return undefined;

  const percentMatch = /^(\d+(?:\.\d+)?)\s*%$/.exec(progress.trim());
  if (mediaType === "movie") {
    throw new RangeError("电影行为不使用进度字段。");
  }

  if (percentMatch) {
    const percent = Number(percentMatch[1]);
    if (percent < 0 || percent > 100)
      throw new RangeError("进度百分比需在 0 到 100 之间。");
    return percent;
  }

  const match = /^(已看|已读)\s*(\d+)\s*\/\s*共\s*(\d+)\s*(集|页)$/.exec(
    progress.trim(),
  );
  if (!match)
    throw new RangeError("进度格式应为 X% 或“已看/已读 X / 共 Y 集/页”。");

  const [, label, currentText, totalText, unit] = match;
  const isBook = mediaType === "book";
  if (
    (isBook && (label !== "已读" || unit !== "页")) ||
    (!isBook && (label !== "已看" || unit !== "集"))
  ) {
    throw new RangeError(
      isBook
        ? "书籍进度应使用“已读 X / 共 Y 页”。"
        : "娱乐进度应使用“已看 X / 共 Y 集”。",
    );
  }

  const current = Number(currentText);
  const total = Number(totalText);
  if (total < 1 || current > total)
    throw new RangeError("进度总量需大于 0，且当前进度不能超过总量。");
  return (current / total) * 100;
}

export function createMediaService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const { mediaActivities, mediaWorks } = repositories;

  function validateActivityDraft(
    draft: MediaActivityDraft,
    type: MediaType,
  ): void {
    if (draft.startDate) validateLocalDate(draft.startDate, "startDate");
    if (draft.completionDate)
      validateLocalDate(draft.completionDate, "completionDate");
    if (
      draft.startDate &&
      draft.completionDate &&
      draft.completionDate < draft.startDate
    ) {
      throw new RangeError("完成日期不能早于开始日期。");
    }
    if (draft.rating !== undefined) validateRating(draft.rating);
    if (draft.timeSpentMinutes !== undefined) {
      validateNonNegativeNumber(draft.timeSpentMinutes, "timeSpentMinutes");
    }
    parseMediaProgress(draft.progress, type);
  }

  return {
    async listWorks(options: { query?: string; type?: MediaType } = {}) {
      const query = options.query?.trim().toLocaleLowerCase();
      return (await mediaWorks.getAll())
        .filter((work) => !options.type || work.type === options.type)
        .filter(
          (work) => !query || work.name.toLocaleLowerCase().includes(query),
        )
        .sort(
          (a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name),
        );
    },

    async listActivities(workId?: string) {
      const activities = workId
        ? await mediaActivities.findBy("workId", workId)
        : await mediaActivities.getAll();
      return activities.sort((a, b) =>
        (b.completionDate ?? b.startDate ?? "").localeCompare(
          a.completionDate ?? a.startDate ?? "",
        ),
      );
    },

    async getWorkWithActivities(workId: string) {
      const work = await mediaWorks.getById(workId);
      if (!work) return undefined;
      return { work, activities: await this.listActivities(workId) };
    },

    async createWork(
      draft: MediaWorkDraft,
      allowDuplicate = false,
    ): Promise<DuplicateWorkResult | CreatedWorkResult> {
      const name = requireNonEmptyString(draft.name, "name");
      const existing = (await mediaWorks.getAll()).find(
        (work) => work.name === name && work.type === draft.type,
      );
      if (existing && !allowDuplicate) return { kind: "duplicate", existing };

      const work = await mediaWorks.create({
        ...draft,
        name,
        tagIds: draft.tagIds ?? [],
      });
      return { kind: "created", work };
    },

    async updateWork(
      id: string,
      changes: Partial<MediaWorkDraft>,
    ): Promise<boolean> {
      const current = await mediaWorks.getById(id);
      if (!current) return false;
      const name =
        changes.name === undefined
          ? current.name
          : requireNonEmptyString(changes.name, "name");
      const type = changes.type ?? current.type;
      const duplicate = (await mediaWorks.getAll()).find(
        (work) => work.id !== id && work.name === name && work.type === type,
      );
      if (duplicate)
        throw new Error("已有同名同类型作品，请确认是否需要另建作品。");
      return mediaWorks.update(id, { ...changes, name });
    },

    async deleteWork(id: string): Promise<boolean> {
      return database.transaction(
        "rw",
        database.mediaWorks,
        database.mediaActivities,
        async () => {
          const work = await mediaWorks.getById(id);
          if (!work) return false;
          const activities = await mediaActivities.findBy("workId", id);
          for (const activity of activities)
            await mediaActivities.softDelete(activity.id);
          return mediaWorks.softDelete(id);
        },
      );
    },

    async createActivity(draft: MediaActivityDraft): Promise<MediaActivity> {
      const work = await mediaWorks.getById(draft.workId);
      if (!work) throw new Error("关联作品不存在或已删除。");
      const completionDate =
        draft.completionDate ??
        (draft.status === "completed" ? formatLocalDate() : undefined);
      const validatedDraft = { ...draft, completionDate };
      validateActivityDraft(validatedDraft, work.type);
      return mediaActivities.create({
        ...validatedDraft,
        attachmentIds: draft.attachmentIds ?? [],
      });
    },

    async updateActivity(
      id: string,
      changes: Partial<MediaActivityDraft>,
    ): Promise<boolean> {
      const current = await mediaActivities.getById(id);
      if (!current) return false;
      const workId = changes.workId ?? current.workId;
      const work = await mediaWorks.getById(workId);
      if (!work) throw new Error("关联作品不存在或已删除。");

      if (changes.status && changes.status !== current.status) {
        if (!canTransitionMediaStatus(current.status, changes.status)) {
          throw new Error(
            `不允许从“${current.status}”转换为“${changes.status}”。`,
          );
        }
      }

      const activityChanges = { ...changes };
      if (
        changes.status === "completed" &&
        !changes.completionDate &&
        !current.completionDate
      ) {
        activityChanges.completionDate = formatLocalDate();
      } else if (
        changes.status &&
        changes.status !== "completed" &&
        current.status === "completed" &&
        changes.completionDate === undefined
      ) {
        activityChanges.completionDate = undefined;
      }

      validateActivityDraft({ ...current, ...activityChanges }, work.type);
      return mediaActivities.update(id, activityChanges);
    },

    async transitionActivity(
      id: string,
      nextStatus: MediaStatus,
    ): Promise<boolean> {
      const current = await mediaActivities.getById(id);
      if (!current) return false;
      if (!canTransitionMediaStatus(current.status, nextStatus)) {
        throw new Error(`不允许从“${current.status}”转换为“${nextStatus}”。`);
      }
      const changes: Partial<MediaActivity> = { status: nextStatus };
      if (nextStatus === "completed" && !current.completionDate) {
        changes.completionDate = formatLocalDate();
      } else if (current.status === "completed" && nextStatus !== "completed") {
        changes.completionDate = undefined;
      }
      return mediaActivities.update(id, changes);
    },

    async deleteActivity(id: string): Promise<boolean> {
      return mediaActivities.softDelete(id);
    },

    async getStatistics(year: number): Promise<MediaStatistics> {
      const [works, activities] = await Promise.all([
        mediaWorks.getAll(),
        mediaActivities.getAll(),
      ]);
      const rated = activities.filter(
        (activity): activity is MediaActivity & { rating: number } =>
          activity.rating !== undefined,
      );
      const ratingDistribution: MediaStatistics["ratingDistribution"] = {
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
        unrated: activities.length - rated.length,
      };
      rated.forEach((activity) => {
        // 半星按就近整数归档展示；平均值仍用原始精度。
        const bucket = String(
          Math.min(5, Math.max(1, Math.round(activity.rating))),
        ) as "1" | "2" | "3" | "4" | "5";
        ratingDistribution[bucket] += 1;
      });
      const completed = activities.filter(
        (activity) => activity.status === "completed",
      );
      const annualCompleted = completed.filter((activity) =>
        activity.completionDate?.startsWith(`${year}-`),
      );
      const ratingTotal = rated.reduce(
        (sum, activity) => sum + activity.rating,
        0,
      );

      return {
        workCount: works.length,
        activityCount: activities.length,
        completedCount: completed.length,
        annualCompletedCount: annualCompleted.length,
        ratingDistribution,
        averageRating: rated.length ? ratingTotal / rated.length : null,
      };
    },

    isProgressComplete(progress: string | undefined, type: MediaType): boolean {
      return parseMediaProgress(progress, type) === 100;
    },
  };
}
