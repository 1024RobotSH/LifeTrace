import type { MediaWork } from "../../db/models";
import {
  SAVED_MESSAGE,
  RETURN_HINT,
  activityCaption,
  bookProgress,
  entryCaption,
  entryTabs,
  entryTitle,
  starParts,
  tabClass,
  visitTypeClass,
  workIcon,
  workPickerGroupTitle,
  workPickerMeta,
} from "./entry-view";

const baseWork: MediaWork = {
  id: "w1",
  name: "星际穿越",
  type: "movie",
  authorOrDirector: "诺兰",
  tagIds: [],
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
};

describe("I-06 录入域纯函数", () => {
  it("四类页签齐全且顺序固定", () => {
    expect(entryTabs.map((tab) => tab.kind)).toEqual([
      "media",
      "book",
      "knowledge",
      "travel",
    ]);
    expect(entryTabs.map((tab) => tab.label)).toEqual([
      "🎬 影音",
      "📖 书籍",
      "🧠 知识",
      "✈️ 旅行",
    ]);
  });

  it("页签选中态：命中 on，否则无 on", () => {
    expect(tabClass("media", "media")).toBe("t on");
    expect(tabClass("book", "media")).toBe("t");
    expect(tabClass("travel", "travel")).toBe("t on");
  });

  it("标题四类一致，副标题按旅行差异化", () => {
    expect(entryTitle).toBe("记一笔 ✨");
    expect(entryCaption("media")).toBe("把这一刻好好收藏起来～");
    expect(entryCaption("book")).toBe("把这一刻好好收藏起来～");
    expect(entryCaption("travel")).toContain("跨年按开始日期归属");
  });

  it("starParts：0→空实心+5空，3→3实心+2空，越界夹取", () => {
    expect(starParts(0)).toEqual({ filled: "", off: "★★★★★" });
    expect(starParts(3)).toEqual({ filled: "★★★", off: "★★" });
    expect(starParts(5)).toEqual({ filled: "★★★★★", off: "" });
    expect(starParts(9)).toEqual({ filled: "★★★★★", off: "" });
    expect(starParts(-2)).toEqual({ filled: "", off: "★★★★★" });
  });

  it("关联作品副文案：有作者/次数与无记录两分支", () => {
    expect(workPickerMeta(baseWork, 2)).toBe(
      "电影 · 诺兰 · 已记录 2 次观看",
    );
    expect(workPickerMeta(baseWork, 0)).toBe("电影 · 诺兰 · 尚无记录");
    expect(workPickerMeta({ ...baseWork, authorOrDirector: undefined }, 1)).toBe(
      "电影 · 已记录 1 次观看",
    );
  });

  it("关联作品分组头：有词带匹配，空词给通用", () => {
    expect(workPickerGroupTitle("  星际  ")).toBe("已有作品 · 匹配「星际」");
    expect(workPickerGroupTitle("  ")).toBe("已有作品");
  });

  it("观看序号副标题至少第 1 次", () => {
    expect(activityCaption("星际穿越", 3)).toBe("星际穿越 · 第 3 次");
    expect(activityCaption("星际穿越", 0)).toBe("星际穿越 · 第 1 次");
  });

  it("书籍进度占位与完整态", () => {
    expect(bookProgress()).toBe("设置阅读进度");
    expect(bookProgress(8)).toBe("设置阅读进度");
    expect(bookProgress(8, 12)).toBe("第 8 章 / 共 12 章");
  });

  it("到访类型选中态", () => {
    expect(visitTypeClass("city", "city")).toBe("pill-demo on");
    expect(visitTypeClass("place", "city")).toBe("pill-demo");
  });

  it("作品图标按类型，保存文案与返回脚注固定", () => {
    expect(workIcon("book")).toBe("📖");
    expect(workIcon("movie")).toBe("🎬");
    expect(SAVED_MESSAGE).toContain("记好啦");
    expect(RETURN_HINT).toBe("即将返回列表…");
  });
});
