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
const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const css = stripComments(read("src/features/goals/annual.css"));
const sharedCss = stripComments(
  read("src/styles/components.css") + read("src/features/archive/archive.css"),
);
const page = read("src/features/goals/AnnualGoalsPage.tsx");
const form = read("src/features/goals/AnnualGoalForm.tsx");
const detail = read("src/features/goals/AnnualGoalDetail.tsx");
const picker = read("src/features/goals/YearPicker.tsx");

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

function decl(body: string, prop: string): string | undefined {
  return body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1].trim();
}

describe("I-05 年度域结构守卫", () => {
  it("屏 4 六件：年份按钮 / Hero / 目标清单 / 统计栅格 / 报告入口 / 新建入口", () => {
    for (const token of [
      'aria-label="切换年份"',
      'aria-label="新增目标"',
      'aria-label="年度报告"',
      'className="goal-hero"',
      'className="statgrid"',
      'className="goal-open"',
    ]) {
      expect(page).toContain(token);
    }
  });

  it("§7.2 #8 目标 Hero：14px gutter / 18px padding / grad-warm / r-lg / shadow-brand", () => {
    const hero = block(".goal-hero");
    expect(decl(hero, "margin")).toBe("14px var(--gutter) 0");
    expect(decl(hero, "padding")).toBe("18px");
    expect(decl(hero, "background")).toBe("var(--grad-warm)");
    expect(decl(hero, "border-radius")).toBe("var(--r-lg)");
    expect(decl(hero, "box-shadow")).toBe("var(--shadow-brand)");
    expect(decl(hero, "color")).toBe("var(--ink-deep)");
    expect(decl(block(".goal-hero .pct"), "font-size")).toBe("var(--fs-38)");
  });

  it("§7.2 #29 年份网格：2 列 / gutter / 选中态明快底深字", () => {
    expect(decl(block(".year-grid"), "grid-template-columns")).toBe(
      "repeat(2, minmax(0, 1fr))",
    );
    expect(decl(block(".year-grid"), "padding")).toBe("0");
    expect(decl(block(".year-grid .y.on"), "background")).toBe(
      "var(--grad-warm-solid)",
    );
    expect(decl(block(".year-grid .y.on"), "color")).toBe("var(--ink-deep)");
    expect(picker).toContain('aria-label="选择年份"');
    expect(picker).toContain("年度报告与目标进度按所选年份独立统计");
  });

  it("屏 23 / 24 结构件有实体且有消费端", () => {
    for (const [selector, source] of [
      [".sheet-head", form],
      [".form", form],
      [".save-btn", form],
      [".danger-btn", form],
      [".goal-type-pick", form],
      [".goal-hero-detail", detail],
      [".blk", detail],
      [".kv", detail],
      [".warn-box", detail],
    ] as const) {
      expect(css + sharedCss).toContain(selector);
      expect(source).toContain(selector.replace(/^\./, ""));
    }
  });

  it("覆盖层让位 TabBar，且目标域样式无硬编码色值与渐变", () => {
    const overlay = block(".annual-overlay");
    expect(decl(overlay, "inset")).toBe(
      "0 0 calc(56px + var(--safe-bottom)) 0",
    );
    expect(decl(overlay, "z-index")).toBe("12");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
    expect(css).not.toMatch(/\blinear-gradient\(/);
    expect(css).not.toMatch(/\b22px\b/);
  });

  it("archive 结构件只复用不重定义", () => {
    for (const selector of [".statgrid", ".blk", ".kv", ".warn-box", ".lrow", ".dialog"]) {
      expect(css).not.toMatch(
        new RegExp(`(?:^|\\n)${selector.replace(".", "\\.")}\\s*\\{`),
      );
    }
  });
});
