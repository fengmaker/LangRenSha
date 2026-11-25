"use client";

import { useEffect, useState, type FormEvent } from "react";
import styles from "./player-detail.module.css";

export function SeasonRangeFilter({ action, seasons, start, end, onApply }: {
  action: string; seasons: string[]; start: string; end: string;
  onApply?: (start: string, end: string) => void;
}) {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  useEffect(() => { setFrom(start); setTo(end); }, [start, end]);

  function changeStart(value: string) {
    setFrom(value);
    if (to !== "latest" && seasons.indexOf(to) < seasons.indexOf(value)) setTo(value);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    if (!onApply) return;
    event.preventDefault();
    onApply(from, to);
  }

  return <form method="get" action={action} className={styles.seasonPicker} aria-label="筛选赛季范围" onSubmit={submit}>
    <span aria-hidden="true">赛季</span>
    <select name="season_start" aria-label="起始赛季" value={from} onChange={(event) => changeStart(event.target.value)}>
      {seasons.map((season) => <option key={season} value={season}>{season}</option>)}
    </select>
    <span aria-hidden="true">至</span>
    <select name="season_end" aria-label="结束赛季" value={to} onChange={(event) => setTo(event.target.value)}>
      <option value="latest">最新</option>
      {seasons.map((season, index) => <option key={season} value={season} disabled={index < seasons.indexOf(from)}>{season}</option>)}
    </select>
    <button type="submit">应用</button>
  </form>;
}
