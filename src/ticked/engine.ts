// Ticked Off!: the rules. One giant stopwatch, everybody against it at once. For 1 to 8, solo or on two sides. No DOM.
// A round: first everybody tries to stop a hidden watch dead on the second; the nearest wins a free five seconds. Then question after question
// while the stopwatch runs down. It only runs while a question can be answered. A right answer is 100, and up to 100 more for being quick.
// In the last ten seconds it turns red, and there are three ways to get time back:
//   win it    a right answer to a question that began in the red puts time back: 5 seconds, then 3, 2, 1, then no more. Even at 0.0
//   wind it   the first time it goes red everybody winds it up together
//   buy it    100 points for five seconds, once each a round and three a round in all. Even after it has stopped, for a moment
// More time helps whoever is behind, so whoever is ahead wants the thing to stop.
// Speed is fair whatever the connection: each phone times itself, from the moment its own buttons light up to the press. The host only checks
// that the claim is possible, and waits a moment at the end for presses that were made in time.
// Secrets: the right answer and what anybody pressed never leave the host before the reveal, except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { grade } from '../party/grade';
import { perHead } from '../party/fair';
import { make, type Kind, type Q } from './questions';

export interface Player extends Seat { icon: number; picks: Record<string, string>; easy: boolean; side: string; pts: number; streak: number; asked: number; right: number; /** of the right ones, in seconds */ secs: number }
export interface Ans { a: number; /** seconds, by their own phone */ s: number }
export interface Got { ok: boolean; s: number; n: number; streak: number }
export interface Ask { n: number; q: Q; ans: Record<string, Ans>; /** which are left for somebody who asked for an easier time */ few: number[]; /** it was red when this was asked */ red: boolean; got: Record<string, Got>; /** seconds won back */ won: number; /** the quickest right answer */ first: string }
export interface Dead { target: number; /** the hand is hidden from this second */ peek: number; press: Record<string, number>; pts: Record<string, number>; best: string }
export interface Note { n: number; how: 'won' | 'wound' | 'buy' | 'free'; who: string; secs: number }
export type PhaseK = 'intro' | 'card' | 'dead' | 'deadshow' | 'ask' | 'show' | 'wind' | 'wound' | 'gasp' | 'saved' | 'done' | 'over';
export type Phase = { k: 'lobby' } | { k: PhaseK; at: number };
export interface State extends PartyState {
  game: 'ticked'; players: Record<string, Player>; phase: Phase; order: string[]; used: string[]; round: number;
  /** ms on the stopwatch when this phase began */ clock: number; ask: Ask | null; dead: Dead | null; wind: Record<string, number>; windBest: string; windSecs: number;
  hasWound: boolean; wins: number; buys: string[]; free: string; note: Note | null; gained: number; /** points at the start of the round */ from: Record<string, number>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; easy: boolean; pts: number; streak: number; right: number; asked: number; avg: number; gain: number; grade: string }
export interface View {
  game: 'ticked'; v: number; settings: Record<string, SettingValue>; phase: Phase; /** the phase's end; 0 when something else decides */ until: number; /** ms to a second: less in automated tests */ sec: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[]; done: string[]; round: number; rounds: number; kind: Kind; double: boolean;
  /** ms left, and from when it runs down (0: it is stopped) */ clock: number; from: number; full: number; price: number; next: number; buysLeft: number; free: string; bought: string[]; note: Note | null; gained: number;
  dead: null | { target: number; peek: number; start: number; press?: Record<string, number>; pts?: Record<string, number>; best?: string };
  ask: null | { n: number; q: string; a: string[]; open: number; red: boolean; right?: number; why?: string; ans?: Record<string, Ans>; got?: Record<string, Got>; won?: number; first?: string };
  wind: null | { total: number; need: number; best?: string; secs?: number };
  /** only on that player's own phone */
  you?: { rid: string; pick: number; s: number; few: number[]; stop: number; canBuy: boolean; freebie: boolean; wound: number };
}

/** all in ms, and all divided by ?speed= */
export const T = { sec: 1000, intro: 6500, card: 5000, ready: 3500, deadend: 3500, deadshow: 5500, read: 1300, limit: 8000, show: 2300, wind: 6500, windready: 1500, wound: 2600, gasp: 5000, saved: 2400, done: 9000 };
/** real ms: how late a phone's word may arrive and still be believed, and how long the host waits for one at the end */
export const LAG = 2500, GRACE = 500;
export const RED = 10, BUY = { secs: 5, cost: 100, most: 3 }, BACK = [5, 3, 2, 1], WIND = { most: 6, each: 24, prize: 50 }, BASE = 100, QUICK = 100, ROLL = 25, WRONG = { four: 50, two: 100 };
export const LEVELS = ['Half asleep', 'Wide awake', 'Lightning'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Ticks', 'Tocks'], random: ['Ticks', 'Tocks'] };
export const KINDS: Record<Kind, { name: string; line: string }> = {
  pick: { name: 'Quick Pick', line: 'Four answers. One is right. Go!' }, tf: { name: 'True or False', line: 'Two buttons, no excuses.' }, duel: { name: 'This or That', line: 'Which is taller, older, faster?' },
  brain: { name: 'Brain Burst', line: 'Sums, patterns and spelling.' }, mix: { name: 'The Final Countdown', line: 'A bit of everything, for double points!' },
};
const PLAN: Record<number, Kind[]> = { 2: ['pick', 'mix'], 3: ['pick', 'duel', 'mix'], 5: ['pick', 'tf', 'duel', 'brain', 'mix'] };
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, the same every time it is asked for */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const solo = (s: State) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const plan = (s: State) => PLAN[Number(s.settings.rounds)] || PLAN[3];
const kind = (s: State): Kind => plan(s)[s.round] || 'mix';
const mult = (s: State) => (s.round === plan(s).length - 1 ? 2 : 1);
const cost = (s: State) => BUY.cost * mult(s);
function to(s: State, k: PhaseK, now: number) { s.phase = { k, at: now }; s.v++; }
const at = (s: State) => (s.phase as { at: number }).at;
/** worth so much to this player. On sides the smaller side gets more a head */
function fair(s: State, p: Player, n: number) { return solo(s) ? n : perHead(n, table(s).filter(q => q.side === p.side).length, table(s).filter(q => q.side !== p.side).length, 5); }
/** what being this quick is worth, from 0 to 100: all of it at once, none after eight seconds. An easier time: half as fast */
export const quick = (s: number, easy: boolean) => Math.max(0, Math.round((QUICK * (1 - (easy ? s / 2 : s) / 8)) / 5) * 5);

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0, streak: 0, asked: 0, right: 0, secs: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'ticked', v: 1, players: {}, settings: { teams: 'solo', rounds: 3, clock: 45, hard: 'mix' }, phase: { k: 'lobby' }, order: [], used: prev ? prev.used : memory.load(), round: 0, clock: 0, ask: null, dead: null, wind: {}, windBest: '', windSecs: 0, hasWound: false, wins: 0, buys: [], free: '', note: null, gained: 0, from: {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, easy: false, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (!all.length) return 'Waiting for players'; if (solo(s)) return ''; if (all.length < 2) return 'Teams need two or more players'; if (s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] })); s.order = all.map(p => p.rid); openRound(s, 0); to(s, 'intro', now);
}
function openRound(s: State, n: number) { s.round = n; s.clock = Number(s.settings.clock) * T.sec; s.ask = null; s.dead = null; s.wind = {}; s.windBest = ''; s.windSecs = 0; s.hasWound = false; s.wins = 0; s.buys = []; s.free = ''; s.gained = 0; table(s).forEach(p => { p.streak = 0; s.from[p.rid] = p.pts; }); }

// ---------- dead on: stop a watch nobody can see ----------
/** each round's is hidden sooner than the last */
function openDead(s: State, now: number) { s.dead = { target: 5 + Math.floor(Math.random() * 5), peek: Math.max(1, 3 - s.round), press: {}, pts: {}, best: '' }; to(s, 'dead', now); }
export const deadPts = (off: number) => (off <= 0.05 ? 200 : Math.max(0, Math.round((150 * (1 - off)) / 5) * 5));
function settleDead(s: State, now: number) {
  const d = s.dead!, off = (r: string) => Math.abs(d.press[r] - d.target), l = s.order.filter(r => r in d.press).sort((a, b) => off(a) - off(b));
  l.forEach(r => { const p = s.players[r]; p.pts += d.pts[r] = fair(s, p, deadPts(off(r)) * mult(s)); }); if (l.length && off(l[0]) <= 2) s.free = d.best = l[0]; to(s, 'deadshow', now);
}

// ---------- the questions ----------
const STEEP: Record<string, number[]> = { easy: [1, 1, 1, 2], mix: [1, 2, 1, 2, 3], hard: [2, 3, 2, 3, 3] };
function nextAsk(s: State, now: number) {
  const n = s.ask ? s.ask.n + 1 : 0, st = STEEP[String(s.settings.hard)] || STEEP.mix, q = make(kind(s), st[n % st.length], n, s.used); memory.save(s.used);
  const wrong = shuffle(q.a.map((_, i) => i).filter(i => i !== q.right)); s.ask = { n, q, ans: {}, few: q.a.length > 2 ? [q.right, wrong[0]].sort() : [0, 1], red: s.clock <= RED * T.sec, got: {}, won: 0, first: '' }; to(s, 'ask', now);
}
/** when the answers can be pressed, and when it is too late */
const open = (s: State) => at(s) + T.read, shut = (s: State) => open(s) + Math.min(T.limit, s.clock);
/** ms on the stopwatch at this moment */
export function left(s: State, now: number) { return s.phase.k === 'ask' ? Math.max(0, s.clock - Math.max(0, Math.min(now, shut(s)) - open(s))) : s.clock; }
/** has everybody who is here pressed something? */
const all = (s: State, has: (r: string) => boolean) => { const l = table(s).filter(here); return l.length > 0 && l.every(p => has(p.rid)); };
function add(s: State, how: Note['how'], who: string, secs: number) { s.clock += secs * T.sec; s.gained += secs; s.note = { n: (s.note ? s.note.n : 0) + 1, how, who, secs }; s.v++; }
function settle(s: State, now: number) {
  const a = s.ask!, two = a.q.a.length === 2; s.clock = left(s, now);
  for (const r of s.order) {
    const p = s.players[r], x = a.ans[r]; if (!x) { p.streak = 0; continue; } const ok = x.a === a.q.right; p.asked++; let n = 0;
    if (ok) { p.right++; p.secs += x.s; p.streak++; n = fair(s, p, (BASE + quick(x.s, p.easy) + (p.streak >= 3 ? ROLL : 0)) * mult(s)); } else { p.streak = 0; n = p.easy ? 0 : -Math.min(p.pts, (two ? WRONG.two : WRONG.four) * mult(s)); }
    p.pts += n; a.got[r] = { ok, s: x.s, n, streak: p.streak };
  }
  const good = s.order.filter(r => a.got[r] && a.got[r].ok).sort((x, y) => a.got[x].s - a.got[y].s); a.first = good[0] || '';
  if (a.red && good.length && s.wins < BACK.length) { a.won = BACK[s.wins++]; add(s, 'won', a.first, a.won); }
  to(s, 'show', now);
}
/** may this player put five seconds on just now? */
export function canBuy(s: State, r: string, now: number): boolean {
  const k = s.phase.k, p = s.players[r]; if (!p || s.buys.includes(r) || s.buys.length >= BUY.most || (s.free !== r && p.pts < cost(s))) return false;
  const l = left(s, now); return k === 'gasp' || ((k === 'show' || (k === 'ask' && now < shut(s))) && l > 0 && l <= RED * T.sec);
}
function buy(s: State, r: string, now: number) {
  if (!canBuy(s, r, now)) return; const free = s.free === r; if (free) s.free = ''; else s.players[r].pts -= cost(s); s.buys.push(r); const gasp = s.phase.k === 'gasp'; add(s, free ? 'free' : 'buy', r, BUY.secs); if (gasp) to(s, 'saved', now);
}
function settleWind(s: State, now: number) {
  const l = table(s).filter(here), sum = l.reduce((n, p) => n + (s.wind[p.rid] || 0), 0), secs = Math.min(WIND.most, Math.round((WIND.most * sum) / Math.max(1, l.length) / WIND.each));
  const best = s.order.filter(r => s.wind[r]).sort((a, b) => s.wind[b] - s.wind[a])[0] || ''; s.windBest = best; s.windSecs = secs; if (best) s.players[best].pts += fair(s, s.players[best], WIND.prize * mult(s)); if (secs) add(s, 'wound', best, secs); to(s, 'wound', now);
}

// ---------- what phones send ----------
/** how long somebody took, in ms: their phone's word, as far as it can be true */
const took = (ms: unknown, since: number) => { const n = Number(ms); return Math.max(0, since - LAG, Number.isFinite(n) && n >= 0 ? Math.min(n, since) : since); };
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], k = s.phase.k;
  switch (a.k) {
    case 'icon': if (k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'easy': if (k === 'lobby') { p.easy = !!a.on; s.v++; } return;
  }
  if (!s.order.includes(rid)) return;
  if (a.k === 'stop') { const d = s.dead, since = now - at(s) - T.ready; if (k !== 'dead' || !d || rid in d.press || since < 0) return; d.press[rid] = Math.round((took(a.ms, since) / T.sec) * 100) / 100; s.v++; return; }
  if (a.k === 'ans') { // n: which question it is for, so that a late press can't answer the next one
    const q = s.ask, since = now - open(s); if (k !== 'ask' || !q || a.n !== q.n || rid in q.ans || since < 0 || !Number.isInteger(a.a) || a.a < 0 || a.a >= q.q.a.length || (p.easy && !q.few.includes(a.a))) return;
    const ms = took(a.ms, since); if (ms > shut(s) - open(s)) return; q.ans[rid] = { a: a.a, s: Math.round((ms / T.sec) * 100) / 100 }; s.v++; return;
  }
  if (a.k === 'wind') { const n = Math.floor(Number(a.n)), since = now - at(s) - T.windready; if (k !== 'wind' || since < 0 || !(n > (s.wind[rid] || 0))) return; s.wind[rid] = Math.min(n, Math.ceil((since / T.sec) * 14)); s.v++; return; }
  if (a.k === 'buy') buy(s, rid, now);
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  return ph.k === 'dead' ? ph.at + T.ready + s.dead!.target * T.sec + T.deadend : ph.k === 'ask' ? shut(s) : ph.at + T[ph.k];
}
function bots(s: State, now: number) {
  const t = (now - at(s)) / T.sec, k = s.phase.k, best = Math.max(...table(s).map(p => p.pts));
  for (const p of table(s)) {
    if (!p.bot) continue; const id = p.rid, r = dice(id, at(s)), r2 = dice(id, at(s), 'b');
    if (k === 'dead') { const d = s.dead!, w = d.target + (r + r2 - 1) * [2.2, 1.1, 0.5][p.level], since = now - at(s) - T.ready; if (!(id in d.press) && since >= w * T.sec) act(s, id, { k: 'stop', ms: w * T.sec }, now); }
    if (k === 'ask') { const q = s.ask!, w = [3.2, 2.2, 1.3][p.level] + r * [3, 2, 1.2][p.level], since = now - open(s); if (!(id in q.ans) && since >= w * T.sec) { const ok = r2 < [0.55, 0.72, 0.88][p.level], wrong = q.q.a.map((_, i) => i).filter(i => i !== q.q.right); act(s, id, { k: 'ans', n: q.n, a: ok ? q.q.right : wrong[Math.floor(r * wrong.length)], ms: w * T.sec }, now); } }
    if (k === 'wind') { const n = Math.floor((t - T.windready / T.sec) * (3.5 + p.level + r * 2)); if (n > (s.wind[id] || 0) + 2) act(s, id, { k: 'wind', n }, now); }
    if (k === 'gasp' && t > 1.5 + r * 2.5 && (s.free === id || (p.pts < best && r2 < 0.5 && best - p.pts < 1500))) buy(s, id, now);
  }
}
function advance(s: State, now: number): boolean {
  const v = s.v; if (s.phase.k === 'lobby' || s.phase.k === 'over') return false; bots(s, now); const k = s.phase.k, due = deadline(s), wait = (has: (r: string) => boolean) => (all(s, has) ? 0 : GRACE);
  if (k === 'dead') { if (now >= due + GRACE || (now > at(s) + T.ready && all(s, r => r in s.dead!.press))) settleDead(s, now); return s.v !== v; }
  if (k === 'ask') { const has = (r: string) => r in s.ask!.ans; if (now >= due + wait(has) || (now > open(s) && all(s, has))) settle(s, now); return s.v !== v; }
  if (k === 'wind') { if (now >= due + GRACE) settleWind(s, now); return s.v !== v; }
  if (now < due) return s.v !== v;
  switch (k) {
    case 'intro': to(s, 'card', now); break;
    case 'card': openDead(s, now); break;
    case 'deadshow': case 'wound': case 'saved': nextAsk(s, now); break;
    case 'show':
      if (s.clock > 0) { if (s.clock <= RED * T.sec && !s.hasWound) { s.hasWound = true; s.wind = {}; to(s, 'wind', now); } else nextAsk(s, now); }
      else { to(s, 'gasp', now); if (!s.order.some(r => here(s.players[r]) && canBuy(s, r, now))) to(s, 'done', now); }
      break;
    case 'gasp': to(s, 'done', now); break;
    case 'done': if (s.round + 1 < plan(s).length) { openRound(s, s.round + 1); to(s, 'card', now); } else to(s, 'over', now); break;
  }
  return s.v !== v;
}

// ---------- what each screen may see ----------
/** the grade at the end goes by points, so that more points can never get a worse letter. Points for each question's worth of clock */
export const mark = (pts: number, rounds: number, clock: number) => grade((100 * pts) / ((rounds + 1) * (clock + 12) * 52));
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, k = ph.k, lob = k === 'lobby', now = lob ? sidesNow(s) : null, names = TEAMS[String(s.settings.teams)], a = s.ask, d = s.dead, told = k === 'show', dt = k === 'deadshow', w = k === 'wind' || k === 'wound';
  const out: View = {
    game: 'ticked', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, solo: solo(s),
    sides: solo(s) ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: lob ? 0 : table(s).reduce((n, p) => n + (p.side === id ? p.pts : 0), 0) })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, easy: p.easy, pts: p.pts, streak: p.streak, right: p.right, asked: p.asked, avg: p.right ? Math.round((p.secs / p.right) * 10) / 10 : 0, gain: p.pts - (s.from[p.rid] || 0), grade: k === 'over' ? mark(p.pts, plan(s).length, Number(s.settings.clock)) : '' })),
    done: k === 'ask' ? s.order.filter(r => r in a!.ans) : k === 'dead' ? s.order.filter(r => r in d!.press) : [], round: s.round, rounds: plan(s).length, kind: kind(s), double: mult(s) > 1,
    clock: s.clock, from: k === 'ask' ? open(s) : 0, full: Number(s.settings.clock) * T.sec, price: cost(s), next: BACK[s.wins] || 0, buysLeft: BUY.most - s.buys.length, free: s.free, bought: s.buys, note: s.note, gained: s.gained, dead: null, ask: null, wind: null,
  };
  if (d && (k === 'dead' || dt)) out.dead = { target: d.target, peek: d.peek, start: k === 'dead' ? at(s) + T.ready : 0, ...(dt ? { press: d.press, pts: d.pts, best: d.best } : {}) };
  if (a && (k === 'ask' || told)) out.ask = { n: a.n, q: a.q.q, a: a.q.a, open: k === 'ask' ? open(s) : 0, red: a.red, ...(told ? { right: a.q.right, why: a.q.why, ans: a.ans, got: a.got, won: a.won, first: a.first } : {}) };
  if (w) { const l = table(s).filter(here); out.wind = { total: l.reduce((n, p) => n + (s.wind[p.rid] || 0), 0), need: Math.max(1, l.length) * WIND.each, ...(k === 'wound' ? { best: s.windBest, secs: s.windSecs } : {}) }; }
  if (rid && own(s.players, rid)) {
    const p = s.players[rid], x = a && a.ans[rid]; // may: apart from how much is on the clock, which the phone can see for itself
    const may = !lob && s.order.includes(rid) && !s.buys.includes(rid) && s.buys.length < BUY.most && (s.free === rid || p.pts >= cost(s));
    out.you = { rid, pick: x ? x.a : -1, s: x ? x.s : 0, few: p.easy && a ? a.few : [], stop: d && rid in d.press ? d.press[rid] : -1, canBuy: may, freebie: s.free === rid, wound: s.wind[rid] || 0 };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'ticked', dir: 'ticked/', title: 'Ticked Off!', tagline: 'One giant stopwatch. Quick answers pay more.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Tick Jagger', 'Justin Time', 'Clock Kent', 'Minnie Hand', 'Sir Tickalot', 'Al Arm', 'Sandy Glass', 'Dawn Early'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'rounds', label: 'Rounds', opts: [{ name: '2', v: 2 }, { name: '3', v: 3 }, { name: '5', v: 5 }] },
    { key: 'clock', label: 'On the clock', opts: [{ name: '30 s', v: 30 }, { name: '45 s', v: 45 }, { name: '60 s', v: 60 }] },
    { key: 'hard', label: 'Questions', opts: [{ name: 'Gentle', v: 'easy' }, { name: 'Mixed', v: 'mix' }, { name: 'Tough', v: 'hard' }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  /** a reloaded host: whatever was being answered starts again, with the stopwatch as it was */
  wake: (s, now) => { if ('at' in s.phase) { s.phase.at = now; if (s.phase.k === 'dead') s.dead!.press = {}; if (s.phase.k === 'ask') s.ask!.ans = {}; } },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
