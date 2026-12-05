import { LifeTraceDatabase } from "../../db/database";
import { createKnowledgeService } from "../archive/knowledge-service";
import { createMediaService } from "../archive/media-service";
import { createTravelService } from "../archive/travel-service";
import {
  buildReportMarkdown,
  createReportService,
  stripMarkdown,
} from "./report-service";
import {
  createStatisticsService,
  type AnnualStatistics,
} from "./statistics-service";

const openDatabases: LifeTraceDatabase[] = [];

async function createDatabase(): Promise<LifeTraceDatabase> {
  const database = new LifeTraceDatabase(`LifeTrace-Report-${crypto.randomUUID()}`);
  await database.open();
  openDatabases.push(database);
  return database;
}

afterEach(async () => {
  await Promise.all(
    openDatabases.splice(0).map(async (database) => {
      database.close();
      await database.delete();
    }),
  );
});

async function seedMovie(
  database: LifeTraceDatabase,
  completionDate: string,
  rating?: 1 | 2 | 3 | 4 | 5,
) {
  const media = createMediaService(database);
  const result = await media.createWork({
    name: `Film-${completionDate}`,
    type: "movie",
  });
  if (result.kind !== "created") throw new Error("work creation failed");
  await media.createActivity({
    workId: result.work.id,
    status: "completed",
    completionDate,
    rating,
  });
  return result.work;
}

describe("annual statistics service (TC-25 / TC-26)", () => {
  it("recomputes report numbers when underlying records change (TC-25)", async () => {
    const database = await createDatabase();
    const statistics = createStatisticsService(database);

    await seedMovie(database, "2026-02-01");
    const first = await statistics.getAnnualStatistics(2026);
    expect(first.media.completedCount).toBe(1);
    expect(first.media.activityCount).toBe(1);

    await seedMovie(database, "2026-05-01");
    const second = await statistics.getAnnualStatistics(2026);
    expect(second.media.completedCount).toBe(2);
    expect(second.media.activityCount).toBe(2);
  });

  it("switches year scope without mixing cross-year data (TC-26)", async () => {
    const database = await createDatabase();
    const statistics = createStatisticsService(database);

    await seedMovie(database, "2025-12-30", 4);
    await seedMovie(database, "2026-01-03", 5);
    await seedMovie(database, "2026-06-01");

    const stats2025 = await statistics.getAnnualStatistics(2025);
    const stats2026 = await statistics.getAnnualStatistics(2026);

    expect(stats2025.media.completedCount).toBe(1);
    expect(stats2025.media.activityCount).toBe(1);
    expect(stats2025.media.averageRating).toBe(4);

    expect(stats2026.media.completedCount).toBe(2);
    expect(stats2026.media.activityCount).toBe(2);
    // 评分按年份隔离：2026 年仅一条评分（5 分），另一条未评分
    expect(stats2026.media.ratingDistribution["5"]).toBe(1);
    expect(stats2026.media.ratingDistribution.unrated).toBe(1);
    expect(stats2026.media.averageRating).toBe(5);
  });

  it("counts completed works once by type and excludes unfinished or cross-year activities", async () => {
    const database = await createDatabase();
    const statistics = createStatisticsService(database);
    const media = createMediaService(database);
    const createCompleted = async (
      type: "book" | "movie" | "variety" | "documentary",
      name: string,
      completionDate: string,
    ) => {
      const result = await media.createWork({ name, type });
      if (result.kind !== "created") throw new Error("work creation failed");
      await media.createActivity({
        workId: result.work.id,
        status: "completed",
        completionDate,
      });
      return result.work;
    };

    const book = await createCompleted("book", "读完的书", "2026-01-01");
    await media.createActivity({
      workId: book.id,
      status: "completed",
      completionDate: "2026-02-01",
    });
    await createCompleted("movie", "电影", "2026-03-01");
    await createCompleted("variety", "综艺", "2026-04-01");
    await createCompleted("documentary", "纪录片", "2026-05-01");
    const planned = await media.createWork({ name: "未读完", type: "book" });
    if (planned.kind !== "created") throw new Error("work creation failed");
    await media.createActivity({
      workId: planned.work.id,
      status: "planned",
      startDate: "2026-06-01",
    });
    await seedMovie(database, "2025-12-31");

    const stats = await statistics.getAnnualStatistics(2026);
    expect(stats.media.completedCount).toBe(5);
    expect(stats.media.completedWorkTypeDistribution).toEqual({
      book: 1,
      movie: 1,
      variety: 1,
      documentary: 1,
    });
  });

  it("aggregates knowledge and travel with consistent yearly scope", async () => {
    const database = await createDatabase();
    const knowledge = createKnowledgeService(database);
    const travel = createTravelService(database);
    const statistics = createStatisticsService(database);

    await knowledge.create({
      title: "RL 入门",
      studyDate: "2026-03-01",
      durationMinutes: 120,
      status: "mastered",
      domain: "强化学习",
      resourceType: "book",
    });
    await knowledge.create({
      title: "旧笔记",
      studyDate: "2025-12-01",
      durationMinutes: 60,
      status: "planned",
      domain: "其他",
    });

    const city = await travel.createCity({ name: "杭州" });
    await travel.createTravel({
      startDate: "2026-04-01",
      endDate: "2026-04-03",
      scope: "out-of-town",
      cityIds: [city.id],
      hotelNames: [" 湖畔酒店 ", "湖畔酒店", ""],
    });

    const stats = await statistics.getAnnualStatistics(2026);
    expect(stats.knowledge.recordCount).toBe(1);
    expect(stats.knowledge.resourceTypeDistribution).toMatchObject({
      book: 1,
      unclassified: 0,
    });
    expect(stats.travel.tripCount).toBe(1);
    expect(stats.travel.travelDays).toBe(3);
    expect(stats.travel.uniqueCityCount).toBe(1);
    expect(stats.travel.uniqueHotelCount).toBe(1);
  });
});

describe("report service snapshots (TC-27 / TC-28)", () => {
  it("keeps snapshots read-only after editing reflection and creates a new snapshot on regeneration (TC-27)", async () => {
    const database = await createDatabase();
    const report = createReportService(database);

    await seedMovie(database, "2026-02-01", 5);
    await report.saveReflection(2026, { proudOf: "完成了第一个项目" });

    const first = await report.createSnapshot(2026);
    expect(first.markdown).toContain("完成了第一个项目");
    expect(first.appVersion).toBe(__APP_VERSION__);

    // 修改原始总结后，旧快照内容不变
    await report.saveReflection(2026, { proudOf: "完成了第二个项目" });
    const unchanged = await report.getSnapshot(first.id);
    expect(unchanged?.markdown).toContain("完成了第一个项目");
    expect(unchanged?.markdown).not.toContain("完成了第二个项目");
    expect(unchanged?.reflection.proudOf).toBe("完成了第一个项目");

    // 重新生成产生新快照，列表数量增加
    const second = await report.createSnapshot(2026);
    expect(second.id).not.toBe(first.id);
    expect(second.markdown).toContain("完成了第二个项目");
    const snapshots = await report.listSnapshots(2026);
    expect(snapshots).toHaveLength(2);

    // 删除快照不影响原始总结
    await report.deleteSnapshot(first.id);
    expect(await report.listSnapshots(2026)).toHaveLength(1);
    const reflection = await report.getReflection(2026);
    expect(reflection?.proudOf).toBe("完成了第二个项目");
  });

  it("stores a statistics copy that does not change when records change later", async () => {
    const database = await createDatabase();
    const report = createReportService(database);
    const statistics = createStatisticsService(database);

    await seedMovie(database, "2026-02-01");
    const snapshot = await report.createSnapshot(2026);
    const snapshotStats = snapshot.statistics as unknown as AnnualStatistics;
    expect(snapshotStats.media.completedCount).toBe(1);
    expect(snapshotStats.media.completedWorkTypeDistribution.movie).toBe(1);
    expect(snapshotStats.knowledge.resourceTypeDistribution.unclassified).toBe(0);
    expect(snapshotStats.travel.uniqueHotelCount).toBe(0);

    await seedMovie(database, "2026-09-01");
    const liveStats = await statistics.getAnnualStatistics(2026);
    expect(liveStats.media.completedCount).toBe(2);

    const stored = await report.getSnapshot(snapshot.id);
    const storedStats = stored?.statistics as unknown as AnnualStatistics;
    expect(storedStats.media.completedCount).toBe(1);
  });

  it("generates markdown and plain text consistent with statistics (TC-28)", async () => {
    const database = await createDatabase();
    const report = createReportService(database);
    const statistics = createStatisticsService(database);

    await seedMovie(database, "2026-02-01", 5);
    await seedMovie(database, "2026-05-01", 4);
    const stats = await statistics.getAnnualStatistics(2026);
    const markdown = buildReportMarkdown(2026, stats, { year: 2026 }, Date.now());

    // Markdown 内容与统计一致
    expect(markdown).toContain("# 2026 年度生活报告");
    expect(markdown).toContain("已完成：2 条");
    expect(markdown).toContain("完成作品 2 部");
    expect(markdown).toContain("电影 2 部 · 综艺 0 部");
    expect(markdown).toContain("读完书籍 0 本");
    expect(markdown).toContain("景点 0 个 · 酒店 0 家");
    expect(markdown).not.toContain("累计学习时长");
    expect(markdown).toContain("平均 4.5 分");

    // 纯文本去除 Markdown 标记，但保留数值内容
    const plain = stripMarkdown(markdown);
    expect(plain).not.toContain("#");
    expect(plain).not.toContain("**");
    expect(plain).toContain("2026 年度生活报告");
    expect(plain).toContain("已完成：2 条");
    expect(plain).toContain("平均 4.5 分");

    // 导出 Markdown 文件
    const download = report.buildMarkdownDownload(2026, markdown);
    expect(download.fileName).toBe("LifeTrace-2026-年度报告.md");
    expect(download.blob.type).toContain("text/markdown");
    expect(download.blob.size).toBeGreaterThan(0);
  });

  it("upserts one reflection per year", async () => {
    const database = await createDatabase();
    const report = createReportService(database);

    await report.saveReflection(2026, { proudOf: "第一版" });
    await report.saveReflection(2026, { biggestGain: "新增收获" });

    const reflection = await report.getReflection(2026);
    expect(reflection?.proudOf).toBe("第一版");
    expect(reflection?.biggestGain).toBe("新增收获");
  });
});
