import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
);
const read = (rel: string) =>
  readFileSync(path.join(ROOT, rel), "utf-8").replace(/\r\n/g, "\n");
const css = read("src/features/report/report-overlay.css").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);
const sharedCss = (
  read("src/styles/components.css") + read("src/features/archive/archive.css")
).replace(/\/\*[\s\S]*?\*\//g, "");
const page = read("src/features/report/ReportPage.tsx");
const reflection = read("src/features/report/ReportReflectionForm.tsx");
const preview = read("src/features/report/ReportPreview.tsx");
const exportView = read("src/features/report/ReportExport.tsx");
const snapshots = read("src/features/report/ReportSnapshots.tsx");

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

function decl(body: string, prop: string): string | undefined {
  return body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1].trim();
}

describe("I-05 报告域结构守卫", () => {
  it("屏 5 结构件：封面 / 统计栅格 / 总结卡 / 生成报告按钮", () => {
    for (const token of [
      'className="report-cover"',
      'className="statgrid"',
      'className="report-reflection-cards"',
      "✨ 生成年度报告",
    ]) {
      expect(page).toContain(token);
    }
  });

  it("§7.2 #25 报告纸：gutter / surface / r-md / padding 20 / min-height 340 / border", () => {
    const paper = block(".paper-preview");
    expect(decl(paper, "margin")).toBe("8px var(--gutter)");
    expect(decl(paper, "background")).toBe("var(--surface)");
    expect(decl(paper, "border-radius")).toBe("var(--r-md)");
    expect(decl(paper, "padding")).toBe("20px");
    expect(decl(paper, "min-height")).toBe("340px");
    expect(decl(paper, "border")).toBe("1px solid var(--line)");
    expect(decl(block(".paper-preview .yr"), "font-size")).toBe("var(--fs-26)");
    expect(preview).toContain('className="paper-preview"');
  });

  it("屏 25/26/27/28 覆盖层与三路径均有实体消费端", () => {
    for (const [selector, source] of [
      [".sheet-head", reflection],
      [".warn-box", reflection],
      [".save-btn", reflection],
      [".sub-header", preview],
      [".tip", preview],
      [".lrow", exportView],
      [".warn-box", exportView],
      [".celebrate-card", snapshots],
      [".lrow", snapshots],
    ] as const) {
      expect(css + sharedCss).toContain(selector);
      expect(source).toContain(selector.replace(/^\./, ""));
    }
    for (const label of ["复制全文", "导出 Markdown 文件", "打印 / 存为 PDF"]) {
      expect(exportView).toContain(label);
    }
  });

  it("§8.1 R1：年份选择器在去掉父级 padding 后自带 gutter", () => {
    expect(decl(block(".report-page .report-year-toolbar"), "margin")).toContain(
      "var(--gutter)",
    );
  });

  it("§7.2 #34 封面与 #16 警告框复用既有定义，不重定义", () => {
    expect(read("src/features/report/report.css")).toContain(".report-cover");
    expect(css).not.toMatch(/\.report-cover\s*\{/);
    expect(css).not.toMatch(/\.warn-box\s*\{/);
    expect(css).not.toMatch(/\.statgrid\s*\{/);
    expect(css).not.toMatch(/\.dialog\s*\{/);
  });

  it("覆盖层让位 TabBar，样式零硬编码色值/渐变/22px", () => {
    const overlay = block(".report-overlay");
    expect(decl(overlay, "inset")).toBe(
      "0 0 calc(56px + var(--safe-bottom)) 0",
    );
    expect(decl(overlay, "z-index")).toBe("12");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
    expect(css).not.toMatch(/\blinear-gradient\(/);
    expect(css).not.toMatch(/\b22px\b/);
  });

  it("删除快照不再用 window.confirm，改走 .dialog", () => {
    expect(page).not.toContain("window.confirm");
    expect(page).toContain("ReportConfirmDialog");
    expect(read("src/features/report/ReportConfirmDialog.tsx")).toContain(
      'className="dialog-wrap"',
    );
  });
});
