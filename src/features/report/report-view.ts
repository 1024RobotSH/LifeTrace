import type { AnnualReportSnapshot } from "../../db/models";

/** 报告域纯函数：文案与版式取值唯一来源（I-05 D6 不改统计口径） */

export function formatSnapshotDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatSnapshotDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function buildSnapshotFileName(year: number): string {
  return `${year}-年度报告.md`;
}

export function buildSnapshotHint(year: number): string {
  return `${year} 年度报告已封存，随时可以回顾 ✨`;
}

/**
 * 报告纸正文：直接来自同一份 Markdown（去标记），保证预览 / 复制 / 导出 / 打印内容一致。
 */
export function buildPaperParagraphs(markdown: string): string[] {
  return markdown
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/^>\s*/gm, "")
        .replace(/^-\s+/gm, "")
        .trim(),
    )
    .filter((block) => block.length > 0);
}

export function snapshotCountLabel(snapshots: AnnualReportSnapshot[]): string {
  return `共 ${snapshots.length} 份`;
}
