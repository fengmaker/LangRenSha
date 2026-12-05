import type { ReactNode } from "react";
import { MetricSamples, type SampleLabels } from "@/components/metric-samples";
import type { PlayerLedgerEntry, PlayerStats } from "@/lib/types";
import { rateText } from "./player-win-distributions";
import { PlayerPointsTrend } from "./player-points-trend";
import profileStyles from "./player-detail.module.css";
import styles from "./player-overview.module.css";

const profileMetrics = [
  { key: "good_win_rate", group: "win", label: "好人胜率",
    samples: { positive: "获胜", negative: "失利", unit: "场", description: "按个人属于好人阵营且胜负明确的对局统计。" } },
  { key: "total_win_rate", group: "win", label: "综合胜率",
    samples: { positive: "获胜", negative: "失利", unit: "场", description: "统计个人胜负已确定的对局，按全部阵营合计。待定结果不计入分母。" } },
  { key: "werewolf_win_rate", group: "win", label: "狼人胜率",
    samples: { positive: "获胜", negative: "失利", unit: "场", description: "按个人属于狼人阵营且胜负明确的对局统计。" } },
  { key: "wolf_vote_rate", group: "vote", label: "放逐投狼率",
    samples: { positive: "投中狼人", negative: "未投中狼人", unit: "次", description: "统计有票权的好人放逐票，含 PK 和技能复投。明确弃票计入分母，选票缺失或目标阵营未知时排除。" } },
  { key: "sheriff_seer_vote_rate", group: "vote", label: "警徽票投对预言家率", chartLabel: "警徽投对率",
    samples: { positive: "投对", negative: "未投对", unit: "次", description: "统计好人有票权且该局唯一预言家或通灵师为合法候选的警徽票。投给该候选人计为投对，含 PK 和技能复投。" } },
  { key: "seer_follow_rate", group: "vote", label: "跟真预言家投票率", chartLabel: "预言家同票率",
    samples: { positive: "同投向", negative: "未同投向", unit: "次", description: "按有票权的好人放逐票统计，与真实预言家或通灵师同轮、同投向记为同投向。排除预言家、通灵师本人，以及信息神弃票或选票缺失的轮次。" } },
] as const satisfies readonly { key: keyof PlayerStats; label: string; chartLabel?: string; group: "win" | "vote"; samples: SampleLabels }[];

const chartSize = { width: 560, height: 440 };
const center = { x: chartSize.width / 2, y: chartSize.height / 2 };
const radius = 120;
const rings = [.25, .5, .75, 1];
const minimumRadarSamples = 10;

function point(index: number, value: number) {
  const angle = index * Math.PI * 2 / profileMetrics.length - Math.PI / 2;
  return { x: center.x + Math.cos(angle) * radius * value, y: center.y + Math.sin(angle) * radius * value };
}

function coordinates({ x, y }: ReturnType<typeof point>) {
  return `${x.toFixed(2)},${y.toFixed(2)}`;
}

function scaledPoint(index: number, value: number | null, maximum: number | null) {
  if (value === null || maximum === null) return null;
  return point(index, value === 0 ? 0 : Math.min(value / maximum, 1));
}

export function getPlayerOverviewMetrics(stats: PlayerStats) {
  return profileMetrics.map((axis) => {
    const metric = stats[axis.key];
    const values = (stats.ranking_boards?.[axis.key] ?? [])
      .filter((entry) => entry.sample_count >= minimumRadarSamples)
      .map((entry) => entry.value)
      .sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const median = values.length ? (values[middle] + values[Math.floor((values.length - 1) / 2)]) / 2 : null;
    const maximum = values.at(-1) ?? null;
    const lowSample = metric.denominator > 0 && metric.denominator < minimumRadarSamples;
    const ranking = stats.rankings?.[axis.key] ?? null;
    return { axis, metric, median, maximum, lowSample, ranking };
  });
}

export type PlayerOverviewMetrics = ReturnType<typeof getPlayerOverviewMetrics>;

function RadarSeries({ metrics, points, kind }: {
  metrics: PlayerOverviewMetrics;
  points: ReturnType<typeof scaledPoint>[];
  kind: "player" | "median";
}) {
  const complete = points.every((location) => location !== null);
  const segments = points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    return from && to ? `M${coordinates(from)} L${coordinates(to)}` : "";
  }).join(" ").trim();

  return <g data-series={kind}>
    {complete ? <polygon className={styles.radarTrace} points={points.map(coordinates).join(" ")} />
      : segments ? <path className={styles.radarTrace} d={segments} /> : null}
    {points.map((location, index) => location ? <circle key={metrics[index].axis.key} className={styles.radarPoint}
      data-metric-point={metrics[index].axis.key} data-low-sample={kind === "player" && metrics[index].lowSample || undefined}
      cx={location.x} cy={location.y} r={kind === "player" ? 4 : 2.5} /> : null)}
  </g>;
}

export function PlayerOverview({ metrics, ledger, singleSeason, recentMatches, dailyRanks }: {
  metrics: PlayerOverviewMetrics;
  ledger: PlayerLedgerEntry[];
  singleSeason: boolean;
  recentMatches: ReactNode;
  dailyRanks?: Record<string, number>;
}) {
  const playerPoints = metrics.map(({ metric, maximum }, index) => scaledPoint(index, metric.rate, maximum));
  const medianPoints = metrics.map(({ median, maximum }, index) => scaledPoint(index, median, maximum));
  const axisDescriptions = metrics.map(({ axis, metric, median, maximum, lowSample }) =>
    `${axis.label}：选手 ${rateText(metric.rate)}，${metric.denominator} ${axis.samples.unit}有效样本，` +
    `同期中位数 ${rateText(median)}，外圈基准 ${rateText(maximum)}${lowSample ? "，样本较少" : ""}`);

  return <>
    <div className={styles.overviewCharts}>
      <section className={styles.radarPanel} aria-labelledby="profile-radar-heading">
        <header className={profileStyles.panelHeading}>
          <h2 id="profile-radar-heading">选手画像</h2>
          <ul className={styles.radarLegend} aria-label="雷达图图例">
            <li><span className={styles.playerSwatch} aria-hidden="true" />选手</li>
            <li><span className={styles.medianSwatch} aria-hidden="true" />同期中位数</li>
          </ul>
        </header>
        <div className={styles.radarFigure}>
          <div className={styles.radarPlot}>
            <svg className={styles.radarChart} viewBox={`0 0 ${chartSize.width} ${chartSize.height}`} role="img"
              aria-labelledby="profile-radar-heading" aria-describedby="profile-radar-values">
              <desc id="profile-radar-values">{axisDescriptions.join("。 ")}</desc>
              {rings.map((ring) => <polygon key={ring} className={styles.radarRing}
                points={profileMetrics.map((_, index) => coordinates(point(index, ring))).join(" ")} />)}
              {profileMetrics.map((axis, index) => {
                const end = point(index, 1);
                return <line key={axis.key} className={styles.radarSpoke}
                  x1={center.x} y1={center.y} x2={end.x} y2={end.y} />;
              })}
              <RadarSeries kind="median" metrics={metrics} points={medianPoints} />
              <RadarSeries kind="player" metrics={metrics} points={playerPoints} />
              {metrics.map(({ axis, metric, median }, index) => {
                const label = point(index, 1.34);
                const align = index === 0 || index === 3 ? "middle" : index < 3 ? "start" : "end";
                const labelText = "chartLabel" in axis ? axis.chartLabel : axis.label;
                const accessibleLabel = axisDescriptions[index];
                return <g key={axis.key} data-metric={axis.key}
                  data-value-state={metric.rate === null ? "missing" : "available"}
                  data-median-state={median === null ? "missing" : "available"}
                  role="group" aria-label={accessibleLabel}>
                  <title>{accessibleLabel}</title>
                  <text className={styles.radarAxisLabel} x={label.x} y={label.y}
                    textAnchor={align} dominantBaseline="central">
                    <tspan>{labelText}</tspan>
                    <tspan className={metric.rate === null ? styles.missingAxisValue : styles.radarAxisValue}
                      x={label.x} dy="1.25em" data-value-state={metric.rate === null ? "missing" : "available"}>
                      {rateText(metric.rate)}
                    </tspan>
                  </text>
                </g>;
              })}
            </svg>
            {metrics.map(({ axis, metric, ranking }, index) => {
              const location = playerPoints[index];
              if (!location) return null;
              const label = "chartLabel" in axis ? axis.chartLabel : axis.label;
              const rankText = ranking ? `${ranking.tied ? "并列" : ""}第 ${ranking.rank} 名 · 共 ${ranking.total} 人` : "暂无排名";
              return <div key={axis.key} className={styles.radarTarget} data-rank-point={axis.key}
                role="img" tabIndex={0} aria-label={`${axis.label} ${rateText(metric.rate)}，${rankText}`}
                style={{ left: `${location.x / chartSize.width * 100}%`, top: `${location.y / chartSize.height * 100}%` }}>
                <span className={styles.radarTooltip} aria-hidden="true">
                  <span>{label} {rateText(metric.rate)}</span>
                  <strong>{rankText}</strong>
                </span>
              </div>;
            })}
          </div>
        </div>
        <details className={styles.metricDetails}>
          <summary>指标明细</summary>
          <div className={styles.tableScroll}>
            <table className={styles.metricTable}>
              <caption>六项指标的选手值、同期中位数、外圈基准与样本</caption>
              <thead><tr><th scope="col">指标</th><th scope="col">选手</th><th scope="col">同期中位数</th><th scope="col">外圈基准</th><th scope="col">样本</th></tr></thead>
              <tbody>{metrics.map(({ axis, metric, median, maximum }) => <tr key={axis.key}
                data-axis-ref={axis.key}
                data-value-state={metric.rate === null ? "missing" : "available"}
                data-median-state={median === null ? "missing" : "available"}>
                <th scope="row" aria-label={axis.label} title={axis.label}>{"chartLabel" in axis ? axis.chartLabel : axis.label}</th>
                <td data-value-state={metric.rate === null ? "missing" : "available"}>
                  <strong className={styles.metricValue}>{rateText(metric.rate)}</strong>
                </td>
                <td data-median-state={median === null ? "missing" : "available"}>{rateText(median)}</td>
                <td>{rateText(maximum)}</td>
                <td>
                  {metric.denominator > 0 || metric.excluded > 0
                    ? <MetricSamples label={axis.label} metric={metric} games={ledger} labels={axis.samples}
                      trigger={metric.denominator > 0 ? `${metric.numerator}/${metric.denominator} ${axis.samples.unit}` : "查看样本"} />
                    : "—"}
                </td>
              </tr>)}</tbody>
            </table>
          </div>
          <p className={styles.metricNote}>外圈取同期至少有 {minimumRadarSamples} 个有效样本的选手最高值，中位数使用同一组选手。空心点表示样本较少，超过基准时显示在外圈。指向选手数据点可查看该项在所选赛季范围内的排名。</p>
        </details>
      </section>
      {recentMatches}
    </div>
    {singleSeason ? <div className={styles.pointsTrend}>
      <PlayerPointsTrend ledger={ledger} dailyRanks={dailyRanks} />
    </div> : null}
  </>;
}
