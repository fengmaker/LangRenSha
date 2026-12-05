export type SnapshotManifest = {
  schema_version: number;
  snapshot_id: string;
  build_id?: string | null;
  release_id: string;
  source_hash?: string;
  document_hashes?: Record<string, string>;
  player_photo_thumbnails?: Record<string, string>;
  seasons: { id: string; game_count: number; phases?: string[] }[];
  ranges: { start: string; end: string; seasons: string[] }[];
  complete: boolean;
  partial?: { enabled: boolean; season?: string; game_id?: string; player_id?: string };
};

export type Release = {
  id: string;
  published_at: string | null;
  game_count: number;
  source_hash: string;
  active?: boolean;
};

export type RoleCount = { role: string; count: number };
export type BoardCount = { code: string; name: string; count: number };
export type BoardSummary = { code: string; name: string; games: number };
export type PlayerSummary = {
  id: string;
  name: string;
  appearances: number;
  roles: RoleCount[];
  photo?: PlayerPhoto | null;
  stats?: Pick<PlayerStats, "appearances" | "wins" | "losses" | "pending_games" | "points" | "points_complete" | "total_win_rate">;
};
export type PlayerCard = {
  id: string;
  name: string;
  appearances: number;
  photo?: Pick<PlayerPhoto, "url" | "season">;
  stats?: { wins: number; losses: number; win_rate: number | null };
};
export type Metric = {
  numerator: number;
  denominator: number;
  rate: number | null;
  excluded: number;
  game_ids: string[];
  samples?: { game_id: string; positive: number; negative: number }[];
};
export type PerformanceKey =
  | "witch_poison_count" | "witch_poison_wolf_rate" | "witch_poison_wolf_kills"
  | "hunter_shot_count" | "hunter_shot_wolf_rate" | "hunter_shot_wolf_kills"
  | "mechanical_poison_count" | "mechanical_shot_count"
  | "mechanical_wolf_count" | "mechanical_wolf_rate"
  | "mechanical_learn_rate" | "mechanical_poison_god_kills" | "mechanical_shot_god_kills"
  | "mechanical_guard_count" | "mechanical_reflect_god_kills" | "mechanical_check_count"
  | "mechanical_extra_attack_count" | "guard_count" | "guard_knife_hits" | "guard_knife_hit_rate"
  | "seer_campaign_count" | "seer_badge_count" | "seer_first_day_exiled"
  | "bluff_badge_count" | "bluff_first_day_exiled"
  | "first_night_targeted" | "first_night_death" | "first_day_exiled";
export type PlayerPhoto = { url: string; original_url?: string; season: string; source_url: string; source_date: string };
export type PlayerLedgerEntry = {
  season?: string;
  game_id: string;
  date: string;
  game_number: number | null;
  phase: string;
  board_name: string;
  role: string | null;
  role_label?: string | null;
  mechanical_learned_role?: string | null;
  faction: string | null;
  faction_inferred?: boolean;
  result: "win" | "loss" | "unknown";
  scoring_eligible?: boolean;
  points: number | null;
  cumulative_points: number;
  pending_count: number;
};
export type RankingEntry = { id: string; name: string; rank: number; tied: boolean; value: number; sample_count: number; appearances: number; effective_game_count?: number };
export type MetricRanking = { rank: number; total: number; tied: boolean };
export type PlayerRankingKey = "points" | "appearances" | "attendance" | "total_win_rate" | "wins" | "losses" | "werewolf_win_rate" | "good_win_rate" | "sheriff_registration_rate" | "seer_follow_rate" | "sheriff_seer_vote_rate"
  | "good_wins" | "wolf_vote_rate" | "good_sheriff_registration_rate" | "werewolf_appearances" | "werewolf_wins"
  | "werewolf_draw_rate" | "werewolf_self_explosion_rate" | "werewolf_sheriff_registration_rate" | "bluff_count" | "bluff_rate" | "bluff_success_rate"
  | PerformanceKey;
export type PlayerBoardStats = {
  code: string | null;
  name: string | null;
  appearances: number;
  wins: number;
  losses: number;
  pending_games: number;
  win_rate: number | null;
  metric: Metric;
  ranking: MetricRanking | null;
  ranking_board: RankingEntry[];
};
export type PlayerStats = {
  appearances: number;
  scope_games: number;
  wins: number;
  losses: number;
  pending_games: number;
  points: number;
  points_complete: boolean;
  attendance: Metric;
  total_win_rate: Metric;
  werewolf_win_rate: Metric;
  good_win_rate: Metric;
  sheriff_registration_rate: Metric;
  wolf_vote_rate: Metric;
  exile_abstentions: number;
  good_sheriff_registration_rate: Metric;
  good_off_police_rate: Metric;
  werewolf_appearances: number;
  werewolf_draw_rate: Metric;
  werewolf_self_explosion_rate: Metric;
  werewolf_sheriff_registration_rate: Metric;
  werewolf_off_police_rate: Metric;
  bluff_count?: number;
  bluff_count_complete?: boolean;
  bluff_rate?: Metric;
  bluff_success_rate?: Metric;
  performance?: Partial<Record<PerformanceKey, Metric>>;
  seer_follow_rate: Metric;
  sheriff_seer_vote_rate: Metric;
  rankings?: Partial<Record<PlayerRankingKey, MetricRanking | null>>;
  ranking_boards?: Partial<Record<PlayerRankingKey, RankingEntry[]>>;
  roles: { role: string; appearances: number; wins: number; losses: number; pending_games: number; win_rate: number | null; ranking?: MetricRanking | null; ranking_board?: RankingEntry[]; metric?: Metric }[];
  boards?: PlayerBoardStats[];
  ledger: PlayerLedgerEntry[];
  daily_points_ranks?: Record<string, number>;
  notes: string[];
};
export type GamePlayer = {
  id: string | null;
  name: string;
  seat: number;
  role: string | null;
  role_label?: string | null;
  faction: string | null;
};
export type GameSummary = {
  id: string;
  season: string;
  date: string;
  phase: string;
  game_number: number | null;
  board: { code: string; name: string };
  winner: string | null;
  players: GamePlayer[];
  ballot_count: number;
  round_count: number;
};
export type Overview = {
  release: Release;
  totals: { games: number; days: number; players: number; ballots: number; votes: number };
  seasons: { id: string; name: string; games: number; days: number }[];
  boards: { code: string; name: string; games: number }[];
  recent_games: GameSummary[];
};
export type PageResult<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  release_id: string;
};
export type GameEvent = {
  inferred?: boolean;
  inference_note?: string;
  invalidated?: boolean;
  blocked_by_game_end?: boolean;
  terminal?: boolean;
  resolved_targets?: number[];
  slot?: string | null;
  slot_label?: string | null;
  action?: string | null;
  actor?: number | null;
  targets?: number[] | null;
  result?: string | null;
  display_result?: string | null;
  start_seat?: number | null;
  direction?: string | null;
  votes?: unknown[] | null;
  random_point?: number | null;
  speech_scope?: string | null;
  availability?: string | null;
  effects?: GameEffect[] | null;
  description?: string | null;
};
export type GameEffect = {
  kind: string;
  intended_target?: number | null;
  dead_seat?: number | null;
  shield_actor?: number | null;
};
export type GameRound = {
  number: number;
  night: GameEvent[];
  day: GameEvent[];
};
export type Seat = {
  is_puppet?: boolean;
  seat: number;
  person_id: string | null;
  name: string | null;
  role: string | null;
  role_label?: string | null;
  faction: string | null;
  learning_target: number | null;
  learned_role: string | null;
};
export type Vote = { voter: number; target: number | null; state: string; basis?: string | null };
export type Ballot = {
  id: string;
  day: number;
  kind: string;
  number: number;
  stage: string;
  status: string;
  candidates: number[] | null;
  eligible_voters: number[] | null;
  votes: Vote[];
  tied_candidates: number[];
  winner: number | null;
  unrecorded_voters: number[];
};
export type VotingDay = { day: number; sheriff?: string; exile?: string };
export type VotingData = {
  registrations?: { id: string; day: number; on_police: number[] | null; off_police: number[] | null }[];
  ballots?: Ballot[];
  interruptions?: { day?: number; kind?: string; reason?: string; status?: string }[];
  days?: VotingDay[];
};
export type GameTimeline = {
  phases: {
    number: number;
    phase: "night" | "day";
    label: string;
    terminal: boolean;
    items: (
      { kind: "event"; slot: string; title: string; text: string; events: GameEvent[] }
      | { kind: "ballot"; slot: string; title: string; ballot: Ballot }
    )[];
  }[];
};
export type GameDetail = GameSummary & {
  release_id: string;
  scoring_eligible?: boolean;
  commentators: string[];
  referee: string | null;
  seats: Seat[];
  rounds: GameRound[];
  timeline: GameTimeline;
  presentation?: {
    version: number; rounds: GameRound[]; omitted_events: number;
    terminal?: { round: number; phase: "night" | "day"; events: GameEvent[] } | null;
  };
  voting: VotingData;
  endgame: { phases: { phase?: string; kind?: string; day?: number | null; actor?: number | null; declared_targets?: number[]; result?: string | null; note?: string | null }[] };
  source: { url: string | null; bvid: string | null };
  data_notes: string[];
};
export type PlayerDetail = {
  id: string;
  name: string;
  appearances: number;
  roles: RoleCount[];
  boards: BoardCount[];
  games: GameSummary[];
  release_id: string;
  analytics_version?: number;
  stats?: PlayerStats;
  scope?: { season: string; phase: string; games: number; season_start?: string; season_end?: string; seasons?: string[]; minimum_appearances?: number };
  available_seasons?: string[];
  photo?: PlayerPhoto | null;
};
export type LeaderboardMetric = Pick<Metric, "numerator" | "denominator" | "rate" | "excluded">;

export type LeaderboardItem = {
  rank: number;
  id: string;
  name: string;
  appearances: number;
  wins: number;
  losses: number;
  pending_games: number;
  points: number;
  points_complete: boolean;
  total_win_rate: LeaderboardMetric;
  werewolf_win_rate: LeaderboardMetric;
  good_win_rate: LeaderboardMetric;
  attendance: LeaderboardMetric;
  sheriff_registration_rate: LeaderboardMetric;
  good_sheriff_registration_rate: LeaderboardMetric;
  good_off_police_rate: LeaderboardMetric;
  wolf_vote_rate: LeaderboardMetric;
  exile_abstentions: number;
  werewolf_appearances: number;
  werewolf_draw_rate: LeaderboardMetric;
  werewolf_self_explosion_rate: LeaderboardMetric;
  werewolf_sheriff_registration_rate: LeaderboardMetric;
  werewolf_off_police_rate: LeaderboardMetric;
  seer_follow_rate: LeaderboardMetric;
  sheriff_seer_vote_rate: LeaderboardMetric;
  bluff_count: number;
  bluff_count_complete: boolean;
  bluff_rate: LeaderboardMetric;
  bluff_success_rate: LeaderboardMetric;
};
export type Leaderboard = {
  release_id: string;
  season: string;
  season_status: "completed" | "ongoing" | "unknown";
  phase: "all" | "finals_week";
  game_count: number;
  scoring_excluded_dates?: string[];
  scoring_excluded_games?: { date: string; game_number: number | null; board_name: string }[];
  pending_games: number;
  scoring: { werewolf_win: number; good_win: number; loss: number };
  items: LeaderboardItem[];
  latest_date: string | null;
};
export type LeaderboardMetricKey = {
  [Key in keyof LeaderboardItem]: LeaderboardItem[Key] extends LeaderboardMetric ? Key : never;
}[keyof LeaderboardItem];
export type LeaderboardSamples = {
  items: (Pick<LeaderboardItem, "id"> & Record<LeaderboardMetricKey, Pick<Metric, "samples">>)[];
  sample_games: { game_id: string; season: string; date: string; game_number: number | null;
    board_name: string; roles: Record<string, string | null> }[];
};
export type Stats = {
  release_id: string;
  available_seasons: string[];
  scope: { season_start: string; season_end: string; seasons: string[] };
  game_count: number;
  roles: RoleCount[];
  boards: {
    code: string;
    name: string;
    games: number;
    good_wins: number;
    werewolf_wins: number;
    unknown: number;
  }[];
  players: PlayerSummary[];
  methodology: string[];
};
