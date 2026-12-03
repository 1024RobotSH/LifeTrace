import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
    if (st.isDirectory()) {
      out.push(...walk(full, exts));
    } else if (exts.some((ext) => name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

/** 产品源码文件：排除令牌文件与测试文件本身，避免自指 */
function sourceFiles(): string[] {
  return walk(path.join(ROOT, "src"), [".css", ".tsx"]).filter(
    (file) =>
      !file.endsWith("tokens.css") &&
      !file.endsWith("tokens.legacy.css") &&
      !/\.test\.[jt]sx?$/.test(file),
  );
}

/** 去掉 CSS/JS 注释，避免注释里的色值被误判为硬编码 */
function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

/** 从 DESIGN.md §A 提取 CSS 代码块（不含 ``` 围栏），规格只读 */
function specBlock(): string {
  const md = readFile("docs/spec/DESIGN.md");
  const anchor = md.indexOf("## A. 令牌总表");
  const start = md.indexOf("```css", anchor);
  const end = md.indexOf("```", start + 6);
  if (anchor < 0 || start < 0 || end < 0) {
    throw new Error("DESIGN.md §A 代码块未找到");
  }
  return md.slice(start + 6, end).replace(/^\n/, "").replace(/\s+$/, "");
}

/** 解析 CSS 变量声明（去注释，值保留原样） */
function parseTokens(css: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    tokens[m[1]] = m[2].trim();
  }
  return tokens;
}

const norm = (value: string): string =>
  value.replace(/\s+/g, "").toLowerCase();

const LEGACY_PREFIX = /^--(?:color-|radius-|space-|gradient-|shadow-warm)/;

describe("TC-56 / TC-57 / TC-58-1：令牌单源与 §A 一致性（I-00 Stage T3 收口）", () => {
  it("tokens.css 与 DESIGN.md §A 逐字同构（101 个令牌，注释/顺序/空行/大小写）", () => {
    const spec = specBlock();
    const actual = readFile("src/styles/tokens.css").replace(/\s+$/, "");
    expect(actual).toBe(spec);
    expect(Object.keys(parseTokens(spec)).length).toBe(101);
  });

  it("Stage T3：tokens.legacy.css 已删除且 index.css 不再导入（单源）", () => {
    expect(existsSync(path.join(ROOT, "src/styles/tokens.legacy.css"))).toBe(
      false,
    );
    expect(readFile("src/index.css")).not.toContain("tokens.legacy.css");
  });

  it("全仓旧令牌前缀 var() 引用数为 0（GAP-01 / §6.3 / §7.1）", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      const text = readFileSync(file, "utf-8");
      for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (LEGACY_PREFIX.test(m[1])) {
          offenders.push(`${path.relative(ROOT, file)} → ${m[1]}`);
        }
      }
    }
    expect(offenders, `发现旧令牌引用:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("所有 var() 均指向 §A 已定义令牌（单源闭环，无未定义变量）", () => {
    const defined = new Set(Object.keys(parseTokens(specBlock())));
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      const text = readFileSync(file, "utf-8");
      for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (!defined.has(m[1])) {
          offenders.push(`${path.relative(ROOT, file)} → ${m[1]}`);
        }
      }
    }
    expect(offenders, `发现未定义变量:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("源码零手写 linear-gradient（§2.4 铁律 / §11 / §7.1）", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      if (stripComments(readFileSync(file, "utf-8")).includes("linear-gradient")) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders, `发现手写渐变: ${offenders.join(", ")}`).toEqual([]);
  });

  it("源码零额外 font-family 值（§11 / §7.1；仅允许 var(--font-family)）", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      const text = stripComments(readFileSync(file, "utf-8"));
      for (const m of text.matchAll(/font-family\s*:\s*([^;]+);/g)) {
        const value = m[1].trim();
        if (value !== "var(--font-family)") {
          offenders.push(`${path.relative(ROOT, file)} → ${value}`);
        }
      }
    }
    expect(offenders, `发现额外字体族: ${offenders.join(", ")}`).toEqual([]);
  });

  it("配置层字面量值 == DESIGN.md §A 对应令牌值（Q1 / ADR-I00-01）", () => {
    const spec = parseTokens(specBlock());
    const tailwind = readFile("tailwind.config.js");
    const vite = readFile("vite.config.ts");
    const html = readFile("index.html");

    // tailwind.config.js 色名 → §A 令牌（Q1：值必须等于 §A，来源逐值标注）
    const colorMap: Array<[string, string]> = [
      ["primary", "--orange"],
      ["primary-focus", "--orange-d"],
      ["primary-soft", "--orange-l"],
      ["mint", "--mint"],
      ["mint-focus", "--mint-d"],
      ["mint-soft", "--mint-l"],
      ["blue", "--blue"],
      ["blue-soft", "--blue-l"],
      ["coral", "--coral"],
      ["coral-soft", "--coral-l"],
      ["lemon", "--lemon"],
      ["lemon-focus", "--lemon-d"],
      ["lemon-soft", "--lemon-l"],
      ["ink", "--ink"],
      ["ink-2", "--ink-2"],
      ["ink-3", "--ink-3"],
      ["canvas", "--canvas"],
      ["surface", "--surface"],
      ["line", "--line"],
    ];
    for (const [key, token] of colorMap) {
      const re = new RegExp(
        `['"]?${key}['"]?\\s*:\\s*['"](#[0-9A-Fa-f]{6})['"]`,
      );
      const m = tailwind.match(re);
      expect(m, `tailwind.config.js 缺少色值 ${key}`).not.toBeNull();
      expect(norm(m![1]), `${key} 应等于 §A ${token}`).toBe(norm(spec[token]));
    }

    // vite.config.ts manifest 主题色
    const viteTheme = vite.match(/theme_color\s*:\s*['"](#[0-9A-Fa-f]{6})['"]/);
    const viteBg = vite.match(
      /background_color\s*:\s*['"](#[0-9A-Fa-f]{6})['"]/,
    );
    expect(viteTheme).not.toBeNull();
    expect(viteBg).not.toBeNull();
    expect(norm(viteTheme![1])).toBe(norm(spec["--orange"]));
    expect(norm(viteBg![1])).toBe(norm(spec["--canvas"]));

    // index.html meta theme-color
    const htmlTheme = html.match(
      /name="theme-color"\s+content="(#[0-9A-Fa-f]{6})"/,
    );
    expect(htmlTheme).not.toBeNull();
    expect(norm(htmlTheme![1])).toBe(norm(spec["--orange"]));

    // 来源标注存在性（Q1 要求配置层字面量标注来源）
    for (const [name, text] of [
      ["tailwind.config.js", tailwind],
      ["vite.config.ts", vite],
      ["index.html", html],
    ] as const) {
      expect(text, `${name} 应标注 DESIGN.md §A 来源`).toMatch(
        /来源[：:]\s*DESIGN\.md\s*§A/,
      );
    }

    // 字体族收敛为 §A 唯一值（不再含 -apple-system 多候选）
    expect(tailwind).not.toContain("-apple-system");
    expect(tailwind).toContain("PingFang SC");
  });

  it("源码 css/tsx 无硬编码十六进制或 rgb()/rgba() 色值（令牌文件除外）", () => {
    const colorRe = /(#[0-9a-fA-F]{3,8}\b|\brgba?\()/;
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      const lines = stripComments(readFileSync(file, "utf-8")).split("\n");
      lines.forEach((line, i) => {
        if (colorRe.test(line)) {
          offenders.push(
            `${path.relative(ROOT, file)}:${i + 1}: ${line.trim()}`,
          );
        }
      });
    }
    expect(offenders, `发现硬编码色值:\n${offenders.join("\n")}`).toEqual([]);
  });

  it(".about-card 按 §2.4 使用 --grad-warm 且文字统一 --ink-deep（ADR-I00-05）", () => {
    const css = readFile("src/index.css");
    const card = css.match(/\.about-card\s*\{([^}]*)\}/);
    expect(card).not.toBeNull();
    expect(card![1]).toMatch(/background:\s*var\(--grad-warm\)/);
    expect(card![1]).not.toContain("linear-gradient");
    for (const sel of [
      "about-card-title",
      "about-card-text",
      "about-card-version",
    ]) {
      const block = css.match(new RegExp(`\\.${sel}\\s*\\{([^}]*)\\}`));
      expect(block, `${sel} 规则块未找到`).not.toBeNull();
      expect(block![1], `${sel} 文字色应为 --ink-deep`).toMatch(
        /color:\s*var\(--ink-deep\)/,
      );
    }
  });

  it("§2.1 铁律 1：明快底规则块内禁止白字（I-01 G1）", () => {
    const BRIGHT =
      /background\s*:[^;]*var\(--(?:orange|mint|blue|coral|lemon)\)|background\s*:[^;]*var\(--grad-(?:warm|warm-solid|cool|cover-warm|cover-mint)\)/;
    const offenders: string[] = [];
    for (const file of sourceFiles().filter((f) => f.endsWith(".css"))) {
      const css = stripComments(readFileSync(file, "utf-8"));
      for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const body = m[2];
        if (!BRIGHT.test(body)) continue;
        if (/color\s*:\s*var\(--on-primary\)/.test(body)) {
          const selector = m[1].trim().split("\n").pop()!.trim();
          offenders.push(`${path.relative(ROOT, file)} → ${selector}`);
        }
      }
    }
    expect(offenders, `明快底上出现白字:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("§2.1 铁律 2：白字仅允许配深底（--grad-cover-dark / --orange-ink）", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles().filter((f) => f.endsWith(".css"))) {
      const css = stripComments(readFileSync(file, "utf-8"));
      for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const body = m[2];
        if (!/color\s*:\s*var\(--on-primary\)/.test(body)) continue;
        const deep =
          body.includes("var(--grad-cover-dark)") ||
          body.includes("var(--orange-ink)");
        if (!deep) {
          const selector = m[1].trim().split("\n").pop()!.trim();
          offenders.push(`${path.relative(ROOT, file)} → ${selector}`);
        }
      }
    }
    expect(offenders, `白字缺少深底依据:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("TC-57：基准画布 393×852 与安全区令牌已落地（§8 / GAP-02）", () => {
    const css = readFile("src/index.css");
    const tokens = parseTokens(readFile("src/styles/tokens.css"));
    expect(css).toContain("min(393px, 100%)");
    expect(css).toContain("min(852px, calc(100svh - 40px))");
    expect(tokens["--gutter"]).toBe("22px");
    expect(tokens["--status-h"]).toBe("54px");
    expect(tokens["--safe-bottom"]).toBe("34px");
    expect(css).toContain("calc(56px + var(--safe-bottom))");
  });
});
