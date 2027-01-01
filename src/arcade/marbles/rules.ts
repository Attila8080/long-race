// Lost Your Marbles: tilt your marble down a winding hill of toy blocks to the pot at the bottom, then start again from the top. Three hills.
// A hill is square cells seen cornerwise. x goes down and right on the screen, y down and left, z up. It is built out of legs, each a strip of cells that may slope.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const HILLS = 3, HILL = 38, HOME = 500, BEST = 500, BEAD = 50, NUDGE = 200, R = 0.4, /** the far side of a jump is this much lower */ DROP = 0.6;
/** a cell: its height at its near corner (least x, least y) and how that changes along x and y. flat ones get a kerb. leg: which leg it is */
export interface Cell { z: number; dx: number; dy: number; flat: boolean; leg: number; glue: boolean }
export interface Hill { cells: Map<string, Cell>; kerbs: Set<string>; way: { x: number; y: number; z: number; fast: boolean; way: number }[]; beads: [number, number][]; foes: { k: number; ax: number; ay: number; bx: number; by: number; leg: number }[]; start: [number, number]; /** cells left out, to be jumped */ gaps: Set<string>; mirror: boolean }
/** a leg: x, y, how many cells along x and y, which way (0 +x, 1 +y, 2 -x, 3 -y), heights at the two ends; then how many cells at its end are flat, and cells left out: the how-manyeth along */
type Leg = [number, number, number, number, number, number, number, number, number[]?];
/** foes: 0 a caterpillar, 1 a black marble; [kind, leg]. glue: [leg, along, across] */
interface Plan { legs: Leg[]; foes: [number, number][]; glue: [number, number, number][] }
const PLANS: Plan[] = [
  { legs: [[-7, 8, 4, 4, 0, 6, 6, 4], [-3, 8, 9, 3, 0, 6, 5, 3], [3, -1, 3, 9, 3, 5, 4, 3], [6, -1, 10, 3, 0, 4, 3, 3], [13, 2, 3, 11, 1, 3, 1.6, 3], [8, 10, 5, 3, 2, 1.6, 1.2, 3], [8, 13, 3, 5, 1, 1.2, 0, 0], [7, 18, 5, 3, 1, 0, 0, 3]], foes: [[0, 4]], glue: [[3, 3, 1], [3, 4, 1], [3, 3, 2]] },
  { legs: [[-7, 8, 4, 4, 0, 6, 6, 4], [-3, 8, 5, 3, 0, 6, 5.5, 3], [-1, 2, 3, 6, 3, 5.5, 5, 3], [2, 2, 6, 3, 0, 5, 4.4, 3], [5, -5, 3, 7, 3, 4.4, 4, 3], [8, -5, 6, 3, 0, 4, 3.4, 3], [11, -2, 3, 11, 1, 3.4, 2, 3], [4, 6, 7, 3, 2, 2, 1.6, 3], [4, 9, 3, 7, 1, 1.6, 0.8, 3], [7, 13, 6, 3, 0, 0.8, 0, 0], [13, 12, 4, 4, 0, 0, 0, 4]], foes: [[0, 6], [1, 9]], glue: [[7, 2, 0], [7, 3, 0], [7, 2, 1], [3, 2, 2]] },
  { legs: [[-7, 8, 4, 4, 0, 6, 6, 4], [-3, 8, 11, 3, 0, 6, 4.2, 3, [5]], [6, -1, 2, 9, 3, 4.2, 4.2, 0], [6, -6, 5, 5, 3, 4.2, 4.2, 5], [11, -4, 3, 3, 0, 4.2, 3.6, 0], [14, -4, 2, 3, 0, 3.6, 3.6, 2], [14, -1, 2, 7, 1, 3.6, 2, 0, [4]], [10, 6, 6, 7, 1, 2, 2, 7], [2, 12, 8, 2, 2, 2, 1, 2], [2, 14, 2, 6, 1, 1, 0.6, 2], [4, 18, 5, 2, 0, 0.6, 0, 0], [9, 16, 4, 4, 0, 0, 0, 4]], foes: [[1, 3], [0, 7]], glue: [[7, 2, 2], [7, 2, 3], [7, 3, 2], [7, 3, 3]] },
];
const key = (x: number, y: number) => x + ',' + y, WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const kept = new Map<string, Hill>();
/** hill n of a game. Half of them are the other way round */
export function hillOf(seed: number, n: number, pace: number): Hill {
  const name = `${seed}.${n}.${pace}`, had = kept.get(name); if (had) return had; if (kept.size > 9) kept.clear();
  const d = dice(seed * 31 + n * 401), mirror = d() < 0.5, p = PLANS[(n - 1) % PLANS.length], cells = new Map<string, Cell>(), kerbs = new Set<string>(), hill: Hill = { cells, kerbs, way: [], beads: [], foes: [], start: [0, 0], gaps: new Set(), mirror }, gaps = hill.gaps, flip = (x: number, y: number): [number, number] => (mirror ? [y, x] : [x, y]);
  const put = (x: number, y: number, c: Cell) => { const [a, b] = flip(x, y); cells.set(key(a, b), mirror ? { ...c, dx: c.dy, dy: c.dx } : c); };
  p.legs.forEach(([x0, y0, w, h, way, za, zb, flat, out], leg) => {
    const len = way % 2 ? h : w, wide = way % 2 ? w : h, run = Math.max(1, len - flat), sink = (a: number) => (out && a > out[0] ? DROP : 0), s = flat >= len ? 0 : (zb + (out ? DROP : 0) - za) / run, at = (a: number, c: number): [number, number] => (way === 0 ? [x0 + a, y0 + c] : way === 1 ? [x0 + c, y0 + a] : way === 2 ? [x0 + w - 1 - a, y0 + c] : [x0 + c, y0 + h - 1 - a]);
    for (let a = 0; a < len; a++) for (let c = 0; c < wide; c++) { const [x, y] = at(a, c); if (out?.includes(a)) { gaps.add(key(...flip(x, y))); continue; } const f = a >= len - flat, z = f ? zb : za + s * a - sink(a), m = f ? 0 : s; put(x, y, { z: way < 2 ? z : z + m, dx: way === 0 ? m : way === 2 ? -m : 0, dy: way === 1 ? m : way === 3 ? -m : 0, flat: f, leg, glue: p.glue.some(g => g[0] === leg && g[1] === a && g[2] === c) }); }
    const mid = (a: number, c: number) => { const [x, y] = at(a, c); return flip(x + 0.5, y + 0.5); }, last = leg === p.legs.length - 1, e = mid(last ? len / 2 - 0.5 : len - Math.max(1, Math.min(flat, wide)) / 2 - 0.5, (wide - 1) / 2);
    if (leg === 0) hill.start = mid(1.5, 1.5); hill.way.push({ x: e[0], y: e[1], z: zb, fast: !!out, way: mirror ? [1, 0, 3, 2][way] : way });
    if (leg > 0 && !last) for (let a = 1; a < len - 1; a += 2) if (!out?.some(q => Math.abs(q - a) < 2) && d() < 0.72) hill.beads.push(mid(a, Math.floor(d() * wide)));
    for (const [k, l] of p.foes) if (l === leg) { const a = k ? mid(len / 2 - 0.5, (wide - 1) / 2) : mid(len / 2 - 0.5, 0), b = k ? a : mid(len / 2 - 0.5, wide - 1); hill.foes.push({ k, ax: a[0], ay: a[1], bx: b[0], by: b[1], leg }); }
  });
  /** kerbs: wherever it is flat, and on a gentle hill everywhere, but never where there is a jump */
  for (const [k, c] of cells) { const [x, y] = k.split(',').map(Number); WAYS.forEach(([a, b], i) => { const q = key(x + a, y + b); if (!cells.has(q) && !gaps.has(q) && (c.flat || pace === 0)) kerbs.add(k + ',' + i); }); }
  kept.set(name, hill); return hill;
}
const cellAt = (h: Hill, x: number, y: number) => h.cells.get(key(Math.floor(x), Math.floor(y)));
/** how high the hill is here; far down where there is none */
export const high = (h: Hill, x: number, y: number) => { const c = cellAt(h, x, y); return c ? c.z + c.dx * (x - Math.floor(x)) + c.dy * (y - Math.floor(y)) : -99; };
/** out: seconds until back (0: playing). why: 0 fell, 1 eaten, 2 broken, 3 home. leg: as far as it has got */
export interface Ball { i: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; dx: number; dy: number; out: number; why: number; safe: number; cool: number; air: boolean; leg: number; run: number; best: number; homes: number; by: number; byT: number; think: number; /** the corner a computer player has already turned */ turned: number }
export interface Foe { k: number; x: number; y: number; vx: number; vy: number; a: number }
export interface Marbles extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; hill: number; rest: number; round: Ball[]; foes: Foe[]; beads: number[]; falls: number[] }
const now = (w: { seed: number; hill: number; pace: number }) => hillOf(w.seed, w.hill, w.pace);
function spot(w: Marbles, b: Ball, leg: number) {
  const h = now(w), n = w.who.length, j = w.round.indexOf(b), q = leg ? h.way[leg] : { x: h.start[0], y: h.start[1], z: 6 }; let x = q.x, y = q.y; if (!leg) { x += ((j % 3) - 1) * 0.95; y += (Math.floor(j / 3) - (n > 3 ? (n > 6 ? 1 : 0.5) : 0)) * 0.95; } b.x = x; b.y = y; b.z = high(h, x, y); b.vx = b.vy = b.vz = b.out = 0; b.air = false; b.safe = 1.3; b.leg = leg; b.byT = 0; b.think = 0; if (!leg) b.run = 0;
}
function lay(w: Marbles) { const h = now(w); w.rest = 0; w.beads = h.beads.map(() => 0); w.foes = h.foes.map(f => ({ k: f.k, x: f.ax, y: f.ay, vx: 0, vy: 0, a: 0 })); for (const b of w.round) { b.best = 0; spot(w, b, 0); } }
function make(who: Who[], o: Opts): Marbles {
  const w: Marbles = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, hill: 1, rest: 0, round: [], foes: [], beads: [], falls: who.map(() => 0) };
  w.round = who.map(q => ({ i: q.i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dy: 0, out: 0, why: 0, safe: 0, cool: 0, air: false, leg: 0, run: 0, best: 0, homes: 0, by: -1, byT: 0, think: 0, turned: -1 })); lay(w); say(w, 'ready'); return w;
}
const at = (w: Marbles, k: string, b: { x: number; y: number; z?: number }, who: number, z = 0) => { say(w, k, b.x * 100, b.y * 100, who, z); };
function lose(w: Marbles, b: Ball, why: number) { if (b.out > 0) return; b.out = 1.1; b.why = why; w.falls[b.i]++; at(w, ['fall', 'gulp', 'crack'][why], b, b.i); if (b.byT > 0 && b.by !== b.i) { w.pts[b.by] += NUDGE; at(w, 'nudge', b, b.by, NUDGE); } }
/** move along one way, and bounce off a kerb or a step */
function slide(h: Hill, b: { x: number; y: number; vx: number; vy: number }, z: number, dx: number, dy: number, soft: number) {
  const X = Math.floor(b.x), Y = Math.floor(b.y), c = h.cells.get(key(X, Y)), nx = b.x + dx, ny = b.y + dy, way = dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3, r = 0.3; let hit = false;
  if (c && z < high(h, b.x, b.y) + 0.35 && h.kerbs.has(key(X, Y) + ',' + way)) hit = dx > 0 ? nx > X + 1 - r : dx < 0 ? nx < X + r : dy > 0 ? ny > Y + 1 - r : ny < Y + r;
  if (!hit && (Math.floor(nx) !== X || Math.floor(ny) !== Y)) hit = high(h, nx, ny) > z + 0.3; if (hit) { if (dx) b.vx *= -soft; else b.vy *= -soft; return true; } b.x = nx; b.y = ny; return false;
}
function step(w: Marbles) {
  w.t += DT; if (w.done) return; const h = now(w);
  if (w.stage !== 'go') { w.clock -= DT; if (w.clock <= 0) { if (w.stage === 'ready') { w.stage = 'go'; w.clock = HILL; say(w, 'go'); } else w.done = true; } if (w.stage !== 'go') return; }
  if (w.rest > 0) { w.rest -= DT; if (w.rest <= 0) { w.hill++; w.clock = HILL; lay(w); say(w, 'hill', 0, 0, -1, w.hill); } return; }
  w.clock -= DT; if (w.clock <= 0) { w.clock = 0; const t = w.round.filter(b => b.best > 0).sort((a, b) => a.best - b.best)[0]; if (t) { w.pts[t.i] += BEST; at(w, 'best', t, t.i, BEST); } if (w.hill >= HILLS) { w.stage = 'stop'; w.clock = 2.2; say(w, 'stop'); } else w.rest = 2.4; return; }
  w.beads.forEach((t, k) => { if (t > 0) w.beads[k] = Math.max(0, t - DT); });
  for (const b of w.round) {
    if (b.out > 0) { b.out -= DT; if (b.why === 0) { b.vz -= 20 * DT; b.z += b.vz * DT; b.x += b.vx * DT; b.y += b.vy * DT; } if (b.out <= 0) { spot(w, b, b.why === 3 ? 0 : b.leg); at(w, 'back', b, b.i); } continue; }
    b.run += DT; b.safe -= DT; b.cool -= DT; b.byT -= DT; const c = cellAt(h, b.x, b.y);
    if (!b.air) { const A = 10.5; b.vx += (b.dx * A - (c ? c.dx * 13 : 0)) * DT; b.vy += (b.dy * A - (c ? c.dy * 13 : 0)) * DT; const f = Math.exp(-(c?.glue ? 5 : b.dx || b.dy ? 1.55 : 2.3) * DT); b.vx *= f; b.vy *= f; } else { b.vx += b.dx * 3 * DT; b.vy += b.dy * 3 * DT; b.vz -= 20 * DT; b.z += b.vz * DT; }
    const was = b.vx * (c?.dx || 0) + b.vy * (c?.dy || 0), v0 = Math.hypot(b.vx, b.vy), a = slide(h, b, b.z, b.vx * DT, 0, 0.55), e = slide(h, b, b.z, 0, b.vy * DT, 0.55); if ((a || e) && v0 > 2.4) at(w, 'tock', b, b.i);
    const ng = high(h, b.x, b.y); if (!b.air) { if (b.z > ng + 0.12) { b.air = true; b.vz = Math.min(0, was); } else b.z = ng; } else if (b.z <= ng) { if (b.z < ng - 0.5) { lose(w, b, 0); continue; } b.air = false; b.z = ng; if (b.vz < -9.5) { lose(w, b, 2); continue; } if (b.vz < -3) at(w, 'land', b, b.i); b.vz = 0; }
    if (b.air && ng < -50) { const near = h.way[Math.min(b.leg + 1, h.way.length - 1)].z; if (b.z < near - 1.6) { lose(w, b, 0); continue; } }
    const on = cellAt(h, b.x, b.y); if (!b.air && on) { if (on.leg > b.leg && on.leg <= b.leg + 2 && on.flat) b.leg = on.leg; if (on.leg === h.way.length - 1) { b.leg = on.leg; b.homes++; if (!b.best || b.run < b.best) b.best = b.run; const pay = HOME + 10 * Math.max(0, Math.round(30 - b.run)); w.pts[b.i] += pay; b.out = 1.2; b.why = 3; b.vx = b.vy = 0; at(w, 'home', b, b.i, pay); continue; } }
    h.beads.forEach(([x, y], k) => { if (!w.beads[k] && Math.abs(b.x - x) < 0.62 && Math.abs(b.y - y) < 0.62 && b.z < high(h, x, y) + 0.7) { w.beads[k] = 8; w.pts[b.i] += BEAD; at(w, 'bead', { x, y }, b.i, BEAD); } });
  }
  /** marbles knock each other about */
  const m = w.round; for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { const a = m[i], b = m[j]; if (a.out > 0 || b.out > 0 || a.safe > 0 || b.safe > 0 || Math.abs(a.z - b.z) > 0.6) continue; if (knock(a, b, 1, 1)) { a.by = b.i; b.by = a.i; const fresh = a.byT < 1.1 || b.byT < 1.1; a.byT = b.byT = 1.3; if (fresh && Math.hypot(a.vx - b.vx, a.vy - b.vy) > 1.2) at(w, 'clack', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, a.i); } }
  w.foes.forEach((f, k) => {
    const p = h.foes[k], rate = [0.75, 1, 1.25][w.pace]; if (f.k === 0) { f.a += DT * rate * 1.5; const q = (1 - Math.cos(f.a)) / 2; f.x = p.ax + (p.bx - p.ax) * q; f.y = p.ay + (p.by - p.ay) * q; for (const b of m) if (b.out <= 0 && b.safe <= 0 && !b.air && Math.hypot(b.x - f.x, b.y - f.y) < 0.72) lose(w, b, 1); return; }
    let t: Ball | null = null, far = 3.6; for (const b of m) { const d = Math.hypot(b.x - p.ax, b.y - p.ay); if (b.out <= 0 && b.safe <= 0 && d < far) { far = d; t = b; } } const tx = t ? t.x : p.ax, ty = t ? t.y : p.ay, d = Math.hypot(tx - f.x, ty - f.y) || 1, A = (t ? 6 : 3) * rate; if (d > 0.1) { f.vx += ((tx - f.x) / d) * A * DT; f.vy += ((ty - f.y) / d) * A * DT; } f.vx *= Math.exp(-1.7 * DT); f.vy *= Math.exp(-1.7 * DT);
    const nx = f.x + f.vx * DT, ny = f.y + f.vy * DT; if (cellAt(h, nx, f.y)?.leg === p.leg) f.x = nx; else f.vx *= -0.6; if (cellAt(h, f.x, ny)?.leg === p.leg) f.y = ny; else f.vy *= -0.6; f.a += Math.hypot(f.vx, f.vy) * DT;
    for (const b of m) if (b.out <= 0 && b.safe <= 0 && Math.abs(b.z - high(h, f.x, f.y)) < 0.6 && knock(b, f, 1, 0.35)) { if (b.byT < 0.9) at(w, 'clack', b, b.i); b.byT = 1; b.by = b.i; }
  });
}
type Body = { x: number; y: number; vx: number; vy: number };
function knock(a: Body, b: Body, ma: number, mb: number) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01; if (d > R * 2) return false; const nx = dx / d, ny = dy / d, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) return false; const j = v * 1.85 / (ma + mb); a.vx -= nx * j * ma; a.vy -= ny * j * ma; b.vx += nx * j * mb; b.vy += ny * j * mb; return true; }
function zoom(w: Marbles, b: Ball) { if (b.cool > 0 || b.out > 0 || b.air || w.stage !== 'go' || w.rest > 0 || (!b.dx && !b.dy)) return; b.cool = 1.6; b.vx += b.dx * 3.4; b.vy += b.dy * 3.4; at(w, 'zoom', b, b.i); }
/** the stick, as seen on the screen, to a push along the hill */
const push = (b: Ball, x: number, y: number) => { const a = x + y, c = y - x, d = Math.hypot(a, c); b.dx = d ? a / d : 0; b.dy = d ? c / d : 0; };
/** a computer player: from corner to corner, slower the less it dares */
function think(w: Marbles, i: number, level: number) {
  const b = w.round.find(q => q.i === i); if (!b || b.out > 0 || w.stage !== 'go') return; b.think -= DT; if (b.think > 0) return; b.think = [0.2, 0.13, 0.08][level]; const h = now(w), c = cellAt(h, b.x, b.y), leg = c ? c.leg : b.leg, p = h.way[Math.min(leg, h.way.length - 1)], close = Math.hypot(p.x - b.x, p.y - b.y), nx = h.way[Math.min(leg + 1, h.way.length - 1)], turn = leg === 0 || b.turned === leg || close < 1.25, t = turn ? nx : p; /** straight on: stay in this leg's middle until the next begins */ const on = turn && nx.way === p.way && c?.leg === leg && leg > 0; const tx = (on && p.way % 2 ? p.x : t.x) - b.x, ty = (on && p.way % 2 === 0 ? p.y : t.y) - b.y;
  b.turned = turn ? leg : -1;
  /** along a leg: keep to its middle, and mind what is in the way */
  const along = t.way % 2 === 0 && !(Math.abs(tx) < 0.6 && Math.abs(ty) > 1.5) || (Math.abs(ty) < 0.6 && Math.abs(tx) > 1.5), top = [2.7, 3.7, 4.9][level], far = Math.max(Math.abs(tx), Math.abs(ty)); let v = Math.min(top, 1.2 + far * [0.7, 0.95, 1.25][level]); if (t.fast && far > 2) v = 5.6; if (turn && leg) { const side = along ? ty : tx; if (Math.abs(side) > 0.9) v = Math.min(v, 2.2); }
  let vx = along ? Math.sign(tx) * v : tx * 2.4, vy = along ? ty * 2.4 : Math.sign(ty) * v; for (const f of w.foes) if (f.k === 0 && level > 0) { const d = Math.hypot(f.x - b.x, f.y - b.y), ahead = (f.x - b.x) * vx + (f.y - b.y) * vy; if (d < 2.3 && ahead > 0) { const q = h.foes[w.foes.indexOf(f)], mx = (q.ax + q.bx) / 2, my = (q.ay + q.by) / 2, off = along ? f.y - my : f.x - mx, to = -Math.sign(off || 1) * 0.95; if (along) vy = (my + to - b.y) * 3; else vx = (mx + to - b.x) * 3; if (Math.abs(off) < 0.5 && d > 1.2) { if (along) vx *= 0.2; else vy *= 0.2; } } }
  const ex = vx - b.vx + (roll(w) - 0.5) * [2.6, 1.3, 0.5][level] + (c ? c.dx * 13 * 0.12 : 0), ey = vy - b.vy + (roll(w) - 0.5) * [2.6, 1.3, 0.5][level] + (c ? c.dy * 13 * 0.12 : 0), sx = ex - ey, sy = ex + ey, m = Math.hypot(sx, sy); if (m < 0.5) push(b, 0, 0); else { const a = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4); push(b, Math.round(Math.cos(a)), Math.round(Math.sin(a))); }
  if (level === 2 && far > 5 && !c?.flat && Math.abs(along ? ty : tx) < 0.4 && roll(w) < 0.06 && w.foes.every(f => Math.hypot(f.x - b.x, f.y - b.y) > 4)) zoom(w, b);
}
const two = (n: number) => Math.round(n * 100) / 100;
export interface Snap { t: number; ev: World['ev']; stage: number; clock: number; pts: number[]; seed: number; pace: number; hill: number; rest: number; /** x, y, z, out, why, safe, cool, homes */ round: number[][]; /** kind, x, y, how far along */ foes: number[][]; /** one letter each: 1 if it is there */ beads: string }
export const MARBLES: Rules<Marbles, Snap> = {
  id: 'marbles', four: false, eight: true, buttons: [{ id: 'zoom', label: 'Zoom', colour: '#9a4fe0', main: true }], make, step, think, role: () => 'marble',
  hear(w: Marbles, i: number, m: PadMsg, taps: number[]) { const b = w.round.find(q => q.i === i); if (!b) return; push(b, Math.abs(m.x) > 0.3 ? Math.sign(m.x) : 0, Math.abs(m.y) > 0.3 ? Math.sign(m.y) : 0); if (taps[0]) zoom(w, b); },
  snap: w => ({ t: two(w.t), ev: w.ev.slice(-10), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: two(Math.max(0, w.clock)), pts: w.pts, seed: w.seed, pace: w.pace, hill: w.hill, rest: w.rest > 0 ? 1 : 0, round: w.round.map(b => [two(b.x), two(b.y), two(b.z), b.out > 0 ? two(b.out) : 0, b.why, b.safe > 0 ? 1 : 0, b.cool > 0 ? two(b.cool) : 0, b.homes]), foes: w.foes.map(f => [f.k, two(f.x), two(f.y), two(f.a % 1000)]), beads: w.beads.map(t => (t ? 0 : 1)).join('') }),
};
