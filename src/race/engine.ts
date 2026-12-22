// The Long Race: the rules. No DOM and no timers in here, so it runs on the TV, on a hosting phone and in Node tests.
// Revived from the Dec 16 board game (src/game, still reachable at ?game=board), now for up to 8 teams of 1 to 4 players.
//
// Each team flies one sleigh (or plane, in the World theme) from the North Pole (Base Camp). Each holds secret
// destination cities. Visit them all in any order, then fly home. First home wins; if the clock runs out, the round
// finishes and whoever has least left to fly wins.
// On a turn: roll (gift cards first if you like), use your AI companion's power on the dice, pick a way at forks,
// then the space does something: presents (gift cards), events, storms (push your luck), auroras (shortcuts),
// questions (the whole team answers), AI charge-ups. Every two rounds everyone plays a mini-game on their phone.
//
// Time: every waiting phase has an `until`. The host calls advance(s, now) often; when a phase's time is up it moves on
// by itself (a slow team rolls automatically, takes the advised way, and so on).

import { board, dist, tourLength, CITY_INFO } from './map';
import { TEAMS, GIFTS, EVENTS, LINES, MERIDIAN, LENGTHS, TIMES, SKILLS, themeFor, card as eventCard, type Moment, type MeridianMoment, type GiftId, type Theme, type ThemeChoice } from './content';
import '../quiz/bank';
import { fits, isLocal, local, packOf, LOCAL_SHARE, type Pack } from '../pack';
import { QUIZ, QUIZ_HARD, QUIZ_EXPERT, type Quiz } from '../quiz/content';

// ---------- questions: Easy, Normal and Hard pools from the Xmas Quiz, four answers each ----------
export const Q: Quiz[] = [...QUIZ, ...QUIZ_HARD, ...QUIZ_EXPERT];
const XMAS = /christmas|xmas|santa|reindeer|rudolph|sleigh|elf|elves|nativity|advent|mince pie|cracker|carol|scrooge|tinsel|mistletoe|stocking|snowman|frosty|grinch|nutcracker|boxing day|turkey|yule|noel|bethlehem|wise men|holly|ivy/i;
const tier = (i: number) => (i < QUIZ.length ? 0 : i < QUIZ.length + QUIZ_HARD.length ? 1 : 2);
export function pool(level: number, theme: Theme, pack?: Pack): number[] {
  const out: number[] = [];
  Q.forEach((q, i) => {
    if (tier(i) !== level || !fits(q, packOf(pack)) || q.a.length < 2 || q.a.length > 4) return;
    if (theme === 'world' && (q.cat === 'Christmas' || XMAS.test(q.q + ' ' + q.a.join(' ')))) return;
    out.push(i);
  });
  return out;
}

export const MAX_TEAMS = TEAMS.length; // 8
export const MAX_TEAM = 4;             // players per team
export const MAX_PLAYERS = 15;         // the relay seats 16, one of them the TV
export const MAX_GIFTS = 3;
const BOT_NAMES = ['Rudolph', 'Dasher', 'Jingles', 'Tinsel', 'Comet', 'Noel', 'Cupid', 'Blitzen'];

/** how long things take, in ms. Tests divide these down with ?speed= */
export const T = {
  intro: 8000, roll: 30000, away: 2500, bot: 1300, spin: 1200, decide: 6000, decideNoPower: 900, choose: 20000,
  hop: 300, card: 4200, banner: 2600, storm: 20000, stormRoll: 1300, answer: 3200, miniIntro: 4000, tap: 8000,
  miniReveal: 2600, miniResult: 5500, grace: 600,
};

export interface Team {
  id: number; name: string; color: string; companion: string;
  pos: number; prev: number;
  dests: string[]; delivered: string[];
  gifts: GiftId[];
  charges: number; reliance: number;
  skip: number; cap: number; fog: boolean; frozen: boolean; offline: number;
  bonusNext: number; shield: boolean; rogue: boolean;
  bot: boolean; skill: number;
  wins: number; right: number; crashes: number; turns: number;
}
export interface Player { rid: string; name: string; team: number; online: boolean; joined: number }
export interface Option { to: number; label: string; advised: boolean; closer: number }
export interface Say { who: string; team: number; text: string; at: number; moment?: string }
export type Mood = 'hello' | 'surprise' | 'elation' | 'sarcasm' | 'despair' | 'meltdown' | 'winner' | 'rest';
export type Then = 'turn' | 'endturn' | 'mini';
export type MiniGame = 'tap' | 'quiz';

export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'banner'; text: string; icon: string; until: number; then: Then; team: number }
  | { k: 'roll'; team: number; until: number }
  | { k: 'dice'; team: number; dice: number[]; total: number; until: number; decideUntil: number; canPower: boolean; note?: string; chosen?: boolean }
  | { k: 'choose'; team: number; steps: number; bonus: boolean; options: Option[]; until: number }
  | { k: 'moving'; team: number; path: number[]; start: number; until: number; steps: number; bonus: boolean }
  | { k: 'card'; team: number; card: string; until: number; blocked: boolean }
  | { k: 'storm'; team: number; banked: number; pushes: number; die: number; crashed: boolean; saved: boolean; rolling: boolean; until: number }
  | { k: 'question'; team: number; n: number; q: number; step: 'ask' | 'reveal'; until: number; answers: Record<string, number>; bot: number; botAt: number; ok?: boolean }
  | { k: 'mini'; game: MiniGame; n: number; step: 'intro' | 'play' | 'reveal'; until: number; q: number[]; qi: number; taps: Record<string, number>; answers: Record<string, number>; points: Record<string, number>; start: number }
  | { k: 'miniResult'; game: MiniGame; scores: number[]; first: number[]; second: number[]; until: number }
  | { k: 'over'; winner: number; byTime: boolean };

export interface Settings { length: number; time: number; level: number; theme: ThemeChoice; minis: boolean; skill: number; dad?: boolean; pack?: Pack } // dad: Dad's head and commentary (new games start with it off)
export interface State {
  v: number; game: 'race'; theme: Theme;
  phase: Phase; settings: Settings;
  round: number; turn: number; order: number[];
  teams: Team[]; players: Record<string, Player>;
  rng: number; used: number[]; qn: number; miniN: number;
  say: Say | null;
  dad: { n: number; team: number; rid: string; mood: Mood; at: number } | null;
  log: string[];
  started: number; endsAt: number; final: boolean;
  moved: { team: number; path: number[]; start: number; until: number } | null;
}

// ---------- randomness (seeded, kept in the state so a saved game resumes identically) ----------
function rand(s: State) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const die = (s: State) => 1 + Math.floor(rand(s) * 6);
function pick<X>(s: State, a: X[]): X { return a[Math.floor(rand(s) * a.length)]; }
function shuffle<X>(s: State, a: X[]): X[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
const bump = (s: State) => { s.v++; };
function log(s: State, line: string) { s.log.push(line); if (s.log.length > 6) s.log.shift(); }

// ---------- setup ----------
function freshTeam(id: number): Team {
  const d = TEAMS[id];
  return {
    id, name: d.name, color: d.color, companion: d.companion, pos: board.pole, prev: -1, dests: [], delivered: [], gifts: [],
    charges: 2, reliance: 0, skip: 0, cap: 0, fog: false, frozen: false, offline: 0, bonusNext: 0, shield: false, rogue: false,
    bot: false, skill: 1, wins: 0, right: 0, crashes: 0, turns: 0,
  };
}
export function newGame(seed = (Date.now() ^ (Math.random() * 1e9)) | 0): State {
  const settings: Settings = { length: 1, time: 1, level: 0, theme: 'auto', minis: true, skill: 1, dad: false };
  return {
    v: 1, game: 'race', theme: themeFor('auto'), phase: { k: 'lobby' }, settings,
    round: 0, turn: 0, order: [], teams: TEAMS.map((_, i) => freshTeam(i)), players: {},
    rng: seed || 1, used: [], qn: 0, miniN: 0, say: null, dad: null, log: [], started: 0, endsAt: 0, final: false, moved: null,
  };
}

export const playersOf = (s: State, team: number) => Object.values(s.players).filter(p => p.team === team).sort((a, b) => a.joined - b.joined);
export const isActive = (s: State, t: Team) => t.bot || playersOf(s, t.id).length > 0;
export const activeTeams = (s: State) => s.teams.filter(t => isActive(s, t)).map(t => t.id);
export const humans = (s: State) => Object.values(s.players).sort((a, b) => a.joined - b.joined);
/** whose phone the team's turn is on this time (anyone on the team may still press) */
export function captain(s: State, team: number): Player | undefined {
  const ps = playersOf(s, team).filter(p => p.online); if (!ps.length) return undefined;
  return ps[s.teams[team].turns % ps.length];
}
const awake = (s: State, team: number) => s.teams[team].bot || playersOf(s, team).some(p => p.online);

function freeTeam(s: State): number { return s.teams.findIndex(t => !t.bot && !playersOf(s, t.id).length); }
export function addPlayer(s: State, rid: string, name: string, now = Date.now()): boolean {
  const p = s.players[rid];
  if (p) { p.online = true; if (name) p.name = name; if (s.phase.k !== 'lobby' && !s.order.includes(p.team)) p.team = joinableTeam(s); bump(s); return p.team >= 0; }
  if (humans(s).length >= MAX_PLAYERS) return false;
  let team = -1;
  if (s.phase.k === 'lobby') { team = freeTeam(s); if (team < 0) team = joinableTeam(s); }
  else team = joinableTeam(s);
  if (team < 0) return false;
  s.players[rid] = { rid, name: name || 'Player', team, online: true, joined: now + humans(s).length };
  bump(s); return true;
}
/** the racing (or, in the lobby, any human) team with the fewest players and room for one more */
function joinableTeam(s: State): number {
  const ok = s.teams.filter(t => !t.bot && (s.phase.k === 'lobby' || s.order.includes(t.id)) && (s.phase.k !== 'lobby' || playersOf(s, t.id).length > 0) && playersOf(s, t.id).length < MAX_TEAM);
  ok.sort((a, b) => playersOf(s, a.id).length - playersOf(s, b.id).length);
  return ok.length ? ok[0].id : -1;
}
export function setOnline(s: State, rid: string, on: boolean) { const p = s.players[rid]; if (p && p.online !== on) { p.online = on; bump(s); } }
/** move to another team (in the lobby any team that isn't a computer's; mid-race only teams already racing) */
export function pickTeam(s: State, rid: string, team: number) {
  const p = s.players[rid], t = s.teams[team]; if (!p || !t || t.bot || p.team === team) return;
  if (playersOf(s, team).length >= MAX_TEAM) return;
  if (s.phase.k !== 'lobby' && !s.order.includes(team)) return;
  p.team = team; bump(s);
}
export function addBot(s: State) {
  if (s.phase.k !== 'lobby') return;
  const i = freeTeam(s); if (i < 0) return;
  const t = s.teams[i]; t.bot = true; t.skill = s.settings.skill; bump(s);
}
export function removeBot(s: State) {
  if (s.phase.k !== 'lobby') return;
  const b = s.teams.filter(t => t.bot).pop(); if (b) { b.bot = false; bump(s); }
}
export function cycleSkill(s: State, team: number) { const t = s.teams[team]; if (t?.bot && s.phase.k === 'lobby') { t.skill = (t.skill + 1) % SKILLS.length; bump(s); } }
export function botName(t: Team) { return BOT_NAMES[t.id] + ' (computer)'; }
export function setSetting<K extends keyof Settings>(s: State, k: K, v: Settings[K]) {
  if (s.phase.k !== 'lobby') return;
  s.settings[k] = v;
  if (k === 'theme') s.theme = themeFor(v as ThemeChoice);
  if (k === 'dad' && v === false) s.dad = null;
  if (k === 'skill') for (const t of s.teams) if (t.bot) t.skill = v as number;
  bump(s);
}
export function canStart(s: State) { return activeTeams(s).length ? '' : 'Waiting for players to join'; }

// Deal destination cities to each team: different regions each, few shared cities, and tours of similar length.
/** how many cities each team gets: enough that a race fills about the chosen time with this many teams.
 *  A turn takes about 20 seconds with real people and a challenge (every 2 rounds) about 45. ROUNDS[n] is how many
 *  rounds a race with n cities takes on this map (from computer games; test/race.ts prints them). The clock still ends a long one. */
export const SECS_TURN = 20, SECS_MINI = 45;
const ROUNDS = [0, 7.5, 11, 14, 16, 18, 19.5, 20.5, 21.5];
export function citiesFor(length: number, teams: number) {
  const want = LENGTHS[length].mins * 60 / (Math.max(1, teams) * SECS_TURN + SECS_MINI / 2);
  let best = 1; for (let n = 1; n < ROUNDS.length; n++) if (Math.abs(ROUNDS[n] - want) < Math.abs(ROUNDS[best] - want)) best = n;
  return best;
}
function deal(s: State, ids: number[]) {
  const keys = Object.keys(CITY_INFO), n = citiesFor(s.settings.length, ids.length);
  const regions = new Set(Object.values(CITY_INFO).map(c => c.region)).size, perRegion = Math.ceil(n / regions);
  let best: string[][] | null = null, bestScore = Infinity;
  for (let tries = 0; tries < 400; tries++) {
    const hands: string[][] = [], used = new Map<string, number>();
    let ok = true;
    for (let i = 0; i < ids.length; i++) {
      const h: string[] = [];
      // cities nobody holds yet first, then the least shared
      const deck = shuffle(s, keys).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
      for (const c of deck) {
        if (h.length === n) break;
        if (h.filter(x => CITY_INFO[x].region === CITY_INFO[c].region).length >= perRegion) continue;
        h.push(c);
      }
      if (h.length < n) { ok = false; break; }
      for (const c of h) used.set(c, (used.get(c) || 0) + 1);
      hands.push(h);
    }
    if (!ok) continue;
    const lens = hands.map(h => tourLength(board.pole, h));
    const score = Math.max(...lens) - Math.min(...lens);
    if (score < bestScore) { bestScore = score; best = hands; }
    if (score <= 2) break;
  }
  ids.forEach((id, i) => { s.teams[id].dests = best![i]; });
}

export function remaining(t: Team) { return tourLength(t.pos, t.dests.filter(d => !t.delivered.includes(d))); }
/** where the team should head next: the first city on its best tour, or home when all are done */
export function target(t: Team): number {
  const left = t.dests.filter(d => !t.delivered.includes(d)).map(c => board.cities[c]);
  if (!left.length) return board.pole;
  let bestFirst = left[0], best = Infinity;
  for (const first of left) {
    const rest = left.filter(x => x !== first).map(n => board.spaces[n].city!);
    const len = dist(t.pos, first) + tourLength(first, rest);
    if (len < best) { best = len; bestFirst = first; }
  }
  return bestFirst;
}
/** ranking: fewest spaces still to fly is ahead (finished teams first) */
export function standings(s: State) {
  const ph = s.phase;
  return s.order.slice().sort((a, b) => (ph.k === 'over' && !ph.byTime ? (b === ph.winner ? 1 : 0) - (a === ph.winner ? 1 : 0) : 0) || remaining(s.teams[a]) - remaining(s.teams[b]) || s.teams[b].delivered.length - s.teams[a].delivered.length);
}
function isLast(s: State, team: number) { const st = standings(s); return st.length > 1 && st[st.length - 1] === team && remaining(s.teams[team]) - remaining(s.teams[st[0]]) >= 4; }

function dealGift(s: State): GiftId {
  const total = GIFTS.reduce((t, g) => t + g.weight, 0);
  let r = rand(s) * total;
  for (const g of GIFTS) { r -= g.weight; if (r < 0) return g.id; }
  return 'tailwind';
}
function giveGift(s: State, t: Team): GiftId | null { if (t.gifts.length >= MAX_GIFTS) return null; const g = dealGift(s); t.gifts.push(g); return g; }

export function start(s: State, now: number) {
  if (s.phase.k !== 'lobby' || canStart(s)) return;
  s.theme = themeFor(s.settings.theme, new Date(now));
  s.order = shuffle(s, activeTeams(s));
  for (const id of s.order) { const k = s.teams[id], keep = { bot: k.bot, skill: k.skill }; Object.assign(k, freshTeam(id), keep); }
  deal(s, s.order);
  s.round = 1; s.turn = 0; s.qn = 0; s.miniN = 0; s.log = []; s.final = false;
  s.started = now; s.endsAt = now + LENGTHS[s.settings.length].mins * 60000;
  meridian(s, 'welcome', now);
  dad(s, -1, 'hello', now);
  s.phase = { k: 'intro', until: now + T.intro };
  bump(s);
}
/** another race with the same people and teams, back in the lobby */
export function rematch(s: State): State {
  const n = newGame(s.rng + 7);
  n.settings = { ...s.settings }; n.theme = themeFor(n.settings.theme); n.used = s.used.slice(-300); n.v = s.v + 1; n.dad = s.dad;
  for (const t of s.teams) { n.teams[t.id].bot = t.bot; n.teams[t.id].skill = t.skill; }
  for (const p of humans(s)) if (p.online) n.players[p.rid] = { ...p };
  return n;
}

// ---------- speech: MERIDIAN (the world AI), the companions, and Dad ----------
function meridian(s: State, m: MeridianMoment, now: number, vars: Record<string, string | number> = {}) {
  let text = pick(s, MERIDIAN[s.theme][m]);
  for (const [k, v] of Object.entries(vars)) text = text.replace('{' + k + '}', String(v));
  s.say = { who: 'MERIDIAN', team: -1, text, at: now, moment: m };
}
function companion(s: State, team: number, m: Moment, now: number) {
  const t = s.teams[team];
  s.say = { who: t.companion, team, text: LINES[t.companion][m], at: now, moment: m };
}
/** Dad's head pops up. His voice plays on the phone of the team's captain (or the first player, for everyone) */
function dad(s: State, team: number, mood: Mood, now: number) {
  if (s.settings.dad === false) return;
  const rid = team >= 0 ? captain(s, team)?.rid || '' : humans(s).find(p => p.online)?.rid || '';
  s.dad = { n: (s.dad?.n || 0) + 1, team, rid, mood, at: now };
}

// ---------- turns ----------
export const cur = (s: State) => s.teams[s.order[s.turn]];
function startTurn(s: State, now: number) {
  const t = cur(s);
  t.turns++;
  if (t.skip > 0) {
    t.skip--;
    s.phase = { k: 'banner', icon: '❄️', text: `${t.name} ${s.theme === 'xmas' ? 'are snowed in' : 'are grounded'} and miss this turn`, until: now + T.banner, then: 'endturn', team: t.id };
    return;
  }
  // the companion may go its own way this turn: the more the team leans on it, the likelier
  t.rogue = false;
  if (!t.offline && t.reliance > 40 && rand(s) < (t.reliance - 40) / 120) t.rogue = true;
  if (t.reliance >= 70 && !t.rogue && rand(s) < 0.4) companion(s, t.id, 'relianceHigh', now);
  if (isLast(s, t.id) && rand(s) < 0.35) { companion(s, t.id, 'fallingBehind', now); if (rand(s) < 0.4) dad(s, t.id, 'rest', now); }
  s.phase = { k: 'roll', team: t.id, until: now + (t.bot ? T.bot : awake(s, t.id) ? T.roll : T.away) };
}
function endTurn(s: State, now: number) {
  const t = cur(s);
  if (t.offline > 0) t.offline--; t.rogue = false;
  s.turn++;
  if (now >= s.endsAt && !s.final) { s.final = true; meridian(s, 'final', now); }
  if (s.turn >= s.order.length) {
    s.turn = 0; s.round++;
    if (s.final) { timeUp(s, now); return; }
    if (s.settings.minis && s.round % 2 === 1 && s.round > 1) { startMini(s, now); return; }
    meridian(s, 'round', now, { n: s.round });
  }
  startTurn(s, now);
}
function timeUp(s: State, now: number) {
  const win = standings(s)[0], t = s.teams[win];
  meridian(s, 'timeup', now, { team: t.name });
  companion(s, win, 'teamWins', now);
  dad(s, win, 'winner', now);
  log(s, `Time's up: ${t.name} got closest`);
  s.phase = { k: 'over', winner: win, byTime: true };
}

function rollFor(s: State, t: Team, two: boolean) {
  const dice = two ? [die(s), die(s)] : [die(s)];
  let total = dice.reduce((a, b) => a + b, 0);
  const notes: string[] = [];
  if (t.fog) { total = Math.ceil(total / 2); t.fog = false; notes.push('fog: halved'); }
  if (t.cap) { total = Math.min(total, t.cap); t.cap = 0; notes.push('at most 3'); }
  if (t.bonusNext) { total += t.bonusNext; notes.push('+' + t.bonusNext + ' tailwind'); t.bonusNext = 0; }
  if (t.frozen) { t.frozen = false; if (dice.reduce((a, b) => a + b, 0) < 4) { notes.push('needed 4+ to move'); total = 0; } }
  return { dice, total, note: notes.join(', ') };
}
function rollDice(s: State, now: number, two = false) {
  const t = cur(s), r = rollFor(s, t, two);
  const canPower = t.charges > 0 && !t.offline && r.total > 0;
  s.phase = { k: 'dice', team: t.id, dice: r.dice, total: r.total, until: now + T.spin, decideUntil: now + T.spin + (canPower ? (t.bot ? T.bot : awake(s, t.id) ? T.decide : T.decideNoPower) : T.decideNoPower), canPower, note: r.note };
}

/** the ways a team can go from where it stands; `from` is excluded unless it is the only way */
function optionsFrom(t: Team, at: number, from: number): Option[] {
  let next = board.adj[at].filter(n => n !== from);
  if (!next.length) next = board.adj[at].slice();
  const goal = target(t), here = dist(at, goal);
  let bestD = Infinity; for (const n of next) bestD = Math.min(bestD, dist(n, goal));
  let advisedGiven = false;
  return next.map(n => {
    const adv = !advisedGiven && dist(n, goal) === bestD; if (adv) advisedGiven = true;
    return { to: n, label: labelToward(at, n), advised: adv, closer: here - dist(n, goal) };
  });
}
/** "London": the first city reached going that way without turning back */
function labelToward(at: number, n: number): string {
  let prev = at, x = n;
  for (let i = 0; i < 20; i++) {
    const sp = board.spaces[x];
    if (sp.kind === 'city' || sp.kind === 'pole') return sp.kind === 'pole' ? 'HOME' : sp.name!;
    const fwd = board.adj[x].filter(m => m !== prev);
    if (fwd.length !== 1) {
      let best = '', bd = Infinity;
      for (const [k, c] of Object.entries(board.cities)) { const d = dist(x, c); if (d < bd && dist(at, c) > d) { bd = d; best = CITY_INFO[k].name; } }
      return best || 'the fork';
    }
    prev = x; x = fwd[0];
  }
  return 'onward';
}

function beginMove(s: State, team: number, steps: number, bonus: boolean, now: number) {
  const t = s.teams[team];
  if (steps <= 0) { endTurn(s, now); return; }
  offerOrGo(s, t, optionsFrom(t, t.pos, bonus ? t.prev : -1), steps, bonus, now);
}
function offerOrGo(s: State, t: Team, opts: Option[], steps: number, bonus: boolean, now: number) {
  if (opts.length === 1) { walk(s, t, opts[0].to, steps, bonus, now); return; }
  if (t.rogue) {
    const wrong = opts.filter(o => !o.advised);
    const o = wrong.length ? pick(s, wrong) : opts[0];
    t.rogue = false; t.reliance = Math.max(0, t.reliance - 35);
    companion(s, t.id, 'goesRogue', now);
    log(s, `${t.companion} took ${t.name} on a detour`);
    walk(s, t, o.to, steps, bonus, now, 1500);
    return;
  }
  s.phase = { k: 'choose', team: t.id, steps, bonus, options: opts, until: now + (t.bot ? T.bot : awake(s, t.id) ? T.choose : T.away) };
}
/** fly from t.pos through `first`, carrying on along the route until the steps run out or a fork comes */
function walk(s: State, t: Team, first: number, steps: number, bonus: boolean, now: number, delay = 0) {
  const path = [t.pos, first];
  let prev = t.pos, x = first, left = steps - 1;
  const homeFree = () => t.dests.every(d => t.delivered.includes(d) || path.includes(board.cities[d]));
  while (left > 0) {
    if (x === board.pole && homeFree()) break; // reaching home with everything delivered ends the race
    const fwd = board.adj[x].filter(m => m !== prev);
    if (fwd.length !== 1) break;
    prev = x; x = fwd[0]; path.push(x); left--;
  }
  if (x === board.pole && homeFree()) left = 0;
  const start = now + delay, until = start + T.hop * (path.length - 1) + 250;
  s.phase = { k: 'moving', team: t.id, path, start, until, steps: left, bonus };
  s.moved = { team: t.id, path, start, until };
}
function arrive(s: State, ph: Extract<Phase, { k: 'moving' }>, now: number) {
  const t = s.teams[ph.team];
  t.pos = ph.path[ph.path.length - 1]; t.prev = ph.path[ph.path.length - 2] ?? t.prev;
  for (const n of ph.path.slice(1)) {
    const c = board.spaces[n].city;
    if (c && t.dests.includes(c) && !t.delivered.includes(c)) {
      t.delivered.push(c);
      log(s, `${t.name} delivered to ${CITY_INFO[c].name}`);
      companion(s, t.id, 'delivered', now);
      dad(s, t.id, t.delivered.length === t.dests.length ? 'elation' : 'surprise', now);
    }
  }
  if (t.pos === board.pole && t.delivered.length === t.dests.length) {
    s.phase = { k: 'over', winner: t.id, byTime: false };
    meridian(s, 'win', now, { team: t.name });
    dad(s, t.id, 'winner', now);
    log(s, `${t.name} won the race`);
    return;
  }
  if (ph.steps > 0) { offerOrGo(s, t, optionsFrom(t, t.pos, t.prev), ph.steps, ph.bonus, now); return; }
  afterMove(s, t.id, ph.bonus, now);
}
function afterMove(s: State, team: number, bonus: boolean, now: number) {
  const t = s.teams[team];
  if (bonus) { endTurn(s, now); return; }
  const sp = board.spaces[t.pos];
  switch (sp.kind) {
    case 'present': {
      const g = giveGift(s, t);
      const title = g ? GIFTS.find(x => x.id === g)!.title : '';
      s.phase = { k: 'banner', icon: g ? GIFTS.find(x => x.id === g)!.icon : '✋', text: g ? `${t.name} found a gift card: ${title}` : `${t.name}'s hands are full: no more gift cards`, until: now + T.banner, then: 'endturn', team };
      if (g) log(s, `${t.name} found ${title}`);
      return;
    }
    case 'ai':
      t.charges = Math.min(5, t.charges + 1);
      s.phase = { k: 'banner', icon: '🔋', text: `${t.companion} charges up: +1 AI power`, until: now + T.banner, then: 'endturn', team };
      return;
    case 'event': drawEvent(s, t, now); return;
    case 'storm':
      s.phase = { k: 'storm', team, banked: 0, pushes: 0, die: 0, crashed: false, saved: false, rolling: false, until: now + stormWait(s, team) };
      meridian(s, 'storm', now, { p: stormOdds(0).toFixed(2) });
      return;
    case 'aurora': {
      const to = sp.link!;
      log(s, `${t.name} rode the aurora`);
      s.phase = { k: 'moving', team, path: [t.pos, to], start: now + 600, until: now + 600 + 900, steps: 0, bonus: true };
      s.moved = { team, path: [t.pos, to], start: now + 600, until: now + 1500 };
      return;
    }
    case 'question': ask(s, t, now); return;
    default: endTurn(s, now);
  }
}
const stormWait = (s: State, team: number) => (s.teams[team].bot ? T.bot : awake(s, team) ? T.storm : T.away);
/** storm: each push risks more. Crash if the die shows pushes+1 or less. */
export const stormOdds = (pushes: number) => Math.max(0, (6 - (pushes + 1)) / 6);

function drawEvent(s: State, t: Team, now: number) {
  const kind = isLast(s, t.id);
  const deck = kind ? EVENTS.filter(e => e.good) : EVENTS;
  const c = pick(s, deck);
  const blocked = !c.good && t.shield;
  if (blocked) t.shield = false;
  if (kind) meridian(s, 'catchup', now);
  s.phase = { k: 'card', team: t.id, card: c.id, until: now + T.card, blocked };
  log(s, `${t.name} drew ${eventCard(c.id, s.theme).title}${blocked ? ' (blocked by the shield)' : ''}`);
}
function applyEvent(s: State, t: Team, id: string, now: number) {
  switch (id) {
    case 'tailwind': beginMove(s, t.id, 3, true, now); return;
    case 'jetstream': beginMove(s, t.id, 5, true, now); return;
    case 'starnav': autoMove(s, t, 3, true, now); return;
    case 'cocoa': t.charges = Math.min(5, t.charges + 1); break;
    case 'aurora': giveGift(s, t); break;
    case 'swap': {
      const st = standings(s), i = st.indexOf(t.id);
      if (i > 0) { const o = s.teams[st[i - 1]]; [t.pos, o.pos] = [o.pos, t.pos]; [t.prev, o.prev] = [o.prev, t.prev]; log(s, `${t.name} swapped places with ${o.name}`); dad(s, o.id, 'sarcasm', now); }
      break;
    }
    case 'snowman': for (const id2 of s.order) if (id2 !== t.id) back(s.teams[id2], 1); break;
    case 'blizzard': t.skip++; dad(s, t.id, 'despair', now); break;
    case 'reindeer': t.cap = 3; break;
    case 'fog': t.fog = true; break;
    case 'hiccup': autoMove(s, t, 2, false, now); return;
    case 'lostpresent': if (t.gifts.length) t.gifts.pop(); else { autoMove(s, t, 2, false, now); return; } break;
    case 'solarflare': for (const id2 of s.order) s.teams[id2].charges = Math.max(0, s.teams[id2].charges - 1); break;
    case 'blackout': t.reliance = 0; t.offline = 2; break; // offline for the rest of this turn and the next
    case 'frozen': t.frozen = true; break;
  }
  endTurn(s, now);
}
/** fly n spaces automatically: toward the target (forward) or away from it (back) */
function autoMove(s: State, t: Team, n: number, forward: boolean, now: number) {
  const goal = target(t);
  const path = [t.pos]; let x = t.pos, prev = -1;
  for (let i = 0; i < n; i++) {
    const nb = board.adj[x].filter(m => m !== prev);
    if (!nb.length) break;
    nb.sort((a, b) => (forward ? dist(a, goal) - dist(b, goal) : dist(b, goal) - dist(a, goal)));
    prev = x; x = nb[0]; path.push(x);
    if (forward && x === goal) break;
  }
  const start = now + 300, until = start + T.hop * (path.length - 1) + 250;
  s.phase = { k: 'moving', team: t.id, path, start, until, steps: 0, bonus: true };
  s.moved = { team: t.id, path, start, until };
}
function back(t: Team, n: number) {
  const goal = target(t);
  for (let i = 0; i < n; i++) {
    const nb = board.adj[t.pos].slice().sort((a, b) => dist(b, goal) - dist(a, goal));
    if (nb.length) { t.prev = t.pos; t.pos = nb[0]; }
  }
}

// ---------- question spaces: the whole team answers ----------
export const timeFor = (s: State) => TIMES[s.settings.time].s * 1000;
/** a question as this game's pack words it */
export const wording = (s: State, q: number): Quiz => local(Q[q], s.settings.pack);
function pickQ(s: State): number {
  const pack = packOf(s.settings.pack), p = pool(s.settings.level, s.theme, pack);
  let fresh = p.filter(i => !s.used.includes(i)); if (!fresh.length) fresh = p;
  // about half from the pack's own questions, half from the ones that work anywhere
  const own = rand(s) < LOCAL_SHARE, half = fresh.filter(i => isLocal(Q[i], pack) === own); if (half.length) fresh = half;
  const q = pick(s, fresh);
  s.used.push(q); if (s.used.length > 300) s.used.shift();
  return q;
}
export function ask(s: State, t: Team, now: number) {
  const q = pickQ(s), until = now + (awake(s, t.id) ? timeFor(s) : T.away);
  const okv = Q[q].ok, right = rand(s) < SKILLS[t.skill].p;
  s.qn++;
  s.phase = { k: 'question', team: t.id, n: s.qn, q, step: 'ask', until, answers: {}, bot: right ? okv : (okv + 1 + Math.floor(rand(s) * (Q[q].a.length - 1))) % Q[q].a.length, botAt: now + 1500 + rand(s) * Math.min(5000, timeFor(s) * 0.5) };
}
function revealQ(s: State, ph: Extract<Phase, { k: 'question' }>, now: number) {
  const t = s.teams[ph.team], okv = Q[ph.q].ok;
  let ok: boolean;
  if (t.bot) ok = ph.answers['bot'] === okv;
  else {
    const ps = playersOf(s, t.id).filter(p => p.online || p.rid in ph.answers);
    const right = ps.filter(p => ph.answers[p.rid] === okv).length;
    ok = right > 0 && right * 2 >= ps.length;
  }
  if (ok) { t.right++; log(s, `${t.name} answered right: +2`); }
  s.phase = { ...ph, step: 'reveal', ok, until: now + T.answer };
}

// ---------- mini-games: everyone plays at once, every two rounds ----------
const MINI_CYCLE: MiniGame[] = ['quiz', 'tap', 'quiz'];
function startMini(s: State, now: number) {
  const game = MINI_CYCLE[s.miniN % MINI_CYCLE.length]; s.miniN++;
  const q: number[] = [];
  if (game === 'quiz') for (let i = 0; i < 3; i++) q.push(pickQ(s));
  s.phase = { k: 'mini', game, n: s.miniN, step: 'intro', until: now + T.miniIntro, q, qi: 0, taps: {}, answers: {}, points: {}, start: 0 };
  meridian(s, 'minigame', now);
}
function botMini(s: State, t: Team, ph: Extract<Phase, { k: 'mini' }>) {
  // the same every time for the same game, so the TV and the result agree
  const r = ((t.id * 37 + ph.n * 101) % 97) / 97, p = SKILLS[t.skill].p;
  return ph.game === 'tap' ? Math.round(28 + p * 30 + r * 14) : Math.round((p * ph.q.length + (r - 0.5) * 1.2) * 10) / 10;
}
export function miniScores(s: State, ph: Extract<Phase, { k: 'mini' }>) {
  return s.teams.map(t => {
    if (!s.order.includes(t.id)) return -1;
    if (t.bot) return Math.max(0, botMini(s, t, ph));
    const ps = playersOf(s, t.id).filter(p => p.online || ph.taps[p.rid] || ph.points[p.rid]);
    if (!ps.length) return 0;
    const src = ph.game === 'tap' ? ph.taps : ph.points;
    // the average per player, so a team of 1 can beat a team of 4
    return Math.round((ps.reduce((a, p) => a + (src[p.rid] || 0), 0) / ps.length) * 10) / 10;
  });
}
function finishMini(s: State, ph: Extract<Phase, { k: 'mini' }>, now: number) {
  const scores = miniScores(s, ph);
  const vals = [...new Set(scores.filter(v => v > 0))].sort((a, b) => b - a);
  const first = vals.length ? s.order.filter(id => scores[id] === vals[0]) : [];
  const second = vals.length > 1 && s.order.length > 2 ? s.order.filter(id => scores[id] === vals[1]) : [];
  for (const id of first) { const t = s.teams[id]; t.wins++; t.bonusNext += 3; }
  for (const id of second) giveGift(s, s.teams[id]);
  if (first.length) log(s, `${first.map(id => s.teams[id].name).join(' & ')} won the challenge: +3 next roll`);
  // a kind wind for whoever is last
  const st = standings(s), last = st[st.length - 1];
  if (st.length > 1 && !first.includes(last)) s.teams[last].bonusNext += 1;
  if (first.length === 1) dad(s, first[0], 'elation', now);
  s.phase = { k: 'miniResult', game: ph.game, scores, first, second, until: now + T.miniResult };
}

// ---------- actions from phones ----------
export type Action =
  | { a: 'roll' } | { a: 'power'; p: 'reroll' | 'boost' } | { a: 'go' }
  | { a: 'pick'; to: number } | { a: 'push' } | { a: 'stop' } | { a: 'answer'; i: number; n: number }
  | { a: 'gift'; id: GiftId; n?: number } | { a: 'tap'; n: number } | { a: 'quiz'; i: number; qi: number };

/** rid: the phone's player (null for a computer team). Returns true when something changed. */
export function act(s: State, rid: string | null, x: Action, now: number): boolean {
  const ph = s.phase, before = s.v;
  const p = rid ? s.players[rid] : null;
  if (rid && !p) return false;
  // mini-game inputs come from every player
  if (ph.k === 'mini' && ph.step === 'play' && p) {
    if (x.a === 'tap' && ph.game === 'tap' && typeof x.n === 'number') { const n = Math.max(0, Math.min(200, Math.floor(x.n))); if (n > (ph.taps[p.rid] || 0)) { ph.taps[p.rid] = n; bump(s); } }
    if (x.a === 'quiz' && ph.game === 'quiz' && x.qi === ph.qi && !(p.rid in ph.answers) && x.i >= 0 && x.i < Q[ph.q[ph.qi]].a.length) {
      ph.answers[p.rid] = x.i;
      if (x.i === Q[ph.q[ph.qi]].ok) ph.points[p.rid] = (ph.points[p.rid] || 0) + 1;
      bump(s);
      const all = humans(s).filter(h => h.online && s.order.includes(h.team));
      if (all.every(h => h.rid in ph.answers)) ph.until = Math.min(ph.until, now + 600);
    }
    return s.v !== before;
  }
  if (!('team' in ph)) return false;
  const team = p ? p.team : ph.team;
  if (ph.team !== team) return false;
  const t = s.teams[team];
  switch (ph.k) {
    case 'roll':
      if (x.a === 'roll') rollDice(s, now);
      else if (x.a === 'gift' && t.gifts.includes(x.id)) {
        if (x.id === 'pick' && !(x.n! >= 1 && x.n! <= 6)) return false;
        if (x.id === 'newcity' && !newCity(s, t)) return false;
        t.gifts.splice(t.gifts.indexOf(x.id), 1);
        log(s, `${t.name} played ${GIFTS.find(g => g.id === x.id)!.title}`);
        if (x.id === 'tailwind') t.bonusNext += 3;
        else if (x.id === 'shield') t.shield = true;
        else if (x.id === 'double') rollDice(s, now, true);
        else if (x.id === 'pick') { const n = Math.floor(x.n!); s.phase = { k: 'dice', team, dice: [n], total: n, until: now, decideUntil: now + 900, canPower: false, note: 'chosen', chosen: true }; }
        else if (x.id === 'star') autoMove(s, t, 5, true, now);
      } else return false;
      break;
    case 'dice':
      if (now < ph.until) return false;
      if (x.a === 'power' && ph.canPower && t.charges > 0) {
        t.charges--; t.reliance = Math.min(100, t.reliance + 20);
        companion(s, team, 'powerUsed', now);
        if (x.p === 'reroll') { const r = rollFor(s, t, ph.dice.length > 1); s.phase = { ...ph, dice: r.dice, total: r.total, note: 'rerolled', until: now + T.spin, decideUntil: now + T.spin + T.decideNoPower, canPower: false }; }
        else s.phase = { ...ph, total: ph.total + 2, note: (ph.note ? ph.note + ', ' : '') + t.companion + ' +2', decideUntil: now + T.decideNoPower, canPower: false };
      } else if (x.a === 'go') beginMove(s, team, ph.total, false, now);
      else return false;
      break;
    case 'choose': {
      if (x.a !== 'pick') return false;
      const o = ph.options.find(o => o.to === x.to); if (!o) return false;
      if (o.advised) t.reliance = Math.min(100, t.reliance + 5);
      walk(s, t, o.to, ph.steps, ph.bonus, now);
      break;
    }
    case 'storm':
      if (ph.rolling || ph.crashed) return false;
      if (x.a === 'push') {
        const d = die(s);
        let crash = d <= ph.pushes + 1, saved = false;
        if (crash && t.shield) { t.shield = false; crash = false; saved = true; }
        if (ph.pushes === 0) companion(s, team, stormOdds(1) >= 0.6 ? 'goodOdds' : 'badOdds', now);
        s.phase = { ...ph, die: d, rolling: true, crashed: crash, saved, banked: crash ? 0 : saved ? ph.banked : ph.banked + d, pushes: ph.pushes + 1, until: now + T.stormRoll };
      } else if (x.a === 'stop') {
        const b = ph.banked;
        if (b > 0) { log(s, `${t.name} flew through the storm: +${b}`); beginMove(s, team, b, true, now); } else endTurn(s, now);
      } else return false;
      break;
    case 'question':
      if (x.a !== 'answer' || ph.step !== 'ask' || x.n !== ph.n) return false;
      if (p) { if (p.rid in ph.answers || !(x.i >= 0 && x.i < Q[ph.q].a.length) || now > ph.until + T.grace) return false; ph.answers[p.rid] = x.i; }
      else ph.answers['bot'] = x.i;
      if (t.bot || playersOf(s, team).filter(q => q.online).every(q => q.rid in ph.answers)) ph.until = Math.min(ph.until, now + 500);
      break;
    default: return false;
  }
  bump(s);
  return true;
}
/** swap the team's furthest undelivered city for the best one nobody on this team holds */
function newCity(s: State, t: Team): boolean {
  const left = t.dests.filter(d => !t.delivered.includes(d)); if (!left.length) return false;
  const worst = left.slice().sort((a, b) => tourLength(t.pos, left.filter(x => x !== b)) - tourLength(t.pos, left.filter(x => x !== a)))[0];
  const keep = left.filter(x => x !== worst);
  const cands = Object.keys(CITY_INFO).filter(c => !t.dests.includes(c));
  if (!cands.length) return false;
  cands.sort((a, b) => tourLength(t.pos, [...keep, a]) - tourLength(t.pos, [...keep, b]));
  const pickC = cands[Math.min(cands.length - 1, Math.floor(rand(s) * 2))];
  t.dests[t.dests.indexOf(worst)] = pickC;
  log(s, `${t.name} swapped ${CITY_INFO[worst].name} for ${CITY_INFO[pickC].name}`);
  return true;
}

// ---------- the clock ----------
export function advance(s: State, now: number): boolean {
  const before = s.v;
  for (let guard = 0; guard < 8; guard++) {
    const ph = s.phase;
    if (ph.k === 'dice') { if (s.teams[ph.team].bot && now >= ph.until + 400 && now < ph.decideUntil) { const v0 = s.v; botDice(s, now); if (s.v !== v0) continue; } if (now >= ph.decideUntil) { beginMove(s, ph.team, ph.total, false, now); bump(s); continue; } break; }
    if (ph.k === 'question' && ph.step === 'ask' && s.teams[ph.team].bot && !('bot' in ph.answers) && now >= ph.botAt) { act(s, null, { a: 'answer', i: ph.bot, n: ph.n }, now); continue; }
    if (ph.k === 'roll' || ph.k === 'choose' || ph.k === 'storm') { if (botStep(s, now)) continue; }
    if (!('until' in ph) || now < ph.until) break;
    switch (ph.k) {
      case 'intro': s.turn = 0; startTurn(s, now); break;
      case 'banner': if (ph.then === 'endturn') endTurn(s, now); else if (ph.then === 'mini') startMini(s, now); else startTurn(s, now); break;
      case 'roll': rollDice(s, now); break;
      case 'choose': { const o = ph.options.find(o => o.advised) || ph.options[0]; walk(s, s.teams[ph.team], o.to, ph.steps, ph.bonus, now); break; }
      case 'moving': s.moved = null; arrive(s, ph, now); break;
      case 'card': { const t = s.teams[ph.team]; if (ph.blocked) endTurn(s, now); else applyEvent(s, t, ph.card, now); break; }
      case 'storm':
        if (ph.rolling) {
          if (ph.crashed) {
            const t = s.teams[ph.team]; t.crashes++;
            log(s, `${t.name} crashed in the storm`);
            companion(s, t.id, 'comesBack', now);
            dad(s, t.id, ph.pushes >= 3 ? 'meltdown' : 'despair', now);
            autoMove(s, t, 2, false, now);
          } else s.phase = { ...ph, rolling: false, saved: false, until: now + stormWait(s, ph.team) };
        } else { const b = ph.banked; if (b > 0) beginMove(s, ph.team, b, true, now); else endTurn(s, now); }
        break;
      case 'question':
        if (ph.step === 'ask') revealQ(s, ph, now);
        else if (ph.ok) beginMove(s, ph.team, 2, true, now); else endTurn(s, now);
        break;
      case 'mini':
        if (ph.step === 'intro') s.phase = { ...ph, step: 'play', start: now, until: now + (ph.game === 'tap' ? T.tap : timeFor(s)) };
        else if (ph.game === 'tap') finishMini(s, ph, now);
        else if (ph.step === 'play') s.phase = { ...ph, step: 'reveal', until: now + T.miniReveal };
        else if (ph.qi + 1 < ph.q.length) s.phase = { ...ph, step: 'play', qi: ph.qi + 1, answers: {}, until: now + timeFor(s) };
        else finishMini(s, ph, now);
        break;
      case 'miniResult': meridian(s, 'round', now, { n: s.round }); startTurn(s, now); break;
    }
    bump(s);
  }
  return s.v !== before;
}

// ---------- computer teams ----------
function botStep(s: State, now: number): boolean {
  const ph = s.phase;
  if (!('team' in ph)) return false;
  const t = s.teams[ph.team];
  if (!t.bot) return false;
  const ready = 'until' in ph && now >= ph.until - 1;
  if (!ready && !(ph.k === 'dice')) return false;
  switch (ph.k) {
    case 'roll': {
      const g = t.gifts.find(x => x === 'tailwind' || x === 'double' || x === 'star' || (x === 'shield' && !t.shield));
      if (g && rand(s) < 0.6) return act(s, null, { a: 'gift', id: g }, now);
      return act(s, null, { a: 'roll' }, now);
    }
    case 'choose': return act(s, null, { a: 'pick', to: (ph.options.find(o => o.advised) || ph.options[0]).to }, now);
    case 'storm': if (ph.rolling) return false; return act(s, null, stormOdds(ph.pushes) >= 0.6 ? { a: 'push' } : { a: 'stop' }, now);
  }
  return false;
}
/** a computer team's dice decision, called by the host when the spin ends */
export function botDice(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'dice' || now < ph.until) return;
  const t = s.teams[ph.team]; if (!t.bot) return;
  if (ph.canPower && ph.total <= 2) act(s, null, { a: 'power', p: 'reroll' }, now);
  else if (ph.canPower && ph.total === 3 && rand(s) < 0.3) act(s, null, { a: 'power', p: 'boost' }, now);
  else act(s, null, { a: 'go' }, now);
}

export function cityName(k: string) { return CITY_INFO[k]?.name || k; }
export { board, dist, CITY_INFO };
