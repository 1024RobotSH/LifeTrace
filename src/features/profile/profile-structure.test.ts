import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(relative: string): string {
  return readFileSync(resolve(root, relative), "utf8");
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

function decl(body: string, prop: string): string | undefined {
  return body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1].trim();
}

describe("I-07 我的与系统域结构守卫", () => {
  const css = stripComments(read("src/features/profile/profile.css"));
  const indexCss = read("src/index.css");
  const workspace = read("src/features/profile/ProfileWorkspace.tsx");
  const views = read("src/features/profile/ProfileViews.tsx");
  const dialog = read("src/features/profile/ProfileConfirmDialog.tsx");
  const sheet = read("src/features/profile/ProfileSheet.tsx");

  it("profile.css 由 index.css 引入", () => {
    expect(indexCss).toContain('@import "./features/profile/profile.css"');
  });

  it("九个入口渲染为 .setgroup / .setitem", () => {
    expect(workspace).toContain('className="setgroup"');
    expect(workspace).toContain("setitem profile-setting-link");
    expect(css).toContain(".setgroup");
    expect(css).toContain("var(--gutter)");
  });

  it("设置分组不得在 .page-shell 的 gutter 上二次缩进", () => {
    const group = css.match(/\.setgroup\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(group).not.toContain("padding");
  });

  it("设置项图标与卡片左边缘必须保留 var(--sp-md) 内边距", () => {
    const link = css.match(/\.setgroup \.profile-setting-link\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(decl(link, "padding")).toBe("var(--sp-md)");
  });

  it("二级页复用 §7.2 #5 .sub-header 与 #41 .kv", () => {
    expect(sheet).toContain('className="sub-header"');
    expect(sheet).toContain('className="bk"');
    expect(views).toContain('className="kv"');
    expect(css).toContain(".profile-sheet .kv-list");
  });

  it("二次确认复用 §7.2 #38/#45 dialog 结构件", () => {
    expect(dialog).toContain('className="dialog-wrap"');
    expect(dialog).toContain('className="dialog"');
    expect(dialog).toContain('role="alertdialog"');
    expect(workspace).not.toContain("window.confirm");
    expect(views).not.toContain("window.confirm");
  });

  it("覆盖层栈不新增路由，使用 history state profileDepth", () => {
    const stack = read("src/features/profile/useProfileStack.ts");
    expect(stack).toContain("profileDepth");
    expect(stack).toContain("window.history.pushState");
    expect(stack).toContain("popstate");
    expect(stack).toContain('event.key === "Escape"');
    const app = read("src/App.tsx");
    expect(app).toContain('<Route path="/profile" element={<ProfileWorkspace />} />');
    expect(app.match(/<Route /g)).toHaveLength(6);
  });

  it("屏 37 与屏 39 有实体视图", () => {
    expect(views).toContain("export function ReminderView");
    expect(views).toContain("export function ClearDataConfirmBody");
    expect(workspace).toContain('kind: "clear-confirm"');
    expect(workspace).toContain("clearAllData()");
  });

  it("零硬编码色值与渐变", () => {
    expect(css).not.toMatch(/(#[0-9a-fA-F]{3,8}\b|\brgba?\()/);
    expect(css).not.toContain("linear-gradient");
    expect(views).not.toMatch(/(#[0-9a-fA-F]{3,8}\b|\brgba?\()/);
    expect(workspace).not.toMatch(/(#[0-9a-fA-F]{3,8}\b|\brgba?\()/);
  });
});
