// Froth and Bother: baby seals blow bubbles round grumpy crabs, then pop them for fish and lollies. Pop a cluster together and each one is worth twice the last.
// A pool is rows of ice, the same left and right, made from the seed and its number (`pool`). Ice can be jumped up through. Whoever falls out at the bottom comes in at the top.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const COLS = 33, ROWS = 17, CELL = 52, WIDE = COLS * CELL, TALL = ROWS * CELL, SECS = 110;
const memo = new Map<string, number[]>(), LEDGE = [4, 7, 10, 13];
/** 1 where there is ice */
export function pool(seed: number, lv: number): number[] {
  const key = seed + '/' + lv; let p = memo.get(key); if (p) return p; const r = dice(seed * 29 + lv * 811 + 3); p = new Array(COLS * ROWS).fill(0) as number[]; const set = (c: number, q: number) => { p![q * COLS + c] = 1; p![q * COLS + COLS - 1 - c] = 1; }; const hole = 6 + Math.floor(r() * 7); for (let c = 0; c <= 16; c++) if (c < hole || c > hole + 2) set(c, 16);
  LEDGE.forEach((q, j) => { const kind = Math.floor(r() * 4), a = 3 + Math.floor(r() * 4); for (let c = 1; c <= 16; c++) { const on = kind === 0 ? c < a + 3 || c > a + 7 : kind === 1 ? c > a && c < 15 : kind === 2 ? c > a + 2 : c < 5 + a && c !== a + 1; if (on && !(j === 0 && c < 3)) set(c, q); } });
  for (const q of LEDGE.slice().reverse()) { let n = 0; for (let c = 1; c <= 16; c++) if (p[q * COLS + c] && p[(q + 3) * COLS + c]) n++; if (n < 3) { let c = 4; while (c < 14 && !(p[(q + 3) * COLS + c] && p[(q + 3) * COLS + c + 1])) c++; for (let k = 0; k < 3; k++) set(c + k, q); } } if (memo.size > 8) memo.clear(); memo.set(key, p); return p;
}
export interface Seal { i: number; x: number; y: number; vy: number; dx: number; up: boolean; on: boolean; face: number; cool: number; jump: boolean; out: number; safe: number; quick: number; think: number; goal: number; run: number }
/** 0 crab, 1 jellyfish, 2 lobster that throws. y is the feet */
export interface Pest { n: number; k: number; x: number; y: number; vx: number; vy: number; on: boolean; cross: boolean; cool: number }
/** t: age. go: still being blown. has: what is in it, or -1 */
export interface Bubble { n: number; x: number; y: number; vx: number; t: number; go: number; has: number; cross: boolean; who: number }
/** k: 0 to 4 treats, 9 a shell for quick bubbles */
export interface Treat { x: number; y: number; vx: number; vy: number; k: number; t: number; on: boolean }
export interface Pool extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; lv: number; since: number; rest: number; late: boolean; s: Seal[]; p: Pest[]; b: Bubble[]; treats: Treat[]; spikes: { x: number; y: number; vx: number; t: number }[]; made: number; traps: number[]; ouch: number[] }
export const PAYS = [100, 200, 300, 400, 500], POP = (n: number) => Math.min(4000, 250 * 2 ** n);
function make(who: Who[], o: Opts): Pool {
  const n = who.length, w: Pool = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, lv: 0, since: 0, rest: 0, late: false, s: [], p: [], b: [], treats: [], spikes: [], made: 0, traps: who.map(() => 0), ouch: who.map(() => 0) };
  w.s = who.map(q => ({ i: q.i, x: n < 2 ? 300 : 0, y: 832, vy: 0, dx: 0, up: false, on: true, face: 1, cool: 0, jump: false, out: 0, safe: 0, quick: 0, think: 0, goal: 0, run: 0 })); level(w); say(w, 'ready'); return w;
}
const ice = (w: Pool, c: number, r: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS && !!pool(w.seed, w.lv)[r * COLS + c];
function level(w: Pool) {
  w.lv++; w.since = 0; w.rest = 0; w.late = false; w.b = []; w.treats = []; w.spikes = []; w.p = []; const n = w.who.length; w.s.forEach((s, j) => { const side = j % 2 ? -1 : 1, k = 90 + (j >> 1) * 62; s.x = side > 0 ? k : WIDE - k; s.y = 832; s.vy = 0; s.on = true; s.face = side; s.out = 0; s.safe = 2; s.goal = 0; });
  for (let j = 0; j < Math.min(14, 3 + w.lv + Math.ceil(n * 0.9)); j++) { const k = w.lv < 2 ? 0 : Math.floor(roll(w) * Math.min(3, w.lv + 0.6)); let c = 16, r = 7; for (let t = 0; t < 60; t++) { c = 6 + Math.floor(roll(w) * 21); r = LEDGE[Math.floor(roll(w) * 3)]; if (ice(w, c, r)) break; } w.p.push({ n: w.made++, k, x: (c + 0.5) * CELL, y: k === 1 ? r * CELL - 60 : r * CELL, vx: roll(w) < 0.5 ? -1 : 1, vy: k === 1 ? (roll(w) < 0.5 ? -1 : 1) : 0, on: false, cross: false, cool: 1 + roll(w) * 3 }); }
}
/** falls, and lands on ice that it comes to from above. r: half its width */
function fall(w: Pool, q: { x: number; y: number; vy: number; on: boolean }, r: number, g = 1500) { q.vy = Math.min(620, q.vy + g * DT); const y0 = q.y; q.y += q.vy * DT; q.on = false; if (q.vy >= 0) { const k = Math.floor(q.y / CELL), top = k * CELL; if (y0 <= top + 0.5 && q.y >= top && (ice(w, Math.floor((q.x - r) / CELL), k) || ice(w, Math.floor((q.x + r) / CELL), k))) { q.y = top; q.vy = 0; q.on = true; } } if (q.y > TALL + 60) q.y = -10; }
const wall = (x: number) => Math.max(CELL + 24, Math.min(WIDE - CELL - 24, x));
function burst(w: Pool, b: Bubble, who: number) {
  const gone = [b]; for (let i = 0; i < gone.length; i++) for (const q of w.b) if (!gone.includes(q) && !q.go && Math.hypot(q.x - gone[i].x, q.y - gone[i].y) < 74) gone.push(q); w.b = w.b.filter(q => !gone.includes(q)); let n = 0;
  for (const q of gone) { if (q.has < 0) { w.pts[who] += 10; say(w, 'pop', q.x, q.y, who); continue; } const pay = POP(n++); w.pts[who] += pay; w.traps[who]++; if (q.who !== who && q.who >= 0) w.pts[q.who] += 100; say(w, 'got', q.x, q.y, who, pay); w.treats.push({ x: q.x, y: q.y, vx: (roll(w) - 0.5) * 420, vy: -340 - roll(w) * 160, k: Math.min(4, Math.floor(roll(w) * 2) + n - 1), t: 9, on: false }); } if (n > 1) say(w, 'chain', b.x, b.y, who, n);
}
function blow(w: Pool, s: Seal) { if (s.cool > 0 || s.out > 0 || w.b.length > 38) return; s.cool = s.quick > 0 ? 0.16 : 0.34; w.b.push({ n: w.made++, x: s.x + s.face * 26, y: s.y - 26, vx: s.face * 760, t: 0, go: s.quick > 0 ? 0.62 : 0.46, has: -1, cross: false, who: s.i }); say(w, 'blow', s.x, s.y - 26, s.i); }
function hurt(w: Pool, s: Seal) { if (s.safe > 0 || s.out > 0) return; s.out = 1.5; s.quick = 0; w.ouch[s.i]++; say(w, 'out', s.x, s.y - 24, s.i); }
function step(w: Pool) {
  w.t += DT; if (w.done) return; w.clock -= DT; if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; w.since = 0; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2.2; say(w, 'stop'); return; }
  const v = [0.75, 1, 1.22][w.pace] * (1 + Math.min(6, w.lv - 1) * 0.05), late = w.since > 27; w.since += DT; if (late && !w.late) { w.late = true; say(w, 'hurry'); }
  for (const s of w.s) {
    if (s.out > 0) { if ((s.out -= DT) <= 0) { s.out = 0; s.safe = 2.2; s.x = s.i % 2 ? WIDE - 200 : 200; s.y = 60; s.vy = 0; say(w, 'back', s.x, s.y, s.i); } continue; } s.safe = Math.max(0, s.safe - DT); s.cool -= DT; s.quick = Math.max(0, s.quick - DT); if (s.dx) s.face = s.dx < 0 ? -1 : 1; s.x = wall(s.x + s.dx * 285 * DT);
    if (s.jump && s.on) { s.vy = -765; s.on = false; say(w, 'jump', s.x, s.y, s.i); } s.jump = false; fall(w, s, 13); if (s.up && s.on && s.vy >= 0 && s.run > 0) s.run = 0;
    for (const b of w.b.slice()) { if (b.go > 0 || b.t < 0.55 || !w.b.includes(b) || Math.hypot(b.x - s.x, b.y - (s.y - 24)) > 50) continue; if (s.up && s.vy > 60 && b.y > s.y - 12 && b.has < 0) { s.vy = -690; say(w, 'boing', b.x, b.y, s.i); b.t += 1.2; continue; } burst(w, b, s.i); }
    w.treats = w.treats.filter(t => { if (Math.abs(t.x - s.x) > 38 || Math.abs(t.y - s.y) > 48 || t.t > 8.7) return true; if (t.k === 9) { s.quick = 10; say(w, 'shell', t.x, t.y, s.i); } else { w.pts[s.i] += PAYS[t.k]; say(w, 'eat', t.x, t.y - 20, s.i, PAYS[t.k]); } return false; });
  }
  const up = w.s.filter(s => s.out <= 0);
  for (const p of w.p) {
    p.cool -= DT; const f = v * (p.cross || late ? 1.5 : 1); if (p.k === 1) { p.x += p.vx * 112 * f * DT; p.y += p.vy * 84 * f * DT; if (p.x < CELL + 26 || p.x > WIDE - CELL - 26) { p.vx = p.x < WIDE / 2 ? 1 : -1; } if (p.y < 90 || p.y > 800) p.vy = p.y < 400 ? 1 : -1; }
    else { let to: Seal | null = null, d = 1e9; for (const s of up) { const e = Math.abs(s.x - p.x) + Math.abs(s.y - p.y) * 1.5; if (e < d) { d = e; to = s; } } if (p.on) { const x = p.x + p.vx * [100, 0, 78][p.k] * f * DT, r = Math.round(p.y / CELL); if (!ice(w, Math.floor((x + p.vx * 14) / CELL), r) && ice(w, Math.floor(p.x / CELL), r) && !(to && to.y > p.y + 40 && dice(p.n * 31 + Math.floor(w.t * 2))() < 0.55)) p.vx = -p.vx; else p.x = x; if (p.x < CELL + 26 || p.x > WIDE - CELL - 26) p.vx = p.x < WIDE / 2 ? 1 : -1; p.x = wall(p.x);
        if (p.cool <= 0) { p.cool = 1.2 + roll(w) * 2; if (to && Math.abs(to.y - p.y) < 30 && roll(w) < 0.8) { p.vx = to.x < p.x ? -1 : 1; if (p.k === 2 && w.spikes.length < 8) { w.spikes.push({ x: p.x + p.vx * 26, y: p.y - 24, vx: p.vx * 330 * v, t: 2.2 }); say(w, 'fling', p.x, p.y - 24); } } else if (to && to.y < p.y - 60 && ice(w, Math.floor(p.x / CELL), r - 3)) { p.vy = -740; p.on = false; say(w, 'hop', p.x, p.y); } } } else p.x = wall(p.x + p.vx * 40 * DT); fall(w, p, 12); }
    for (const s of up) if (Math.abs(s.x - p.x) < 34 && Math.abs(s.y - 24 - (p.k === 1 ? p.y : p.y - 22)) < 34) hurt(w, s);
  }
  for (const b of w.b) {
    b.t += DT; if (b.go > 0) { b.go -= DT; b.x += b.vx * DT; if (b.x < CELL + 28 || b.x > WIDE - CELL - 28) { b.x = Math.max(CELL + 28, Math.min(WIDE - CELL - 28, b.x)); b.go = 0; } for (const p of w.p) if (Math.abs(p.x - b.x) < 44 && Math.abs((p.k === 1 ? p.y : p.y - 22) - b.y) < 42) { w.p = w.p.filter(q => q !== p); b.has = p.k; b.cross = p.cross; b.go = 0; b.t = 0; b.x = p.x; say(w, 'trap', b.x, b.y, b.who); break; } if (b.go <= 0) b.go = 0; }
    else { const mid = WIDE / 2 + ((b.n * 73) % 560) - 280; if (b.y > 78 + ((b.n * 37) % 60)) b.y -= (b.has < 0 ? 62 : 46) * DT; else b.x += Math.sign(mid - b.x) * Math.min(Math.abs(mid - b.x), 40 * DT); b.x += Math.sin(b.t * 1.7 + b.n) * 12 * DT; for (const q of w.b) if (q !== b && !q.go) { const dx = b.x - q.x, dy = b.y - q.y, d = Math.abs(dx) + Math.abs(dy); if (d < 58 && d > 0) { b.x += (dx / d) * 40 * DT; b.y += (dy / d) * 24 * DT; } } b.x = Math.max(CELL + 28, Math.min(WIDE - CELL - 28, b.x)); }
  }
  w.b = w.b.filter(b => { if (b.has < 0) return b.t < 8; if (b.t < [12, 9.5, 8][w.pace]) return true; w.p.push({ n: w.made++, k: b.has, x: b.x, y: b.y + 20, vx: b.n % 2 ? 1 : -1, vy: b.has === 1 ? 1 : 0, on: false, cross: true, cool: 1 }); say(w, 'free', b.x, b.y); return false; });
  w.spikes = w.spikes.filter(q => { q.x += q.vx * DT; q.t -= DT; for (const s of up) if (Math.abs(q.x - s.x) < 27 && Math.abs(q.y - (s.y - 24)) < 28) { hurt(w, s); return false; } return q.t > 0 && q.x > CELL && q.x < WIDE - CELL; });
  for (const t of w.treats) { t.t -= DT; if (!t.on) { t.x += t.vx * DT; if (t.x < CELL + 24 || t.x > WIDE - CELL - 24) t.vx = -t.vx; t.x = wall(t.x); fall(w, t, 10, 1100); } } w.treats = w.treats.filter(t => t.t > 0);
  if (Math.floor(w.since / 11) > Math.floor((w.since - DT) / 11) && !w.treats.some(t => t.k === 9)) w.treats.push({ x: 200 + roll(w) * (WIDE - 400), y: 40, vx: 0, vy: 0, k: 9, t: 12, on: false });
  if (!w.p.length && !w.b.some(b => b.has >= 0)) { if (!w.rest) { w.rest = 3.6; for (const s of w.s) w.pts[s.i] += 200; say(w, 'clear', 0, 0, -1, 200); } else if ((w.rest -= DT) <= 0) { level(w); say(w, 'level', 0, 0, -1, w.lv); } } else w.rest = 0;
}
function think(w: Pool, i: number, level: number) {
  const s = w.s[i]; if (s.out > 0 || w.stage !== 'go') { s.dx = 0; s.up = false; return; } if (w.t < s.think) return; s.think = w.t + [0.3, 0.15, 0.08][level]; if (roll(w) < [0.2, 0.05, 0][level]) { s.dx = 0; s.think += 0.4; return; }
  let x = -1, y = 0, best = 1e9, foe = false; const see = (qx: number, qy: number, less: number, f = false) => { const e = Math.abs(qx - s.x) + Math.abs(qy - s.y) * 2 - less + ((Math.round(qx) + i * 97) % 90); if (e < best) { best = e; x = qx; y = qy; foe = f; } };
  for (const b of w.b) if (b.has >= 0 && b.t > 0.6) see(b.x, b.y + 24, 350); for (const t of w.treats) see(t.x, t.y, t.k === 9 ? 250 : 100); for (const p of w.p) see(p.x, p.k === 1 ? p.y + 24 : p.y, 0, true); if (x < 0) { s.dx = 0; return; }
  const near = w.p.find(p => Math.abs(p.x - s.x) < [60, 110, 140][level] && Math.abs((p.k === 1 ? p.y + 24 : p.y) - s.y) < 46), dx = x - s.x, dy = y - s.y, r = Math.round(s.y / CELL), c = Math.floor(s.x / CELL);
  const line = w.p.find(p => Math.abs((p.k === 1 ? p.y + 24 : p.y) - s.y) < 40 && Math.abs(p.x - s.x) < 380); if (line) { const d = line.x < s.x ? -1 : 1; if (s.face === d) blow(w, s); s.dx = near ? (s.face === d ? -d : d) : d; if (near && s.face !== d) { s.face = d; blow(w, s); } s.up = false; return; }
  if (!s.on) { s.up = dy < -60; if (Math.abs(dx) > 16) s.dx = Math.sign(dx); return; }
  if (dy < -70) { let to = -1, d = 99; for (let k = 1; k < COLS - 1; k++) if (ice(w, k, r - 3) && ice(w, k, r) && Math.abs(k - c) + Math.abs(k * CELL - x) / 160 < d) { d = Math.abs(k - c) + Math.abs(k * CELL - x) / 160; to = k; } if (to < 0) { s.dx = Math.sign(dx) || 1; s.jump = roll(w) < 0.3; } else if (Math.abs((to + 0.5) * CELL - s.x) < 24) { s.dx = Math.abs(dx) < 90 ? 0 : 0; s.jump = true; s.up = true; } else s.dx = Math.sign((to + 0.5) * CELL - s.x); if (Math.abs(dx) < 40 && dy > -200) { s.jump = true; s.dx = 0; } return; }
  if (dy > 70) { let to = -1, d = 99; for (let k = 1; k < COLS - 1; k++) if (!ice(w, k, r) && Math.abs(k - c) < d) { d = Math.abs(k - c); to = k; } s.dx = to < 0 ? Math.sign(dx) : Math.sign((to + 0.5) * CELL - s.x) || 1; s.up = false; return; }
  s.dx = Math.abs(dx) < 10 ? 0 : Math.sign(dx); s.up = false; if (foe && Math.abs(dx) < 360 && s.face === Math.sign(dx)) blow(w, s);
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** s: [x, y, facing, seconds out, safe, quick bubbles, on the ice]. p: [number, kind, x, y, way, cross]. b: [number, x, y, holds, nearly out, who]. treats: [x, y, kind, going]. spikes: [x, y, vx] */
export interface Snap { t: number; stage: number; clock: number; seed: number; lv: number; late: boolean; s: number[][]; p: number[][]; b: number[][]; treats: number[][]; spikes: number[][]; pts: number[]; ev: World['ev'] }
export const FROTH: Rules<Pool, Snap> = {
  id: 'froth', four: false, eight: true, buttons: [{ id: 'jump', label: 'Jump', colour: '#3f9fe0', main: true }, { id: 'blow', label: 'Bubble', colour: '#ff8fc0' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const s = w.s[i]; s.dx = Math.abs(m.x) < 0.3 ? 0 : Math.sign(m.x); s.up = !!(m.b & 1); if (taps[0]) s.jump = true; if (taps[1] && w.stage === 'go') blow(w, s); },
  role: () => 'seal',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, lv: w.lv, late: w.late, s: w.s.map(s => [r0(s.x), r0(s.y), s.face, r2(s.out), s.safe > 0 ? 1 : 0, s.quick > 0 ? 1 : 0, s.on ? 1 : 0]), p: w.p.map(p => [p.n % 1000, p.k, r0(p.x), r0(p.y), p.vx < 0 ? -1 : 1, p.cross || w.late ? 1 : 0]), b: w.b.map(b => [b.n % 1000, r0(b.x), r0(b.y), b.has, b.t > (b.has < 0 ? 7 : [10, 7.5, 6][w.pace]) ? 1 : 0, b.who]), treats: w.treats.map(t => [r0(t.x), r0(t.y), t.k, t.t < 2 ? 1 : 0]), spikes: w.spikes.map(q => [r0(q.x), r0(q.y), r0(q.vx)]), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
