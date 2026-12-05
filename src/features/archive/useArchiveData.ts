import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type {
  City,
  Companion,
  KnowledgeRecord,
  MediaActivity,
  MediaType,
  MediaWork,
  Place,
  TravelRecord,
} from "../../db/models";
import { formatLocalDate } from "../../utils/date";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import {
  mediaService,
  knowledgeService,
  travelService,
  getErrorMessage,
  mediaTypeLabels,
  setDomainEmojis,
} from "./archive-constants";
import type { KnowledgeDomain } from "./knowledge-service";
import type {
  CityDetail,
  CityFootprint,
  CityFootprintSort,
} from "./travel-service";
import { askConfirm } from "./confirm-gate";

const repositories = createRepositories(db);

export function useArchiveData() {
  const [works, setWorks] = useState<MediaWork[]>([]);
  const [activities, setActivities] = useState<MediaActivity[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeRecord[]>([]);
  const [domains, setDomains] = useState<KnowledgeDomain[]>([]);
  const [trips, setTrips] = useState<TravelRecord[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [tripDetails, setTripDetails] = useState<
    Record<string, Awaited<ReturnType<typeof travelService.getTravelDetails>>>
  >({});
  const [travelStats, setTravelStats] =
    useState<Awaited<ReturnType<typeof travelService.getStatistics>>>();
  const [cityFootprints, setCityFootprints] = useState<CityFootprint[]>([]);
  const [citySort, setCitySort] = useState<CityFootprintSort>("recent");
  const [cityDetail, setCityDetail] = useState<CityDetail>();
  /** 当前打开的城市详情 id，reload 后据此刷新聚合结果 */
  const cityDetailIdRef = useRef("");
  const [knowledgeStats, setKnowledgeStats] =
    useState<Awaited<ReturnType<typeof knowledgeService.getStatistics>>>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaType | "">("");
  const [knowledgeDomainFilter, setKnowledgeDomainFilter] = useState("");
  const [knowledgeStatusFilter, setKnowledgeStatusFilter] = useState("");
  const [travelScopeFilter, setTravelScopeFilter] = useState("");
  const [form, setForm] = useState("");
  const [selectedWorkId, setSelectedWorkId] = useState("");
  const [editingWork, setEditingWork] = useState<MediaWork>();
  const [editingKnowledge, setEditingKnowledge] = useState<KnowledgeRecord>();
  const [editingTrip, setEditingTrip] = useState<TravelRecord>();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [
        nextWorks,
        nextActivities,
        nextKnowledge,
        nextDomains,
        nextTrips,
        nextCities,
        nextPlaces,
        nextCompanions,
        nextTravelStats,
        nextKnowledgeStats,
        nextCityFootprints,
        nextCityDetail,
      ] = await Promise.all([
        mediaService.listWorks(),
        mediaService.listActivities(),
        knowledgeService.list(),
        knowledgeService.getDomains(),
        travelService.list(),
        travelService.listCities(),
        travelService.listPlaces(),
        travelService.listCompanions(),
        travelService.getStatistics(new Date().getFullYear()),
        knowledgeService.getStatistics(new Date().getFullYear()),
        travelService.listCityFootprints(),
        cityDetailIdRef.current
          ? travelService.getCityDetail(cityDetailIdRef.current)
          : Promise.resolve(undefined),
      ]);
      const nextDetails = await Promise.all(
        nextTrips.map(
          async (trip) =>
            [trip.id, await travelService.getTravelDetails(trip.id)] as const,
        ),
      );
      setWorks(nextWorks);
      setActivities(nextActivities);
      setKnowledge(nextKnowledge);
      setDomainEmojis(nextDomains);
      setDomains(nextDomains);
      setTrips(nextTrips);
      setCities(nextCities);
      setPlaces(nextPlaces);
      setCompanions(nextCompanions);
      setTravelStats(nextTravelStats);
      setKnowledgeStats(nextKnowledgeStats);
      setCityFootprints(nextCityFootprints);
      setCityDetail(nextCityDetail);
      setTripDetails(Object.fromEntries(nextDetails));
      setSelectedWorkId((current) =>
        nextWorks.some((work) => work.id === current) ? current : "",
      );
      setError("");
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  async function perform(
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await action();
      setNotice(successMessage);
      setForm("");
      setEditingWork(undefined);
      setEditingKnowledge(undefined);
      setEditingTrip(undefined);
      await reload();
      return true;
    } catch (actionError) {
      setError(getErrorMessage(actionError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const filteredWorks = useMemo(
    () =>
      works.filter((work) => {
        // 娱乐列表不含书籍：书籍归入「阅读」区。
        if (work.type === "book") return false;
        const matchesQuery =
          !query ||
          `${work.name} ${work.authorOrDirector ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery && (!mediaTypeFilter || work.type === mediaTypeFilter)
        );
      }),
    [works, query, mediaTypeFilter],
  );

  const filteredKnowledge = useMemo(
    () =>
      knowledge.filter((record) => {
        // 阅读只收录学习结束的知识（mastered / 待复习）。
        if (record.status !== "mastered" && record.status !== "review") {
          return false;
        }
        const matchesQuery =
          !query ||
          `${record.title} ${record.author ?? ""} ${record.review ?? ""} ${record.corePoints ?? ""} ${record.source ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery &&
          (!knowledgeDomainFilter || record.domain === knowledgeDomainFilter) &&
          (!knowledgeStatusFilter || record.status === knowledgeStatusFilter)
        );
      }),
    [knowledge, query, knowledgeDomainFilter, knowledgeStatusFilter],
  );

  const filteredTrips = useMemo(
    () =>
      trips.filter((trip) => {
        const detail = tripDetails[trip.id];
        const matchesQuery =
          !query ||
          `${trip.name ?? ""} ${trip.review ?? ""} ${detail?.cityNames.join(" ") ?? ""} ${detail?.placeNames.join(" ") ?? ""}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase());
        return (
          matchesQuery &&
          (!travelScopeFilter || trip.scope === travelScopeFilter)
        );
      }),
    [trips, tripDetails, query, travelScopeFilter],
  );

  async function submitWork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      name: String(data.get("name") ?? ""),
      type: String(data.get("type") ?? "movie") as MediaType,
      genre: String(data.get("genre") ?? "").trim() || undefined,
      authorOrDirector: String(data.get("authorOrDirector") ?? "") || undefined,
      year: data.get("year") ? Number(data.get("year")) : undefined,
      coverAttachmentId:
        String(data.get("coverAttachmentId") ?? "") || undefined,
    };
    return perform(
      async () => {
        if (editingWork) {
          await mediaService.updateWork(editingWork.id, draft);
          return;
        }
        const result = await mediaService.createWork(draft);
        if (result.kind === "duplicate") {
          const ok = await askConfirm({
            title: `已存在同名${mediaTypeLabels[draft.type]}「${result.existing.name}」`,
            message: "确定要新建同名作品吗？选择已有作品只会关联，不会重复建档。",
            okLabel: "仍要新增",
          });
          if (!ok) {
            throw new Error("已取消新增重复作品。");
          }
          await mediaService.createWork(draft, true);
          return;
        }
        // 新建后自动展开该作品的记录面板，方便紧接着「＋ 记一次」
        setSelectedWorkId(result.work.id);
      },
      editingWork ? "作品已更新。" : "作品已保存。",
    );
  }

  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const workIdField = String(data.get("workId") ?? "");
    const typedName = String(data.get("name") ?? "").trim();
    const typedType = String(data.get("type") ?? "movie") as MediaType;
    const genre = String(data.get("genre") ?? "").trim() || undefined;
    const authorOrDirector =
      String(data.get("authorOrDirector") ?? "").trim() || undefined;
    let status = String(
      data.get("status") ?? "in-progress",
    ) as MediaActivity["status"];
    const progress = String(data.get("progress") ?? "") || undefined;
    const tagNames = String(data.get("tags") ?? "")
      .split(/[,，]/)
      .map((name) => name.trim())
      .filter(Boolean);
    const completionDate =
      String(data.get("completionDate") ?? "") || undefined;
    // 已关联作品优先；否则按「名称 + 类型」复用已有作品，避免重复建档。
    const resolvedWork =
      works.find((item) => item.id === workIdField) ??
      works.find(
        (item) => item.name === typedName && item.type === typedType,
      );
    const shouldConfirmDone =
      progress &&
      resolvedWork &&
      status !== "completed" &&
      mediaService.isProgressComplete(progress, resolvedWork.type);
    if (shouldConfirmDone) {
      const ok = await askConfirm({
        icon: "✅",
        title: "进度已达 100%",
        message: "要将这条记录的状态标记为已完成吗？",
        okLabel: "标为已完成",
      });
      if (ok) status = "completed";
    }
    return perform(async () => {
      let work = resolvedWork;
      if (!work) {
        if (!typedName) throw new Error("请先填写作品名称。");
        const result = await mediaService.createWork({
          name: typedName,
          type: typedType,
          genre,
          authorOrDirector,
          tagIds: [],
        });
        work = result.kind === "created" ? result.work : result.existing;
      } else if (genre || authorOrDirector) {
        // 复用已有作品时，用表单里的题材 / 作者补全作品信息。
        await mediaService.updateWork(work.id, {
          genre: genre ?? work.genre,
          authorOrDirector: authorOrDirector ?? work.authorOrDirector,
        });
      }
      await mediaService.createActivity({
        workId: work.id,
        status,
        startDate: String(data.get("startDate") ?? "") || undefined,
        completionDate:
          completionDate ??
          (status === "completed" ? formatLocalDate() : undefined),
        rating: data.get("rating") ? Number(data.get("rating")) : undefined,
        progress,
        review: String(data.get("review") ?? "") || undefined,
        timeSpentMinutes: data.get("timeSpentMinutes")
          ? Number(data.get("timeSpentMinutes"))
          : undefined,
        attachmentIds: data.getAll("attachmentIds").map(String),
      });
      if (tagNames.length) {
        const existingTags = await repositories.tags.getAll();
        const tagIds = [...work.tagIds];
        for (const name of tagNames) {
          const tag =
            existingTags.find((item) => item.name === name) ??
            (await repositories.tags.create({ name }));
          if (!tagIds.includes(tag.id)) tagIds.push(tag.id);
        }
        await mediaService.updateWork(work.id, { tagIds });
      }
    }, "行为记录已保存。");
  }

  async function submitKnowledge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      title: String(data.get("title") ?? ""),
      domain: String(data.get("domain") ?? "") || undefined,
      author: String(data.get("author") ?? "").trim() || undefined,
      platform: String(data.get("platform") ?? "") || undefined,
      resourceType:
        (String(data.get("resourceType") ?? "") || undefined) as
          | KnowledgeRecord["resourceType"]
          | undefined,
      rating: data.get("rating") ? Number(data.get("rating")) : undefined,
      review: String(data.get("review") ?? "").trim() || undefined,
      studyDate: String(data.get("studyDate") ?? ""),
      durationMinutes: data.get("durationMinutes")
        ? Number(data.get("durationMinutes"))
        : undefined,
      status: String(
        data.get("status") ?? "in-progress",
      ) as KnowledgeRecord["status"],
      source: String(data.get("source") ?? "") || undefined,
      corePoints: String(data.get("corePoints") ?? "") || undefined,
      resourceUrl: String(data.get("resourceUrl") ?? "") || undefined,
      personalUnderstanding:
        String(data.get("personalUnderstanding") ?? "") || undefined,
      reviewDate: String(data.get("reviewDate") ?? "") || undefined,
      attachmentIds: data.getAll("attachmentIds").map(String),
    };
    return perform(
      async () => {
        if (editingKnowledge)
          await knowledgeService.update(editingKnowledge.id, draft);
        else await knowledgeService.create(draft);
      },
      editingKnowledge ? "学习记录已更新。" : "学习记录已保存。",
    );
  }

  const sortedCityFootprints = useMemo(() => {
    const rows = [...cityFootprints];
    if (citySort === "name")
      return rows.sort((a, b) => a.city.name.localeCompare(b.city.name));
    if (citySort === "count")
      return rows.sort(
        (a, b) =>
          b.visitCount - a.visitCount ||
          b.lastVisitDate.localeCompare(a.lastVisitDate),
      );
    return rows.sort(
      (a, b) =>
        b.lastVisitDate.localeCompare(a.lastVisitDate) ||
        b.visitCount - a.visitCount ||
        a.city.name.localeCompare(b.city.name),
    );
  }, [cityFootprints, citySort]);

  const loadCityDetail = useCallback(async (cityId: string) => {
    cityDetailIdRef.current = cityId;
    setCityDetail(await travelService.getCityDetail(cityId));
  }, []);

  const clearCityDetail = useCallback(() => {
    cityDetailIdRef.current = "";
    setCityDetail(undefined);
  }, []);

  async function submitCityEdit(
    event: FormEvent<HTMLFormElement>,
    cityId: string,
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const draft = {
      name: String(data.get("name") ?? ""),
      region: String(data.get("region") ?? "") || undefined,
      country: String(data.get("country") ?? "") || undefined,
    };
    return perform(
      () => travelService.updateCity(cityId, draft),
      "城市信息已更新。",
    );
  }

  async function submitTravel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selected = (key: string) => data.getAll(key).map(String);
    const cityName = String(data.get("cityName") ?? "").trim();
    const placeNames = [
      ...new Set(selected("placeNames").map((name) => name.trim()).filter(Boolean)),
    ];
    const ratingText = String(data.get("rating") ?? "").trim();
    const draft = {
      startDate: String(data.get("startDate") ?? ""),
      endDate: String(data.get("endDate") ?? ""),
      scope: String(
        data.get("scope") ?? "out-of-town",
      ) as TravelRecord["scope"],
      rating: ratingText ? Number(ratingText) : undefined,
      hotelNames: selected("hotelNames"),
      parking: String(data.get("parking") ?? "").trim() || undefined,
      companionText: String(data.get("companionText") ?? "").trim() || undefined,
      companionIds: selected("companionIds"),
      review: String(data.get("review") ?? "").trim() || undefined,
      attachmentIds: selected("attachmentIds"),
    };
    return perform(
      async () => {
        if (!cityName) throw new Error("请填写旅行城市。");
        const normalizedCityName = cityName.toLocaleLowerCase();
        const city =
          (await travelService.listCities()).find(
            (item) => item.name.trim().toLocaleLowerCase() === normalizedCityName,
          ) ?? (await travelService.createCity({ name: cityName }));
        const existingPlaces = await travelService.listPlaces(city.id);
        const placeIds: string[] = [];
        for (const placeName of placeNames) {
          const normalizedPlaceName = placeName.toLocaleLowerCase();
          const place =
            existingPlaces.find(
              (item) =>
                item.name.trim().toLocaleLowerCase() === normalizedPlaceName,
            ) ??
            (await travelService.createPlace({ name: placeName, cityId: city.id }));
          placeIds.push(place.id);
        }
        const input = {
          ...draft,
          name: editingTrip?.name ?? `${city.name}之旅`,
          cityIds: [city.id],
          placeIds,
        };
        if (editingTrip) {
          await travelService.updateTravel(editingTrip.id, input);
        } else {
          await travelService.createTravel(input);
        }
      },
      editingTrip ? "旅行记录已更新。" : "旅行记录已保存。",
    );
  }

  /** I-06 屏 17：删除城市（软删除，30 天回收站）；有到访时服务层会拒绝。 */
  async function deleteCity(cityId: string): Promise<boolean> {
    const result = await travelService.deleteCity(cityId);
    await reload();
    return result;
  }

  async function createReference(
    event: FormEvent<HTMLFormElement>,
    kind: "city" | "place" | "companion",
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    return perform(async () => {
      if (kind === "city") {
        await travelService.createCity({
          name,
          region: String(data.get("region") ?? "") || undefined,
          country: String(data.get("country") ?? "") || undefined,
        });
      } else if (kind === "place") {
        await travelService.createPlace({
          name,
          cityId: String(data.get("cityId") ?? ""),
          category: String(data.get("category") ?? "") || undefined,
        });
      } else if (kind === "companion") {
        await travelService.createCompanion({
          name,
          relation: String(
            data.get("relation") ?? "friend",
          ) as Companion["relation"],
        });
      }
    }, "常用信息已保存。");
  }

  const selectedWork = works.find((work) => work.id === selectedWorkId);
  const selectedActivities = activities
    .filter((activity) => activity.workId === selectedWorkId)
    .sort((a, b) =>
      (b.completionDate ?? b.startDate ?? "").localeCompare(
        a.completionDate ?? a.startDate ?? "",
      ),
    );

  return {
    works,
    activities,
    knowledge,
    domains,
    trips,
    cities,
    places,
    companions,
    tripDetails,
    travelStats,
    knowledgeStats,
    cityFootprints,
    sortedCityFootprints,
    citySort,
    cityDetail,
    loading,
    busy,
    error,
    notice,
    query,
    mediaTypeFilter,
    knowledgeDomainFilter,
    knowledgeStatusFilter,
    travelScopeFilter,
    form,
    selectedWorkId,
    editingWork,
    editingKnowledge,
    editingTrip,
    filteredWorks,
    filteredKnowledge,
    filteredTrips,
    selectedWork,    selectedActivities,
    setQuery,
    setMediaTypeFilter,
    setKnowledgeDomainFilter,
    setKnowledgeStatusFilter,
    setTravelScopeFilter,
    setCitySort,
    setForm,
    setSelectedWorkId,
    setEditingWork,
    setEditingKnowledge,
    setEditingTrip,
    setNotice,
    setError,
    reload,
    perform,
    submitWork,
    submitActivity,
    submitKnowledge,
    submitTravel,
    createReference,
    loadCityDetail,
    clearCityDetail,
    submitCityEdit,
    deleteCity,
  };
}

export type ArchiveData = ReturnType<typeof useArchiveData>;
