type Props = {
  year: number;
  fileName: string;
  busy: boolean;
  onClose: () => void;
  onCopy: () => void;
  onMarkdown: () => void;
  onPrint: () => void;
};

/** 屏 28 报告导出与打印：复制 / Markdown / 打印三路径 */
export default function ReportExport({
  year,
  fileName,
  busy,
  onClose,
  onCopy,
  onMarkdown,
  onPrint,
}: Props) {
  return (
    <section
      className="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="导出报告"
    >
      <div className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回报告预览"
          onClick={onClose}
        >
          ‹
        </button>
        <h2>导出报告 📤</h2>
      </div>

      <div className="blk">
        <span>选择导出方式</span>
      </div>
      <button
        type="button"
        className="lrow report-export-row"
        onClick={onCopy}
        disabled={busy}
      >
        <span className="lrow-icon tone-orange" aria-hidden="true">
          📋
        </span>
        <span className="lrow-main">
          <span className="lrow-title">复制全文</span>
          <span className="lrow-meta">Markdown 格式，粘贴到任意笔记软件</span>
        </span>
        <span className="lrow-arrow" aria-hidden="true">
          ›
        </span>
      </button>
      <button
        type="button"
        className="lrow report-export-row"
        onClick={onMarkdown}
        disabled={busy}
      >
        <span className="lrow-icon tone-mint" aria-hidden="true">
          📄
        </span>
        <span className="lrow-main">
          <span className="lrow-title">导出 Markdown 文件</span>
          <span className="lrow-meta">{fileName}</span>
        </span>
        <span className="lrow-arrow" aria-hidden="true">
          ›
        </span>
      </button>
      <button
        type="button"
        className="lrow report-export-row"
        onClick={onPrint}
      >
        <span className="lrow-icon tone-blue" aria-hidden="true">
          🖨️
        </span>
        <span className="lrow-main">
          <span className="lrow-title">打印 / 存为 PDF</span>
          <span className="lrow-meta">调用系统打印，选择“存储为 PDF”</span>
        </span>
        <span className="lrow-arrow" aria-hidden="true">
          ›
        </span>
      </button>
      <p className="warn-box">
        💡 打印样式已适配 A4 纵向，插画与统计卡片会保留。{year} 年报告随时可重新导出。
      </p>
    </section>
  );
}
