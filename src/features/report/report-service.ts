import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  AnnualReflection,
  AnnualReportSnapshot,
  EntityBase,
} from "../../db/models";
import { createStatisticsService, type AnnualStatistics } from "./statistics-service";

export type ReflectionFields = Omit<AnnualReflection, keyof EntityBase>;

type ReflectionTextField = Exclude<keyof ReflectionFields, "year">;

const REFLECTION_FIELDS: ReflectionTextField[] = [
  "proudOf",
  "biggestGain",
  "regrets",
  "memorableExperience",
  "messageToLovedOnes",
  "nextYearExpectations",
];

export type ReflectionFieldMeta = {
  key: ReflectionTextField;
  label: string;
  emoji: string;
  placeholder: string;
};

export const REFLECTION_FIELD_META: ReflectionFieldMeta[] = [
  { key: "proudOf", label: "今年最值得骄傲的事情", emoji: "🏆", placeholder: "这一年你为自己感到骄傲的是…" },
  { key: "biggestGain", label: "今年最大的收获", emoji: "🌱", placeholder: "你收获了什么，无论是技能、认知还是关系…" },
  { key: "regrets", label: "今年的遗憾", emoji: "🍂", placeholder: "如果重来，你想做得不一样的是…" },
  { key: "memorableExperience", label: "最难忘的经历", emoji: "✨", placeholder: "那一刻你现在想起来还会笑…" },
  { key: "messageToLovedOnes", label: "对家人或朋友想说的话", emoji: "💌", placeholder: "有些话，趁现在写下来吧…" },
  { key: "nextYearExpectations", label: "下一年的期待", emoji: "🎊", placeholder: "你想对下一年的自己说…" },
];

function normalizeText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function toSnapshotReflection(reflection: AnnualReflection): Omit<AnnualReflection, "id" | "createdAt" | "updatedAt" | "deletedAt"> {
  return {
    year: reflection.year,
    proudOf: reflection.proudOf,
    biggestGain: reflection.biggestGain,
    regrets: reflection.regrets,
    memorableExperience: reflection.memorableExperience,
    messageToLovedOnes: reflection.messageToLovedOnes,
    nextYearExpectations: reflection.nextYearExpectations,
  };
}

export function buildReportMarkdown(
  year: number,
  stats: AnnualStatistics,
  reflection: ReflectionFields | undefined,
  generatedAt: number,
): string {
  const lines: string[] = [];
  const generated = new Date(generatedAt);
  lines.push(`# ${year} 年度生活报告 · 时迹 LifeTrace`);
  lines.push("");
  lines.push(`> 生成时间：${generated.getFullYear()}-${String(generated.getMonth() + 1).padStart(2, "0")}-${String(generated.getDate()).padStart(2, "0")}`);
  lines.push("");

  // 娱乐
  const media = stats.media;
  const ratingText =
    media.averageRating === null
      ? "暂无评分"
      : `平均 ${media.averageRating.toFixed(1)} 分`;
  const typeParts = Object.entries(media.typeDistribution)
    .map(([type, count]) => `${mediaTypeLabel(type)} ${count}`)
    .join(" / ");
  lines.push("## 🎬 娱乐");
  lines.push(`- 新增作品：${media.newWorkCount} 部`);
  lines.push(`- 行为记录：${media.activityCount} 条`);
  lines.push(`- 已完成：${media.completedCount} 条`);
  lines.push(`- 类型分布：${typeParts || "无"}`);
  lines.push(
    `- 评分概况：${ratingText}（1★ ${media.ratingDistribution["1"]} · 2★ ${media.ratingDistribution["2"]} · 3★ ${media.ratingDistribution["3"]} · 4★ ${media.ratingDistribution["4"]} · 5★ ${media.ratingDistribution["5"]} · 未评分 ${media.ratingDistribution.unrated}）`,
  );
  lines.push("");

  // 知识
  const knowledge = stats.knowledge;
  const domainParts = Object.entries(knowledge.domainDistribution)
    .map(([domain, count]) => `${domain} ${count}`)
    .join(" / ");
  const statusParts = Object.entries(knowledge.statusDistribution)
    .map(([status, count]) => `${knowledgeStatusLabel(status)} ${count}`)
    .join(" / ");
  lines.push("## 📖 阅读");
  lines.push(`- 新增记录：${knowledge.recordCount} 条`);
  lines.push(`- 书籍：${media.typeDistribution.book ?? 0} 本`);
  lines.push(`- 领域分布：${domainParts || "无"}`);
  lines.push(`- 状态分布：${statusParts || "无"}`);
  lines.push("");

  // 旅行
  const travel = stats.travel;
  const companionParts = travel.topCompanions
    .map((item) => `${item.name} ${item.count} 次`)
    .join(" / ");
  lines.push("## ✈️ 旅行");
  lines.push(`- 旅行次数：${travel.tripCount} 次`);
  lines.push(`- 旅行天数：${travel.travelDays} 天`);
  lines.push(`- 到访城市：${travel.uniqueCityCount} 个，景点：${travel.uniquePlaceCount} 个`);
  lines.push(`- 城市到访：${travel.cityVisitCount} 次，景点到访：${travel.placeVisitCount} 次`);
  lines.push(`- 同行人：${companionParts || "无"}`);
  lines.push("");

  // 关键事件
  const events = stats.events;
  lines.push("## ⏰ 关键事件");
  lines.push(`- 发生次数：${events.occurrenceCount} 次`);
  if (events.items.length) {
    for (const item of events.items) {
      const suffix = item.automatic ? "（自动）" : "";
      const last = item.lastOccurredDate ? `，最近 ${item.lastOccurredDate}` : "";
      lines.push(`- ${item.name}${suffix}：${item.occurrenceCount} 次${last}`);
    }
  } else {
    lines.push("- 这一年还没有记录关键事件。");
  }
  lines.push("");

  // 年度目标
  const goals = stats.goals;
  const progressText =
    goals.overallProgress === null
      ? "暂无目标"
      : `${Math.round(goals.overallProgress * 100)}%`;
  lines.push("## 🎯 年度目标");
  lines.push(`- 目标总数：${goals.goalCount} 个`);
  lines.push(`- 已完成：${goals.completedCount} 个，完成率 ${Math.round(goals.completionRate * 100)}%`);
  lines.push(`- 超额完成：${goals.exceededCount} 个`);
  lines.push(`- 整体进度：${progressText}`);
  lines.push("");

  // 手动总结
  lines.push("## ✍️ 我的年度总结");
  if (!reflection || REFLECTION_FIELD_META.every((meta) => !reflection[meta.key])) {
    lines.push("还没有填写年度总结，去写下这一年的故事吧 ✍️💛");
  } else {
    for (const meta of REFLECTION_FIELD_META) {
      const value = reflection[meta.key];
      lines.push(`### ${meta.emoji} ${meta.label}`);
      lines.push(value || "（未填写）");
      lines.push("");
    }
  }

  return lines.join("\n");
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .split("\n")
    .map((line) => {
      let next = line;
      // 去掉标题、列表、引用前缀
      next = next.replace(/^(#{1,6})\s+/, "");
      next = next.replace(/^\s*[-*+]\s+/, "");
      next = next.replace(/^\s*>\s?/, "");
      // 去掉水平分割线
      if (/^\s*-{3,}\s*$/.test(next)) next = "";
      // 去掉粗体/斜体标记
      next = next.replace(/\*\*(.+?)\*\*/g, "$1");
      next = next.replace(/\*(.+?)\*/g, "$1");
      // 去掉链接，保留文字
      next = next.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
      return next;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function createReportService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const { annualReflections, annualReportSnapshots } = repositories;
  const statisticsService = createStatisticsService(database);

  return {
    async getReflection(year: number): Promise<AnnualReflection | undefined> {
      const all = await annualReflections.getAll();
      return all.find((item) => item.year === year);
    },

    async saveReflection(
      year: number,
      fields: Partial<ReflectionFields>,
    ): Promise<AnnualReflection> {
      const existing = await this.getReflection(year);
      const base: ReflectionFields = existing
        ? toSnapshotReflection(existing)
        : { year };
      const normalized: ReflectionFields = { ...base, year };
      for (const key of REFLECTION_FIELDS) {
        if (key in fields) {
          normalized[key] = normalizeText(fields[key]);
        }
      }
      if (existing) {
        await annualReflections.update(existing.id, normalized);
        const updated = await annualReflections.getById(existing.id);
        if (!updated) throw new Error("年度总结保存失败，请重试。");
        return updated;
      }
      return annualReflections.create(normalized);
    },

    async createSnapshot(year: number): Promise<AnnualReportSnapshot> {
      const [stats, reflection] = await Promise.all([
        statisticsService.getAnnualStatistics(year),
        this.getReflection(year),
      ]);
      const generatedAt = Date.now();
      const markdown = buildReportMarkdown(
        year,
        stats,
        reflection ? toSnapshotReflection(reflection) : { year },
        generatedAt,
      );
      const snapshot = await annualReportSnapshots.create({
        year,
        generatedAt,
        appVersion: __APP_VERSION__,
        statistics: stats as unknown as Record<string, unknown>,
        reflection: reflection ? toSnapshotReflection(reflection) : { year },
        markdown,
      });
      return snapshot;
    },

    async listSnapshots(year?: number): Promise<AnnualReportSnapshot[]> {
      const all = await annualReportSnapshots.getAll();
      return all
        .filter((snapshot) => year === undefined || snapshot.year === year)
        .sort((a, b) => b.generatedAt - a.generatedAt);
    },

    async getSnapshot(id: string): Promise<AnnualReportSnapshot | undefined> {
      return annualReportSnapshots.getById(id);
    },

    async deleteSnapshot(id: string): Promise<boolean> {
      return annualReportSnapshots.softDelete(id);
    },

    buildMarkdownDownload(year: number, markdown: string): { blob: Blob; fileName: string } {
      return {
        blob: new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
        fileName: `LifeTrace-${year}-年度报告.md`,
      };
    },
  };
}

function mediaTypeLabel(type: string): string {
  switch (type) {
    case "movie":
      return "电影";
    case "series":
      return "剧集";
    case "variety":
      return "综艺";
    case "documentary":
      return "纪录片";
    case "book":
      return "书籍";
    default:
      return type;
  }
}

function knowledgeStatusLabel(status: string): string {
  switch (status) {
    case "planned":
      return "计划中";
    case "in-progress":
      return "学习中";
    case "mastered":
      return "已掌握";
    case "review":
      return "待复习";
    default:
      return status;
  }
}
