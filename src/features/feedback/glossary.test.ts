import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import {
  FORBIDDEN_GLOSSARY_TERMS,
  TAB_SHORT_NAMES,
} from "./global-state";

const root = resolve(__dirname, "../../..");

function read(relativePath: string): string {
  return readFileSync(resolve(root, relativePath), "utf8");
}

function walk(dir: string, suffix: RegExp): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === "node_modules" || name === ".git") continue;
      out.push(...walk(full, suffix));
    } else if (suffix.test(name)) {
      out.push(full);
    }
  }
  return out;
}

/** §16.6 文档级术语自检：面向现行源码与活跃文档，legacy 与 §16 示例不纳入。 */
describe("I-08 GAP-03 术语清零（TC-58-6）", () => {
  const activeFiles = [
    // 守卫词表自身与 DESIGN §16 的禁止写法示例同性质，不纳入扫描。
    ...walk(resolve(root, "src"), /\.(ts|tsx|css)$/).filter(
      (file) => !/feedback[\\/]global-state(\.test)?\.ts$/.test(file),
    ),
    resolve(root, "index.html"),
    resolve(root, "public/404.html"),
    resolve(root, "docs/TEST_PLAN.md"),
    resolve(root, "docs/USER_GUIDE.md"),
    resolve(root, "docs/DEVELOPMENT_LOG.md"),
    resolve(root, "docs/增量轮次-I08-计划.md"),
  ];

  it("现行源码与活跃文档零禁止写法命中", () => {
    const offenders: string[] = [];
    for (const file of activeFiles) {
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          // 带删除线的禁止写法示例与历史变更记录不算活跃用词。
          if (line.includes("~~") || line.includes("→")) return;
          for (const term of FORBIDDEN_GLOSSARY_TERMS) {
            if (line.includes(term)) {
              offenders.push(
                `${relative(root, file)}:${index + 1}: ${term}`,
              );
            }
          }
        });
    }
    expect(offenders, `发现旧术语:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("五个底部 Tab 标签 100% 使用短名", () => {
    const app = read("src/App.tsx");
    const block = app.match(/const tabs[\s\S]*?=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
    const labels = [...block.matchAll(/label:\s*"([^"]+)"/g)].map(
      (item) => item[1],
    );
    expect(labels).toEqual([...TAB_SHORT_NAMES]);
    expect((app.match(/path:\s*"/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("emoji-map 的前五项 label 与 Tab 短名一致", () => {
    const map = read("src/emotion/emoji-map.ts");
    for (const label of TAB_SHORT_NAMES) {
      expect(map).toContain(`label: "${label}"`);
    }
    expect(map).not.toContain('label: "关键事件"');
    expect(map).not.toContain('label: "年度考核"');
  });

  it("产品全名统一为「时迹 LifeTrace」", () => {
    expect(read("index.html")).toContain("时迹 LifeTrace");
    expect(read("public/404.html")).toContain("时迹 LifeTrace");
  });

  it("§16.3 核心实体名在代码中存在，无同义别名", () => {
    const models = read("src/db/models.ts");
    for (const entity of [
      "MediaWork",
      "MediaActivity",
      "KnowledgeRecord",
      "TravelRecord",
      "TravelVisit",
      "EventDefinition",
      "EventOccurrence",
      "AnnualGoal",
      "AnnualReflection",
      "Attachment",
    ]) {
      expect(models, `缺少实体 ${entity}`).toMatch(
        new RegExp(`\\b(?:interface|type)\\s+${entity}\\b`),
      );
    }
  });
});
