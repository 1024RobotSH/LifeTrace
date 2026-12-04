import type { YearOverview } from "./annual-view";

type Props = {
  year: number;
  overviews: YearOverview[];
  onSelect: (year: number) => void;
  onClose: () => void;
};

/** 屏 22 年份切换：选中后回到屏 4，统计口径随年份重算 */
export default function YearPicker({
  year,
  overviews,
  onSelect,
  onClose,
}: Props) {
  const years = [0, 1, 2, 3].map((offset) => year - offset);
  return (
    <section
      className="annual-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="选择年份"
    >
      <div className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回年度"
          onClick={onClose}
        >
          ‹
        </button>
        <h2>选择年份 📅</h2>
      </div>
      <div className="year-grid">
        {years.map((value) => (
          <button
            key={value}
            type="button"
            className={`y${value === year ? " on" : ""}`}
            aria-label={`${value} 年`}
            aria-pressed={value === year}
            onClick={() => onSelect(value)}
          >
            {value}
            {value === year ? " ✅" : ""}
          </button>
        ))}
      </div>
      <div className="blk">
        <span>各年份记录概览</span>
      </div>
      {overviews.map((overview) => (
        <button
          type="button"
          className="lrow year-overview"
          key={overview.year}
          onClick={() => onSelect(overview.year)}
        >
          <span className="lrow-icon tone-canvas" aria-hidden="true">
            📊
          </span>
          <span className="lrow-main">
            <span className="lrow-title">{overview.label}</span>
            <span className="lrow-meta">{overview.summary}</span>
          </span>
          <span className="lrow-arrow" aria-hidden="true">
            ›
          </span>
        </button>
      ))}
      <p className="tip">年度报告与目标进度按所选年份独立统计 📈</p>
    </section>
  );
}
