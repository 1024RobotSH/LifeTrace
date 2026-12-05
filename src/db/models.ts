import type { EmojiKey } from "../emotion";

export type EntityBase = {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export type MediaType =
  | "movie"
  | "series"
  | "variety"
  | "documentary"
  | "short"
  | "unknown"
  | "book";
export type MediaStatus =
  "planned" | "in-progress" | "completed" | "paused" | "abandoned";

export type MediaWork = EntityBase & {
  name: string;
  type: MediaType;
  /** 书籍题材（手动输入，如小说 / 传记 / 科普）。 */
  genre?: string;
  authorOrDirector?: string;
  year?: number;
  coverAttachmentId?: string;
  description?: string;
  tagIds: string[];
};

export type MediaActivity = EntityBase & {
  workId: string;
  startDate?: string;
  completionDate?: string;
  status: MediaStatus;
  /** 0.5–5 分，支持半星。 */
  rating?: number;
  review?: string;
  progress?: string;
  timeSpentMinutes?: number;
  attachmentIds: string[];
};

export type KnowledgeStatus = "planned" | "in-progress" | "mastered" | "review";
export type KnowledgeResourceType = "book" | "website" | "video" | "other";
export type KnowledgeRecord = EntityBase & {
  title: string;
  domain?: string;
  /** 作者 / 讲师，支持中英文。 */
  author?: string;
  /** 来源平台：B站 / YouTube / 官网。 */
  platform?: string;
  /** 专业知识内容类型，历史记录为空时归为未分类。 */
  resourceType?: KnowledgeResourceType;
  /** 0.5–5 分，支持半星。 */
  rating?: number;
  /** 一句话点评。 */
  review?: string;
  studyDate: string;
  /** 历史字段：学习时长（新记录不再采集）。 */
  durationMinutes?: number;
  source?: string;
  status: KnowledgeStatus;
  corePoints?: string;
  personalUnderstanding?: string;
  resourceUrl?: string;
  reviewDate?: string;
  tagIds: string[];
  attachmentIds: string[];
};

export type TravelScope = "local" | "out-of-town";
export type TravelRecord = EntityBase & {
  name?: string;
  startDate: string;
  endDate: string;
  scope: TravelScope;
  /** 整个城市的综合评价：0.5–5 分，支持半星。 */
  rating?: number;
  /** 本次旅程住过的酒店，按填写顺序保存。 */
  hotelNames?: string[];
  /** 停车场、位置或费用等补充信息。 */
  parking?: string;
  /** 自由填写的同行人，如“爸爸、妈妈、乐乐一家”。 */
  companionText?: string;
  /** 旧版结构化同行人，保留用于历史记录展示。 */
  companionIds: string[];
  review?: string;
  tagIds: string[];
  attachmentIds: string[];
};

export type City = EntityBase & {
  name: string;
  region?: string;
  country?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
};

export type Place = EntityBase & {
  name: string;
  cityId: string;
  category?: string;
  address?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
};

export type TravelVisit = EntityBase &
  (
    | {
        visitType: "city";
        travelId: string;
        cityId: string;
        placeId?: never;
        visitDate: string;
        review?: string;
        attachmentIds: string[];
      }
    | {
        visitType: "place";
        travelId: string;
        placeId: string;
        cityId?: never;
        visitDate: string;
        review?: string;
        attachmentIds: string[];
      }
  );

export type CompanionRelation = "self" | "family" | "friend" | "other";
export type Companion = EntityBase & {
  name: string;
  relation: CompanionRelation;
  notes?: string;
  avatarAttachmentId?: string;
};

export type EventPeriodUnit = "days" | "months" | "year";
export type AutomaticEventSource =
  | "last-movie"
  | "last-book-completion"
  | "last-knowledge-study"
  | "last-family-trip";
type EventDefinitionFields = {
  name: string;
  category?: string;
  iconKey: EmojiKey;
  showOnHome: boolean;
  enabled: boolean;
  firstOccurredDate?: string;
  companionId?: string;
  period?: {
    unit: EventPeriodUnit;
    value: number;
  };
  reminderThresholdDays?: number;
};
export type EventDefinition = EntityBase &
  EventDefinitionFields &
  (
    | {
        kind?: "independent";
        automaticSource?: never;
      }
    | {
        kind: "automatic";
        automaticSource: AutomaticEventSource;
      }
  );

export type EventOccurrence = EntityBase & {
  eventDefinitionId: string;
  occurrenceDate: string;
  notes?: string;
  attachmentIds: string[];
  companionIds: string[];
};

export type GoalType = "quantity" | "time" | "milestone" | "habit";
export type GoalDataSource = "automatic" | "manual" | "hybrid";
export type GoalStatus = "not-started" | "in-progress" | "completed" | "paused";
export type GoalStatisticPeriod = "week" | "month" | "quarter";

type AnnualGoalFields = {
  name: string;
  year: number;
  goalType: GoalType;
  targetValue?: number;
  unit?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  weight: number;
  dataFilter: {
    dataTypes: string[];
    filters: Record<string, string | number | boolean | string[]>;
  };
  statisticPeriod?: GoalStatisticPeriod;
  milestones?: Array<{ id: string; title: string; completed: boolean }>;
  status: GoalStatus;
};

export type AnnualGoal = EntityBase &
  AnnualGoalFields &
  (
    | {
        dataSource: "automatic";
        currentValue?: never;
        manualIncrement?: never;
      }
    | {
        dataSource: "manual";
        currentValue: number;
        manualIncrement?: never;
      }
    | {
        dataSource: "hybrid";
        currentValue?: never;
        manualIncrement: number;
      }
  );

export type AnnualReflection = EntityBase & {
  year: number;
  proudOf?: string;
  biggestGain?: string;
  regrets?: string;
  memorableExperience?: string;
  messageToLovedOnes?: string;
  nextYearExpectations?: string;
};

export type AnnualReportSnapshot = EntityBase & {
  year: number;
  generatedAt: number;
  appVersion: string;
  statistics: Record<string, unknown>;
  reflection: Omit<AnnualReflection, keyof EntityBase>;
  markdown: string;
};

export type Tag = EntityBase & {
  name: string;
};

export type Attachment = EntityBase & {
  fileName: string;
  mimeType: string;
  size: number;
};

export type AttachmentBlob = {
  attachmentId: string;
  blob: Blob;
};

export type AppSetting = EntityBase & {
  key: string;
  value: unknown;
};

export type EntityCreate<T extends EntityBase> = T extends EntityBase
  ? Omit<T, keyof EntityBase> &
      Partial<Pick<EntityBase, "id" | "createdAt" | "updatedAt" | "deletedAt">>
  : never;
