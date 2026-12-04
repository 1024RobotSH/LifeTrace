import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * I-03 档案域结构守卫（静态校验）
 * 依据：DESIGN.md §7.2 #13/#16/#17/#22/#25/#30/#31/#36/#42/#44、§8.1、§2.2；
 *       UI 设计稿屏 2 / 8 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 48。
 *
 * jsdom 没有布局引擎，这里只守「结构契约」：10 屏必需的类存在、关键属性取值正确、
 * 覆盖层不与 TabBar 抢位、无贴边写法、无硬编码色值。
 * 真实像素由 `.screenshots/i03-after/metrics.json` 的 CDP 采集负责，两者不互相替代。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CSS_PATH = path.join(HERE, "archive.css");
const css = readFileSync(CSS_PATH, "utf-8").replace(/\r\n/g, "\n");

/** 只看 JSX 侧的承载类（`.archive-list` / `.archive-detail` 是无样式的语义外壳） */
const jsx = ["ArchivePage.tsx", "ArchiveList.tsx", "ArchiveDetail.tsx"]
  .map((name) => readFileSync(path.join(HERE, name), "utf-8"))
  .join("\n");

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** 取某个选择器的声明块；选择器需精确匹配到 `{`，避免命中 `.statusbar,` 这类并集 */
function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = stripComments(css).match(
    new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`),
  );
  if (!match) throw new Error(`未找到选择器 ${selector}`);
  return match[1];
}

function has(selector: string): boolean {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{`).test(stripComments(css));
}

function decl(body: string, prop: string): string | undefined {
  const match = body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
  return match?.[1].trim();
}

describe("I-03 十屏必需结构类（UI 稿 2/8/11/12/13/14/15/16/17/48）", () => {
  it("十屏的承载类全部存在", () => {
    const required = [
      // 屏 2 档案入口
      ".catgrid",
      ".cat-card",
      ".feed",
      // 屏 11 / 12 / 13 列表
      ".sub-header",
      ".blk",
      ".mrow",
      ".lrow",
      // 屏 8 / 16 / 17 详情
      ".detail-cover",
      ".detail-body",
      ".badges",
      ".timeline",
      ".statgrid",
      ".paper-preview",
      ".photo-grid",
      // 屏 14 / 15 / 48 搜索
      ".search-view",
      ".search-hits",
      ".search-empty",
      ".warn-box",
      ".chip",
    ];
    expect(required.filter((selector) => !has(selector))).toEqual([]);
  });

  it("列表与详情的语义外壳在 JSX 中存在（无样式类，靠结构承载）", () => {
    expect(jsx).toContain('className="archive-list"');
    expect(jsx).toContain('className="archive-detail');
  });
});

describe("覆盖层与 TabBar 的层级契约（§8.0 / #43）", () => {
  it("覆盖层绝对定位、给 TabBar 留出底部空间、z-index 高于 TabBar", () => {
    const overlay = block(".archive-overlay");
    expect(decl(overlay, "position")).toBe("absolute");
    // 底部让位 = TabBar 高 56 + 安全区；若写成 inset:0 会盖住 762–852 的 TabBar
    expect(decl(overlay, "inset")).toBe(
      "0 0 calc(56px + var(--safe-bottom)) 0",
    );
    expect(decl(overlay, "z-index")).toBe("12");
    expect(Number(decl(overlay, "z-index"))).toBeGreaterThan(5);
    expect(decl(overlay, "overflow-y")).toBe("auto");
  });
});

describe("§7.2 结构组件逐项（列表与详情）", () => {
  it("#sub-header：页头内边距走 gutter、底部分隔线、返回键 34×34", () => {
    const header = block(".sub-header");
    expect(decl(header, "display")).toBe("flex");
    expect(decl(header, "padding")).toBe("6px var(--gutter) 12px");
    expect(decl(header, "border-bottom")).toBe("1px solid var(--line)");

    const back = block(".sub-header .bk");
    expect(decl(back, "width")).toBe("34px");
    expect(decl(back, "height")).toBe("34px");
    expect(decl(back, "border-radius")).toBe("var(--r-circle)");

    const title = block(".sub-header h2");
    expect(decl(title, "font-size")).toBe("var(--fs-18)");
    expect(decl(title, "font-weight")).toBe("var(--fw-extra)");
  });

  it("#blk 区块标题：左右 gutter、fs-12、fw-bold", () => {
    const blk = block(".blk");
    expect(decl(blk, "margin")).toBe("16px var(--gutter) 8px");
    expect(decl(blk, "font-size")).toBe("var(--fs-12)");
    expect(decl(blk, "font-weight")).toBe("var(--fw-bold)");
    expect(decl(blk, "justify-content")).toBe("space-between");
  });

  it("屏 11 .mrow：横向 gutter、52×70 封面", () => {
    const row = block(".mrow");
    expect(decl(row, "display")).toBe("flex");
    expect(decl(row, "padding")).toBe("12px var(--gutter)");

    const cover = block(".mrow-cover");
    expect(decl(cover, "width")).toBe("52px");
    expect(decl(cover, "height")).toBe("70px");
    expect(decl(cover, "flex")).toBe("0 0 52px");
  });

  it("屏 12 .lrow：margin 左右 gutter、13/14 内边距、r-md、40×40 图标", () => {
    const row = block(".lrow");
    expect(decl(row, "margin")).toBe("0 var(--gutter) 9px");
    expect(decl(row, "padding")).toBe("13px 14px");
    expect(decl(row, "border-radius")).toBe("var(--r-md)");
    expect(decl(row, "background")).toBe("var(--surface)");

    const icon = block(".lrow-icon");
    expect(decl(icon, "width")).toBe("40px");
    expect(decl(icon, "height")).toBe("40px");
  });

  it("#30 屏 8 封面：230 深色变体 + 返回键 top 56 / left gutter", () => {
    expect(decl(block(".detail-cover"), "height")).toBe("140px");
    expect(decl(block(".detail-cover"), "background")).toBe(
      "var(--grad-cover-mint)",
    );

    const work = block(".detail-cover.cover-work");
    expect(decl(work, "height")).toBe("230px");
    expect(decl(work, "background")).toBe("var(--grad-cover-dark)");
    expect(decl(work, "overflow")).toBe("hidden");

    const back = block(".detail-cover .bk");
    expect(decl(back, "position")).toBe("absolute");
    expect(decl(back, "top")).toBe("56px");
    expect(decl(back, "left")).toBe("var(--gutter)");
    expect(decl(back, "width")).toBe("34px");
    expect(decl(back, "height")).toBe("34px");
    expect(decl(back, "background")).toBe("var(--on-primary-22)");
  });

  it("#13 时间轴：20×20 圆点、竖线由伪元素给出、条目纵向留白", () => {
    expect(decl(block(".timeline"), "padding")).toBe("6px var(--gutter)");

    const item = block(".tl-item");
    expect(decl(item, "position")).toBe("relative");
    expect(decl(item, "padding-bottom")).toBe("16px");

    const dot = block(".tl-dot");
    expect(decl(dot, "width")).toBe("20px");
    expect(decl(dot, "height")).toBe("20px");
    expect(decl(dot, "border-radius")).toBe("var(--r-circle)");
    expect(decl(dot, "background")).toBe("var(--mint)");
    // 竖线：每条的伪元素从圆点下沿延伸到底，left 9px 与 20px 圆点居中对齐
    const line = block(".tl-item:not(:last-child)::before");
    expect(decl(line, "left")).toBe("9px");
    expect(decl(line, "width")).toBe("2px");
    expect(decl(line, "background")).toBe("var(--line)");
  });

  it("#22 徽标：5/11 内边距、r-pill、fs-11，五个色调均为同底同字配对", () => {
    const badge = block(".badge");
    expect(decl(badge, "padding")).toBe("5px 11px");
    expect(decl(badge, "border-radius")).toBe("var(--r-pill)");
    expect(decl(badge, "font-size")).toBe("var(--fs-11)");
    expect(decl(badge, "font-weight")).toBe("var(--fw-semi)");

    for (const tone of ["mint", "lemon", "orange", "blue", "coral"]) {
      const body = block(`.badge-${tone}`);
      expect(decl(body, "background")).toBe(`var(--${tone}-l)`);
      expect(decl(body, "color")).toBe(`var(--${tone}-ink)`);
    }
  });

  it("#31 统计栅格 2 列、#17 图片格 3 列且 1:1", () => {
    expect(decl(block(".statgrid"), "grid-template-columns")).toBe(
      "repeat(2, minmax(0, 1fr))",
    );
    expect(decl(block(".statgrid"), "padding")).toBe("0 var(--gutter)");
    expect(decl(block(".photo-grid"), "grid-template-columns")).toBe(
      "repeat(3, minmax(0, 1fr))",
    );
    expect(decl(block(".photo-grid"), "padding")).toBe("0 var(--gutter)");
    const photo = block(".photo-cell.photo-cell-photo");
    expect(decl(photo, "aspect-ratio")).toBe("1");
    // §7.2 #17：照片单元格圆角为 --r-sm
    expect(decl(photo, "border-radius")).toBe("var(--r-sm)");
  });
});

describe("屏 2 入口与搜索四件套", () => {
  it("屏 2 分类网格为 2 列，最近记录行可点击且横向 gutter 由 .feed 提供", () => {
    expect(decl(block(".catgrid"), "grid-template-columns")).toBe(
      "repeat(2, minmax(0, 1fr))",
    );
    expect(decl(block(".feed"), "padding")).toBe("0 var(--gutter)");
    expect(decl(block("button.feed-row"), "width")).toBe("100%");
  });

  it("#36 搜索框 / #42 类型 chip / #16 警告框 / #44 空态", () => {
    const search = block(".search");
    expect(decl(search, "padding")).toBe("11px 14px");
    expect(decl(search, "margin")).toBe("0 var(--gutter) 4px");
    expect(decl(search, "box-shadow")).toBe("var(--shadow-s)");

    const chip = block(".chip");
    expect(decl(chip, "padding")).toBe("2px 7px");
    expect(decl(chip, "font-size")).toBe("var(--fs-10)");
    for (const [kind, tone] of [
      ["media", "orange"],
      ["knowledge", "mint"],
      ["travel", "blue"],
    ] as const) {
      expect(decl(block(`.chip-${kind}`), "background")).toBe(
        `var(--${tone}-l)`,
      );
      expect(decl(block(`.chip-${kind}`), "color")).toBe(`var(--${tone}-ink)`);
    }

    const warn = block(".warn-box");
    expect(decl(warn, "background")).toBe("var(--lemon-l)");
    expect(decl(warn, "color")).toBe("var(--lemon-ink)");
    expect(decl(warn, "margin")).toBe("0 var(--gutter) 12px");

    expect(decl(block(".search-empty"), "flex")).toBe("1");
  });
});

describe("贴边与硬编码色值零命中（§8.1 R1 / §2.4）", () => {
  it("横向铺满的承载类都用 gutter 或非零内边距留白", () => {
    const bands = [
      ".sub-header",
      ".blk",
      ".mrow",
      ".lrow",
      ".feed",
      ".timeline",
      ".statgrid",
      ".photo-grid",
      ".search",
      ".warn-box",
    ];
    for (const selector of bands) {
      const body = block(selector);
      const horizontal = [decl(body, "padding"), decl(body, "margin")]
        .filter(Boolean)
        .join(" ");
      expect(
        horizontal.includes("var(--gutter)") ||
          /(?:padding|margin):[^;]*\d+px/.test(horizontal),
        `${selector} 缺少横向留白`,
      ).toBe(true);
    }
  });

  it("无 `padding: 0 0;` / `margin: 0 0;` 这类四周全零的贴边写法", () => {
    expect(stripComments(css)).not.toMatch(/(?:padding|margin):\s*0\s+0\s*;/);
  });

  it("archive.css 无十六进制与 rgb()/rgba() 色值", () => {
    expect(stripComments(css)).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(stripComments(css)).not.toMatch(/rgba?\s*\(/);
  });
});
