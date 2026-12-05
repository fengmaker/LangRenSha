import { ArchiveLink } from "@/components/archive-link";
import { GameArchiveList } from "@/components/game-archive-list";
import { formatDate, formatNumber } from "@/lib/format";
import { publicPath } from "@/lib/site-mode";
import type { Overview } from "@/lib/types";
import styles from "./home.module.css";

export function HomeView({ data }: { data: Overview }) {
  const { totals, seasons, boards, recent_games: recentGames = [] } = data;
  const latestDate = recentGames.find((game) => game.date)?.date;
  const metrics = [
    { label: "已整理对局", value: totals.games },
    { label: "比赛日", value: totals.days },
    { label: "选手档案", value: totals.players },
    { label: "票型 / 投票", value: totals.ballots, secondary: totals.votes },
  ];

  return (
    <>
      <section className={styles.cover} aria-labelledby="archive-headline">
        <div className={styles.coverCopy}>
          <h1 id="archive-headline">狼人杀<br />大师赛档案</h1>
          <p>每一局，都有迹可循。</p>
          <div className={styles.coverActions}>
            <ArchiveLink className={"button button-primary " + styles.coverButton} href="/games">浏览对局 <span className={styles.arrow} aria-hidden="true" /></ArchiveLink>
            <ArchiveLink className={styles.coverLink} href="/leaderboard">查看积分榜 <span className={styles.arrow} aria-hidden="true" /></ArchiveLink>
          </div>
        </div>
        <div className={styles.coverArt} aria-hidden="true">
          <img src={publicPath("/art/cover-archive.webp")} alt="" width="1536" height="1024" fetchPriority="high" />
        </div>
      </section>

      <div className={"page-wrap " + styles.archive}>
        <section aria-labelledby="recent-games-heading">
          <div className={styles.sectionHeading}>
            <h2 id="recent-games-heading">近期对局</h2>
            <ArchiveLink className={styles.indexLink} href="/games">全部对局 <span className={styles.arrow} aria-hidden="true" /></ArchiveLink>
          </div>
          <GameArchiveList games={recentGames} empty="暂无近期比赛。" />
        </section>

        <section className={styles.overview} aria-labelledby="overview-heading">
          <div className={styles.overviewHeading}>
            <h2 id="overview-heading">档案概览</h2>
            <p>
              {seasons.length ? <span>收录赛季 {seasons.map((season) => season.id).join("、")}</span> : null}
              {latestDate ? <span>最新对局 <time dateTime={latestDate}>{formatDate(latestDate)}</time></span> : null}
            </p>
          </div>
          <dl className={styles.metrics}>
            {metrics.map(({ label, value, secondary }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{formatNumber(value)}{secondary !== undefined ? <small> / {formatNumber(secondary)}</small> : null}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className={styles.index}>
          <section aria-labelledby="season-index-heading">
            <div className={styles.sectionHeading}><h2 id="season-index-heading">赛季索引</h2></div>
            <ul className={styles.seasons}>
              {seasons.map((season) => (
                <li key={season.id}>
                  <ArchiveLink href={"/seasons/" + encodeURIComponent(season.id)} className={styles.season}>
                    <span className={styles.seasonCode}>{season.id}</span>
                    <span><strong>{season.name}</strong><small>{formatNumber(season.days)} 个比赛日</small></span>
                    <span className={styles.seasonCount}>{formatNumber(season.games)} 局</span>
                    <span className={styles.arrow} aria-hidden="true" />
                  </ArchiveLink>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="board-distribution-heading">
            <div className={styles.sectionHeading}>
              <h2 id="board-distribution-heading">版型分布</h2>
              <ArchiveLink href="/stats" className={styles.indexLink}>查看数据说明 <span className={styles.arrow} aria-hidden="true" /></ArchiveLink>
            </div>
            <ul className={styles.distribution}>
              {boards.map((board) => (
                <li key={board.code}>
                  <span>{board.name}</span>
                  <span className={styles.boardTrack} aria-hidden="true"><span style={{ width: (board.games / (totals.games || 1)) * 100 + "%" }} /></span>
                  <strong>{formatNumber(board.games)} 局</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
