import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * I-06 录入域结构守卫（静态校验）。
 * 依据：DESIGN.md §7.2 #17/#18/#19/#20/#21/#38/#39/#45、§8.1、§2.1/§2.2；
 *       UI 设计稿屏 7 / 42 / 43 / 44 / 45 / 46 / 47。
 * jsdom 无布局引擎，这里守「结构契约」：结构件实体 + 消费端 + 令牌单源 + 边距铁律；
 * 真实像素由 CDP 截图与几何采集负责。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.join(HERE, "entry.css"), "utf-8").replace(/\r\n/g, "\n");
const componentsCss = readFileSync(
  path.join(HERE, "../../styles/components.css"),
  "utf-8",
).replace(/\r\n/g, "\n");
const sources = [
  "EntryForm.tsx",
  "StarPicker.tsx",
  "WorkPicker.tsx",
  "ActivityForm.tsx",
  "EntrySaved.tsx",
  "EntryConfirmDialog.tsx",
  "ArchivePage.tsx",
]
  .map((name) => readFileSync(path.join(HERE, name), "utf-8"))
  .join("\n");

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

function has(selector: string): boolean {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{`).test(stripComments(css));
}

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = stripComments(css).match(
    new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`),
  );
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

function decl(body: string, prop: string): string | undefined {
  const match = body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
  return match?.[1].trim();
}

describe("I-06 七屏必需结构类", () => {
  it("录入专属结构件在 entry.css 有实体", () => {
    const required = [
      ".entry-overlay",
      ".typetabs",
      ".pill-row",
      ".pill-demo",
      ".star-row",
      ".more-toggle",
      ".tag-row",
      ".picker-search",
      ".picker-rows",
      ".saved-toast",
      ".saved-fade",
      ".saved-icon",
      ".saved-progress",
    ];
    for (const selector of required) expect(has(selector), selector).toBe(true);
  });

  it("消费端 JSX 使用这些类（实体与消费端成对）", () => {
    const consumers = [
      "entry-overlay",
      "typetabs",
      "pill-row",
      "star-row",
      "picker-search",
      "picker-rows",
      "saved-toast",
      "saved-fade",
      "saved-icon",
      "saved-progress",
    ];
    for (const cls of consumers) {
      expect(sources, cls).toContain(cls);
    }
  });

  it("通用件 .sheet-head / .form / .field / .save-btn / .dialog 只复用不重定义", () => {
    for (const selector of [".sheet-head", ".form", ".field", ".save-btn", ".dialog"]) {
      expect(has(selector), `${selector} 不应在 entry.css 重定义`).toBe(false);
    }
    expect(componentsCss).toContain(".sheet-head");
    expect(componentsCss).toContain(".save-btn");
    expect(componentsCss).toContain(".dialog");
  });
});

describe("DESIGN.md §7.2 属性逐项", () => {
  it("#21 .typetabs：padding gutter / gap 8 / margin-bottom 16 / overflow hidden", () => {
    const body = block(".typetabs");
    expect(decl(body, "padding")).toBe("0 var(--gutter)");
    expect(decl(body, "gap")).toBe("8px");
    expect(decl(body, "margin-bottom")).toBe("16px");
    expect(decl(body, "overflow")).toBe("hidden");
    expect(decl(block(".typetabs .t.on"), "background")).toBe("var(--orange)");
  });

  it("#18/.form 边距：录入表单字段与保存按钮走 gutter", () => {
    // .form 本体边距由 components.css 提供；entry.css 不重复定义。
    expect(decl(block(".picker-search"), "padding")).toBe("12px var(--gutter)");
    expect(decl(block(".picker-rows"), "padding")).toBe("0 var(--gutter)");
  });

  it("评分控件：字号 fs-26，off 走 --stars-off", () => {
    expect(decl(block(".star-row .star"), "font-size")).toBe("var(--fs-26)");
    expect(decl(block(".star-row .star.off"), "color")).toBe("var(--stars-off)");
  });

  it("覆盖层让位 TabBar：满铺 inset:0 且 z-index 低于 dialog", () => {
    const body = block(".entry-overlay");
    expect(decl(body, "inset")).toBe("0");
    expect(Number(decl(body, "z-index"))).toBeLessThan(
      Number(decl(block(".entry-saved"), "z-index")),
    );
    expect(decl(body, "padding-bottom")).toBe("var(--safe-bottom)");
  });

  it("§8.1 边距铁律：录入提示/警告自带 gutter，不顶死", () => {
    const body = block(".entry-overlay > .warn-box,\n.entry-overlay > .tip");
    expect(decl(body, "margin-left")).toBe("var(--gutter)");
    expect(decl(body, "margin-right")).toBe("var(--gutter)");
  });
});

describe("§2.1/§2.2 令牌单源与硬编码", () => {
  it("entry.css 零 #hex / rgba() / linear-gradient 字面量", () => {
    const clean = stripComments(css);
    expect(clean).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(clean).not.toMatch(/rgba?\(/);
    expect(clean).not.toMatch(/linear-gradient\(/);
  });

  it("entry.css 渐变走 --grad-* 令牌", () => {
    expect(stripComments(css)).toMatch(/var\(--grad-/);
  });
});
