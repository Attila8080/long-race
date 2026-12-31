// Coast Road: a drive along the sea against the clock. Everybody is on the same road and in the same picture, so a car that falls too far behind is flown up to the others.
// Places along the road are counted in slices; across it, -1 and 1 are the edges. The road comes from the seed, so nobody has to be told about it.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const STAGES = 5, LONG = 1080, END = STAGES * LONG, SPAN = 38, FAST = 56;
export interface Road { bend: number[]; high: number[] }
const memo = new Map<number, Road>(), ease = (k: number) => k * k * (3 - 2 * k);
/** the bends and hills of a seed, slice by slice */
export function road(seed: number): Road {
  let r = memo.get(seed); if (r) return r; const d = dice(seed * 17 + 3), bend: number[] = [], high: number[] = []; let y = 0; const part = (n: number, b: number, up: number) => { const y0 = y; for (let i = 0; i < n; i++) { const k = i / n; bend.push(b * (k < 0.3 ? ease(k / 0.3) : k > 0.7 ? ease((1 - k) / 0.3) : 1)); high.push(y0 + up * ease(k)); } y = y0 + up; };
  part(90, 0, 0); while (bend.length < END + 400) { const st = Math.floor(bend.length / LONG), n = 70 + Math.floor(d() * 90), hard = 2 + st * 0.55; part(n, (d() < 0.5 ? -1 : 1) * (d() < 0.25 ? 0 : 1 + d() * hard), Math.max(-2600, Math.min(2600, (d() - 0.5) * 4600 - y * 0.3))); if (d() < 0.4) part(40, 0, 0); } r = { bend, high }; if (memo.size > 6) memo.clear(); memo.set(seed, r); return r;
}
export interface Car { i: number; z: number; x: number; v: number; steer: number; brake: boolean; go: boolean; fuel: number; turbo: number; spin: number; way: number; safe: number; lift: number; seen: number[]; goal: number; think: number }
/** k: 0 camper, 1 milk float, 2 tractor, 3 little car, 4 ice-cream van, 9 a cone */
export interface Thing { n: number; k: number; z: number; x: number; v: number }
export interface Coast extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; cam: number; leg: number; c: Car[]; o: Thing[]; made: number; ahead: number; cones: number; order: number[]; won: boolean; ouch: number[] }
export const PLACE = [800, 600, 450, 350, 275, 200, 150, 100];
function make(who: Who[], o: Opts): Coast {
  const n = who.length, w: Coast = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, cam: 0, leg: 0, c: [], o: [], made: 0, ahead: 130, cones: 70, order: [], won: false, ouch: who.map(() => 0) };
  w.c = who.map(q => ({ i: q.i, z: 8 + Math.floor((n - 1 - q.i) / 4) * 6, x: n < 2 ? 0 : -0.72 + ((q.i % 4) / (Math.min(4, n) - 1 || 1)) * 1.44, v: 0, steer: 0, brake: false, go: false, fuel: 1, turbo: 0, spin: 0, way: 1, safe: 0, lift: 0, seen: [], goal: 0, think: 0 })); say(w, 'ready'); return w;
}
const lead = (w: Coast) => Math.max(...w.c.map(c => c.z));
function spill(w: Coast, c: Car, hard: boolean) { if (c.safe > 0 || c.spin > 0) return; c.spin = hard ? 1 : 0.5; c.safe = c.spin + 1.3; c.way = c.x > 0 ? -1 : 1; c.v *= hard ? 0.3 : 0.62; c.turbo = 0; w.ouch[c.i]++; say(w, hard ? 'crash' : 'bump', c.x * 100, c.z, c.i); }
function drive(w: Coast, c: Car, R: Road, top: number) {
  if (c.lift > 0) { if ((c.lift -= DT) <= 0) { c.lift = 0; const on = w.c.filter(q => q !== c && !q.lift), z = on.length ? on.reduce((a, q) => a + q.z, 0) / on.length : c.z; c.z = Math.max(c.z, z - 3); c.x = 0; c.v = 0.85; c.safe = 2; say(w, 'back', 0, c.z, c.i); } return; }
  c.safe = Math.max(0, c.safe - DT); c.turbo = Math.max(0, c.turbo - DT); c.fuel = Math.min(3, c.fuel + DT * 0.11); const k = Math.floor(c.z), bend = R.bend[k] || 0, gap = top - c.z, near = w.c.some(q => q !== c && !q.lift && q.z > c.z + 1 && q.z < c.z + 12 && Math.abs(q.x - c.x) < 0.28), off = Math.abs(c.x) > 1.02;
  let max = (1 + Math.min(1, gap / SPAN) * 0.24 + (near ? 0.05 : 0) + (c.turbo > 0 ? 0.32 : 0)) * (off ? 0.5 : 1); if (c.brake) max *= 0.45; if (c.spin > 0) { c.spin -= DT; max = 0.45; c.x += c.way * 0.5 * DT; } c.v += Math.max(-1.6 * DT, Math.min((c.turbo > 0 ? 0.9 : 0.55) * DT, max - c.v));
  if (c.spin <= 0) c.x += c.steer * 1.75 * Math.min(1, c.v + 0.2) * DT; c.x -= (bend / 5) * c.v * c.v * [0.72, 0.95, 1.12][w.pace] * DT; c.x = Math.max(-1.7, Math.min(1.7, c.x));
  const z0 = c.z; c.z += c.v * FAST * [0.86, 1, 1.1][w.pace] * DT; if (Math.floor(c.z / 10) > Math.floor(z0 / 10)) w.pts[c.i] += 5; if (Math.abs(c.x) > 1.42 && c.v > 0.42 && Math.floor(c.z / 9) > Math.floor(z0 / 9)) spill(w, c, true);
}
function step(w: Coast) {
  w.t += DT; if (w.done) return; const R = road(w.seed); w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = [34, 28, 25][w.pace]; say(w, 'go'); } return; } if (w.stage === 'stop') { for (const c of w.c) if (!c.lift) { c.v = Math.max(w.won ? 0.35 : 0, c.v - DT * 0.5); c.z += c.v * FAST * DT; } w.cam += (Math.min(...w.c.map(c => c.z)) - 8 - w.cam) * 0.1; if (w.clock <= 0) w.done = true; return; }
  if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2.4; say(w, 'stop'); return; }
  const top = lead(w); for (const c of w.c) drive(w, c, R, top);
  for (const c of w.c) if (!c.lift && top - c.z > SPAN) { c.lift = 1.1; c.spin = 0; say(w, 'lift', c.x * 100, c.z, c.i); }
  if (w.ahead < top + 95) { const st = Math.floor(w.ahead / LONG); w.ahead += (31 - st * 2.6 - w.pace * 3) * (0.6 + roll(w) * 0.9); if (w.ahead < END - 40) { const k = Math.floor(roll(w) * 5); w.o.push({ n: w.made++, k, z: w.ahead, x: -0.75 + Math.floor(roll(w) * 4) * 0.5, v: [0.42, 0.3, 0.24, 0.52, 0.36][k] }); } }
  if (w.cones < top + 90) { w.cones += 60 + roll(w) * 70; const x = -0.75 + roll(w) * 1.5, b = (roll(w) - 0.5) * 0.12; if (w.cones < END - 40) for (let j = 0; j < 5; j++) w.o.push({ n: w.made++, k: 9, z: w.cones + j * 4, x: x + b * j, v: 0 }); }
  for (const o of w.o) { o.z += o.v * FAST * DT; for (const c of w.c) { if (c.lift || Math.abs(o.z - c.z) > 1.5 || o.z < -1) continue; const d = Math.abs(o.x - c.x); if (o.k === 9) { if (d < 0.23) { o.z = -99; w.pts[c.i] += 50; c.fuel = Math.min(3, c.fuel + 0.12); say(w, 'cone', c.x * 100, c.z, c.i, 50); break; } } else if (d < 0.25) { if (c.safe <= 0 && c.spin <= 0) { spill(w, c, false); c.z = o.z - 1.6; o.v = Math.min(0.8, o.v + 0.15); } } else if (d < 0.4 && c.safe <= 0 && c.v > 0.7 && !c.seen.includes(o.n)) { c.seen.push(o.n); if (c.seen.length > 8) c.seen.shift(); w.pts[c.i] += 50; say(w, 'close', c.x * 100, c.z, c.i, 50); } } }
  for (const a of w.c) for (const b of w.c) if (a.i < b.i && !a.lift && !b.lift && Math.abs(a.z - b.z) < 1.3 && Math.abs(a.x - b.x) < 0.27 && a.safe <= 0 && b.safe <= 0) { const s = a.x < b.x || (a.x === b.x && a.i % 2) ? -1 : 1; a.x += s * 0.9 * DT; b.x -= s * 0.9 * DT; if (roll(w) < 0.08) say(w, 'nudge', a.x * 100, a.z, a.i); }
  const low = Math.min(...w.c.filter(c => !c.lift).map(c => c.z), top); w.cam += (Math.max(low - 8, top - SPAN - 6) - w.cam) * 0.09; w.cam = Math.max(w.cam, 0); w.o = w.o.filter(o => o.z > w.cam && o.z < top + 260);
  const line = (w.leg + 1) * LONG; for (const c of w.c) if (!c.lift && c.z >= line && !w.order.includes(c.i)) { const p = w.order.length; w.order.push(c.i); w.pts[c.i] += PLACE[p]; say(w, p ? 'pass' : w.leg === STAGES - 1 ? 'finish' : 'check', c.x * 100, c.z, c.i, PLACE[p]); if (!p) { if (w.leg === STAGES - 1) w.won = true; else w.clock += [26, 21.5, 19][w.pace]; } }
  if (w.order.length && top > line + 60) { w.leg++; w.order = []; if (w.leg >= STAGES) { w.stage = 'stop'; w.clock = 3; say(w, 'stop'); } }
}
function think(w: Coast, i: number, level: number) {
  const c = w.c[i]; if (c.lift > 0 || w.stage !== 'go') { c.steer = 0; c.brake = false; return; } if (w.t < c.think) { return; } c.think = w.t + [0.24, 0.12, 0.06][level]; const R = road(w.seed), bend = R.bend[Math.floor(c.z + 14)] || 0; let best = 1e9; for (let j = 0; j < 9; j++) { const x = -0.88 + j * 0.22; let bad = Math.abs(x - c.x) * 0.6 + Math.abs(x - Math.sign(bend) * 0.3) * 0.25 + roll(w) * [1.1, 0.35, 0.08][level]; for (const o of w.o) { const far = o.z - c.z; if (far < -1 || far > 46) continue; const d = Math.abs(o.x - x); if (o.k === 9) { if (d < 0.2) bad -= 0.35; } else if (d < 0.42 && far < [18, 30, 46][level]) bad += (50 - far) * 0.09; } for (const q of w.c) if (q !== c && !q.lift && Math.abs(q.z - c.z) < 4 && Math.abs(q.x - x) < 0.3) bad += 0.5; if (bad < best) { best = bad; c.goal = x; } }
  const now = R.bend[Math.floor(c.z)] || 0, want = (c.goal - c.x) * [2.4, 3.6, 5][level] + (now / 5) * c.v * [0.35, 0.5, 0.56][level]; c.steer = Math.max(-1, Math.min(1, Math.round(want * 2) / 2)); c.brake = level > 0 && w.o.some(o => o.k < 9 && o.z > c.z && o.z - c.z < 7 && Math.abs(o.x - c.x) < 0.3); if (c.fuel >= 1 && c.turbo <= 0 && Math.abs(bend) < 1.6 && roll(w) < [0.02, 0.05, 0.12][level]) boost(w, c);
}
function boost(w: Coast, c: Car) { if (c.fuel < 1 || c.lift > 0 || c.spin > 0 || w.stage !== 'go') return; c.fuel -= 1; c.turbo = 1.5; say(w, 'turbo', c.x * 100, c.z, c.i); }
const r0 = Math.round, r1 = (x: number) => Math.round(x * 10) / 10, r2 = (x: number) => Math.round(x * 100) / 100;
/** c: [z, x, speed, steer, spin, turbo, safe, seconds in the air, turbos left]. o: [number, kind, z, x, speed] */
export interface Snap { t: number; stage: number; clock: number; seed: number; pace: number; cam: number; leg: number; c: number[][]; o: number[][]; won: boolean; pts: number[]; ev: World['ev'] }
export const COAST: Rules<Coast, Snap> = {
  id: 'coast', four: false, buttons: [{ id: 'turbo', label: 'Turbo', colour: '#ff5a3c', main: true }, { id: 'brake', label: 'Brake', colour: '#3f7fd0' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const c = w.c[i]; c.steer = Math.abs(m.x) < 0.1 ? 0 : m.x; c.brake = !!(m.b & 2); if (taps[0]) boost(w, c); },
  role: () => 'driver',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, pace: w.pace, cam: r2(w.cam), leg: w.leg, c: w.c.map(c => [r1(c.z), r2(c.x), r2(c.v), r0(c.steer * 2) / 2, r2(Math.max(0, c.spin)), c.turbo > 0 ? 1 : 0, c.safe > 0 ? 1 : 0, r2(c.lift), r2(c.fuel)]), o: w.o.filter(o => o.z < w.cam + 130).slice(0, 34).map(o => [o.n % 1000, o.k, r1(o.z), r2(o.x), o.v ? r2(o.v) : 0]), won: w.won, pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
