// Pudding Bowl: the rules. Ten-pin bowling with a Christmas pudding and nutcrackers, for 1 to 8, in two sides or everyone alone. No DOM.
// Whoever is up puts the pudding down, points it, gives it spin and lets go of a power meter. Everyone waiting can lay a secret trick for a
// rival's next go, or order from the bar: strong drinks blur the lane and make everything sway, but each comes with another trick. Secrets: tricks not yet sprung are only ever shown to whoever laid them (viewFor).
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { ALL, REACH, Roll, SPOTS, STEP, type Throw, type Trick } from './lane';
import { done, fresh as newSet, total } from './score';

export interface Player extends Seat { icon: number; picks: Record<string, string>; side: string; rails: boolean; frames: number[][]; tricks: Trick[]; /** gave the bar's password on their own phone, so it serves them the strong ones too */ adult: boolean; /** 0 sober to TIPSY */ tipsy: number; /** a soft drink steadies the next go */ steady: boolean; drink: DrinkId | ''; /** the go they last ordered before: one drink a go */ served: number }
export type DrinkId = 'cocoa' | 'ginger' | 'squash' | 'wine' | 'sherry' | 'punch';
/** proof: how tipsy it makes you, 0 for the soft ones */
export const DRINKS: { id: DrinkId; name: string; icon: string; proof: number }[] = [
  { id: 'cocoa', name: 'Hot chocolate', icon: '☕', proof: 0 }, { id: 'ginger', name: 'Ginger beer', icon: '🥤', proof: 0 }, { id: 'squash', name: 'Orange squash', icon: '🧃', proof: 0 },
  { id: 'wine', name: 'Mulled wine', icon: '🍷', proof: 1 }, { id: 'sherry', name: 'Large sherry', icon: '🥃', proof: 2 }, { id: 'punch', name: 'Christmas punch', icon: '🍹', proof: 3 },
];
export const TIPSY = 5;
/** the bar is shut until someone types this on their phone. It keeps the children out, no more: the site's code is public */
export const PASSWORD = 'booze';
export const knows = (w: unknown) => typeof w === 'string' && w.trim().toLowerCase() === PASSWORD;
export interface Laid { by: string; on: string; k: Trick }
export interface Go { who: string; frame: number; ball: number; pins: number[]; th: Throw | null; down: number[]; trick: Trick | ''; by: string; way: number; aim: { x: number; to: number; s: number }; elf: boolean }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'ready' | 'aim' | 'show' | 'board' | 'over'; at: number }
  /** len: how long the roll takes to come to rest. rate: how much faster than life it is shown, for tests */
  | { k: 'roll'; at: number; len: number; rate: number };
export interface State extends PartyState { game: 'pudding'; players: Record<string, Player>; phase: Phase; order: string[]; turn: number; go: Go | null; laid: Laid[]; /** the bar's latest order */ ordered: { who: string; d: DrinkId; at: number } | null }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; rails: boolean; frames: number[][]; score: number; pts: number; adult: boolean; tipsy: number; drink: DrinkId | '' }
export interface View {
  game: 'pudding'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean; frames: number;
  /** each: what one nutcracker is worth to that side, more on a smaller one */
  sides: { id: string; name: string; score: number; each: number }[]; players: PubPlayer[];
  go: null | (Omit<Go, 'aim'> & { aim?: Go['aim']; rails: boolean; tipsy: number; steady: boolean }); next: string; bar: { who: string; d: DrinkId; at: number } | null;
  /** only on that player's own phone */
  you?: { rid: string; up: boolean; tricks: Trick[]; laid: { on: string; k: Trick }[]; rivals: string[]; /** what the bar will serve them now, if anything */ menu: DrinkId[] };
}

export const T = { sec: 1000, intro: 6500, ready: 2800, aim: 45000, away: 9000, show: 2300, big: 3600, board: 6000, bot: 1000, rest: 500 };
export const LEVELS = ['Wobbly', 'Steady', 'Champion'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** the best power: from here to the red line */
export const GOOD = 0.7;
export const TRICKS: Trick[] = ['gust', 'ice', 'sprout'];

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const num = (n: unknown, lo: number, hi: number) => (typeof n === 'number' && isFinite(n) ? Math.max(lo, Math.min(hi, n)) : (lo + hi) / 2);
/** somewhere round 0, seldom far from it */
const wobble = () => Math.random() + Math.random() + Math.random() - 1.5;
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const frames = (s: State) => Number(s.settings.frames);
function to(s: State, p: Phase) { s.phase = p; s.v++; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', frames: [] as number[][], tricks: [] as Trick[], tipsy: 0, steady: false, drink: '' as DrinkId | '', served: -1 });
function newGame(prev?: State): State {
  const s: State = { game: 'pudding', v: 1, players: {}, settings: { teams: 'solo', frames: 5, rails: 'choose', tricks: true, bar: false }, phase: { k: 'lobby' }, order: [], turn: 0, go: null, laid: [], ordered: null };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) {
  const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon);
  for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length;
  return 0;
}
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, rails: false, adult: s.players[rid].bot, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (!all.length) return 'Waiting for players'; if (solo(s)) return '';
  if (all.length < 2) return 'Teams need two or more players'; if (s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s), tricks = s.settings.tricks && all.length > 1;
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid], tricks: tricks ? TRICKS.slice() : [] }));
  // sides take turns; the extra people on a bigger side are spread out rather than left in a row at the end
  if (solo(s)) s.order = all.map(p => p.rid);
  else { const size = (x: string) => all.filter(p => p.side === x).length, at = (p: Player) => { const l = all.filter(q => q.side === p.side); return (l.indexOf(p) + (p.side === 'A' ? 0.4 : 0.6)) / size(p.side); }; s.order = all.slice().sort((a, b) => at(a) - at(b)).map(p => p.rid); }
  s.turn = 0; s.go = null; s.laid = []; s.ordered = null; to(s, { k: 'intro', at: now });
}

// ---------- a turn ----------
const rolling = (s: State, p: Player) => s.settings.rails === 'all' || (s.settings.rails === 'choose' && p.rails);
/** turn counts everybody's frames in a row: first frame of everyone, second frame of everyone... */
function openTurn(s: State, now: number) {
  const n = s.order.length, who = s.order[s.turn % n], p = s.players[who], i = s.laid.findIndex(l => l.on === who), l = i < 0 ? null : s.laid.splice(i, 1)[0];
  p.frames.push([]); s.go = { who, frame: Math.floor(s.turn / n), ball: 0, pins: ALL.slice(), th: null, down: [], trick: l ? l.k : '', by: l ? l.by : '', way: Math.random() < 0.5 ? -1 : 1, aim: { x: 0, to: 0, s: 0 }, elf: false };
  to(s, { k: 'ready', at: now });
}
function bowl(s: State, th: { x: number; to: number; p: number; s: number }, now: number, elf = false) {
  const c = s.go!, p = s.players[c.who];
  // to a millimetre or so: the numbers are sent to every screen, and every screen has to work with the very same ones
  const tidy = (n: number) => Math.round(n * 1000) / 1000;
  c.th = { x: tidy(th.x), to: tidy(th.to), p: tidy(th.p), s: tidy(th.s), rails: rolling(s, p), slip: tidy((Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.55)), trick: c.trick, way: c.way }; c.elf = elf;
  const r = new Roll(c.th, c.pins).end(); c.down = r.down(); to(s, { k: 'roll', at: now, len: Math.ceil(r.t * 1000), rate: 1000 / T.sec });
}
/** what one nutcracker is worth to a side: with uneven sides the smaller one gets more, so numbers are no advantage */
export function each(s: State, side: string): number { if (solo(s) || s.phase.k === 'lobby') return 1; const mine = table(s).filter(p => p.side === side).length, rest = s.order.length - mine; return mine && rest > mine ? rest / mine : 1; }
export const points = (s: State, p: Player) => Math.round(total(p.frames, frames(s)) * each(s, p.side));
const isLast = (s: State) => s.go!.frame === frames(s) - 1;
function land(s: State, now: number) { const c = s.go!; s.players[c.who].frames[c.frame].push(c.down.length); to(s, { k: 'show', at: now }); }
/** the pins have been counted: another pudding, or the next person */
function after(s: State, now: number) {
  const c = s.go!, f = s.players[c.who].frames[c.frame];
  if (!done(f, isLast(s))) { c.pins = newSet(f) ? ALL.slice() : c.pins.filter(i => !c.down.includes(i)); c.ball++; c.th = null; c.down = []; c.trick = ''; c.by = ''; c.elf = false; c.aim = { x: 0, to: 0, s: 0 }; to(s, { k: 'aim', at: now }); return; }
  const q = s.players[c.who]; q.tipsy = Math.max(0, q.tipsy - 1); q.steady = false; if (!q.tipsy) q.drink = ''; // it wears off, a little every go
  s.turn++; const n = s.order.length;
  if (s.turn >= n * frames(s)) { s.go = null; to(s, { k: 'over', at: now }); return; }
  if (s.turn % n === 0 && n > 1) { s.go = null; to(s, { k: 'board', at: now }); return; }
  openTurn(s, now);
}
/** frames this player has still to begin */
const toCome = (s: State, r: string) => frames(s) - s.players[r].frames.length;
function rivals(s: State, p: Player) { return table(s).filter(q => q.rid !== p.rid && (solo(s) || q.side !== p.side) && toCome(s, q.rid) > s.laid.filter(l => l.on === q.rid).length); }

// ---------- the bar ----------
const kid = (s: State, p: Player) => s.settings.teams === 'ak' && p.side === 'B';
/** soft drinks for everybody; the strong ones only for people who gave the password themselves, and never for the kids' side. One order a go, and not while you're bowling */
function menu(s: State, p: Player): DrinkId[] {
  const c = s.go, busy = !!c && c.who === p.rid, left = toCome(s, p.rid); if (!s.settings.bar || s.phase.k === 'over' || s.phase.k === 'lobby' || busy || left < 1 || p.served === left) return [];
  return DRINKS.filter(d => !d.proof || (p.adult && !kid(s, p))).map(d => d.id);
}
function serve(s: State, p: Player, id: DrinkId, now: number) {
  const d = DRINKS.find(x => x.id === id)!; p.served = toCome(s, p.rid); p.drink = id; s.ordered = { who: p.rid, d: id, at: now }; s.v++;
  if (!d.proof) { p.tipsy = Math.max(0, p.tipsy - 1); p.steady = true; return; }
  p.tipsy = Math.min(TIPSY, p.tipsy + d.proof); p.steady = false; if (s.settings.tricks && s.order.length > 1) for (let i = 0; i < d.proof && p.tricks.length < 6; i++) p.tricks.push(TRICKS[Math.floor(Math.random() * TRICKS.length)]); // Dutch courage
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase, c = s.go;
  if (ph.k === 'lobby') switch (a.k) {
    case 'icon': p.icon = freeIcon(s, p.icon + 1, rid); s.v++; return;
    case 'side': { const m = String(s.settings.teams); if ((m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'rails': if (typeof a.on === 'boolean') { p.rails = a.on; s.v++; } return;
    case 'bar': if (a.on === false) { s.settings.bar = false; everyone(s).forEach(q => { q.adult = q.bot; }); s.v++; } else if (knows(a.pw)) { s.settings.bar = true; p.adult = true; s.v++; } return;
    default: return;
  }
  if (!s.order.includes(rid) || ph.k === 'over') return;
  switch (a.k) {
    case 'aim': if (ph.k === 'aim' && c!.who === rid) { c!.aim = { x: num(a.x, -REACH, REACH), to: num(a.to, -1, 1), s: num(a.s, -1, 1) }; s.v++; } return;
    case 'bowl': if (ph.k === 'aim' && c!.who === rid && a.at === ph.at) {
      // the better the timing, the truer it goes: just short of the red line there is next to nothing in it, if you are sober. Otherwise one good line, once found, would do for ever
      const p = num(a.p, 0, 1), off = 0.03 + Math.max(0, GOOD - p) * 0.22 + s.players[rid].tipsy * 0.03; bowl(s, { x: num(a.x, -REACH, REACH), to: num(num(a.to, -1, 1) + wobble() * off, -1.2, 1.2), p, s: num(num(a.s, -1, 1) + wobble() * off, -1, 1) }, now);
    } return;
    case 'trick': if (p.tricks.includes(a.t) && rivals(s, p).some(q => q.rid === a.on)) { p.tricks.splice(p.tricks.indexOf(a.t), 1); s.laid.push({ by: rid, on: a.on, k: a.t }); s.v++; } return;
    case 'drink': if (menu(s, p).includes(a.d)) serve(s, p, a.d, now); return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  if (ph.k === 'aim') { const p = s.players[s.go!.who]; return here(p) ? ph.at + T.aim : Math.min(ph.at + T.aim, Math.max(ph.at, p.offAt) + T.away); }
  if (ph.k === 'roll') return ph.at + ph.len / ph.rate + T.rest;
  if (ph.k === 'show') { const n = s.go!.down.length; return ph.at + (n && n === s.go!.pins.length ? T.big : T.show); }
  return ph.at + T[ph.k];
}
/** a computer player's go: it knows what a good one looks like, and its hand shakes */
function botBowl(s: State, p: Player, now: number) {
  const c = s.go!, shake = [0.3, 0.14, 0.06][p.level] + p.tipsy * 0.06 - (p.steady ? 0.02 : 0), full = c.pins.length === 10, side = p.joined % 2 ? 1 : -1; let x: number, aim: number, spin: number;
  if (full && p.level) { x = side * 0.12; spin = -side * 0.6; aim = side * 0.45; } // round the outside and in from the side
  else { const f = c.pins.reduce((a, b) => (SPOTS[b][1] < SPOTS[a][1] ? b : a)); x = 0; spin = 0; aim = SPOTS[f][0]; if (full) aim += side * 0.06; }
  // it takes some of what a trick will do into account, if it is clever enough
  if (c.trick === 'gust') aim -= c.way * 0.39 * [0, 0.6, 0.95][p.level]; if (c.trick === 'ice') x -= c.way * [0, 0.15, 0.25][p.level];
  bowl(s, { x: num(x, -REACH, REACH), to: num(aim + wobble() * shake, -1, 1), p: num(0.7 + wobble() * [0.3, 0.16, 0.1][p.level], 0, 1), s: num(spin + wobble() * shake, -1, 1) }, now);
}
const coin = new WeakMap<State, number>();
function bots(s: State, now: number) {
  const ph = s.phase, c = s.go; if (!('at' in ph)) return;
  if (ph.k === 'aim' && s.players[c!.who].bot) { if (now >= ph.at + 2.2 * T.bot) botBowl(s, s.players[c!.who], now); return; }
  // now and then, as someone gets ready, one of the computers plots against whoever is winning
  if (ph.k === 'show' && coin.get(s) !== ph.at) {
    coin.set(s, ph.at); const thirsty = table(s).filter(p => p.bot && Math.random() < 0.5 / s.order.length)[0]; if (thirsty) { const m = menu(s, thirsty); if (m.length) act(s, thirsty.rid, { k: 'drink', d: m[Math.floor(Math.random() * m.length)] }, now); }
    const l = table(s).filter(p => p.bot && p.tricks.length && Math.random() < 0.6 / s.order.length); if (!l.length) return;
    const p = l[0], r = rivals(s, p).sort((a, b) => points(s, b) - points(s, a)); if (r.length) act(s, p.rid, { k: 'trick', t: p.tricks[Math.floor(Math.random() * p.tricks.length)], on: r[Math.floor(Math.random() * Math.min(2, r.length))].rid }, now);
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true; if (now < due) return false;
  switch (s.phase.k) {
    case 'intro': case 'board': openTurn(s, now); break;
    case 'ready': to(s, { k: 'aim', at: now }); break;
    // gone, or lost in thought: an elf gives it a push so that the game goes on
    case 'aim': bowl(s, { x: 0, to: wobble() * 0.25, p: 0.45, s: 0 }, now, true); break;
    case 'roll': land(s, now); break;
    case 'show': after(s, now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, c = s.go, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)], n = frames(s);
  const players = table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, rails: rolling(s, p), frames: p.frames, adult: p.adult, tipsy: p.tipsy, drink: p.drink, score: total(p.frames, n), pts: lob ? 0 : points(s, p) }));
  const out: View = {
    game: 'pudding', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone, frames: n, players,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: players.filter(p => p.side === id).reduce((a, p) => a + p.pts, 0), each: each(s, id) })),
    go: null, bar: lob ? null : s.ordered, next: lob || ph.k === 'over' || s.turn + 1 >= s.order.length * n ? '' : s.order[(s.turn + (c ? 1 : 0)) % s.order.length],
  };
  if (c && !lob) {
    const { aim, ...rest } = c; out.go = { ...rest, down: ph.k === 'show' ? c.down : [], rails: rolling(s, s.players[c.who]), tipsy: s.players[c.who].tipsy, steady: s.players[c.who].steady };
    if (rid === null) out.go.aim = aim; // the big screen follows every nudge; sending each one to every phone would be a lot of post for nothing
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob) out.you = { rid: me.rid, up: !!c && c.who === rid, tricks: me.tricks, laid: s.laid.filter(l => l.by === rid).map(l => ({ on: l.on, k: l.k })), rivals: me.tricks.length ? rivals(s, me).map(p => p.rid) : [], menu: menu(s, me) };
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'pudding', dir: 'pudding/', title: 'Pudding Bowl', tagline: 'Ten nutcrackers. One pudding. No mercy.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Bowl Cratchit', 'Spare Claus', 'Strike Frost', 'Gutter Garland', 'Rolly Holly', 'Pinny Tinsel', 'Lane Marley', 'Figgy Stardust'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Free for all', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'rails', label: 'Gutter rails', opts: [{ name: 'Each chooses', small: 'On your own phone', v: 'choose' }, { name: 'Everyone', v: 'all' }, { name: 'Nobody', v: 'none' }] },
    { key: 'frames', label: 'Frames', opts: [{ name: '3', small: 'Quick', v: 3 }, { name: '5', v: 5 }, { name: '10', small: 'The full game', v: 10 }] },
    { key: 'tricks', label: 'Tricks on rivals', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
/** seconds since the pudding was let go, for whoever is drawing it */
export const since = (ph: Phase, now: number) => (ph.k === 'roll' ? Math.floor((Math.max(0, now - ph.at) * ph.rate) / 1000 / STEP) * STEP : 1e9);
