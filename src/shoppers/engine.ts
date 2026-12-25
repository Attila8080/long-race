// Window Shoppers: the rules. Guess what things cost, closest without going over. For 2 to 8, solo or on two sides. No DOM.
// A round: everyone secretly bids on one prize; the closest bid that isn't over picks one of two games and plays it for double;
// everybody plays that game at the same time on their own phone. Then the big wheel, and last of all two grand windows, each a
// bundle of prizes: bid on the first one or pass and take the second, sight unseen.
// Secrets: prices, bids, answers and choices never leave the host except through viewFor(). A side sees its own side's bids.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { SMALL, THINGS, WINDOWS, SOURCES, pounds, type Item } from './items';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pts: number; note: string; noteN: number }
export const GAMES = ['ladder', 'hilo', 'line', 'snow', 'stock'] as const;
export type GameId = typeof GAMES[number];
export const ABOUT: Record<GameId, { name: string; icon: string; line: string }> = {
  ladder: { name: 'Up the Ladder', icon: '🪜', line: 'Three little things. Every 10p you are out sends you up a rung. There are 25 rungs, then a long drop.' },
  hilo: { name: 'Higher, Lower', icon: '⏱️', line: 'One prize, one clock. Keep guessing: your phone says higher or lower until you hit it.' },
  line: { name: 'Line Them Up', icon: '📏', line: 'Four prizes. Put them in order, cheapest first.' },
  snow: { name: 'Snowball Drop', icon: '❄️', line: 'Four wrong price tags. Too high or too low? Each one you get right is another snowball to drop.' },
  stock: { name: 'Fill the Stocking', icon: '🧦', line: 'Fill your stocking from the shelf. Get as near the limit as you dare without going over.' },
};
export interface Ladder { guess: number; add: number; pos: number; fell: boolean; out: boolean }
export interface Round {
  n: number; item: Item; bids: Record<string, number>; cap: number; over: boolean; winners: string[]; picker: string; doors: GameId[];
  game: GameId | ''; items: Item[]; step: number; done: Record<string, boolean>; got: Record<string, number>;
  guess: Record<string, number>; ladder: Record<string, Ladder>;        // Up the Ladder
  tries: Record<string, number[]>; left: Record<string, number>;       // Higher, Lower
  order: Record<string, number[]>;                                     // Line Them Up, Fill the Stocking: numbers of items
  tags: number[]; calls: Record<string, string[]>; aim: Record<string, number>; paths: Record<string, number[][]>; // Snowball Drop
  limit: number;                                                       // Fill the Stocking
}
export interface Wheel { one: Record<string, number>; two: Record<string, number>; stick: Record<string, boolean>; best: string[]; got: Record<string, number> }
export interface Final { a: number; b: number; pick: Record<string, 'bid' | 'pass'>; bids: Record<string, number>; got: Record<string, number>; near: Record<string, boolean>; best: string[] }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'bid' | 'bids' | 'doors' | 'gintro' | 'play' | 'show' | 'aim' | 'drop' | 'score' | 'wheelintro' | 'spin' | 'stick' | 'respin' | 'wheelshow' | 'finalintro' | 'win1' | 'win2' | 'fbid' | 'fshow' | 'over'; at: number };
export interface State extends PartyState {
  game: 'shoppers'; players: Record<string, Player>; phase: Phase; order: string[]; used: string[]; games: GameId[]; rd: Round | null; wheel: Wheel | null; fin: Final | null;
}
export interface PubItem { n: string; d: string; e: string; f: string; p?: number; src?: string }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; help: boolean; pts: number }
export interface View {
  game: 'shoppers'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[]; done: string[];
  round: null | { n: number; of: number; item: PubItem; cap: number; over: boolean; bids: Record<string, number> | null; winners: string[]; picker: string; doors: GameId[]; game: GameId | ''; items: PubItem[]; step: number; tags: number[]; limit: number; got: Record<string, number>;
    ladder: Record<string, Ladder>; tries: Record<string, { n: number; hit: boolean; left: number }> | null; order: Record<string, number[]> | null; balls: Record<string, number> | null; paths: Record<string, number[][]> | null };
  wheel: null | { one: Record<string, number>; two: Record<string, number>; best: string[]; got: Record<string, number> };
  fin: null | { windows: { name: string; items: PubItem[]; total?: number }[]; on: Record<string, number> | null; bids: Record<string, number> | null; got: Record<string, number>; near: Record<string, boolean>; best: string[] };
  /** only on that player's own phone */
  you?: { rid: string; bid: number; mates: { name: string; bid: number }[]; choices: number[]; locked: boolean; note: string; noteN: number;
    guess: number; hist: { p: number; r: 'up' | 'down' | 'hit' }[]; order: number[]; calls: string[]; aim: number; stick: boolean | null; pick: '' | 'bid' | 'pass'; tip: { n: string; p: number } | null };
}

export const T = { sec: 1000, intro: 6000, bid: 32000, bids: 8500, doors: 14000, gintro: 7500, ladder: 25000, hilo: 45000, line: 40000, snow: 45000, stock: 50000, show: 7500, stocks: 11000, aim: 15000, drop: 9000, score: 6000, wheelintro: 6000, spin: 5200, stick: 16000, respin: 5200, wheelshow: 5500, finalintro: 6500, win1: 30000, win2: 9000, fbid: 45000, fshow: 15000, away: 5000, bot: 1000 };
export const LEVELS = ['Window shopper', 'Bargain hunter', 'Shopkeeper'];
export const RUNGS = 25, WHEEL = [100, 5, 65, 30, 85, 45, 10, 70, 35, 95, 20, 60, 40, 80, 15, 55, 90, 25, 75, 50];
export const COLS = 9, ROWS = 8, POTS = [20, 50, 10, 30, 100, 30, 10, 50, 20];
export const HILO = [100, 1000]; // whole pounds: every Higher, Lower prize is in here
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Ribbons', 'Bows'], random: ['Ribbons', 'Bows'] };
/** what this device has already been asked; main.ts plugs in the storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const total = (l: Item[]) => l.reduce((n, x) => n + x.p, 0);
function to(s: State, k: Exclude<Phase['k'], 'lobby'>, now: number) { s.phase = { k, at: now }; s.v++; for (const r of s.order) s.players[r].note = ''; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0, note: '', noteN: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'shoppers', v: 1, players: {}, settings: { teams: 'solo', rounds: 3, time: 1 }, phase: { k: 'lobby' }, order: [], used: prev ? prev.used : memory.load(), games: prev ? prev.games : shuffle(GAMES.slice()), rd: null, wheel: null, fin: null };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, help: false, ...fresh() }); }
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
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  s.order = all.map(p => p.rid); s.rd = null; s.wheel = null; s.fin = null; to(s, 'intro', now);
}

// ---------- stocking the window ----------
/** the next few things nobody here has seen lately. fits says whether one more goes with those already chosen */
function draw(s: State, pool: Item[], n: number, fits: (x: Item, l: Item[]) => boolean = () => true): Item[] {
  const id = (x: Item) => x.n + '/' + x.d, out: Item[] = [], go = (l: Item[]) => { for (const x of shuffle(l.slice())) if (out.length < n && !out.includes(x) && fits(x, out)) out.push(x); };
  go(pool.filter(x => !s.used.includes(id(x))));
  if (out.length < n) { s.used = s.used.filter(u => !pool.some(x => id(x) === u)); go(pool); }
  s.used = s.used.concat(out.map(id)); memory.save(s.used); return out;
}
function openRound(s: State, n: number, now: number) {
  const item = draw(s, THINGS, 1)[0];
  s.rd = { n, item, bids: {}, cap: 0, over: false, winners: [], picker: '', doors: [], game: '', items: [], step: 0, done: {}, got: {}, guess: {}, ladder: {}, tries: {}, left: {}, order: {}, tags: [], calls: {}, aim: {}, paths: {}, limit: 0 };
  to(s, 'bid', now);
}
/** a price tag that is clearly wrong, but not silly */
function wrongTag(p: number) { const f = Math.random() < 0.5 ? 0.5 + Math.random() * 0.25 : 1.35 + Math.random() * 0.5, step = p > 50000 ? 1000 : p > 10000 ? 500 : 100; return Math.max(100, Math.round((p * f) / step) * step - (p > 10000 ? 100 : 0)); }
function setUp(s: State, id: GameId) {
  const rd = s.rd!; rd.game = id; Object.assign(rd, { got: {}, guess: {}, order: {}, calls: {}, aim: {}, tries: {}, left: {}, paths: {} }); s.games = s.games.filter(g => g !== id).concat(id); rd.done = {}; rd.step = 0;
  if (id === 'ladder') { rd.items = draw(s, SMALL, 3); s.order.forEach(r => { rd.ladder[r] = { guess: 0, add: 0, pos: 0, fell: false, out: false }; }); }
  if (id === 'hilo') rd.items = draw(s, THINGS, 1, x => pounds(x.p) >= HILO[0] * 100 && pounds(x.p) <= HILO[1] * 100);
  if (id === 'line') rd.items = draw(s, THINGS, 4, (x, l) => l.every(y => Math.max(x.p, y.p) / Math.min(x.p, y.p) > 1.3));
  if (id === 'snow') { rd.items = draw(s, THINGS, 4); rd.tags = rd.items.map(x => wrongTag(x.p)); }
  if (id === 'stock') { rd.items = draw(s, SMALL, 8); rd.limit = Math.max(300, Math.round((total(rd.items) * (0.42 + Math.random() * 0.16)) / 100) * 100); }
}

// ---------- the bid ----------
function settleBids(s: State, now: number) {
  const rd = s.rd!, p = pounds(rd.item.p), list = Object.keys(rd.bids), ok = list.filter(r => rd.bids[r] <= p);
  rd.over = list.length > 0 && !ok.length; rd.winners = [];
  if (rd.over && !rd.cap) { to(s, 'bids', now); return; } // everybody is over: bid again, below the lowest
  const best = ok.length ? Math.max(...ok.map(r => rd.bids[r])) : 0;
  if (ok.length) {
    const ranks = ok.map(r => rd.bids[r]).filter((x, i, l) => l.indexOf(x) === i).sort((a, b) => b - a);
    ok.forEach(r => { rd.got[r] = [100, 50, 25][ranks.indexOf(rd.bids[r])] || 0; if (rd.bids[r] === p) rd.got[r] += 100; });
    rd.winners = ok.filter(r => rd.bids[r] === best);
  } else if (list.length) { const low = Math.min(...list.map(r => rd.bids[r])); rd.winners = list.filter(r => rd.bids[r] === low); }
  const from = rd.winners.length ? rd.winners : table(s).filter(here).map(q => q.rid); rd.picker = (from.length ? from : s.order)[Math.floor(Math.random() * (from.length || s.order.length))];
  fair(s, rd.got); rd.doors = s.games.slice(0, 2); to(s, 'bids', now);
}
/** a side's score is what its people earned, so every prize pays more a head on the smaller side when sides are uneven */
function fair(s: State, got: Record<string, number>) { if (!solo(s)) Object.keys(got).forEach(r => { const mine = table(s).filter(p => p.side === s.players[r].side).length; got[r] = perHead(got[r], mine, s.order.length - mine); }); }
/** points land when the TV has finished showing how they were won */
function pay(s: State, got: Record<string, number>) { Object.keys(got).forEach(r => { s.players[r].pts += got[r]; }); }
const prize = (rd: Round, r: string, n: number) => { rd.got[r] = Math.round(n) * (r === rd.picker ? 2 : 1); };

// ---------- the five games ----------
const near = (p: Player, guess: number, price: number) => (p.help ? Math.abs(guess - price) <= price * 0.05 : guess === price);
function settleGame(s: State, now: number) {
  const rd = s.rd!; rd.got = {};
  if (rd.game === 'ladder') {
    const price = rd.items[rd.step].p;
    s.order.forEach(r => {
      const l = rd.ladder[r]; if (l.fell) { l.out = true; return; }
      l.guess = rd.guess[r] || 0; l.add = l.guess ? Math.ceil(Math.abs(l.guess - price) / 10) : 12; l.pos += l.add; // no guess costs a dozen rungs
      if (l.pos > RUNGS) { l.fell = true; prize(rd, r, rd.step * 25); }
    });
    if (rd.step === 2) s.order.forEach(r => { const l = rd.ladder[r]; if (!l.fell) prize(rd, r, 100 + (RUNGS - l.pos) * 4); });
  }
  if (rd.game === 'hilo') s.order.forEach(r => { const t = rd.tries[r] || []; if (own(rd.left, r)) prize(rd, r, 100 + 100 * rd.left[r]); else if (t.length) { const p = pounds(rd.items[0].p), off = Math.min(...t.map(x => Math.abs(x - p))) / p; prize(rd, r, off < 0.05 ? 50 : off < 0.15 ? 25 : 0); } });
  if (rd.game === 'line') s.order.forEach(r => { prize(rd, r, [0, 50, 100, 100, 200][inPlace(rd, r).length]); });
  if (rd.game === 'stock') s.order.forEach(r => { const sum = (rd.order[r] || []).reduce((n, i) => n + rd.items[i].p, 0); prize(rd, r, sum > rd.limit ? 0 : 200 * Math.max(0, 1 - ((rd.limit - sum) / rd.limit) * 1.5)); });
  fair(s, rd.got); to(s, 'show', now);
}
const sorted = (rd: Round) => rd.items.map((_, i) => i).sort((a, b) => rd.items[a].p - rd.items[b].p);
/** which places in someone's line-up hold the right prize */
function inPlace(rd: Round, r: string) { const right = sorted(rd); return (rd.order[r] || []).map((x, i) => (x === right[i] ? i : -1)).filter(i => i >= 0); }
const balls = (rd: Round, r: string) => 1 + rd.items.filter((x, i) => (rd.calls[r] || [])[i] === (pounds(x.p) > rd.tags[i] ? 'up' : 'down')).length;
/** each row of pegs knocks a snowball half a column left or right; at the edges it bounces back in */
function dropAll(s: State, now: number) {
  const rd = s.rd!; rd.got = {};
  s.order.forEach(r => {
    const from = (own(rd.aim, r) ? rd.aim[r] : 4) * 2; let sum = 0;
    rd.paths[r] = Array.from({ length: balls(rd, r) }, () => { let x = from; const path = [x]; for (let i = 0; i < ROWS; i++) { x += x <= 0 ? 1 : x >= (COLS - 1) * 2 ? -1 : Math.random() < 0.5 ? 1 : -1; path.push(x); } sum += POTS[x / 2]; return path; });
    prize(rd, r, sum);
  });
  fair(s, rd.got); to(s, 'drop', now);
}
const active = (s: State) => table(s).filter(p => s.rd!.game !== 'ladder' || !s.rd!.ladder[p.rid].fell);

// ---------- the wheel ----------
const spinOne = () => WHEEL[Math.floor(Math.random() * WHEEL.length)];
export const wheelSum = (w: { one: Record<string, number>; two: Record<string, number> }, r: string) => w.one[r] + (w.two[r] || 0);
function settleWheel(s: State, now: number) {
  const w = s.wheel!, ok = s.order.filter(r => wheelSum(w, r) <= 100), top = Math.max(0, ...ok.map(r => wheelSum(w, r))); w.best = ok.filter(r => wheelSum(w, r) === top);
  ok.forEach(r => { const n = wheelSum(w, r); w.got[r] = n + (n === 100 ? 100 : 0) + (n === top ? 50 : 0); }); fair(s, w.got); to(s, 'wheelshow', now);
}

// ---------- the grand windows ----------
const windowOf = (s: State, r: string) => (s.fin!.pick[r] === 'pass' ? s.fin!.b : s.fin!.a);
function settleFinal(s: State, now: number) {
  const f = s.fin!;
  for (const w of [f.a, f.b]) {
    const price = pounds(total(WINDOWS[w].items)), ok = s.order.filter(r => windowOf(s, r) === w && own(f.bids, r) && f.bids[r] <= price), top = Math.max(0, ...ok.map(r => f.bids[r]));
    ok.forEach(r => { const off = (price - f.bids[r]) / price; f.near[r] = off <= 0.03; f.got[r] = Math.round(400 * Math.max(0, 1 - off * 1.5)) + (f.bids[r] === top ? 150 : 0) + (f.near[r] ? 250 : 0); if (f.bids[r] === top) f.best.push(r); });
  }
  fair(s, f.got); to(s, 'fshow', now);
}

// ---------- what phones send ----------
const cash = (x: unknown, max = 99999900) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n > 0 && n <= max ? n : 0; };
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], k = s.phase.k, rd = s.rd, f = s.fin;
  switch (a.k) {
    case 'icon': if (k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid)) return;
  if (a.k === 'bid') {
    const n = cash(a.p); if (!n) return;
    if (k === 'bid' && rd) { if (rd.cap && pounds(n) >= rd.cap) { tell(s, p, 'It has to be lower than the lowest bid.'); return; } rd.bids[rid] = Math.max(100, pounds(n)); p.note = ''; s.v++; }
    else if (k === 'fbid' && f) { f.bids[rid] = Math.max(100, pounds(n)); s.v++; }
    else if (k === 'play' && rd && rd.game === 'ladder' && !rd.ladder[rid].fell) { rd.guess[rid] = n; rd.done[rid] = true; s.v++; }
    else if (k === 'play' && rd && rd.game === 'hilo' && !own(rd.left, rid)) {
      const g = pounds(n), l = (rd.tries[rid] = rd.tries[rid] || []); if (l.includes(g) || l.length > 60) return; l.push(g); s.v++;
      if (near(p, g, pounds(rd.items[0].p))) { const all = playTime(s); rd.left[rid] = Math.max(0, Math.min(1, ((s.phase as any).at + all - now) / all)); rd.done[rid] = true; }
    }
    return;
  }
  if (a.k === 'door') { if (k === 'doors' && rd && rid === rd.picker && rd.doors.includes(a.g)) { setUp(s, a.g); to(s, 'gintro', now); } return; }
  if (a.k === 'order') { // Line Them Up and Fill the Stocking: every tap arrives, so running out of time still counts what is there
    if (k !== 'play' || !rd || (rd.game !== 'line' && rd.game !== 'stock') || rd.done[rid] || !Array.isArray(a.l)) return;
    const l = a.l.map(Number).filter((x: number, i: number, m: number[]) => Number.isInteger(x) && x >= 0 && x < rd.items.length && m.indexOf(x) === i);
    rd.order[rid] = l; if (a.done && (rd.game === 'stock' || l.length === 4)) rd.done[rid] = true; s.v++; return;
  }
  if (a.k === 'call') { if (k === 'play' && rd && rd.game === 'snow' && rd.items[a.i] && (a.w === 'up' || a.w === 'down')) { const c = (rd.calls[rid] = rd.calls[rid] || ['', '', '', '']); c[Number(a.i)] = a.w; if (c.every(Boolean)) rd.done[rid] = true; s.v++; } return; }
  if (a.k === 'aim') { const c = Number(a.c); if (k === 'aim' && rd && Number.isInteger(c) && c >= 0 && c < COLS) { rd.aim[rid] = c; s.v++; } return; }
  if (a.k === 'stick') { if (k === 'stick') { s.wheel!.stick[rid] = !!a.on; s.v++; } return; }
  if (a.k === 'pick') { if (k === 'win1' && f && (a.w === 'bid' || a.w === 'pass')) { f.pick[rid] = a.w; s.v++; } return; }
}

// ---------- the clock ----------
const pace = (s: State) => Number(s.settings.time) || 1;
const playTime = (s: State) => T[s.rd!.game as GameId] * pace(s);
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  switch (ph.k) {
    case 'play': return ph.at + playTime(s);
    case 'show': return ph.at + (s.rd!.game === 'stock' ? T.stocks : T.show);
    case 'doors': { const p = s.players[s.rd!.picker]; return here(p) ? ph.at + T.doors : ph.at + T.away; }
    case 'bid': case 'aim': case 'stick': case 'win1': case 'fbid': return ph.at + T[ph.k] * pace(s);
    default: return ph.at + T[ph.k];
  }
}
/** who has answered, for the ticks on the TV */
function doneList(s: State): string[] {
  const rd = s.rd, f = s.fin;
  switch (s.phase.k) {
    case 'bid': return Object.keys(rd!.bids); case 'play': return Object.keys(rd!.done); case 'aim': return Object.keys(rd!.aim);
    case 'stick': return Object.keys(s.wheel!.stick); case 'win1': return Object.keys(f!.pick); case 'fbid': return Object.keys(f!.bids);
  }
  return [];
}
const asked = (s: State) => (s.phase.k === 'play' ? active(s) : s.phase.k === 'stick' ? table(s).filter(p => s.wheel!.one[p.rid] < 100) : table(s));
const WAITS = ['bid', 'play', 'aim', 'stick', 'win1', 'fbid'];
/** a computer player's idea of a price: the true one, blurred. The cleverer it is, the sharper it sees */
function hunch(p: Player, price: number, salt: string | number) { const r = (dice(p.rid, salt, 1) + dice(p.rid, salt, 2) + dice(p.rid, salt, 3) - 1.5) / 0.5; return price * Math.exp(r * [0.42, 0.26, 0.13][p.level]); }
function bots(s: State, now: number) {
  const ph = s.phase, rd = s.rd; if (!('at' in ph)) return; const done = doneList(s);
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue; const r = dice(p.rid, ph.at), late = (ms: number) => now >= ph.at + ms * T.bot / 1000, id = p.rid;
    if (ph.k === 'doors' && id === rd!.picker && late(3000 + r * 2500)) { act(s, id, { k: 'door', g: rd!.doors[r < 0.5 ? 0 : 1] }, now); continue; }
    if (ph.k === 'play' && rd!.game === 'hilo') {
      if (own(rd!.left, id)) continue; const l = rd!.tries[id] || [], pr = pounds(rd!.items[0].p); if (!late(4000 + r * 2000 + l.length * (6200 - p.level * 1300))) continue;
      const lo = Math.max(HILO[0] * 100, ...l.filter(x => x < pr).map(x => x + 100)), hi = Math.min(HILO[1] * 100, ...l.filter(x => x > pr).map(x => x - 100));
      act(s, id, { k: 'bid', p: l.length ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, hunch(p, pr, ph.at))) }, now); continue;
    }
    if (!WAITS.includes(ph.k) || done.includes(id) || !asked(s).includes(p) || !late(3500 + r * 9000)) continue;
    if (ph.k === 'bid') { const g = hunch(p, pounds(rd!.item.p) * 0.93, rd!.item.n + rd!.cap); act(s, id, { k: 'bid', p: rd!.cap ? Math.min(g, rd!.cap * (0.6 + r * 0.35), rd!.cap - 100) : g }, now); if (!own(rd!.bids, id)) act(s, id, { k: 'bid', p: 100 }, now); }
    else if (ph.k === 'fbid') act(s, id, { k: 'bid', p: hunch(p, total(WINDOWS[windowOf(s, id)].items) * 0.9, 'fin') }, now);
    else if (ph.k === 'win1') act(s, id, { k: 'pick', w: r < 0.55 ? 'bid' : 'pass' }, now);
    else if (ph.k === 'aim') act(s, id, { k: 'aim', c: Math.floor(1 + r * 7) }, now);
    else if (ph.k === 'stick') act(s, id, { k: 'stick', on: s.wheel!.one[id] >= 50 + r * 25 }, now);
    else {
      const see = rd!.items.map((x, i) => hunch(p, x.p, x.n + i));
      if (rd!.game === 'ladder') act(s, id, { k: 'bid', p: Math.max(5, Math.round(see[rd!.step] / 5) * 5) }, now);
      if (rd!.game === 'line') act(s, id, { k: 'order', l: see.map((_, i) => i).sort((a, b) => see[a] - see[b]), done: true }, now);
      if (rd!.game === 'snow') see.forEach((x, i) => act(s, id, { k: 'call', i, w: x > rd!.tags[i] ? 'up' : 'down' }, now));
      if (rd!.game === 'stock') { let left = rd!.limit * 0.96; const l: number[] = []; see.map((_, i) => i).sort((a, b) => dice(id, a, ph.at) - dice(id, b, ph.at)).forEach(i => { if (see[i] <= left) { l.push(i); left -= see[i]; } }); act(s, id, { k: 'order', l, done: true }, now); }
    }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  const ph = s.phase; if (now < due) { if (!WAITS.includes(ph.k)) return false; const d = doneList(s), l = asked(s).filter(here); if (!asked(s).length) { /* nobody has anything to do */ } else if (!l.length || !l.every(p => d.includes(p.rid))) return false; }
  const rd = s.rd!, f = s.fin!, w = s.wheel!;
  switch (ph.k) {
    case 'intro': openRound(s, 0, now); break;
    case 'bid': settleBids(s, now); break;
    case 'bids': if (rd.over && !rd.cap) { rd.cap = Math.min(...Object.keys(rd.bids).map(r => rd.bids[r])); if (rd.cap <= 100) { settleBids(s, now); break; } rd.bids = {}; to(s, 'bid', now); } else { pay(s, rd.got); rd.got = {}; to(s, 'doors', now); } break;
    case 'doors': setUp(s, rd.doors[Math.floor(Math.random() * 2)]); to(s, 'gintro', now); break;
    case 'gintro': to(s, 'play', now); break;
    case 'play': settleGame(s, now); break;
    case 'show':
      pay(s, rd.got);
      if (rd.game === 'ladder' && rd.step < 2 && s.order.some(r => !rd.ladder[r].fell)) { rd.step++; rd.guess = {}; rd.done = {}; to(s, 'play', now); }
      else if (rd.game === 'snow') to(s, 'aim', now); else to(s, 'score', now);
      break;
    case 'aim': dropAll(s, now); break;
    case 'drop': pay(s, rd.got); to(s, 'score', now); break;
    case 'score': if (rd.n + 1 < Number(s.settings.rounds)) openRound(s, rd.n + 1, now); else to(s, 'wheelintro', now); break;
    case 'wheelintro': s.wheel = { one: {}, two: {}, stick: {}, best: [], got: {} }; s.order.forEach(r => { s.wheel!.one[r] = spinOne(); }); to(s, 'spin', now); break;
    case 'spin': to(s, 'stick', now); break;
    case 'stick': s.order.forEach(r => { const stay = w.one[r] === 100 || (own(w.stick, r) ? w.stick[r] : w.one[r] >= 60); if (!stay) w.two[r] = spinOne(); }); if (Object.keys(w.two).length) to(s, 'respin', now); else settleWheel(s, now); break;
    case 'respin': settleWheel(s, now); break;
    case 'wheelshow': pay(s, w.got); to(s, 'finalintro', now); break;
    case 'finalintro': { const l = draw(s, WINDOWS.map(x => ({ n: x.name, d: '', e: '', p: 0, s: '', f: '' })), 2).map(x => WINDOWS.findIndex(y => y.name === x.n)); s.fin = { a: l[0], b: l[1], pick: {}, bids: {}, got: {}, near: {}, best: [] }; to(s, 'win1', now); break; }
    case 'win1': s.order.forEach(r => { if (!own(f.pick, r)) f.pick[r] = 'bid'; }); to(s, s.order.some(r => f.pick[r] === 'pass') ? 'win2' : 'fbid', now); break;
    case 'win2': to(s, 'fbid', now); break;
    case 'fbid': settleFinal(s, now); break;
    case 'fshow': pay(s, f.got); to(s, 'over', now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
const nice = (n: number, small: boolean) => { if (small) return Math.max(5, Math.round(n / 5) * 5); const st = n > 1000000 ? 10000 : n > 200000 ? 5000 : n > 50000 ? 1000 : n > 10000 ? 500 : 100; return Math.max(100, Math.round(n / st) * st); };
/** "Give me choices": four prices, one of them close and not over, in order. Which one is up to the dice */
function choices(p: Player, price: number, small: boolean, cap = 0): number[] { const at = Math.floor(dice(p.rid, price, 'at') * 4), l = [0, 1, 2, 3].map(i => nice(price * 0.95 * Math.pow(1.5, i - at), small)).filter((x, i, m) => m.indexOf(x) === i && (!cap || x < cap)); return l.length ? l : [100]; }
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, k = ph.k, lob = k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), rd = s.rd, f = s.fin, w = s.wheel, names = TEAMS[String(s.settings.teams)];
  const pub = (x: Item, open: boolean): PubItem => (open ? { n: x.n, d: x.d, e: x.e, f: x.f, p: x.p, src: `${SOURCES[x.s].name}, ${SOURCES[x.s].when}` } : { n: x.n, d: x.d, e: x.e, f: x.f });
  const wheely = ['wheelintro', 'spin', 'stick', 'respin', 'wheelshow'].includes(k), last = ['finalintro', 'win1', 'win2', 'fbid', 'fshow', 'over'].includes(k);
  const sum = (id: string) => (lob ? 0 : table(s).reduce((n, p) => n + (p.side === id ? p.pts : 0), 0));
  const out: View = {
    game: 'shoppers', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone, sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: sum(id) })), done: lob ? [] : doneList(s),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, help: p.help, pts: p.pts })), round: null, wheel: null, fin: null,
  };
  if (rd && !lob && !wheely && !last) {
    const told = k === 'bids', known = !(k === 'bid' || (told && rd.over && !rd.cap)), show = k === 'show' || k === 'aim' || k === 'drop' || k === 'score';
    out.round = {
      n: rd.n, of: Number(s.settings.rounds), item: pub(rd.item, known), cap: rd.cap, over: told && rd.over, bids: told ? rd.bids : null, winners: known ? rd.winners : [], picker: k === 'bid' || told ? '' : rd.picker, doors: k === 'doors' ? rd.doors : [], game: rd.game, step: rd.step, tags: rd.tags, limit: rd.limit, got: told || show ? rd.got : {},
      items: k === 'gintro' ? [] : rd.items.map((x, i) => pub(x, show && (rd.game !== 'ladder' || i <= rd.step) || (rd.game === 'ladder' && i < rd.step))).filter((_, i) => rd.game !== 'ladder' || i <= rd.step),
      ladder: rd.ladder, order: show ? rd.order : null, balls: show && rd.game === 'snow' ? Object.fromEntries(s.order.map(r => [r, balls(rd, r)])) : null, paths: k === 'drop' ? rd.paths : null,
      tries: rd.game === 'hilo' && (k === 'play' || show) ? Object.fromEntries(s.order.map(r => [r, { n: (rd.tries[r] || []).length, hit: own(rd.left, r), left: rd.left[r] || 0 }])) : null,
    };
  }
  if (w && k !== 'wheelintro' && wheely) out.wheel = { one: w.one, two: w.two, best: w.best, got: k === 'wheelshow' ? w.got : {} };
  if (f && last && k !== 'finalintro') {
    const open = k === 'fshow' || k === 'over', on = k === 'win1' ? null : Object.fromEntries(s.order.map(r => [r, f.pick[r] === 'pass' ? 1 : 0]));
    out.fin = { windows: [f.a, f.b].slice(0, k === 'win1' || (k === 'fbid' && !s.order.some(r => f.pick[r] === 'pass')) ? 1 : 2).map(x => ({ name: WINDOWS[x].name, items: WINDOWS[x].items.map(y => pub(y, open)), ...(open ? { total: total(WINDOWS[x].items) } : {}) })), on, bids: open ? f.bids : null, got: open ? f.got : {}, near: open ? f.near : {}, best: open ? f.best : [] };
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob) {
    const r = me.rid, bids = k === 'bid' ? rd!.bids : k === 'fbid' ? f!.bids : {}, helped = me.help && !bids[r], pr = rd && rd.game === 'hilo' && rd.items[0] ? pounds(rd.items[0].p) : 0;
    const mine = f && f.pick[r] ? WINDOWS[windowOf(s, r)].items : null;
    out.you = {
      rid: r, bid: bids[r] || 0, note: me.note, noteN: me.noteN, locked: out.done.includes(r),
      mates: alone || !(k === 'bid' || k === 'fbid') ? [] : table(s).filter(p => p !== me && p.side === me.side && bids[p.rid] && (k === 'bid' || windowOf(s, p.rid) === windowOf(s, r))).map(p => ({ name: p.name, bid: bids[p.rid] })),
      choices: !helped ? [] : k === 'bid' ? choices(me, pounds(rd!.item.p), false, rd!.cap) : k === 'fbid' ? choices(me, total(mine!), false) : k === 'play' && rd!.game === 'ladder' && !rd!.guess[r] ? choices(me, rd!.items[rd!.step].p, true) : [],
      guess: k === 'play' && rd ? rd.guess[r] || 0 : 0, hist: k === 'play' && pr ? (rd!.tries[r] || []).map(p => ({ p, r: near(me, p, pr) ? 'hit' as const : p < pr ? 'up' as const : 'down' as const })) : [],
      order: rd && k === 'play' ? rd.order[r] || [] : [], calls: rd && k === 'play' ? rd.calls[r] || [] : [], aim: rd && k === 'aim' && own(rd.aim, r) ? rd.aim[r] : -1,
      stick: w && k === 'stick' && own(w.stick, r) ? w.stick[r] : null, pick: f && last && f.pick[r] || '',
      tip: w && w.best.includes(r) && mine && (k === 'fbid' || k === 'win2') ? { n: mine[0].n, p: mine[0].p } : null,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'shoppers', dir: 'shoppers/', title: 'Window Shoppers', tagline: 'Guess the price. Just don\'t go over.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Penny Pincher', 'Bill Shock', 'Rich Tea', 'Tilly Receipt', 'Noah Refunds', 'Mark Down', 'Cher Topping', 'Bob Cratchit'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'rounds', label: 'Rounds, then the wheel', opts: [{ name: '2', v: 2 }, { name: '3', v: 3 }, { name: '5', v: 5 }] },
    { key: 'time', label: 'Time to think', opts: [{ name: 'Brisk', v: 0.75 }, { name: 'Normal', v: 1 }, { name: 'Unhurried', v: 1.6 }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
