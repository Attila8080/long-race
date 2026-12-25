// Tinsel Town: the rules. A property-trading game for 2 to 8 in the spirit of the classic board games. No DOM.
// Throw the dice, buy where you land or let everyone bid in secret, plant trees to push the rent up, and trade by phone at any time.
// It ends on the clock: one last round, then everything is counted. Nobody is ever knocked out of a timed game; a helping hand starts them again.
// Secrets: how many coins people have, their bids, their offers and the colour they wish for leave the host only through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { SQUARES, QUARTERS, STOPS, DEEDS, FARES, CRACKERS, N, SNOW, WAGE, STAR, type Card } from './town';

/** o: whose it is, s: their side, t: trees on it (4 is the star) */
export interface Deed { o: string; s: string; t: number }
export type Deeds = Record<number, Deed>;
export interface Player extends Seat { icon: number; picks: Record<string, string>; side: string; cash: number; at: number; stuck: number; shovels: number; wish: number; busts: number; /** the town's guest after going broke: no rent until they next reach Home */ guest: boolean; out: boolean; idle: number; note: string; noteN: number }
/** coins: what the one offering adds, or asks for when it's below nothing */
export interface Offer { id: number; from: string; to: string; give: number[]; get: number[]; coins: number; at: number }
export type What = 'bought' | 'rent' | 'home' | 'bill' | 'coins' | 'each' | 'kitty' | 'visit' | 'own' | 'friend' | 'guest' | 'slide' | 'still' | 'dug' | 'shovel' | 'tree' | 'nothing' | 'unsold';
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'last' | 'count' | 'over'; at: number }
  | { k: 'turn'; at: number; by: string; again: boolean }
  /** d: the dice, or none when a cracker sent them. steps can be below nothing */
  | { k: 'move'; at: number; by: string; d: [number, number] | null; from: number; steps: number; wage: boolean }
  | { k: 'buy' | 'auction'; at: number; by: string; sq: number }
  | { k: 'sold'; at: number; by: string; sq: number; n: number; bids: { rid: string; n: number }[] }
  | { k: 'card'; at: number; by: string; c: number }
  /** something happened to by: n coins, to or from who */
  | { k: 'note'; at: number; by: string; what: What; sq: number; n: number; who: string }
  | { k: 'debt'; at: number; by: string; owe: number; to: string }
  | { k: 'broke'; at: number; by: string; to: string; n: number; out: boolean };
export interface News { n: number; k: 'trade' | 'tree' | 'star' | 'sell'; rid: string; t: string; sq: number }
export interface State extends PartyState {
  game: 'tinsel'; players: Record<string, Player>; phase: Phase; order: string[]; turn: number; round: number; deeds: Deeds; pot: number;
  deck: number[]; bids: Record<string, number>; offers: Offer[]; offerN: number; news: News[]; newsN: number; asked: Record<string, number>;
  /** doubles in a row, whether this throw earns another, and what the last throw came to */
  doubles: number; again: boolean; played: number; tick: number; last: boolean;
}
export interface Final { cash: number; deeds: number; trees: number; wish: number; wishN: number; /** the colour they wished for, told only now */ colour: number; total: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; at: number; stuck: boolean; guest: boolean; out: boolean; final: Final | null }
export interface View {
  game: 'tinsel'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; total: number }[]; players: PubPlayer[]; deeds: Deeds; pot: number; round: number;
  /** minutes still to play, or -1 when it goes on to the end */
  mins: number; last: boolean; news: News[]; /** who has put a bid in */ bidders: string[];
  you?: { rid: string; cash: number; shovels: number; wish: number; bid: number; worth: number; offers: Offer[]; note: string; noteN: number; raise: number };
}

export const T = { sec: 1000, intro: 9000, last: 5000, dice: 1700, step: 230, settle: 500, sold: 4600, card: 7500, note: 2800, quick: 1700, debt: 45000, broke: 6500, count: 6000, each: 1500, away: 6000, idle: 9000, offer: 90000, bot: 1000 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const START = 1000, HAND = 300, DIG = 50, WISH = 150;
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** minutes of play, and deeds dealt out at the start so a short game gets going at once */
export const LENGTH: Record<string, { mins: number; deal: number }> = { short: { mins: 20, deal: 2 }, normal: { mins: 40, deal: 1 }, long: { mins: 60, deal: 0 }, end: { mins: 0, deal: 0 } };
const FACES = 12;

const roll = () => 1 + Math.floor(Math.random() * 6);
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
function to(s: State, p: Phase) { s.phase = p; s.v++; }
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }
function news(s: State, k: News['k'], rid: string, t: string, sq = -1) { s.news.push({ n: ++s.newsN, k, rid, t, sq }); if (s.news.length > 4) s.news.shift(); s.v++; }

// ---------- what things cost and pay. These need only the deeds, so phones and the TV work them out the same way ----------
const same = (d: Deeds, l: number[], side: string) => l.filter(i => d[i] && d[i].s === side).length;
/** how much of a street's colour its owner's side has: 1 to 3 */
export const share = (d: Deeds, sq: number) => (d[sq] && SQUARES[sq].g >= 0 ? same(d, QUARTERS[SQUARES[sq].g].squares, d[sq].s) : 0);
/** the most trees a street can have now: one with two of a colour, up to the star with all three */
export const cap = (d: Deeds, sq: number) => { const n = share(d, sq); return n >= 3 ? STAR : n === 2 ? 1 : 0; };
export function rent(d: Deeds, sq: number): number {
  const x = d[sq], q = SQUARES[sq]; if (!x) return 0; if (q.k === 'stop') return FARES[same(d, STOPS, x.s)];
  const r = QUARTERS[q.g].rent[x.t]; return x.t === 0 && share(d, sq) >= 3 ? r * 2 : r;
}
export const treeCost = (sq: number) => (SQUARES[sq].g < 0 ? 0 : QUARTERS[SQUARES[sq].g].tree);
/** the town buys things back at half price */
export const deedBack = (d: Deeds, sq: number) => SQUARES[sq].price / 2 + d[sq].t * (treeCost(sq) / 2);
export const mine = (d: Deeds, rid: string) => DEEDS.filter(i => d[i] && d[i].o === rid);
export const treesWord = (t: number) => (t === STAR ? 'a star' : t === 1 ? '1 tree' : `${t} trees`);
function tally(s: State, p: Player): Final {
  const l = mine(s.deeds, p.rid), deeds = l.reduce((a, i) => a + SQUARES[i].price, 0), trees = l.reduce((a, i) => a + s.deeds[i].t * treeCost(i), 0), wishN = l.filter(i => SQUARES[i].g === p.wish).length;
  return { cash: p.cash, deeds, trees, wish: wishN * WISH, wishN, colour: p.wish, total: p.cash + deeds + trees + wishN * WISH };
}
const raiseable = (s: State, p: Player) => p.cash + mine(s.deeds, p.rid).reduce((a, i) => a + deedBack(s.deeds, i), 0);

// ---------- the lobby ----------
const fresh = () => ({ side: '', cash: 0, at: 0, stuck: 0, shovels: 0, wish: 0, busts: 0, guest: false, out: false, idle: 0, note: '', noteN: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'tinsel', v: 1, players: {}, settings: { teams: 'solo', size: 'normal', time: 30 }, phase: { k: 'lobby' }, order: [], turn: 0, round: 0, deeds: {}, pot: 0, deck: [], bids: {}, offers: [], offerN: 0, news: [], newsN: 0, asked: {}, doubles: 0, again: false, played: 0, tick: 0, last: false };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < FACES; i++) if (!used.includes((from + i) % FACES)) return (from + i) % FACES; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, Math.floor(Math.random() * FACES), rid), picks: {}, ...fresh() }); }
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
/** more a head on the smaller side, so that both sides start with the same */
const each = (s: State, p: Player, n: number) => { if (solo(s)) return n; const m = table(s).filter(q => q.side === p.side).length; return perHead(n, m, s.order.length - m, 10); };
const length = (s: State) => LENGTH[String(s.settings.size)] || LENGTH.normal;
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  // the sides take turns to throw, as far as the numbers allow
  if (!solo(s)) { const a = all.filter(p => p.side === 'A'), b = all.filter(p => p.side === 'B'), l: Player[] = []; while (a.length || b.length) { if (a.length >= b.length) l.push(a.shift()!); else l.push(b.shift()!); } s.order = l.map(p => p.rid); } else s.order = all.map(p => p.rid);
  s.turn = -1; s.round = 1; s.deeds = {}; s.pot = 0; s.deck = []; s.bids = {}; s.offers = []; s.news = []; s.asked = {}; s.doubles = 0; s.again = false; s.played = 0; s.tick = now; s.last = false; s.phase = { k: 'intro', at: now };
  const wishes = shuffle(QUARTERS.map((_, i) => i)); all.forEach((p, i) => { p.wish = wishes[i % wishes.length]; p.cash = each(s, p, START); });
  const pack = shuffle(DEEDS.slice()); for (let n = 0; n < length(s).deal; n++) all.forEach(p => { const i = pack.pop(); if (i !== undefined) s.deeds[i] = { o: p.rid, s: p.side, t: 0 }; });
  to(s, { k: 'intro', at: now });
}

// ---------- whose go it is ----------
const alive = (s: State) => table(s).filter(p => !p.out);
function next(s: State, now: number) {
  s.doubles = 0; s.again = false;
  if (new Set(alive(s).map(p => p.side)).size < 2) { to(s, { k: 'count', at: now }); return; }
  let i = s.turn, wrapped = false; do { i++; if (i >= s.order.length) { i = 0; wrapped = true; } } while (s.players[s.order[i]].out);
  const mins = length(s).mins;
  if (wrapped && s.turn >= 0) {
    if (s.last || s.played > 4 * 3600 * T.sec) { to(s, { k: 'count', at: now }); return; }
    s.round++; if (mins && s.played >= mins * 60 * T.sec) { s.last = true; s.turn = -1; to(s, { k: 'last', at: now }); return; }
  }
  s.turn = i; to(s, { k: 'turn', at: now, by: s.order[i], again: false });
}
/** this throw is finished: the same player again after a double, or the next one */
function done(s: State, by: string, now: number) { const p = s.players[by]; if (s.again && !p.stuck && !p.out) { s.again = false; to(s, { k: 'turn', at: now, by, again: true }); } else next(s, now); }
function note(s: State, by: string, what: What, now: number, n = 0, sq = -1, who = '') { to(s, { k: 'note', at: now, by, what, sq, n, who }); }

// ---------- throwing and moving ----------
function go(s: State, p: Player, steps: number, d: [number, number] | null, now: number) { to(s, { k: 'move', at: now, by: p.rid, d, from: p.at, steps, wage: steps > 0 && p.at + steps >= N }); }
function snowIn(s: State, p: Player) { p.at = SNOW; p.stuck = 1; s.again = false; }
function throwDice(s: State, p: Player, now: number, d: [number, number] = [roll(), roll()]) {
  const dbl = d[0] === d[1]; s.again = false;
  if (p.stuck) {
    if (dbl) { p.stuck = 0; go(s, p, d[0] + d[1], d, now); return; }
    if (p.stuck < 2) { p.stuck++; to(s, { k: 'move', at: now, by: p.rid, d, from: p.at, steps: 0, wage: false }); return; }
    p.stuck = 0; const n = Math.min(DIG, p.cash); p.cash -= n; s.pot += n; go(s, p, d[0] + d[1], d, now); return; // the second miss: the town digs you out, and charges for it
  }
  if (dbl) { s.doubles++; s.again = s.doubles < 3; } go(s, p, d[0] + d[1], d, now);
}
function arrive(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'move') return; const p = s.players[ph.by];
  if (!ph.steps) { note(s, p.rid, 'still', now, 0, SNOW); return; }
  if (ph.d && s.doubles >= 3) { s.doubles = 0; snowIn(s, p); note(s, p.rid, 'slide', now, 3, SNOW); return; }
  if (ph.wage) { p.cash += each(s, p, WAGE); p.guest = false; } p.at = (((ph.from + ph.steps) % N) + N) % N;
  const sq = p.at, x = SQUARES[sq], d = s.deeds[sq];
  switch (x.k) {
    case 'home': note(s, p.rid, 'home', now, each(s, p, WAGE), sq); return;
    case 'snow': note(s, p.rid, 'visit', now, 0, sq); return;
    case 'slide': snowIn(s, p); note(s, p.rid, 'slide', now, 0, SNOW); return;
    case 'fire': { const n = s.pot; p.cash += n; s.pot = 0; note(s, p.rid, 'kitty', now, n, sq); return; }
    case 'bill': pay(s, p, x.price, '', 'bill', now); return;
    case 'cracker': if (!s.deck.length) s.deck = shuffle(CRACKERS.map((_, i) => i)); to(s, { k: 'card', at: now, by: p.rid, c: s.deck.pop()! }); return;
  }
  if (!d) { if (p.cash >= x.price) to(s, { k: 'buy', at: now, by: p.rid, sq }); else auction(s, p.rid, sq, now); return; }
  if (d.o === p.rid) { note(s, p.rid, 'own', now, 0, sq); return; }
  if (d.s === p.side) { note(s, p.rid, 'friend', now, 0, sq, d.o); return; }
  if (p.guest) { note(s, p.rid, 'guest', now, 0, sq, d.o); return; }
  pay(s, p, rent(s.deeds, sq), d.o, 'rent', now);
}

// ---------- paying ----------
/** who: a player, '' for the fireside pot, '*' for everyone else */
function hand(s: State, p: Player, n: number, who: string) {
  p.cash -= n; if (!who) { s.pot += n; return; } if (who !== '*') { s.players[who].cash += n; return; }
  const l = alive(s).filter(q => q !== p); l.forEach((q, i) => { q.cash += Math.floor(n / l.length) + (i < n % l.length ? 1 : 0); });
}
function pay(s: State, p: Player, n: number, who: string, what: What, now: number) {
  if (p.cash >= n) { hand(s, p, n, who); note(s, p.rid, what, now, -n, p.at, who); return; }
  if (raiseable(s, p) < n) { bust(s, p, who, now); return; }
  to(s, { k: 'debt', at: now, by: p.rid, owe: n, to: who });
}
function settled(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'debt') return; const p = s.players[ph.by]; if (p.cash < ph.owe) { if (raiseable(s, p) < ph.owe) bust(s, p, ph.to, now); return; }
  hand(s, p, ph.owe, ph.to); note(s, p.rid, ph.to && ph.to !== '*' ? 'rent' : ph.to ? 'each' : 'bill', now, -ph.owe, p.at, ph.to);
}
/** everything goes. A helping hand from the town starts them again, except the second time in a game played to the end */
function bust(s: State, p: Player, who: string, now: number) {
  const n = raiseable(s, p); mine(s.deeds, p.rid).forEach(i => { delete s.deeds[i]; }); p.cash = n; hand(s, p, n, who);
  p.busts++; p.shovels = 0; s.again = false; s.offers = s.offers.filter(o => o.from !== p.rid && o.to !== p.rid); p.out = !length(s).mins && p.busts > 1; if (!p.out) { p.cash = HAND; p.guest = true; }
  to(s, { k: 'broke', at: now, by: p.rid, to: who, n, out: p.out });
}
function sell(s: State, p: Player, sq: number, tree: boolean) {
  const d = s.deeds[sq]; if (!d || d.o !== p.rid || (tree && !d.t)) return;
  if (tree) { p.cash += treeCost(sq) / 2; d.t--; } else { p.cash += deedBack(s.deeds, sq); delete s.deeds[sq]; news(s, 'sell', p.rid, `${p.name} sold ${SQUARES[sq].name} back to the town`, sq); } s.v++;
}
/** when time is up, or for a computer player: sell what hurts least until there is enough */
function scrape(s: State, p: Player, need: number) {
  for (let i = 0; i < 80 && p.cash < need; i++) {
    const l = mine(s.deeds, p.rid).sort((a, b) => worthTo(s, p, a) - worthTo(s, p, b)); if (!l.length) return;
    const bare = l.find(x => !s.deeds[x].t && share(s.deeds, x) < 2); if (bare !== undefined) { sell(s, p, bare, false); continue; }
    const treed = l.find(x => s.deeds[x].t); if (treed !== undefined) sell(s, p, treed, true); else sell(s, p, l[0], false);
  }
}

// ---------- secret bids ----------
function auction(s: State, by: string, sq: number, now: number) { s.bids = {}; to(s, { k: 'auction', at: now, by, sq }); }
function hammer(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'auction') return;
  // the most coins wins. Level bids go to whoever has less in their purse
  const l = alive(s).map(p => ({ p, n: Math.min(p.cash, s.bids[p.rid] || 0) })).filter(b => b.n > 0).sort((a, b) => b.n - a.n || a.p.cash - b.p.cash), w = l[0];
  if (w) { w.p.cash -= w.n; s.deeds[ph.sq] = { o: w.p.rid, s: w.p.side, t: 0 }; }
  to(s, { k: 'sold', at: now, by: w ? w.p.rid : '', sq: ph.sq, n: w ? w.n : 0, bids: l.map(b => ({ rid: b.p.rid, n: b.n })) });
}

// ---------- crackers ----------
function crack(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'card') return; const p = s.players[ph.by], a = CRACKERS[ph.c].a, others = alive(s).filter(q => q !== p);
  switch (a.k) {
    case 'coins': if (a.n >= 0) { p.cash += a.n; note(s, p.rid, 'coins', now, a.n, p.at); } else pay(s, p, -a.n, '', 'bill', now); return;
    case 'each': if (a.n > 0) { let n = 0; others.forEach(q => { const k = Math.min(q.cash, a.n); q.cash -= k; n += k; }); p.cash += n; note(s, p.rid, 'each', now, n, p.at, '*'); } else pay(s, p, -a.n * others.length, '*', 'each', now); return;
    case 'go': go(s, p, ((a.to - p.at + N - 1) % N) + 1, null, now); return;
    case 'step': go(s, p, a.n, null, now); return;
    case 'stop': { let n = 1; while (SQUARES[(p.at + n) % N].k !== 'stop') n++; go(s, p, n, null, now); return; }
    case 'snow': snowIn(s, p); note(s, p.rid, 'slide', now, 0, SNOW); return;
    case 'shovel': p.shovels++; note(s, p.rid, 'shovel', now, 0, p.at); return;
    case 'tree': { const l = mine(s.deeds, p.rid).filter(i => s.deeds[i].t < cap(s.deeds, i)).sort((x, y) => gain(s.deeds, y) - gain(s.deeds, x)); if (!l.length) { p.cash += 50; note(s, p.rid, 'nothing', now, 50, p.at); return; } s.deeds[l[0]].t++; note(s, p.rid, 'tree', now, 0, l[0]); return; }
    case 'upkeep': { let n = 0; mine(s.deeds, p.rid).forEach(i => { const t = s.deeds[i].t; n += t === STAR ? a.star : t * a.tree; }); if (n) pay(s, p, n, '', 'bill', now); else note(s, p.rid, 'nothing', now, 0, p.at); return; }
  }
}
export const cardOf = (i: number): Card => CRACKERS[i];

// ---------- trees and trades ----------
/** how much more a street would bring in with one more tree */
const gain = (d: Deeds, sq: number) => { const x = d[sq], a = rent(d, sq); x.t++; const b = rent(d, sq); x.t--; return b - a; };
/** nobody plants or sells while the dice are rolling: that would be peeking */
export const still = (k: string) => ['turn', 'buy', 'sold', 'card', 'note', 'last', 'intro', 'debt'].includes(k);
const trading = (k: string) => still(k) || k === 'move';
function plant(s: State, p: Player, sq: number) {
  const d = s.deeds[sq]; if (!d || d.o !== p.rid || d.t >= cap(s.deeds, sq) || p.cash < treeCost(sq)) return false;
  p.cash -= treeCost(sq); d.t++; news(s, d.t === STAR ? 'star' : 'tree', p.rid, d.t === STAR ? `${p.name} put a star on ${SQUARES[sq].name}!` : `${p.name} planted a tree on ${SQUARES[sq].name}`, sq); return true;
}
/** '' when the offer could go through as things stand */
function snag(s: State, o: Offer): string {
  const a = s.players[o.from], b = s.players[o.to], ph = s.phase; if (!a || !b || a === b || a.out || b.out) return 'They are not in the game.';
  if (!o.give.every(i => s.deeds[i] && s.deeds[i].o === a.rid) || !o.get.every(i => s.deeds[i] && s.deeds[i].o === b.rid)) return 'Those deeds have changed hands.';
  if (o.coins > a.cash || -o.coins > b.cash) return 'Not enough coins for that now.';
  const gives = o.give.length || o.coins > 0, gets = o.get.length || o.coins < 0; if (a.side === b.side ? !gives && !gets : !gives || !gets) return 'Both of you have to give something.';
  if (ph.k === 'debt') { const net = ph.by === a.rid ? -o.coins : ph.by === b.rid ? o.coins : 1; if (net <= 0) return 'A player who owes money has to get coins for it.'; }
  return '';
}
function swap(s: State, o: Offer) {
  const a = s.players[o.from], b = s.players[o.to]; a.cash -= o.coins; b.cash += o.coins;
  o.give.forEach(i => { Object.assign(s.deeds[i], { o: b.rid, s: b.side }); }); o.get.forEach(i => { Object.assign(s.deeds[i], { o: a.rid, s: a.side }); });
  s.offers = s.offers.filter(x => x !== o);
  const l = o.give.map(i => [i, b] as const).concat(o.get.map(i => [i, a] as const)); news(s, 'trade', a.rid, l.length ? `${a.name} and ${b.name} did a deal: ${l.map(([i, p]) => `${SQUARES[i].name} to ${p.name}`).join(', ')}` : `${a.name} and ${b.name} shared some coins`, l.length ? l[0][0] : -1);
}

// ---------- what phones send ----------
const list = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter(i => DEEDS.includes(i)))].slice(0, DEEDS.length) as number[] : []);
const whole = (x: unknown) => { const n = Math.round(Number(x)); return isFinite(n) ? Math.max(-1e6, Math.min(1e6, n)) : 0; };
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') {
    if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; }
    else if (a.k === 'side') { const m = String(s.settings.teams); if ((m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } } return;
  }
  if (!s.order.includes(rid) || p.out) return; p.idle = 0; const mineNow = 'by' in ph && ph.by === rid, sq = typeof a.sq === 'number' && DEEDS.includes(a.sq) ? a.sq : -1;
  switch (a.k) {
    case 'roll': if (ph.k === 'turn' && mineNow) throwDice(s, p, now); return;
    case 'dig': if (ph.k !== 'turn' || !mineNow || !p.stuck) return; if (a.shovel && p.shovels) p.shovels--; else if (!a.shovel && p.cash >= DIG) { p.cash -= DIG; s.pot += DIG; } else return; p.stuck = 0; to(s, { ...ph, at: now }); return;
    case 'buy': if (ph.k === 'buy' && mineNow && p.cash >= SQUARES[ph.sq].price) { const n = SQUARES[ph.sq].price; p.cash -= n; s.deeds[ph.sq] = { o: rid, s: p.side, t: 0 }; note(s, rid, 'bought', now, -n, ph.sq); } return;
    case 'pass': if (ph.k === 'buy' && mineNow) auction(s, rid, ph.sq, now); return;
    case 'bid': if (ph.k === 'auction' && !own(s.bids, rid)) { s.bids[rid] = Math.max(0, Math.min(p.cash, whole(a.n))); s.v++; } return;
    case 'ok': if (ph.k === 'card' && mineNow && now - ph.at > T.sec) crack(s, now); return;
    case 'plant': if (still(ph.k) && !(ph.k === 'debt' && mineNow) && sq >= 0) plant(s, p, sq); return;
    case 'chop': case 'sell': if (still(ph.k) && sq >= 0) { sell(s, p, sq, a.k === 'chop'); settled(s, now); } return;
    case 'offer': {
      if (!trading(ph.k) || !own(s.players, a.to)) return; const o: Offer = { id: ++s.offerN, from: rid, to: a.to, give: list(a.give), get: list(a.get), coins: whole(a.coins), at: now }, why = snag(s, o); if (why) { tell(s, p, why); return; }
      s.offers = s.offers.filter(x => x.from !== rid && !(x.from === o.to && x.to === rid)); s.offers.push(o); s.v++; return; // answering an offer with another one replaces it
    }
    case 'cancel': s.offers = s.offers.filter(o => o.from !== rid); s.v++; return;
    case 'yes': case 'no': {
      const o = s.offers.find(x => x.id === a.id && x.to === rid); if (!o || !trading(ph.k)) return; if (a.k === 'no') { s.offers = s.offers.filter(x => x !== o); tell(s, s.players[o.from], `${p.name} said no thanks.`); return; }
      const why = snag(s, o); if (why) { s.offers = s.offers.filter(x => x !== o); tell(s, p, why); return; } swap(s, o); tell(s, s.players[o.from], `${p.name} said yes!`); settled(s, now); return;
    }
  }
}

// ---------- the clock ----------
const goTime = (s: State) => Number(s.settings.time) * T.sec;
export const walk = (steps: number) => Math.min(Math.abs(steps), 14) * T.step + Math.max(0, Math.abs(steps) - 14) * T.step * 0.4;
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  const away = (rid: string, t: number) => { const p = s.players[rid]; return !here(p) ? Math.max(ph.at, p.offAt) + T.away : ph.at + (p.idle > 1 ? Math.min(T.idle, t) : t); };
  switch (ph.k) {
    case 'turn': case 'buy': return away(ph.by, goTime(s)); case 'debt': return away(ph.by, Math.max(T.debt, goTime(s)));
    case 'auction': return ph.at + goTime(s);
    case 'move': return ph.at + (ph.d ? T.dice : T.settle) + walk(ph.steps) + T.settle;
    case 'note': return ph.at + (['own', 'visit', 'friend'].includes(ph.what) ? T.quick : T.note);
    case 'count': return ph.at + T.count + T.each * s.order.length;
    default: return ph.at + T[ph.k];
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  const gone = now - s.tick; s.tick = now; if (gone > 0 && gone < 5000) s.played += gone; // a TV that was asleep doesn't use the time up
  const old = s.offers.filter(o => now - o.at > T.offer); if (old.length) { s.offers = s.offers.filter(o => !old.includes(o)); s.v++; }
  bots(s, now); if (s.v !== before) return true;
  const ph = s.phase; if (now < due && !(ph.k === 'auction' && now - ph.at > T.sec && alive(s).filter(here).every(p => own(s.bids, p.rid) || !p.cash))) return false;
  switch (ph.k) {
    case 'intro': case 'last': next(s, now); break;
    case 'turn': { const p = s.players[ph.by]; if (!here(p)) next(s, now); else { p.idle++; throwDice(s, p, now); } break; }
    case 'move': arrive(s, now); break;
    case 'buy': s.players[ph.by].idle++; auction(s, ph.by, ph.sq, now); break;
    case 'auction': hammer(s, now); break;
    case 'card': crack(s, now); break;
    case 'sold': case 'note': case 'broke': done(s, s.order[s.turn], now); break;
    case 'debt': scrape(s, s.players[ph.by], ph.owe); settled(s, now); break;
    case 'count': to(s, { k: 'over', at: now }); break;
  }
  return s.v !== before;
}

// ---------- computer players. They know only what a person in their seat would ----------
/** a steady "random" number from 0 to 1 */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
/** what a deed is worth to someone: its price, more if it helps make up a colour, and their wish */
function worthTo(s: State, p: Player, sq: number): number {
  const x = SQUARES[sq], d = s.deeds, has = (l: number[]) => l.filter(i => i !== sq && d[i] && d[i].s === p.side).length, t = d[sq] ? d[sq].t * treeCost(sq) : 0;
  if (x.k === 'stop') return x.price * [0.9, 1.15, 1.4, 1.7][has(STOPS)] + t; return x.price * [1, 1.45, 2.3][has(QUARTERS[x.g].squares)] + t + (x.g === p.wish ? WISH * 0.8 : 0);
}
const spare = (s: State, p: Player) => p.cash - [40, 120, 160][p.level] - (s.round > 6 && !s.last ? 80 : 0);
/** would this side then have the whole colour? Then it costs the others dear */
const completes = (s: State, side: string, sq: number) => SQUARES[sq].g >= 0 && QUARTERS[SQUARES[sq].g].squares.every(i => i === sq || (s.deeds[i] && s.deeds[i].s === side));
function likes(s: State, p: Player, o: Offer): boolean {
  if (snag(s, o)) return false; const other = s.players[o.from], pals = other.side === p.side; let v = o.coins; o.give.forEach(i => { v += worthTo(s, p, i); }); o.get.forEach(i => { v -= worthTo(s, p, i) * (!pals && completes(s, other.side, i) ? 2 : 1); });
  if (pals && !o.give.length && o.coins <= 0 && !o.get.length) return -o.coins < spare(s, p); return v > (pals ? -80 : [0, 30, 50][p.level]);
}
function propose(s: State, p: Player, now: number): boolean {
  if (s.offers.some(o => o.from === p.rid) || (s.asked[p.rid] || 0) + 3 > s.round || !p.level) return false; s.asked[p.rid] = s.round;
  for (const q of QUARTERS) {
    const miss = q.squares.filter(i => !(s.deeds[i] && s.deeds[i].s === p.side)); if (miss.length !== 1 || !s.deeds[miss[0]]) continue; const sq = miss[0], o = s.players[s.deeds[sq].o], swapFor = mine(s.deeds, p.rid).find(i => !s.deeds[i].t && share(s.deeds, i) < 2 && SQUARES[i].g !== p.wish && worthTo(s, o, i) >= SQUARES[i].price * 1.4);
    const give = swapFor === undefined ? [] : [swapFor], coins = Math.min(spare(s, p), Math.round((SQUARES[sq].price * (give.length ? 0.7 : 1.9)) / 10) * 10); if (coins < SQUARES[sq].price * (give.length ? 0 : 1.2)) continue;
    act(s, p.rid, { k: 'offer', to: o.rid, give, get: [sq], coins: Math.max(0, coins) }, now); return true;
  }
  return false;
}
function build(s: State, p: Player): boolean {
  const l = mine(s.deeds, p.rid).filter(i => s.deeds[i].t < cap(s.deeds, i) && (p.level || dice(p.rid, s.round, i) < 0.5)).sort((a, b) => gain(s.deeds, b) / treeCost(b) - gain(s.deeds, a) / treeCost(a)); return l.length > 0 && spare(s, p) >= treeCost(l[0]) && plant(s, p, l[0]);
}
function bots(s: State, now: number) {
  const ph = s.phase; if (!('at' in ph)) return; const t = (now - ph.at) / T.bot;
  for (const o of s.offers.slice()) { const p = s.players[o.to]; if (p.bot && trading(s.phase.k) && now - o.at > (2.5 + dice(o.id, 'w') * 3) * T.bot) { act(s, p.rid, { k: likes(s, p, o) ? 'yes' : 'no', id: o.id }, now); return; } }
  if (ph.k === 'auction') for (const p of alive(s)) {
    if (!p.bot || own(s.bids, p.rid) || t < 2.5 + dice(p.rid, ph.at) * 5) continue; const r = dice(p.rid, ph.sq, s.round, 'bid'), rival = alive(s).some(q => q.side !== p.side && completes(s, q.side, ph.sq)), pal = alive(s).some(q => q !== p && q.side === p.side && q.cash > p.cash);
    const v = worthTo(s, p, ph.sq) * (p.level ? 0.62 + r * 0.45 : 0.3 + r) * (rival && p.level ? 1.25 : 1) * (pal ? 0.6 : 1); act(s, p.rid, { k: 'bid', n: Math.max(0, Math.round(Math.min(v, spare(s, p)) / 5) * 5) }, now); return;
  }
  if (!('by' in ph) || !own(s.players, ph.by)) return; const p = s.players[ph.by]; if (!p.bot) return; const r = dice(p.rid, ph.at);
  if (ph.k === 'turn' && t > 1.1 + r * 0.8) {
    if (p.stuck && p.shovels) { act(s, p.rid, { k: 'dig', shovel: true }, now); return; } if (p.stuck && p.level && s.round < 9 && spare(s, p) > 150) { act(s, p.rid, { k: 'dig' }, now); return; }
    if (build(s, p) || propose(s, p, now)) { s.phase = { ...ph, at: now - 0.5 * T.bot }; return; } act(s, p.rid, { k: 'roll' }, now);
  } else if (ph.k === 'buy' && t > 1.8 + r) { const x = SQUARES[ph.sq].price; act(s, p.rid, { k: spare(s, p) >= x && (p.level > 0 || r < 0.75) ? 'buy' : 'pass' }, now); }
  else if (ph.k === 'card' && t > 4.5) act(s, p.rid, { k: 'ok' }, now);
  else if (ph.k === 'debt' && t > 3) { scrape(s, p, ph.owe); settled(s, now); }
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)] || ['', ''], end = ph.k === 'count' || ph.k === 'over', L = length(s), on = table(s), fin = (p: Player) => (end ? tally(s, p) : null);
  const sum = (id: string) => (end ? on.filter(p => p.side === id).reduce((a, p) => a + tally(s, p).total, 0) : 0);
  const out: View = {
    game: 'tinsel', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone, sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], total: sum(id) })),
    players: on.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, at: p.at, stuck: p.stuck > 0, guest: p.guest, out: p.out, final: fin(p) })),
    deeds: s.deeds, pot: s.pot, round: s.round, mins: L.mins ? Math.max(0, Math.ceil(L.mins - s.played / (60 * T.sec))) : -1, last: s.last, news: s.news, bidders: ph.k === 'auction' ? s.order.filter(r => own(s.bids, r)) : [],
  };
  if (rid !== null && !lob && own(s.players, rid) && s.order.includes(rid)) {
    const p = s.players[rid]; out.you = { rid, cash: p.cash, shovels: p.shovels, wish: p.wish, bid: ph.k === 'auction' && own(s.bids, rid) ? s.bids[rid] : -1, worth: tally(s, p).total, offers: s.offers.filter(o => o.from === rid || o.to === rid), note: p.note, noteN: p.noteN, raise: raiseable(s, p) };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'tinsel', dir: 'tinsel/', title: 'Tinsel Town', tagline: 'Buy the town. Trim the trees. Trade like mad.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Penny Pudding', 'Bill Baubles', 'Rich Tea', 'Holly Moneypenny', 'Buck Sprout', 'Goldie Bells', 'Cash Mere', 'Ivy League'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'size', label: 'How long', opts: [{ name: '20 min', v: 'short' }, { name: '40 min', v: 'normal' }, { name: '1 hour', v: 'long' }, { name: 'To the end', v: 'end' }] },
    { key: 'time', label: 'Time to decide', opts: [{ name: '20s', v: 20 }, { name: '30s', v: 30 }, { name: '60s', v: 60 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.tick = now; s.offers.forEach(o => { o.at = now; }); s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
