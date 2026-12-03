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

describe("TC-56: 视觉令牌与 UI 设计稿一致性（禁止硬编码色值）", () => {
  const tokensCss = readFile("src/styles/tokens.css");
  // 2026-12-03：V3.0 文档同步后，旧 v1.0 设计稿已隔离到 docs/legacy/。
  // 此处仅为维持 I-00 之前的历史令牌校验；I-00（GAP-01 令牌迁移）将整体改为
  // 比对 docs/spec/DESIGN.md §A，届时此例外失效。
  const designHtml = readFile(
    "docs/legacy/UI/时迹-LifeTrace-UI设计稿-v1.0.html",
  );

  const tokens: Record<string, string> = {};
  const rootMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\}/);
  if (rootMatch) {
    const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(rootMatch[1])) !== null) {
      tokens[m[1]] = m[2].trim();
    }
  }

  const designRoot = designHtml.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  const designTokens: Record<string, string> = {};
  const designRe = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let designMatch: RegExpExecArray | null;
  while ((designMatch = designRe.exec(designRoot)) !== null) {
    designTokens[designMatch[1]] = designMatch[2]
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .trim();
  }

  it("tokens.css 保留设计稿规定的基础画布、字号和圆角", () => {
    expect(Object.keys(tokens).length).toBeGreaterThan(40);
    expect(tokens["--color-primary"]).toBe(
      designTokens["--orange"].toLowerCase(),
    );
    expect(tokens["--color-mint"]).toBe(designTokens["--mint"].toLowerCase());
    expect(tokens["--color-blue"]).toBe(designTokens["--blue"].toLowerCase());
    expect(tokens["--fs-13"]).toBe(designTokens["--fs-13"]);
    expect(tokens["--radius-lg"]).toBe("20px");
    expect(tokens["--space-md"]).toBe("12px");
    expect(tokens["--shadow-warm"]).toMatch(/rgba?\(/);
  });

  it("展示字号与设计稿中的插画刻度一致", () => {
    for (const name of ["--fs-art-md", "--fs-art-lg", "--fs-art-xl", "--fs-art-2xl"]) {
      expect(tokens[name], `${name} 应与设计稿一致`).toBe(designTokens[name]);
    }
  });

  it("设计稿定义的色彩令牌在运行时主题中有对应值", () => {
    const aliases: Record<string, string> = {
      "--orange": "--color-primary",
      "--mint": "--color-mint",
      "--blue": "--color-blue",
      "--coral": "--color-coral",
      "--lemon": "--color-lemon",
      "--cream": "--color-canvas",
      "--paper": "--color-surface",
      "--ink": "--color-ink",
      "--ink-2": "--color-ink-2",
    };
    for (const [designName, runtimeName] of Object.entries(aliases)) {
      expect(tokens[runtimeName], `${runtimeName} 应映射至 ${designName}`).toBe(
        designTokens[designName].toLowerCase(),
      );
    }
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
