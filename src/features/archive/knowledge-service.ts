import type { LifeTraceDatabase } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import type {
  KnowledgeRecord,
  KnowledgeResourceType,
  KnowledgeStatus,
} from "../../db/models";
import {
  requireNonEmptyString,
  validateLocalDate,
  validateNonNegativeNumber,
  validateRating,
} from "../../utils/validation";
import { createId } from "../../utils/id";

export type KnowledgeDomain = {
  id: string;
  name: string;
  emoji: string;
};

/**
 * 首次访问时落库的默认领域。与自定义领域一样可编辑、可删除：
 * 它们只是种子数据，写入后即归用户所有。
 */
export const DEFAULT_KNOWLEDGE_DOMAINS: readonly KnowledgeDomain[] = [
  { id: "domain-default-robot", name: "机器人", emoji: "🤖" },
  { id: "domain-default-control", name: "控制理论", emoji: "🎛️" },
  { id: "domain-default-rl", name: "强化学习", emoji: "🧠" },
  { id: "domain-default-embodied", name: "具身智能", emoji: "🦾" },
  { id: "domain-default-other", name: "其他", emoji: "📦" },
] as const;

/** 新建/编辑领域时可挑选的表情集合。 */
export const DOMAIN_EMOJI_OPTIONS: readonly string[] = [
  "🤖", "🎛️", "🧠", "🦾", "📦", "📐", "🧭", "📊", "🔬", "⚗️", "🧬",
  "🛰️", "💻", "📡", "🧩", "🎨", "📚", "✏️", "🌱", "🔧", "⚙️", "📈",
  "🗂️", "🧮", "🎵", "🌍", "🏛️", "💡", "🎓", "🔭",
];

const DEFAULT_DOMAIN_NAMES = new Set(
  DEFAULT_KNOWLEDGE_DOMAINS.map((domain) => domain.name),
);

const DOMAIN_SETTING_KEY = "knowledge-domains";

function seedDomains(): KnowledgeDomain[] {
  return DEFAULT_KNOWLEDGE_DOMAINS.map((domain) => ({ ...domain }));
}

function isDomainShape(value: unknown): value is KnowledgeDomain {
  return (
    !!value &&
    typeof value === "object" &&
    typeof (value as KnowledgeDomain).id === "string" &&
    typeof (value as KnowledgeDomain).name === "string" &&
    typeof (value as KnowledgeDomain).emoji === "string"
  );
}

/**
 * 与 archive-constants.domainVisual 同哈希、同色板，
 * 保证旧版自定义领域迁移后视觉与此前一致。
 */
const LEGACY_DOMAIN_PALETTE = ["🤖", "📐", "🧭", "📊"];
function legacyDomainEmoji(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash + char.charCodeAt(0)) % 997;
  return LEGACY_DOMAIN_PALETTE[hash % LEGACY_DOMAIN_PALETTE.length];
}

export type KnowledgeRecordDraft = Pick<
  KnowledgeRecord,
  "title" | "studyDate" | "status"
> &
  Partial<
    Pick<
      KnowledgeRecord,
      | "domain"
      | "author"
      | "platform"
      | "resourceType"
      | "rating"
      | "review"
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

const KNOWLEDGE_RESOURCE_TYPES = new Set<KnowledgeResourceType>([
  "book",
  "website",
  "video",
  "other",
]);

export function createKnowledgeService(database: LifeTraceDatabase) {
  const repositories = createRepositories(database);
  const { appSettings, knowledgeRecords } = repositories;

  async function readDomainSetting() {
    return (await appSettings.findBy("key", DOMAIN_SETTING_KEY))[0];
  }

  async function saveDomains(domains: KnowledgeDomain[]): Promise<void> {
    const setting = await readDomainSetting();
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
    if (draft.rating !== undefined) validateRating(draft.rating);
    if (
      draft.resourceType !== undefined &&
      !KNOWLEDGE_RESOURCE_TYPES.has(draft.resourceType)
    ) {
      throw new Error("请选择有效的内容类型。");
    }
    if (draft.domain && !(await getDomainNames()).includes(draft.domain)) {
      throw new Error("请选择领域词表中的项目，或先添加领域。");
    }
  }

  /**
   * 领域词表是可编辑、可删除的全量列表（含原先的默认项）。
   * 首次访问落库默认种子；旧版 string[] 会迁移为对象并补入默认项。
   */
  async function getDomains(): Promise<KnowledgeDomain[]> {
    const setting = await readDomainSetting();
    if (!setting) {
      // 尚未落库：直接返回默认种子，读取路径不写库，避免干扰首屏加载与备份时序。
      // 默认项会在首次增 / 删 / 改时经由 getPersistedDomains 落库。
      return seedDomains();
    }
    const value = setting.value;
    if (
      Array.isArray(value) &&
      value.every((item) => typeof item === "string")
    ) {
      // 旧版只持久化了自定义领域；把默认领域一并落库，使其也可编辑/删除。
      const customNames = value as string[];
      const merged: KnowledgeDomain[] = [
        ...seedDomains(),
        ...customNames
          .filter((name) => !DEFAULT_DOMAIN_NAMES.has(name))
          .map((name) => ({ id: createId(), name, emoji: legacyDomainEmoji(name) })),
      ];
      await appSettings.update(setting.id, { value: merged });
      return merged;
    }
    if (Array.isArray(value) && value.every(isDomainShape)) {
      return value as KnowledgeDomain[];
    }
    throw new Error("领域词表设置格式无效，请检查本地设置数据。");
  }

  async function getDomainNames(): Promise<string[]> {
    return (await getDomains()).map((domain) => domain.name);
  }

  /**
   * 写操作前调用：确保默认种子已落库，使默认项与自定义项一样可被编辑 / 删除。
   * 读取路径（getDomains）不触发落库，保持首屏加载为纯读。
   */
  async function getPersistedDomains(): Promise<KnowledgeDomain[]> {
    const setting = await readDomainSetting();
    if (!setting) {
      const seeded = seedDomains();
      await appSettings.create({ key: DOMAIN_SETTING_KEY, value: seeded });
      return seeded;
    }
    return getDomains();
  }

  return {
    getDomains,
    getDomainNames,

    async addDomain(input: {
      name: string;
      emoji: string;
    }): Promise<KnowledgeDomain[]> {
      const name = requireNonEmptyString(input.name, "domain");
      const emoji = requireNonEmptyString(input.emoji, "emoji");
      const current = await getPersistedDomains();
      if (current.some((domain) => domain.name === name)) return current;
      const next = [...current, { id: createId(), name, emoji }];
      await saveDomains(next);
      return next;
    },

    async updateDomain(
      id: string,
      patch: { name?: string; emoji?: string },
    ): Promise<KnowledgeDomain[]> {
      const current = await getPersistedDomains();
      const target = current.find((domain) => domain.id === id);
      if (!target) throw new Error("要编辑的领域不存在。");
      const nextName =
        patch.name !== undefined
          ? requireNonEmptyString(patch.name, "domain")
          : target.name;
      const nextEmoji =
        patch.emoji !== undefined
          ? requireNonEmptyString(patch.emoji, "emoji")
          : target.emoji;
      if (
        current.some((domain) => domain.id !== id && domain.name === nextName)
      ) {
        throw new Error("已存在同名领域。");
      }
      const renamed = nextName !== target.name;
      const next = current.map((domain) =>
        domain.id === id
          ? { ...domain, name: nextName, emoji: nextEmoji }
          : domain,
      );
      await saveDomains(next);
      if (renamed) {
        // 级联更新引用旧领域名的学习记录，保持分组一致。
        const rows = await knowledgeRecords.getAll();
        await Promise.all(
          rows
            .filter((record) => record.domain === target.name)
            .map((record) =>
              knowledgeRecords.update(record.id, { domain: nextName }),
            ),
        );
      }
      return next;
    },

    async removeDomain(id: string): Promise<KnowledgeDomain[]> {
      const current = await getPersistedDomains();
      const next = current.filter((domain) => domain.id !== id);
      await saveDomains(next);
      return next;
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
              record.author,
              record.platform,
              record.review,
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
      const resourceTypeDistribution: Record<
        KnowledgeResourceType | "unclassified",
        number
      > = { book: 0, website: 0, video: 0, other: 0, unclassified: 0 };
      for (const record of records) {
        if (record.domain)
          domainDistribution[record.domain] =
            (domainDistribution[record.domain] ?? 0) + 1;
        statusDistribution[record.status] += 1;
        const resourceType =
          record.resourceType && KNOWLEDGE_RESOURCE_TYPES.has(record.resourceType)
            ? record.resourceType
            : "unclassified";
        resourceTypeDistribution[resourceType] += 1;
      }
      return {
        recordCount: records.length,
        durationMinutes: records.reduce(
          (sum, record) => sum + (record.durationMinutes ?? 0),
          0,
        ),
        domainDistribution,
        statusDistribution,
        resourceTypeDistribution,
      };
    },
  };
}
