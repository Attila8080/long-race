// Lighthouse Lark: puffins race up a lighthouse to light its lamp, while a great gull at the top rolls barrels down the gangways.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, FLOORS = 6, LAMP = 520, GULL = 190, R = 21;
/** the gangways slope the way the barrels roll: odd ones to the right, even ones to the left. Each stops short at its low end */
export const span = (f: number): [number, number] => (f === 0 ? [0, WIDE] : f % 2 ? [0, WIDE - 140] : [140, WIDE]);
export const way = (f: number) => (f % 2 ? 1 : -1);
export const floorY = (f: number, x: number) => 836 - f * 127 + way(f) * (x / WIDE - 0.5) * 30;
export interface Ladder { f: number; x: number }
const memo = new Map<number, Ladder[]>();
export function ladders(seed: number): Ladder[] {
  let l = memo.get(seed); if (l) return l; const r = dice(seed * 31 + 7); l = []; let was = 0;
  for (let f = 0; f < FLOORS - 1; f++) { l.push({ f, x: f % 2 ? 250 : WIDE - 260 }); let x = 0; do x = 470 + Math.round(r() * 13) * 60; while (Math.abs(x - was) < 170); was = x; l.push({ f, x: f === 4 ? Math.max(900, x) : x }); } if (memo.size > 20) memo.clear(); memo.set(seed, l); return l;
}
export interface Puffin { i: number; f: number; x: number; /** height above the gangway, and how fast that changes */ z: number; vz: number; /** the ladder, or -1, and how far up it */ on: number; up: number; dx: number; dy: number; face: number; jump: boolean; out: number; safe: number; hook: number; top: number; over: number[]; goal: number; think: number; wait: number }
export interface Barrel { n: number; f: number; x: number; z: number; vz: number; on: number; up: number }
export interface Tower extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; p: Puffin[]; b: Barrel[]; made: number; next: number; throwing: number; hook: number[] | null; hookAt: number; fish: number[][]; lit: number; lamps: number[]; ouch: number[] }
const SECS = 100, RUN = 300, CLIMB = 175;
export const PTS = { floor: 50, over: 100, smash: 150, fish: 50, lamp: 800 };
function begin(w: Tower, p: Puffin) { const n = w.who.length; Object.assign(p, { f: 0, x: 860 + (p.i - (n - 1) / 2) * Math.min(130, 1000 / n), z: 0, vz: 0, on: -1, up: 0, top: 0, over: [], out: 0, wait: 0, goal: -1 }); }
function shoal(w: Tower) { w.fish = []; for (let k = 0; k < 9; k++) { const f = 1 + (k % 5); w.fish.push([f, 330 + Math.floor(roll(w) * 1040)]); } }
function make(who: Who[], o: Opts): Tower {
  const w: Tower = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, p: [], b: [], made: 0, next: 0, throwing: 0, hook: null, hookAt: 6, fish: [], lit: 0, lamps: who.map(() => 0), ouch: who.map(() => 0) };
  w.p = who.map(q => ({ i: q.i, f: 0, x: 0, z: 0, vz: 0, on: -1, up: 0, dx: 0, dy: 0, face: 1, jump: false, out: 0, safe: 0, hook: 0, top: 0, over: [], goal: -1, think: 0, wait: 0 })); w.p.forEach(p => begin(w, p)); shoal(w); say(w, 'ready'); return w;
}
/** the bottom and top of a ladder */
export const rung = (l: Ladder) => [floorY(l.f, l.x), floorY(l.f + 1, l.x)];
export const where = (q: { f: number; x: number; z: number; on: number; up: number }, L: Ladder[]) => { if (q.on < 0) return floorY(q.f, q.x) - q.z; const [a, b] = rung(L[q.on]); return a + (b - a) * q.up; };
function knock(w: Tower, p: Puffin, L: Ladder[]) { p.out = 1.5; p.hook = 0; p.jump = false; w.ouch[p.i]++; say(w, 'ouch', p.x, where(p, L), p.i); }
function roller(w: Tower, b: Barrel, L: Ladder[], v: number) {
  if (b.on >= 0) { b.up -= (v * 0.62 * DT) / 127; if (b.up <= 0) { b.f = L[b.on].f; b.on = -1; b.z = 0; } return; }
  if (b.z > 0 || b.vz) { b.vz -= 1500 * DT; b.z += b.vz * DT; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -260 ? -b.vz * 0.28 : 0; if (b.vz) b.z = 0.1; } }
  const x0 = b.x; b.x += way(b.f) * v * DT; if (b.z < 4) for (let k = 0; k < L.length; k++) if (L[k].f === b.f - 1 && (x0 - L[k].x) * (b.x - L[k].x) <= 0 && dice(b.n * 97 + k * 13 + w.seed)() < 0.2) { b.on = k; b.up = 1; b.x = L[k].x; b.z = b.vz = 0; return; }
  const [lo, hi] = span(b.f); if (b.f && (b.x < lo - 14 || b.x > hi + 14)) { const y = floorY(b.f, b.x) - b.z; b.f--; b.z = floorY(b.f, b.x) - y; b.vz = -40; }
}
function step(w: Tower) {
  w.t += DT; if (w.done) return; w.clock -= DT; const L = ladders(w.seed);
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; w.next = 0.4; for (let f = 5; f > 1; f--) w.b.push({ n: w.made++, f, x: f % 2 ? 500 + f * 60 : 1250 - f * 60, z: 0, vz: 0, on: -1, up: 0 }); say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  const v = [215, 275, 335][w.pace] + Math.min(60, w.lit * 6); w.throwing = Math.max(0, w.throwing - DT);
  if ((w.next -= DT) <= 0) { if (w.b.length < 15) { w.b.push({ n: w.made++, f: 5, x: GULL + 60, z: 26, vz: 60, on: -1, up: 0 }); w.throwing = 0.5; say(w, 'throw', GULL, floorY(5, GULL)); } w.next = [3.1, 2.2, 1.6][w.pace] * (0.75 + roll(w) * 0.5); }
  for (const b of w.b) roller(w, b, L, v); if (w.b.some(b => b.x < -30)) w.b = w.b.filter(b => b.x >= -30);
  if (!w.hook && w.t > w.hookAt) { w.hook = [1 + Math.floor(roll(w) * 4), 400 + Math.floor(roll(w) * 900)]; say(w, 'hook', w.hook[1], floorY(w.hook[0], w.hook[1])); }
  for (const p of w.p) {
    if (p.out > 0) { if ((p.out -= DT) <= 0) { const f = Math.max(0, p.f - 2); p.out = 0; p.f = f; p.on = -1; p.z = 0; p.vz = 0; p.safe = 1.6; const [lo, hi] = span(f); p.x = Math.max(lo + 30, Math.min(hi - 30, p.x)); say(w, 'back', p.x, floorY(f, p.x), p.i); } continue; }
    p.safe = Math.max(0, p.safe - DT); p.hook = Math.max(0, p.hook - DT);
    if (p.on >= 0) { const l = L[p.on]; p.up += (p.dy * CLIMB * DT) / 127; if (p.up >= 1) { p.f = l.f + 1; p.on = -1; p.up = 0; if (p.f > p.top) { p.top = p.f; w.pts[p.i] += PTS.floor; say(w, 'floor', p.x, floorY(p.f, p.x), p.i, PTS.floor); } } else if (p.up <= 0) { p.f = l.f; p.on = -1; p.up = 0; } p.jump = false; }
    else {
      if (p.z <= 0 && p.dy) { const k = L.findIndex(l => l.f === (p.dy > 0 ? p.f : p.f - 1) && Math.abs(l.x - p.x) < 30); if (k >= 0) { p.on = k; p.x = L[k].x; p.up = p.dy > 0 ? 0.02 : 0.98; p.jump = false; } }
      if (p.on < 0) {
        if (p.dx) p.face = p.dx; p.x = Math.max(24, Math.min(WIDE - 24, p.x + p.dx * RUN * DT)); if (p.jump && p.z <= 0) { p.vz = 390; p.z = 0.1; p.over = []; say(w, 'jump', p.x, floorY(p.f, p.x), p.i); } p.jump = false;
        const [lo, hi] = span(p.f); if (p.f && p.z <= 0 && (p.x < lo - 8 || p.x > hi + 8)) { const y = floorY(p.f, p.x); p.f--; p.z = floorY(p.f, p.x) - y; p.vz = 0; } if (p.z > 0) { p.vz -= 1250 * DT; p.z += p.vz * DT; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
      }
    }
    const y = where(p, L); for (const b of w.b) { const dx = Math.abs(b.x - p.x); if (dx > 60) continue; const by = where(b, L) - R, dy = y - 26 - by; if (p.hook > 0 && dx < 56 && Math.abs(dy) < 50) { b.x = -99; w.pts[p.i] += PTS.smash; say(w, 'smash', p.x + p.face * 30, y - 26, p.i, PTS.smash); } else if (p.safe <= 0 && dx < (b.on >= 0 && p.on < 0 ? 17 : 27) && Math.abs(dy) < 33 && !(p.on >= 0 && b.on < 0 && p.up < 0.84)) { knock(w, p, L); break; } else if (p.on < 0 && b.on < 0 && b.f === p.f && p.z > 20 && dx < 22 && !p.over.includes(b.n)) { p.over.push(b.n); w.pts[p.i] += PTS.over; say(w, 'over', p.x, y - 50, p.i, PTS.over); } } if (p.out > 0) continue;
    if (w.hook && p.on < 0 && p.f === w.hook[0] && Math.abs(p.x - w.hook[1]) < 36) { p.hook = 8; w.hook = null; w.hookAt = w.t + 13; say(w, 'got', p.x, y, p.i); }
    const k = w.fish.findIndex(q => p.on < 0 && q[0] === p.f && Math.abs(q[1] - p.x) < 34); if (k >= 0) { w.fish.splice(k, 1); w.pts[p.i] += PTS.fish; say(w, 'fish', p.x, y - 40, p.i, PTS.fish); if (!w.fish.length) shoal(w); }
    if (p.f === 5 && p.on < 0 && p.x < LAMP + 34) { w.pts[p.i] += PTS.lamp; w.lamps[p.i]++; w.lit++; say(w, 'lamp', LAMP, floorY(5, LAMP), p.i, PTS.lamp); begin(w, p); p.safe = 1.2; }
  }
  if (w.b.some(b => b.x < -30)) w.b = w.b.filter(b => b.x >= -30);
}
function think(w: Tower, i: number, level: number) {
  const p = w.p[i]; if (p.out > 0 || w.stage !== 'go') { p.dx = p.dy = 0; return; } const L = ladders(w.seed), v = [215, 275, 335][w.pace] + Math.min(60, w.lit * 6);
  if (p.on >= 0) { const above = w.b.some(b => (b.on === p.on && b.up > p.up) || (b.on < 0 && b.f === L[p.on].f + 1 && p.up > 0.5 && p.up < 0.82 && Math.abs(b.x - p.x) < 75 && (p.x - b.x) * way(b.f) > -20)); p.dy = above && level && p.hook <= 0 ? (w.b.some(b => b.on === p.on) ? -1 : 0) : 1; p.dx = 0; return; }
  if (w.t < p.think) return; p.think = w.t + [0.12, 0.07, 0.04][level]; p.dy = 0;
  if (p.goal < 0 || L[p.goal]?.f !== p.f) { const l = L.map((q, k) => ({ k, d: Math.abs(q.x - p.x) + roll(w) * [700, 420, 160][level], f: q.f })).filter(q => q.f === p.f).sort((a, b) => a.d - b.d); p.goal = l.length ? l[0].k : -1; }
  if (p.goal >= 0 && w.b.some(b => b.on === p.goal) && Math.abs(L[p.goal].x - p.x) < 110) { p.dx = L[p.goal].x > p.x ? -1 : 1; if (Math.abs(L[p.goal].x - p.x) > 70) p.dx = 0; return; }
  const to = p.f === 5 ? LAMP : p.goal >= 0 ? L[p.goal].x : p.x, d = to - p.x; p.dx = Math.abs(d) < 14 ? 0 : Math.sign(d); if (w.t < p.wait) p.dx = 0; else if (roll(w) < [0.012, 0.005, 0.001][level]) p.wait = w.t + 0.5;
  if (p.f < 5 && Math.abs(d) < 22) { if (!w.b.some(b => b.on === p.goal)) p.dy = 1; else p.dx = way(p.f) * -1; }
  if (p.hook <= 0 && p.z <= 0) for (const b of w.b) { if (b.on >= 0 || b.f !== p.f || b.z > 45) continue; const gap = (p.x - b.x) * way(b.f), close = v - way(b.f) * p.dx * RUN; if (gap > 0 && close > 0 && gap / close < 0.33 && gap / close > 0.05) { if (roll(w) < [0.5, 0.7, 0.92][level]) p.jump = true; break; } }
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** p: [x, y, 0 standing 1 running 2 in the air 3 on a ladder, facing, seconds out, safe, seconds of boathook]. b: [number, x, y, on a ladder] */
export interface Snap { t: number; stage: number; clock: number; seed: number; p: number[][]; b: number[][]; hook: number[] | null; fish: number[][]; thr: number; lit: number; pts: number[]; ev: World['ev'] }
export const LARK: Rules<Tower, Snap> = {
  id: 'lark', four: true, buttons: [{ id: 'jump', label: 'Jump', colour: '#e8484f', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const p = w.p[i]; p.dx = Math.sign(m.x); p.dy = Math.sign(m.y); if (taps[0]) p.jump = true; },
  role: () => 'puffin',
  snap(w) { const L = ladders(w.seed); return { t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, p: w.p.map(p => [r0(p.x), r0(where(p, L)), p.on >= 0 ? 3 : p.z > 0 ? 2 : p.dx ? 1 : 0, p.face, r2(p.out), p.safe > 0 ? 1 : 0, r2(p.hook)]), b: w.b.map(b => [b.n, r0(b.x), r0(where(b, L)), b.on >= 0 ? 1 : 0]), hook: w.hook, fish: w.fish, thr: r2(w.throwing), lit: w.lit, pts: w.pts.slice(), ev: w.ev.slice(-9) }; },
};
