// Prickle Dash: hedgehogs hop over five lanes of road and five of canal to the garden gates, all at once.
// Everything that moves on a lane is worked out from the time and a number, so nobody has to be told where the traffic is.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const COLS = 33, ROWS = 13, SPAN = COLS + 9;
/** the middles of the five gates, and how far off the middle still gets in */
export const GATES = [3.5, 9.75, 16, 22.25, 28.5], WIDE = 1.25;
export type Kind = 'car' | 'van' | 'bus' | 'bike' | 'log' | 'barge' | 'pads';
export interface Lane { kind: Kind; /** cells a second, right is + */ v: number; len: number; at: number[] }
const LEN: Record<Kind, number> = { car: 2.1, van: 2.7, bus: 4.4, bike: 1.3, log: 4.2, barge: 6.6, pads: 3.2 };
export const isRoad = (y: number) => y >= 7 && y <= 11, isWater = (y: number) => y >= 1 && y <= 5;
const memo = new Map<string, (Lane | null)[]>();
/** the lanes of a level, from the garden down to where everybody starts */
export function lanes(seed: number, level: number, pace: number): (Lane | null)[] {
  const key = [seed, level, pace].join(), old = memo.get(key); if (old) return old; const r = dice(seed * 17 + level * 101 + 3), fast = [0.62, 1, 1.3][pace] * (1 + Math.min(6, level) * 0.09), out: (Lane | null)[] = []; let way = r() < 0.5 ? 1 : -1;
  for (let y = 0; y < ROWS; y++) {
    if (!isRoad(y) && !isWater(y)) { out.push(null); continue; } way = -way; const water = isWater(y), kind: Kind = water ? (['pads', 'barge', 'log'] as const)[(y + level) % 3] : y === 7 ? 'bus' : y === 11 ? 'bike' : r() < 0.4 ? 'van' : 'car', len = LEN[kind];
    const v = way * fast * (water ? 1.5 + r() * 1.3 : kind === 'bus' ? 2.6 + r() : kind === 'bike' ? 3 + r() * 1.5 : 3 + r() * 2.6), n = water ? (kind === 'barge' ? 5 : kind === 'log' ? 6 : 7) : kind === 'bus' ? 3 : pace ? 5 : 4, slot = SPAN / n, slack = Math.max(0, slot - len - (water ? 1.6 : 3.4)), at = Array.from({ length: n }, (_, i) => i * slot + r() * slack); out.push({ kind, v, len, at });
  }
  if (memo.size > 30) memo.clear(); memo.set(key, out); return out;
}
/** the left end of each thing on a lane */
export const things = (l: Lane, t: number) => l.at.map(a => (((a + l.v * t) % SPAN) + SPAN) % SPAN - l.len);
/** what is under this spot: the thing's number, or -1. room: how much may hang over */
export function under(l: Lane, t: number, x: number, room: number) { const at = things(l, t); for (let k = 0; k < at.length; k++) if (x > at[k] - room && x < at[k] + l.len + room) return k; return -1; }

export interface Hog { i: number; x: number; y: number; /** where the hop began, and how much of it is done */ x0: number; y0: number; hop: number; d: number; stick: number; /** a push of the stick not used yet */ push: number; wait: number; out: number; how: number; safe: number; curl: number; rest: number; top: number; think: number }
export interface Street extends World { die: number; seed: number; pace: number; level: number; stage: 'ready' | 'go' | 'stop'; clock: number; h: Hog[]; gates: number[]; apple: number; next: number; fresh: number; homes: number[]; ouch: number[] }
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const SECS = 80, HOP = 0.13, AGAIN = 0.2;
export const PTS = { row: 10, home: 150, apple: 100, all: 50 };
const spot = (n: number, i: number) => 16 + (i - (n - 1) / 2) * 3.2;
function begin(w: Street, h: Hog) { Object.assign(h, { x: spot(w.h.length || w.who.length, h.i), y: 12, x0: 0, y0: 12, hop: 1, d: 3, push: -1, wait: 0, curl: 0, top: 12 }); h.x0 = h.x; }
function make(who: Who[], o: Opts): Street {
  const w: Street = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, level: 0, stage: 'ready', clock: 3.4, h: [], gates: GATES.map(() => -1), apple: -1, next: 8, fresh: 0, homes: who.map(() => 0), ouch: who.map(() => 0) };
  w.h = who.map(q => ({ i: q.i, x: 0, y: 12, x0: 0, y0: 12, hop: 1, d: 3, stick: -1, push: -1, wait: 0, out: 0, how: 0, safe: 0, curl: 0, rest: 0, top: 12, think: 0 })); w.h.forEach(h => begin(w, h)); say(w, 'ready'); return w;
}
const lay = (w: Street) => lanes(w.seed, w.level, w.pace);
function hurt(w: Street, h: Hog, how: number) { h.out = 1.7; h.how = how; w.ouch[h.i]++; say(w, how ? 'splash' : 'bump', h.x * 10, h.y * 10, h.i); }
function hop(w: Street, h: Hog, d: number) {
  const nx = h.x + DIRS[d][0], ny = h.y + DIRS[d][1]; h.d = d; if (ny >= ROWS || nx < 0 || nx > COLS - 1) return;
  if (ny === 0) { const g = GATES.findIndex((q, k) => Math.abs(q - nx) < WIDE && w.gates[k] < 0); if (g < 0) { h.wait = AGAIN; say(w, 'hedge', h.x * 10, h.y * 10, h.i); return; } }
  h.x0 = h.x; h.y0 = h.y; h.x = nx; h.y = ny; h.hop = 0; h.wait = AGAIN; say(w, 'hop', nx * 10, ny * 10, h.i);
}
function landed(w: Street, h: Hog) {
  if (h.y < h.top) { h.top = h.y; w.pts[h.i] += PTS.row; } if (h.y) return; const g = GATES.reduce((b, q, k) => (Math.abs(q - h.x) < Math.abs(GATES[b] - h.x) ? k : b), 0);
  if (w.gates[g] >= 0) { h.y = 1; h.y0 = 1; return; } // somebody was quicker
  w.gates[g] = h.i; w.homes[h.i]++; let n = PTS.home; if (w.apple === g) { n += PTS.apple; w.apple = -1; } w.pts[h.i] += n; say(w, 'home', GATES[g] * 10, 0, h.i, n); begin(w, h); h.safe = 0.5;
  if (w.gates.every(q => q >= 0)) { for (const q of new Set(w.gates)) w.pts[q] += PTS.all; w.fresh = 1.4; say(w, 'full', 160, 0, h.i, PTS.all); }
}
function step(w: Street) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  if (w.fresh > 0 && (w.fresh -= DT) <= 0) { w.gates = GATES.map(() => -1); w.level++; w.apple = -1; for (const h of w.h) if (h.out <= 0) { if (h.y < 12) { begin(w, h); } h.safe = 1; } say(w, 'level', 0, 0, -1, w.level + 1); }
  if ((w.next -= DT) <= 0) { const free = w.gates.map((g, k) => (g < 0 ? k : -1)).filter(k => k >= 0); w.apple = w.apple < 0 && free.length ? free[Math.floor(roll(w) * free.length)] : -1; w.next = 7; }
  const L = lay(w);
  for (const h of w.h) {
    if (h.out > 0) { if ((h.out -= DT) <= 0) { h.out = 0; begin(w, h); h.safe = 0.5; } continue; }
    h.safe = Math.max(0, h.safe - DT); h.curl = Math.max(0, h.curl - DT); h.rest = Math.max(0, h.rest - DT); h.wait -= DT;
    if (h.hop < 1) { h.hop = Math.min(1, h.hop + DT / HOP); if (h.hop >= 1) { landed(w, h); } }
    else if (h.curl <= 0 && h.wait <= 0 && w.fresh <= 0) { const d = h.push >= 0 ? h.push : h.stick; h.push = -1; if (d >= 0) hop(w, h, d); }
    const l = L[h.y]; if (!l || h.out > 0) continue; const water = isWater(h.y);
    if (water) { if (h.hop < 1) continue; if (under(l, w.t, h.x, 0.25) < 0) { hurt(w, h, 1); continue; } h.x += l.v * DT; h.x0 = h.x; if (h.x < -0.4 || h.x > COLS - 0.6) hurt(w, h, 1); }
    else if (h.safe <= 0 && h.hop > 0.5 && h.curl <= 0 && under(l, w.t, h.x, 0.22) >= 0) hurt(w, h, 0);
  }
}
function curl(w: Street, h: Hog) { if (h.rest > 0 || h.out > 0 || h.hop < 1 || isWater(h.y) || w.stage !== 'go') return; h.curl = 1.1; h.rest = 7; say(w, 'curl', h.x * 10, h.y * 10, h.i); }
/** would it be all right to be here, from a moment's time until a little after? */
function fine(w: Street, L: (Lane | null)[], x: number, y: number, from: number, to: number, care: number) {
  const l = L[y]; if (!l) return true; if (isWater(y)) { const t = w.t + from; return under(l, t, x, -0.15 * care) >= 0 && x + l.v * 0.5 > 0.3 && x + l.v * 0.5 < COLS - 1.3; } for (let t = from; t <= to; t += 0.08) if (under(l, w.t + t, x, 0.35 * care) >= 0) return false; return true;
}
function think(w: Street, i: number, level: number) {
  const h = w.h[i]; if (h.out > 0 || h.hop < 1 || w.stage !== 'go' || w.t < h.think) return; h.think = w.t + [0.34, 0.2, 0.12][level]; h.stick = -1; const L = lay(w), care = roll(w) < [0.16, 0.05, 0.01][level] ? -0.6 : 1, l = L[h.y], ride = l && isWater(h.y) ? l.v : 0;
  const ok = (d: number) => { const x = h.x + DIRS[d][0] + ride * 0.02, y = h.y + DIRS[d][1]; return y < ROWS && x >= 0 && x < COLS - 1 && fine(w, L, x, y, HOP + 0.02, HOP + 0.42, care); };
  const free = GATES.filter((_, k) => w.gates[k] < 0), up = L[1]!, goal = free.length ? free.reduce((b, q) => (Math.abs(q - h.x) < Math.abs(b - h.x) ? q : b)) : 16, side = goal > h.x ? 0 : 2;
  if (h.y === 6 && free.length && Math.abs(goal - h.x) > 3) { h.push = side; return; } // along the towpath, until the gate is near
  if (h.y === 1) { const g = GATES.map((q, k) => ({ q, k })).filter(o => w.gates[o.k] < 0); if (g.some(o => Math.abs(o.q - h.x) < WIDE - 0.15)) { h.push = 3; return; } const to = g.sort((a, b) => Math.abs(a.q - h.x - ride) - Math.abs(b.q - h.x - ride))[0], d = to && to.q > h.x ? 0 : 2; if (to && ok(d)) { h.push = d; return; } const out = ride > 0 ? 2 : 0; if ((h.x > COLS - 5 || h.x < 4) && !ok(out) && ok(1)) h.push = 1; else if (h.x > COLS - 5 || h.x < 4) h.push = ok(out) ? out : -1; return; }
  const high = (h.x - goal) * -Math.sign(up.v), hold = h.y === 2 && free.length > 0 && (high < -0.5 || high > 9); // step onto the last boat upstream of the gate, and let it do the work
  if (!hold && ok(3)) { h.push = 3; return; } const edge = ride && (ride > 0 ? h.x > COLS - 7 : h.x < 6); if (edge) { const b = ride > 0 ? 2 : 0; h.push = ok(b) ? b : ok(1) ? 1 : -1; return; }
  if (isRoad(h.y) && !fine(w, L, h.x, h.y, 0, 0.5, 1)) { const d = [0, 2, 1].find(ok); if (d !== undefined) h.push = d; else curl(w, h); return; } if (roll(w) < 0.12) { const d = roll(w) < 0.5 ? 0 : 2; if (ok(d)) h.push = d; }
}
const r2 = (x: number) => Math.round(x * 100) / 100;
export interface SHog { i: number; x: number; y: number; up: number; d: number; out: number; how: number; safe: boolean; curl: boolean; rest: number }
export interface Snap { t: number; stage: number; clock: number; seed: number; level: number; pace: number; gates: number[]; apple: number; full: boolean; h: SHog[]; pts: number[]; ev: World['ev'] }
export const PRICKLE: Rules<Street, Snap> = {
  id: 'prickle', four: true, buttons: [{ id: 'curl', label: 'Curl', colour: '#3f9e54', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const h = w.h[i], d = m.x > 0 ? 0 : m.x < 0 ? 2 : m.y < 0 ? 1 : m.y > 0 ? 3 : -1; if (d >= 0 && d !== h.stick) h.push = d; h.stick = d; if (taps[0]) curl(w, h); },
  role: () => 'hedgehog',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, level: w.level, pace: w.pace, gates: w.gates.slice(), apple: w.apple, full: w.fresh > 0, pts: w.pts.slice(), ev: w.ev.slice(-9), h: w.h.map(h => ({ i: h.i, x: r2(h.x0 + (h.x - h.x0) * h.hop), y: r2(h.y0 + (h.y - h.y0) * h.hop), up: r2(h.hop < 1 ? Math.sin(h.hop * Math.PI) : 0), d: h.d, out: r2(h.out), how: h.how, safe: h.safe > 0, curl: h.curl > 0, rest: r2(h.rest) })) }),
};
