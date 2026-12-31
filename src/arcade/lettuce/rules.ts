// Lettuce Alone: gardeners with pea shooters, and a caterpillar that winds down through the lettuces and splits wherever it is hit.
// A caterpillar is a list of squares, head first, so following it is only putting one on the front and taking one off the back.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const S = 52, COLS = 33, ROWS = 17, WIDE = 1716, TALL = 884, BED = 11, UP = 1250;
/** c: its squares, head first, and the two it has just left. d: which way it goes along; v: down (1) or up. dive: straight down, after a sour lettuce */
export interface Worm { n: number; c: number[]; d: number; v: number; dive: boolean }
export interface Hand { i: number; x: number; y: number; dx: number; dy: number; hold: boolean; tap: boolean; cool: number; out: number; safe: number; three: number; goal: number[]; think: number }
/** 0 grasshopper, 1 ladybird, 2 slug, 3 butterfly */
export interface Bug { n: number; k: number; x: number; y: number; vx: number; vy: number; hp: number; at: number }
export interface Plot extends World { die: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; wave: number; beat: number; every: number; more: number; rest: number; /** strength of each lettuce, 0 for none, 5 to 8 when sour */ l: number[]; w: Worm[]; h: Hand[]; shots: { x: number; y: number; vx: number; who: number }[]; bugs: Bug[]; made: number; hop: number; drop: number; slug: number; hits: number[]; ouch: number[] }
const SECS = 95, MOST = 100, at = (c: number, r: number) => r * COLS + c, col = (k: number) => k % COLS, row = (k: number) => Math.floor(k / COLS);
export const mid = (k: number) => ({ x: col(k) * S + S / 2, y: row(k) * S + S / 2 });
/** where a worm's part j is, f of the way (-1 to 1) from its last square to this one */
export function part(c: number[], j: number, f: number) { const a = mid(c[j]), b = mid(c[Math.min(c.length - 1, j + 1)]); if (f >= 0) return { x: b.x + (a.x - b.x) * f, y: b.y + (a.y - b.y) * f }; const o = mid(c[Math.min(c.length - 1, j + 2)]); return { x: b.x + (o.x - b.x) * -f, y: b.y + (o.y - b.y) * -f }; }
function make(who: Who[], o: Opts): Plot {
  const n = who.length, w: Plot = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, stage: 'ready', clock: 3.4, wave: 0, beat: 0, every: 0.15, more: 0, rest: 0, l: Array(COLS * ROWS).fill(0), w: [], h: [], shots: [], bugs: [], made: 0, hop: 7, drop: 5, slug: 14, hits: who.map(() => 0), ouch: who.map(() => 0) };
  for (let k = 0; k < 46; k++) w.l[at(Math.floor(roll(w) * COLS), 1 + Math.floor(roll(w) * 13))] = 4;
  w.h = who.map(q => ({ i: q.i, x: WIDE / 2 + (q.i - (n - 1) / 2) * Math.min(200, 1500 / n), y: 806, dx: 0, dy: 0, hold: false, tap: false, cool: 0, out: 0, safe: 0, three: 0, goal: [WIDE / 2, 800], think: 0 })); say(w, 'ready'); return w;
}
/** a new one, with its tail still waiting outside the gate */
function worm(w: Plot, len: number, d: number, r = 0) { const c = Array(len + 2).fill(at(d > 0 ? 0 : COLS - 1, r)); w.w.push({ n: w.made++, c, d, v: 1, dive: false }); }
function wave(w: Plot) { const n = w.h.length, many = 1 + Math.floor(n / 3), len = 10 + Math.min(5, w.wave) + (n > 1 ? 2 : 0); for (let j = 0; j < many; j++) worm(w, len, (j + w.wave) % 2 ? -1 : 1, j); w.more = 22; w.every = [0.18, 0.145, 0.118][w.pace] * Math.max(0.72, 1 - w.wave * 0.05); say(w, 'wave', 0, 0, -1, w.wave + 1); }
function crawl(w: Plot, q: Worm) {
  let c = col(q.c[0]), r = row(q.c[0]); if (r >= ROWS - 1) { q.v = -1; q.dive = false; } else if (r <= BED && q.v < 0) q.v = 1;
  if (q.dive) r++; else { const to = c + q.d, l = to < 0 || to >= COLS ? 1 : w.l[at(to, r)]; if (!l) c = to; else { if (l > 4) q.dive = true; r += q.v; q.d = -q.d; } }
  q.c.unshift(at(c, r)); q.c.pop();
}
const plant = (w: Plot, k: number) => { if (row(k) < ROWS - 1 && !w.l[k] && w.l.reduce((a, b) => a + (b ? 1 : 0), 0) < MOST) w.l[k] = 4; };
/** hit in the middle, it becomes two, and the part that was hit becomes a lettuce */
export function split(w: Plot, q: Worm, j: number, who: number) {
  const k = q.c[j], p = mid(k), z = j ? 20 : 100; w.pts[who] += z; w.hits[who]++; say(w, 'part', p.x, p.y, who, z); plant(w, k); const c = q.c.slice(j + 1); let d = -q.d; for (let i = 0; i + 1 < c.length; i++) { const x = col(c[i]) - col(c[i + 1]); if (x) { d = i % 2 ? -Math.sign(x) : Math.sign(x); break; } }
  w.w = w.w.filter(o => o !== q); if (j > 0) w.w.push({ ...q, c: q.c.slice(0, j + 2) }); if (c.length > 2) w.w.push({ n: w.made++, c, d, v: q.v, dive: false });
}
function hurt(w: Plot, h: Hand) { h.out = 1.8; h.three = 0; h.hold = h.tap = false; w.ouch[h.i]++; say(w, 'out', h.x, h.y, h.i); }
const bug = (w: Plot, k: number, x: number, y: number, vx: number, vy: number) => w.bugs.push({ n: w.made++, k, x, y, vx, vy, hp: k === 1 ? 2 : 1, at: w.t });
function bugs(w: Plot) {
  const q = [0.8, 1, 1.2][w.pace], n = w.h.length; if ((w.hop -= DT) <= 0) { w.hop = (8 - w.pace) / (1 + n * 0.1) * (0.7 + roll(w) * 0.6); if (w.bugs.filter(b => !b.k).length < 1 + n / 4) { const d = roll(w) < 0.5 ? 1 : -1; bug(w, 0, d > 0 ? -30 : WIDE + 30, 640, d * 150 * q, 280 * q); say(w, 'hop'); } }
  if ((w.drop -= DT) <= 0) { w.drop = 2.5 + roll(w) * 3; let low = 0; for (let k = at(0, BED); k < w.l.length; k++) if (w.l[k]) low++; if (low < 8 + n) { const x = Math.floor(roll(w) * COLS) * S + S / 2; bug(w, 1, x, -30, 0, 390 * q); say(w, 'drop', x, 30); } }
  if ((w.slug -= DT) <= 0) { w.slug = 13 + roll(w) * 6; const d = roll(w) < 0.5 ? 1 : -1; bug(w, 2, d > 0 ? -40 : WIDE + 40, (2 + Math.floor(roll(w) * 7)) * S + S / 2, d * 170 * q, 0); say(w, 'slug'); }
  for (const b of w.bugs) {
    b.x += b.vx * DT; b.y += b.vy * DT; const k = b.x > 0 && b.x < WIDE && b.y > 0 && b.y < TALL ? at(Math.floor(b.x / S), Math.floor(b.y / S)) : -1;
    if (b.k === 0) { if ((b.y < 560 && b.vy < 0) || (b.y > TALL - 40 && b.vy > 0) || roll(w) < 0.006) b.vy = -b.vy; if (k >= 0 && w.l[k]) w.l[k] = 0; } else if (b.k === 1) { if (k >= 0 && row(k) > 0 && b.y % S < b.vy * DT && roll(w) < 0.32) plant(w, k); } else if (b.k === 2) { if (k >= 0 && w.l[k] && w.l[k] < 5) w.l[k] += 4; } else b.vy = Math.cos((w.t - b.at) * 3) * 130;
  }
  w.bugs = w.bugs.filter(b => b.hp > 0 && b.x > -60 && b.x < WIDE + 60 && b.y < TALL + 40);
}
function pop(w: Plot, b: Bug, s: { x: number; y: number; who: number }) { if (--b.hp > 0) { b.vy *= 1.5; say(w, 'ping', b.x, b.y, s.who); return; } const near = w.h[s.who].y - b.y, z = [near < 130 ? 500 : near < 240 ? 300 : 200, 150, 400, 500][b.k]; w.pts[s.who] += z; say(w, b.k === 3 ? 'gold' : 'pop', b.x, b.y, s.who, z); if (b.k === 3) w.h[s.who].three = 12; }
function step(w: Plot) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); wave(w); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  w.beat += DT / w.every; if (w.beat >= 1) { w.beat -= 1; for (const q of w.w) crawl(w, q); } bugs(w);
  for (const h of w.h) {
    h.cool -= DT; h.safe = Math.max(0, h.safe - DT); h.three = Math.max(0, h.three - DT); if (h.out > 0) { if ((h.out -= DT) <= 0) { h.out = 0; h.safe = 2.2; h.y = 806; } continue; }
    const z = h.dx && h.dy ? 0.76 : 1; h.x = Math.max(28, Math.min(WIDE - 28, h.x + h.dx * 560 * z * DT)); h.y = Math.max(BED * S + 26, Math.min(TALL - 40, h.y + h.dy * 460 * z * DT));
    if ((h.tap || h.hold) && h.cool <= 0 && w.shots.filter(s => s.who === h.i).length < (h.three ? 9 : 3)) { for (const vx of h.three ? [-260, 0, 260] : [0]) w.shots.push({ x: h.x, y: h.y - 40, vx, who: h.i }); h.cool = 0.19; h.tap = false; say(w, 'fire', h.x, h.y, h.i); }
  }
  for (const s of w.shots) { s.y -= UP * DT; s.x += s.vx * DT; if (s.y < 0 || s.x < 0 || s.x >= WIDE) { s.y = -99; continue; }
    const b = w.bugs.find(b => b.hp > 0 && Math.abs(b.x - s.x) < 40 && Math.abs(b.y - s.y) < 34); if (b) { pop(w, b, s); s.y = -99; continue; }
    let hit = false; for (const q of w.w) { for (let j = 0; j < q.c.length - 2 && !hit; j++) { const p = part(q.c, j, w.beat); if (Math.abs(p.x - s.x) < 29 && Math.abs(p.y - s.y) < 28) { split(w, q, j, s.who); hit = true; } } if (hit) break; } if (hit) { s.y = -99; continue; }
    const k = at(Math.floor(s.x / S), Math.floor(s.y / S)), l = w.l[k]; if (l) { const left = (l - 1) % 4; w.l[k] = left ? (l > 4 ? 4 : 0) + left : 0; if (!left) w.pts[s.who] += 5; say(w, left ? 'leaf' : 'gone', s.x, s.y, s.who); s.y = -99; } }
  if (w.shots.some(s => s.y < 0)) w.shots = w.shots.filter(s => s.y >= 0);
  for (const h of w.h) if (h.out <= 0 && h.safe <= 0) { let bad = w.bugs.some(b => b.k < 2 && Math.abs(b.x - h.x) < 42 && Math.abs(b.y - h.y) < 42); for (const q of w.w) if (!bad && row(q.c[0]) >= BED - 2) for (let j = 0; j < q.c.length - 2 && !bad; j++) { const p = part(q.c, j, w.beat); bad = Math.abs(p.x - h.x) < 34 && Math.abs(p.y - h.y) < 37; } if (bad) hurt(w, h); }
  if (!w.w.length) { if (w.rest <= 0) { w.rest = 1.8; w.l = w.l.map(l => (l ? 4 : 0)); const d = roll(w) < 0.5 ? 1 : -1; bug(w, 3, d > 0 ? -30 : WIDE + 30, 300, d * 260, 0); say(w, 'clear'); } else if ((w.rest -= DT) <= 0) { w.rest = 0; w.wave++; wave(w); } } else if ((w.more -= DT) <= 0) { w.more = 9; worm(w, 5, roll(w) < 0.5 ? 1 : -1); say(w, 'more'); }
}
function think(w: Plot, i: number, level: number) {
  const h = w.h[i]; if (h.out > 0 || w.stage !== 'go') { h.dx = h.dy = 0; h.hold = false; return; } if (w.t < h.think) return; h.think = w.t + [0.3, 0.17, 0.09][level]; const own = WIDE * (i + 0.5) / w.h.length; let best = 1e9, gx = own;
  const see = (x: number, y: number, vx: number, less: number) => { const to = x + vx * (h.y - y) / UP, d = Math.abs(to - h.x) + Math.abs(to - own) * 0.8 + Math.max(0, 500 - y) * 0.25 - less; if (y < h.y - 40 && d < best) { best = d; gx = to; } };
  for (const q of w.w) for (let j = 0; j < q.c.length - 2; j += j ? 3 : 1) { const p = part(q.c, j, w.beat); see(p.x, p.y, q.dive ? 0 : q.d * S / w.every * (j ? 0.8 : 1), j ? 0 : 60); } for (const b of w.bugs) see(b.x, b.y, b.vx, 160);
  h.goal = [gx + (roll(w) - 0.5) * [110, 56, 16][level], 800 - (i % 3) * 24]; h.hold = roll(w) > [0.4, 0.12, 0][level]; const wary = roll(w) < [0.45, 0.8, 0.98][level];
  let bx = 0, by = 0, low = 1e9; for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) { const x = h.x + dx * 64, y = h.y + dy * 56; let bad = Math.abs(x - h.goal[0]) + Math.abs(y - h.goal[1]) * 0.5; if (wary) { for (const b of w.bugs) if (b.k < 2) for (const t of [0.08, 0.25]) { const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y); if (d < 100) bad += (100 - d) * 12; } for (const q of w.w) if (row(q.c[0]) >= BED - 2) for (let j = 0; j < q.c.length - 2; j++) { const p = part(q.c, j, w.beat), d = Math.hypot(p.x + (j ? 0 : q.d * 60) - x, p.y - y); if (d < 92) bad += (92 - d) * 10; } } if (x < 30 || x > WIDE - 30 || y < BED * S + 26 || y > TALL - 30) bad += 260; if (bad < low) { low = bad; bx = dx; by = dy; } } h.dx = Math.abs(h.goal[0] - h.x) < 14 && !by && Math.abs(bx) ? 0 : bx; h.dy = by;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** l: three letters for each lettuce, its square times 9 plus its strength, in base 36. w: [number, along, down, square, square...] */
export interface Snap { t: number; stage: number; clock: number; wave: number; beat: number; every: number; rest: number; l: string; w: number[][]; h: number[][]; shots: number[][]; bugs: number[][]; pts: number[]; ev: World['ev'] }
export const post = (l: number[]) => l.map((v, k) => (v ? (k * 9 + v).toString(36).padStart(3, '0') : '')).join('');
export function open(s: string) { const o: number[][] = []; for (let i = 0; i < s.length; i += 3) { const v = parseInt(s.slice(i, i + 3), 36), k = Math.floor((v - 1) / 9); o.push([k, v - k * 9]); } return o; }
export const LETTUCE: Rules<Plot, Snap> = {
  id: 'lettuce', four: false, eight: true, buttons: [{ id: 'fire', label: 'Peas', colour: '#4fa83a', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const h = w.h[i]; h.dx = Math.sign(m.x); h.dy = -Math.sign(m.y); h.hold = !!(m.b & 1); if (taps[0]) h.tap = true; },
  role: () => 'gardener',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), wave: w.wave, beat: r2(w.beat), every: Math.round(w.every * 1000) / 1000, rest: r2(w.rest), l: post(w.l), w: w.w.map(q => [q.n % 1000, q.d, q.dive ? 1 : 0, ...q.c]), h: w.h.map(h => [r0(h.x), r0(h.y), h.dx, r2(h.out), h.safe > 0 ? 1 : 0, r0(h.three)]), shots: w.shots.map(s => [r0(s.x), r0(s.y), s.vx, s.who]), bugs: w.bugs.map(b => [b.n % 1000, b.k, r0(b.x), r0(b.y), r0(b.vx), r0(b.vy)]), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
