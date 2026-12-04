import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * I-04 G5 事件域静态守卫。
 * 依据：DESIGN.md §7.1 成功按钮/图标按钮/弹窗、§7.2 #6/#8/#12/#13/#16/#18/#19/#20/#23/#28/#38/#39/#42/#45；
 * §2.1 铁律 1、§2.2 配对表、§8.1 边距铁律；D6 遮罩等价合成。
 *
 * jsdom 没有布局引擎，这里只守「结构契约」；真实像素由 .screenshots/i04-after/ 的 CDP 采集负责。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");

function readFile(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8").replace(/\r\n/g, "\n");
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** 精确匹配选择器声明块，避免 `.chip` 命中 `.chip-coral` 之类 */
function block(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = stripComments(css).match(
    new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`),
  );
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

function decl(body: string, prop: string): string | undefined {
  return body
    .match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1]
    .trim();
}

const components = readFile("src/styles/components.css");
const cadence = readFile("src/features/cadence/cadence.css");
const archive = readFile("src/features/archive/archive.css");
const tokens = readFile("src/styles/tokens.css");

const page = readFile("src/features/cadence/CadencePage.tsx");
const detail = readFile("src/features/cadence/CadenceEventDetail.tsx");
const form = readFile("src/features/cadence/CadenceEventForm.tsx");
const dialog = readFile("src/features/cadence/CadenceDeleteDialog.tsx");
const celebrate = readFile("src/features/cadence/CelebrationOverlay.tsx");

const css = `${components}\n${cadence}`;
const tsx = `${page}\n${detail}\n${form}\n${dialog}\n${celebrate}`;

/** 六屏各自的结构件必须在 CSS 有实体、在 TSX 有消费端 */
const screens: Array<[string, string, string[]]> = [
  ["屏 3", "evt", [".evt", ".evt-head"]],
  ["屏 19", "event-hero", [".event-hero", ".cadence-overlay"]],
  ["屏 18/20", "sheet-head", [".sheet-head", ".field", ".save-btn", ".danger-btn"]],
  ["屏 21", "dialog-wrap", [".dialog-wrap", ".dialog"]],
  ["屏 10", "celebrate", [".celebrate"]],
];

describe("I-04 G5：六屏结构件存在性", () => {
  for (const [screen, , selectors] of screens) {
    it(`${screen}：${selectors.join(" / ")} 均有样式实体与渲染消费端`, () => {
      for (const selector of selectors) {
        expect(css, `${screen} 缺少 ${selector} 样式`).toMatch(
          new RegExp(`(?:^|\\n)${selector.replace(".", "\\.")}\\s*\\{`),
        );
        const cls = selector.slice(1);
        expect(tsx, `${screen} 缺少 ${selector} 使用端`).toMatch(
          new RegExp(`className=[^>]*${cls}\\b`),
        );
      }
    });
  }

  it("§7.1 成功按钮 / 图标按钮：屏 3 与页头均落地", () => {
    expect(page).toContain('className="success-button"');
    expect(page).toContain('className="icon-button cadence-add"');
  });
});

describe("I-04 G5：§7.2 结构件逐项属性", () => {
  it("§7.2 #6 区块标题：标题 fs-16/fw-bold，计数 fs-12/ink-3", () => {
    const title = block(cadence, ".evt-head-title");
    expect(decl(title, "font-size")).toBe("var(--fs-16)");
    expect(decl(title, "font-weight")).toBe("var(--fw-bold)");
    const more = block(cadence, ".evt-head-more");
    expect(decl(more, "font-size")).toBe("var(--fs-12)");
    expect(decl(more, "color")).toBe("var(--ink-3)");
  });

  it("§7.1 小卡/列表项 .evt：surface + r-md + shadow-s", () => {
    const evt = block(cadence, ".evt");
    expect(decl(evt, "background")).toBe("var(--surface)");
    expect(decl(evt, "border-radius")).toBe("var(--r-md)");
    expect(decl(evt, "box-shadow")).toBe("var(--shadow-s)");
  });

  it("§7.2 #8 结构：.event-hero 边距/渐变/暗字与 120px 装饰圆", () => {
    const hero = block(cadence, ".event-hero");
    expect(decl(hero, "margin")).toBe("14px var(--gutter) 0");
    expect(decl(hero, "padding")).toBe("18px");
    expect(decl(hero, "border-radius")).toBe("var(--r-lg)");
    expect(decl(hero, "background")).toBe("var(--grad-cool)");
    expect(decl(hero, "color")).toBe("var(--ink-deep)");
    const after = block(cadence, ".event-hero::after");
    expect(decl(after, "width")).toBe("120px");
    expect(decl(after, "height")).toBe("120px");
    expect(decl(after, "background")).toBe("var(--on-primary-12)");
    expect(decl(hero, "overflow")).toBe("hidden");
  });

  it("D1 覆盖层让位 TabBar：absolute + inset 底边 56px + safe-bottom + z12", () => {
    const overlay = block(cadence, ".cadence-overlay");
    expect(decl(overlay, "position")).toBe("absolute");
    expect(decl(overlay, "inset")).toBe(
      "0 0 calc(56px + var(--safe-bottom)) 0",
    );
    expect(decl(overlay, "z-index")).toBe("12");
    expect(decl(overlay, "overflow-y")).toBe("auto");
  });

  it("§7.2 #39 .sheet-head：居中标题 + 左缘 34×34 关闭键", () => {
    const head = block(components, ".sheet-head");
    expect(decl(head, "padding")).toBe("8px var(--gutter) 12px");
    expect(decl(head, "text-align")).toBe("center");
    expect(decl(head, "position")).toBe("relative");
    expect(decl(block(components, ".sheet-head h1"), "font-size")).toBe(
      "var(--fs-18)",
    );
    expect(decl(block(components, ".sheet-head h1"), "font-weight")).toBe(
      "var(--fw-extra)",
    );
    const close = block(components, ".sheet-x");
    expect(decl(close, "left")).toBe("var(--gutter)");
    expect(decl(close, "top")).toBe("6px");
    expect(decl(close, "width")).toBe("34px");
    expect(decl(close, "height")).toBe("34px");
  });

  it("§7.2 #18 .field + §7.1 输入框：字段间距与输入规格", () => {
    expect(decl(block(components, ".field"), "margin-bottom")).toBe("14px");
    const label = block(components, ".field label,\n.field-label");
    expect(decl(label, "display")).toBe("block");
    expect(decl(label, "font-size")).toBe("var(--fs-12)");
    expect(decl(label, "color")).toBe("var(--ink-2)");
    expect(decl(label, "font-weight")).toBe("var(--fw-semi)");
    expect(decl(label, "margin-bottom")).toBe("6px");
    const input = block(components, ".field > input");
    expect(decl(input, "border-radius")).toBe("var(--r-sm)");
    expect(decl(input, "padding")).toBe("12px 14px");
    expect(decl(input, "font-size")).toBe("var(--fs-13)");
    expect(decl(input, "box-shadow")).toBe("var(--shadow-s)");
    expect(decl(input, "background")).toBe("var(--surface)");
  });

  it("§7.2 #19 .save-btn：暖渐变 + 暗字 + 15px padding", () => {
    const save = block(components, ".save-btn");
    expect(decl(save, "margin")).toBe("6px var(--gutter)");
    expect(decl(save, "background")).toBe("var(--grad-warm-solid)");
    expect(decl(save, "color")).toBe("var(--ink-deep)");
    expect(decl(save, "border-radius")).toBe("var(--r-md)");
    expect(decl(save, "padding")).toBe("15px");
    expect(decl(save, "font-size")).toBe("var(--fs-14)");
    expect(decl(save, "font-weight")).toBe("var(--fw-bold)");
    expect(decl(save, "box-shadow")).toBe("var(--shadow-brand)");
  });

  it("§7.2 #28 .danger-btn：浅珊瑚底 + 珊瑚墨字，符合 §2.2 配对", () => {
    const danger = block(components, ".danger-btn");
    expect(decl(danger, "margin")).toBe("10px var(--gutter)");
    expect(decl(danger, "background")).toBe("var(--coral-l)");
    expect(decl(danger, "color")).toBe("var(--coral-ink)");
    expect(decl(danger, "border-radius")).toBe("var(--r-md)");
    expect(decl(danger, "padding")).toBe("14px");
    expect(decl(danger, "font-size")).toBe("var(--fs-13)");
    expect(decl(danger, "font-weight")).toBe("var(--fw-bold)");
  });

  it("§7.2 #38 弹窗遮罩：满铺 / flex 居中 / 24px / z20，D6 用 --ink 合成", () => {
    const wrap = block(components, ".dialog-wrap");
    expect(decl(wrap, "position")).toBe("absolute");
    expect(decl(wrap, "inset")).toBe("0");
    expect(decl(wrap, "display")).toBe("flex");
    expect(decl(wrap, "align-items")).toBe("center");
    expect(decl(wrap, "justify-content")).toBe("center");
    expect(decl(wrap, "padding")).toBe("24px");
    expect(decl(wrap, "z-index")).toBe("20");
    const before = block(components, ".dialog-wrap::before");
    expect(decl(before, "background")).toBe("var(--ink)");
    expect(decl(before, "opacity")).toBe("0.42");
    // --ink = #3A3A44 = rgb(58,58,68)，与 §7.2 的 rgba(58,58,68,.42) 等值
    expect(tokens).toMatch(/--ink:\s*#3A3A44\b/);
    expect(stripComments(components)).not.toMatch(/rgba\(/);
  });

  it("§7.2 #45 .dialog：surface/r-lg/padding22 20/device 阴影与按钮区", () => {
    const box = block(components, ".dialog");
    expect(decl(box, "background")).toBe("var(--surface)");
    expect(decl(box, "border-radius")).toBe("var(--r-lg)");
    expect(decl(box, "padding")).toBe("22px 20px");
    expect(decl(box, "width")).toBe("100%");
    expect(decl(box, "box-shadow")).toBe("var(--shadow-device)");
    expect(decl(block(components, ".dialog .dico"), "font-size")).toBe(
      "var(--fs-32)",
    );
    expect(decl(block(components, ".dialog h3"), "font-size")).toBe(
      "var(--fs-16)",
    );
    expect(decl(block(components, ".dialog h3"), "font-weight")).toBe(
      "var(--fw-extra)",
    );
    expect(decl(block(components, ".dialog p"), "color")).toBe("var(--ink-2)");
    const btns = block(components, ".dialog .btns");
    expect(decl(btns, "gap")).toBe("10px");
    expect(decl(btns, "margin-top")).toBe("18px");
    // §2.1 铁律 1：珊瑚明快底配 ink-deep，不用白字
    expect(decl(block(components, ".dialog .ok.danger"), "background")).toBe(
      "var(--coral)",
    );
    expect(decl(block(components, ".dialog .ok.danger"), "color")).toBe(
      "var(--ink-deep)",
    );
    expect(decl(block(components, ".dialog .cancel"), "background")).toBe(
      "var(--line)",
    );
    expect(decl(block(components, ".dialog .cancel"), "color")).toBe(
      "var(--ink-2)",
    );
  });

  it("§7.2 #14 .celebrate：全屏居中 / 柠檬径向渐变 / z60 高于 Toast", () => {
    const layer = block(components, ".celebrate");
    expect(decl(layer, "position")).toBe("absolute");
    expect(decl(layer, "inset")).toBe("0");
    expect(decl(layer, "z-index")).toBe("60");
    expect(decl(layer, "display")).toBe("flex");
    expect(decl(layer, "overflow")).toBe("hidden");
    expect(decl(layer, "background")).toContain("radial-gradient(");
    expect(decl(layer, "background")).toContain("var(--lemon-l)");
    expect(decl(layer, "background")).toContain("var(--canvas) 70%");
    expect(decl(block(components, ".celebrate h3"), "color")).toBe(
      "var(--orange-ink)",
    );
  });

  it("§7.1 成功按钮与 §7.2 #42 chip 变体落地", () => {
    const success = block(components, ".success-button");
    expect(decl(success, "background")).toBe("var(--mint)");
    expect(decl(success, "color")).toBe("var(--ink-deep)");
    expect(decl(success, "border-radius")).toBe("var(--r-md)");
    expect(decl(success, "padding")).toBe("8px 12px");
    expect(decl(success, "font-size")).toBe("var(--fs-14)");
    expect(decl(success, "font-weight")).toBe("var(--fw-semi)");
    expect(decl(block(components, ".chip-coral"), "background")).toBe(
      "var(--coral-l)",
    );
    expect(decl(block(components, ".chip-coral"), "color")).toBe(
      "var(--coral-ink)",
    );
    expect(decl(block(components, ".chip-lemon"), "background")).toBe(
      "var(--lemon-l)",
    );
    expect(decl(block(components, ".chip-lemon"), "color")).toBe(
      "var(--lemon-ink)",
    );
  });
});

describe("I-04 G5：令牌与跨域复用边界", () => {
  it("cadence.css / components.css 零 #hex、零 rgba()、零 linear-gradient 字面量", () => {
    const offenders: string[] = [];
    for (const [name, text] of [
      ["cadence.css", cadence],
      ["components.css", components],
    ] as const) {
      const src = stripComments(text);
      if (/#[0-9a-fA-F]{3,8}\b/.test(src)) offenders.push(`${name}: #hex`);
      if (/rgba?\(/.test(src)) offenders.push(`${name}: rgb/rgba()`);
      if (/linear-gradient/.test(src)) offenders.push(`${name}: linear-gradient`);
    }
    expect(offenders).toEqual([]);
  });

  it("§7.2 #12/#13/#42 等 archive 结构件只复用不重定义", () => {
    const reused = [
      ".chip",
      ".timeline",
      ".tl-item",
      ".sub-header",
      ".warn-box",
      ".blk",
    ];
    for (const selector of reused) {
      const escaped = selector.replace(".", "\\.");
      expect(archive, `${selector} 应在 archive.css 定义`).toMatch(
        new RegExp(`(?:^|\\n)${escaped}\\s*\\{`),
      );
      expect(stripComments(css), `${selector} 不得在事件域重复定义`).not.toMatch(
        new RegExp(`(?:^|\\n)${escaped}\\s*\\{`),
      );
    }
  });

  it("§8.1：事件域页面级横向边距一律走 --gutter（不写死 22px）", () => {
    // .switch 滑块 left:22px 与 .dialog padding:22px 20px 是 §7.2 明确定值，不属于页面边距
    const pageBlocks: Array<[string, string]> = [
      [".event-hero", "margin"],
      [".sheet-head", "padding"],
      [".form", "padding"],
      [".save-btn", "margin"],
      [".danger-btn", "margin"],
      [".occurrence-form", "margin"],
      [".cadence-companion-select", "margin"],
    ];
    for (const [selector, prop] of pageBlocks) {
      const value = decl(block(css, selector), prop);
      expect(value, `${selector} ${prop}`).toContain("var(--gutter)");
      expect(value, `${selector} ${prop}`).not.toContain("22px");
    }
  });
});
