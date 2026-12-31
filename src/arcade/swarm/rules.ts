// Night Swarm: little boats with lanterns on a lake, and moths that want the light. Everybody is on the water at once.
// Moths sitting in their rows sway by the clock, so only the ones on the wing are ever told to anybody.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, BOAT = 806, UP = 1100, DOWN = 340;
export interface Moth { /** its place in the rows */ s: number; k: number; /** 0 on its way, 1 flying in, 2 in its row, 3 diving, 4 beaming, 5 coming back, 6 flying through */ m: number; at: number; way: number; x: number; y: number; a: number; hp: number; /** whose lantern it has, or -1 */ got: number; aim: number; spit: number; side: number }
export interface Boat { i: number; x: number; dir: number; hold: boolean; tap: boolean; cool: number; out: number; safe: number; twin: number; gone: boolean; goal: number; think: number }
export interface Bit { x: number; y: number; v: number; who: number }
export interface Lake extends World { die: number; pace: number; wave: number; show: boolean; stage: 'ready' | 'go' | 'stop'; clock: number; cols: number; l: Moth[]; b: Boat[]; shots: Bit[]; dust: Bit[]; dive: number; rest: number; hits: number[]; ouch: number[]; beat: number }
const SECS = 95;
/** where a place in the rows is at this moment */
export function place(s: number, cols: number, t: number) { const c = s % 12, r = Math.floor(s / 12), z = 1 + Math.sin(t * 1.3) * 0.045; return { x: WIDE / 2 + (c - (cols - 1) / 2) * 96 * z + Math.sin(t * 0.55) * 110, y: 74 + r * 66 * z + Math.sin(t * 1.9 + c) * 3 }; }
const WAYS: number[][][] = [
  [[-80, 420], [420, 640], [760, 420], [560, 180], [330, 330], [600, 480]], [[640, -80], [620, 260], [330, 520], [180, 300], [430, 170], [700, 330]],
  [[-60, 120], [600, 90], [1250, 260], [1100, 560], [780, 520], [820, 260]], [[858, -80], [858, 330], [1180, 560], [1420, 330], [1130, 150], [860, 300]],
];
/** somewhere along a way in, 0 to 1, as a smooth curve through its points */
export function along(way: number, u: number) { const P = WAYS[(way >> 1) % 4], n = P.length - 1, z = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(z), f = z - i, q = (k: number) => P[Math.max(0, Math.min(n, k))], at = (j: number) => { const [a, b, c, d] = [q(i - 1)[j], q(i)[j], q(i + 1)[j], q(i + 2)[j]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); }, x = at(0); return { x: way & 1 ? WIDE - x : x, y: at(1) }; }
function make(who: Who[], o: Opts): Lake {
  const n = who.length, w: Lake = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, wave: 0, show: false, stage: 'ready', clock: 3.4, cols: n < 3 ? 7 : n < 6 ? 9 : 12, l: [], b: [], shots: [], dust: [], dive: 3, rest: 0, hits: who.map(() => 0), ouch: who.map(() => 0), beat: 0 };
  w.b = who.map(q => ({ i: q.i, x: WIDE / 2 + (q.i - (n - 1) / 2) * Math.min(200, 1500 / n), dir: 0, hold: false, tap: false, cool: 0, out: 0, safe: 0, twin: 0, gone: false, goal: WIDE / 2, think: 0 })); say(w, 'ready'); return w;
}
/** the more boats, the harder the big ones are to send home */
const tough = (w: Lake, k: number) => (w.show ? 1 : k === 2 ? (w.b.length > 5 ? 6 : w.b.length > 2 ? 4 : 2) : k && w.b.length > 2 ? (w.b.length > 5 ? 3 : 2) : 1);
function muster(w: Lake) {
  w.l = []; w.show = w.wave % 3 === 2; const r = dice(w.die * 13 + w.wave), first = w.t + 0.5, add = (s: number, k: number, squad: number, j: number, way: number) => w.l.push({ s, k, m: 0, at: first + squad * (w.show ? 2.7 : w.b.length > 5 ? 0.6 : 1.4) + j * 0.13, way, x: -99, y: -99, a: 0, hp: tough(w, k), got: -1, aim: 0, spit: 0, side: 0 });
  if (w.show) { for (let q = 0; q < 4; q++) { const way = Math.floor(r() * 8); for (let j = 0; j < 10; j++) add(q * 12 + j, j % 5 ? (q % 2) : 2, q, j, j % 2 && w.cols > 7 ? way ^ 1 : way); } }
  else { const all: [number, number][] = []; for (let row = 0; row < (w.cols > 7 ? 5 : 4); row++) for (let c = 0; c < w.cols; c++) if (row || Math.abs(c - (w.cols - 1) / 2) < 2.1) all.push([row * 12 + c, row ? (row < 3 ? 1 : 0) : 2]); all.sort((a, b) => b[0] - a[0]); const size = 8; all.forEach(([s, k], n) => { const q = Math.floor(n / size); add(s, k, q, n % size, (q * 3 + w.wave) % 8); }); }
  w.dive = first + 3.6; say(w, w.show ? 'show' : 'wave', 0, 0, -1, w.wave + 1);
}
const worth = (m: Moth) => (m.m === 6 ? 100 : (m.k === 2 ? 150 : m.k ? 80 : 50) * (m.m === 2 ? 1 : 2));
function pop(w: Lake, m: Moth, who: number) {
  m.hp--; if (m.hp > 0) { say(w, 'ping', m.x, m.y, who); return; } let n = worth(m); w.hits[who]++; if (m.got >= 0) { const b = w.b[m.got]; b.gone = false; b.twin = 15; n += 300; say(w, 'free', m.x, m.y, m.got); m.got = -1; } w.pts[who] += n; say(w, 'pop', m.x, m.y, who, n); m.hp = 0;
}
function hurt(w: Lake, b: Boat) { if (b.twin > 0) { b.twin = 0; b.safe = 1.5; say(w, 'crack', b.x, BOAT, b.i); return; } b.out = 2; b.hold = b.tap = false; w.ouch[b.i]++; say(w, 'out', b.x, BOAT, b.i); }
const near = (w: Lake, x: number) => w.b.filter(b => b.out <= 0).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
function fly(w: Lake, m: Moth, fast: number) {
  const x0 = m.x, y0 = m.y, age = w.t - m.at, home = place(m.s, w.cols, w.t);
  if (m.m === 0) { if (age < 0) return; m.m = w.show ? 6 : 1; const p = along(m.way, 0); m.x = p.x; m.y = p.y; return; }
  if (m.m === 1) { const u = age / (2.5 / fast), p = along(m.way, Math.min(1, u)), k = Math.min(1, Math.max(0, (u - 0.72) / 0.42)), e = k * k * (3 - 2 * k); m.x = p.x + (home.x - p.x) * e; m.y = p.y + (home.y - p.y) * e; if (k >= 1) m.m = 2; }
  else if (m.m === 6) { const u = age / 3.6, p = along(m.way, Math.min(1, u)); m.x = p.x; m.y = p.y - Math.max(0, u - 1) * 1500; if (m.y < -60 && u > 1) m.hp = 0; }
  else if (m.m === 2) { m.x = home.x; m.y = home.y; m.a = 0; return; }
  else if (m.m === 3) {
    const v = 330 * fast; if (age < 0.7) { m.x += m.side * Math.cos(age * 2.4) * 260 * DT; m.y += (age * 700 - 190) * DT; }
    else { const b = near(w, m.x), to = b ? b.x : m.aim; if (m.y < 520) m.aim += Math.max(-260, Math.min(260, to - m.aim)) * DT * 2.2; m.x += (Math.max(-230, Math.min(230, (m.aim - m.x) * 1.6)) + Math.cos(age * 4.2) * 190 * m.side) * DT; m.y += v * DT; if (m.k === 2 && m.spit < 0 && m.y > 400) { m.m = 4; m.at = w.t; say(w, 'beam', m.x, m.y); } if (m.spit > 0 && m.y > 170 && m.y < 520 && (m.spit -= DT) <= 0) { m.spit = 0; if (b && w.dust.length < 14) { w.dust.push({ x: m.x, y: m.y + 20, v: Math.max(-170, Math.min(170, (b.x - m.x) * 0.55)), who: -1 }); say(w, 'spit', m.x, m.y); } } }
    if (m.y > TALL + 50) { m.y = -60; m.x = home.x; m.m = 5; }
  } else if (m.m === 4) { m.a = 0; for (const b of w.b) if (m.got < 0 && age > 0.6 && b.out <= 0 && b.safe <= 0 && !b.gone && Math.abs(b.x - m.x) < 62) { m.got = b.i; b.gone = true; b.twin = 0; b.out = 1.6; w.ouch[b.i]++; say(w, 'taken', b.x, BOAT, b.i); m.at = w.t - 2.2; } if (age > 3) { m.m = 5; } return; }
  else { const dx = home.x - m.x, dy = home.y - m.y, d = Math.hypot(dx, dy), v = 420 * DT; if (d < v * 1.5) { m.m = 2; m.a = 0; } else { m.x += dx / d * v; m.y += dy / d * v; } }
  if (m.x !== x0 || m.y !== y0) m.a = Math.atan2(m.y - y0, m.x - x0) - Math.PI / 2;
}
function step(w: Lake) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); muster(w); } } else if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } else if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  const fast = [0.8, 1, 1.22][w.pace] * (1 + Math.min(6, w.wave) * 0.05);
  for (const b of w.b) {
    b.cool -= DT; b.safe = Math.max(0, b.safe - DT); b.twin = Math.max(0, b.twin - DT); if (b.out > 0) { if ((b.out -= DT) <= 0) { b.out = 0; b.safe = 1.8; say(w, 'back', b.x, BOAT, b.i); } continue; } b.x = Math.max(40, Math.min(WIDE - 40, b.x + b.dir * 580 * DT));
    if ((b.tap || (b.hold && b.cool <= 0)) && b.cool <= 0.16 && w.stage === 'go') { if (w.shots.filter(s => s.who === b.i).length < (b.twin > 0 ? 6 : w.b.length > 5 ? 2 : 3)) { for (const x of b.twin > 0 ? [-22, 22] : [0]) w.shots.push({ x: b.x + x, y: BOAT - 46, v: 0, who: b.i }); b.cool = 0.32; say(w, 'fire', b.x, BOAT, b.i); } b.tap = false; }
  }
  for (const m of w.l) if (m.hp > 0) fly(w, m, fast);
  for (const s of w.shots) { s.y -= UP * DT; for (const m of w.l) if (m.hp > 0 && m.m && Math.abs(m.x - s.x) < (m.k === 2 ? 40 : 33) && Math.abs(m.y - s.y) < 32) { pop(w, m, s.who); s.y = -99; break; } }
  for (const d of w.dust) { d.y += DOWN * fast * DT; d.x += d.v * DT; for (const b of w.b) if (b.out <= 0 && b.safe <= 0 && Math.abs(b.x - d.x) < 32 && Math.abs(BOAT - d.y) < 30) { d.y = 9999; hurt(w, b); break; } }
  for (const m of w.l) if (m.hp > 0 && m.m === 3 && m.y > BOAT - 60) for (const b of w.b) if (b.out <= 0 && b.safe <= 0 && Math.abs(b.x - m.x) < 46 && Math.abs(BOAT - m.y) < 44) { m.hp = 0; say(w, 'pop', m.x, m.y, b.i, 0); hurt(w, b); break; }
  if (w.shots.some(s => s.y < -30)) w.shots = w.shots.filter(s => s.y > -30); if (w.dust.some(s => s.y > TALL)) w.dust = w.dust.filter(s => s.y <= TALL); if (w.l.some(m => m.hp <= 0)) { for (const m of w.l) if (m.hp <= 0 && m.got >= 0) w.b[m.got].gone = false; w.l = w.l.filter(m => m.hp > 0); }
  if (w.stage !== 'go') return;
  if (!w.l.length) { if (w.rest <= 0) { w.rest = 1.2; say(w, 'clear', 0, 0, -1, w.wave + 1); } else if ((w.rest -= DT) <= 0) { w.rest = 0; w.wave++; muster(w); } return; }
  if (!w.show && w.t > w.dive) { const sit = w.l.filter(m => m.m === 2), out = w.l.filter(m => m.m === 3 || m.m === 4).length, most = 1 + Math.ceil(w.b.length / 2) + w.pace + Math.min(3, w.wave), few = w.l.length < 6; if (sit.length && out < most) { const q = sit.filter(m => m.k === 2), l = q.length && roll(w) < 0.22 ? q : sit, m = l[Math.floor(roll(w) * l.length)], b = w.b[Math.floor(roll(w) * w.b.length)]; m.m = 3; m.at = w.t; m.side = m.x < WIDE / 2 ? -1 : 1; m.aim = b.x; m.spit = m.k === 2 && m.got < 0 && roll(w) < 0.6 && !w.l.some(q => q.m === 4 || q.got >= 0) ? -1 : 0.1 + roll(w) * 0.9; say(w, 'dive', m.x, m.y); } w.dive = w.t + (few ? 0.35 : [1.7, 1.05, 0.7][w.pace] / (1 + w.b.length * 0.09)) * (0.6 + roll(w) * 0.8); }
}
function think(w: Lake, i: number, level: number) {
  const b = w.b[i]; b.hold = false; if (b.out > 0 || w.stage !== 'go') { b.dir = 0; return; } if (w.t < b.think) { b.dir = Math.abs(b.goal - b.x) < 12 ? 0 : Math.sign(b.goal - b.x); b.hold = b.goal !== b.x; return; } b.think = w.t + [0.42, 0.24, 0.13][level]; if (roll(w) < [0.45, 0.2, 0][level]) { b.dir = 0; b.goal = b.x; return; } // beginners dawdle
  const bad = w.dust.filter(d => d.y > 430 && Math.abs(d.x + d.v * (BOAT - d.y) / DOWN - b.x) < 62).map(d => d.x + d.v * (BOAT - d.y) / DOWN).concat(w.l.filter(m => (m.m === 3 && m.y > 480 && Math.abs(m.x - b.x) < 90) || (m.m === 4 && Math.abs(m.x - b.x) < 95)).map(m => m.x));
  if (bad.length && roll(w) < [0.45, 0.75, 0.94][level]) { const x = bad[0]; b.goal = x < b.x ? b.x + 130 : b.x - 130; if (b.goal < 50) b.goal = b.x + 200; if (b.goal > WIDE - 50) b.goal = b.x - 200; }
  else { const own = WIDE * (i + 0.5) / w.b.length; let best = 1e9, to = own; for (const m of w.l) { if (m.m === 0 || m.m === 4 || m.y > 700) continue; const sit = m.m === 2, lead = (BOAT - m.y) / UP, x = sit ? place(m.s, w.cols, w.t + lead + 0.1).x : m.x - Math.sin(m.a) * 330 * lead, d = Math.abs(x - b.x) + (sit ? 60 : 0) - (m.got >= 0 ? 300 : 0) + ((m.s * 7 + i * 5) % 8) * 26 + Math.max(0, Math.abs(x - own) - 260) * 1.5; if (d < best) { best = d; to = x; } } b.goal = to + (roll(w) - 0.5) * [120, 70, 30][level]; }
  b.goal = Math.max(45, Math.min(WIDE - 45, b.goal)); b.dir = Math.abs(b.goal - b.x) < 12 ? 0 : Math.sign(b.goal - b.x); b.hold = true;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** fl: moths on the wing [place, kind, x, y, sixteenths of a turn, whose lantern, beaming]. rows: a letter for each place */
export interface Snap { t: number; stage: number; clock: number; cols: number; wave: number; show: boolean; rows: string; fl: number[][]; hurt: number[]; b: number[][]; shots: number[][]; dust: number[][]; pts: number[]; ev: World['ev'] }
export const SWARM: Rules<Lake, Snap> = {
  id: 'swarm', four: true, buttons: [{ id: 'fire', label: 'Spark', colour: '#7a5cff', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const b = w.b[i]; b.dir = Math.sign(m.x); b.hold = !!(m.b & 1); if (taps[0]) b.tap = true; },
  role: () => 'lamplighter',
  snap(w) { const rows = Array(60).fill('.'); for (const m of w.l) if (m.m === 2) rows[m.s] = m.got >= 0 ? String(m.got) : 'abc'[m.k]; return { t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), cols: w.cols, wave: w.wave, show: w.show, rows: rows.join(''), fl: w.l.filter(m => m.m && m.m !== 2).map(m => [m.s, m.k, r0(m.x), r0(m.y), r0(m.a * 8 / Math.PI), m.got, m.m === 4 ? r2(w.t - m.at) : 0]), hurt: w.l.filter(m => m.k && m.hp < tough(w, m.k)).map(m => m.s), b: w.b.map(b => [r0(b.x), b.dir, r2(b.out), b.safe > 0 ? 1 : 0, r2(b.twin), b.gone ? 1 : 0]), shots: w.shots.map(s => [r0(s.x), r0(s.y), s.who]), dust: w.dust.map(d => [r0(d.x), r0(d.y), r0(d.v)]), pts: w.pts.slice(), ev: w.ev.slice(-9) }; },
};
