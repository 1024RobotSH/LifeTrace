import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

function readFile(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8");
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

/** 去掉 CSS/JS 注释，避免注释里的色值被误判为硬编码 */
function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

describe("TC-56: 视觉令牌与 DESIGN.md 一致性（禁止硬编码色值）", () => {
  const tokensCss = readFile("src/styles/tokens.css");
  const designMd = readFile("docs/DESIGN.md");

  const tokens: Record<string, string> = {};
  const rootMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\}/);
  if (rootMatch) {
    const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(rootMatch[1])) !== null) {
      tokens[m[1]] = m[2].trim();
    }
  }

  it("tokens.css :root 含完整颜色/字号/圆角/间距/阴影令牌", () => {
    expect(Object.keys(tokens).length).toBeGreaterThan(40);
    expect(tokens["--color-primary"]).toBe("#ff9a5b");
    expect(tokens["--fs-13"]).toBe("13px");
    expect(tokens["--radius-lg"]).toBe("20px");
    expect(tokens["--space-md"]).toBe("12px");
    expect(tokens["--shadow-warm"]).toMatch(/rgba?\(/);
  });

  it("正文字号令牌与 DESIGN.md 字号表一一对应且值一致", () => {
    const table: Record<string, string> = {};
    const re = /\|\s*`(--fs-\d+)`\s*\|\s*(\d+px)\s*\|/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(designMd)) !== null) {
      table[m[1]] = m[2];
    }
    expect(Object.keys(table).length).toBeGreaterThanOrEqual(13);
    for (const [name, value] of Object.entries(table)) {
      expect(tokens[name], `${name} 应为 ${value}`).toBe(value);
    }
  });

  it("展示字号令牌与 DESIGN.md 描述一致", () => {
    const expected: Record<string, string> = {
      "--fs-art-md": "25px",
      "--fs-art-lg": "60px",
      "--fs-art-xl": "76px",
      "--fs-art-2xl": "82px",
    };
    for (const [name, value] of Object.entries(expected)) {
      expect(tokens[name], `${name} 应为 ${value}`).toBe(value);
    }
  });

  it("DESIGN.md 引用的 {colors.*} 令牌在 tokens.css 均有定义（shadow 例外映射到 --shadow-*）", () => {
    const refs = new Set<string>();
    const re = /\{colors\.([\w-]+)\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(designMd)) !== null) {
      refs.add(m[1]);
    }
    expect(refs.size).toBeGreaterThan(15);
    const missing: string[] = [];
    for (const name of refs) {
      const key = name.startsWith("shadow-") ? `--${name}` : `--color-${name}`;
      if (!(key in tokens)) missing.push(key);
    }
    expect(missing, `缺失令牌: ${missing.join(", ")}`).toEqual([]);
  });

  it("源码 css/tsx 无硬编码十六进制或 rgb()/rgba() 色值（tokens.css 除外）", () => {
    const files = walk(path.join(ROOT, "src"), [".css", ".tsx"]).filter(
      (file) => !file.endsWith("tokens.css"),
    );
    const colorRe = /(#[0-9a-fA-F]{3,8}\b|\brgba?\()/;
    const offenders: string[] = [];
    for (const file of files) {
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
});
