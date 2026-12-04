import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * I-09 全量验收：DESIGN §7.2 45 项关键结构组件逐项核对。
 * 38 项以规范 class 直接落点；7 项以别名等价落点（UI 稿 class 与实现命名不同）。
 * jsdom 无布局引擎，这里守「结构契约 + 关键令牌」，真实像素由 CDP 报告负责。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((ext) => name.endsWith(ext))) out.push(full);
  }
  return out;
}

const cssFiles = walk(path.join(ROOT, "src"), [".css"]);
const tsxFiles = walk(path.join(ROOT, "src"), [".tsx"]);
const cssText = cssFiles
  .map((file) => readFileSync(file, "utf-8"))
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const tsxText = tsxFiles.map((file) => readFileSync(file, "utf-8")).join("\n");

/** §7.2 中以规范 class 直接落点的 38 项 */
const directClasses = [
  "statusbar",
  "notch",
  "screen",
  "sub-header",
  "blk",
  "goal-hero",
  "catgrid",
  "mrow",
  "timeline",
  "tl-item",
  "celebrate",
  "warn-box",
  "photo-grid",
  "field",
  "save-btn",
  "form",
  "typetabs",
  "badge",
  "switch",
  "paper-preview",
  "tag-del",
  "danger-btn",
  "year-grid",
  "detail-cover",
  "statgrid",
  "profile-hero",
  "profile-stats",
  "report-cover",
  "feed",
  "search",
  "setgroup",
  "dialog-wrap",
  "sheet-head",
  "lrow",
  "kv",
  "chip",
  "empty",
  "dialog",
];

/** 7 项别名落点：规范 class → 实现选择器（UI 稿命名不同，语义一致） */
const aliases: Array<{ spec: string; actual: string; where: string }> = [
  { spec: "home-ind", actual: ".tab-bar::after", where: "css" },
  { spec: "tabbar", actual: ".tab-bar", where: "css" },
  { spec: "toast", actual: ".delight-toast", where: "css" },
  { spec: "setitem", actual: "setitem profile-setting-link", where: "tsx" },
  { spec: "quick", actual: ".home-shortcuts", where: "css" },
  { spec: "ring", actual: ".goal-hero .bar", where: "css" },
  { spec: "file-card", actual: ".report-entry", where: "css" },
];

describe("I-09 §7.2 45 项结构组件核对", () => {
  it("38 项规范 class 在 CSS 中有落点", () => {
    const missing = directClasses.filter(
      (cls) => !new RegExp(`\\.${cls}\\b`).test(cssText),
    );
    expect(missing).toEqual([]);
  });

  it("7 项别名落点均有等价选择器", () => {
    const missing = aliases.filter((item) => {
      const source = item.where === "css" ? cssText : tsxText;
      return !source.includes(item.actual);
    });
    expect(missing.map((item) => item.spec)).toEqual([]);
  });

  it("45 项合计覆盖（38 直接 + 7 别名）", () => {
    expect(directClasses.length).toBe(38);
    expect(aliases.length).toBe(7);
    expect(directClasses.length + aliases.length).toBe(45);
  });

  it("§7.2 #43 Tab Bar 保持 56px + --safe-bottom、z-index 5", () => {
    const blocks = [...cssText.matchAll(/\.tab-bar\s*\{([^}]*)\}/g)].map(
      (match) => match[1],
    );
    expect(
      blocks.some((block) => block.includes("calc(56px + var(--safe-bottom))")),
    ).toBe(true);
    expect(blocks.some((block) => block.includes("z-index: 5"))).toBe(true);
  });

  it("§7.2 #15 toast 保持 bottom:110px / z-index:30 / nowrap", () => {
    const toast = cssText.match(/\.delight-toast\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(toast).toContain("110px");
    expect(toast).toContain("z-index: 30");
    expect(toast).toContain("nowrap");
  });

  it("§7.2 #38 dialog-wrap 与 #45 dialog 均落地", () => {
    expect(cssText).toMatch(/\.dialog-wrap\s*\{/);
    expect(cssText).toMatch(/\.dialog\s*\{/);
  });
});

describe("I-09 TC-57 / TC-58 覆盖矩阵", () => {
  it("TC-57-1 画布令牌在 tokens.css 单源", () => {
    const tokens = readFileSync(
      path.join(ROOT, "src/styles/tokens.css"),
      "utf-8",
    );
    for (const token of ["--gutter", "--status-h", "--safe-bottom"]) {
      expect(tokens).toContain(`${token}:`);
    }
  });

  it("TC-57-3 .kv 键值行省略号防挤压", () => {
    const kv = cssText.match(/\.kv\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(kv).toContain("var(--gutter)");
    expect(cssText).toContain("text-overflow: ellipsis");
  });

  it("TC-57-5 48 屏双模式验收脚本与报告已归档", () => {
    const report = readFileSync(
      path.join(ROOT, ".screenshots/I09-全量验收报告.md"),
      "utf-8",
    );
    expect(report).toContain("1280×1000");
    expect(report).toContain("393×852");
    expect(report).toContain("48");
    expect(report).toMatch(/横向溢出\s*0/);
  });

  it("TC-58-6 GAP-03 术语守卫在位", () => {
    const glossary = readFileSync(
      path.join(ROOT, "src/features/feedback/glossary.test.ts"),
      "utf-8",
    );
    expect(glossary).toContain("Tab");
    expect(glossary).toContain("短名");
  });

  it("TC-58 确认流程全走 dialog，产品档案域零 window.confirm", () => {
    for (const file of [
      "src/features/archive/ArchiveList.tsx",
      "src/features/archive/useArchiveData.ts",
      "src/features/archive/ArchivePage.tsx",
    ]) {
      expect(readFileSync(path.join(ROOT, file), "utf-8")).not.toContain(
        "window.confirm",
      );
    }
    expect(tsxText).toContain("askConfirm");
  });
});
