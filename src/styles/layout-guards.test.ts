import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * I-02 布局守卫（静态校验）
 * 依据：DESIGN.md §7.2 #1/#2/#3/#43、§8.0、§8.1；PRD §13.9 TC-57-1 / TC-57-4 / TC-57-5
 *
 * jsdom 没有布局引擎，量不到真实盒模型，所以这里只守「结构契约」：
 * 选择器存在、关键属性取值正确、媒体查询按约定隐藏外框 chrome、全局无负横向 margin。
 * 真实像素由 .screenshots/ 的 CDP 采集与报告负责。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

function readFile(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8").replace(/\r\n/g, "\n");
}

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((ext) => name.endsWith(ext))) out.push(full);
  }
  return out;
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** 取某个选择器的声明块；选择器需精确匹配到 `{`，避免命中 `.statusbar,` 这类并集 */
function block(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = stripComments(css).match(
    new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`),
  );
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

/** 读取单条声明值 */
function decl(body: string, prop: string): string | undefined {
  const match = body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
  return match?.[1].trim();
}

const indexCss = readFile("src/index.css");
const componentsCss = readFile("src/styles/components.css");

describe("I-02 屏幕骨架（§7.2 #1/#2/#3）", () => {
  it("TC-57-1：.app-shell 为纵向 flex 容器，画布 393×852", () => {
    const shell = block(indexCss, ".app-shell");
    expect(decl(shell, "display")).toBe("flex");
    expect(decl(shell, "flex-direction")).toBe("column");
    expect(decl(shell, "width")).toBe("min(393px, 100%)");
    expect(decl(shell, "height")).toBe("min(852px, calc(100svh - 40px))");
  });

  it("§7.2 #1：状态栏高 var(--status-h)、padding 0 28px、fs-14、fw-semi、ink", () => {
    const bar = block(indexCss, ".statusbar");
    expect(decl(bar, "height")).toBe("var(--status-h)");
    expect(decl(bar, "flex-shrink")).toBe("0");
    expect(decl(bar, "padding")).toBe("0 28px");
    expect(decl(bar, "font-size")).toBe("var(--fs-14)");
    expect(decl(bar, "font-weight")).toBe("var(--fw-semi)");
    expect(decl(bar, "color")).toBe("var(--ink)");
    expect(decl(bar, "z-index")).toBe("5");
  });

  it("§7.2 #2：灵动岛 126×37、top 11px 居中、--frame、r-pill、z-index 6", () => {
    const notch = block(indexCss, ".notch");
    expect(decl(notch, "width")).toBe("126px");
    expect(decl(notch, "height")).toBe("37px");
    expect(decl(notch, "top")).toBe("11px");
    expect(decl(notch, "left")).toBe("50%");
    expect(decl(notch, "background")).toBe("var(--frame)");
    expect(decl(notch, "border-radius")).toBe("var(--r-pill)");
    expect(decl(notch, "z-index")).toBe("6");
  });

  it("§7.2 #3：屏幕内容区 flex:1 + overflow:hidden + relative，且可收缩", () => {
    const screen = block(indexCss, ".screen");
    expect(decl(screen, "flex")).toBe("1");
    expect(decl(screen, "min-height")).toBe("0");
    expect(decl(screen, "overflow")).toBe("hidden");
    expect(decl(screen, "position")).toBe("relative");
  });
});

describe("I-02 边距铁律（§8.1 / TC-57-5）", () => {
  it("TC-57-1：.page-shell 横向使用 var(--gutter)，不写死 22px", () => {
    const page = block(indexCss, ".page-shell");
    expect(decl(page, "padding")).toContain("var(--gutter)");
    expect(decl(page, "padding")).not.toContain("22px");
  });

  it("§8.1 R1–R5：产品样式不得出现负横向 margin", () => {
    const offenders: string[] = [];
    for (const file of walk(path.join(ROOT, "src"), [".css"])) {
      if (file.endsWith("tokens.css")) continue;
      const css = stripComments(readFileSync(file, "utf-8").replace(/\r\n/g, "\n"));
      const re = /margin(?:-left|-right|-inline(?:-start|-end)?)?\s*:\s*([^;]+);/g;
      let match: RegExpExecArray | null;
      while ((match = re.exec(css))) {
        if (/(^|[\s(])-\d/.test(match[1])) {
          offenders.push(`${path.relative(ROOT, file)}: margin: ${match[1].trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("I-02 全屏模式不重复渲染外框 chrome（§8.0 / TC-57-4）", () => {
  it("≤430px 断点内隐藏 .statusbar 与 .notch，状态栏交还系统", () => {
    const media = stripComments(indexCss).match(
      /@media \(max-width: 430px\) \{([\s\S]*)\}\s*$/,
    );
    expect(media).not.toBeNull();
    const body = media![1];
    expect(body).toMatch(/\.statusbar,\s*\.notch\s*\{[^}]*display:\s*none/);
  });
});

describe("I-04 图标选择卡（§7.2 #20 field）", () => {
  it("图标 emoji 必须在卡片内双向居中，且不被 .field label 的块级样式覆盖", () => {
    const card = block(componentsCss, ".field .icon-pick");
    expect(decl(card, "display")).toBe("grid");
    expect(decl(card, "place-items")).toBe("center");
    expect(decl(card, "margin-bottom")).toBe("0");
  });
});
