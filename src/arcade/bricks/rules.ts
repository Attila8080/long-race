// Wall to Wall: sausage dogs along the bottom, balls, and a garden wall to knock down. A ball is whoever's touched it last, and so are the points it makes.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, COLS = 22, BW = 78, BH = 36, TOP = 128, SECS = 105, HALF = 88, LONG = 148, RAD = 13, BIG = 21, PAY = 100, CHIP = 25, CHAIN = 10, DONE = 500, CAT = 500, TREAT = 50, ROW = [796, 846];
/** out: which dog it belongs to when it is dropped, or -1 for an extra one, which is just gone. who: whose touched it last. on: held by its dog. ram: bricks it still goes straight through */
export interface Ball { n: number; home: number; who: number; x: number; y: number; vx: number; vy: number; v: number; on: boolean; gone: number; ram: number; chain: number }
export interface Dog { i: number; x: number; y: number; v: number; dir: number; whack: number; cool: number; long: number; bark: number; big: number; think: number; to: number; miss: number }
/** something falling out of a brick. k: 0 a longer dog, 1 two more balls, 2 a bark that breaks bricks, 3 a bowling ball */
export interface Bone { n: number; k: number; x: number; y: number }
export interface Woof { n: number; x: number; y: number; who: number }
/** wall: a row is 22 numbers: 0 nothing, 1 a brick, 2 a hard one, 3 a hard one that is cracked, 4 one with something in it */
export interface Bricks extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; lv: number; rest: number; wall: number[][]; dogs: Dog[]; balls: Ball[]; bones: Bone[]; woofs: Woof[]; cat: { x: number; dir: number; next: number }; made: number; drops: number[] }
/** the walls, each a drawing of one half; the other half is its mirror. Rows are used from the top, more of them the more dogs there are */
const PLANS = [
  ['11111111111', '1........11', '14111111411', '11111211111', '11411111141', '11111111111', '22.11211.22', '11111111111'],
  ['..111..1111', '.11411.1141', '1112111.111', '1121211.121', '111211..111', '.14111.1141', '..111..1111', '...1...1111'],
  ['1.1.1.1.1.1', '11111111111', '21412141214', '11111111111', '1.1.1.1.1.1', '11411141114', '21212121212', '11111111111'],
  ['11...111..1', '111...1141.', '.1141..1111', '..1121..111', '1..1111..11', '11..1141..1', '211..1111..', '1111..1211.'],
];
function build(w: Bricks) { const d = dice(w.seed * 37 + w.lv * 613), p = PLANS[(w.lv + (w.seed % 4)) % 4], n = Math.min(8, 3 + Math.ceil(w.who.length * 0.65) + (w.lv > 2 ? 1 : 0)); w.wall = p.slice(0, n).map(r => { const h = [...r].map(c => (c === '.' ? 0 : +c === 1 && d() < 0.04 ? 4 : +c === 1 && d() < (w.who.length - 2) * 0.09 ? 2 : +c)); return [...h, ...h.slice().reverse()]; }); w.rest = 0; }
function make(who: Who[], o: Opts): Bricks {
  const n = who.length, w: Bricks = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, lv: 1, rest: 0, wall: [], dogs: [], balls: [], bones: [], woofs: [], cat: { x: -200, dir: 1, next: 9 }, made: 0, drops: who.map(() => 0) };
  w.dogs = who.map((q, j) => ({ i: q.i, x: ((j + 0.5) * WIDE) / n, y: ROW[n > 3 ? j % 2 : 0], v: 0, dir: 0, whack: 0, cool: 0, long: 0, bark: 0, big: 0, think: 0, to: 0, miss: 0 })); w.dogs.forEach((g, j) => w.balls.push({ n: w.made++, home: j, who: g.i, x: g.x, y: g.y - 40, vx: 0, vy: 0, v: 0, on: true, gone: 0, ram: 0, chain: 0 })); build(w); say(w, 'ready'); return w;
}
export const half = (d: { long: number }) => (d.long > 0 ? LONG : HALF);
const pace = (w: Bricks) => [470, 560, 650][w.pace] * (1 + (w.lv - 1) * 0.05);
function serve(w: Bricks, b: Ball, off = 0) { b.on = false; b.v = pace(w); b.chain = 0; const a = off || (roll(w) - 0.5) * 0.7; b.vx = Math.sin(a) * b.v; b.vy = -Math.cos(a) * b.v; }
function smash(w: Bricks, r: number, c: number, who: number, chain: number) {
  const k = w.wall[r][c], x = (c + 0.5) * BW, y = TOP + (r + 0.5) * BH; if (!k) return; if (k === 2) { w.wall[r][c] = 3; w.pts[who] += CHIP; say(w, 'chip', x, y, who, CHIP); return; }
  w.wall[r][c] = 0; const pay = PAY + (k === 3 ? 50 : 0) + Math.min(10, chain) * CHAIN; w.pts[who] += pay; say(w, 'brick', x, y, who, pay); if (k === 4 || roll(w) < 0.02) w.bones.push({ n: w.made++, k: Math.floor(roll(w) * 4), x, y });
  if (w.wall.every(q => q.every(v => !v))) { w.pts[who] += DONE; w.rest = 1.6; w.lv++; say(w, 'clear', x, y, who, DONE); }
}
/** the brick at a place, or null */
const brickAt = (w: Bricks, x: number, y: number): [number, number] | null => { const r = Math.floor((y - TOP) / BH), c = Math.floor(x / BW); return w.wall[r]?.[c] ? [r, c] : null; };
function fly(w: Bricks, b: Ball) {
  const r = b.ram > 90 ? BIG : RAD;
  for (const way of [0, 1]) {
    if (way) b.y += (b.vy * DT) / 2; else b.x += (b.vx * DT) / 2; let hit: [number, number] | null = null; const e = way ? Math.sign(b.vy) : Math.sign(b.vx); for (const s of [0, -0.7, 0.7]) { hit = way ? brickAt(w, b.x + s * r, b.y + e * r) : brickAt(w, b.x + e * r, b.y + s * r); if (hit) break; }
    if (hit) { const hard = w.wall[hit[0]][hit[1]] === 2; smash(w, hit[0], hit[1], b.who, b.chain++); if (b.ram > 0 && !(hard && b.ram < 90)) { b.ram--; if (b.ram === 90) b.ram = 0; } else if (way) { b.vy *= -1; b.y += b.vy * DT; } else { b.vx *= -1; b.x += b.vx * DT; } }
  }
  if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); say(w, 'tick', b.x, b.y, b.who); } else if (b.x > WIDE - r) { b.x = WIDE - r; b.vx = -Math.abs(b.vx); say(w, 'tick', b.x, b.y, b.who); } if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); say(w, 'tick', b.x, b.y, b.who); }
  /** never nearly flat, or it would never come down */
  if (Math.abs(b.vy) < b.v * 0.24) { b.vy = (Math.sign(b.vy) || 1) * b.v * 0.26; const f = b.v / Math.hypot(b.vx, b.vy); b.vx *= f; b.vy *= f; }
  if (b.vy > 0) { let best: Dog | null = null; for (const d of w.dogs) if (b.y > d.y - 18 - r && b.y < d.y + 14 && Math.abs(b.x - d.x) < half(d) + r && (!best || Math.abs(b.x - d.x) < Math.abs(b.x - best.x))) best = d; if (best) bat(w, best, b); }
  const k = w.cat; if (Math.abs(k.x - b.x) < 58 && b.y < 112 && b.y > 26) { w.pts[b.who] += CAT; say(w, 'cat', k.x, 74, b.who, CAT); k.x = -200; k.next = 13; b.vy = Math.abs(b.vy); }
}
function bat(w: Bricks, d: Dog, b: Ball) {
  const off = Math.max(-1, Math.min(1, (b.x - d.x) / half(d))), a = off * 1.02 + (d.v / 900) * 0.14, hard = d.whack > 0; b.who = d.i; b.chain = 0; b.v = Math.min(pace(w) * 1.5, b.v * 1.025); const v = b.v * (hard ? 1.25 : 1); b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.y = d.y - 19 - RAD; b.ram = d.big > 0 ? 97 : hard ? 1 : 0; d.whack = 0; say(w, hard ? 'whack' : 'bat', b.x, b.y, d.i);
}
function step(w: Bricks) {
  w.t += DT; if (w.done) return; const go = w.stage === 'go';
  for (const d of w.dogs) { const v = d.dir * 980; d.v += Math.max(-7600 * DT, Math.min(7600 * DT, v - d.v)); if (w.stage !== 'stop') d.x += d.v * DT; const h = half(d) - 14; if (d.x < h) { d.x = h; d.v = 0; } if (d.x > WIDE - h) { d.x = WIDE - h; d.v = 0; } for (const k of ['whack', 'cool', 'long', 'bark', 'big'] as const) if (d[k] > 0) d[k] = Math.max(0, d[k] - DT); }
  for (const b of w.balls) if (b.on) { const d = w.dogs[b.home]; b.x = d.x; b.y = d.y - 32; }
  if (!go) { w.clock -= DT; if (w.clock <= 0) { if (w.stage === 'ready') { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } else w.done = true; } if (w.stage !== 'go') return; }
  w.clock -= DT; if (w.clock <= 0) { w.clock = 2.2; w.stage = 'stop'; say(w, 'stop'); return; }
  if (w.rest > 0) { w.rest -= DT; if (w.rest <= 0) { build(w); say(w, 'wall', WIDE / 2, 300, -1, w.lv); } }
  const k = w.cat; if (k.x < -150) { k.next -= DT; if (k.next <= 0) { k.dir = roll(w) < 0.5 ? 1 : -1; k.x = k.dir > 0 ? -110 : WIDE + 110; say(w, 'miaow', k.dir > 0 ? 60 : WIDE - 60, 74); } } else { k.x += k.dir * 150 * DT; if (k.x < -120 || k.x > WIDE + 120) { k.x = -200; k.next = 11 + roll(w) * 6; } }
  for (const b of w.balls.slice()) {
    if (b.gone > 0) { b.gone -= DT; if (b.gone <= 0) { b.on = true; b.who = w.dogs[b.home].i; b.ram = 0; say(w, 'new', w.dogs[b.home].x, w.dogs[b.home].y - 40, b.who); } continue; } if (b.on) { b.gone -= DT; if (b.gone < -4) serve(w, b); continue; } fly(w, b); fly(w, b);
    if (b.y > TALL + 30) { say(w, 'drop', b.x, TALL - 30, b.who); if (b.home < 0) w.balls = w.balls.filter(q => q !== b); else { w.drops[w.dogs[b.home].i]++; b.gone = 1.4; } }
  }
  w.bones = w.bones.filter(o => { o.y += 230 * DT; for (const d of w.dogs) if (Math.abs(o.x - d.x) < half(d) + 16 && Math.abs(o.y - d.y) < 34) { w.pts[d.i] += TREAT; say(w, 'treat', o.x, d.y - 40, d.i, o.k); if (o.k === 0) d.long = 14; else if (o.k === 2) d.bark = 8; else if (o.k === 3) d.big = 9; else { const b = w.balls.find(q => q.who === d.i && !q.on && q.gone <= 0); for (const s of [-1, 1]) if (w.balls.length < w.who.length + 7) { const q: Ball = { n: w.made++, home: -1, who: d.i, x: b ? b.x : d.x, y: b ? b.y : d.y - 34, vx: 0, vy: 0, v: 0, on: true, gone: 0, ram: 0, chain: 0 }; serve(w, q, s * (0.35 + roll(w) * 0.3)); w.balls.push(q); } } return false; } return o.y < TALL + 30; });
  w.woofs = w.woofs.filter(o => { o.y -= 900 * DT; const hit = brickAt(w, o.x, o.y); if (hit) { smash(w, hit[0], hit[1], o.who, 0); return false; } return o.y > -20; });
}
function press(w: Bricks, d: Dog) { if (w.stage !== 'go') return; const j = w.dogs.indexOf(d), b = w.balls.find(q => q.home === j && q.on && q.gone <= 0); if (b) { serve(w, b, Math.max(-0.7, Math.min(0.7, d.v / 1300 + (roll(w) - 0.5) * 0.3))); say(w, 'serve', b.x, b.y, d.i); return; } if (d.cool > 0) return; d.cool = d.bark > 0 ? 0.6 : 0.34; d.whack = 0.16; if (d.bark > 0) for (const s of [-1, 1]) w.woofs.push({ n: w.made++, x: d.x + s * half(d) * 0.7, y: d.y - 30, who: d.i }); say(w, d.bark > 0 ? 'woof' : 'swing', d.x, d.y - 30, d.i); }
/** where a ball will be when it is down at y, walls at the sides taken in */
const lands = (b: Ball, y: number) => { const t = (y - b.y) / b.vy; let x = b.x + b.vx * t; const L = WIDE - RAD * 2; x = (((x - RAD) % (2 * L)) + 2 * L) % (2 * L); return { t, x: RAD + (x > L ? 2 * L - x : x) }; };
function think(w: Bricks, i: number, level: number) {
  const d = w.dogs.find(q => q.i === i); if (!d) return; d.think -= DT;
  if (d.think <= 0) {
    d.think = [0.3, 0.17, 0.1][level]; let best = 1e9; const j = w.dogs.indexOf(d); d.to = ((j + 0.5) * WIDE) / w.dogs.length;
    for (const b of w.balls) { if (b.on || b.gone > 0 || b.vy <= 0 || b.y > d.y) continue; const q = lands(b, d.y - 30), far = Math.abs(q.x - d.x), can = far - half(d) * 0.8 < q.t * 900; if (!can) continue; const near = w.dogs.filter(o => o !== d && Math.abs(o.x - q.x) < far - 20).length, cost = q.t * 600 + far * 0.6 + near * [150, 350, 600][level]; if (cost < best) { best = cost; d.miss = (roll(w) - 0.5) * 2 * (half(d) * [1.15, 0.85, 0.75][level] + q.t * [150, 60, 15][level]); d.to = q.x + d.miss; } }
    if (level > 0) for (const o of w.bones) { const t = (d.y - o.y) / 230, far = Math.abs(o.x - d.x); if (t > 0 && far < t * 850 && t * 600 + far * 0.6 + 200 < best) { best = t * 600 + far * 0.6 + 200; d.to = o.x; } }
    const j2 = w.balls.find(b => b.home === j && b.on && b.gone <= 0); if (j2 && roll(w) < [0.2, 0.3, 0.4][level]) press(w, d); if (d.bark > 0 && roll(w) < 0.4) press(w, d);
  }
  const e = d.to - d.x; d.dir = Math.abs(e) < 26 ? 0 : Math.sign(e); if (level && d.cool <= 0 && !d.bark) for (const b of w.balls) if (!b.on && b.vy > 0 && Math.abs(b.x - d.x) < half(d) && d.y - b.y > 40 && d.y - b.y < 90 && roll(w) < [0, 0.05, 0.2][level]) { press(w, d); break; }
}
const one = (n: number) => Math.round(n), sec = (n: number) => Math.round(n * 100) / 100;
export interface Snap { t: number; stage: number; clock: number; pts: number[]; lv: number; rest: number; wall: string[]; /** x, y, which way, whack, long, bark, big */ dogs: number[][]; /** n, x, y, who, big, held */ balls: number[][]; bones: number[][]; woofs: number[][]; cat: [number, number]; ev: World['ev'] }
export const BRICKS: Rules<Bricks, Snap> = {
  id: 'bricks', four: false, eight: true, buttons: [{ id: 'whack', label: 'Whack', colour: '#ff6a4a', main: true }], make, step, think, role: () => 'sausage dog',
  hear(w: Bricks, i: number, m: PadMsg, taps: number[]) { const d = w.dogs.find(q => q.i === i); if (!d) return; d.dir = Math.abs(m.x) > 0.3 ? Math.sign(m.x) : 0; if (taps[0]) press(w, d); },
  snap: w => ({ t: sec(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: sec(Math.max(0, w.clock)), pts: w.pts, lv: w.lv, rest: w.rest > 0 ? 1 : 0, wall: w.wall.map(r => r.join('')), dogs: w.dogs.map(d => [one(d.x), d.y, d.dir, d.whack > 0 ? 1 : 0, sec(d.long), sec(d.bark), sec(d.big)]), balls: w.balls.filter(b => b.gone <= 0).map(b => [b.n, one(b.x), one(b.y), b.who, b.ram > 90 ? 1 : 0, b.on ? 1 : 0]), bones: w.bones.map(o => [o.n, o.k, one(o.x), one(o.y)]), woofs: w.woofs.map(o => [o.n, one(o.x), one(o.y), o.who]), cat: [one(w.cat.x), w.cat.dir], ev: w.ev.slice(-9) }),
};
