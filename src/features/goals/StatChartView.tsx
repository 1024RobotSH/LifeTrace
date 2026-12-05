import type { StatChart } from "./annual-view";

/**
 * 统计卡内的迷你图表：纯 HTML/CSS 渲染，不引入图表依赖。
 * 数值与卡片文案同源，屏幕阅读器只读取汇总后的 aria-label。
 */
export default function StatChartView({ chart }: { chart: StatChart }) {
  const summary = `${chart.label}：${chart.items
    .map((item) => `${item.label} ${item.value}`)
    .join("，")}`;

  if (chart.items.every((item) => item.value === 0)) {
    return (
      <div
        className="stat-chart"
        role="img"
        aria-label={`${chart.label}：暂无数据`}
      >
        <span className="stat-chart-empty">暂无数据</span>
      </div>
    );
  }

  if (chart.kind === "segments") {
    return (
      <div className="stat-chart" role="img" aria-label={summary}>
        <div className="stat-chart-track" aria-hidden="true">
          {chart.items
            .filter((item) => item.value > 0)
            .map((item) => (
              <span
                key={item.label}
                className={`stat-chart-seg tone-${item.tone}`}
                style={{ flexGrow: item.value }}
              />
            ))}
        </div>
        <div className="stat-chart-legend" aria-hidden="true">
          {chart.items.map((item) => (
            <span className="stat-chart-legend-item" key={item.label}>
              <i className={`stat-chart-dot tone-${item.tone}`} />
              <span className="stat-chart-legend-label">{item.label}</span>
              <b className="stat-chart-legend-value">{item.value}</b>
            </span>
          ))}
        </div>
      </div>
    );
  }

  const max = Math.max(1, ...chart.items.map((item) => item.value));
  return (
    <div className="stat-chart" role="img" aria-label={summary}>
      {chart.items.map((item) => (
        <div className="stat-chart-row" key={item.label} aria-hidden="true">
          <span className="stat-chart-row-label">{item.label}</span>
          <span className="stat-chart-row-track">
            <span
              className={`stat-chart-fill tone-${item.tone}`}
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </span>
          <b className="stat-chart-value">{item.value}</b>
        </div>
      ))}
    </div>
  );
}
