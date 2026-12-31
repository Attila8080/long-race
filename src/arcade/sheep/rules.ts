// Sheep Lift: flying tractors guard a flock from saucers. The valley goes round: fly off one side and you come in at the other.
// A saucer comes down for a sheep and carries it up. Shoot the saucer, catch the sheep, set it down. A sheep that is taken comes back as a woolly saucer in a bad mood.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, SECS = 105, TOP = 60;
export const wrap = (x: number) => ((x % WIDE) + WIDE) % WIDE;
/** the short way round from a to b */
export const way = (a: number, b: number) => { const d = wrap(b - a); return d > WIDE / 2 ? d - WIDE : d; };
export const ground = (x: number) => { const a = (x / WIDE) * Math.PI * 2; return 806 + Math.sin(a * 2 + 1) * 22 + Math.sin(a * 5) * 10 + Math.sin(a * 3 + 2) * 12; };
export interface Tractor { i: number; x: number; y: number; vx: number; vy: number; dx: number; dy: number; face: number; fire: boolean; cool: number; horn: number; out: number; safe: number; /** the sheep it has caught, or -1 */ has: number; think: number; aim: number }
/** 0 saucer, 1 woolly saucer, 2 mower that drops thistles, 3 pod, 4 what comes out of a pod, 5 the hurry-up saucer. mode of a saucer: 0 looking, 1 beam on, 2 lifting */
export interface Foe { n: number; k: number; x: number; y: number; vx: number; vy: number; mode: number; sheep: number; cool: number; at: number; hp: number }
/** st: 0 on the grass, 1 in a beam, 2 falling, 3 caught, 4 taken */
export interface Sheep { x: number; y: number; vy: number; st: number; d: number; t: number; from: number }
export interface Valley extends World { die: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; wave: number; rest: number; born: number; s: Tractor[]; f: Foe[]; flock: Sheep[]; shots: { x: number; y: number; d: number; far: number; who: number }[]; pins: { x: number; y: number; vx: number; vy: number; t: number }[]; made: number; due: number[]; next: number; saved: number[]; ouch: number[] }
export const PAYS = [150, 200, 250, 300, 100, 250];
function make(who: Who[], o: Opts): Valley {
  const n = who.length, w: Valley = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, stage: 'ready', clock: 3.4, wave: 0, rest: 0, born: 0, s: [], f: [], flock: [], shots: [], pins: [], made: 0, due: [], next: 0, saved: who.map(() => 0), ouch: who.map(() => 0) };
  w.s = who.map(q => ({ i: q.i, x: wrap(WIDE / 2 + (q.i - (n - 1) / 2) * Math.min(190, 1500 / n)), y: 420 + (q.i % 2) * 90, vx: 0, vy: 0, dx: 0, dy: 0, face: q.i % 2 ? -1 : 1, fire: false, cool: 0, horn: 1, out: 0, safe: 0, has: -1, think: 0, aim: 420 }));
  graze(w, 8 + Math.min(4, n)); wave(w); say(w, 'ready'); return w;
}
function graze(w: Valley, n: number) { w.flock = Array.from({ length: n }, (_, i) => { const x = wrap(((i + 0.2 + roll(w) * 0.6) * WIDE) / n); return { x, y: ground(x), vy: 0, st: 0, d: roll(w) < 0.5 ? -1 : 1, t: roll(w) * 4, from: 0 }; }); }
function wave(w: Valley) {
  w.wave++; w.born = w.t; w.next = 0.4; const n = w.who.length, k = w.wave; w.due = []; for (let i = 0; i < 5 + k * 2 + Math.ceil(n * 1.6); i++) w.due.push(0); if (k > 1) for (let i = 0; i < 1 + Math.floor((k + n / 2) / 3); i++) w.due.splice(2 + Math.floor(roll(w) * w.due.length), 0, 2); if (k > 1) for (let i = 0; i < Math.min(4, k - 1 + Math.floor(n / 4)); i++) w.due.splice(1 + Math.floor(roll(w) * w.due.length), 0, 3); if (k % 3 === 1 && k > 1) graze(w, 8 + Math.min(4, n));
}
const left = (w: Valley) => w.flock.filter(q => q.st !== 4).length, tempo = (w: Valley) => [0.78, 1, 1.18][w.pace] * (1 + Math.min(4, w.wave - 1) * 0.07);
function add(w: Valley, k: number, x: number, y: number, vx = 0, vy = 0) { if (w.f.length > 25) return; w.f.push({ n: w.made++, k, x: wrap(x), y, vx, vy, mode: 0, sheep: -1, cool: 1.5 + roll(w) * 2.5, at: w.t, hp: k === 4 || k === 5 ? 1 : w.who.length > 5 ? 3 : w.who.length > 2 ? 2 : 1 }); }
function pop(w: Valley, f: Foe, who: number) {
  const i = w.f.indexOf(f); if (i < 0) return; w.f.splice(i, 1); w.pts[who] += PAYS[f.k]; say(w, 'pop', f.x, f.y, who, PAYS[f.k]); if (f.sheep >= 0) { const q = w.flock[f.sheep]; if (q.st === 1) { q.st = q.y > ground(q.x) - 4 ? 0 : 2; q.vy = 0; q.from = q.y; if (q.st === 2) say(w, 'drop', q.x, q.y, who); } }
  if (f.k === 3) for (let j = 0; j < 4; j++) add(w, 4, f.x, f.y, (j < 2 ? -1 : 1) * (150 + roll(w) * 90), (j % 2 ? 1 : -1) * 120);
}
function hurt(w: Valley, s: Tractor) { if (s.out > 0 || s.safe > 0) return; s.out = 1.7; if (s.has >= 0) { const q = w.flock[s.has]; q.st = 2; q.vy = 0; q.from = q.y; s.has = -1; } w.ouch[s.i]++; say(w, 'out', s.x, s.y, s.i); }
function horn(w: Valley, s: Tractor) { if (s.horn < 1 || s.out > 0 || w.stage !== 'go') return; s.horn--; say(w, 'horn', s.x, s.y, s.i); w.pins = w.pins.filter(p => Math.hypot(way(s.x, p.x), p.y - s.y) > 420); for (const f of w.f.slice()) if (Math.hypot(way(s.x, f.x), f.y - s.y) < 420) pop(w, f, s.i); }
function spit(w: Valley, f: Foe, v: number) { let to: Tractor | null = null, d = 620; for (const s of w.s) { const q = Math.hypot(way(f.x, s.x), s.y - f.y); if (s.out <= 0 && q < d) { d = q; to = s; } } if (!to || w.pins.length > 18) return; const a = Math.atan2(to.y - f.y, way(f.x, to.x)) + (roll(w) - 0.5) * 0.5; w.pins.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 3.2 }); say(w, 'spit', f.x, f.y); }
function move(w: Valley, f: Foe) {
  const v = tempo(w), bob = Math.sin((w.t - f.at) * 2.4 + f.n); f.cool -= DT;
  if (f.k === 0) {
    const q = f.sheep >= 0 ? w.flock[f.sheep] : null;
    if (f.mode === 0) { if (!q || q.st) { f.sheep = -1; let d = 1e9; w.flock.forEach((p, i) => { if (p.st || w.f.some(o => o.sheep === i)) return; const e = Math.abs(way(f.x, p.x)) + roll(w) * 300; if (e < d) { d = e; f.sheep = i; } }); if (f.sheep < 0) { f.x += (f.n % 2 ? 1 : -1) * 90 * v * DT; f.y += (260 + bob * 90 - f.y) * DT; } } else { const dx = way(f.x, q.x), hover = ground(q.x) - 150; f.x += Math.max(-1, Math.min(1, dx / 40)) * (w.who.length > 2 ? 150 : 110) * v * DT; const want = Math.abs(dx) < 160 ? hover : Math.min(hover, 330 + bob * 60); f.y += Math.max(-1, Math.min(1, (want - f.y) / 30)) * (w.who.length > 2 ? 150 : 110) * v * DT; if (Math.abs(dx) < 12 && Math.abs(f.y - hover) < 16) { f.mode = 1; f.vy = 0.9; q.st = 1; say(w, 'beam', f.x, f.y); } } }
    else if (q && q.st === 1) { if (f.mode === 1) { f.vy -= DT; if (f.vy <= 0) f.mode = 2; } else f.y -= 58 * v * DT; const want = f.y + 62; q.y += Math.max(-80 * DT, Math.min(80 * DT, want - q.y)); if (f.mode === 1) q.y = Math.max(q.y, ground(q.x) - 14); q.x = f.x; if (f.y < TOP) { q.st = 4; f.k = 1; f.sheep = -1; f.mode = 0; f.cool = 2; say(w, 'taken', f.x, f.y + 20); } } else { f.mode = 0; f.sheep = -1; }
    if (f.cool <= 0) { f.cool = (3.4 + roll(w) * 3) / v; if (f.mode < 2) spit(w, f, 230 * v); }
  } else if (f.k === 1 || f.k === 5 || f.k === 4) { let to: Tractor | null = null, d = 1e9; for (const s of w.s) { const q = Math.abs(way(f.x, s.x)) + Math.abs(s.y - f.y); if (s.out <= 0 && q < d) { d = q; to = s; } } const m = (f.k === 1 ? 165 : f.k === 5 ? 250 : 185) * v; if (to) { const dx = way(f.x, to.x), dy = to.y - f.y, h = Math.hypot(dx, dy) || 1, p = f.k === 4 ? 1.1 : 1.6; f.vx += ((dx / h) * m - f.vx) * p * DT; f.vy += ((dy / h) * m - f.vy) * p * DT + bob * 160 * DT; } f.x += f.vx * DT; f.y += f.vy * DT; if (f.cool <= 0 && f.k !== 4) { f.cool = (f.k === 5 ? 1.3 : 2.8) / v; spit(w, f, 270 * v); } }
  else { f.x += (f.k === 2 ? 80 : 50) * (f.n % 2 ? 1 : -1) * v * DT; f.y += (([400, 300][f.k - 2] + Math.sin(w.t * 0.7 + f.n) * 170) - f.y) * DT; if (f.k === 2 && f.cool <= 0) { f.cool = 1.9 / v; if (w.pins.length < 18) w.pins.push({ x: f.x, y: f.y + 14, vx: 0, vy: 0, t: 5 }); } }
  f.x = wrap(f.x); f.y = Math.max(40, Math.min(ground(f.x) - 40, f.y));
}
function fly(w: Valley, s: Tractor) {
  if (s.out > 0) { if ((s.out -= DT) <= 0) { s.out = 0; s.safe = 2.2; s.vx = s.vy = 0; s.y = 300; say(w, 'back', s.x, s.y, s.i); } return; } s.safe = Math.max(0, s.safe - DT); s.cool -= DT; if (Math.abs(s.dx) > 0.2) s.face = s.dx < 0 ? -1 : 1;
  s.vx += (s.dx * 470 - s.vx) * (s.dx ? 4.6 : 2) * DT; s.vy += (s.dy * -390 - s.vy) * 8 * DT; s.x = wrap(s.x + s.vx * DT); const g = ground(s.x) - 30; s.y += s.vy * DT; if (s.y > g) { s.y = g; s.vy = Math.min(0, s.vy); } if (s.y < 46) { s.y = 46; s.vy = Math.max(0, s.vy); }
  if (s.fire && s.cool <= 0 && w.shots.length < 40) { s.cool = 0.17; w.shots.push({ x: wrap(s.x + s.face * 40), y: s.y + 4, d: s.face, far: 470, who: s.i }); say(w, 'fire', s.x, s.y, s.i); }
  if (s.has >= 0) { const q = w.flock[s.has]; q.x = s.x; q.y = s.y + 40; if (q.y >= ground(s.x) - 12) { q.st = 0; q.y = ground(q.x); q.t = 2; s.has = -1; w.pts[s.i] += 200; w.saved[s.i]++; say(w, 'home', q.x, q.y, s.i, 200); } }
  else w.flock.forEach((q, i) => { if (s.has < 0 && q.st === 2 && Math.abs(way(s.x, q.x)) < 46 && Math.abs(q.y - s.y) < 44) { q.st = 3; s.has = i; w.pts[s.i] += 300; say(w, 'catch', s.x, s.y, s.i, 300); } });
}
function step(w: Valley) {
  w.t += DT; if (w.done) return; w.clock -= DT; if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; w.born = w.t; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; }
  if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2.2; const n = left(w); if (n) for (const s of w.s) w.pts[s.i] += n * 50; say(w, 'stop', 0, 0, -1, n * 50); return; }
  for (const s of w.s) fly(w, s); for (const f of w.f.slice()) move(w, f);
  for (const q of w.flock) { q.t -= DT; if (q.st === 0) { if (q.t <= 0) { q.t = 2 + roll(w) * 5; q.d = [-1, 0, 0, 1][Math.floor(roll(w) * 4)]; } q.x = wrap(q.x + q.d * 14 * DT); q.y = ground(q.x); } else if (q.st === 2) { q.vy = Math.min(230, q.vy + 190 * DT); q.y += q.vy * DT; if (q.y >= ground(q.x)) { q.y = ground(q.x); q.st = 0; q.t = 3; q.d = 0; say(w, 'thud', q.x, q.y); } } }
  if (w.due.length) { if ((w.next -= DT) <= 0) { const n = w.who.length; w.next = (n > 2 ? 2.6 : Math.max(0.9, 1.7 - n * 0.13 - w.wave * 0.08)) / tempo(w); const x = roll(w) * WIDE, m = Math.ceil(n / 1.8); for (let j = 0; j < m && w.due.length; j++) add(w, w.due.shift()!, x + (j * WIDE) / m + (roll(w) - 0.5) * 160, 44); say(w, 'come', x, 50); } } else if (!w.f.length) { if (!w.rest) { w.rest = 2.6; const n = left(w); for (const s of w.s) { w.pts[s.i] += n * 50; s.horn = Math.min(3, s.horn + 1); } say(w, 'clear', 0, 0, -1, n * 50); } else if ((w.rest -= DT) <= 0) { w.rest = 0; wave(w); say(w, 'wave', 0, 0, -1, w.wave); } } else if (w.t - w.born > 26 && Math.floor((w.t - w.born) / 7) > Math.floor((w.t - w.born - DT) / 7)) { const s = w.s[Math.floor(roll(w) * w.s.length)]; add(w, 5, s.x + WIDE / 2, 90); }
  w.shots = w.shots.filter(b => { b.x = wrap(b.x + b.d * 1350 * DT); b.far -= 1350 * DT; for (const f of w.f) if (Math.abs(way(b.x, f.x)) < (f.k === 4 ? 24 : 38) && Math.abs(b.y - f.y) < (f.k === 4 ? 22 : 29)) { if (--f.hp > 0) { f.y -= 3; say(w, 'ping', b.x, b.y, b.who); } else pop(w, f, b.who); return false; } return b.far > 0; });
  w.pins = w.pins.filter(p => { p.x = wrap(p.x + p.vx * DT); p.y += p.vy * DT; p.t -= DT; for (const s of w.s) if (s.out <= 0 && s.safe <= 0 && Math.abs(way(p.x, s.x)) < 23 && Math.abs(p.y - s.y) < 18) { hurt(w, s); return false; } return p.t > 0 && p.y > 0 && p.y < ground(p.x); });
  for (const s of w.s) if (s.out <= 0 && s.safe <= 0) for (const f of w.f) if (Math.abs(way(f.x, s.x)) < (f.k === 4 ? 27 : 38) && Math.abs(f.y - s.y) < (f.k === 4 ? 20 : 27)) { hurt(w, s); pop(w, f, s.i); break; }
}
function think(w: Valley, i: number, level: number) {
  const s = w.s[i]; if (s.out > 0 || w.stage !== 'go') { s.dx = s.dy = 0; s.fire = false; return; } if (w.t < s.think) return; s.think = w.t + [0.3, 0.16, 0.08][level]; const go = (x: number, y: number) => { const dy = y - s.y; s.dx = Math.abs(x) < 14 ? 0 : x < 0 ? -1 : 1; s.dy = Math.abs(dy) < 9 ? 0 : -Math.max(-1, Math.min(1, dy / 60)); };
  for (const p of w.pins) { const dx = way(s.x, p.x), dy = p.y - s.y; if (Math.abs(dx) < [50, 90, 130][level] && Math.abs(dy) < 46 && roll(w) < [0.3, 0.7, 0.95][level]) { s.dy = dy > 0 ? 1 : -1; s.dx = dx > 0 ? -1 : 1; if (s.y > 700) s.dy = 1; s.fire = false; return; } }
  if (s.has >= 0) { s.fire = false; go(0, 860); return; } let best: Sheep | null = null, d = [260, 420, 640][level]; for (const q of w.flock) if (q.st === 2) { const e = Math.abs(way(s.x, q.x)) + Math.abs(q.y - s.y) * 0.5; if (e < d && !w.s.some(o => o !== s && !o.out && o.has < 0 && Math.abs(way(o.x, q.x)) < e * 0.6)) { d = e; best = q; } } if (best) { s.fire = false; go(way(s.x, best.x), best.y + best.vy * 0.25); return; }
  let f: Foe | null = null; d = 1e9; for (const q of w.f) { const e = Math.abs(way(s.x, q.x)) + Math.abs(q.y - s.y) * 1.3 - (q.mode === 2 ? 420 : q.mode ? 200 : 0) + ((q.n + i) % 3) * 130; if (e < d) { d = e; f = q; } } if (!f) { s.fire = false; go(way(s.x, (WIDE * (i + 0.5)) / w.who.length), 430); return; }
  const dx = way(s.x, f.x), dy = f.y - s.y; s.aim = f.y + (roll(w) - 0.5) * [70, 30, 10][level]; if (Math.abs(dx) < 130 && Math.abs(dy) > 26) go(-dx, s.aim); else if (Math.abs(dx) > 330 || s.face !== Math.sign(dx)) go(dx, s.aim); else { go(0, s.aim); if (Math.abs(dx) < 110) s.dx = 0; } s.fire = Math.abs(dy) < 44 && Math.abs(dx) < 490 && s.face === Math.sign(dx) && (level > 0 || roll(w) < 0.7);
  if (s.horn && level && w.f.filter(q => Math.hypot(way(s.x, q.x), q.y - s.y) < 380).length >= 5 - Math.min(1, level - 1)) horn(w, s);
}
const r0 = Math.round, r1 = (x: number) => Math.round(x * 10) / 10, r2 = (x: number) => Math.round(x * 100) / 100;
/** s: [x, y, facing, seconds out, safe, horns, carrying]. f: [number, kind, x, y, mode]. flock: [x, y, state, way]. shots: [x, y, who, way]. pins: [x, y, vx, vy] */
export interface Snap { t: number; stage: number; clock: number; wave: number; rest: number; s: number[][]; f: number[][]; flock: number[][]; shots: number[][]; pins: number[][]; pts: number[]; ev: World['ev'] }
export const SHEEP: Rules<Valley, Snap> = {
  id: 'sheep', four: false, eight: true, buttons: [{ id: 'fire', label: 'Fire', colour: '#ff5fb0', main: true }, { id: 'horn', label: 'Horn', colour: '#e8a02c' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const s = w.s[i]; s.dx = Math.abs(m.x) < 0.2 ? 0 : m.x; s.dy = Math.abs(m.y) < 0.2 ? 0 : m.y; s.fire = !!(m.b & 1); if (taps[0] && s.cool < 0.1) { s.cool = 0; if (!s.fire && s.out <= 0 && w.stage === 'go' && w.shots.length < 40) { w.shots.push({ x: wrap(s.x + s.face * 40), y: s.y + 4, d: s.face, far: 470, who: i }); s.cool = 0.17; say(w, 'fire', s.x, s.y, i); } } if (taps[1]) horn(w, s); },
  role: () => 'farmer',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), wave: w.wave, rest: r1(w.rest), s: w.s.map(s => [r0(s.x), r0(s.y), s.face, r2(s.out), s.safe > 0 ? 1 : 0, s.horn, s.has >= 0 ? 1 : 0]), f: w.f.map(f => [f.n % 1000, f.k, r0(f.x), r0(f.y), f.mode]), flock: w.flock.map(q => [r0(q.x), r0(q.y), q.st, q.d]), shots: w.shots.map(b => [r0(b.x), r0(b.y), b.who, b.d]), pins: w.pins.map(p => [r0(p.x), r0(p.y), r0(p.vx), r0(p.vy)]), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
