// Mole Patrol: moles dig their own tunnels after the beetles in the vegetable patch. A pump blows a beetle up until it pops; a boulder with nothing under it falls on whoever is below.
// Everybody walks from the middle of one square to the middle of the next, so a place is a square, a direction and how far along.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const S = 66, COLS = 26, ROWS = 13, TOP = 26, WIDE = 1716, TALL = 884, REACH = 3.3;
/** right, down, left, up */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export interface Walker { c: number; r: number; /** which way, or -1 for standing */ d: number; p: number }
export interface Mole extends Walker { i: number; face: number; want: number; hold: boolean; tap: boolean; cool: number; /** the beetle on the end of the pump, or -1 */ on: number; show: number; out: number; safe: number; goal: number; think: number }
/** k: 0 beetle, 1 fire newt. puff: 0 to 4. ghost: seconds of walking through earth, or below 0 the wait for it */
export interface Pest extends Walker { n: number; k: number; puff: number; ease: number; ghost: number; gx: number; gy: number; fire: number; hot: number; face: number }
/** s: 0 resting, 1 wobbling, 2 falling, 3 in pieces */
export interface Rock { n: number; c: number; r: number; y: number; s: number; t: number; who: number; got: number; from: number }
export interface Patch extends World { die: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; wave: number; dug: number[]; m: Mole[]; f: Pest[]; rocks: Rock[]; turnip: number[] | null; prize: number; made: number; rest: number; pops: number[]; ouch: number[] }
const SECS = 100, at = (c: number, r: number) => r * COLS + c, inside = (c: number, r: number) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const mid = (c: number, r: number) => ({ x: (c + 0.5) * S, y: TOP + (r + 0.5) * S });
export const spot = (q: Walker) => { const a = mid(q.c, q.r), v = q.d < 0 ? [0, 0] : DIRS[q.d]; return { x: a.x + v[0] * q.p * S, y: a.y + v[1] * q.p * S }; };
const pest = (q: Pest) => (q.ghost > 0 ? { x: q.gx, y: q.gy } : spot(q));
function ground(w: Patch) {
  const n = w.m.length; w.dug = Array(COLS * ROWS).fill(0); for (let c = 0; c < COLS; c++) w.dug[c] = 1; w.f = []; w.rocks = []; w.turnip = null; w.prize = 9; const many = Math.min(12, 4 + Math.ceil(n * 0.8) + Math.min(2, w.wave)), used = new Set<number>();
  for (let j = 0, tries = 0; j < many && tries < 400; tries++) { const flat = roll(w) < 0.6, c = 1 + Math.floor(roll(w) * (COLS - 4)), r = 2 + Math.floor(roll(w) * (ROWS - (flat ? 3 : 5))), cells = [0, 1, 2].map(k => (flat ? [c + k, r] : [c, r + k])); let ok = true; for (const [x, y] of cells) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (used.has(at(x + a, y + b))) ok = false; if (!ok) continue; for (const [x, y] of cells) { used.add(at(x, y)); w.dug[at(x, y)] = 1; } const [x, y] = cells[1]; w.f.push({ n: w.made++, k: j % 3 === 2 ? 1 : 0, c: x, r: y, d: -1, p: 0, puff: 0, ease: 0, ghost: -(5 + roll(w) * 14), gx: 0, gy: 0, fire: 0, hot: 2, face: 1 }); j++; }
  for (let j = 0, tries = 0; j < 4 + Math.ceil(n / 2) && tries < 300; tries++) { const c = 1 + Math.floor(roll(w) * (COLS - 2)), r = 1 + Math.floor(roll(w) * 8), k = at(c, r); if (used.has(k) || used.has(k + COLS) || w.rocks.some(o => Math.abs(o.c - c) < 2 && Math.abs(o.r - r) < 3)) continue; w.rocks.push({ n: w.made++, c, r, y: 0, s: 0, t: 0, who: -1, got: 0, from: r }); j++; }
}
const home = (w: Patch, m: Mole) => { Object.assign(m, { c: Math.min(COLS - 1, Math.floor((m.i + 0.5) * COLS / w.m.length)), r: 0, d: -1, p: 0, on: -1, out: 0 }); };
function make(who: Who[], o: Opts): Patch {
  const w: Patch = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, stage: 'ready', clock: 3.4, wave: 0, dug: [], m: [], f: [], rocks: [], turnip: null, prize: 9, made: 0, rest: 0, pops: who.map(() => 0), ouch: who.map(() => 0) };
  w.m = who.map(q => ({ i: q.i, c: 0, r: 0, d: -1, p: 0, face: 1, want: -1, hold: false, tap: false, cool: 0, on: -1, show: 0, out: 0, safe: 0, goal: -1, think: 0 })); w.m.forEach(m => home(w, m)); ground(w); say(w, 'ready'); return w;
}
const rocky = (w: Patch, c: number, r: number) => w.rocks.some(q => q.s < 2 && q.c === c && q.r === r);
function hurt(w: Patch, m: Mole) { const p = spot(m); m.out = 1.8; m.on = -1; m.hold = m.tap = false; w.ouch[m.i]++; say(w, 'out', p.x, p.y, m.i); }
export function dig(w: Patch, c: number, r: number, who: number) { const k = at(c, r); if (!w.dug[k]) { w.dug[k] = 1; w.pts[who] += 5; const p = mid(c, r); say(w, 'dig', p.x, p.y, who); } for (const q of w.rocks) if (!q.s && q.c === c && q.r === r - 1) { q.s = 1; q.t = 0.75; q.who = who; const p = mid(q.c, q.r); say(w, 'wobble', p.x, p.y, who); } }
function walk(w: Patch, m: Mole) {
  if (m.d >= 0 && m.want >= 0 && m.want !== m.d && (m.want + 2) % 4 === m.d) { const v = DIRS[m.d]; m.c += v[0]; m.r += v[1]; m.p = 1 - m.p; m.d = m.want; m.face = m.d; }
  if (m.d < 0 || m.p >= 1) { if (m.p >= 1) { m.c += DIRS[m.d][0]; m.r += DIRS[m.d][1]; m.p = 0; } if (m.want < 0) { m.d = -1; return; } m.face = m.want; const c = m.c + DIRS[m.want][0], r = m.r + DIRS[m.want][1]; if (!inside(c, r) || rocky(w, c, r)) { m.d = -1; return; } m.d = m.want; }
  else if (m.want < 0 && m.p < 0.12) { m.d = -1; m.p = 0; return; } const c = m.c + DIRS[m.d][0], r = m.r + DIRS[m.d][1], was = m.p; m.p += ((w.dug[at(c, r)] ? 250 : 175) * DT) / S; if (was < 0.45 && m.p >= 0.45) dig(w, c, r, m.i);
}
/** how far the pump reaches the way a mole is facing, and the first beetle it meets */
export function aim(w: Patch, m: Mole) { const p = spot(m), v = DIRS[m.face]; let far = REACH * S; for (let k = 1; k <= 4; k++) { const c = Math.floor((p.x + v[0] * k * S * 0.98) / S), r = Math.floor((p.y - TOP + v[1] * k * S * 0.98) / S); if (!inside(c, r) || !w.dug[at(c, r)] || rocky(w, c, r)) { far = Math.min(far, (k - 0.45) * S); break; } } let hit: Pest | null = null, low = far + 24; for (const f of w.f) { if (f.ghost > 0) continue; const q = spot(f), a = (q.x - p.x) * v[0] + (q.y - p.y) * v[1], b = Math.abs((q.x - p.x) * v[1]) + Math.abs((q.y - p.y) * v[0]); if (a > -6 && a < low && b < 34) { low = a; hit = f; } } return { far: hit ? low : far, hit }; }
const deep = (r: number) => (r < 4 ? 200 : r < 7 ? 300 : r < 10 ? 400 : 500);
function puff(w: Patch, m: Mole, f: Pest) { f.puff++; f.ease = 0.9; m.cool = 0.26; const p = spot(f); if (f.puff < 4) { say(w, 'puff', p.x, p.y, m.i, f.puff); return; } const z = deep(f.r) * (f.k ? 1.5 : 1); w.pts[m.i] += z; w.pops[m.i]++; w.f = w.f.filter(q => q !== f); for (const q of w.m) if (q.on === f.n) { if (q !== m) w.pts[q.i] += 100; q.on = -1; } say(w, 'pop', p.x, p.y, m.i, z); }
function near(w: Patch, x: number, y: number) { let b: Mole | null = null, d = 1e9; for (const m of w.m) if (m.out <= 0) { const p = spot(m), z = Math.hypot(p.x - x, p.y - y); if (z < d) { d = z; b = m; } } return { m: b, d }; }
function crawl(w: Patch, f: Pest) {
  if (f.puff > 0) { f.fire = 0; if ((f.ease -= DT) <= 0) { f.puff--; f.ease = 0.8; } return; } const v = [84, 108, 138][w.pace] * (1 + Math.min(4, w.wave) * 0.06) * (w.f.length < 3 ? 1.25 : 1), p = pest(f), t = near(w, p.x, p.y);
  if (f.ghost > 0) { if (!t.m) return; f.ghost -= DT; const q = spot(t.m), d = Math.max(1, t.d); f.gx += (q.x - f.gx) / d * v * 0.62 * DT; f.gy += (q.y - f.gy) / d * v * 0.62 * DT; const c = Math.floor(f.gx / S), r = Math.floor((f.gy - TOP) / S), a = mid(c, r); if (f.ghost < 6.5 && inside(c, r) && w.dug[at(c, r)] && !rocky(w, c, r) && Math.hypot(a.x - f.gx, a.y - f.gy) < 14) { f.ghost = -(12 + roll(w) * 10); f.c = c; f.r = r; f.d = -1; f.p = 0; } else if (f.ghost < 0.1) f.ghost = 0.1; return; }
  if (f.k && f.fire > 0) { f.fire -= DT; if (f.fire < 0.7 && f.fire + DT >= 0.7) say(w, 'fire', p.x, p.y); if (f.fire <= 0) { f.fire = 0; f.hot = 3; } return; }
  if (f.k && (f.hot -= DT) <= 0 && t.m && t.d < S * 3.4) { const q = spot(t.m); if (Math.abs(q.y - p.y) < 26 && (q.x - p.x) * f.face > 0 && w.dug[at(Math.max(0, Math.min(COLS - 1, Math.floor((p.x + f.face * S) / S))), f.r)]) { f.fire = 1.4; say(w, 'heat', p.x, p.y); return; } }
  if (f.d < 0 || f.p >= 1) { if (f.d >= 0) { f.c += DIRS[f.d][0]; f.r += DIRS[f.d][1]; f.p = 0; } let best = -1, low = 1e9; const q = t.m ? spot(t.m) : { x: CX, y: 60 }; for (let d = 0; d < 4; d++) { const c = f.c + DIRS[d][0], r = f.r + DIRS[d][1]; if (!inside(c, r) || !w.dug[at(c, r)] || rocky(w, c, r)) continue; const a = mid(c, r), z = Math.abs(a.x - q.x) + Math.abs(a.y - q.y) + roll(w) * 90 + (f.d >= 0 && (d + 2) % 4 === f.d ? 260 : 0); if (z < low) { low = z; best = d; } } f.d = best; if (best === 0) f.face = 1; if (best === 2) f.face = -1; if ((f.ghost += 0.2) >= 0 && t.d > S * 2 && f.puff === 0) { f.ghost = 9; f.gx = p.x; f.gy = p.y; say(w, 'ghost', p.x, p.y); return; } }
  if (f.d >= 0) f.p += (v * DT) / S; f.ghost = Math.min(-0.01, f.ghost + DT * 0.5);
}
const CX = WIDE / 2;
function fall(w: Patch, q: Rock) {
  if (q.s === 1) { if ((q.t -= DT) <= 0) { q.s = 2; w.dug[at(q.c, q.r)] = 1; const p = mid(q.c, q.r); say(w, 'drop', p.x, p.y, q.who); } return; } if (q.s === 3) { q.t -= DT; return; } if (q.s !== 2) return; q.y += 430 * DT; const x = (q.c + 0.5) * S, y = mid(q.c, q.r).y + q.y;
  for (const f of w.f) { const p = pest(f); if (f.ghost <= 0 && Math.abs(p.x - x) < 44 && p.y > y - 20 && p.y - y < 46) { q.got++; const z = [500, 1000, 1500, 2500][Math.min(3, q.got - 1)]; if (q.who >= 0) { w.pts[q.who] += z; w.pops[q.who]++; } for (const m of w.m) if (m.on === f.n) m.on = -1; f.puff = 9; say(w, 'squash', p.x, p.y, q.who, z); } } w.f = w.f.filter(f => f.puff < 9);
  for (const m of w.m) if (m.out <= 0 && m.safe <= 0) { const p = spot(m); if (Math.abs(p.x - x) < 40 && p.y > y && p.y - y < 44) hurt(w, m); } const r = q.r + Math.floor(q.y / S) + 1; if (q.y % S < 430 * DT + 1 && (r >= ROWS || !w.dug[at(q.c, r)] || rocky(w, q.c, r))) { q.s = 3; q.t = 0.7; q.y = Math.round(q.y / S) * S; say(w, 'crash', x, mid(q.c, q.r).y + q.y); }
}
function step(w: Patch) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  for (const q of w.rocks) fall(w, q); w.rocks = w.rocks.filter(q => q.s < 3 || q.t > 0);
  for (const m of w.m) {
    m.cool -= DT; m.show = Math.max(0, m.show - DT); if (m.out > 0) { if ((m.out -= DT) <= 0) { home(w, m); m.safe = 2.6; } continue; } m.safe = Math.max(0, m.safe - DT);
    const press = m.tap || m.hold; if (m.on >= 0) { const f = w.f.find(f => f.n === m.on), a = f && aim(w, m); if (!f || a!.hit !== f || (m.want >= 0 && !press)) m.on = -1; else { m.show = 0.12; if (press && m.cool <= (m.tap ? 0.14 : 0)) { m.tap = false; puff(w, m, f); } if (m.on >= 0 && (press || m.want < 0)) continue; } }
    if (press && m.cool <= 0) { m.tap = false; const a = aim(w, m); m.show = 0.25; if (a.hit) { m.on = a.hit.n; puff(w, m, a.hit); } else { m.cool = 0.38; const p = spot(m); say(w, 'miss', p.x, p.y, m.i); } } if (m.show > 0.05 && m.on < 0 && m.cool > 0.15) continue; walk(w, m);
  }
  for (const f of w.f) crawl(w, f);
  for (const m of w.m) if (m.out <= 0 && m.safe <= 0) { const p = spot(m); for (const f of w.f) { if (f.puff) continue; const q = pest(f); if (Math.hypot(p.x - q.x, p.y - q.y) < 31 || (f.k && f.fire > 0 && f.fire < 0.7 && Math.abs(q.y - p.y) < 30 && (p.x - q.x) * f.face > 0 && Math.abs(p.x - q.x) < S * 2.7)) { hurt(w, m); break; } } }
  if (!w.turnip && (w.prize -= DT) <= 0) { const k = [...Array(COLS * (ROWS - 1)).keys()].map(k => k + COLS).filter(k => w.dug[k]); const z = k[Math.floor(roll(w) * k.length)]; w.prize = 14; if (z !== undefined) { w.turnip = [z % COLS, Math.floor(z / COLS), 9]; const p = mid(w.turnip[0], w.turnip[1]); say(w, 'turnip', p.x, p.y); } } if (w.turnip) { const a = mid(w.turnip[0], w.turnip[1]), m = w.m.find(m => { const p = spot(m); return m.out <= 0 && Math.hypot(p.x - a.x, p.y - a.y) < 40; }); if (m) { w.pts[m.i] += 400; say(w, 'eat', a.x, a.y, m.i, 400); w.turnip = null; } else if ((w.turnip[2] -= DT) <= 0) w.turnip = null; }
  if (!w.f.length) { if (w.rest <= 0) { w.rest = 2.4; say(w, 'clear'); } else if ((w.rest -= DT) <= 0) { w.rest = 0; w.wave++; ground(w); for (const m of w.m) { const out = m.out; home(w, m); m.out = out; m.safe = 1.5; } say(w, 'wave', 0, 0, -1, w.wave + 1); } }
}
function think(w: Patch, i: number, level: number) {
  const m = w.m[i]; if (m.out > 0 || w.stage !== 'go') { m.want = -1; m.hold = false; return; } if (w.t < m.think) return; m.think = w.t + [0.24, 0.13, 0.07][level]; const p = spot(m); m.hold = false;
  const foes = w.f.map(f => { const q = pest(f); return { f, x: q.x, y: q.y, d: Math.abs(q.x - p.x) + Math.abs(q.y - p.y) }; }).sort((a, b) => a.d - b.d), a = aim(w, m); if (a.hit && roll(w) > [0.3, 0.1, 0][level]) { m.hold = true; m.want = -1; return; }
  const drop = w.rocks.find(q => (q.s === 1 || q.s === 2) && Math.abs((q.c + 0.5) * S - p.x) < 50 && mid(q.c, q.r).y + q.y < p.y); if (drop && roll(w) < [0.4, 0.8, 1][level]) { m.want = m.c > COLS / 2 ? 2 : 0; return; }
  const close = foes[0]; if (close && close.d < S * 2.2 && !close.f.puff) { const dx = close.x - p.x, dy = close.y - p.y, to = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3, off = Math.min(Math.abs(dx), Math.abs(dy)); if (close.f.ghost <= 0 && off < 30 && m.cool <= 0 && close.d > S * 0.7) { m.want = to; return; } if (roll(w) < [0.4, 0.75, 0.95][level]) { const away = [0, 1, 2, 3].filter(d => inside(m.c + DIRS[d][0], m.r + DIRS[d][1]) && !rocky(w, m.c + DIRS[d][0], m.r + DIRS[d][1])).sort((a, b) => (DIRS[a][0] * dx + DIRS[a][1] * dy) - (DIRS[b][0] * dx + DIRS[b][1] * dy)); m.want = away[0] ?? -1; return; } }
  if (m.d >= 0 && m.p > 0.2 && m.p < 0.85) return; let g = foes.find(f => f.f.n === m.goal); if (!g || roll(w) < 0.02) { g = foes[Math.min(foes.length - 1, Math.floor(roll(w) * Math.min(3, foes.length)))]; m.goal = g ? g.f.n : -1; } let x = g ? g.x : CX, y = g ? g.y : 200; if (w.turnip && roll(w) < 0.6) { const t = mid(w.turnip[0], w.turnip[1]); if (Math.abs(t.x - p.x) + Math.abs(t.y - p.y) < 400) { x = t.x; y = t.y; } }
  const dx = x - p.x, dy = y - p.y, l = [Math.abs(dx) > 24 ? (dx > 0 ? 0 : 2) : -1, Math.abs(dy) > 24 ? (dy > 0 ? 1 : 3) : -1]; if (Math.abs(dx) < Math.abs(dy) !== roll(w) < 0.12) l.reverse(); m.want = l.find(d => d >= 0 && inside(m.c + DIRS[d][0], m.r + DIRS[d][1]) && !rocky(w, m.c + DIRS[d][0], m.r + DIRS[d][1])) ?? Math.floor(roll(w) * 4);
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100, L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** which squares are dug, six to a letter */
export const post = (d: number[]) => { let s = ''; for (let i = 0; i < d.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (d[i + k] || 0) << k; s += L[v]; } return s; };
export const open = (s: string) => { const d: number[] = []; for (const c of s) { const v = L.indexOf(c); for (let k = 0; k < 6; k++) d.push((v >> k) & 1); } return d.slice(0, COLS * ROWS); };
/** m: [x, y, facing, walking, out, safe, how far the pump is out]. f: [number, kind, x, y, puff, ghost, facing, fire]. rocks: [number, x, y, state] */
export interface Snap { t: number; stage: number; clock: number; wave: number; dug: string; m: number[][]; f: number[][]; rocks: number[][]; turnip: number[] | null; rest: number; pts: number[]; ev: World['ev'] }
export const MOLES: Rules<Patch, Snap> = {
  id: 'moles', four: true, buttons: [{ id: 'pump', label: 'Pump', colour: '#e8574a', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const q = w.m[i]; q.want = m.x > 0 ? 0 : m.x < 0 ? 2 : m.y < 0 ? 1 : m.y > 0 ? 3 : -1; q.hold = !!(m.b & 1); if (taps[0]) q.tap = true; },
  role: () => 'mole',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), wave: w.wave, dug: post(w.dug), m: w.m.map(m => { const p = spot(m); return [r0(p.x), r0(p.y), m.face, m.d >= 0 ? 1 : 0, r2(m.out), m.safe > 0 ? 1 : 0, m.show > 0 ? r0(aim(w, m).far) : 0]; }), f: w.f.map(f => { const p = pest(f); return [f.n % 1000, f.k, r0(p.x), r0(p.y), f.puff, f.ghost > 0 ? 1 : 0, f.face, r2(f.fire)]; }), rocks: w.rocks.map(q => { const p = mid(q.c, q.r); return [q.n % 1000, p.x, r0(p.y + q.y), q.s]; }), turnip: w.turnip ? w.turnip.map(r2) : null, rest: r2(w.rest), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
