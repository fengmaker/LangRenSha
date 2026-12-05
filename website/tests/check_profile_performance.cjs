/* Offline SSR checks for new player profile performance metrics. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const [modulesArg, sourceArg] = process.argv.slice(2);
const modules = path.resolve(modulesArg ?? path.join(__dirname, '../web/node_modules'));
const source = path.resolve(sourceArg ?? path.join(__dirname, '../web/src'));
const ts = require(path.join(modules, 'typescript'));
const React = require(path.join(modules, 'react'));
const { renderToStaticMarkup } = require(path.join(modules, 'react-dom/server'));
const cache = new Map();
let profileHash = '';

function load(relative) {
  const filename = path.join(source, relative);
  if (cache.has(filename)) return cache.get(filename).exports;
  const module = { exports: {} };
  cache.set(filename, module);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const localRequire = (name) => {
    if (name === 'react' && relative.endsWith('/player-chapters.tsx')) return {
      ...React, useSyncExternalStore: (subscribe, getSnapshot) => React.useSyncExternalStore(subscribe, getSnapshot, () => profileHash),
    };
    if (name === 'react') return React;
    if (name.endsWith('.module.css')) return {
      __esModule: true, default: new Proxy({}, { get: (_, className) => className }),
    };
    if (name === './season-range-filter') return load('app/players/[id]/season-range-filter.tsx');
    if (name === '@/components/archive-link') return {
      ArchiveLink: ({ href, children, ...props }) => React.createElement('a', { ...props, href }, children),
    };
    if (name === '@/components/static-player-photo') return { StaticPlayerPhoto: () => null };
    if (name === '@/lib/site-mode') return { publicPagePath: (value) => value };
    if (name === '@/lib/format') return load('lib/format.ts');
    if (name === '@/lib/ranking-filter') return load('lib/ranking-filter.ts');
    if (name === '@/components/metric-samples') return load('components/metric-samples.tsx');
    if (name === './metric-rank') return load('app/players/[id]/metric-rank.tsx');
    if (name === './player-chapters') return load('app/players/[id]/player-chapters.tsx');
    if (name === './player-overview') return load('app/players/[id]/player-overview.tsx');
    if (name === './player-masthead') return load('app/players/[id]/player-masthead.tsx');
    if (name === './player-points-trend') return load('app/players/[id]/player-points-trend.tsx');
    if (name === './player-win-distributions') return load('app/players/[id]/player-win-distributions.tsx');
    if (name === 'react-dom') return require(path.join(modules, name));
    if (name.startsWith('react/')) return require(path.join(modules, name));
    throw new Error(`Unexpected import: ${name}`);
  };
  new vm.Script(`(function(require,module,exports){${code}\n})`, { filename })
    .runInThisContext()(localRequire, module, module.exports);
  return module.exports;
}

const { PlayerProfileView } = load('app/players/[id]/player-profile-view.tsx');

function metric(overrides = {}) {
  return { numerator: 0, denominator: 0, rate: null, excluded: 0, game_ids: [], samples: [], ...overrides };
}

function profile({ roles = [{ role: '女巫', appearances: 1, wins: 0, losses: 1, pending_games: 0, win_rate: 0 }], performance = {}, ledger = [], dailyRanks } = {}) {
  const empty = metric();
  const stats = {
    appearances: 1, scope_games: 1, wins: 0, losses: 1, pending_games: 0, points: 0, points_complete: true,
    attendance: metric({ numerator: 1, denominator: 1, rate: 1 }),
    total_win_rate: metric({ numerator: 0, denominator: 1, rate: 0 }),
    werewolf_win_rate: empty, good_win_rate: metric({ numerator: 0, denominator: 1, rate: 0 }),
    sheriff_registration_rate: empty, wolf_vote_rate: empty, exile_abstentions: 0,
    good_sheriff_registration_rate: empty, good_off_police_rate: empty, werewolf_appearances: 0,
    werewolf_draw_rate: empty, werewolf_self_explosion_rate: empty, werewolf_sheriff_registration_rate: empty,
    werewolf_off_police_rate: empty, seer_follow_rate: empty, sheriff_seer_vote_rate: empty,
    bluff_count: 0, bluff_count_complete: true, bluff_pending_games: 0, bluff_rate: empty, bluff_success_rate: empty,
    performance, roles, boards: [], ledger, daily_points_ranks: dailyRanks, notes: [], rankings: {}, ranking_boards: {},
  };
  return {
    id: 'p1', name: '甲', appearances: 1, roles: roles.map(({ role }) => ({ role, count: 1 })), boards: [], games: [],
    release_id: 'release-1', stats, scope: { season: 'S23', phase: 'all', games: 1 }, available_seasons: ['S23'],
  };
}

function render(player, hash = '') {
  profileHash = hash;
  return renderToStaticMarkup(React.createElement(PlayerProfileView, {
    player, start: 'S23', end: 'latest',
  }));
}

function rowFor(markup, label) {
  const start = markup.indexOf(`<tr><th scope="row">${label}</th>`);
  assert.notEqual(start, -1, `missing metric row ${label}`);
  const fromRow = markup.slice(start);
  let depth = 0;
  for (const match of fromRow.matchAll(/<tr\b[^>]*>|<\/tr>/g)) {
    depth += match[0] === '</tr>' ? -1 : 1;
    if (depth === 0) return fromRow.slice(0, match.index + match[0].length);
  }
  assert.fail(`could not isolate metric row ${label}`);
}

const witch = profile({
  performance: {
    witch_poison_count: metric({ numerator: 0, denominator: 0, samples: [] }),
    witch_poison_wolf_rate: metric({ numerator: 1, denominator: 2, rate: 0.5, samples: [] }),
    witch_poison_wolf_kills: metric({ numerator: 2, denominator: 2, excluded: 1, samples: [] }),
    first_night_targeted: metric({ numerator: 0, denominator: 2, excluded: 1, samples: [] }),
    first_night_death: metric({ numerator: 1, denominator: 2, samples: [] }),
    first_day_exiled: metric({ numerator: 0, denominator: 2, samples: [] }),
  },
});
witch.stats.rankings.witch_poison_count = { rank: 1, total: 1, tied: false };
witch.stats.ranking_boards.witch_poison_count = [{ id: 'p1', name: '甲', rank: 1, tied: false, value: 0, sample_count: 0, appearances: 1 }];
witch.stats.rankings.first_night_targeted = null;
for (const key of ['first_night_death', 'first_day_exiled']) {
  witch.stats.rankings[key] = { rank: 1, total: 1, tied: false };
  witch.stats.ranking_boards[key] = [{ id: 'p1', name: '甲', rank: 1, tied: false,
    value: witch.stats.performance[key].numerator, sample_count: 2, appearances: 1 }];
}
witch.stats.boards = [
  { code: 'small', name: '少出场版型', appearances: 1, wins: 1, losses: 0, win_rate: 1, metric: metric() },
  { code: 'large', name: '多出场版型', appearances: 2, wins: 0, losses: 1, pending_games: 1, win_rate: 0, metric: metric() },
];

const markup = render(witch);
assert.match(markup, /<h2 id="profile-radar-heading">选手画像<\/h2>/);
assert.match(markup, /role="img" aria-labelledby="profile-radar-heading"/);
assert.doesNotMatch(markup, /profile-stat-card|minimum_appearances|筛选出场次数/);
assert.match(markup, /<form[^>]+aria-label="筛选赛季范围"[^>]*>.*name="season_start".*name="season_end".*<\/form>/);
const overviewOrder = ['class="profile-photo-frame"', '<h1>甲</h1>',
  'aria-label="阵营胜率与综合胜率"', 'aria-label="出场、上警与投票表现"', 'aria-label="选手档案章节"',
  'aria-label="筛选赛季范围"', 'aria-labelledby="profile-radar-heading"', 'id="player-points-trend-title"'].map((marker) => markup.indexOf(marker));
assert(overviewOrder.every((index) => index >= 0));
assert.deepEqual(overviewOrder, [...overviewOrder].sort((a, b) => a - b));
const radarSeries = (html, kind) => html.match(new RegExp(`<g data-series="${kind}">(.*?)</g>`))[1];
assert.equal([...markup.matchAll(/<line class="radarSpoke"/g)].length, 6);
assert.doesNotMatch(radarSeries(markup, 'player'), /<circle|<polygon/);
assert.doesNotMatch(radarSeries(markup, 'median'), /<circle|<polygon/);
assert.match(markup, /<g data-metric="good_win_rate" data-value-state="available"/);
assert.match(markup, /<g data-metric="werewolf_win_rate" data-value-state="missing"/);
const sectionOrder = ['好人表现', '狼人表现', '神职表现', '悍跳表现', '受袭与出局', '身份胜率分布'].map((label) => markup.indexOf(`<h2>${label}</h2>`));
assert(sectionOrder.every((index) => index >= 0));
assert.deepEqual(sectionOrder, [...sectionOrder].sort((a, b) => a - b));
assert.match(markup, /aria-label="选手档案章节"/);
assert.match(markup, /href="#profile-overview" aria-current="location">概览<\/a>/);
assert.equal([...markup.matchAll(/class="chapterPanel" hidden=""/g)].length, 3);
for (const id of ['divine', 'wolf', 'lifecycle', 'boards']) {
  assert.match(markup, new RegExp(`href="#profile-${id}"`));
  assert.match(markup, new RegExp(`id="profile-${id}"`));
}
const commonHeader = (html) => html.match(/<header class="masthead">.*?<\/header>/)[0];
for (const id of ['overview', 'good', 'roles', 'games']) {
  const page = render(witch, `profile-${id}`);
  assert.match(page, new RegExp(`href="#profile-${id}" aria-current="location"`));
  assert.match(page, new RegExp(`class="page-wrap player-profile profile" id="profile-${id}"`));
  assert.equal(commonHeader(page), commonHeader(markup));
  assert.equal([...page.matchAll(/aria-label="筛选赛季范围"/g)].length, 1);
  assert.match(commonHeader(page), /class="profile-photo-frame".*?class="portraitCaption"><h1>甲<\/h1>/);
  assert.equal([...page.matchAll(/<h1>/g)].length, 1);
  assert.doesNotMatch(commonHeader(page), /选手索引|选手统计摘要|S23|次|场次|样本|排名|赛季积分|胜场|战绩|<button/);
  assert.equal([...page.matchAll(/class="chapterPanel" hidden=""/g)].length, 3);
}
assert.match(markup, /aria-sort="descending"[^>]*><button[^>]*>出场/);
assert(markup.indexOf('data-board-code="large"') < markup.indexOf('data-board-code="small"'));
assert.match(markup, /1 场待结算/);
assert.match(markup, /<table class="distribution winTable" aria-label="身份胜率分布"/);
assert.match(markup, /<th scope="col">身份<\/th><th scope="col">胜率<\/th><th scope="col">排名<\/th><th scope="col">样本<\/th>/);
assert.match(markup, /aria-label="神职身份"/);
assert.match(markup, /aria-pressed="true">女巫·毒师<\/button>/);
assert.match(markup, /aria-pressed="false">猎人<\/button>/);
assert.match(markup, /aria-pressed="false">预言家·通灵师<\/button>/);
assert.match(rowFor(markup, '女巫施毒次数'), /<strong>0<\/strong>/);
assert.match(rowFor(markup, '女巫毒狼率'), /<strong>50\.0%<\/strong>/);
assert.match(rowFor(markup, '女巫毒杀狼人次数'), /<strong>≥2<\/strong>/);
assert.match(rowFor(markup, '女巫施毒次数'), /class="metric-rank"/);
assert.match(rowFor(markup, '女巫施毒次数'), /class="sample-trigger"/);
const lifecycleRow = rowFor(markup, '首夜狼刀目标次数');
assert.match(lifecycleRow, /<strong>—<\/strong>/);
assert.match(lifecycleRow, /class="sample-trigger"/);
assert.match(lifecycleRow, /暂无排名/);
assert.match(rowFor(markup, '首夜死亡次数'), /aria-label="首夜死亡次数：查看排行榜"/);
assert.match(rowFor(markup, '首日被放逐次数'), /aria-label="首日被放逐次数：查看排行榜"/);
for (const label of ['女巫施毒次数', '女巫毒狼率', '女巫毒杀狼人次数', '首夜狼刀目标次数']) {
  assert.doesNotMatch(rowFor(markup, label), /<small>/, `${label} should not show inline numerator/denominator copy`);
}

const comparisonPlayer = profile();
const comparisonKeys = ['total_win_rate', 'good_win_rate', 'werewolf_win_rate', 'wolf_vote_rate',
  'sheriff_seer_vote_rate', 'seer_follow_rate'];
const entry = (id, rank, value, sample_count = 20) => ({ id, name: id, rank, tied: false, value, appearances: 20, sample_count });
for (const key of comparisonKeys) {
  comparisonPlayer.stats[key] = metric({ numerator: 12, denominator: 20, rate: 0.6, game_ids: ['g1', 'g1', 'g2'] });
  comparisonPlayer.stats.ranking_boards[key] = [
    entry('p3', 1, 1, 1), entry('p4', 2, 0.8), entry('p1', 3, 0.6), entry('p2', 4, 0.4),
  ];
}
comparisonPlayer.stats.werewolf_win_rate = metric({ numerator: 1, denominator: 1, rate: 1, game_ids: ['g1'] });
comparisonPlayer.stats.ranking_boards.werewolf_win_rate[0] = entry('p1', 1, 1, 1);
comparisonPlayer.stats.rankings.werewolf_win_rate = { rank: 1, total: 4, tied: true };
comparisonPlayer.stats.ranking_boards.sheriff_seer_vote_rate = [entry('p1', 1, 0.6), entry('p2', 2, 0.4)];
comparisonPlayer.stats.ranking_boards.good_win_rate = [];
const comparisonMarkup = render(comparisonPlayer);
const playerSeries = radarSeries(comparisonMarkup, 'player');
assert.doesNotMatch(playerSeries, /<polygon/);
assert.match(playerSeries, /data-metric-point="werewolf_win_rate" data-low-sample="true"[^>]+cy="280(?:\.0+)?"/);
assert.match(playerSeries, /<path[^>]+d="[^\"]*L383\.92,280\.00/);
assert.match(playerSeries, /data-metric-point="total_win_rate"[^>]+cy="175(?:\.0+)?"/);
assert.doesNotMatch(playerSeries, /data-metric-point="good_win_rate"/);
assert.doesNotMatch(radarSeries(comparisonMarkup, 'median'), /<polygon/);
assert.equal([...radarSeries(comparisonMarkup, 'median').matchAll(/<circle /g)].length, 5);
assert.match(radarSeries(comparisonMarkup, 'median'), /data-metric-point="total_win_rate"[^>]+cy="175(?:\.0+)?"/);
for (const key of comparisonKeys) {
  const axis = comparisonMarkup.match(new RegExp(`<g data-metric="${key}"[^>]*>(.*?)</g>`))[1];
  assert.match(axis, key === 'werewolf_win_rate' ? /100\.0%/ : /60\.0%/);
  assert.doesNotMatch(axis, />Best</);
}
assert.doesNotMatch(comparisonMarkup, /class="radarTick"/);
assert.match(comparisonMarkup, /<ul[^>]+aria-label="雷达图图例"><li><span[^>]+><\/span>选手<\/li><li><span[^>]+><\/span>同期中位数<\/li><\/ul>/);
assert.match(comparisonMarkup, /<details[^>]*><summary>指标明细<\/summary>.*至少有 10 个.*空心点.*<\/details>/);
const metricTable = comparisonMarkup.match(/<table class="metricTable">.*?<\/table>/)[0];
assert.match(metricTable, /<th scope="col">指标<\/th><th scope="col">选手<\/th><th scope="col">同期中位数<\/th><th scope="col">外圈基准<\/th><th scope="col">样本<\/th>/);
assert.match(metricTable, /<strong class="metricValue">60\.0%<\/strong><\/td><td[^>]*>60\.0%<\/td><td>80\.0%<\/td><td>.*?12\/20 次<\/button>/);
assert.doesNotMatch(metricTable, / 次 · |\d+ 局/);
assert.match(comparisonMarkup, /data-rank-point="werewolf_win_rate"[^>]*tabindex="0"[^>]*aria-label="狼人胜率 100\.0%，并列第 1 名 · 共 4 人"/);
const radarValues = (html) => html.match(/<desc id="profile-radar-values">(.*?)<\/desc>/)[1];
assert.match(radarValues(markup), /好人胜率：选手 0\.0%/);
assert.match(radarValues(markup), /狼人胜率：选手 —/);
assert.match(radarValues(comparisonMarkup), /综合胜率：选手 60\.0%，20 场有效样本，同期中位数 60\.0%，外圈基准 80\.0%/);
assert.match(radarValues(comparisonMarkup), /警徽票投对预言家率：选手 60\.0%，20 次有效样本，同期中位数 50\.0%/);
assert.match(radarValues(comparisonMarkup), /好人胜率：选手 60\.0%，20 场有效样本，同期中位数 —/);
const completePlayer = structuredClone(comparisonPlayer);
completePlayer.stats.ranking_boards.good_win_rate = completePlayer.stats.ranking_boards.total_win_rate;
assert.match(radarSeries(render(completePlayer), 'player'), /<polygon[^>]+points="(?:[^ "]+ ){5}[^ "]+"/);
const heroMetrics = commonHeader(comparisonMarkup);
assert.deepEqual([...heroMetrics.matchAll(/data-rate="([^"]+)"/g)].map(([, key]) => key), ['good_win_rate', 'total_win_rate', 'werewolf_win_rate']);
assert.equal([...heroMetrics.matchAll(/class="rateLine"/g)].length, 6);
assert.doesNotMatch(heroMetrics, /第|样本|场次|选手索引|战绩|赛季积分/);
comparisonPlayer.scope.season_start = 'S22';
comparisonPlayer.scope.season_end = 'S23';
assert.doesNotMatch(render(comparisonPlayer), /player-points-trend-title|积分走势/);

const trendGame = { season: 'S23', phase: 'regular', board_name: '', role: '平民', faction: 'good',
  pending_count: 0, result: 'unknown' };
const trendMarkup = render(profile({ dailyRanks: { '2026-11-01': 4, '2026-11-07': 2 }, ledger: [
  { ...trendGame, game_id: 'd', date: '2026-11-07', game_number: 2, points: null, cumulative_points: 1.5 },
  { ...trendGame, game_id: 'b', date: '2026-11-01', game_number: 2, points: 1.5, cumulative_points: 0.5 },
  { ...trendGame, game_id: 'e', date: '2026-11-10', game_number: 3, points: null, cumulative_points: 1.5 },
  { ...trendGame, game_id: 'c', date: '2026-11-07', game_number: 1, points: 1, cumulative_points: 1.5 },
  { ...trendGame, game_id: 'a', date: '2026-11-01', game_number: 1, points: -1, cumulative_points: -1 },
  { ...trendGame, game_id: 'f', date: '2026-11-05', game_number: 1, result: 'win',
    scoring_eligible: false, points: null, cumulative_points: 0.5 },
] }));
const trendTable = trendMarkup.split('<caption>逐日积分走势数据</caption>')[1].split('</table>')[0];
const dailyRows = [...trendTable.split('<tbody>')[1].matchAll(/<tr>(.*?)<\/tr>/g)].map((match) => match[1].replace(/<[^>]+>/g, ' '));
assert.equal(dailyRows.length, 3);
assert.match(dailyRows[0], /11\/01.*0\.5.*0\.5.*第 4 名/);
assert.match(dailyRows[1], /11\/07.*1.*待结算.*1\.5.*第 2 名/);
assert.match(dailyRows[2], /11\/10.*待结算.*1\.5.*暂无排名/);
assert.doesNotMatch(trendMarkup, /已知小计|已知积分小计|09\/08 #1|11\/01 #2/);

const hunterMarkup = render(profile({
  roles: [{ role: '猎人', appearances: 1, wins: 0, losses: 1, pending_games: 0, win_rate: 0 }],
  performance: { hunter_shot_count: metric({ numerator: 1, denominator: 1, samples: [] }) },
}));
assert.match(hunterMarkup, /aria-pressed="true">猎人<\/button>/);
assert.match(hunterMarkup, /猎人开枪次数/);

const poisonerMarkup = render(profile({
  roles: [{ role: '毒师', appearances: 1 }],
  performance: { witch_poison_count: metric({ numerator: 1, denominator: 1 }) },
}));
assert.match(poisonerMarkup, /aria-pressed="true">女巫·毒师<\/button>/);
assert.match(poisonerMarkup, /女巫施毒次数/);

const guardMarkup = render(profile({
  roles: [{ role: '守卫', appearances: 1 }],
  performance: { guard_count: metric(), guard_knife_hit_rate: metric({ rate: 0.5 }) },
}));
assert.match(guardMarkup, /aria-pressed="true">守卫<\/button>/);
assert.match(rowFor(guardMarkup, '守中狼刀率'), /<strong>50\.0%<\/strong>/);

const mechanicalRoles = [{ role: '机械狼', appearances: 1 }];
const guardGame = { game_id: 'g1', season: 'S23', date: '2026-11-01', board_name: '机械狼通灵师',
  role: '机械狼', mechanical_learned_role: '机械守卫', result: 'win', cumulative_points: 1.5 };
const mechanicalGuardMarkup = render(profile({
  roles: mechanicalRoles,
  ledger: [guardGame, { ...guardGame, game_id: 'g2', mechanical_learned_role: '机械平民' }],
  performance: {
    mechanical_learn_rate: metric({ numerator: 1, denominator: 2, rate: 0.5,
      game_ids: ['g1', 'g2'], samples: [
        { game_id: 'g1', positive: 1, negative: 0 }, { game_id: 'g2', positive: 0, negative: 1 },
      ] }),
    mechanical_reflect_god_kills: metric({ numerator: 1, denominator: 1 }),
  },
}));
const learningRow = rowFor(mechanicalGuardMarkup, '机械狼学身份率');
assert.match(learningRow, /aria-label="机械狼学身份率：查看分布"/);
assert.match(learningRow, /<th scope="row">守卫<\/th><td>1<\/td><td>50\.0%<\/td>/);
assert.match(learningRow, /<th scope="row">平民<\/th><td>1<\/td><td>50\.0%<\/td>/);
assert.match(learningRow, /<th scope="row">双刀<\/th><td>0<\/td><td>0\.0%<\/td>/);
assert.match(learningRow, /href="\/games\/g1"/);
for (const heading of ['机械狼学习技能', '机械狼技能使用']) {
  assert(mechanicalGuardMarkup.includes(`<div class="section-heading"><h2>${heading}</h2></div>`));
}
assert.doesNotMatch(mechanicalGuardMarkup, /<button[^>]+>平民<\/button>/);
assert.match(rowFor(mechanicalGuardMarkup, '机械狼弹毒神次数'), /<strong>1<\/strong>/);

const ordinaryWolfMarkup = render(profile({
  roles: [{ role: '狼人', appearances: 1 }],
  performance: { mechanical_wolf_count: metric(), mechanical_wolf_rate: metric({ denominator: 1, rate: 0 }) },
}));
assert.match(ordinaryWolfMarkup, /机械狼学习技能/);
assert.match(rowFor(ordinaryWolfMarkup, '机械狼次数'), /<strong>0<\/strong>/);
assert.match(rowFor(ordinaryWolfMarkup, '机械狼率'), /<strong>0\.0%<\/strong>/);
assert.doesNotMatch(ordinaryWolfMarkup, /机械狼学身份率|机械狼技能使用/);

const factionMarkup = render(profile({
  roles: ['狼人', '平民', '混血儿'].map((role, index) => ({
    role, appearances: 3 - index, wins: 1, losses: 1, pending_games: 0, win_rate: 0.5,
  })),
  ledger: [
    ['狼人', 'werewolf'], ['平民', 'good'], ['混血儿', 'good'],
  ].map(([role, faction], index) => ({ ...guardGame, game_id: `faction-${index}`, role, faction })),
}));
const factionRows = [...factionMarkup.matchAll(/<tr data-profile-tone="(good|wolf|other)"><th scope="row" class="identityName">([^<]+)<\/th>/g)];
assert.deepEqual(factionRows.map(([, group, role]) => [group, role]), [
  ['good', '平民'], ['other', '混血儿'], ['wolf', '狼人'],
]);
assert.doesNotMatch(factionMarkup, /<h3>(好人阵营|狼人阵营|其他／待核阵营)<\/h3>/);

for (const [key, label] of [
  ['mechanical_poison_god_kills', '机械狼毒神次数'],
  ['mechanical_shot_god_kills', '机械狼枪神次数'],
  ['mechanical_check_count', '机械狼查验次数'],
  ['mechanical_extra_attack_count', '机械狼技能刀次数'],
]) {
  const skillMarkup = render(profile({ roles: mechanicalRoles,
    performance: { [key]: metric({ numerator: 1, denominator: 1 }) } }));
  assert.match(rowFor(skillMarkup, label), /<strong>1<\/strong>/);
  assert.doesNotMatch(skillMarkup, /机械狼(?:毒狼率|枪狼率|毒杀狼人次数|击杀狼人次数)/);
}

console.log('Player profile performance SSR checks passed');
