import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  City,
  Companion,
  EntityCreate,
  Place,
  TravelRecord,
  TravelScope,
  TravelVisit,
} from "../../db/models";
import { differenceInLocalDays } from "../../utils/date";
import {
  requireNonEmptyString,
  validateLocalDate,
  validateLatitude,
  validateLongitude,
  validateRating,
} from "../../utils/validation";

export type TravelDraft = Pick<
  TravelRecord,
  "startDate" | "endDate" | "scope"
> &
  Partial<
    Pick<
      TravelRecord,
      | "name"
      | "rating"
      | "hotelNames"
      | "parking"
      | "companionText"
      | "companionIds"
      | "review"
      | "tagIds"
      | "attachmentIds"
    >
  >;

export type TravelCreateInput = TravelDraft & {
  cityIds?: string[];
  placeIds?: string[];
};

export type TravelUpdateInput = Partial<TravelDraft> & {
  cityIds?: string[];
  placeIds?: string[];
};

export type CityDraft = Pick<City, "name"> &
  Partial<
    Pick<City, "region" | "country" | "notes" | "latitude" | "longitude">
  >;
export type PlaceDraft = Pick<Place, "name" | "cityId"> &
  Partial<
    Pick<Place, "category" | "address" | "notes" | "latitude" | "longitude">
  >;
export type CompanionDraft = Pick<Companion, "name" | "relation"> &
  Partial<Pick<Companion, "notes" | "avatarAttachmentId">>;

export type CityFootprintSort = "recent" | "count" | "name";

export type CityFootprint = {
  city: City;
  /** 去重后的旅程数（同一旅程内多次城市/景点到访只算一次） */
  visitCount: number;
  /** 最近一次到访日期，无到访时为空串 */
  lastVisitDate: string;
  placeIds: string[];
  photoCount: number;
};

export type CityVisitSummary = {
  travelId: string;
  name: string;
  visitDate: string;
  endDate: string;
  scope: TravelScope;
  rating?: number;
  hotelNames: string[];
  parking?: string;
  review?: string;
  companionText?: string;
  placeNames: string[];
  companionNames: string[];
  photoCount: number;
  photoIds: string[];
};

export type CityDetail = {
  city: City;
  visits: CityVisitSummary[];
  places: Place[];
  visitCount: number;
  placeCount: number;
  photoCount: number;
  /** 该城市所有到访照片的附件 id（按到访时间倒序去重），供 17 的照片格渲染 */
  photoIds: string[];
};

function unique(values: string[] = []): string[] {
  return [...new Set(values)];
}

function cleanTextList(values: string[] = []): string[] {
  return unique(values.map((value) => value.trim()).filter(Boolean));
}

export function createTravelService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const {
    cities,
    companions,
    eventDefinitions,
    places,
    travelRecords,
    travelVisits,
  } = repositories;

  async function validateTravelDates(
    startDate: string,
    endDate: string,
  ): Promise<void> {
    validateLocalDate(startDate, "startDate");
    validateLocalDate(endDate, "endDate");
    if (endDate < startDate)
      throw new RangeError("旅行结束日期不能早于开始日期。");
  }

  async function validateAssociations(
    cityIds: string[] = [],
    placeIds: string[] = [],
    companionIds: string[] = [],
  ): Promise<void> {
    const [cityRows, placeRows, companionRows] = await Promise.all([
      Promise.all(unique(cityIds).map((id) => cities.getById(id))),
      Promise.all(unique(placeIds).map((id) => places.getById(id))),
      Promise.all(unique(companionIds).map((id) => companions.getById(id))),
    ]);
    if (cityRows.some((row) => !row))
      throw new Error("选择的城市不存在或已删除。");
    if (placeRows.some((row) => !row))
      throw new Error("选择的景点不存在或已删除。");
    if (companionRows.some((row) => !row))
      throw new Error("选择的同行人不存在或已删除。");
  }

  async function createVisits(
    travel: TravelRecord,
    cityIds: string[],
    placeIds: string[],
  ): Promise<void> {
    const visits: Array<EntityCreate<TravelVisit>> = [
      ...unique(cityIds).map((cityId) => ({
        visitType: "city" as const,
        travelId: travel.id,
        cityId,
        visitDate: travel.startDate,
        attachmentIds: [],
      })),
      ...unique(placeIds).map((placeId) => ({
        visitType: "place" as const,
        travelId: travel.id,
        placeId,
        visitDate: travel.startDate,
        attachmentIds: [],
      })),
    ];
    for (const visit of visits) await travelVisits.create(visit);
  }

  return {
    async list(
      options: { query?: string; scope?: TravelScope } = {},
    ): Promise<TravelRecord[]> {
      const query = options.query?.trim().toLocaleLowerCase();
      return (await travelRecords.getAll())
        .filter((record) => !options.scope || record.scope === options.scope)
        .filter(
          (record) =>
            !query ||
            `${record.name ?? ""} ${record.review ?? ""}`
              .toLocaleLowerCase()
              .includes(query),
        )
        .sort(
          (a, b) =>
            b.startDate.localeCompare(a.startDate) || b.updatedAt - a.updatedAt,
        );
    },

    async listCities(query = ""): Promise<City[]> {
      const normalizedQuery = query.trim().toLocaleLowerCase();
      return (await cities.getAll())
        .filter(
          (city) =>
            !normalizedQuery ||
            `${city.name} ${city.region ?? ""} ${city.country ?? ""}`
              .toLocaleLowerCase()
              .includes(normalizedQuery),
        )
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    async createCity(draft: CityDraft): Promise<City> {
      const name = requireNonEmptyString(draft.name, "name");
      if (draft.latitude !== undefined) validateLatitude(draft.latitude);
      if (draft.longitude !== undefined) validateLongitude(draft.longitude);
      return cities.create({ ...draft, name });
    },

    async updateCity(
      id: string,
      changes: Partial<CityDraft>,
    ): Promise<boolean> {
      if (changes.name !== undefined)
        changes.name = requireNonEmptyString(changes.name, "name");
      if (changes.latitude !== undefined) validateLatitude(changes.latitude);
      if (changes.longitude !== undefined) validateLongitude(changes.longitude);
      return cities.update(id, changes);
    },

    async deleteCity(id: string): Promise<boolean> {
      return database.transaction(
        "rw",
        database.cities,
        database.places,
        database.travelVisits,
        async () => {
          const city = await cities.getById(id);
          if (!city) return false;
          const [cityPlaces, cityVisits] = await Promise.all([
            places.findBy("cityId", id),
            travelVisits.findBy("cityId", id),
          ]);
          if (cityPlaces.length || cityVisits.length) {
            throw new Error("该城市仍被景点或旅行到访引用，请先解除关联。");
          }
          return cities.softDelete(id);
        },
      );
    },

    async listPlaces(cityId?: string): Promise<Place[]> {
      const rows = cityId
        ? await places.findBy("cityId", cityId)
        : await places.getAll();
      return rows.sort((a, b) => a.name.localeCompare(b.name));
    },

    async createPlace(draft: PlaceDraft): Promise<Place> {
      const name = requireNonEmptyString(draft.name, "name");
      if (!(await cities.getById(draft.cityId))) {
        throw new Error("景点必须关联一个有效城市。");
      }
      if (draft.latitude !== undefined) validateLatitude(draft.latitude);
      if (draft.longitude !== undefined) validateLongitude(draft.longitude);
      return places.create({ ...draft, name });
    },

    async updatePlace(
      id: string,
      changes: Partial<PlaceDraft>,
    ): Promise<boolean> {
      const current = await places.getById(id);
      if (!current) return false;
      if (changes.name !== undefined)
        changes.name = requireNonEmptyString(changes.name, "name");
      if (changes.cityId && !(await cities.getById(changes.cityId))) {
        throw new Error("景点必须关联一个有效城市。");
      }
      if (changes.latitude !== undefined) validateLatitude(changes.latitude);
      if (changes.longitude !== undefined) validateLongitude(changes.longitude);
      return places.update(id, changes);
    },

    async deletePlace(id: string): Promise<boolean> {
      const visits = await travelVisits.findBy("placeId", id);
      if (visits.length)
        throw new Error("该景点仍被旅行到访引用，请先解除关联。");
      return places.softDelete(id);
    },

    async listCompanions(): Promise<Companion[]> {
      const current = await companions.getAll();
      if (!current.some((companion) => companion.relation === "self")) {
        current.push(await companions.create({ name: "我", relation: "self" }));
      }
      return current.sort((a, b) => a.name.localeCompare(b.name));
    },

    async createCompanion(draft: CompanionDraft): Promise<Companion> {
      return companions.create({
        ...draft,
        name: requireNonEmptyString(draft.name, "name"),
      });
    },

    async updateCompanion(
      id: string,
      changes: Partial<CompanionDraft>,
    ): Promise<boolean> {
      if (changes.name !== undefined)
        changes.name = requireNonEmptyString(changes.name, "name");
      return companions.update(id, changes);
    },

    async deleteCompanion(id: string): Promise<boolean> {
      const [trips, definitions] = await Promise.all([
        travelRecords.getAll(),
        eventDefinitions.findBy("companionId", id),
      ]);
      if (
        trips.some((trip) => trip.companionIds.includes(id)) ||
        definitions.length
      ) {
        throw new Error("该同行人仍被旅行或事件配置引用，请先解除关联。");
      }
      return companions.softDelete(id);
    },

    async createTravel(draft: TravelCreateInput): Promise<TravelRecord> {
      await validateTravelDates(draft.startDate, draft.endDate);
      if (draft.rating !== undefined) validateRating(draft.rating);
      const {
        cityIds: selectedCityIds,
        placeIds: selectedPlaceIds,
        ...travelDraft
      } = draft;
      const cityIds = unique(selectedCityIds);
      const placeIds = unique(selectedPlaceIds);
      const companionIds = unique(draft.companionIds);
      await validateAssociations(cityIds, placeIds, companionIds);

      return database.transaction(
        "rw",
        database.travelRecords,
        database.travelVisits,
        database.cities,
        database.places,
        database.companions,
        async () => {
          const travel = await travelRecords.create({
            ...travelDraft,
            name: travelDraft.name?.trim() || undefined,
            hotelNames: cleanTextList(draft.hotelNames),
            parking: draft.parking?.trim() || undefined,
            companionText: draft.companionText?.trim() || undefined,
            companionIds,
            tagIds: draft.tagIds ?? [],
            attachmentIds: draft.attachmentIds ?? [],
          });
          await createVisits(travel, cityIds, placeIds);
          return travel;
        },
      );
    },

    async updateTravel(
      id: string,
      changes: TravelUpdateInput,
    ): Promise<boolean> {
      const current = await travelRecords.getById(id);
      if (!current) return false;
      const {
        cityIds: selectedCityIds,
        placeIds: selectedPlaceIds,
        ...recordChanges
      } = changes;
      const startDate = changes.startDate ?? current.startDate;
      const endDate = changes.endDate ?? current.endDate;
      await validateTravelDates(startDate, endDate);
      if (changes.rating !== undefined) validateRating(changes.rating);
      const normalizedChanges: Partial<TravelDraft> = { ...recordChanges };
      if (changes.name !== undefined) {
        normalizedChanges.name = changes.name.trim() || undefined;
      }
      if (changes.hotelNames !== undefined) {
        normalizedChanges.hotelNames = cleanTextList(changes.hotelNames);
      }
      if (changes.parking !== undefined) {
        normalizedChanges.parking = changes.parking.trim() || undefined;
      }
      if (changes.companionText !== undefined) {
        normalizedChanges.companionText =
          changes.companionText.trim() || undefined;
      }
      const cityIds =
        selectedCityIds === undefined ? undefined : unique(selectedCityIds);
      const placeIds =
        selectedPlaceIds === undefined ? undefined : unique(selectedPlaceIds);
      const companionIds = unique(changes.companionIds ?? current.companionIds);
      const previousDetails =
        cityIds || placeIds ? await this.getTravelDetails(id) : undefined;
      if (cityIds || placeIds || changes.companionIds) {
        await validateAssociations(
          cityIds ?? previousDetails?.cityIds ?? [],
          placeIds ?? previousDetails?.placeIds ?? [],
          companionIds,
        );
      }

      return database.transaction(
        "rw",
        database.travelRecords,
        database.travelVisits,
        database.cities,
        database.places,
        database.companions,
        async () => {
          const updated = await travelRecords.update(id, {
            ...normalizedChanges,
            companionIds,
          });
          if (!updated) return false;
          if (cityIds || placeIds) {
            const existingVisits = await travelVisits.findBy("travelId", id);
            for (const visit of existingVisits)
              await travelVisits.softDelete(visit.id);
            const travel = await travelRecords.getById(id);
            if (travel) {
              await createVisits(
                travel,
                cityIds ?? previousDetails?.cityIds ?? [],
                placeIds ?? previousDetails?.placeIds ?? [],
              );
            }
          }
          return true;
        },
      );
    },

    async deleteTravel(id: string): Promise<boolean> {
      return database.transaction(
        "rw",
        database.travelRecords,
        database.travelVisits,
        async () => {
          const travel = await travelRecords.getById(id);
          if (!travel) return false;
          const visits = await travelVisits.findBy("travelId", id);
          for (const visit of visits) await travelVisits.softDelete(visit.id);
          return travelRecords.softDelete(id);
        },
      );
    },

    async getTravelDetails(id: string) {
      const travel = await travelRecords.getById(id);
      if (!travel) return undefined;
      const visits = await travelVisits.findBy("travelId", id);
      const [allCities, allPlaces, allCompanions] = await Promise.all([
        cities.getAll(),
        places.getAll(),
        companions.getAll(),
      ]);
      const cityById = new Map(allCities.map((city) => [city.id, city]));
      const placeById = new Map(allPlaces.map((place) => [place.id, place]));
      const companionById = new Map(
        allCompanions.map((companion) => [companion.id, companion]),
      );
      return {
        travel,
        visits,
        cityIds: visits.flatMap((visit) =>
          visit.visitType === "city" ? [visit.cityId] : [],
        ),
        placeIds: visits.flatMap((visit) =>
          visit.visitType === "place" ? [visit.placeId] : [],
        ),
        cityNames: visits.flatMap((visit) => {
          const cityId =
            visit.visitType === "city"
              ? visit.cityId
              : placeById.get(visit.placeId)?.cityId;
          const city = cityId ? cityById.get(cityId) : undefined;
          return city ? [city.name] : [];
        }),
        placeNames: visits.flatMap((visit) =>
          visit.visitType === "place" && placeById.has(visit.placeId)
            ? [placeById.get(visit.placeId)!.name]
            : [],
        ),
        companionNames: travel.companionIds.flatMap((companionId) => {
          const companion = companionById.get(companionId);
          return companion ? [companion.name] : [];
        }),
      };
    },

    /**
     * 城市足迹：以「城市」为行聚合到访历史。
     * 计数口径与 getStatistics().uniqueCityCount 对齐——城市级到访与景点级
     * 到访（按景点所属城市归属）都计入；同一旅程内重复出现只算一次到访。
     */
    async listCityFootprints(
      options: { sort?: CityFootprintSort } = {},
    ): Promise<CityFootprint[]> {
      const [allCities, allPlaces, allTrips, allVisits] = await Promise.all([
        cities.getAll(),
        places.getAll(),
        travelRecords.getAll(),
        travelVisits.getAll(),
      ]);
      const cityById = new Map(allCities.map((city) => [city.id, city]));
      const placeById = new Map(allPlaces.map((place) => [place.id, place]));
      const tripById = new Map(allTrips.map((trip) => [trip.id, trip]));

      const accumulators = new Map<
        string,
        {
          tripIds: Set<string>;
          placeIds: Set<string>;
          lastVisitDate: string;
          photoCount: number;
        }
      >();

      for (const visit of allVisits) {
        const trip = tripById.get(visit.travelId);
        if (!trip) continue;
        const cityId =
          visit.visitType === "city"
            ? visit.cityId
            : placeById.get(visit.placeId)?.cityId;
        if (!cityId || !cityById.has(cityId)) continue;

        let accumulator = accumulators.get(cityId);
        if (!accumulator) {
          accumulator = {
            tripIds: new Set<string>(),
            placeIds: new Set<string>(),
            lastVisitDate: "",
            photoCount: 0,
          };
          accumulators.set(cityId, accumulator);
        }
        accumulator.tripIds.add(trip.id);
        if (visit.visitType === "place")
          accumulator.placeIds.add(visit.placeId);
        const visitDate = visit.visitDate || trip.startDate;
        if (visitDate > accumulator.lastVisitDate)
          accumulator.lastVisitDate = visitDate;
        accumulator.photoCount += visit.attachmentIds.length;
      }

      const footprints: CityFootprint[] = [...accumulators.entries()].map(
        ([cityId, accumulator]) => ({
          city: cityById.get(cityId)!,
          visitCount: accumulator.tripIds.size,
          lastVisitDate: accumulator.lastVisitDate,
          placeIds: [...accumulator.placeIds],
          photoCount: accumulator.photoCount,
        }),
      );

      const sort = options.sort ?? "recent";
      return footprints.sort((a, b) => {
        if (sort === "name") return a.city.name.localeCompare(b.city.name);
        if (sort === "count")
          return (
            b.visitCount - a.visitCount ||
            b.lastVisitDate.localeCompare(a.lastVisitDate)
          );
        return (
          b.lastVisitDate.localeCompare(a.lastVisitDate) ||
          b.visitCount - a.visitCount ||
          a.city.name.localeCompare(b.city.name)
        );
      });
    },

    /** 城市详情：到访时间轴（按旅程聚合）+ 去过的景点 + 统计。 */
    async getCityDetail(cityId: string): Promise<CityDetail | undefined> {
      const city = await cities.getById(cityId);
      if (!city) return undefined;

      const [allTrips, allVisits, allPlaces, allCompanions] = await Promise.all([
        travelRecords.getAll(),
        travelVisits.getAll(),
        places.getAll(),
        companions.getAll(),
      ]);
      const tripById = new Map(allTrips.map((trip) => [trip.id, trip]));
      const placeById = new Map(allPlaces.map((place) => [place.id, place]));
      const companionById = new Map(
        allCompanions.map((companion) => [companion.id, companion]),
      );

      const grouped = new Map<
        string,
        {
          trip: TravelRecord;
          visitDate: string;
          placeNames: string[];
          placeIds: string[];
          photoCount: number;
          photoIds: string[];
        }
      >();

      for (const visit of allVisits) {
        const trip = tripById.get(visit.travelId);
        if (!trip) continue;
        const belongsToCity =
          visit.visitType === "city"
            ? visit.cityId === cityId
            : placeById.get(visit.placeId)?.cityId === cityId;
        if (!belongsToCity) continue;

        let entry = grouped.get(trip.id);
        if (!entry) {
          entry = {
            trip,
            visitDate: visit.visitDate || trip.startDate,
            placeNames: [],
            placeIds: [],
            photoCount: 0,
            photoIds: [],
          };
          grouped.set(trip.id, entry);
        }
        if (visit.visitType === "place") {
          const place = placeById.get(visit.placeId);
          if (place) {
            entry.placeNames.push(place.name);
            entry.placeIds.push(place.id);
          }
        }
        if ((visit.visitDate || trip.startDate) > entry.visitDate)
          entry.visitDate = visit.visitDate || trip.startDate;
        entry.photoCount += visit.attachmentIds.length;
        entry.photoIds.push(...visit.attachmentIds);
      }

      const visits = [...grouped.values()]
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
        .map((entry) => ({
          travelId: entry.trip.id,
          name: entry.trip.name ?? "",
          visitDate: entry.visitDate,
          endDate: entry.trip.endDate,
          scope: entry.trip.scope,
          rating: entry.trip.rating,
          hotelNames: entry.trip.hotelNames ?? [],
          parking: entry.trip.parking,
          review: entry.trip.review,
          companionText: entry.trip.companionText,
          placeNames: unique(entry.placeNames),
          companionNames: entry.trip.companionIds.flatMap((companionId) => {
            const companion = companionById.get(companionId);
            return companion ? [companion.name] : [];
          }),
          photoCount: entry.photoCount,
          photoIds: unique(entry.photoIds),
        }));

      const cityPlaces = allPlaces
        .filter((place) => place.cityId === cityId)
        .sort((a, b) => a.name.localeCompare(b.name));

      const visitedPlaceIds = new Set(
        [...grouped.values()].flatMap((entry) => entry.placeIds),
      );

      return {
        city,
        visits,
        places: cityPlaces,
        visitCount: visits.length,
        placeCount: visitedPlaceIds.size,
        photoCount: visits.reduce((sum, visit) => sum + visit.photoCount, 0),
        photoIds: unique(visits.flatMap((visit) => visit.photoIds)),
      };
    },

    async updateVisitAttachments(
      id: string,
      attachmentIds: string[],
    ): Promise<boolean> {
      const visit = await travelVisits.getById(id);
      if (!visit) throw new Error("到访记录不存在或已删除。");
      return travelVisits.update(id, {
        attachmentIds: unique(attachmentIds),
      });
    },

    async getStatistics(year?: number) {
      const allTrips = await travelRecords.getAll();
      const trips =
        year === undefined
          ? allTrips
          : allTrips.filter((trip) => trip.startDate.startsWith(`${year}-`));
      const tripIds = new Set(trips.map((trip) => trip.id));
      const visits = (await travelVisits.getAll()).filter((visit) =>
        tripIds.has(visit.travelId),
      );
      const allPlaces = await places.getAll();
      const placeById = new Map(allPlaces.map((place) => [place.id, place]));
      const cityIds = new Set<string>();
      const placeIds = new Set<string>();
      const hotelNames = new Set<string>();
      let cityVisitCount = 0;
      let placeVisitCount = 0;

      for (const visit of visits) {
        if (visit.visitType === "city") {
          cityIds.add(visit.cityId);
          cityVisitCount += 1;
        } else {
          placeIds.add(visit.placeId);
          placeVisitCount += 1;
          const place = placeById.get(visit.placeId);
          if (place) cityIds.add(place.cityId);
        }
      }

      const companionCounts: Record<string, number> = {};
      for (const trip of trips) {
        for (const name of trip.hotelNames ?? []) {
          const trimmed = name.trim();
          if (trimmed) hotelNames.add(trimmed);
        }
        for (const companionId of new Set(trip.companionIds)) {
          companionCounts[companionId] =
            (companionCounts[companionId] ?? 0) + 1;
        }
      }

      return {
        tripCount: trips.length,
        travelDays: trips.reduce(
          (sum, trip) =>
            sum + differenceInLocalDays(trip.startDate, trip.endDate) + 1,
          0,
        ),
        uniqueCityCount: cityIds.size,
        uniquePlaceCount: placeIds.size,
        uniqueHotelCount: hotelNames.size,
        cityVisitCount,
        placeVisitCount,
        companionCounts,
      };
    },
  };
}
