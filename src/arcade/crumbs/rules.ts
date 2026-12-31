// Crumbs!: mice eat a kitchen floor clean while cats hunt them. The mazes are made up from a number, so every floor is new and nobody has to be sent one.
// With four or more people, everybody is a cat for one of the two or three turns; computers make the cats up to four.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const COLS = 33, ROWS = 17, HOME: [number, number] = [16, 8];
/** right, down, left, up */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const at = (x: number, y: number) => y * COLS + x, wrapX = (x: number) => (x + COLS) % COLS;
const CHEESE = [at(1, 3), at(31, 3), at(1, 13), at(31, 13)];
const STARTS: [number, number][] = [[15, 15], [17, 15], [1, 15], [31, 15], [15, 1], [17, 1], [1, 1], [31, 1]];

/** '#' wall, '.' floor. The right half mirrors the left, and there are no dead ends */
export function maze(seed: number): string {
  const r = dice(seed * 31 + 7), m: string[] = Array(COLS * ROWS).fill('#'), open = (x: number, y: number) => { m[at(x, y)] = '.'; m[at(COLS - 1 - x, y)] = '.'; };
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) open(1 + 2 * i, 1 + 2 * j);
  const seen = new Set<number>([0]), path: [number, number][] = [[0, 0]], mix = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  while (path.length) {
    const [i, j] = path[path.length - 1], to = mix(DIRS.slice()).find(d => { const a = i + d[0], b = j + d[1]; return a >= 0 && b >= 0 && a < 8 && b < 8 && !seen.has(b * 8 + a); }); if (!to) { path.pop(); continue; }
    const a = i + to[0], b = j + to[1]; seen.add(b * 8 + a); open(1 + 2 * i + to[0], 1 + 2 * j + to[1]); path.push([a, b]);
  }
  for (const y of [5, 11]) open(0, y); // the holes in the skirting board, from one side to the other
  for (let y = 7; y < 10; y++) for (let x = 15; x < 18; x++) m[at(x, y)] = '.';
  for (const y of mix([1, 3, 5, 11, 13, 15]).slice(0, 3)) open(16, y);
  const ways = (x: number, y: number) => DIRS.filter(d => m[at(wrapX(x + d[0]), y + d[1])] === '.');
  const nodes = mix(Array.from({ length: 64 }, (_, k) => k)); let more = 9;
  for (const k of nodes) { const x = 1 + 2 * (k % 8), y = 1 + 2 * (k >> 3), w = ways(x, y).length; if (w > 1 && (w > 2 || more-- <= 0)) continue; const shut = mix(DIRS.filter(d => { const a = x + d[0], b = y + d[1]; return a > 0 && a < 17 && b > 0 && b < ROWS - 1 && m[at(a, b)] === '#'; })); if (shut.length) open(x + shut[0][0], y + shut[0][1]); }
  return m.join('');
}

export interface Mover { /** whose, or -1 for a computer's cat */ i: number; cat: boolean; /** what kind of computer's cat */ kind: number; x: number; y: number; d: number; p: number; want: number; out: number; safe: number; brave: number; run: number; chain: number; dash: number; rest: number; /** the cell a computer last made its mind up in */ mind: number; at: number; /** the crumb a computer is making for */ goal: number }
export interface Kitchen extends World { die: number; pace: number; seed: number; floor: number; walls: string; food: string; left: number; m: Mover[]; heat: number; heats: number; cats: number[][]; stage: 'ready' | 'go' | 'stop'; clock: number; treat: [number, number, number, number] | null; next: number; fresh: number; eaten: number[]; caught: number[]; hits: number[] }
const SECS = 50, ALONE = 80, READY = 3.4, STOP = 2;
const MOUSE = [6.6, 7.4, 8], CAT = [5.3, 6.5, 7.5], KITTY = [6.6, 7.6, 8.2], BRAVE = [8.5, 7, 5.5];
export const PTS = { crumb: 10, cheese: 50, treat: 200, cat: 150, clear: 100, catch: 500 };

/** who is a cat in which turn: nobody below four, else everybody once */
export function deal(n: number, r: () => number): number[][] {
  if (n < 4) return [[]]; const each = n < 7 ? 2 : 3, turns = Math.ceil(n / each), l = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  const out: number[][] = Array.from({ length: turns }, () => []); l.forEach((p, k) => out[k % turns].push(p)); return out;
}
const mover = (i: number, cat: boolean, x: number, y: number, kind = 0): Mover => ({ i, cat, kind, x, y, d: -1, p: 0, want: -1, out: 0, safe: 0, brave: 0, run: 0, chain: 0, dash: 0, rest: 0, mind: -1, at: 0, goal: -1 });
function lay(w: Kitchen) { w.walls = maze(w.seed + w.floor * 101); w.food = w.walls.split('').map((c, k) => { const x = k % COLS, y = Math.floor(k / COLS); return c !== '.' || x === 0 || x === COLS - 1 || (Math.abs(x - 16) < 2 && Math.abs(y - 8) < 2) ? ' ' : CHEESE.includes(k) ? 'o' : '.'; }).join(''); w.left = w.food.split('').filter(c => c !== ' ').length; w.treat = null; w.next = 9; }
const homeOf = (k: number): [number, number] => [15 + (k % 3), 7 + 2 * (Math.floor(k / 3) % 2)];
function places(w: Kitchen) { let c = 0, m = 0; for (const q of w.m) { const [x, y] = q.cat ? homeOf(c++) : STARTS[m++]; Object.assign(q, { x, y, d: -1, p: 0, want: -1, out: 0, safe: 0, brave: 0, run: 0, dash: 0, rest: 0, mind: -1 }); } }
function heat(w: Kitchen, k: number) {
  w.heat = k; w.floor = k * 10; lay(w); const cats = w.cats[k]; w.m = []; for (let i = 0; i < w.who.length; i++) w.m.push(mover(i, cats.includes(i), 0, 0));
  for (let j = cats.length; j < 4; j++) w.m.push(mover(-1, true, 0, 0, j)); places(w); w.stage = 'ready'; w.clock = READY; w.mark++; say(w, 'ready');
}
function make(who: Who[], o: Opts): Kitchen {
  const w: Kitchen = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, seed: o.seed % 100000, floor: 0, walls: '', food: '', left: 0, m: [], heat: 0, heats: 0, cats: [], stage: 'ready', clock: 0, treat: null, next: 9, fresh: 0, eaten: who.map(() => 0), caught: who.map(() => 0), hits: who.map(() => 0) };
  w.cats = deal(who.length, dice(o.seed + 5)); w.heats = w.cats.length; heat(w, 0); return w;
}

const isOpen = (w: Kitchen, x: number, y: number, d: number) => d >= 0 && w.walls[at(wrapX(x + DIRS[d][0]), y + DIRS[d][1])] === '.';
/** where it is, in cells */
export const place = (q: Mover): [number, number] => (q.d < 0 ? [q.x, q.y] : [q.x + DIRS[q.d][0] * q.p, q.y + DIRS[q.d][1] * q.p]);
const near = (a: Mover, b: Mover) => { const [x, y] = place(a), [u, v] = place(b); return Math.abs(x - u) + Math.abs(y - v) < 0.72; };
function speed(w: Kitchen, q: Mover) { let v = !q.cat ? MOUSE[w.pace] : q.i < 0 ? CAT[w.pace] * (1 + 0.04 * Math.min(3, w.floor % 10)) : KITTY[w.pace]; if (q.cat && q.run > 0) v *= 0.68; if (q.brave > 0) v *= 1.1; if (q.dash > 0) v *= 1.5; return v; }
function move(w: Kitchen, q: Mover) {
  if (q.d < 0) { if (!isOpen(w, q.x, q.y, q.want)) return; q.d = q.want; q.p = 0; }
  else if (q.want === (q.d + 2) % 4) { q.x = wrapX(q.x + DIRS[q.d][0]); q.y += DIRS[q.d][1]; q.p = 1 - q.p; q.d = q.want; }
  q.p += speed(w, q) * DT; if (q.p < 1) return;
  q.x = wrapX(q.x + DIRS[q.d][0]); q.y += DIRS[q.d][1]; q.p -= 1; if (!q.cat) eat(w, q);
  if (isOpen(w, q.x, q.y, q.want)) q.d = q.want; else if (!isOpen(w, q.x, q.y, q.d)) { q.d = -1; q.p = 0; }
}
function eat(w: Kitchen, q: Mover) {
  const k = at(q.x, q.y), c = w.food[k]; if (w.treat && w.treat[0] === q.x && w.treat[1] === q.y) { w.treat = null; w.pts[q.i] += PTS.treat; say(w, 'treat', q.x, q.y, q.i, PTS.treat); }
  if (c === ' ') return; w.food = w.food.slice(0, k) + ' ' + w.food.slice(k + 1); w.left--; w.eaten[q.i]++; w.pts[q.i] += c === 'o' ? PTS.cheese : PTS.crumb;
  if (c === 'o') { q.brave = BRAVE[w.pace]; q.chain = 0; say(w, 'cheese', q.x, q.y, q.i); }
  if (!w.left) { for (const o of w.m) if (!o.cat) w.pts[o.i] += PTS.clear; say(w, 'clear', 16, 8, q.i, PTS.clear); w.fresh = 1.6; }
}

// ---------- finding the way ----------
/** how many steps from any of these cells to every other */
export function field(walls: string, from: number[], shut?: (k: number, d: number) => boolean): Int16Array {
  const f = new Int16Array(COLS * ROWS).fill(-1), q: number[] = []; for (const k of from) if (f[k] < 0) { f[k] = 0; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], x = k % COLS, y = (k - x) / COLS; for (const d of DIRS) { const n = at(wrapX(x + d[0]), y + d[1]); if (walls[n] !== '.' || f[n] >= 0 || (shut && shut(n, f[k] + 1))) continue; f[n] = f[k] + 1; q.push(n); } } return f;
}
/** the cell it is in, or about to be in */
const next = (q: Mover): [number, number] => (q.d < 0 ? [q.x, q.y] : [wrapX(q.x + DIRS[q.d][0]), q.y + DIRS[q.d][1]]);
const cell = (q: Mover) => { const [x, y] = next(q); return at(x, y); };
const best = (w: Kitchen, q: Mover, score: (k: number, d: number) => number, back = true) => { const [x, y] = next(q); let b = q.want, s = -1e9; for (let d = 0; d < 4; d++) { if (!isOpen(w, x, y, d) || (!back && q.d >= 0 && d === (q.d + 2) % 4)) continue; const v = score(at(wrapX(x + DIRS[d][0]), y + DIRS[d][1]), d); if (v > s) { s = v; b = d; } } return b; };
/** only once in each cell, and now and then: is it time to think? */
function due(w: Kitchen, q: Mover) { const c = cell(q); if (c === q.mind && w.t - q.at < 0.4) return false; q.mind = c; q.at = w.t; return true; }
function stalk(w: Kitchen, q: Mover, level: number) {
  if (!due(w, q)) return; const mice = w.m.filter(m => !m.cat && m.out <= 0), bold = mice.filter(m => m.brave > 0);
  if (bold.length) { const f = field(w.walls, bold.map(cell)); if (f[cell(q)] < 9) { q.want = best(w, q, k => f[k] + roll(w) * 0.5); return; } }
  const prey = mice.filter(m => m.brave <= 0 && m.safe <= 0); const rest = q.i < 0 && (w.t + q.kind * 4) % 22 < 5;
  if (!prey.length || rest || roll(w) < [0.4, 0.14, 0.04][level]) { q.want = best(w, q, () => roll(w), false); return; }
  const me = field(w.walls, [cell(q)]), l = prey.sort((a, b) => me[cell(a)] - me[cell(b)]), m = l[q.i < 0 && l.length > 1 ? (q.kind >> 1) % 2 : 0]; let goal = cell(m);
  if (q.kind % 2 && m.d >= 0 && me[goal] > 5) { let [x, y] = next(m); for (let s = 0; s < 4 && isOpen(w, x, y, m.d); s++) { x = wrapX(x + DIRS[m.d][0]); y += DIRS[m.d][1]; } goal = at(x, y); } // half of them head you off
  const f = field(w.walls, [goal]); q.want = best(w, q, k => -f[k], q.i >= 0); if (q.i >= 0 && level && q.rest <= 0 && me[cell(m)] < 5 && roll(w) < 0.3) dash(w, q);
}
function forage(w: Kitchen, q: Mover, level: number) {
  if (!due(w, q)) return; const cats = w.m.filter(m => m.cat && m.out <= 0), here = cell(q);
  if (roll(w) < [0.3, 0.12, 0.03][level]) { q.want = best(w, q, () => roll(w)); return; }
  if (q.brave > 1.2 && cats.length) { const f = field(w.walls, cats.map(cell)); if (f[here] < q.brave * 3) { q.want = best(w, q, k => -f[k]); return; } }
  const fear = q.brave > 0.6 || q.safe > 1 || !cats.length ? null : field(w.walls, cats.map(cell)), f = field(w.walls, [here], fear ? (k, d) => fear[k] <= d + (level > 1 ? 0 : 1) : undefined); let goal = -1, s = 1e9;
  for (let k = 0; k < f.length; k++) { if (f[k] < 0) continue; const c = w.food[k], tr = w.treat && at(w.treat[0], w.treat[1]) === k; if (c === ' ' && !tr) continue; const v = f[k] - (tr ? 12 : c === 'o' && fear && fear[here] < 7 ? 14 : 0) + (fear ? Math.max(0, (level > 1 ? 4 : 6) - fear[k]) * 1.5 : 0) + (k === q.goal ? -2.5 : 0); if (v < s && (f[k] || c !== ' ')) { s = v; goal = k; } }
  if (fear && fear[here] < 4 && q.rest <= 0 && level) dash(w, q);
  q.goal = goal; if (goal < 0 || goal === here) { q.want = best(w, q, k => (fear ? fear[k] : 0) + roll(w)); return; }
  let k = goal; const x0 = here % COLS; while (f[k] > 1) { const x = k % COLS, y = (k - x) / COLS; for (const d of DIRS) { const n = at(wrapX(x + d[0]), y + d[1]); if (f[n] === f[k] - 1) { k = n; break; } } }
  const y0 = (here - x0) / COLS; q.want = DIRS.findIndex(d => at(wrapX(x0 + d[0]), y0 + d[1]) === k);
}
function dash(w: Kitchen, q: Mover) { if (q.rest > 0 || q.out > 0 || w.stage !== 'go') return; q.dash = 0.75; q.rest = 6; const [x, y] = place(q); say(w, 'dash', x, y, q.i); }

function step(w: Kitchen) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = w.who.length < 2 ? ALONE : SECS; say(w, 'go'); } return; }
  if (w.stage === 'stop') { if (w.clock <= 0) { if (w.heat + 1 < w.heats) heat(w, w.heat + 1); else w.done = true; } return; }
  if (w.clock <= 0) { w.stage = 'stop'; w.clock = STOP; say(w, 'stop'); return; }
  if (w.fresh > 0) { w.fresh -= DT; if (w.fresh <= 0) { w.floor++; lay(w); places(w); for (const q of w.m) if (!q.cat) q.safe = 1.5; say(w, 'floor'); } return; }
  if (w.treat) { w.treat[3] -= DT; if (w.treat[3] <= 0) w.treat = null; } else if ((w.next -= DT) <= 0) { w.next = 11; const free: number[] = []; for (let k = 0; k < w.food.length; k++) if (w.walls[k] === '.' && w.food[k] === ' ' && k % COLS > 0 && k % COLS < COLS - 1) free.push(k); const k = free[Math.floor(roll(w) * free.length)]; w.treat = [k % COLS, Math.floor(k / COLS), Math.floor(roll(w) * 4), 9]; say(w, 'plop', w.treat[0], w.treat[1]); }
  const bold = w.m.some(m => !m.cat && m.brave > 0);
  for (const q of w.m) {
    if (q.out > 0) { q.out -= DT; if (q.out <= 0) { if (q.cat) { [q.x, q.y] = homeOf(w.m.indexOf(q)); } else { const c = w.m.filter(m => m.cat && m.out <= 0); const f = field(w.walls, c.length ? c.map(cell) : [at(...HOME)]), s = STARTS.slice().sort((a, b) => f[at(...b)] - f[at(...a)])[0]; [q.x, q.y] = s; q.safe = 2; } q.d = q.want = -1; q.p = 0; q.mind = -1; say(w, 'back', q.x, q.y, q.i); } continue; }
    q.safe = Math.max(0, q.safe - DT); q.brave = Math.max(0, q.brave - DT); q.dash = Math.max(0, q.dash - DT); q.rest = Math.max(0, q.rest - DT); if (q.cat) q.run = bold ? 1 : 0;
    if (q.i < 0) stalk(w, q, w.pace); move(w, q);
  }
  for (const c of w.m) { if (!c.cat || c.out > 0) continue; for (const m of w.m) { if (m.cat || m.out > 0 || (m.safe > 0 && m.brave <= 0) || c.out > 0 || !near(c, m)) continue; const [x, y] = place(m);
    if (m.brave > 0) { const n = PTS.cat * Math.min(4, ++m.chain); w.pts[m.i] += n; w.hits[m.i]++; c.out = 3.5; say(w, 'bop', x, y, m.i, n); }
    else { m.out = 3; m.dash = 0; w.caught[m.i]++; if (c.i >= 0) { w.pts[c.i] += PTS.catch; w.hits[c.i]++; } say(w, 'catch', x, y, m.i, c.i >= 0 ? c.i + 1 : 0); } } }
}
const mine = (w: Kitchen, i: number) => w.m.find(q => q.i === i)!;
export interface SMover { i: number; cat: boolean; kind: number; x: number; y: number; d: number; out: boolean; safe: boolean; brave: number; run: boolean; dash: boolean; rest: number }
export interface Snap { t: number; stage: number; clock: number; heat: number; heats: number; seed: number; food: string; fresh: boolean; treat: number[] | null; m: SMover[]; pts: number[]; ev: World['ev'] }
/** which of the floor's crumbs are left, six to a letter */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function thin(food: string) { let o = ''; for (let i = 0; i < food.length; i += 6) { let n = 0; for (let k = 0; k < 6; k++) if (food[i + k] && food[i + k] !== ' ') n |= 1 << k; o += ABC[n]; } return o; }
export const isLeft = (t: string, k: number) => !!(ABC.indexOf(t[Math.floor(k / 6)]) & (1 << k % 6));
export const isCheese = (k: number) => CHEESE.includes(k);
const r2 = (x: number) => Math.round(x * 100) / 100;

export const CRUMBS: Rules<Kitchen, Snap> = {
  id: 'crumbs', four: true, buttons: [{ id: 'dash', label: 'Dash', colour: '#e0483e', main: true }],
  make, step,
  hear(w, i, m: PadMsg, taps) { const q = mine(w, i), d = m.x > 0 ? 0 : m.x < 0 ? 2 : m.y < 0 ? 1 : m.y > 0 ? 3 : -1; if (d >= 0) q.want = d; if (taps[0]) dash(w, q); },
  think(w, i, level) { const q = mine(w, i); if (q.out > 0 || w.stage !== 'go') return; if (q.cat) stalk(w, q, level); else forage(w, q, level); },
  role: (w, i) => (mine(w, i).cat ? 'cat' : 'mouse'),
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), heat: w.heat, heats: w.heats, seed: w.seed + w.floor * 101, food: thin(w.food), fresh: w.fresh > 0, treat: w.treat ? w.treat.map(r2) : null, pts: w.pts.slice(), ev: w.ev.slice(-8),
    m: w.m.map(q => { const [x, y] = place(q); return { i: q.i, cat: q.cat, kind: q.kind, x: r2(x), y: r2(y), d: q.d, out: q.out > 0, safe: q.safe > 0, brave: r2(q.brave), run: q.run > 0, dash: q.dash > 0, rest: r2(q.rest) }; }) }),
};
