// Hop Till You Drop: frogs on a hill of blocks. A block takes the colour of the last frog to land on it, and each time the gong goes everybody is paid for theirs.
// Coconuts bounce down, a snake hatches at the bottom and gives chase, and a lily pad at the edge carries a frog away from it.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, CX = 858, SKY = -9;
/** a hill: so many blocks along the top, one more in each row down */
export interface Hill { base: number; rows: number; w: number; h: number; top: number }
export const HILLS: Hill[] = [{ base: 1, rows: 7, w: 150, h: 106, top: 112 }, { base: 4, rows: 7, w: 140, h: 102, top: 116 }, { base: 7, rows: 8, w: 114, h: 90, top: 108 }];
/** something on the hill, on its way from one block to another. k: how far, 1 is there; beyond 1 with no block under it, it falls */
export interface Hopper { r: number; c: number; fr: number; fc: number; k: number; d: number; high: number }
export interface Frog extends Hopper { i: number; dx: number; dy: number; sx: number; sy: number; want: number[] | null; big: boolean; rest: number; pause: number; out: number; safe: number; ride: number; face: number; up: boolean }
/** 0 coconut, 1 snake's egg, 2 snake, 3 snail, 4 firefly */
export interface Foe extends Hopper { n: number; t: number; wait: number; lure: number[] | null }
export interface Mound extends World { die: number; pace: number; size: number; stage: 'ready' | 'go' | 'stop'; clock: number; own: number[]; f: Frog[]; foes: Foe[]; pads: number[][]; made: number; next: number; snake: number; ice: number; gong: number; rounds: number; show: number; paid: number[]; stolen: number[]; ouch: number[] }
const GONG = 19, TIMES = 5;
export const count = (g: Hill, r: number) => g.base + r, on = (g: Hill, r: number, c: number) => r >= 0 && r < g.rows && c >= 0 && c < g.base + r;
export const nth = (g: Hill, r: number, c: number) => r * g.base + (r * (r - 1)) / 2 + c, total = (g: Hill) => nth(g, g.rows, 0);
export const spot = (g: Hill, r: number, c: number) => ({ x: CX + (c - (g.base + r - 1) / 2) * g.w, y: g.top + r * g.h });
/** where it is now, and how high above the blocks */
export function place(g: Hill, q: { r: number; c: number; fr: number; fc: number; k: number; high: number }) { const b = spot(g, q.r, q.c), a = q.fr === SKY ? { x: b.x, y: b.y } : spot(g, q.fr, q.fc), k = Math.max(0, Math.min(1, q.k)), z = q.fr === SKY ? (1 - k * k) * 700 : Math.sin(k * Math.PI) * q.high, fall = q.k > 1 && !on(g, q.r, q.c) ? (q.k - 1) * (q.k - 1) * 900 + (q.k - 1) * 200 : 0; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + fall, z }; }
function make(who: Who[], o: Opts): Mound {
  const n = who.length, size = n < 2 ? 0 : n < 5 ? 1 : 2, g = HILLS[size], w: Mound = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, size, stage: 'ready', clock: 3.4, own: Array(total(g)).fill(-1), f: [], foes: [], pads: [], made: 0, next: 1.5, snake: 5, ice: 0, gong: GONG, rounds: 0, show: 0, paid: who.map(() => 0), stolen: who.map(() => 0), ouch: who.map(() => 0) };
  const r = g.rows - 3; w.f = who.map(q => { const c = Math.min(count(g, r) - 1, Math.floor((q.i + 0.5) * count(g, r) / n)); return { i: q.i, r, c, fr: r, fc: c, k: 1, d: 0.27, high: 44, dx: 0, dy: 0, sx: 1, sy: -1, want: null, big: false, rest: 0, pause: 0, out: 0, safe: 0, ride: 0, face: q.i < n / 2 ? 1 : -1, up: false }; }); pads(w); say(w, 'ready'); return w;
}
function pads(w: Mound) { const g = HILLS[w.size]; w.pads = [-1, 1].map(s => [1 + Math.floor(roll(w) * (g.rows - 3)), s]); if (w.size) for (const s of [-1, 1]) { const r = 1 + Math.floor(roll(w) * (g.rows - 3)); if (!w.pads.some(p => p[0] === r && p[1] === s)) w.pads.push([r, s]); } }
/** the empty place beside the hill where a pad floats */
export const beside = (g: Hill, p: number[]) => [p[0], p[1] < 0 ? -1 : g.base + p[0]];
/** four ways to hop: down and left keeps the same number, because each row starts half a block further out */
export const next = (r: number, c: number, x: number, y: number, n = 1) => [r + y * n, c + (y > 0 ? (x > 0 ? n : 0) : x > 0 ? 0 : -n)];
const start = (q: Hopper, r: number, c: number, d: number, high: number) => { q.fr = q.r; q.fc = q.c; q.r = r; q.c = c; q.k = 0; q.d = d; q.high = high; };
const add = (w: Mound, t: number) => { const g = HILLS[w.size], c = Math.floor(roll(w) * g.base); w.foes.push({ n: w.made++, t, r: 0, c, fr: SKY, fc: c, k: 0, d: 0.55, high: 40, wait: 0, lure: null }); };
function hurt(w: Mound, f: Frog, why: string) { const p = place(HILLS[w.size], f); f.out = 1.7; f.big = false; f.want = null; w.ouch[f.i]++; say(w, why, p.x, p.y, f.i); }
function land(w: Mound, f: Frog) {
  const g = HILLS[w.size], k = nth(g, f.r, f.c), was = w.own[k], p = spot(g, f.r, f.c); if (was === f.i) return; w.own[k] = f.i; const z = 10; w.pts[f.i] += z; if (was >= 0) w.stolen[f.i]++; say(w, was < 0 ? 'paint' : 'steal', p.x, p.y, f.i, z);
  if (w.f.length === 1 && w.own.every(o => o === 0)) { w.pts[0] += 500; say(w, 'all', CX, 300, 0, 500); w.gong = Math.min(w.gong, 0.6); }
}
function gong(w: Mound) { const g = HILLS[w.size]; w.paid = w.pts.map(() => 0); for (const o of w.own) if (o >= 0) w.paid[o] += 50; w.paid.forEach((p, i) => { w.pts[i] += p; }); w.rounds++; w.show = 2.6; w.foes = []; w.next = 1; w.snake = 5; w.ice = 0; say(w, 'gong', CX, g.top, -1, w.rounds); }
function foe(w: Mound, q: Foe) {
  const g = HILLS[w.size]; q.k += DT / q.d; if (q.k < 1) return; if (!on(g, q.r, q.c)) { if (q.k - DT / q.d < 1 && q.lure) { w.pts[q.lure[2]] += 500; const p = spot(g, q.r, q.c); say(w, 'lured', p.x, p.y, q.lure[2], 500); } return; }
  if (q.wait === 0) { q.wait = q.t === 2 ? [0.34, 0.2, 0.12][w.pace] : 0.1; if (q.t === 3) { const k = nth(g, q.r, q.c); if (w.own[k] >= 0) { w.own[k] = -1; const p = spot(g, q.r, q.c); say(w, 'wash', p.x, p.y); } } else if (q.t < 2) { const p = spot(g, q.r, q.c); say(w, 'bonk', p.x, p.y); } }
  if ((q.wait -= DT) > 0) { q.k = 1; return; } q.wait = 0; const d = [0.52, 0.43, 0.36][w.pace];
  if (q.t === 1 && q.r === g.rows - 1) { q.t = 2; q.wait = 0.8; const p = spot(g, q.r, q.c); say(w, 'hatch', p.x, p.y); q.k = 1; return; }
  if (q.t !== 2) { const [r, c] = next(q.r, q.c, roll(w) < 0.5 ? 1 : -1, 1); start(q, r, c, q.t === 0 ? d : d * 1.1, 46); return; }
  let to = q.lure; if (!to) { const f = w.f.filter(f => f.out <= 0 && f.ride <= 0).sort((a, b) => Math.hypot(a.r - q.r, a.c - q.c) - Math.hypot(b.r - q.r, b.c - q.c))[0]; if (!f) { q.k = 1; q.wait = 0.2; return; } to = [f.r, f.c]; }
  let best: number[] | null = null, low = 1e9; const b = spot(g, to[0], to[1]); for (const x of [-1, 1]) for (const y of [-1, 1]) { const m = next(q.r, q.c, x, y), hit = !!q.lure && m[0] === q.lure[0] && m[1] === q.lure[1]; if (!on(g, m[0], m[1]) && !hit) continue; const a = spot(g, m[0], m[1]), z = Math.hypot(a.x - b.x, (a.y - b.y) * 1.2) + roll(w) * 20; if (z < low) { low = z; best = m; } } if (best) start(q, best[0], best[1], d, 50);
}
function step(w: Mound) {
  w.t += DT; if (w.done) return; w.clock -= DT; const g = HILLS[w.size];
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = GONG * TIMES; say(w, 'go'); for (const f of w.f) land(w, f); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; }
  if (w.show > 0) { w.clock += DT; if ((w.show -= DT) > 0) return; w.show = 0; if (w.rounds >= TIMES) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; } w.own.fill(-1); w.gong = GONG; w.clock = GONG * (TIMES - w.rounds); pads(w); for (const f of w.f) if (f.out <= 0 && f.ride <= 0) { f.safe = 1; if (f.k >= 1) land(w, f); } return; }
  if ((w.gong -= DT) <= 0) { gong(w); return; } w.ice = Math.max(0, w.ice - DT);
  if (w.ice <= 0) { const n = w.f.length, most = 1 + w.pace + Math.ceil(n / 2) + Math.min(2, w.rounds); if ((w.next -= DT) <= 0) { w.next = [2.6, 1.9, 1.4][w.pace] / (1 + n * 0.09) * (0.7 + roll(w) * 0.6); const z = roll(w); if (w.foes.length < most) add(w, z < 0.13 ? 3 : z < 0.2 ? 4 : 0); } const snakes = w.foes.filter(q => q.t === 1 || q.t === 2).length; if (snakes < (n > 5 ? 2 : 1) && (w.snake -= DT) <= 0) { w.snake = 6; add(w, 1); } for (const q of w.foes) foe(w, q); }
  for (const f of w.f) {
    f.rest = Math.max(0, f.rest - DT); f.safe = Math.max(0, f.safe - DT); if (f.out > 0) { if (!on(g, f.r, f.c)) f.k += DT / f.d; if ((f.out -= DT) <= 0) { const c = Math.floor(roll(w) * g.base); Object.assign(f, { out: 0, safe: 2.2, r: 0, c, fr: SKY, fc: c, k: 0, d: 0.5, big: false }); } continue; }
    if (f.ride > 0) { if ((f.ride -= DT) <= 0) { const c = Math.floor((g.base - 1) / 2); Object.assign(f, { ride: 0, r: 0, c, fr: SKY, fc: c, k: 0.7, d: 0.5, safe: 1.4 }); } continue; }
    if (f.k < 1) { f.k += DT / f.d; if (f.k < 1) continue; const p = w.pads.findIndex(p => { const b = beside(g, p); return b[0] === f.r && b[1] === f.c; });
      if (p >= 0) { const at = w.pads[p], b = beside(g, at), s = spot(g, b[0], b[1]); w.pads.splice(p, 1); f.ride = 1.3; f.k = 1; say(w, 'ride', s.x, s.y, f.i); for (const q of w.foes) if (q.t === 2 && !q.lure && Math.abs(q.r - b[0]) < 4 && Math.abs(q.c - b[1]) < 5) q.lure = [b[0], b[1], f.i]; continue; } if (!on(g, f.r, f.c)) { hurt(w, f, 'fall'); continue; } f.k = 1; f.pause = 0.05; land(w, f); }
    if ((f.pause -= DT) > 0) continue; let v = f.want; f.want = null; if (!v && (f.dx || f.dy)) v = [f.dx, f.dy]; if (!v) continue; const x = v[0] || f.sx, y = v[1] || f.sy; f.sx = x; f.sy = y; const n = f.big && f.rest <= 0 ? 2 : 1, [r, c] = next(f.r, f.c, x, y, n); f.big = false; f.face = x; f.up = y < 0;
    if (!on(g, r, c) && !w.pads.some(p => { const b = beside(g, p); return b[0] === r && b[1] === c; }) && (w.pace === 0 || n > 1)) { f.pause = 0.15; continue; } if (n > 1) f.rest = 2.5; start(f, r, c, n > 1 ? 0.42 : 0.27, n > 1 ? 120 : 44); const p = spot(g, f.fr, f.fc); say(w, n > 1 ? 'leap' : 'hop', p.x, p.y, f.i);
  }
  for (const f of w.f) if (f.out <= 0 && f.ride <= 0) { const p = place(g, f); for (const q of w.foes) { if (q.k > 1.05 && !on(g, q.r, q.c)) continue; const o = place(g, q); if (Math.abs(o.z - p.z) > 60 || Math.hypot(o.x - p.x, o.y - p.y) > g.w * 0.3) continue; if (q.t === 3) { w.pts[f.i] += 300; q.k = 99; q.r = 99; say(w, 'snail', o.x, o.y, f.i, 300); } else if (q.t === 4) { w.pts[f.i] += 100; q.k = 99; q.r = 99; w.ice = 4; say(w, 'ice', o.x, o.y, f.i, 100); } else if (f.safe <= 0 && w.ice <= 0) { hurt(w, f, 'out'); break; } } }
  w.foes = w.foes.filter(q => on(g, q.r, q.c) || q.k < 2.2);
}
function think(w: Mound, i: number, level: number) {
  const f = w.f[i], g = HILLS[w.size]; f.dx = f.dy = 0; if (f.out > 0 || f.ride > 0 || w.stage !== 'go' || w.show > 0 || f.k < 1 || f.pause > 0 || f.want) return; if (roll(w) < [0.9, 0.7, 0][level]) return; // beginners dither
  const risk = (r: number, c: number) => { let z = 0; if (w.ice > 0 || f.safe > 0.6) return 0; for (const q of w.foes) { if (q.t > 2) continue; if (q.r === r && q.c === c) z += 12; else if (q.fr === r && q.fc === c && q.k < 0.5) z += 9; else if (q.t < 2 && q.r === r - 1 && (q.c === c || q.c === c - 1)) z += 4; else if (q.t === 2 && Math.abs(q.r - r) < 2 && Math.abs(q.c - c) < 2) z += 7; } return z; };
  const worth = (r: number, c: number, deep: number, seen: number[]): number => { const k = nth(g, r, c), o = w.own[k]; let v = seen.includes(k) || o === i ? 0 : o < 0 ? 3 : 2.4; for (const q of w.foes) if (q.t > 2 && q.r === r && q.c === c) v += 5; if (!deep) return v; let b = -1; for (const x of [-1, 1]) for (const y of [-1, 1]) { const [a, d] = next(r, c, x, y); if (on(g, a, d)) b = Math.max(b, worth(a, d, deep - 1, [...seen, k])); } return v + b * 0.8; };
  const near = w.foes.some(q => q.t === 2 && Math.abs(q.r - f.r) < 3 && Math.abs(q.c - f.c) < 3); let best = -(level ? risk(f.r, f.c) : 0) - 0.5, go: number[] | null = null; for (const x of [-1, 1]) for (const y of [-1, 1]) { const [r, c] = next(f.r, f.c, x, y), pad = w.pads.some(p => { const b = beside(g, p); return b[0] === r && b[1] === c; }); let v = pad ? (near ? 14 : -4) : on(g, r, c) ? worth(r, c, 3, []) : -99; if (v < -90) continue; v += roll(w) * [6, 1.6, 0.3][level]; if (roll(w) < [0.5, 0.85, 1][level]) v -= risk(r, c); if (v > best) { best = v; go = [x, y]; } } f.want = go;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100, way = (q: Hopper) => [q.r, q.c, q.fr, q.fc, r2(q.k), r2(q.d), q.high];
/** own: a letter a block. f: [the seven of a hopper, out, safe, riding, facing, back view, rest left]. foes: [the seven, number, kind] */
export interface Snap { t: number; stage: number; clock: number; size: number; own: string; f: number[][]; foes: number[][]; pads: number[][]; ice: number; gong: number; rounds: number; show: number; paid: number[]; pts: number[]; ev: World['ev'] }
export const HOP: Rules<Mound, Snap> = {
  id: 'hop', four: false, eight: true, buttons: [{ id: 'leap', label: 'Leap', colour: '#e8742f', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const f = w.f[i]; f.dx = Math.sign(m.x); f.dy = -Math.sign(m.y); if (f.dx || f.dy) f.want = [f.dx, f.dy]; if (f.dx) f.sx = f.dx; if (f.dy) f.sy = f.dy; if (taps[0] && f.rest <= 0 && f.out <= 0) { f.big = true; if (!f.want) f.want = [f.sx, f.sy]; } },
  role: () => 'frog',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), size: w.size, own: w.own.map(o => (o < 0 ? '.' : o)).join(''), f: w.f.map(f => [...way(f), r2(f.out), f.safe > 0 ? 1 : 0, r2(f.ride), f.face, f.up ? 1 : 0, r2(f.rest)]), foes: w.foes.map(q => [...way(q), q.n % 1000, q.t]), pads: w.pads, ice: r2(w.ice), gong: r2(w.gong), rounds: w.rounds, show: r2(w.show), paid: w.paid, pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
