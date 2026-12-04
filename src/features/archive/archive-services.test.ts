import { LifeTraceDatabase } from "../../db/database";
import { createKnowledgeService } from "./knowledge-service";
import { canTransitionMediaStatus, createMediaService } from "./media-service";
import { createTravelService } from "./travel-service";

const openDatabases: LifeTraceDatabase[] = [];

async function createDatabase(): Promise<LifeTraceDatabase> {
  const database = new LifeTraceDatabase(
    `LifeTrace-Archive-${crypto.randomUUID()}`,
  );
  await database.open();
  openDatabases.push(database);
  return database;
}

afterEach(async () => {
  await Promise.all(
    openDatabases.splice(0).map(async (database) => {
      const name = database.name;
      database.close();
      await database.delete();
      return name;
    }),
  );
});

describe("media archive service", () => {
  it("keeps works separate from activities and calculates rating/year counts", async () => {
    const database = await createDatabase();
    const service = createMediaService(database);
    const workResult = await service.createWork({
      name: "Interstellar",
      type: "movie",
    });
    expect(workResult.kind).toBe("created");
    if (workResult.kind !== "created")
      throw new Error("Expected work creation");

    expect(
      await service.createWork({ name: "Interstellar", type: "movie" }),
    ).toMatchObject({
      kind: "duplicate",
      existing: { id: workResult.work.id },
    });

    await service.createActivity({
      workId: workResult.work.id,
      status: "completed",
      completionDate: "2025-12-30",
      rating: 4,
    });
    await service.createActivity({
      workId: workResult.work.id,
      status: "completed",
      completionDate: "2026-01-03",
    });
    await service.createActivity({
      workId: workResult.work.id,
      status: "planned",
    });
    expect(await service.listWorks()).toHaveLength(1);
    expect(await service.listActivities(workResult.work.id)).toHaveLength(3);
    expect(await service.getStatistics(2025)).toMatchObject({
      workCount: 1,
      activityCount: 3,
      completedCount: 2,
      annualCompletedCount: 1,
      ratingDistribution: { "4": 1, unrated: 2 },
      averageRating: 4,
    });
  });

  it("enforces valid status transitions and progress semantics", async () => {
    const database = await createDatabase();
    const service = createMediaService(database);
    const workResult = await service.createWork({
      name: "A series",
      type: "series",
    });
    if (workResult.kind !== "created")
      throw new Error("Expected work creation");
    const activity = await service.createActivity({
      workId: workResult.work.id,
      status: "planned",
      progress: "100%",
    });
    expect(activity.status).toBe("planned");

    expect(canTransitionMediaStatus("planned", "in-progress")).toBe(true);
    expect(canTransitionMediaStatus("planned", "paused")).toBe(false);
    await expect(
      service.transitionActivity(activity.id, "paused"),
    ).rejects.toThrow();
    expect(service.isProgressComplete("已看 2 / 共 2 集", "series")).toBe(true);
    expect(() =>
      service.isProgressComplete("已读 200 / 共 200 页", "series"),
    ).toThrow();
    expect(() => service.isProgressComplete("50%", "movie")).toThrow();

    await service.transitionActivity(activity.id, "in-progress");
    await service.transitionActivity(activity.id, "completed");
    const completed = (await service.listActivities(workResult.work.id))[0];
    expect(completed.status).toBe("completed");
    expect(completed.completionDate).toBeDefined();
  });
});

describe("knowledge archive service", () => {
  it("uses a persisted controlled vocabulary for filtering and statistics", async () => {
    const database = await createDatabase();
    const service = createKnowledgeService(database);
    expect(await service.getDomains()).toEqual([
      "机器人",
      "控制理论",
      "强化学习",
      "具身智能",
      "其他",
    ]);
    await service.addDomain("计算机视觉");
    await service.addDomain("计算机视觉");
    expect(await service.getDomains()).toContain("计算机视觉");

    await service.create({
      title: "视觉里程计",
      domain: "机器人",
      studyDate: "2026-04-02",
      durationMinutes: 90,
      status: "in-progress",
      corePoints: "特征跟踪与位姿估计",
    });
    await service.create({
      title: "旧记录",
      domain: "计算机视觉",
      studyDate: "2025-12-31",
      durationMinutes: 30,
      status: "review",
    });

    expect(
      await service.list({ query: "位姿", domain: "机器人" }),
    ).toHaveLength(1);
    expect(
      await service.list({ status: "review", startDate: "2025-01-01" }),
    ).toHaveLength(1);
    expect(await service.getStatistics(2026)).toMatchObject({
      recordCount: 1,
      durationMinutes: 90,
      domainDistribution: { 机器人: 1 },
    });
  });

  it("removes only custom domains from the persisted vocabulary", async () => {
    const database = await createDatabase();
    const service = createKnowledgeService(database);
    await service.addDomain("计算机视觉");
    await service.removeDomain("计算机视觉");
    expect(await service.getDomains()).not.toContain("计算机视觉");
    await expect(service.removeDomain("机器人")).rejects.toThrow(
      "默认领域不可删除",
    );
  });
});

describe("travel archive service", () => {
  it("reuses city/place/companions and applies unique-visit and start-year rules", async () => {
    const database = await createDatabase();
    const service = createTravelService(database);
    const city = await service.createCity({ name: "苏州市", region: "江苏省" });
    const place = await service.createPlace({
      name: "拙政园",
      cityId: city.id,
      category: "园林",
    });
    const self = (await service.listCompanions()).find(
      ({ relation }) => relation === "self",
    );
    const companion1 = await service.createCompanion({
      name: "家人 A",
      relation: "family",
    });
    const companion2 = await service.createCompanion({
      name: "朋友 B",
      relation: "friend",
    });
    const companion3 = await service.createCompanion({
      name: "朋友 C",
      relation: "friend",
    });

    const firstTrip = await service.createTravel({
      startDate: "2026-05-01",
      endDate: "2026-05-03",
      scope: "out-of-town",
      cityIds: [city.id],
      placeIds: [place.id],
      companionIds: [companion1.id, companion2.id, companion3.id],
    });
    await service.createTravel({
      startDate: "2026-09-20",
      endDate: "2026-09-20",
      scope: "out-of-town",
      cityIds: [city.id],
      placeIds: [place.id],
      companionIds: [companion1.id],
    });
    await service.createTravel({
      startDate: "2026-12-30",
      endDate: "2027-01-02",
      scope: "out-of-town",
    });
    const placeOnlyTrip = await service.createTravel({
      startDate: "2026-04-04",
      endDate: "2026-04-04",
      scope: "local",
      placeIds: [place.id],
    });

    expect(self).toBeDefined();
    await expect(
      service.createPlace({ name: "No city", cityId: "missing" }),
    ).rejects.toThrow();
    expect(await service.getStatistics(2026)).toMatchObject({
      tripCount: 4,
      travelDays: 9,
      uniqueCityCount: 1,
      uniquePlaceCount: 1,
      cityVisitCount: 2,
      placeVisitCount: 3,
    });
    expect(await service.getStatistics(2027)).toMatchObject({
      tripCount: 0,
      travelDays: 0,
    });

    const allTimeStats = await service.getStatistics();
    expect(allTimeStats.companionCounts[companion1.id]).toBe(2);
    expect(allTimeStats.companionCounts[companion2.id]).toBe(1);
    expect(allTimeStats.companionCounts[companion3.id]).toBe(1);
    expect((await service.getTravelDetails(firstTrip.id))?.cityNames).toEqual([
      "苏州市",
      "苏州市",
    ]);

    const details = await service.getTravelDetails(placeOnlyTrip.id);
    expect(details?.cityIds).toEqual([]);
    expect(details?.placeIds).toEqual([place.id]);

    await service.updateTravel(firstTrip.id, { review: "很开心", cityIds: [] });
    expect((await service.getTravelDetails(firstTrip.id))?.placeIds).toEqual([
      place.id,
    ]);
    expect((await service.getTravelDetails(firstTrip.id))?.cityIds).toEqual([]);
    await service.updateTravel(firstTrip.id, { cityIds: [city.id] });
    await service.deleteTravel(firstTrip.id);
    expect(
      await database.travelVisits
        .filter(
          (visit) =>
            visit.travelId === firstTrip.id && visit.deletedAt === null,
        )
        .count(),
    ).toBe(0);
    await expect(service.deletePlace(place.id)).rejects.toThrow();
  });

  it("aggregates city footprints by distinct trip and keeps uniqueCityCount consistent", async () => {
    const database = await createDatabase();
    const service = createTravelService(database);
    const shanghai = await service.createCity({ name: "上海", region: "老家" });
    const suzhou = await service.createCity({ name: "苏州" });
    const bund = await service.createPlace({
      name: "外滩",
      cityId: shanghai.id,
      category: "地标",
    });
    const garden = await service.createPlace({
      name: "拙政园",
      cityId: suzhou.id,
      category: "园林",
    });
    const self = (await service.listCompanions()).find(
      ({ relation }) => relation === "self",
    );
    const companionIds = self ? [self.id] : [];

    // 同一旅程内既有城市级又有景点级到访 → 只算一次到访
    await service.createTravel({
      startDate: "2026-10-01",
      endDate: "2026-10-02",
      scope: "out-of-town",
      cityIds: [shanghai.id],
      placeIds: [bund.id],
      companionIds,
    });
    // 只有景点级到访 → 按景点所属城市归属
    await service.createTravel({
      startDate: "2026-09-15",
      endDate: "2026-09-15",
      scope: "out-of-town",
      placeIds: [garden.id],
      companionIds,
    });
    // 一段旅程去了两座城市
    await service.createTravel({
      startDate: "2026-11-20",
      endDate: "2026-11-21",
      scope: "out-of-town",
      cityIds: [shanghai.id, suzhou.id],
      companionIds,
    });

    const footprints = await service.listCityFootprints();
    const shanghaiRow = footprints.find((row) => row.city.id === shanghai.id);
    const suzhouRow = footprints.find((row) => row.city.id === suzhou.id);

    expect(shanghaiRow).toMatchObject({
      visitCount: 2,
      lastVisitDate: "2026-11-20",
      photoCount: 0,
    });
    expect(suzhouRow).toMatchObject({
      visitCount: 2,
      lastVisitDate: "2026-11-20",
    });
    expect(suzhouRow?.placeIds).toEqual([garden.id]);
    expect(shanghaiRow?.placeIds).toEqual([bund.id]);

    // 与既有统计口径必须一致，防止两套算法分叉
    const stats = await service.getStatistics();
    expect(stats.uniqueCityCount).toBe(footprints.length);
    expect(
      footprints.reduce((sum, row) => sum + row.visitCount, 0),
    ).toBeGreaterThan(stats.cityVisitCount);

    // 排序字段可切换，且始终单调
    for (const sort of ["recent", "count", "name"] as const) {
      const rows = await service.listCityFootprints({ sort });
      expect(rows).toHaveLength(footprints.length);
      if (sort === "count") {
        expect(rows[0].visitCount).toBeGreaterThanOrEqual(
          rows[rows.length - 1].visitCount,
        );
      }
      if (sort === "name") {
        expect(rows.map((row) => row.city.name)).toEqual(
          [...rows.map((row) => row.city.name)].sort((a, b) =>
            a.localeCompare(b),
          ),
        );
      }
    }

    const detail = await service.getCityDetail(suzhou.id);
    expect(detail?.visitCount).toBe(2);
    expect(detail?.placeCount).toBe(1);
    expect(detail?.places.map((place) => place.name)).toEqual(["拙政园"]);
    expect(detail?.visits.map((visit) => visit.visitDate)).toEqual([
      "2026-11-20",
      "2026-09-15",
    ]);
    expect(detail?.visits[1].placeNames).toEqual(["拙政园"]);
    expect(detail?.visits[1].companionNames).toEqual(["我"]);
    expect(await service.getCityDetail("missing-city")).toBeUndefined();
  });
});
