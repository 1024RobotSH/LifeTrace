import { buildPaperParagraphs } from "./report-view";

type Props = {
  year: number;
  markdown: string;
  busy: boolean;
  onClose: () => void;
  onExport: () => void;
  onSaveSnapshot: () => void;
};

/** 屏 26 报告预览：报告纸 + 保存快照 + 导出入口 */
export default function ReportPreview({
  year,
  markdown,
  busy,
  onClose,
  onExport,
  onSaveSnapshot,
}: Props) {
  const paragraphs = buildPaperParagraphs(markdown);
  return (
    <section
      className="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="报告预览"
    >
      <div className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回年度报告"
          onClick={onClose}
        >
          ‹
        </button>
        <h2>报告预览 📄</h2>
        <button type="button" className="sub-header-act" onClick={onExport}>
          导出
        </button>
      </div>

      <article className="paper-preview">
        <div className="yr">{year}</div>
        <div className="st">我的生活手账 · 一年的闪光时刻 ✨</div>
        <div className="rule" />
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
        <div className="rule" />
      </article>

      <button
        type="button"
        className="save-btn"
        onClick={onSaveSnapshot}
        disabled={busy}
      >
        {busy ? "保存中…" : "保存为快照"}
        <span aria-hidden="true"> 💾</span>
      </button>
      <p className="tip">
        快照保存后只读，可复制全文 / 导出 Markdown / 打印 PDF
      </p>
    </section>
  );
}
