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

const center = { x: 280, y: 220 };
const radius = 120;
const rings = [.25, .5, .75, 1];

function point(index: number, value: number) {
  const angle = index * Math.PI * 2 / profileMetrics.length - Math.PI / 2;
  return { x: center.x + Math.cos(angle) * radius * value, y: center.y + Math.sin(angle) * radius * value };
}

function coordinates({ x, y }: ReturnType<typeof point>) {
  return `${x.toFixed(2)},${y.toFixed(2)}`;
}

export function getPlayerOverviewMetrics(stats: PlayerStats) {
  return profileMetrics.map((axis) => {
    const metric = stats[axis.key];
    const values = (stats.ranking_boards?.[axis.key] ?? [])
      .filter((entry) => entry.sample_count > 0)
      .map((entry) => entry.value)
      .sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const median = values.length ? (values[middle] + values[Math.floor((values.length - 1) / 2)]) / 2 : null;
    const isBest = metric.rate !== null && metric.denominator > 0 && (values.length
      ? metric.rate === values[values.length - 1]
      : stats.rankings?.[axis.key]?.rank === 1);
    return { axis, metric, median, isBest };
  });
}

export type PlayerOverviewMetrics = ReturnType<typeof getPlayerOverviewMetrics>;

function RadarSeries({ metrics, kind }: { metrics: PlayerOverviewMetrics; kind: "player" | "median" }) {
  const values = metrics.map(({ metric, median }) => kind === "player" ? metric.rate : median);
  const points = values.map((value, index) => value === null ? null : point(index, value));
  const complete = points.every((location) => location !== null);
  const segments = points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    return from && to ? `M${coordinates(from)} L${coordinates(to)}` : "";
  }).join(" ").trim();

  return <g data-series={kind}>
    {complete ? <polygon className={styles.radarTrace} points={points.map(coordinates).join(" ")} />
      : segments ? <path className={styles.radarTrace} d={segments} /> : null}
    {points.map((location, index) => location ? <circle key={profileMetrics[index].key} className={styles.radarPoint}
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
  const radarDescription = metrics.map(({ axis, metric, median, isBest }) =>
    `${axis.label}：选手 ${rateText(metric.rate)}，同期中位数 ${rateText(median)}${isBest ? "，所选范围最高，含并列" : ""}`
  ).join("。 ");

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
          <svg className={styles.radarChart} viewBox="0 0 560 440" role="img"
            aria-labelledby="profile-radar-heading" aria-describedby="profile-radar-values">
            <desc id="profile-radar-values">{radarDescription}</desc>
            {rings.map((ring) => <polygon key={ring} className={styles.radarRing}
              points={profileMetrics.map((_, index) => coordinates(point(index, ring))).join(" ")} />)}
            {profileMetrics.map((axis, index) => {
              const end = point(index, 1);
              return <line key={axis.key} className={styles.radarSpoke}
                x1={center.x} y1={center.y} x2={end.x} y2={end.y} />;
            })}
            <RadarSeries kind="median" metrics={metrics} />
            <RadarSeries kind="player" metrics={metrics} />
            {rings.map((ring) => <text key={ring} className={styles.radarTick}
              x={center.x + 7} y={point(0, ring).y + 10}>{ring * 100}%</text>)}
            {metrics.map(({ axis, metric, median, isBest }, index) => {
              const label = point(index, 1.34);
              const align = index === 0 || index === 3 ? "middle" : index < 3 ? "start" : "end";
              const labelText = "chartLabel" in axis ? axis.chartLabel : axis.label;
              const accessibleLabel = `${axis.label}，选手 ${metric.rate === null ? "暂无有效样本" : rateText(metric.rate)}，同期中位数 ${median === null ? "暂无对照" : rateText(median)}${isBest ? "，所选范围最高，含并列" : ""}`;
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
                    {isBest ? <tspan className={styles.radarBest} dx="5">Best</tspan> : null}
                  </tspan>
                </text>
              </g>;
            })}
          </svg>
        </div>
        <details className={styles.metricDetails}>
          <summary>指标明细</summary>
          <div className={styles.tableScroll}>
            <table className={styles.metricTable}>
              <caption>六项指标的选手值、同期中位数与样本</caption>
              <thead><tr><th scope="col">指标</th><th scope="col">选手</th><th scope="col">同期中位数</th><th scope="col">样本</th></tr></thead>
              <tbody>{metrics.map(({ axis, metric, median }) => <tr key={axis.key}
                data-axis-ref={axis.key}
                data-value-state={metric.rate === null ? "missing" : "available"}
                data-median-state={median === null ? "missing" : "available"}>
                <th scope="row">{axis.label}</th>
                <td data-value-state={metric.rate === null ? "missing" : "available"}>{rateText(metric.rate)}</td>
                <td data-median-state={median === null ? "missing" : "available"}>{rateText(median)}</td>
                <td>{metric.denominator > 0 || metric.excluded > 0
                  ? <MetricSamples label={axis.label} metric={metric} games={ledger} labels={axis.samples} trigger="查看样本" />
                  : <span>暂无样本</span>}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </details>
      </section>
      {recentMatches}
    </div>
    {singleSeason ? <div className={styles.pointsTrend}>
      <PlayerPointsTrend ledger={ledger} dailyRanks={dailyRanks} />
    </div> : null}
  </>;
}
