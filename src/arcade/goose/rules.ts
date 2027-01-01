// Wild Goose Joust: mice in armour on geese, against weasels on crows. Whoever is higher when two meet wins. A beaten rider leaves an egg; an egg left lying hatches into something worse.
// The sky goes round: out at one side, in at the other. The pond has a pike in it.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, SECS = 110, WATER = 846, THICK = 34;
/** ledges: left end, top, width. The last two are bridges that fall into the pond after two waves */
export const LEDGES = [[0, 300, 270], [1470, 300, 246], [600, 236, 480], [330, 500, 400], [1010, 460, 400], [0, 620, 230], [1516, 590, 200], [430, 780, 850], [0, 780, 430], [1280, 780, 436]] as const;
export const ledges = (lv: number) => (lv > 2 ? 8 : 10);
export interface Rider { i: number; x: number; y: number; vx: number; vy: number; dx: number; face: number; on: boolean; held: boolean; next: number; beat: number; out: number; safe: number; row: number; think: number; up: boolean }
/** k: 0 plain, 1 keen, 2 fierce */
export interface Foe { n: number; k: number; x: number; y: number; vx: number; vy: number; dx: number; face: number; on: boolean; next: number; beat: number; think: number; goal: number; born: number }
export interface Egg { n: number; x: number; y: number; vx: number; vy: number; k: number; t: number; on: boolean; fell: boolean; who: number }
export interface Joust extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; lv: number; since: number; rest: number; late: boolean; r: Rider[]; f: Foe[]; eggs: Egg[]; pike: { x: number; t: number } | null; made: number; wins: number[]; ouch: number[] }
export const BEAT = [500, 750, 1000], EGG = [250, 500, 750, 1000], HATCH = [13, 10, 8], DUEL = 300;
const round = (x: number) => ((x % WIDE) + WIDE) % WIDE;
/** the short way round from a to b */
export const way = (a: number, b: number) => { const d = round(b - a); return d > WIDE / 2 ? d - WIDE : d; };
function make(who: Who[], o: Opts): Joust {
  const w: Joust = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, lv: 0, since: 0, rest: 0, late: false, r: [], f: [], eggs: [], pike: null, made: 0, wins: who.map(() => 0), ouch: who.map(() => 0) };
  w.r = who.map((q, j) => ({ i: q.i, x: 500 + (j + 0.5) * (710 / who.length), y: 780, vx: 0, vy: 0, dx: 0, face: j < who.length / 2 ? 1 : -1, on: true, held: false, next: 0, beat: 9, out: 0, safe: 3, row: 0, think: 0, up: false })); wave(w); say(w, 'ready'); return w;
}
function wave(w: Joust) {
  w.lv++; w.since = 0; w.rest = 0; w.late = false; const n = Math.min(13, 2 + w.lv + Math.ceil(w.who.length * 0.8)); for (const r of w.r) r.row = 0;
  for (let j = 0; j < n; j++) { const L = LEDGES[j % 5], k = Math.min(2, Math.floor(roll(w) * (0.7 + w.lv * 0.35))); w.f.push({ n: w.made++, k, x: L[0] + 40 + roll(w) * (L[2] - 80), y: L[1], vx: 0, vy: 0, dx: roll(w) < 0.5 ? -1 : 1, face: 1, on: true, next: 0, beat: 9, think: 0, goal: L[1], born: 1.2 + j * 0.25 }); }
}
type Body = { x: number; y: number; vx: number; vy: number; on: boolean };
/** moves it, and lands it on ledges, bumps its head under them and its nose against their ends. True when something was bumped */
function fly(w: Joust, b: Body, half: number, tall: number, g: number) {
  let hit = false; b.vy = Math.min(520, b.vy + g * DT); const y0 = b.y, x0 = b.x; b.x = round(b.x + b.vx * DT); b.y += b.vy * DT; b.on = false; const n = ledges(w.lv);
  for (let i = 0; i < n; i++) { const [x, y, l] = LEDGES[i], c = x + l / 2, d = Math.abs(way(c, b.x)), near = d < l / 2 + half * 0.6; if (!near) continue; const was = Math.abs(way(c, x0)) < l / 2 + half * 0.6;
    if (y0 <= y + 1 && b.y >= y) { b.y = y; b.vy = 0; b.on = true; } else if (was && y0 - tall >= y + THICK - 2 && b.y - tall < y + THICK) { b.y = y + THICK + tall; b.vy = Math.abs(b.vy) * 0.5 + 40; hit = true; } else if (!was && b.y > y + 4 && b.y - tall < y + THICK - 4) { b.x = x0; b.vx = -b.vx * 0.6; hit = true; } }
  if (b.y - tall < 4) { b.y = 4 + tall; b.vy = Math.abs(b.vy) * 0.5 + 30; hit = true; } return hit;
}
function flap(b: { vy: number; beat: number; on: boolean }, k = 1) { b.vy = Math.max(-430, Math.min(b.vy, 140) - 250 * k); b.beat = 0; b.on = false; }
function out(w: Joust, r: Rider, how: string) { r.out = 1.6; r.row = 0; r.held = false; w.ouch[r.i]++; say(w, how, r.x, Math.min(r.y, 840) - 36, r.i); }
function lay(w: Joust, f: Foe, who: number) { w.f = w.f.filter(q => q !== f); w.eggs.push({ n: f.n, x: f.x, y: f.y - 30, vx: f.vx * 0.7, vy: -120, k: Math.min(2, f.k + 1), t: 0, on: false, fell: false, who }); }
const bounce = (a: Body, b: Body) => { const s = way(a.x, b.x) >= 0 ? 1 : -1; a.vx = -s * Math.max(200, Math.abs(a.vx) * 0.8); b.vx = s * Math.max(200, Math.abs(b.vx) * 0.8); };
function step(w: Joust) {
  w.t += DT; if (w.done) return; w.clock -= DT; if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; w.since = 0; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2.2; say(w, 'stop'); return; }
  w.since += DT; const v = [0.78, 1, 1.2][w.pace]; if (w.since > 38 && !w.late) { w.late = true; for (const f of w.f) f.k = 2; say(w, 'hurry'); }
  for (const r of w.r) {
    if (r.out > 0) { if ((r.out -= DT) <= 0) { Object.assign(r, { out: 0, safe: 2.4, x: 560 + ((r.i * 211) % 600), y: 780, vx: 0, vy: 0, on: true, beat: 9 }); say(w, 'back', r.x, 740, r.i); } continue; } r.safe = Math.max(0, r.safe - DT); r.beat += DT; r.next -= DT;
    if (r.held && r.next <= 0) { flap(r); r.next = 0.21; say(w, 'flap', r.x, r.y, r.i); } if (r.dx) r.face = r.dx; const top = r.on ? 380 : 430; if (r.dx) r.vx = Math.max(-top, Math.min(top, r.vx + r.dx * (r.on ? 1150 : 820) * DT)); else r.vx *= r.on ? 0.9 : 0.994; if (fly(w, r, 26, 68, 820)) say(w, 'bump', r.x, r.y - 30, r.i); if (r.y > WATER && !r.on) out(w, r, 'splash');
  }
  const up = w.r.filter(r => r.out <= 0);
  for (const f of w.f) {
    if (f.born > 0) { f.born -= DT; continue; } f.beat += DT; f.next -= DT; f.think -= DT; if (f.think <= 0) { f.think = [0.7, 0.45, 0.28][f.k] * (0.7 + roll(w) * 0.6); let to: Rider | null = null, d = 1e9; for (const r of up) if (r.safe <= 0) { const e = Math.abs(way(f.x, r.x)) + Math.abs(r.y - f.y); if (e < d) { d = e; to = r; } } if (to && roll(w) < [0.35, 0.65, 0.92][f.k]) { f.dx = way(f.x, to.x) < 0 ? -1 : 1; f.goal = to.y - [10, 50, 90][f.k]; } else { if (roll(w) < 0.25) f.dx = -f.dx; f.goal = 130 + roll(w) * 560; } if (f.y > 700) f.goal = 560; }
    f.face = f.dx; const top = [205, 265, 330][f.k] * v; f.vx = Math.max(-top, Math.min(top, f.vx + f.dx * 560 * DT)); if ((f.y > f.goal || f.y > 770) && f.next <= 0 && f.vy > -160) { flap(f, 0.86); f.next = [0.36, 0.3, 0.25][f.k] / v; } fly(w, f, 26, 68, 760); if (f.y > WATER) { f.y = WATER; f.vy = -400; }
  }
  // two that meet: the higher one wins, near enough level is a bump
  for (const r of up) for (const f of w.f.slice()) { if (f.born > 0 || r.out > 0 || Math.abs(way(r.x, f.x)) > 50 || Math.abs(r.y - f.y) > 60) continue; const d = f.y - r.y; if (d > 7) { const pay = BEAT[f.k]; w.pts[r.i] += pay; w.wins[r.i]++; r.vy = Math.min(r.vy, -190); say(w, 'win', f.x, f.y - 40, r.i, pay); lay(w, f, r.i); } else if (d < -7 && r.safe <= 0) { out(w, r, 'out'); f.vy = -160; } else bounce(r, f), say(w, 'clash', r.x, r.y - 40, r.i); }
  for (const a of up) for (const b of up) { if (a.i >= b.i || a.out > 0 || b.out > 0 || Math.abs(way(a.x, b.x)) > 46 || Math.abs(a.y - b.y) > 58) continue; const d = b.y - a.y; if (Math.abs(d) > 16 && a.safe <= 0 && b.safe <= 0 && !(a.on && b.on)) { const [x, y] = d > 0 ? [a, b] : [b, a]; w.pts[x.i] += DUEL; x.vy = -190; say(w, 'duel', y.x, y.y - 40, x.i, DUEL); out(w, y, 'out'); y.out = 1.1; } else if (Math.abs(a.vx - b.vx) > 60) { bounce(a, b); say(w, 'clash', a.x, a.y - 40, a.i); } }
  for (const e of w.eggs) { if (!e.on) { fly(w, e, 10, 24, 700); e.vx *= 0.995; if (e.on) { e.fell = true; e.vx *= 0.3; } } else { e.vx *= 0.94; fly(w, e, 10, 24, 700); } e.t += DT; }
  for (const r of up) if (r.out <= 0) w.eggs = w.eggs.filter(e => { if (e.t < 0.25 || Math.abs(way(r.x, e.x)) > 44 || Math.abs(r.y - 32 - (e.y - 12)) > 52) return true; const pay = EGG[Math.min(3, r.row++)] + (e.fell ? 0 : 500); w.pts[r.i] += pay; say(w, e.fell ? 'egg' : 'catch', e.x, e.y - 20, r.i, pay); return false; });
  w.eggs = w.eggs.filter(e => { if (e.y > WATER + 20) { say(w, 'plop', e.x, WATER, -1); return false; } if (e.t < HATCH[w.pace]) return true; w.f.push({ n: w.made++, k: e.k, x: e.x, y: e.y, vx: 0, vy: 0, dx: 1, face: 1, on: true, next: 0, beat: 9, think: 0, goal: 300, born: 0.7 }); say(w, 'hatch', e.x, e.y - 20); return false; });
  // the pike goes for anybody low over the open water
  if (w.pike) { w.pike.t += DT; const q = w.pike, h = q.t < 0.7 ? 0 : Math.sin(Math.min(1, (q.t - 0.7) / 0.8) * Math.PI) * 150; if (h > 20) for (const r of up) if (r.out <= 0 && r.safe <= 0 && Math.abs(way(r.x, q.x)) < 46 && r.y > WATER - h) out(w, r, 'gulp'); if (q.t > 1.5) w.pike = null; } else if (w.lv > 2) for (const r of up) if (r.y > 700 && (r.x < 400 || r.x > 1310) && !r.on && roll(w) < 0.03) { w.pike = { x: Math.max(60, Math.min(WIDE - 60, r.x + r.vx * 0.5)), t: 0 }; if (w.pike.x > 380 && w.pike.x < 1330) w.pike.x = w.pike.x < 858 ? 370 : 1340; say(w, 'pike', w.pike.x, WATER); break; }
  if (!w.f.length && !w.eggs.length) { if (!w.rest) { w.rest = 2.2; for (const r of w.r) w.pts[r.i] += 250; say(w, 'clear', 0, 0, -1, 250); } else if ((w.rest -= DT) <= 0) { wave(w); say(w, w.lv === 3 ? 'fall' : 'wave', 0, 0, -1, w.lv); for (const r of w.r) r.safe = Math.max(r.safe, 1); } } else w.rest = 0;
}
function think(w: Joust, i: number, level: number) {
  const r = w.r[i]; r.held = false; if (r.out > 0 || w.stage !== 'go') { r.dx = 0; return; }
  if (w.t >= r.think) {
    r.think = w.t + [0.34, 0.17, 0.09][level]; if (roll(w) < [0.22, 0.06, 0][level]) { r.dx = roll(w) < 0.5 ? 0 : r.dx; r.up = roll(w) < 0.4; return; }
    let best = 1e9, x = 0, y = 500, foe = false; const see = (qx: number, qy: number, less: number, f: boolean) => { const e = Math.abs(way(r.x, qx)) + Math.abs(qy - r.y) * 1.2 - less + ((Math.round(qx) + i * 97) % 80); if (e < best) { best = e; x = way(r.x, qx); y = qy; foe = f; } };
    for (const e of w.eggs) see(e.x, e.y + 18, 300, false); for (const f of w.f) if (f.born <= 0) see(f.x + f.vx * 0.2, f.y - [16, 34, 46][level], 0, true); if (best > 9e8) { r.dx = 0; r.up = r.y > 600; return; }
    r.dx = Math.abs(x) < 22 ? 0 : Math.sign(x); r.up = r.y > y + (foe ? 0 : 6); const bad = w.f.find(f => f.born <= 0 && f.y < r.y - 4 && r.y - f.y < 170 && Math.abs(way(r.x, f.x)) < [70, 130, 160][level]); if (bad && level) { const d = way(r.x, bad.x); if (r.y - bad.y < 70) { r.dx = d > 0 ? -1 : 1; } r.up = r.y - bad.y < 110; }
    /** standing over what is wanted: walk off the end */ if (r.on && y > r.y + 50 && !r.up) for (let k = 0; k < ledges(w.lv); k++) { const [lx, ly, l] = LEDGES[k], c = lx + l / 2; if (Math.abs(r.y - ly) < 3 && Math.abs(way(c, r.x)) < l / 2 + 20 && Math.abs(way(c, r.x + x)) < l / 2 + 10) { r.dx = way(c, r.x) < 0 ? -1 : 1; break; } }
    /** a ledge overhead: go round it */ if (r.up) for (let k = 0; k < ledges(w.lv); k++) { const [lx, ly, l] = LEDGES[k], d = way(lx + l / 2, r.x); if (ly + THICK < r.y - 60 && ly > y - 40 && ly > r.y - 330 && Math.abs(d) < l / 2 + 34) { r.dx = d === 0 ? 1 : Math.sign(d); if (r.y - ly < 150) r.up = r.y - ly > 130; break; } }
  }
  if ((r.up && r.vy > -190) || (!r.on && r.y > 740 && r.vy > -60)) r.held = true;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** r: [x, y, facing, wings (0 glide, 1 beat, 2 on the ground), seconds out, safe]. f: [number, kind, x, y, facing, wings, seconds to come]. eggs: [number, x, y, nearly out]. pike: [x, seconds] */
export interface Snap { t: number; stage: number; clock: number; lv: number; late: boolean; r: number[][]; f: number[][]; eggs: number[][]; pike: number[] | null; pts: number[]; ev: World['ev'] }
const wing = (b: { on: boolean; beat: number }) => (b.on ? 2 : b.beat < 0.13 ? 1 : 0);
export const GOOSE: Rules<Joust, Snap> = {
  id: 'goose', four: false, eight: true, buttons: [{ id: 'flap', label: 'Flap', colour: '#ff9a2e', main: true }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const r = w.r[i]; r.dx = Math.abs(m.x) < 0.3 ? 0 : Math.sign(m.x); r.held = !!(m.b & 1); if (taps[0] && r.out <= 0 && w.stage === 'go') { flap(r); r.next = 0.26; say(w, 'flap', r.x, r.y, i); } },
  role: () => 'goose knight',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), lv: w.lv, late: w.late, r: w.r.map(r => [r0(r.x), r0(r.y), r.face, wing(r), r2(r.out), r.safe > 0 ? 1 : 0]), f: w.f.map(f => [f.n % 1000, f.k, r0(f.x), r0(f.y), f.face, wing(f), r2(Math.max(0, f.born))]), eggs: w.eggs.map(e => [e.n % 1000, r0(e.x), r0(e.y), e.t > HATCH[w.pace] - 2.5 ? 1 : 0]), pike: w.pike ? [r0(w.pike.x), r2(w.pike.t)] : null, pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
