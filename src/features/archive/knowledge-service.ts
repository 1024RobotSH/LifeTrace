import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type { KnowledgeRecord, KnowledgeStatus } from "../../db/models";
import {
  requireNonEmptyString,
  validateLocalDate,
  validateNonNegativeNumber,
} from "../../utils/validation";

export const DEFAULT_KNOWLEDGE_DOMAINS = [
  "机器人",
  "控制理论",
  "强化学习",
  "具身智能",
  "其他",
] as const;

const DOMAIN_SETTING_KEY = "knowledge-domains";

export type KnowledgeRecordDraft = Pick<
  KnowledgeRecord,
  "title" | "studyDate" | "status"
> &
  Partial<
    Pick<
      KnowledgeRecord,
      | "domain"
      | "durationMinutes"
      | "source"
      | "corePoints"
      | "personalUnderstanding"
      | "resourceUrl"
      | "reviewDate"
      | "tagIds"
      | "attachmentIds"
    >
  >;

export type KnowledgeFilters = {
  query?: string;
  domain?: string;
  status?: KnowledgeStatus;
  startDate?: string;
  endDate?: string;
  tagId?: string;
};

export function createKnowledgeService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const { appSettings, knowledgeRecords } = repositories;

  async function getSavedDomains(): Promise<string[]> {
    const setting = (await appSettings.findBy("key", DOMAIN_SETTING_KEY))[0];
    if (!setting) return [];
    if (
      !Array.isArray(setting.value) ||
      !setting.value.every((value) => typeof value === "string")
    ) {
      throw new Error("领域词表设置格式无效，请检查本地设置数据。");
    }
    return setting.value;
  }

  async function saveCustomDomains(domains: string[]): Promise<void> {
    const setting = (await appSettings.findBy("key", DOMAIN_SETTING_KEY))[0];
    if (setting) {
      await appSettings.update(setting.id, { value: domains });
      return;
    }
    await appSettings.create({ key: DOMAIN_SETTING_KEY, value: domains });
  }

  async function validateDraft(draft: KnowledgeRecordDraft): Promise<void> {
    requireNonEmptyString(draft.title, "title");
    validateLocalDate(draft.studyDate, "studyDate");
    if (draft.reviewDate) validateLocalDate(draft.reviewDate, "reviewDate");
    if (draft.durationMinutes !== undefined) {
      validateNonNegativeNumber(draft.durationMinutes, "durationMinutes");
    }
    if (draft.domain && !(await getDomains()).includes(draft.domain)) {
      throw new Error("请选择领域词表中的项目，或先添加自定义领域。");
    }
  }

  async function getDomains(): Promise<string[]> {
    const savedDomains = await getSavedDomains();
    return [...DEFAULT_KNOWLEDGE_DOMAINS, ...savedDomains].filter(
      (domain, index, all) => all.indexOf(domain) === index,
    );
  }

  return {
    getDomains,

    async addDomain(value: string): Promise<string[]> {
      const domain = requireNonEmptyString(value, "domain");
      const current = await getDomains();
      if (current.includes(domain)) return current;
      await saveCustomDomains([...(await getSavedDomains()), domain]);
      return getDomains();
    },

    async removeDomain(value: string): Promise<string[]> {
      if (DEFAULT_KNOWLEDGE_DOMAINS.includes(value as (typeof DEFAULT_KNOWLEDGE_DOMAINS)[number])) {
        throw new Error("默认领域不可删除。");
      }
      const saved = await getSavedDomains();
      await saveCustomDomains(saved.filter((domain) => domain !== value));
      return getDomains();
    },

    async list(filters: KnowledgeFilters = {}): Promise<KnowledgeRecord[]> {
      const query = filters.query?.trim().toLocaleLowerCase();
      return (await knowledgeRecords.getAll())
        .filter((record) => !filters.domain || record.domain === filters.domain)
        .filter((record) => !filters.status || record.status === filters.status)
        .filter(
          (record) =>
            !filters.startDate || record.studyDate >= filters.startDate,
        )
        .filter(
          (record) => !filters.endDate || record.studyDate <= filters.endDate,
        )
        .filter(
          (record) => !filters.tagId || record.tagIds.includes(filters.tagId),
        )
        .filter(
          (record) =>
            !query ||
            [
              record.title,
              record.corePoints,
              record.personalUnderstanding,
              record.source,
            ].some((value) => value?.toLocaleLowerCase().includes(query)),
        )
        .sort(
          (a, b) =>
            b.studyDate.localeCompare(a.studyDate) || b.updatedAt - a.updatedAt,
        );
    },

    async create(draft: KnowledgeRecordDraft): Promise<KnowledgeRecord> {
      await validateDraft(draft);
      return knowledgeRecords.create({
        ...draft,
        title: requireNonEmptyString(draft.title, "title"),
        tagIds: draft.tagIds ?? [],
        attachmentIds: draft.attachmentIds ?? [],
      });
    },

    async update(
      id: string,
      changes: Partial<KnowledgeRecordDraft>,
    ): Promise<boolean> {
      const current = await knowledgeRecords.getById(id);
      if (!current) return false;
      const next = { ...current, ...changes };
      await validateDraft(next);
      if (changes.title !== undefined) {
        changes.title = requireNonEmptyString(changes.title, "title");
      }
      return knowledgeRecords.update(id, changes);
    },

    async delete(id: string): Promise<boolean> {
      return knowledgeRecords.softDelete(id);
    },

    async getStatistics(year: number) {
      const records = (await knowledgeRecords.getAll()).filter((record) =>
        record.studyDate.startsWith(`${year}-`),
      );
      const domainDistribution: Record<string, number> = {};
      const statusDistribution: Record<KnowledgeStatus, number> = {
        planned: 0,
        "in-progress": 0,
        mastered: 0,
        review: 0,
      };
      for (const record of records) {
        if (record.domain)
          domainDistribution[record.domain] =
            (domainDistribution[record.domain] ?? 0) + 1;
        statusDistribution[record.status] += 1;
      }
      return {
        recordCount: records.length,
        durationMinutes: records.reduce(
          (sum, record) => sum + (record.durationMinutes ?? 0),
          0,
        ),
        domainDistribution,
        statusDistribution,
      };
    },
  };
}
