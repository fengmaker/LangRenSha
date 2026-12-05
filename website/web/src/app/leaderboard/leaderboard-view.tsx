"use client";

import { useSyncExternalStore } from "react";
import { ArchiveLink } from "@/components/archive-link";
import { LeaderboardScroll } from "@/components/leaderboard-scroll";
import { LeaderboardMetricDetails, LeaderboardSampleLink } from "@/components/leaderboard-metric-details";
import { LeaderboardCalculationRules } from "@/components/leaderboard-calculation-rules";
import type { Leaderboard, LeaderboardItem, LeaderboardMetricKey, Overview } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/format";
import { publicPagePath } from "@/lib/site-mode";
import { fetchLeaderboardSamples, updateStaticQuery } from "@/lib/static-browser";
import { leaderboardColumnGroups, rankLeaderboard, type LeaderboardSortField } from "./leaderboard-ranking";
import styles from "./leaderboard.module.css";

const pointsTiers = [
  { tone: "gray", minimum: -Infinity },
  { tone: "green", minimum: 0 },
  { tone: "cyan", minimum: 3 },
  { tone: "blue", minimum: 5 },
  { tone: "violet", minimum: 10 },
  { tone: "orange", minimum: 20 },
  { tone: "red", minimum: 30 },
  { tone: "gold", minimum: 35 },
] as const;
const finalsPointsTones = pointsTiers.map(({ tone }) => tone).reverse();

// Wide pointer-driven layouts pin a separate header while the document scrolls.
const desktopHeaderQuery = "(width > 760px) and (pointer: fine)";
function subscribeToDesktopHeader(notify: () => void) {
  const media = window.matchMedia(desktopHeaderQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const hasDesktopHeader = () => window.matchMedia(desktopHeaderQuery).matches;
const serverDesktopHeader = () => false;

function percentage(rate: number | null): string { return typeof rate === "number" && Number.isFinite(rate) ? `${(rate * 100).toFixed(1)}%` : "—"; }
function RateCell({ field, label, player, samples = true }: { field: LeaderboardMetricKey; label: string; player: LeaderboardItem; samples?: boolean }) {
  const value = player[field];
  return <td><strong>{percentage(value.rate)}</strong><div className="leaderboard-rate-detail">
    {samples ? <LeaderboardSampleLink label={label} field={field} metric={value} playerId={player.id} playerName={player.name} />
      : <span className="leaderboard-rate-equation">{formatNumber(value.numerator)} / {formatNumber(value.denominator)}</span>}
  </div></td>;
}
function BluffCountCell({ player }: { player: LeaderboardItem }) {
  const count = player.bluff_count_complete ? formatNumber(player.bluff_count) : player.bluff_count ? `≥${formatNumber(player.bluff_count)}` : "—";
  return <td><strong>{count}</strong></td>;
}

function TableHeading({ sortField, onSort, pinnedCopy = false }: { sortField: LeaderboardSortField; onSort?: (field: LeaderboardSortField) => void; pinnedCopy?: boolean }) {
  return <><colgroup><col className="leaderboard-rank-col" /><col className="leaderboard-name-col" /></colgroup>
    {leaderboardColumnGroups.map(({ label, columns }) => <colgroup key={label}>
      {columns.map(([field]) => <col key={field} data-field={field} />)}
    </colgroup>)}<thead>
    <tr className="leaderboard-group-head" aria-hidden={pinnedCopy || undefined}><th scope="col" rowSpan={2}>名次</th><th scope="col" rowSpan={2}>选手</th>{leaderboardColumnGroups.map(({ label, columns }) => <th key={label} scope="colgroup" colSpan={columns.length}>{label}</th>)}</tr>
    <tr>{leaderboardColumnGroups.flatMap(({ columns }) => columns.map(([field, label]) => {
      const active = sortField === field;
      const text = <><span>{label}</span><span className={styles.sortArrow} aria-hidden="true" /></>;
      return <th key={field} scope="col" className={field === "points" ? `${styles.sortColumn} ${styles.pointsHeading}` : styles.sortColumn} aria-sort={!pinnedCopy && active ? "descending" : undefined}>
        {onSort ? <button type="button" className={styles.sortLabel} data-active={active} aria-label={`按${label}从高到低排名`} aria-pressed={active} onClick={() => onSort(field)}>{text}</button>
          : <span className={styles.sortLabel} data-active={active}>{text}</span>}
      </th>;
    }))}</tr>
  </thead></>;
}

export function LeaderboardView({ data, seasonOptions, availablePhases, sortField, onSort, snapshotId }: {
  data: Leaderboard;
  seasonOptions: Overview["seasons"];
  availablePhases?: string[];
  sortField: LeaderboardSortField;
  onSort: (field: LeaderboardSortField) => void;
  snapshotId: string;
}) {
  const { season, phase } = data;
  const desktopHeader = useSyncExternalStore(subscribeToDesktopHeader, hasDesktopHeader, serverDesktopHeader);
  const rankedPlayers = rankLeaderboard(data.items, sortField);
  const finalsScores = phase === "finals_week"
    ? [...new Set(data.items.filter((player) => player.points_complete).map((player) => player.points))].sort((a, b) => b - a)
    : [];
  const finalsPointsTiers = new Map(finalsScores.map((points, index) => [points, finalsPointsTones[index] ?? "gray"]));
  const seasons = seasonOptions.map(({ id, name }) => ({ id, name }));
  if (!seasons.some((item) => item.id === season)) seasons.unshift({ id: season, name: season });
  const sortParam = sortField === "points" ? "" : `&sort=${encodeURIComponent(sortField)}`;
  const href = (nextPhase: Leaderboard["phase"]) => `/leaderboard?season=${encodeURIComponent(season)}&phase=${nextPhase}${sortParam}`;
  const seasonCompleted = data.season_status === "completed";
  const hasFinalsWeek = !availablePhases || availablePhases.includes("finals_week");
  return <div className={"page-wrap leaderboard-page " + styles.page}>
    <header className={styles.masthead}>
      <div className={styles.heading}>
        <h1><span>{season}</span> {phase === "finals_week" ? "决赛周冠军榜" : "积分榜"}</h1>
      </div>
      <dl className={styles.scope}>
        <div><dt>计分对局</dt><dd>{formatNumber(data.game_count)} 局</dd></div>
        <div><dt>上榜选手</dt><dd>{formatNumber(data.items.length)} 位</dd></div>
        {data.latest_date ? <div><dt>最新对局</dt><dd><time dateTime={data.latest_date}>{formatDate(data.latest_date)}</time></dd></div> : null}
      </dl>
      <ArchiveLink className="button button-outline" href={`/players?season=${encodeURIComponent(season)}`}>浏览选手 <span aria-hidden="true">→</span></ArchiveLink>
    </header>
    <section className={`filter-panel ${styles.filters}`} aria-label="积分榜筛选">
      <form key={season} method="get" action={publicPagePath("/leaderboard")} className={styles.seasonForm} onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        updateStaticQuery(new URLSearchParams(Array.from(fields, ([name, value]) => [name, String(value)])));
      }}>
        <label className="filter-field">
          <span>赛季</span>
          <select name="season" defaultValue={season}>{seasons.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.id}</option>)}</select>
        </label>
        <input type="hidden" name="phase" value={phase} />
        {sortParam ? <input type="hidden" name="sort" value={sortField} /> : null}
        <button className="button button-primary" type="submit">切换赛季 <span aria-hidden="true">→</span></button>
      </form>
      <nav className="leaderboard-tabs" aria-label="积分榜阶段">
        <ArchiveLink href={href("all")} aria-current={phase === "all" ? "page" : undefined}>整季积分榜</ArchiveLink>
        {hasFinalsWeek ? <ArchiveLink href={href("finals_week")} aria-current={phase === "finals_week" ? "page" : undefined}>决赛周冠军榜</ArchiveLink> : null}
      </nav>
      {phase === "finals_week" ? <p className={styles.phaseNote}>出场、胜率与投票指标按整季统计。</p> : null}
    </section>
    <div className={styles.results}>
      {rankedPlayers.length ? <LeaderboardMetricDetails key={`${season}/${phase}`} loadSamples={() => fetchLeaderboardSamples(snapshotId, season, phase)}>
        <LeaderboardScroll heading={desktopHeader && <TableHeading sortField={sortField} onSort={onSort} pinnedCopy />}>
          <table className="leaderboard-table leaderboard-comparison">
            <TableHeading sortField={sortField} onSort={desktopHeader ? undefined : onSort} />
            <tbody>{rankedPlayers.map(({ player, rank }) => <tr key={player.id}
              data-points-tier={player.points_complete
                ? finalsPointsTiers.get(player.points) ?? pointsTiers.findLast(({ minimum }) => player.points >= minimum)?.tone
                : undefined}>
              <td><span className={styles.rankNumber} data-top-rank={rank === 1 || rank === 2 || rank === 3 ? rank : undefined}>{rank === null ? "—" : formatNumber(rank)}</span></td>
              <td><ArchiveLink className="leaderboard-player" href={`/players/${encodeURIComponent(player.id)}?season=${encodeURIComponent(season)}`}><strong>{player.name}</strong></ArchiveLink></td>
              <td className="leaderboard-points"><strong>{player.points_complete ? formatNumber(player.points) : `已知小计 ${formatNumber(player.points)}`}</strong>{player.points_complete ? null : <small>{formatNumber(player.pending_games)} 场{seasonCompleted ? "结果待核" : "待结算"}；非最终积分</small>}</td>
              <td>{formatNumber(player.appearances)}</td><RateCell label="整季胜率" player={player} field="total_win_rate" samples={false} />
              <RateCell label="出场率" player={player} field="attendance" samples={false} /><td>{formatNumber(player.wins)}</td><RateCell label="上警率" player={player} field="sheriff_registration_rate" />
              <td>{formatNumber(player.good_win_rate.numerator)}</td><RateCell label="好人胜率" player={player} field="good_win_rate" samples={false} /><td>{formatNumber(player.wolf_vote_rate.numerator)}</td><RateCell label="投狼率" player={player} field="wolf_vote_rate" /><td>{formatNumber(player.exile_abstentions)}</td><RateCell label="好人上警率" player={player} field="good_sheriff_registration_rate" /><RateCell label="好人警下率" player={player} field="good_off_police_rate" /><RateCell label="警徽正确率" player={player} field="sheriff_seer_vote_rate" /><RateCell label="跟真预言家投票率" player={player} field="seer_follow_rate" />
              <td>{formatNumber(player.werewolf_appearances)}</td><td>{formatNumber(player.werewolf_win_rate.numerator)}</td><RateCell label="狼人胜率" player={player} field="werewolf_win_rate" samples={false} /><RateCell label="拿狼率" player={player} field="werewolf_draw_rate" samples={false} /><RateCell label="自爆率" player={player} field="werewolf_self_explosion_rate" /><RateCell label="狼人上警率" player={player} field="werewolf_sheriff_registration_rate" />
              <BluffCountCell player={player} /><RateCell label="悍跳率" player={player} field="bluff_rate" /><RateCell label="悍跳成功率" player={player} field="bluff_success_rate" />
            </tr>)}</tbody>
          </table>
        </LeaderboardScroll>
      </LeaderboardMetricDetails> : <div className="empty-state"><span className="empty-number">—</span><p>当前阶段还没有可展示的积分记录。</p></div>}
    </div>
    <details className="methodology-details">
      <summary>统计范围与数据版本</summary>
      <p>整季榜累计全季计分对局的积分，决赛周冠军榜仅累计决赛周的计分对局。出场、胜率与投票指标均按整季计算。待定记录不按失败或零分处理。</p>
      {data.scoring_excluded_dates?.length ? <p>{data.scoring_excluded_dates.map(formatDate).join("、")}的对局不计分。</p> : null}
      {data.scoring_excluded_games?.length ? <p>{data.scoring_excluded_games.map(({ date, game_number, board_name }) => `${formatDate(date)}${game_number ? `第 ${game_number} 局` : `「${board_name}」`}`).join("、")}不计分。</p> : null}
      <p>悍跳次数与成功结果按逐局已确认结论统计；归属不明时显示“≥已识别次数”或“—”，待定样本排除在相应比例之外。</p>
      <p>数据版本：<code>{data.release_id}</code></p>
    </details>
    <LeaderboardCalculationRules scoring={data.scoring} />
  </div>;
}
