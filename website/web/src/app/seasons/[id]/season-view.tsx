import { ArchiveLink } from "@/components/archive-link";
import { GameArchiveList } from "@/components/game-archive-list";
import { formatDate, formatNumber } from "@/lib/format";
import type { GameSummary, Overview, Stats } from "@/lib/types";
import styles from "./season-view.module.css";

export function SeasonView({ season, stats, recent, regularCount, finalsCount }: {
  season: Overview["seasons"][number]; stats: Stats; recent: GameSummary[]; regularCount: number; finalsCount: number;
}) {
  const id = season.id;
  const latestDate = recent.find((game) => game.date)?.date;
  const boardTotal = stats.boards.reduce((sum, board) => sum + board.games, 0) || 1;
  const phaseLinks = [
    { label: "正赛", phase: "regular", count: regularCount },
    { label: "决赛周", phase: "finals_week", count: finalsCount },
  ];

  return <div className={`page-wrap season-page ${styles.season}`}>
    <div className="breadcrumb"><ArchiveLink href="/">档案首页</ArchiveLink><span>/</span><span>赛季索引</span></div>
    <header className={styles.masthead}>
      <h1><span>{season.id}</span> {season.name}</h1>
      <dl aria-label="赛季收录范围">
        <div><dt>对局</dt><dd>{formatNumber(season.games)} 局</dd></div>
        <div><dt>比赛日</dt><dd>{formatNumber(season.days)} 天</dd></div>
        <div><dt>版型</dt><dd>{formatNumber(stats.boards.length)} 种</dd></div>
        {latestDate && <div><dt>最新对局</dt><dd><time dateTime={latestDate}>{formatDate(latestDate)}</time></dd></div>}
      </dl>
    </header>

    <section className="season-phase-section">
      <div className="section-heading"><h2>比赛阶段</h2></div>
      <div className="season-phase-grid">{phaseLinks.map((item) => <ArchiveLink key={item.phase} href={"/games?season=" + encodeURIComponent(id) + "&phase=" + encodeURIComponent(item.phase)} className="season-phase-card">
        <strong>{item.label}</strong><b>{formatNumber(item.count)} <span>局</span></b>
      </ArchiveLink>)}</div>
      <div className="season-leaderboard-links"><span>赛季积分与冠军</span><ArchiveLink href={`/leaderboard?season=${encodeURIComponent(id)}&phase=all`}>整季积分榜 <b>→</b></ArchiveLink><ArchiveLink href={`/leaderboard?season=${encodeURIComponent(id)}&phase=finals_week`}>决赛周冠军榜 <b>→</b></ArchiveLink></div>
    </section>

    <section className="season-recent-section">
      <div className="section-heading"><h2>本季近期对局</h2><ArchiveLink className="button button-outline" href={"/games?season=" + encodeURIComponent(id)}>全部对局 <span>→</span></ArchiveLink></div>
      <GameArchiveList games={recent} empty="当前赛季没有可展示的对局。" />
    </section>

    <section className="season-board-section">
      <div className="section-heading"><h2>版型分布</h2></div>
      {stats.boards.length ? <div className="season-board-list">{stats.boards.map((board, index) => <div className="season-board-row" key={board.code}>
        <span className="board-order">{String(index + 1).padStart(2, "0")}</span><strong>{board.name}</strong><div className="bar-track"><span style={{ width: Math.max(0, Math.round(board.games / boardTotal * 100)) + "%" }} /></div><b>{formatNumber(board.games)}</b>
      </div>)}</div> : <div className="empty-state"><span className="empty-number">—</span><p>当前赛季还没有版型统计。</p></div>}
    </section>

    <details className="release-details"><summary>数据版本</summary><div className="release-detail-content"><span>{stats.release_id}</span></div></details>
  </div>;
}
