import { StaticPlayerPhoto } from "@/components/static-player-photo";
import type { Metric, PlayerDetail } from "@/lib/types";
import type { PlayerOverviewMetrics } from "./player-overview";
import styles from "./player-detail.module.css";

function RateValue({ rate }: { rate: number | null }) {
  return <strong className={styles.rateValue}>{rate === null ? "—" : <>{(rate * 100).toFixed(1)}<small>%</small></>}</strong>;
}

function RateBar({ label, fullLabel, metric }: { label: string; fullLabel?: string; metric: Metric }) {
  return <div className={styles.rateBar}>
    <dt>{fullLabel ? <abbr title={fullLabel}>{label}</abbr> : label}</dt>
    <dd>
      <RateValue rate={metric.rate} />
      <span className={styles.rateLine} aria-hidden="true">
        {metric.rate !== null && <i style={{ width: `${metric.rate * 100}%` }} />}
      </span>
    </dd>
  </div>;
}

export function PlayerMasthead({ player, metrics }: { player: PlayerDetail; metrics: PlayerOverviewMetrics }) {
  const stats = player.stats;
  return <header className={styles.masthead}>
    <div className="profile-photo-frame">
      {player.photo ? <StaticPlayerPhoto photo={player.photo} alt={`${player.name} · ${player.photo.season} 官方海报`} />
        : <div className="profile-photo-empty">暂无照片</div>}
      <div className={styles.portraitCaption}>
        <h1>{player.name}</h1>
      </div>
    </div>
    {stats && <>
      <dl className={styles.winRates} aria-label="阵营胜率与综合胜率">
        {metrics.filter(({ axis }) => axis.group === "win").map(({ axis, metric }) =>
          <div key={axis.key} data-rate={axis.key}>
            <dt>{axis.label}</dt>
            <dd>
              {axis.key === "total_win_rate" && <svg className={styles.gauge} viewBox="0 0 160 84" aria-hidden="true">
                <path d="M4 80a76 76 0 0 1 152 0" pathLength="100" />
                {metric.rate !== null && <path d="M4 80a76 76 0 0 1 152 0" pathLength="100" strokeDasharray={`${metric.rate * 100} 100`} />}
              </svg>}
              <RateValue rate={metric.rate} />
            </dd>
          </div>)}
      </dl>
      <dl className={styles.rateBars} aria-label="出场、上警与投票表现">
        <RateBar label="出场率" metric={stats.attendance} />
        <RateBar label="上警率" metric={stats.sheriff_registration_rate} />
        <RateBar label="拿狼率" metric={stats.werewolf_draw_rate} />
        {metrics.filter(({ axis }) => axis.group === "vote").map(({ axis, metric }) =>
          <RateBar key={axis.key} label={"chartLabel" in axis ? axis.chartLabel : axis.label}
            fullLabel={"chartLabel" in axis ? axis.label : undefined} metric={metric} />)}
      </dl>
    </>}
  </header>;
}
