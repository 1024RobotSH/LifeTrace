import type { AnnualReportSnapshot } from "../../db/models";
import {
  buildSnapshotHint,
  formatSnapshotDate,
  formatSnapshotDateTime,
  snapshotCountLabel,
} from "./report-view";

type Props = {
  year: number;
  snapshots: AnnualReportSnapshot[];
  justSaved: boolean;
  busy: boolean;
  onClose: () => void;
  onView: (snapshot: AnnualReportSnapshot) => void;
  onDelete: (snapshot: AnnualReportSnapshot) => void;
};

/** 屏 27 快照保存成功 + 历史快照列表 */
export default function ReportSnapshots({
  year,
  snapshots,
  justSaved,
  busy,
  onClose,
  onView,
  onDelete,
}: Props) {
  return (
    <section
      className="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="历史快照"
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
        <h2>年度报告 📝</h2>
        <button type="button" className="sub-header-act" onClick={onClose}>
          完成
        </button>
      </div>

      {justSaved && (
        <div className="celebrate-card" role="status">
          <div className="trophy" aria-hidden="true">
            💾
          </div>
          <h3>快照保存好啦！</h3>
          <p>{buildSnapshotHint(year)}</p>
        </div>
      )}

      <div className="blk">
        <span>历史快照 🗄️</span>
        <span>{snapshotCountLabel(snapshots)}</span>
      </div>
      {snapshots.length ? (
        snapshots.map((snapshot) => (
          <div className="lrow snapshot-row" key={snapshot.id}>
            <span className="lrow-icon tone-mint" aria-hidden="true">
              📄
            </span>
            <span className="lrow-main">
              <span className="lrow-title">{snapshot.year} 年度报告</span>
              <span className="lrow-meta">
                保存于 {formatSnapshotDate(snapshot.generatedAt)} · 只读快照
              </span>
            </span>
            <span className="snapshot-actions">
              <button
                type="button"
                className="text-button"
                onClick={() => onView(snapshot)}
              >
                查看
              </button>
              <button
                type="button"
                className="text-button danger"
                disabled={busy}
                onClick={() => onDelete(snapshot)}
              >
                删除
              </button>
            </span>
          </div>
        ))
      ) : (
        <p className="tip">这一年还没有快照，先生成年度报告吧。</p>
      )}
      <p className="tip">
        快照包含统计数值副本 + 总结全文 + 版本号，不可编辑、可删除 🗑️
      </p>
    </section>
  );
}

/** 只读快照视图：沿用 §7.2 #5 页头，打印走同一份 Markdown */
export function ReportSnapshotDetail({
  snapshot,
  onClose,
  onPrint,
}: {
  snapshot: AnnualReportSnapshot;
  onClose: () => void;
  onPrint: () => void;
}) {
  return (
    <section
      className="report-overlay report-overlay-snapshot"
      role="dialog"
      aria-modal="true"
      aria-label="只读快照"
    >
      <div className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回历史快照"
          onClick={onClose}
        >
          ‹
        </button>
        <h2>年度报告快照</h2>
      </div>
      <p className="report-meta report-printable">
        生成于 {formatSnapshotDateTime(snapshot.generatedAt)} · 应用版本{" "}
        {snapshot.appVersion} · 只读
      </p>
      <pre className="report-snapshot-content report-printable">
        {snapshot.markdown}
      </pre>
      <button
        type="button"
        className="save-btn"
        onClick={onPrint}
      >
        打印 / 导出 PDF
        <span aria-hidden="true"> 🖨️</span>
      </button>
    </section>
  );
}
