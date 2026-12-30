// Hide Till Dawn: the rules. A few hunters, everybody else hiding, thirteen places in the snow. Each hour everybody chooses at once and in secret; then the
// hunters' vans drive, the town gives somebody away, and every hunter searches one place with a torch and may open one hiding place. Whoever is found
// joins the hunt, and tells it the way out. No DOM.
// Secrets: where anybody is hiding, which way out is open, which tip was a lie, and how much breath is left. viewFor never sends them to the wrong screen.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { addBot } from '../party/seats';
import { AT, FAR, GATES, N, NEXT, PLACES, ROADS, SPOTS, SQUARE, lights, reach, road } from './town';
import * as brain from './brain';

/** what each player is remembered for */
export interface Tally { hours: number; caught: number; help: number; money: number; escaped: number; close: number; still: number; puffs: number; lies: number; hunted: number }
export interface Player extends Seat { icon: number; pts: number; got: number; /** nights begun as a hunter */ led: number; /** a computer that only filled an empty chair */ fill?: boolean; sum: Tally }
/** what the whole town hears. seen: somebody is at a. cam: somebody went along road a. prints: they went from a to b. warm: somebody was at a an hour ago. gone: the money at a. fake: it was a player's lie, which nobody is told till dawn */
export interface Clue { k: 'seen' | 'cam' | 'prints' | 'warm' | 'gone'; a: number; b: number; by: number }
export interface Bag { p: number; k: number; val: number; taken: boolean }
/** one player during a search. For a hunter the torch, for a hider the breath */
export interface Body { x: number; y: number; /** the door that is creaking open now, or -1 */ opened: number; openAt: number; /** how many more they may open */ doors: number; /** holding their breath */ hold: boolean; air: number; /** gasping until */ gasp: number; heard: number; puffAt: number; lit: number; bot: brain.Mind | null }
export interface Puff { id: number; p: number; k: number; t: number }
export interface Open { id: number; by: number; p: number; k: number; t: number; found: number[] }
export interface Story { hour: number; who: number; by: number; p: number; k: number; secs: number; how: 'close' | 'caught' | 'escaped' | 'lie' }
export interface Night {
  hour: number; hours: number; role: number[]; at: number[]; spot: number[]; was: number[]; stay: number[]; /** who has gone for good, by the way out */ away: boolean[]; begun: number[]; carry: number[]; /** points this night */ won: number[];
  pick: number[]; hide: number[]; lie: number[]; lied: boolean[]; bags: Bag[]; cams: number[]; gate: number; /** the hunters have been told the way out */ told: boolean; clues: Clue[]; old: Clue[];
  bodies: Body[]; puffs: Puff[]; opens: Open[]; path: number[][]; out: number[]; stories: Story[]; belief: number[]; think: number[]; full: number;
}
export type Phase = { k: 'lobby' } | { k: 'brief' | 'choose' | 'go' | 'search' | 'after' | 'dawn' | 'over'; at: number };
export interface State extends PartyState { game: 'dawn'; players: Record<string, Player>; phase: Phase; order: string[]; n: number; night: Night | null; ready: string[]; seen: number; sent: number }

export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; pts: number; got: number; award: number }
export interface PubNight {
  hour: number; hours: number; role: number[]; /** where the hunters are; -1 for anybody hiding, until they are found */ at: number[]; from: number[]; away: boolean[]; bags: { p: number; k: number; val: number }[]; cams: number[]; told: boolean;
  clues: Clue[]; old: Clue[]; in: boolean[]; torch: [number, number, number][]; puffs: Puff[]; opens: Open[]; gate: number; path: number[][]; out: number[]; stories: Story[]; won: number[]; /** who hunted from the start */ first: number[];
}
export interface You {
  rid: string; me: number; role: number; at: number; spot: number; pick: number; hide: number; stay: number; /** the way out, if this player may know */ gate: number; /** may still ring in a lie */ liar: boolean; lie: number; carry: number;
  air: number; hold: boolean; gasp: boolean; /** what the other hunters have chosen */ mates: number[]; opened: number; doors: number;
}
export interface View { game: 'dawn'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; sec: number; players: PubPlayer[]; n: number; total: number; night: PubNight | null; ready: number[]; you?: You }

export const T = { sec: 1000, brief: 24000, choose: 24000, go: 4200, clue: 1500, search: 15000, after: 2200, found: 4200, dawn: 26000 };
export const LEVELS = ['Jumpy', 'Careful', 'Cunning'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const HOURS = 7;
/** nobody plays with fewer than this at the table: computers fill the chairs */
export const FEWEST = 4;
/** the hour from which whoever is hiding knows the way out */
export const TOLD = 3;
export const PAY = { hour: 10, out: 60, free: 20, found: 40, help: 15, lead: 4 };
export const SEARCH = 15;
/** seconds of held breath, seconds to get it all back, and how long a gasp lasts */
export const AIR = 7, REST = 2.4, GASP = 1.3;
/** breathing this long in the light is heard */
const HEARD = 0.45;
/** a hunter may open one door an hour, or this many while hunting alone */
export const ALONE = 2;
/** opening a door takes a moment, and everybody sees which one it will be */
export const CREAK = 1.1;
export const hunters = (n: number) => (n >= 6 ? 2 : 1);

export const AWARDS: { name: string; of: string; score: (t: Tally) => number }[] = [
  { name: 'The Ghost', of: 'most hours free', score: t => t.hours / 9 }, { name: 'The Bloodhound', of: 'found the most', score: t => t.caught * 0.7 }, { name: 'Iron Lungs', of: 'longest in the light', score: t => t.still / 5 },
  { name: 'Sticky Fingers', of: 'took the money', score: t => t.money / 45 }, { name: 'Great Escaper', of: 'out before dawn', score: t => t.escaped * 1.2 }, { name: 'So Close', of: 'searched and missed', score: t => t.close * 0.6 },
  { name: 'Fibber', of: 'sent a hunter the wrong way', score: t => t.lies * 1.1 }, { name: 'Heavy Breather', of: 'heard the most', score: t => t.puffs * 0.5 }, { name: 'Good Boy', of: 'always there for the catch', score: t => t.help * 0.6 },
];

const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)], two = (n: number) => Math.round(n * 100) / 100;
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const place = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < N;
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const cast = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const all = <X>(s: State, f: (i: number) => X): X[] => s.order.map((_, i) => f(i));
/** a computer looks after anybody whose phone has gone */
const auto = (p: Player) => p.bot || !p.online;
const secs = (s: State, now: number) => ('at' in s.phase ? (now - s.phase.at) / T.sec : 0);
export const hiding = (q: Night) => q.role.map((r, i) => (r === 0 && !q.away[i] ? i : -1)).filter(i => i >= 0);
export const hunting = (q: Night) => q.role.map((r, i) => (r === 1 ? i : -1)).filter(i => i >= 0);

// ---------- the lobby ----------
const blank = (): Tally => ({ hours: 0, caught: 0, help: 0, money: 0, escaped: 0, close: 0, still: 0, puffs: 0, lies: 0, hunted: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'dawn', v: 1, players: {}, settings: { nights: 3, clock: 24, scares: 1 }, phase: { k: 'lobby' }, order: [], n: 0, night: null, ready: [], seen: 0, sent: 0 };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => (p.bot ? !p.fill : p.online)).forEach(p => { s.players[p.rid] = { ...p, pts: 0, got: 0, led: 0, sum: blank() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { const p = s.players[rid], bots = everyone(s).filter(q => q.bot && q.rid !== rid).length; Object.assign(p, { icon: freeIcon(s, 0, rid), pts: 0, got: 0, led: 0, sum: blank() }); if (p.bot) p.level = (bots + 1) % LEVELS.length; }
function canStart(s: State) { return everyone(s).length ? '' : 'Join in with your phone first'; }
function start(s: State, now: number) {
  while (everyone(s).length < FEWEST) { const had = new Set(Object.keys(s.players)); addBot(RULES, s); const k = Object.keys(s.players).find(r => !had.has(r)); if (!k) break; s.players[k].fill = true; }
  s.order = shuffle(everyone(s)).map(p => p.rid); everyone(s).forEach(p => { p.pts = p.got = p.led = 0; p.sum = blank(); }); s.n = 0; dusk(s, now);
}
function to(s: State, k: Exclude<Phase['k'], 'lobby'>, now: number) { s.phase = { k, at: now }; s.ready = []; s.seen = now; s.v++; }

// ---------- a night ----------
/** who hunts first: people before computers, and whoever has done it least */
export function leaders(s: State): number[] { const ps = cast(s), l = shuffle(ps.map((_, i) => i)); return l.sort((a, b) => ps[a].led + (ps[a].bot ? 0.5 : 0) - ps[b].led - (ps[b].bot ? 0.5 : 0)).slice(0, hunters(ps.length)); }
function dusk(s: State, now: number) {
  const lead = leaders(s), zero = () => all(s, () => 0), none = () => all(s, () => -1), hours = HOURS; lead.forEach(i => { s.players[s.order[i]].led++; });
  const rich = shuffle(PLACES.map((_, i) => i).filter(i => i !== SQUARE)).slice(0, 5);
  s.night = {
    hour: 0, hours, role: all(s, i => (lead.includes(i) ? 1 : 0)), at: all(s, i => (lead.includes(i) ? SQUARE : -1)), spot: none(), was: all(s, i => (lead.includes(i) ? SQUARE : -1)), stay: zero(), away: all(s, () => false), begun: lead, carry: zero(), won: zero(), pick: none(), hide: none(), lie: none(), lied: all(s, () => false),
    bags: rich.map((p, i) => ({ p, k: Math.floor(Math.random() * SPOTS), val: [40, 30, 30, 20, 20][i], taken: false })), cams: shuffle(ROADS.map((_, i) => i)).slice(0, 7), gate: any(GATES), told: false, clues: [], old: [], bodies: [], puffs: [], opens: [], path: all(s, () => []), out: none(), stories: [], belief: brain.dawnBelief(s.order.length - lead.length), think: [], full: 0,
  };
  s.players && cast(s).forEach(p => { p.got = 0; }); to(s, 'brief', now);
}
/** where a hider may go this hour. On the first they may be anywhere but the square, where the hunters start */
export const options = (q: Night, i: number) => (q.role[i] === 1 ? reach(q.at[i]) : q.at[i] < 0 ? PLACES.map((_, p) => p).filter(p => p !== SQUARE) : [q.at[i], ...NEXT[q.at[i]]]);
function choosing(s: State, now: number) { const q = s.night!; q.old = q.clues; q.clues = []; q.pick = all(s, () => -1); q.hide = all(s, () => -1); q.lie = all(s, () => -1); q.think = all(s, () => 1.5 + Math.random() * 4.5); q.puffs = []; q.opens = []; q.bodies = []; q.full = 0; to(s, 'choose', now); }
const decided = (q: Night, i: number) => q.away[i] || (q.role[i] === 1 ? q.pick[i] >= 0 : q.pick[i] >= 0 && q.hide[i] >= 0);
/** the computer chooses for its own, and for anybody who didn't */
function choose(s: State, i: number) { const q = s.night!; if (q.away[i]) return; const lv = s.players[s.order[i]].level; if (q.role[i] === 1) { if (q.pick[i] < 0) q.pick[i] = brain.search(q, i, lv); } else { if (q.pick[i] < 0) { q.pick[i] = brain.flee(q, i, lv); if (s.players[s.order[i]].bot && !q.lied[i] && q.lie[i] < 0) q.lie[i] = brain.fib(q, i, lv); } if (q.hide[i] < 0) q.hide[i] = brain.crouch(q, i, lv); } s.v++; }

/** everybody moves at once, and the town gives somebody away */
function move(s: State, now: number) {
  const q = s.night!, H = hunting(q), F = hiding(q), C = q.clues; cast(s).forEach((_, i) => { if (!decided(q, i)) choose(s, i); });
  q.was = q.at.slice(); q.at = q.at.map((a, i) => (q.away[i] ? a : q.pick[i])); q.spot = q.spot.map((a, i) => (q.role[i] === 1 ? -1 : q.hide[i]));
  F.forEach(i => { const a = q.was[i], b = q.at[i]; q.stay[i] = a === b ? q.stay[i] + 1 : 0; if (a >= 0 && a !== b && q.cams.includes(road(a, b))) push(C, { k: 'cam', a: road(a, b), b: -1, by: -1 }); if (q.stay[i] >= 1) push(C, { k: 'seen', a: b, b: -1, by: -1 }); });
  // snow keeps footprints: where a hunter arrives, they show who has just left, and which way
  Array.from(new Set(H.map(i => q.at[i]))).forEach(p => { const just = F.filter(i => q.was[i] === p && q.at[i] !== p); just.forEach(i => push(C, { k: 'prints', a: p, b: q.at[i], by: -1 })); if (!just.length && F.some(i => { const l = q.path[i]; return l.length > 1 && l[l.length - 2] === p && q.at[i] !== p; })) push(C, { k: 'warm', a: p, b: -1, by: -1 }); });
  // nobody saw anything? Somebody always has, so the hunters are never without a clue
  if (F.length && !C.length) push(C, { k: 'seen', a: q.at[any(F)], b: -1, by: -1 });
  F.forEach(i => { if (q.lie[i] >= 0) { q.lied[i] = true; if (!C.some(c => c.k === 'seen' && c.a === q.lie[i])) C.push({ k: 'seen', a: q.lie[i], b: -1, by: i }); } }); shuffle(C); C.sort((a, b) => Number(a.k !== 'cam') - Number(b.k !== 'cam'));
  cast(s).forEach((_, i) => { if (!q.away[i]) q.path[i].push(q.at[i]); }); brain.heard(q); to(s, 'go', now);
}
function push(l: Clue[], c: Clue) { if (!l.some(x => x.k === c.k && x.a === c.a && x.b === c.b)) l.push(c); }
export const goFor = (q: { clues: Clue[] }) => T.go + T.clue * Math.min(4, q.clues.length);

// ---------- the search ----------
function enter(s: State, now: number) {
  const q = s.night!; q.bodies = all(s, i => ({ x: 0.5, y: 0.55, opened: -1, openAt: 0, doors: hunting(q).length > 1 ? 1 : ALONE, hold: false, air: 1, gasp: 0, heard: 0, puffAt: -9, lit: 0, bot: auto(s.players[s.order[i]]) ? brain.mind(q, i, s.players[s.order[i]].level) : null })); to(s, 'search', now);
}
function pull(s: State, q: Night, i: number, k: number, t: number) { const b = q.bodies[i]; if (b.opened >= 0 || b.doors < 1 || q.role[i] !== 1 || t > SEARCH || q.opens.some(o => o.p === q.at[i] && o.k === k)) return; b.opened = k; b.openAt = two(t); b.x = AT[k][0]; b.y = AT[k][1]; s.v++; }
/** a door comes open. Whoever is behind it hunts from now on */
function reveal(s: State, q: Night, i: number, t: number) {
  const b = q.bodies[i], p = q.at[i], found = hiding(q).filter(j => q.at[j] === p && q.spot[j] === b.opened), mates = hunting(q).filter(j => j !== i && q.at[j] === p), me = s.players[s.order[i]];
  q.opens.push({ id: q.opens.length + 1, by: i, p, k: b.opened, t: two(t), found }); b.doors--; b.opened = -1; if (b.bot) b.bot.tried.push(q.opens[q.opens.length - 1].k); if (found.length) found.forEach(j => {
    q.role[j] = 1; q.out[j] = q.hour; q.won[i] += PAY.found + q.carry[j]; q.carry[j] = 0; me.sum.caught++; mates.forEach(m => { q.won[m] += PAY.help; s.players[s.order[m]].sum.help++; }); q.stories.push({ hour: q.hour, who: j, by: i, p, k: q.spot[j], secs: 0, how: 'caught' }); if (q.hour >= TOLD) q.told = true;
    q.belief = q.belief.map((x, z) => (z === p ? Math.max(0, x - 1) : x));
  }); s.v++;
}
/** one small step of a search. True when it is over */
function tick(s: State, q: Night, t: number, dt: number): boolean {
  const H = hunting(q).filter(i => q.out[i] !== q.hour), F = hiding(q);
  for (const i of H) { const b = q.bodies[i], p = s.players[s.order[i]]; if (auto(p) && b.opened < 0 && b.doors) { if (!b.bot) b.bot = brain.mind(q, i, p.level); const k = brain.torch(q, i, t, dt); if (k >= 0) pull(s, q, i, k, t); } if (b.opened >= 0 && t >= b.openAt + CREAK) reveal(s, q, i, t); }
  for (const i of F) {
    const b = q.bodies[i], p = s.players[s.order[i]], over = H.filter(h => q.at[h] === q.at[i] && lights(q.bodies[h].x, q.bodies[h].y, q.spot[i])); if (auto(p)) { if (!b.bot) b.bot = brain.mind(q, i, p.level); b.hold = brain.breath(b, over.length > 0, t); }
    const holds = b.hold && t >= b.gasp; if (holds) { b.air -= dt / AIR; if (b.air <= 0) { b.air = 0; b.gasp = t + GASP; } } else b.air = Math.min(1, b.air + dt / REST);
    if (over.length) { b.lit += dt; if (!holds) { b.heard += dt; if (b.heard > HEARD && t > b.puffAt + 1.6) { b.puffAt = t; b.heard = 0; q.puffs.push({ id: q.puffs.length + 1, p: q.at[i], k: q.spot[i], t: two(t) }); p.sum.puffs++; s.v++; } } } else b.heard = Math.max(0, b.heard - dt * 0.5);
  }
  const done = H.every(i => !q.bodies[i].doors), last = q.opens.reduce((m, o) => Math.max(m, o.t), 0); if (done) return t > last + 1.6; return t >= SEARCH && !H.some(i => q.bodies[i].opened >= 0);
}
/** the hour is over: money, near misses, and the way out */
function strike(s: State, now: number) {
  const q = s.night!, last = q.hour === q.hours - 1; cast(s).forEach((p, i) => {
    if (q.away[i]) return; const b = q.bodies[i]; if (q.role[i] === 1) { p.sum.hunted++; if (q.begun.includes(i)) q.won[i] += PAY.lead; return; }
    p.sum.hours++; q.won[i] += PAY.hour; const by = hunting(q).filter(h => q.at[h] === q.at[i] && q.out[h] !== q.hour); p.sum.still = Math.max(p.sum.still, two(b.lit)); if (by.length) { p.sum.close++; q.stories.push({ hour: q.hour, who: i, by: by[0], p: q.at[i], k: q.spot[i], secs: Math.round(b.lit * 10) / 10, how: 'close' }); }
    const g = q.bags.filter(x => !x.taken && x.p === q.at[i] && x.k === q.spot[i])[0]; if (g) { g.taken = true; q.carry[i] += g.val; p.sum.money += g.val; push(q.clues, { k: 'gone', a: g.p, b: -1, by: -1 }); }
    if (last && q.at[i] === q.gate) { q.away[i] = true; q.won[i] += PAY.out; p.sum.escaped++; q.stories.push({ hour: q.hour, who: i, by: -1, p: q.gate, k: 0, secs: 0, how: 'escaped' }); }
  });
  q.clues.filter(c => c.k === 'seen' && c.by >= 0).forEach(c => { if (q.hour + 1 < q.hours) q.stories.push({ hour: q.hour, who: c.by, by: -1, p: c.a, k: 0, secs: 0, how: 'lie' }); });
  brain.emptied(q); to(s, 'after', now);
}
function daybreak(s: State, now: number) {
  const q = s.night!; cast(s).forEach((p, i) => { if (q.role[i] === 0 && !q.away[i]) q.won[i] += PAY.free; q.won[i] += q.carry[i]; p.got = q.won[i]; p.pts += p.got; });
  // a lie that somebody drove to: the hour after it was told, a hunter was there
  q.stories.filter(x => x.how === 'lie').forEach(x => { const h = q.path.findIndex((l, i) => i !== x.who && q.role[i] === 1 && (q.begun.includes(i) || q.out[i] <= x.hour) && l[x.hour + 1] === x.p); if (h >= 0) { x.by = h; s.players[s.order[x.who]].sum.lies++; } }); to(s, 'dawn', now);
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid) || !a) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return; }
  const i = s.order.indexOf(rid), q = s.night; if (i < 0 || !q || a.at !== ('at' in ph ? ph.at : 0)) return;
  if (a.k === 'ready') { if ((ph.k === 'brief' || ph.k === 'dawn') && !s.ready.includes(rid)) { s.ready.push(rid); s.v++; } return; }
  if (ph.k === 'choose' && !q.away[i]) {
    if (a.k === 'pick' && place(a.p) && options(q, i).includes(a.p)) { if (q.pick[i] !== a.p) q.hide[i] = -1; q.pick[i] = a.p; if (q.role[i] === 1) q.hide[i] = -1; }
    else if (a.k === 'hide' && q.role[i] === 0 && q.pick[i] >= 0 && Number.isInteger(a.s) && a.s >= 0 && a.s < SPOTS && a.p === q.pick[i]) q.hide[i] = a.s;
    else if (a.k === 'lie' && q.role[i] === 0 && !q.lied[i] && q.hour > 0 && (a.p === -1 || place(a.p))) q.lie[i] = a.p;
    else return; q.full = now; s.v++; return;
  }
  if (ph.k !== 'search') return; const b = q.bodies[i], t = secs(s, now); if (!b) return;
  if (q.role[i] === 1 && q.out[i] !== q.hour) {
    if (b.opened >= 0 || !b.doors) return; if (a.k === 'torch' || a.k === 'open') { if (typeof a.x === 'number' && typeof a.y === 'number' && isFinite(a.x) && isFinite(a.y)) { b.x = clamp(a.x); b.y = clamp(a.y); } }
    if (a.k === 'open' && Number.isInteger(a.s) && a.s >= 0 && a.s < SPOTS) pull(s, q, i, a.s, t);
  } else if (a.k === 'hold' && typeof a.on === 'boolean') { b.hold = a.on; s.v++; }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const q = s.night!, people = cast(s).some(p => !auto(p));
  switch (ph.k) {
    case 'choose': return ph.at + (people ? (Number(s.settings.clock) / 24) * T.choose + (q.hour === 0 && s.n === 0 ? T.choose / 2 : 0) : T.sec * 6.2);
    case 'go': return ph.at + goFor(q); case 'search': return ph.at + T.search; case 'after': return ph.at + (q.opens.some(o => o.found.length) ? T.found : T.after); case 'brief': return ph.at + (people ? T.brief : T.sec * 6); default: return ph.at + (people ? T.dawn : T.sec * 9);
  }
}
function advance(s: State, now: number): boolean {
  const ph = s.phase, v = s.v, q = s.night; if (ph.k === 'lobby' || ph.k === 'over' || !q) return false; const ps = cast(s), people = ps.filter(p => !auto(p));
  if (ph.k === 'search') {
    const from = secs(s, s.seen), t = secs(s, now), n = Math.max(1, Math.min(200, Math.ceil((t - from) / 0.06))); s.seen = now;
    for (let k = 1; k <= n; k++) if (tick(s, q, from + ((t - from) * k) / n, (t - from) / n)) { strike(s, now); return true; }
    if (now - s.sent >= 100) { s.sent = now; s.v++; } return s.v !== v;
  }
  const late = now >= deadline(s);
  if (ph.k === 'choose') {
    const t = secs(s, now); ps.forEach((p, i) => { if (auto(p) && !decided(q, i) && t > q.think[i]) choose(s, i); });
    // a moment to change your mind, once everybody has chosen
    if (late || (ps.every((_, i) => decided(q, i)) && t > 3 && now > q.full + 1.6 * T.sec)) { move(s, now); return true; } return s.v !== v;
  }
  if (ph.k === 'brief' || ph.k === 'dawn') { if (!late && !(people.length && people.every(p => s.ready.includes(p.rid)) && now > ph.at + T.sec)) return false; } else if (!late) return false;
  switch (ph.k) {
    case 'brief': choosing(s, now); break;
    case 'go': enter(s, now); break;
    case 'after': if (q.hour + 1 >= q.hours || !hiding(q).length) daybreak(s, now); else { q.hour++; choosing(s, now); } break;
    default: if (s.n + 1 >= Number(s.settings.nights)) to(s, 'over', now); else { s.n++; dusk(s, now); }
  }
  return true;
}

// ---------- what each screen may see ----------
export function awards(s: State): number[] {
  const ps = cast(s), out = ps.map(() => -1), l: [number, number, number][] = []; ps.forEach((p, i) => AWARDS.forEach((a, k) => { const x = a.score(p.sum), m = Math.max(...ps.map(q => a.score(q.sum))); l.push([m > 0 ? x / m + (x === m ? 0.5 : 0) + Math.min(1, m) * 0.2 : 0, i, k]); }));
  l.sort((a, b) => b[0] - a[0]).forEach(([, i, k]) => { if (out[i] < 0 && !out.includes(k)) out[i] = k; }); return out;
}
export function viewFor(s: State, rid: string | null): View {
  const ps = cast(s), ph = s.phase, q = s.night, open = ph.k === 'dawn' || ph.k === 'over', aw = ph.k === 'over' ? awards(s) : [], me = rid && ph.k !== 'lobby' ? s.order.indexOf(rid) : -1, inside = ph.k === 'search' || ph.k === 'after', H = q ? hunting(q) : [];
  /** whose the lie was is for the morning */
  const hush = (l: Clue[]) => l.map(c => ({ ...c, by: -1 }));
  const v: View = {
    game: 'dawn', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, n: s.n, total: Number(s.settings.nights),
    players: ps.map((p, i) => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, pts: p.pts, got: open ? p.got : 0, award: aw.length ? aw[i] : -1 })),
    night: q ? {
      hour: q.hour, hours: q.hours, role: q.role, at: q.at.map((a, i) => (open || q.role[i] === 1 ? a : -1)), from: q.was.map((a, i) => (open || (q.role[i] === 1 && q.out[i] !== q.hour) ? a : -1)), away: open ? q.away : q.away.map(() => false), bags: q.bags.filter(b => !b.taken).map(b => ({ p: b.p, k: b.k, val: b.val })), cams: q.cams, told: q.told, clues: ph.k === 'choose' ? [] : hush(q.clues), old: hush(q.old),
      in: all(s, i => ph.k === 'choose' && decided(q, i)), torch: inside ? H.filter(i => q.out[i] !== q.hour).map(i => [i, two(q.bodies[i].x), two(q.bodies[i].y)]) : [], puffs: inside ? q.puffs : [], opens: inside ? q.opens : [], gate: open ? q.gate : -1, path: open ? q.path : [], out: q.out, stories: open ? q.stories : [], won: open ? q.won : [], first: q.begun,
    } : null,
    ready: s.ready.map(x => s.order.indexOf(x)),
  };
  if (me >= 0 && rid && q) {
    const hunt = q.role[me] === 1, b = q.bodies[me]; v.you = { rid, me, role: q.role[me], at: q.at[me], spot: q.spot[me], pick: q.pick[me], hide: q.hide[me], stay: q.stay[me], gate: hunt ? (q.told ? q.gate : -1) : q.hour >= TOLD ? q.gate : -1, liar: !hunt && !q.lied[me] && q.hour > 0, lie: hunt ? -1 : q.lie[me], carry: q.carry[me], air: b ? two(b.air) : 1, hold: !!b && b.hold, gasp: !!b && secs(s, s.seen) < b.gasp, mates: hunt && ph.k === 'choose' ? all(s, i => (i !== me && q.role[i] === 1 ? q.pick[i] : -1)) : [], opened: b ? b.opened : -1, doors: b ? b.doors : 0 };
    // somebody who has just been found still sees the door they were behind
  }
  return v;
}

export const RULES: GameRules<State, View> = {
  id: 'dawn', dir: 'dawn/', title: 'Hide Till Dawn', tagline: 'Hide in the snowy town. Hold your breath.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Frost', 'Creep', 'Lantern', 'Shade', 'Wick', 'Hush', 'Tread', 'Shivers'],
  settings: [
    { key: 'nights', label: 'Nights', opts: [{ name: 'Two', small: 'About 10 minutes', v: 2 }, { name: 'Three', small: 'About 15 minutes', v: 3 }, { name: 'Four', small: 'About 20 minutes', v: 4 }] },
    { key: 'clock', label: 'Thinking time', opts: [{ name: 'Quick', small: '15 seconds', v: 15 }, { name: 'Normal', small: '24 seconds', v: 24 }, { name: 'Calm', small: '45 seconds', v: 45 }] },
    { key: 'scares', label: 'Scares', opts: [{ name: 'Gentle', small: 'No screams', v: 0 }, { name: 'Spooky', small: 'Jumps when found', v: 1 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) { const gone = Math.max(0, now - s.seen); if (s.phase.k === 'search') { s.phase.at += gone; s.seen = now; } else if (s.phase.k !== 'over') s.phase.at = now; } },
  speedUp(by) { for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] /= by; },
};
export { FAR };
