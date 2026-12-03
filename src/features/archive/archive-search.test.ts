import { afterEach, describe, expect, it } from "vitest";
import { LifeTraceDatabase } from "../../db/database";
import type {
  City,
  KnowledgeRecord,
  MediaActivity,
  MediaWork,
  Place,
  TravelRecord,
} from "../../db/models";
import { createSearchHistory, formatRecentLabel } from "./search-history";
import { searchArchive, type SearchIndex } from "./search-service";
import type { CityFootprint } from "./travel-service";

const STAMP = 1_766_000_000_000;
const base = { createdAt: STAMP, updatedAt: STAMP, deletedAt: null };

const openDatabases: LifeTraceDatabase[] = [];

afterEach(async () => {
  await Promise.all(
    openDatabases.splice(0).map(async (database) => {
      database.close();
      await database.delete();
    }),
  );
});

async function createDatabase(): Promise<LifeTraceDatabase> {
  const database = new LifeTraceDatabase(
    `LifeTrace-Search-${crypto.randomUUID()}`,
  );
  await database.open();
  openDatabases.push(database);
  return database;
}

function emptyIndex(): SearchIndex {
  return {
    works: [],
    activities: [],
    knowledge: [],
    trips: [],
    tripCityNames: {},
    places: [],
    footprints: [],
    tagNames: {},
  };
}

function makeIndex(): SearchIndex {
  const work: MediaWork = {
    ...base,
    id: "work-1",
    name: "星际穿越",
    type: "movie",
    authorOrDirector: "诺兰",
    tagIds: [],
  };
  const activity: MediaActivity = {
    ...base,
    id: "activity-1",
    workId: work.id,
    status: "completed",
    completionDate: "2026-01-03",
    review: "五维空间那段重看依然震住",
    attachmentIds: [],
  };
  const record: KnowledgeRecord = {
    ...base,
    id: "knowledge-1",
    title: "模仿学习中的示教数据配比",
    domain: "强化学习",
    studyDate: "2026-02-11",
    durationMinutes: 126,
    status: "in-progress",
    corePoints: "行为克隆与 DAgger 的差异",
    tagIds: [],
    attachmentIds: [],
  };
  const city: City = { ...base, id: "city-1", name: "苏州", region: "江苏" };
  const place: Place = {
    ...base,
    id: "place-1",
    cityId: city.id,
    name: "平江路",
  };
  const trip: TravelRecord = {
    ...base,
    id: "trip-1",
    name: "初春下江南",
    startDate: "2026-03-01",
    endDate: "2026-03-04",
    scope: "out-of-town",
    companionIds: [],
    review: "雨里的平江路最好看",
    tagIds: [],
    attachmentIds: [],
  };
  const footprint: CityFootprint = {
    city,
    visitCount: 2,
    lastVisitDate: "2026-03-02",
    placeIds: [place.id],
    photoCount: 4,
  };

  return {
    ...emptyIndex(),
    works: [work],
    activities: [activity],
    knowledge: [record],
    trips: [trip],
    tripCityNames: { [trip.id]: [city.name] },
    places: [place],
    footprints: [footprint],
  };
}

describe("archive search", () => {
  it("matches works by title and by activity review", () => {
    const index = makeIndex();

    const byTitle = searchArchive(index, "星际");
    expect(byTitle).toHaveLength(1);
    expect(byTitle[0]).toMatchObject({
      kind: "media",
      id: "work-1",
      activityCount: 1,
      lastDate: "2026-01-03",
    });

    const byReview = searchArchive(index, "五维空间");
    expect(byReview.map((hit) => hit.kind)).toEqual(["media"]);
  });

  it("matches knowledge by core points and domain", () => {
    const index = makeIndex();

    expect(searchArchive(index, "DAgger")[0]).toMatchObject({
      kind: "knowledge",
      id: "knowledge-1",
    });
    expect(searchArchive(index, "强化学习")[0]).toMatchObject({
      kind: "knowledge",
    });
  });

  it("matches a city by its place name and by the trip review", () => {
    const index = makeIndex();

    const byPlace = searchArchive(index, "平江路");
    expect(byPlace.filter((hit) => hit.kind === "travel")).toHaveLength(1);
    expect(byPlace.find((hit) => hit.kind === "travel")).toMatchObject({
      kind: "travel",
      id: "city-1",
      visitCount: 2,
      lastVisitDate: "2026-03-02",
    });

    const byPlaceOnly = searchArchive({ ...index, trips: [] }, "平江路");
    expect(byPlaceOnly.map((hit) => hit.kind)).toEqual(["travel"]);
  });

  it("filters by scope and ignores blank queries", () => {
    const index = makeIndex();

    expect(searchArchive(index, "   ")).toEqual([]);
    expect(searchArchive(index, "苏", "media")).toEqual([]);
    expect(searchArchive(index, "苏", "travel").map((hit) => hit.kind)).toEqual(
      ["travel"],
    );
    expect(
      searchArchive(index, "星际", "knowledge").map((hit) => hit.kind),
    ).toEqual([]);
  });

  it("ranks exact titles above body matches", () => {
    const index = makeIndex();
    const hits = searchArchive(index, "苏州");
    expect(hits[0]?.kind).toBe("travel");
  });
});

describe("archive search history", () => {
  it("records committed queries, dedupes and caps at eight", async () => {
    const database = await createDatabase();
    let clock = STAMP;
    const history = createSearchHistory(database, () => clock);

    expect(await history.list()).toEqual([]);

    for (let index = 0; index < 10; index += 1) {
      clock += 1000;
      await history.record(`关键词 ${index}`);
    }
    const rows = await history.list();
    expect(rows).toHaveLength(8);
    expect(rows[0].query).toBe("关键词 9");

    clock += 1000;
    await history.record("关键词 9");
    const deduped = await history.list();
    expect(deduped).toHaveLength(8);
    expect(deduped[0]).toEqual({ query: "关键词 9", searchedAt: clock });

    await history.record("   ");
    expect(await history.list()).toHaveLength(8);

    await history.clear();
    expect(await history.list()).toEqual([]);
  });

  it("labels recent searches as 今天 / 昨天 / M月D日", () => {
    const reference = new Date(2026, 11, 3, 12, 0, 0).getTime();
    expect(formatRecentLabel(reference - 60 * 60 * 1000, reference)).toBe(
      "今天",
    );
    expect(formatRecentLabel(new Date(2026, 11, 2, 9).getTime(), reference)).toBe(
      "昨天",
    );
    expect(
      formatRecentLabel(new Date(2026, 10, 28, 9).getTime(), reference),
    ).toBe("11月28日");
  });

  it("treats a corrupt stored value as an empty history", async () => {
    const database = await createDatabase();
    const history = createSearchHistory(database);
    await database.appSettings.add({
      id: "broken",
      key: "archive.recentSearches",
      value: "not-an-array",
      createdAt: STAMP,
      updatedAt: STAMP,
      deletedAt: null,
    });
    expect(await history.list()).toEqual([]);
  });
});
