import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../..");

function read(relative: string): string {
  return readFileSync(resolve(root, relative), "utf8");
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

describe("I-08 全局状态结构守卫", () => {
  const indexCss = read("src/index.css");
  const delightCss = stripComments(read("src/styles/delight.css"));
  const feedbackCss = stripComments(read("src/features/feedback/feedback.css"));
  const toast = read("src/components/delight/DelightToast.tsx");
  const empty = read("src/components/delight/EmptyState.tsx");
  const dialog = read("src/features/feedback/AttachmentFailureDialog.tsx");
  const field = read("src/features/attachments/AttachmentField.tsx");

  it("feedback.css 由 index.css 引入", () => {
    expect(indexCss).toContain('@import "./features/feedback/feedback.css"');
  });

  it("§7.1 #15 Toast：bottom 110px 居中 / z-index 30 / nowrap", () => {
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*position:\s*absolute/);
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*bottom:\s*110px/);
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*z-index:\s*30/);
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*white-space:\s*nowrap/);
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*--fs-12/);
    expect(delightCss).toMatch(/\.delight-toast\s*\{[^}]*--fw-semi/);
    expect(toast).toContain('role="status"');
    expect(toast).toContain('" has-action"');
    expect(toast).toContain('type="button"');
    expect(toast).toContain('className="delight-toast-action"');
    expect(delightCss).toMatch(
      /\.delight-toast\.has-action\s*\{[^}]*pointer-events:\s*auto/,
    );
  });

  it("§2.1 铁律：深底白字走 --grad-cover-dark，成功态 --mint-d + --ink-deep", () => {
    const base = delightCss.match(/\.delight-toast\s*\{([^}]*)\}/)?.[1] ?? "";
    const success =
      delightCss.match(/\.delight-toast\.is-success\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(base).toContain("var(--grad-cover-dark)");
    expect(base).toContain("var(--on-primary)");
    expect(success).toContain("var(--mint-d)");
    expect(success).toContain("var(--ink-deep)");
    expect(success).not.toContain("var(--on-primary)");
  });

  it("屏 9 页面级空态对齐 §7.2 #44，且不影响卡片式空态", () => {
    expect(empty).toContain("page?: boolean");
    expect(empty).toContain('classes.push("empty-state--page")');
    expect(feedbackCss).toContain(".empty-state.empty-state--page");
    expect(feedbackCss).toContain("width: 170px");
    expect(feedbackCss).toContain("height: 150px");
    expect(feedbackCss).toContain("var(--fs-16)");
    expect(feedbackCss).toContain("var(--fw-bold)");
    expect(feedbackCss).toContain("var(--fs-12)");
    expect(feedbackCss).toContain("var(--ink-2)");
  });

  it("多行说明用 Fragment 而非 span，避开 .archive-empty span 插画字号规则", () => {
    expect(empty).toContain("<Fragment");
    expect(empty).not.toContain("<span key=");
    expect(dialog).not.toContain("<span key=");
  });

  it("屏 40 / 41 复用 §7.2 #38/#45 dialog 结构件", () => {
    expect(dialog).toContain('className="dialog-wrap"');
    expect(dialog).toContain('className="dialog"');
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('className="dico"');
    expect(dialog).toContain('className="btns"');
    expect(dialog).not.toContain("window.confirm");
  });

  it("附件字段按错误码分派弹窗，未知错误保留行内提示", () => {
    expect(field).toContain("classifyAttachmentError");
    expect(field).toContain('failure.kind === "decode" || failure.kind === "quota"');
    expect(field).toContain("<AttachmentFailureDialog");
    expect(field).toContain('className="attachment-error"');
    expect(field).toContain("fileInputRef.current?.click()");
  });

  it("屏 10 / 48 既有实体保持，本轮不重复实现", () => {
    const celebrate = read("src/features/cadence/CelebrationOverlay.tsx");
    const search = read("src/features/archive/ArchiveSearch.tsx");
    expect(celebrate).toContain('className="celebrate"');
    expect(celebrate).toContain("<CelebrationBurst");
    expect(search).toContain('mode === "empty"');
    expect(search).toContain('variant="no-result"');
    expect(search).toContain("🔎 换个关键词");
  });

  it("新增样式零硬编码色值与手写渐变", () => {
    const colorRe = /(#[0-9a-fA-F]{3,8}\b|\brgba?\(|\blinear-gradient\()/;
    for (const [name, css] of [
      ["feedback.css", feedbackCss],
      ["delight.css", delightCss],
    ] as const) {
      expect(colorRe.test(css), `${name} 发现硬编码色值或渐变`).toBe(false);
    }
  });
});
