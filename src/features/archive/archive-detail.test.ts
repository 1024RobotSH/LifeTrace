import { describe, expect, it } from "vitest";
import type {
  KnowledgeRecord,
  MediaActivity,
  MediaWork,
} from "../../db/models";
import { buildKnowledgeDetail, buildWorkDetail } from "./detail-service";

const STAMP = 1_766_000_000_000;
const base = { createdAt: STAMP, updatedAt: STAMP, deletedAt: null };
const BADGE_TONES = ["mint", "lemon", "orange", "blue", "coral"];

function makeWork(overrides: Partial<MediaWork> = {}): MediaWork {
  return {
    ...base,
    id: "work-1",
    name: "星际穿越",
    type: "movie",
    authorOrDirector: "克里斯托弗·诺兰",
    year: 2014,
    tagIds: ["tag-1"],
    ...overrides,
  };
}

function makeActivity(overrides: Partial<MediaActivity> = {}): MediaActivity {
  return {
    ...base,
    id: "activity-1",
    workId: "work-1",
    status: "completed",
    completionDate: "2026-11-30",
    attachmentIds: [],
    ...overrides,
  };
}

function makeKnowledge(
  overrides: Partial<KnowledgeRecord> = {},
): KnowledgeRecord {
  return {
    ...base,
    id: "knowledge-1",
    title: "具身智能：模仿学习",
    domain: "机器人",
    studyDate: "2026-11-20",
    status: "in-progress",
    tagIds: [],
    attachmentIds: [],
    ...overrides,
  };
}

describe("buildWorkDetail（屏 8）", () => {
  it("拼接类型 / 作者 / 年份，输出状态、评分、标签三个徽标", () => {
    const work = makeWork();
    const detail = buildWorkDetail({
      work,
      works: [work],
      activities: [makeActivity({ rating: 5 })],
      tagNames: { "tag-1": "科幻" },
    });
    expect(detail.subtitle).toBe("电影 · 克里斯托弗·诺兰 · 2014");
    expect(detail.badges.map((badge) => badge.label)).toEqual([
      "✅ 已完成",
      "⭐ 5.0",
      "🏷️ 科幻",
    ]);
    expect(detail.badges.map((badge) => badge.tone)).toEqual([
      "mint",
      "lemon",
      "orange",
    ]);
    expect(detail.note).toBe(
      "作品数 1 · 观看 1 次 · 同一作品多次观看不重复建档 🔗",
    );
  });

  it("时间轴按日期降序，星星数与点评、进度、附件原样保留", () => {
    const work = makeWork();
    const detail = buildWorkDetail({
      work,
      works: [work],
      activities: [
        makeActivity({
          id: "a-old",
          completionDate: "2026-05-12",
          rating: 4,
          review: "第一次看",
          progress: "已看 2 / 共 12 集",
          attachmentIds: ["photo-1"],
        }),
        makeActivity({
          id: "a-new",
          completionDate: "2026-11-30",
          status: "in-progress",
          startDate: "2026-11-28",
          rating: 5,
        }),
      ],
      tagNames: {},
    });
    expect(detail.timeline.map((item) => item.id)).toEqual(["a-new", "a-old"]);
    expect(detail.timeline[0].date).toBe("2026.11.30");
    expect(detail.timeline[0].statusLabel).toBe("进行中");
    expect(detail.timeline[0].stars).toBe("⭐⭐⭐⭐⭐");
    expect(detail.timeline[1].date).toBe("2026.05.12");
    expect(detail.timeline[1].review).toBe("第一次看");
    expect(detail.timeline[1].progress).toBe("已看 2 / 共 12 集");
    expect(detail.timeline[1].attachmentIds).toEqual(["photo-1"]);
    expect(detail.watchCount).toBe(2);
  });

  it("无行为记录时降级不塌陷：徽标、空时间轴、说明卡仍完整", () => {
    const work = makeWork({ tagIds: [] });
    const detail = buildWorkDetail({
      work,
      works: [work],
      activities: [makeActivity({ workId: "other-work" })],
      tagNames: {},
    });
    expect(detail.badges.map((badge) => badge.label)).toEqual([
      "暂无记录",
      "⭐ 未评分",
      "🏷️ 未分类",
    ]);
    expect(detail.timeline).toEqual([]);
    expect(detail.watchCount).toBe(0);
    expect(detail.note).toContain("观看 0 次");
  });

  it("标签名缺失或副标题字段缺省时按占位文案降级", () => {
    const work = makeWork({
      tagIds: ["unknown-tag"],
      authorOrDirector: undefined,
      year: undefined,
    });
    const detail = buildWorkDetail({
      work,
      works: [work],
      activities: [],
      tagNames: {},
    });
    expect(detail.subtitle).toBe("电影");
    expect(detail.badges[2].label).toBe("🏷️ 未分类");
  });

  it("作品数按同名同类型归并，徽标 tone 均在合法档位内", () => {
    const work = makeWork();
    const duplicate = makeWork({ id: "work-2" });
    const otherType = makeWork({ id: "work-3", type: "book" });
    const detail = buildWorkDetail({
      work,
      works: [work, duplicate, otherType],
      activities: [makeActivity({ status: "abandoned" })],
      tagNames: {},
    });
    expect(detail.workCount).toBe(2);
    expect(detail.note).toContain("作品数 2");
    expect(detail.badges[0].tone).toBe("coral");
    for (const badge of detail.badges) {
      expect(BADGE_TONES).toContain(badge.tone);
    }
  });
});

describe("buildKnowledgeDetail（屏 16）", () => {
  it("同标题归为一个知识点，累计时长与学习次数来自整组", () => {
    const record = makeKnowledge({ durationMinutes: 90 });
    const sibling = makeKnowledge({
      id: "knowledge-2",
      studyDate: "2026-11-26",
      durationMinutes: 120,
      status: "mastered",
    });
    const unrelated = makeKnowledge({
      id: "knowledge-3",
      title: "另一条知识",
      durationMinutes: 600,
    });
    const detail = buildKnowledgeDetail({
      record,
      records: [record, sibling, unrelated],
    });
    expect(detail.durationLabel).toBe("3.5h");
    expect(detail.studyCount).toBe(2);
    expect(detail.badges.map((badge) => badge.tone)).toEqual([
      "mint",
      "blue",
    ]);
    for (const badge of detail.badges) {
      expect(BADGE_TONES).toContain(badge.tone);
    }
  });

  it("核心要点按换行拆段，来源与元信息过滤空值", () => {
    const record = makeKnowledge({
      corePoints: "行为克隆简单直接\n分布偏移是主要缺点\n\nDAgger 缓解协变量偏移",
      personalUnderstanding: "先从专家数据起步，再补交互纠正。",
      source: "CS 285 讲义",
      reviewDate: "2026-12-10",
      resourceUrl: "https://example.com/note",
      attachmentIds: ["photo-1", "photo-2"],
    });
    const detail = buildKnowledgeDetail({ record, records: [record] });
    expect(detail.notes.map((section) => section.heading)).toEqual([
      "核心要点",
      "个人理解",
      "资料来源",
    ]);
    expect(detail.notes[0].paragraphs).toHaveLength(3);
    expect(detail.meta).toEqual([
      "学习日期 2026-11-20",
      "复习日期 2026-12-10",
      "资料链接 https://example.com/note",
    ]);
    expect(detail.attachmentIds).toEqual(["photo-1", "photo-2"]);
  });

  it("无可选字段时笔记为空、附件为空表、时长为 0h", () => {
    const record = makeKnowledge({ domain: undefined });
    const detail = buildKnowledgeDetail({ record, records: [record] });
    expect(detail.notes).toEqual([]);
    expect(detail.attachmentIds).toEqual([]);
    expect(detail.durationLabel).toBe("0h");
    expect(detail.studyCount).toBe(1);
    expect(detail.meta).toEqual(["学习日期 2026-11-20"]);
    expect(detail.badges[0].label).toContain("未分类");
  });

  it("状态 tone 按状态映射，徽标 tone 均在合法档位内", () => {
    for (const [status, tone] of [
      ["mastered", "mint"],
      ["review", "orange"],
      ["planned", "lemon"],
    ] as const) {
      const record = makeKnowledge({ status });
      const detail = buildKnowledgeDetail({ record, records: [record] });
      expect(detail.badges[1].label).toBe(
        status === "mastered" ? "已掌握" : status === "review" ? "待复习" : "计划中",
      );
      expect(detail.badges[1].tone).toBe(tone);
      for (const badge of detail.badges) {
        expect(BADGE_TONES).toContain(badge.tone);
      }
    }
  });
});
