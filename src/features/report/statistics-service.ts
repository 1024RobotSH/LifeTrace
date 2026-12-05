import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  AutomaticEventSource,
  KnowledgeResourceType,
  KnowledgeStatus,
  MediaType,
} from "../../db/models";
import { createGoalService } from "../goals/goal-service";
import { createKnowledgeService } from "../archive/knowledge-service";
import { createTravelService } from "../archive/travel-service";

export type MediaTypeDistribution = Partial<Record<MediaType, number>>;
export type RatingDistribution = Record<
  "1" | "2" | "3" | "4" | "5" | "unrated",
  number
>;

export type AnnualStatistics = {
  year: number;
  media: {
    newWorkCount: number;
    activityCount: number;
    completedCount: number;
    typeDistribution: MediaTypeDistribution;
    completedWorkTypeDistribution: MediaTypeDistribution;
    ratingDistribution: RatingDistribution;
    averageRating: number | null;
  };
  knowledge: {
    recordCount: number;
    resourceTypeDistribution: Record<
      KnowledgeResourceType | "unclassified",
      number
    >;
    domainDistribution: Record<string, number>;
    statusDistribution: Record<KnowledgeStatus, number>;
  };
  travel: {
    tripCount: number;
    travelDays: number;
    uniqueCityCount: number;
    uniquePlaceCount: number;
    uniqueHotelCount: number;
    cityVisitCount: number;
    placeVisitCount: number;
    topCompanions: Array<{ name: string; count: number }>;
  };
  events: {
    occurrenceCount: number;
    items: Array<{
      name: string;
      automatic: boolean;
      occurrenceCount: number;
      lastOccurredDate?: string;
    }>;
  };
  goals: {
    goalCount: number;
    completedCount: number;
    completionRate: number;
    exceededCount: number;
    overallProgress: number | null;
  };
};

function inYear(date: string | undefined, year: number): boolean {
  return Boolean(date) && date!.startsWith(`${year}-`);
}

function timestampInYear(timestamp: number, year: number): boolean {
  return new Date(timestamp).getFullYear() === year;
}

function chooseLatest(dates: string[]): string | undefined {
  return dates.filter(Boolean).sort((a, b) => b.localeCompare(a))[0];
}

const automaticSourceNames: Record<AutomaticEventSource, string> = {
  "last-movie": "看电影",
  "last-book-completion": "读完一本书",
  "last-knowledge-study": "专业学习",
  "last-family-trip": "旅行",
};

export function createStatisticsService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const {
    mediaWorks,
    mediaActivities,
    knowledgeRecords,
    travelRecords,
    travelVisits,
    places,
    companions,
    eventDefinitions,
    eventOccurrences,
  } = repositories;
  const knowledgeService = createKnowledgeService(database);
  const travelService = createTravelService(database);
  const goalService = createGoalService(database);

  function activityEffectiveDate(activity: {
    status: string;
    startDate?: string;
    completionDate?: string;
  }): string | undefined {
    return activity.status === "completed"
      ? activity.completionDate ?? activity.startDate
      : activity.startDate ?? activity.completionDate;
  }

  return {
    async getAnnualStatistics(year: number): Promise<AnnualStatistics> {
      const [works, activities, definitionRows, occurrences] = await Promise.all(
        [
          mediaWorks.getAll(),
          mediaActivities.getAll(),
          eventDefinitions.getAll(),
          eventOccurrences.getAll(),
        ],
      );

      // ---- 娱乐：按行为生效日期归属年份，避免跨年混入 ----
      const workById = new Map(works.map((work) => [work.id, work]));
      const yearActivities = activities.filter((activity) =>
        inYear(activityEffectiveDate(activity), year),
      );
      const newWorks = works.filter((work) =>
        timestampInYear(work.createdAt, year),
      );

      const typeDistribution: MediaTypeDistribution = {};
      for (const activity of yearActivities) {
        const type = workById.get(activity.workId)?.type;
        if (type) typeDistribution[type] = (typeDistribution[type] ?? 0) + 1;
      }

      const ratingDistribution: RatingDistribution = {
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
        unrated: 0,
      };
      let ratingTotal = 0;
      let ratedCount = 0;
      for (const activity of yearActivities) {
        if (activity.rating !== undefined) {
          // 半星按就近整数归档展示；平均值仍用原始精度。
          const bucket = String(
            Math.min(5, Math.max(1, Math.round(activity.rating))),
          ) as "1" | "2" | "3" | "4" | "5";
          ratingDistribution[bucket] += 1;
          ratingTotal += activity.rating;
          ratedCount += 1;
        } else {
          ratingDistribution.unrated += 1;
        }
      }

      const completedActivities = yearActivities.filter(
        (activity) =>
          activity.status === "completed" &&
          inYear(activity.completionDate, year),
      );
      const completedCount = completedActivities.length;
      const completedWorkTypeDistribution: MediaTypeDistribution = {};
      const completedWorkIds = new Set<string>();
      for (const activity of completedActivities) {
        if (completedWorkIds.has(activity.workId)) continue;
        completedWorkIds.add(activity.workId);
        const type = workById.get(activity.workId)?.type;
        if (type) {
          completedWorkTypeDistribution[type] =
            (completedWorkTypeDistribution[type] ?? 0) + 1;
        }
      }

      // ---- 知识与旅行：复用已测领域服务，口径一致 ----
      const [knowledgeStats, travelStats, goalSummary] = await Promise.all([
        knowledgeService.getStatistics(year),
        travelService.getStatistics(year),
        goalService.getSummary(year),
      ]);

      const companionRows = await companions.getAll();
      const companionById = new Map(
        companionRows.map((companion) => [companion.id, companion]),
      );
      const topCompanions = Object.entries(travelStats.companionCounts)
        .map(([id, count]) => ({
          name: companionById.get(id)?.name ?? "已删除的同行人",
          count,
        }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

      // ---- 关键事件：独立事件按发生记录，自动事件按来源记录实时推导 ----
      const yearOccurrences = occurrences.filter((occurrence) =>
        inYear(occurrence.occurrenceDate, year),
      );
      const enabledDefinitions = definitionRows.filter((definition) => definition.enabled);
      const movieIds = new Set(
        works.filter((work) => work.type === "movie").map((work) => work.id),
      );
      const bookIds = new Set(
        works.filter((work) => work.type === "book").map((work) => work.id),
      );

      const placeRows = await places.getAll();
      const placeById = new Map(placeRows.map((place) => [place.id, place]));
      const tripRows = await travelRecords.getAll();
      const knowledgeRows = await knowledgeRecords.getAll();
      const visitRows = await travelVisits.getAll();
      const yearTripIds = new Set(
        tripRows.filter((trip) => inYear(trip.startDate, year)).map((trip) => trip.id),
      );

      const items = await Promise.all(
        enabledDefinitions.map(async (definition) => {
          if (definition.kind === "automatic") {
            return automaticEventYearStats(
              definition.automaticSource,
              {
                year,
                activities,
                movieIds,
                bookIds,
                knowledgeRows,
                tripRows,
                yearTripIds,
                visitRows,
                placeById,
              },
            );
          }
          const defOccurrences = yearOccurrences.filter(
            (occurrence) => occurrence.eventDefinitionId === definition.id,
          );
          return {
            name: definition.name,
            automatic: false,
            occurrenceCount: defOccurrences.length,
            lastOccurredDate: chooseLatest(
              defOccurrences.map((occurrence) => occurrence.occurrenceDate),
            ),
          };
        }),
      );

      const activeItems = items.filter((item) => item.occurrenceCount > 0);
      const occurrenceCount = activeItems.reduce(
        (sum, item) => sum + item.occurrenceCount,
        0,
      );

      return {
        year,
        media: {
          newWorkCount: newWorks.length,
          activityCount: yearActivities.length,
          completedCount,
          typeDistribution,
          completedWorkTypeDistribution,
          ratingDistribution,
          averageRating: ratedCount ? ratingTotal / ratedCount : null,
        },
        knowledge: {
          recordCount: knowledgeStats.recordCount,
          resourceTypeDistribution: knowledgeStats.resourceTypeDistribution,
          domainDistribution: knowledgeStats.domainDistribution,
          statusDistribution: knowledgeStats.statusDistribution,
        },
        travel: {
          tripCount: travelStats.tripCount,
          travelDays: travelStats.travelDays,
          uniqueCityCount: travelStats.uniqueCityCount,
          uniquePlaceCount: travelStats.uniquePlaceCount,
          uniqueHotelCount: travelStats.uniqueHotelCount,
          cityVisitCount: travelStats.cityVisitCount,
          placeVisitCount: travelStats.placeVisitCount,
          topCompanions: topCompanions.slice(0, 5),
        },
        events: { occurrenceCount, items: activeItems },
        goals: {
          goalCount: goalSummary.goalCount,
          completedCount: goalSummary.completedCount,
          completionRate: goalSummary.goalCount
            ? goalSummary.completedCount / goalSummary.goalCount
            : 0,
          exceededCount: goalSummary.exceededCount,
          overallProgress: goalSummary.overallProgress,
        },
      };
    },
  };
}

type AutomaticContext = {
  year: number;
  activities: Array<{
    workId: string;
    status: string;
    startDate?: string;
    completionDate?: string;
  }>;
  movieIds: Set<string>;
  bookIds: Set<string>;
  knowledgeRows: Array<{ studyDate: string }>;
  tripRows: Array<{
    id: string;
    startDate: string;
    endDate: string;
    companionIds: string[];
  }>;
  yearTripIds: Set<string>;
  visitRows: Array<{ travelId: string; visitType: string; cityId?: string; placeId?: string; visitDate: string }>;
  placeById: Map<string, { cityId: string }>;
};

function automaticEventYearStats(
  source: AutomaticEventSource,
  ctx: AutomaticContext,
): AnnualStatistics["events"]["items"][number] {
  const name = automaticSourceNames[source];
  switch (source) {
    case "last-movie": {
      const rows = ctx.activities.filter(
        (activity) =>
          ctx.movieIds.has(activity.workId) &&
          activity.status === "completed" &&
          inYear(activity.completionDate ?? activity.startDate, ctx.year),
      );
      return {
        name,
        automatic: true,
        occurrenceCount: rows.length,
        lastOccurredDate: chooseLatest(
          rows.map((row) => row.completionDate ?? row.startDate).filter(
            (date): date is string => Boolean(date),
          ),
        ),
      };
    }
    case "last-book-completion": {
      const rows = ctx.activities.filter(
        (activity) =>
          ctx.bookIds.has(activity.workId) &&
          activity.status === "completed" &&
          inYear(activity.completionDate, ctx.year),
      );
      return {
        name,
        automatic: true,
        occurrenceCount: rows.length,
        lastOccurredDate: chooseLatest(
          rows.map((row) => row.completionDate).filter(
            (date): date is string => Boolean(date),
          ),
        ),
      };
    }
    case "last-knowledge-study": {
      const rows = ctx.knowledgeRows.filter((row) =>
        inYear(row.studyDate, ctx.year),
      );
      return {
        name,
        automatic: true,
        occurrenceCount: rows.length,
        lastOccurredDate: chooseLatest(rows.map((row) => row.studyDate)),
      };
    }
    case "last-family-trip": {
      const rows = ctx.tripRows.filter((trip) => ctx.yearTripIds.has(trip.id));
      return {
        name,
        automatic: true,
        occurrenceCount: rows.length,
        lastOccurredDate: chooseLatest(rows.map((row) => row.endDate)),
      };
    }
  }
}
