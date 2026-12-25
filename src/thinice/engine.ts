// Thin Ice: the rules. Cross a frozen lake on floes with something written on each: true ones hold, false ones crack. No DOM.
// For 2 to 8, in two sides or everyone alone. A subject is announced, the side votes for who crosses, and every step the crosser
// takes is called by everybody else, in secret: will it hold? A lie halves the pot and costs a life; the third is a cold bath.
// One rescue sleigh a side brings a crosser home with half the pot. At the end everybody crosses at once.
// Secrets: which floes are thin, words not yet in reach, votes, calls and picks never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { SETS, SUBJECTS } from './content';
import { around, colOf, thin, wayBack } from './lake';

export interface Player extends Seat { icon: number; picks: Record<string, string>; side: string; pts: number; trips: number; made: boolean }
/** st: 0 under snow, 1 its words can be read, 2 stepped on and it held, 3 gone through */
export interface Floe { t: string; lie: boolean; st: 0 | 1 | 2 | 3 }
export type Why = 'across' | 'fell' | 'time' | 'sleigh' | 'away';
export interface Trip {
  n: number; side: string; sub: number; up: string[]; votes: Record<string, string>; who: string;
  cols: number; floes: Floe[]; at: number; pot: number; lives: number; left: number; asked: boolean;
  /** this step is only a question to the shore, so far */
  asking: boolean; pick: number; calls: Record<string, boolean>; got: Record<string, number>; why: Why | ''; banked: number;
}
export interface Last { row: number; sets: { t: string[]; good: number }[]; lives: Record<string, number>; picks: Record<string, number>; got: Record<string, number> }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'subject' | 'vote' | 'picked' | 'choose' | 'call' | 'advice' | 'ashore' | 'finalintro' | 'final' | 'finalshow' | 'over'; at: number }
  | { k: 'step'; at: number; held: boolean };
export interface State extends PartyState {
  game: 'thinice'; players: Record<string, Player>; phase: Phase; order: string[]; scores: Record<string, number>;
  subs: number[]; turns: string[]; used: string[]; sleighs: Record<string, boolean>; trip: Trip | null; last: Last | null;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; pts: number; made: boolean }
export interface PubFloe { t: string; st: number; lie?: boolean }
export interface View {
  game: 'thinice'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number; sleigh: boolean; call: number }[]; players: PubPlayer[];
  trip: null | {
    n: number; of: number; side: string; cat: string; up: string[]; who: string; cols: number; floes: PubFloe[]; at: number; pot: number; lives: number; left: number; asked: boolean; asking: boolean; pick: number;
    /** where the crosser can go. Its place in this list is its letter. 'shore' = they can walk off the far end */
    opts: number[]; shore: boolean; done: string[]; calls: Record<string, boolean>; got: Record<string, number>; why: Why | ''; banked: number;
  };
  last: null | { row: number; of: number; worth: number; t: string[]; good: number; lives: Record<string, number>; done: string[]; picks: Record<string, number>; got: Record<string, number>; pays: Record<string, number> };
  /** only on that player's own phone */
  you?: { rid: string; vote: string[]; voted: string; crossing: boolean; calling: boolean; call: boolean | null; sleigh: boolean; stepping: boolean; pick: number };
}

export const T = { sec: 1000, intro: 7000, subject: 4500, vote: 20000, picked: 4000, call: 12000, advice: 20000, step: 4200, ashore: 8000, finalintro: 9000, final: 30000, finalshow: 6500, away: 25000, bot: 1000 };
/** how much of a step is creaking before the ice makes up its mind */
export const CREAK = 0.36;
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const HOLD = 100, CALL = 20, ROW = 50, LIVES = 3, ROWS = 6;
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** what this screen has asked before, by name; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1: the same question always gets the same answer */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const members = (s: State, side: string) => table(s).filter(p => p.side === side);
const here = (p: Player) => p.bot || p.online;
const clock = (s: State) => Number(s.settings.time) * T.sec;
function to(s: State, p: Phase) { s.phase = p; s.v++; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0, trips: 0, made: false });
function newGame(prev?: State): State {
  const s: State = { game: 'thinice', v: 1, players: {}, settings: { teams: 'gb', lake: 5, pack: 'mix', time: 90 }, phase: { k: 'lobby' }, order: [], scores: {}, subs: [], turns: [], used: prev ? prev.used : memory.load(), sleighs: {}, trip: null, last: null };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) {
  const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon);
  for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length;
  return 0;
}
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (all.length < 2) return 'Two or more players needed';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
/** n of these that this screen has not used lately; once they run out, they start again */
function deal(s: State, from: number[], name: (i: number) => string, n: number): number[] {
  const isNew = (i: number) => !s.used.includes(name(i)); let left = from.filter(isNew);
  if (left.length < n) { const all = from.map(name); s.used = s.used.filter(u => !all.includes(u)); left = from; }
  const got = shuffle(left.slice()).slice(0, n); s.used = s.used.concat(got.map(name)); return got;
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  s.order = all.map(p => p.rid); s.scores = {}; s.sleighs = {}; s.trip = null; s.last = null;
  // everyone crosses once; the smaller side sends people again to keep it even
  if (solo(s)) s.turns = all.map(() => '');
  else { s.scores = { A: 0, B: 0 }; const size = (x: string) => all.filter(p => p.side === x).length, a = Math.random() < 0.5 ? 'A' : 'B', n = Math.max(size('A'), size('B')); s.turns = []; for (let i = 0; i < n; i++) s.turns.push(a, a === 'A' ? 'B' : 'A'); }
  const fits = SUBJECTS.map((_, i) => i).filter(i => s.settings.pack === 'mix' || SUBJECTS[i].lv === 1);
  s.subs = deal(s, fits, i => SUBJECTS[i].cat, s.turns.length); memory.save(s.used);
  to(s, { k: 'intro', at: now });
}

// ---------- a crossing ----------
function openTrip(s: State, n: number, now: number) {
  if (n >= s.turns.length) { openFinal(s, now); return; }
  const side = s.turns[n], cols = Number(s.settings.lake), sub = SUBJECTS[s.subs[n]], all = side ? members(s, side) : table(s), on = all.filter(here), can = on.length ? on : all, least = Math.min(...can.map(p => p.trips));
  const lies = thin(cols), yes = shuffle(sub.yes.slice()), no = shuffle(sub.no.slice());
  s.trip = { n, side, sub: s.subs[n], up: can.filter(p => p.trips === least).map(p => p.rid), votes: {}, who: '', cols, floes: lies.map(lie => ({ t: (lie ? no : yes).pop()!, lie, st: 0 })), at: -1, pot: 0, lives: LIVES, left: clock(s), asked: false, asking: false, pick: -1, calls: {}, got: {}, why: '', banked: 0 };
  to(s, { k: 'subject', at: now });
}
const voters = (s: State) => { const c = s.trip!; return c.up.length < 2 ? [] : c.side ? members(s, c.side) : table(s); };
function count(s: State, now: number) {
  const c = s.trip!; c.who = c.up.map(r => ({ r, n: Object.keys(c.votes).filter(v => c.votes[v] === r).length, on: here(s.players[r]) ? 1 : 0, x: Math.random() })).sort((a, b) => b.on - a.on || b.n - a.n || a.x - b.x)[0].r;
  s.players[c.who].trips++; to(s, { k: 'picked', at: now });
}
/** the floes beside the crosser can be read */
function look(s: State) { const c = s.trip!; around(c.at, c.cols).forEach(i => { if (!c.floes[i].st) c.floes[i].st = 1; }); }
const options = (c: Trip) => around(c.at, c.cols).filter(i => c.floes[i].st !== 3);
const atEnd = (c: Trip) => c.at >= 0 && colOf(c.at) === c.cols - 1;
const callers = (s: State) => table(s).filter(p => p.rid !== s.trip!.who);
/** every point a side has was earned by somebody on it, so its people always add up to its score */
function earn(s: State, box: Record<string, number>, rid: string, n: number) { const p = s.players[rid]; p.pts += n; box[rid] = (box[rid] || 0) + n; if (!solo(s)) s.scores[p.side] += n; }
/** calls and the last crossing pay more a head on the smaller side, so a bigger side has no head start */
export function each(s: State, side: string, n: number): number { if (solo(s)) return n; const own = members(s, side).length; return perHead(n, own, s.order.length - own, 10); }
/** stop the crosser's clock while everyone else has their say */
function hold(s: State, now: number) { const c = s.trip!; if (s.phase.k === 'choose') c.left = Math.max(0, c.left - (now - s.phase.at)); }

function go(s: State, i: number, ask: boolean, now: number) {
  const c = s.trip!; if (!options(c).includes(i)) return;
  if (c.floes[i].st === 2) { c.at = i; look(s); s.v++; return; } // back over ice that has already held
  if (ask && c.asked) return;
  hold(s, now); c.asking = ask; if (ask) c.asked = true; c.pick = i; c.calls = {}; to(s, { k: 'call', at: now });
}
function step(s: State, now: number) {
  const c = s.trip!, f = c.floes[c.pick], held = !f.lie;
  if (held) { f.st = 2; c.pot += HOLD; c.at = c.pick; } else { f.st = 3; c.lives--; c.pot = Math.floor(c.pot / 20) * 10; }
  callers(s).forEach(p => { if (own(c.calls, p.rid) && c.calls[p.rid] === held) earn(s, c.got, p.rid, each(s, p.side, CALL)); });
  to(s, { k: 'step', at: now, held });
}
function ashore(s: State, why: Why, now: number) {
  const c = s.trip!; c.why = why; c.banked = why === 'fell' || why === 'time' ? 0 : why === 'sleigh' ? Math.floor(c.pot / 20) * 10 : c.pot;
  const home = why !== 'fell' && why !== 'time'; if (home) s.players[c.who].made = true;
  if (c.banked) earn(s, c.got, c.who, c.banked);
  c.pick = -1; to(s, { k: 'ashore', at: now });
}
/** teammates send the sleigh; someone with nobody on the shore can whistle for it alone */
function canSleigh(s: State, p: Player): boolean {
  const c = s.trip; if (!c || !c.pot || (s.phase.k !== 'choose' && s.phase.k !== 'advice') || p.side !== s.players[c.who].side || s.sleighs[p.side]) return false;
  const mates = members(s, p.side).filter(q => q.rid !== c.who && here(q)); return p.rid === c.who ? !mates.length : true;
}

// ---------- the last crossing: everybody at once ----------
function openFinal(s: State, now: number) {
  const pick = deal(s, SETS.map((_, i) => i), i => SETS[i][0], ROWS); memory.save(s.used); s.trip = null;
  s.last = { row: 0, sets: pick.map(i => { const o = shuffle([0, 1, 2]); return { t: o.map(k => SETS[i][k]), good: o.indexOf(0) }; }), lives: {}, picks: {}, got: {} };
  table(s).forEach(p => { s.last!.lives[p.rid] = p.made ? 2 : 1; }); to(s, { k: 'finalintro', at: now });
}
const standing = (s: State) => table(s).filter(p => s.last!.lives[p.rid] > 0);
export const worth = (row: number) => (row + 1) * ROW;
function land(s: State, now: number) {
  const f = s.last!, good = f.sets[f.row].good, pay = worth(f.row); f.got = {};
  standing(s).forEach(p => { if (f.picks[p.rid] === good) earn(s, f.got, p.rid, each(s, p.side, pay)); else f.lives[p.rid]--; });
  to(s, { k: 'finalshow', at: now });
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase, c = s.trip, f = s.last;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
  }
  if (!s.order.includes(rid)) return;
  if (c) switch (a.k) {
    case 'vote': if (ph.k === 'vote' && voters(s).includes(p) && c.up.includes(a.r)) { c.votes[rid] = a.r; s.v++; } return;
    case 'go': if (ph.k === 'choose' && rid === c.who && typeof a.i === 'number') go(s, a.i, a.ask === true, now); return;
    case 'shore': if (ph.k === 'choose' && rid === c.who && atEnd(c)) ashore(s, 'across', now); return;
    case 'call': if (ph.k === 'call' && rid !== c.who && typeof a.on === 'boolean' && a.i === c.pick) { c.calls[rid] = a.on; s.v++; } return;
    case 'step': if (ph.k === 'advice' && rid === c.who) { if (a.on === true) step(s, now); else back(s, now); } return;
    case 'sleigh': if (canSleigh(s, p)) { s.sleighs[p.side] = true; ashore(s, 'sleigh', now); } return;
  }
  if (f && a.k === 'pick' && ph.k === 'final' && f.lives[rid] > 0 && a.row === f.row && (a.i === 0 || a.i === 1 || a.i === 2)) { f.picks[rid] = a.i; s.v++; }
}
function back(s: State, now: number) { const c = s.trip!; c.pick = -1; c.calls = {}; to(s, { k: 'choose', at: now }); }

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase, c = s.trip; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  if (ph.k === 'choose') { const p = s.players[c!.who]; return here(p) ? ph.at + c!.left : Math.min(ph.at + c!.left, Math.max(ph.at, p.offAt) + T.away); }
  return ph.at + T[ph.k];
}
function allIn(s: State, now: number): boolean {
  const c = s.trip, f = s.last, ph = s.phase; if (!('at' in ph)) return false;
  switch (ph.k) {
    case 'vote': return voters(s).filter(here).every(p => own(c!.votes, p.rid));
    case 'call': return now >= ph.at + T.bot && callers(s).filter(here).every(p => own(c!.calls, p.rid)); // a moment at least, or the TV can't show it
    case 'final': return now >= ph.at + T.bot && standing(s).filter(here).every(p => own(f!.picks, p.rid));
  }
  return false;
}
/** computer players don't peek: how clever they are is how often what they believe about a statement is right */
const believes = (s: State, p: Player, t: string, truth: boolean) => (dice(p.rid, t, s.order.join()) < [0.6, 0.75, 0.9][p.level] ? truth : !truth);
function botCross(s: State, p: Player, r: number, now: number) {
  const c = s.trip!, opts = options(c), fresh = opts.filter(i => c.floes[i].st === 1), ok = (i: number) => believes(s, p, c.floes[i].t, !c.floes[i].lie), ahead = (i: number) => colOf(i) - Math.max(0, colOf(c.at));
  const mates = members(s, p.side).some(q => q !== p && here(q));
  if (!mates && canSleigh(s, p) && c.lives === 1 && c.pot >= 300 && r < 0.5) { act(s, p.rid, { k: 'sleigh' }, now); return; }
  if (atEnd(c)) { ashore(s, 'across', now); return; }
  const score = (i: number) => (ok(i) ? 10 : 0) + ahead(i) * (c.lives > 1 && r < 0.3 ? -3 : 6) + dice(i, c.n); fresh.sort((a, b) => score(b) - score(a));
  if (fresh.length && (ok(fresh[0]) || !opts.some(i => c.floes[i].st === 2))) { go(s, fresh[0], !ok(fresh[0]) || c.lives === 1, now); if (s.phase.k === 'choose') go(s, fresh[0], false, now); return; }
  const w = wayBack(c.at, c.cols, i => c.floes[i].st === 2, i => c.floes[i].st === 1 && ok(i)); if (w >= 0) { go(s, w, false, now); return; }
  if (fresh.length) { go(s, fresh[0], false, now); return; }
  const any = wayBack(c.at, c.cols, i => c.floes[i].st === 2, i => c.floes[i].st < 2); if (any >= 0) go(s, any, false, now);
}
function bots(s: State, now: number) {
  const ph = s.phase, c = s.trip, f = s.last; if (!('at' in ph)) return;
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue;
    const r = dice(p.rid, ph.at, c ? c.at : 0), late = (n: number) => now >= ph.at + n * T.bot;
    if (ph.k === 'vote' && c && !c.votes[p.rid] && voters(s).includes(p) && late(1.5 + r * 4)) act(s, p.rid, { k: 'vote', r: c.up[Math.floor(r * c.up.length)] }, now);
    // each stop of a walk takes a moment too, although the phase stays the same
    else if (ph.k === 'choose' && c!.who === p.rid && now >= Math.max(ph.at, walkAt.get(s) || 0) + (1.8 + r * 2.4) * T.bot) { const was = c!.at; botCross(s, p, r, now); if (s.trip!.at !== was) walkAt.set(s, now); }
    else if (ph.k === 'call' && c!.who !== p.rid && !own(c!.calls, p.rid) && late(1.2 + r * 3)) { const x = c!.floes[c!.pick]; act(s, p.rid, { k: 'call', i: c!.pick, on: believes(s, p, x.t, !x.lie) }, now); }
    else if (ph.k === 'advice' && c!.who === p.rid && late(3 + r * 2)) { const l = Object.keys(c!.calls), yes = l.filter(k => c!.calls[k]).length; act(s, p.rid, { k: 'step', on: yes * 2 >= l.length }, now); }
    // only a side with no people on the shore leaves the sleigh to its computers
    else if ((ph.k === 'choose' || ph.k === 'advice') && c!.who !== p.rid && late(1) && c!.lives === 1 && c!.pot >= 300 && r < 0.4 && !members(s, p.side).some(q => !q.bot && q.online) && canSleigh(s, p)) act(s, p.rid, { k: 'sleigh' }, now);
    else if (ph.k === 'final' && f!.lives[p.rid] > 0 && !own(f!.picks, p.rid) && late(3 + r * 6)) {
      const x = f!.sets[f!.row], i = x.t.findIndex((t, k) => believes(s, p, t, k === x.good)); act(s, p.rid, { k: 'pick', row: f!.row, i: i < 0 ? Math.floor(r * 3) : i }, now);
    }
  }
}
const walkAt = new WeakMap<State, number>();
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s, now)) return false;
  const ph = s.phase, c = s.trip!, f = s.last!;
  switch (ph.k) {
    case 'intro': openTrip(s, 0, now); break;
    case 'subject': if (voters(s).length) to(s, { k: 'vote', at: now }); else count(s, now); break;
    case 'vote': count(s, now); break;
    case 'picked': look(s); to(s, { k: 'choose', at: now }); break;
    case 'choose': ashore(s, here(s.players[c.who]) || now >= ph.at + c.left ? 'time' : 'away', now); break; // gone without a word: they are fetched, pot and all
    case 'call': if (c.asking) to(s, { k: 'advice', at: now }); else step(s, now); break;
    case 'advice': back(s, now); break;
    case 'step': if (c.lives <= 0) ashore(s, 'fell', now); else { look(s); back(s, now); } break;
    case 'ashore': openTrip(s, c.n + 1, now); break;
    case 'finalintro': f.picks = {}; to(s, { k: 'final', at: now }); break;
    case 'final': land(s, now); break;
    case 'finalshow': if (f.row + 1 < ROWS && standing(s).length) { f.row++; f.picks = {}; to(s, { k: 'final', at: now }); } else to(s, { k: 'over', at: now }); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, c = s.trip, f = s.last, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)];
  const out: View = {
    game: 'thinice', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: s.scores[id] || 0, sleigh: !s.sleighs[id], call: lob ? CALL : each(s, id, CALL) })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, pts: p.pts, made: p.made })),
    trip: null, last: null,
  };
  if (c && !lob) {
    const open = ph.k === 'ashore', told = ph.k === 'advice' || ph.k === 'step', ice = !['subject', 'vote', 'picked'].includes(ph.k);
    out.trip = {
      n: c.n, of: s.turns.length, side: c.side, cat: SUBJECTS[c.sub].cat, up: c.up, who: c.who, cols: c.cols, at: c.at, pot: c.pot, lives: c.lives, left: c.left, asked: c.asked, asking: c.asking, pick: c.pick,
      floes: c.floes.map(x => ({ t: open || x.st ? x.t : '', st: x.st, ...(open ? { lie: x.lie } : {}) })), opts: ice && !open ? options(c) : [], shore: ice && !open && atEnd(c),
      done: ph.k === 'vote' ? Object.keys(c.votes) : ph.k === 'call' ? Object.keys(c.calls) : [], calls: told ? c.calls : {}, got: open ? c.got : {}, why: c.why, banked: c.banked,
    };
  }
  if (f && !lob) {
    const show = ph.k === 'finalshow' || ph.k === 'over', set = f.sets[f.row], hid = ph.k === 'finalintro';
    out.last = { row: f.row, of: ROWS, worth: worth(f.row), t: hid ? [] : set.t, good: show ? set.good : -1, lives: f.lives, done: Object.keys(f.picks), picks: show ? f.picks : {}, got: show ? f.got : {}, pays: alone ? {} : { A: each(s, 'A', worth(f.row)), B: each(s, 'B', worth(f.row)) } };
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob) out.you = {
    rid: me.rid, vote: ph.k === 'vote' && voters(s).includes(me) ? c!.up : [], voted: (ph.k === 'vote' && c!.votes[me.rid]) || '', crossing: !!c && c.who === rid, calling: ph.k === 'call' && c!.who !== rid,
    call: c && own(c.calls, me.rid) ? c.calls[me.rid] : null, sleigh: canSleigh(s, me), stepping: ph.k === 'final' && f!.lives[me.rid] > 0, pick: f && own(f.picks, me.rid) ? f.picks[me.rid] : -1,
  };
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'thinice', dir: 'thinice/', title: 'Thin Ice', tagline: 'The truth will hold you. A lie will not.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Frosty McSlip', 'Skate Winslet', 'Slippy Longstocking', 'Ice Cube', 'Polar Bearnard', 'Chilly Con Carne', 'Sir Skid', 'Snow Joke'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }, { name: 'Solo', v: 'solo' }] },
    { key: 'lake', label: 'The lake', opts: [{ name: 'Short', small: '5 steps across', v: 5 }, { name: 'Long', small: '7 steps across', v: 7 }] },
    { key: 'pack', label: 'Subjects', opts: [{ name: 'Mixed', v: 'mix' }, { name: 'Easier', small: 'Good with little ones', v: 'easy' }] },
    { key: 'time', label: 'Thinking time', opts: [{ name: '60s', v: 60 }, { name: '90s', v: 90 }, { name: '2 min', v: 120 }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
