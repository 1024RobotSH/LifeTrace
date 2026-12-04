import { describe, expect, it } from "vitest";
import type { AnnualReportSnapshot } from "../../db/models";
import {
  buildPaperParagraphs,
  buildSnapshotFileName,
  buildSnapshotHint,
  formatSnapshotDate,
  formatSnapshotDateTime,
  snapshotCountLabel,
} from "./report-view";

function snapshot(id: string): AnnualReportSnapshot {
  return {
    id,
    year: 2026,
    generatedAt: new Date(2026, 11, 1, 9, 5).getTime(),
    appVersion: "1.2.0",
    statistics: {},
    reflection: { year: 2026 },
    markdown: "# 标题\n\n正文",
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  };
}

describe("I-05 报告域纯函数", () => {
  it("快照日期与文件名按本地时间格式化", () => {
    const timestamp = new Date(2026, 11, 1, 9, 5).getTime();
    expect(formatSnapshotDate(timestamp)).toBe("12月1日");
    expect(formatSnapshotDateTime(timestamp)).toBe("2026-12-01 09:05");
    expect(buildSnapshotFileName(2026)).toBe("2026-年度报告.md");
    expect(buildSnapshotHint(2026)).toContain("2026 年度报告已封存");
  });

  it("报告纸正文与 Markdown 同源：去标题/粗体标记，空段丢弃", () => {
    const markdown =
      "## 2026 年度生活报告\n\n这一年，你记录了 **30 部影音作品**。\n\n> 最值得骄傲的事";
    expect(buildPaperParagraphs(markdown)).toEqual([
      "2026 年度生活报告",
      "这一年，你记录了 30 部影音作品。",
      "最值得骄傲的事",
    ]);
    expect(buildPaperParagraphs("\n\n  \n")).toEqual([]);
  });

  it("快照计数文案随列表变化", () => {
    expect(snapshotCountLabel([])).toBe("共 0 份");
    expect(snapshotCountLabel([snapshot("a"), snapshot("b")])).toBe("共 2 份");
  });
});
