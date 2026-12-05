"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { PlayerLedgerEntry } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/format";
import styles from "./player-points-trend.module.css";

const height = 320;
const desktopWidth = 960;
const mobileWidth = 400;
const desktopPlot = { left: 76, right: 46, top: 20, bottom: 58 };
const mobilePlot = { left: 64, right: 40, top: 20, bottom: 60 };

type DailyPoint = {
  date: string;
  dayOrdinal: number | null;
  index: number;
  points: number | null;
  pendingGames: number;
  cumulativePoints: number;
};

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function chronologicalLedger(ledger: PlayerLedgerEntry[]): PlayerLedgerEntry[] {
  return ledger.map((game, index) => ({ game, index }))
    .sort((left, right) => compareText(left.game.date || "", right.game.date || "")
      || Number(left.game.game_number == null) - Number(right.game.game_number == null)
      || (left.game.game_number ?? 0) - (right.game.game_number ?? 0)
      || compareText(left.game.game_id, right.game.game_id)
      || left.index - right.index)
    .map(({ game }) => game);
}

function dateOrdinal(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const ordinal = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86_400_000;
  return new Date(ordinal * 86_400_000).toISOString().slice(0, 10) === date ? ordinal : null;
}

function dailyPoints(ledger: PlayerLedgerEntry[]) {
  const byDate = new Map<string, DailyPoint>();
  for (const [index, game] of chronologicalLedger(ledger).entries()) {
    if (game.scoring_eligible === false) continue;
    const date = game.date || "";
    const key = date || `date-unverified-${index}`;
    let day = byDate.get(key);
    if (!day) {
      day = { date, dayOrdinal: dateOrdinal(date), index, points: null, pendingGames: 0,
        cumulativePoints: game.cumulative_points };
      byDate.set(key, day);
    }
    if (typeof game.points === "number" && Number.isFinite(game.points)) {
      day.points = (day.points ?? 0) + game.points;
    } else {
      day.pendingGames += 1;
    }
    day.cumulativePoints = game.cumulative_points;
  }

  const points = [...byDate.values()].map((point, index) => ({ ...point, index }));
  const values = [0, ...points.map((point) => point.cumulativePoints)];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const rawStep = (max - min) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) * magnitude;
  min = Math.floor(min / step) * step;
  max = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = min; value <= max + step / 1000; value += step) ticks.push(Number(value.toFixed(8)));
  return { points, min, max, ticks, hasPending: points.some((point) => point.pendingGames > 0),
    hasUnknownDate: points.some((point) => point.dayOrdinal === null) };
}

function shortDate(date: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(5).replace("-", "/") : formatDate(date);
}

function tickIndexes(points: DailyPoint[], compact: boolean, proportional: boolean): number[] {
  const count = compact ? 3 : 5;
  if (points.length <= 1) return points.map((_, index) => index);
  const fractions = compact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
  const first = proportional ? points[0].dayOrdinal! : 0;
  const last = proportional ? points[points.length - 1].dayOrdinal! : points.length - 1;
  const selected = fractions.map((fraction) => {
    const target = first + (last - first) * fraction;
    return points.reduce((best, point, index) => {
      const position = proportional ? point.dayOrdinal! : index;
      const bestPosition = proportional ? points[best].dayOrdinal! : best;
      return Math.abs(position - target) < Math.abs(bestPosition - target) ? index : best;
    }, 0);
  });
  return [...new Set(selected)].sort((a, b) => a - b);
}

function chartGeometry(points: DailyPoint[], min: number, max: number, ticks: number[], compact: boolean) {
  const width = compact ? mobileWidth : desktopWidth;
  const plot = compact ? mobilePlot : desktopPlot;
  const plotWidth = width - plot.left - plot.right;
  const plotHeight = height - plot.top - plot.bottom;
  const validDates = points.every((point) => point.dayOrdinal !== null);
  const firstDay = validDates && points.length ? points[0].dayOrdinal! : 0;
  const lastDay = validDates && points.length ? points[points.length - 1].dayOrdinal! : 0;
  const xFor = (index: number) => {
    if (points.length <= 1) return plot.left + plotWidth / 2;
    if (validDates && firstDay !== lastDay) {
      return plot.left + ((points[index].dayOrdinal! - firstDay) / (lastDay - firstDay)) * plotWidth;
    }
    return plot.left + (index / (points.length - 1)) * plotWidth;
  };
  const yFor = (value: number) => plot.top + ((max - value) / (max - min)) * plotHeight;
  return { width, plot, yFor, points: points.map((point, index) => ({ ...point, x: xFor(index), y: yFor(point.cumulativePoints) })),
    xTicks: tickIndexes(points, compact, validDates), ticks };
}

function closestPointIndex(
  event: PointerEvent<SVGSVGElement>,
  geometry: ReturnType<typeof chartGeometry>,
): number | null {
  const bounds = event.currentTarget.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const svgX = ((event.clientX - bounds.left) / bounds.width) * geometry.width;
  const svgY = ((event.clientY - bounds.top) / bounds.height) * height;
  const scaleX = bounds.width / geometry.width;
  const scaleY = bounds.height / height;
  const maxDistance = 20;
  let nearestIndex: number | null = null;
  let nearestDistance = maxDistance * maxDistance;
  for (const point of geometry.points) {
    const dx = (point.x - svgX) * scaleX;
    const dy = (point.y - svgY) * scaleY;
    const distance = dx * dx + dy * dy;
    if (distance <= nearestDistance) {
      nearestIndex = point.index;
      nearestDistance = distance;
    }
  }
  return nearestIndex;
}

function dailyRankText(dailyRanks: Record<string, number>, date: string): string {
  const rank = dailyRanks[date];
  return typeof rank === "number" && Number.isFinite(rank) ? `第 ${formatNumber(rank)} 名` : "暂无排名";
}

function pointText(point: DailyPoint, dailyRanks: Record<string, number>): string {
  const delta = point.points === null ? "当日积分待结算" : `当日积分 ${formatNumber(point.points)} 分`;
  const pending = point.pendingGames
    ? point.points === null ? `，${point.pendingGames} 场结果待结算` : `，另有 ${point.pendingGames} 场待结算`
    : "";
  return `${formatDate(point.date)}，${delta}${pending}，累计积分 ${formatNumber(point.cumulativePoints)} 分，当日排名 ${dailyRankText(dailyRanks, point.date)}`;
}

function TrendChart({
  points, geometry, compact, titleId, descriptionId, hasPending, hasUnknownDate, dailyRanks,
}: {
  points: DailyPoint[]; geometry: ReturnType<typeof chartGeometry>; compact: boolean;
  titleId: string; descriptionId: string; hasPending: boolean; hasUnknownDate: boolean;
  dailyRanks: Record<string, number>;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const releasedPoint = useRef<number | null>(null);
  const activeIndex = hoveredIndex ?? focusedIndex;
  const ticks = geometry.xTicks;
  const visibleYTicks = geometry.ticks;
  const proportionalDates = !hasUnknownDate;
  const activePoint = activeIndex === null ? null : geometry.points[activeIndex] ?? null;
  const tooltipId = `${descriptionId}-point-tooltip`;
  const tooltipWidth = 236;
  const tooltipHeight = compact ? 108 : 92;
  const tooltipTop = compact ? 22 : 19;
  const tooltipLineStep = compact ? 21 : 19;
  const tooltipX = activePoint ? Math.max(geometry.plot.left,
    Math.min(activePoint.x - tooltipWidth / 2, geometry.width - geometry.plot.right - tooltipWidth)) : 0;
  const tooltipY = activePoint
    ? Math.max(8, Math.min(activePoint.y - tooltipHeight - 12 < geometry.plot.top
      ? activePoint.y + 12 : activePoint.y - tooltipHeight - 12, height - tooltipHeight - 8))
    : 0;

  return <svg className={compact ? styles.chartMobile : styles.chartDesktop}
    viewBox={`0 0 ${geometry.width} ${height}`} role="group" aria-labelledby={titleId} aria-describedby={descriptionId}
    onPointerMove={(event) => setHoveredIndex(closestPointIndex(event, geometry))}
    onPointerLeave={() => setHoveredIndex(null)}
    onPointerUp={(event) => { releasedPoint.current = closestPointIndex(event, geometry); }}
    onClick={(event) => {
      if (event.detail === 0) return;
      // Synthetic touch clicks can shift to a neighboring date; use the physical release.
      const index = releasedPoint.current;
      releasedPoint.current = null;
      if (index !== null) {
        event.currentTarget.querySelectorAll<SVGGElement>('g[role="button"]')[index].focus({ preventScroll: true });
      }
      setHoveredIndex(null);
      setFocusedIndex(index);
    }}>
    <desc id={descriptionId}>
      每个点代表一个日期，横轴{proportionalDates ? "按日历天数间隔" : "按记录顺序"}展示，纵轴为当天最后一场对局后的累计积分；各点提供当日积分、累计积分和当日排名。{hasPending ? "空心点表示当天含待结算对局，当日积分只合计已结算对局。" : ""}{hasUnknownDate ? "日期待核的记录按顺序放置。" : ""}
    </desc>
    {visibleYTicks.map((value) => {
      const y = geometry.yFor(value);
      return <g key={value}>
        <line className={value === 0 ? styles.zeroGrid : styles.grid} x1={geometry.plot.left} y1={y}
          x2={geometry.width - geometry.plot.right} y2={y} />
        <text className={styles.yTick} x={geometry.plot.left - 10} y={y} textAnchor="end" dominantBaseline="central">
          {formatNumber(value)}
        </text>
      </g>;
    })}
    {ticks.map((index) => {
      const point = geometry.points[index];
      return <g key={`${point.date}-${index}`}>
        <line className={styles.gridVertical} x1={point.x} y1={geometry.plot.top} x2={point.x} y2={height - geometry.plot.bottom} />
        <text className={styles.xTick} x={point.x} y={height - geometry.plot.bottom + 22} textAnchor="middle">
          {shortDate(point.date)}
        </text>
      </g>;
    })}
    {geometry.points.length > 1 ? <polyline className={styles.line}
      points={geometry.points.map((point) => `${point.x},${point.y}`).join(" ")} /> : null}
    {geometry.points.map((point) => <g key={`${point.date}-${point.index}`}
      className={styles.pointTarget} role="button" tabIndex={0}
      aria-label={pointText(point, dailyRanks)} aria-describedby={activeIndex === point.index ? tooltipId : undefined}
      onFocus={() => { setHoveredIndex(null); setFocusedIndex(point.index); }}
      onBlur={() => setFocusedIndex(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setFocusedIndex(point.index);
        } else if (event.key === "Escape") {
          setHoveredIndex(null);
          setFocusedIndex(null);
        }
      }}>
      <circle className={`${styles.pointFocusRing}${activeIndex === point.index ? ` ${styles.pointFocusRingActive}` : ""}`}
        cx={point.x} cy={point.y} r={8} />
      <circle className={point.pendingGames > 0 ? styles.pendingPoint : styles.point}
        cx={point.x} cy={point.y} r={point.pendingGames > 0 ? 4.5 : points.length <= 40 ? 3.5 : 2.25} />
    </g>)}
    {activePoint ? <g className={styles.tooltip} id={tooltipId} role="tooltip" pointerEvents="none">
      <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height={tooltipHeight} rx={3} />
      <text x={tooltipX + 12} y={tooltipY + tooltipTop}>
        <tspan x={tooltipX + 12} dy="0">{formatDate(activePoint.date)}</tspan>
        <tspan x={tooltipX + 12} dy={tooltipLineStep}>当日积分：{activePoint.points === null ? "待结算" : `${formatNumber(activePoint.points)} 分`}{activePoint.pendingGames > 0 && activePoint.points !== null ? "（含待结算）" : ""}</tspan>
        <tspan x={tooltipX + 12} dy={tooltipLineStep}>累计积分：{formatNumber(activePoint.cumulativePoints)} 分</tspan>
        <tspan x={tooltipX + 12} dy={tooltipLineStep}>当日排名：{dailyRankText(dailyRanks, activePoint.date)}</tspan>
      </text>
    </g> : null}
    <text className={styles.axisLabel} x={(geometry.plot.left + geometry.width - geometry.plot.right) / 2}
      y={height - 8} textAnchor="middle">日期</text>
    <text className={styles.axisLabel} transform={`translate(18 ${(geometry.plot.top + height - geometry.plot.bottom) / 2}) rotate(-90)`}
      textAnchor="middle">累计积分</text>
  </svg>;
}

export function PlayerPointsTrend({ ledger, dailyRanks = {} }: {
  ledger: PlayerLedgerEntry[]; dailyRanks?: Record<string, number>;
}) {
  const data = dailyPoints(ledger);
  const titleId = "player-points-trend-title";
  const desktopGeometry = chartGeometry(data.points, data.min, data.max, data.ticks, false);
  const mobileGeometry = chartGeometry(data.points, data.min, data.max, data.ticks, true);

  return <section className={styles.panel} aria-labelledby={titleId}>
    <header className={styles.heading}><h2 id={titleId}>积分走势</h2><p>按日期汇总</p></header>
    {data.points.length ? <>
      <figure className={styles.figure}>
        <TrendChart points={data.points} geometry={desktopGeometry} titleId={titleId}
          descriptionId="player-points-trend-description-desktop" hasPending={data.hasPending}
          hasUnknownDate={data.hasUnknownDate} dailyRanks={dailyRanks} compact={false} />
        <TrendChart points={data.points} geometry={mobileGeometry} titleId={titleId}
          descriptionId="player-points-trend-description-mobile" hasPending={data.hasPending}
          hasUnknownDate={data.hasUnknownDate} dailyRanks={dailyRanks} compact />
        {data.hasPending ? <figcaption>空心点表示当天含待结算结果；当日积分只合计已结算对局。</figcaption> : null}
      </figure>
      <div className={styles.screenReaderOnly}>
        <table>
          <caption>逐日积分走势数据</caption>
          <thead><tr><th scope="col">日期</th><th scope="col">当日积分</th><th scope="col">累计积分</th><th scope="col">当日排名</th></tr></thead>
          <tbody>{data.points.map((point) => <tr key={`${point.date}-${point.index}`}>
            <th scope="row">{formatDate(point.date)}</th>
            <td>{point.points === null ? `待结算（${point.pendingGames} 场）` : `${formatNumber(point.points)}${point.pendingGames ? `（另有 ${point.pendingGames} 场待结算）` : ""}`}</td>
            <td>{formatNumber(point.cumulativePoints)}</td>
            <td>{dailyRankText(dailyRanks, point.date)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </> : <p className={styles.empty}>当前范围暂无积分对局。</p>}
  </section>;
}
