// Tin Wings: clockwork birds over a city of clocks, with one button to shoot left and one to shoot right, because trouble comes from both sides.
// Four toys to shoot with, changed at a press. A gold key joins two birds into one big one for a while. Then the cuckoo clock.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, CX = 858;
/** 0 tin plane, 1 balloon, 2 airship, 3 cog, 4 parcel carrier */
export interface Foe { n: number; k: number; x: number; y: number; d: number; hp: number; at: number; y0: number; cool: number; vy: number }
export interface Bird { i: number; x: number; y: number; dx: number; dy: number; fire: number; face: number; cool: number; out: number; safe: number; /** which toy, and how good each is: pop gun, fan, lightning, chicks */ gun: number; lv: number[]; /** joined with this one, or -1; 8 is a clockwork double */ mate: number; join: number; shield: number; lead: boolean; goal: number[]; think: number }
export interface Shot { x: number; y: number; vx: number; vy: number; who: number; k: number; hp: number; hit: number[] }
export interface Gift { x: number; y: number; k: number; t: number; vx: number }
export interface Clock { hp: number; max: number; x: number; y: number; t: number; /** which side the cuckoo is out: -1, 1, or 0 for in */ out: number; next: number; gone: number; last: number }
export interface Sky extends World { die: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; far: number; way: number; turn: number; b: Bird[]; f: Foe[]; shots: Shot[]; pins: { x: number; y: number; vx: number; vy: number }[]; gifts: Gift[]; made: number; next: number; group: number; boss: Clock | null; met: number; toys: number; downs: number[]; ouch: number[] }
/** how fast a shot climbs or falls */
export const VY = [-380, -330, -190, 0, 190, 330, 380];
const SECS = 105, MOVE = 430, worth = [50, 80, 200, 120, 100], life = [1, 1, 5, 3, 2];
function make(who: Who[], o: Opts): Sky {
  const n = who.length, w: Sky = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, stage: 'ready', clock: 3.4, far: 0, way: 1, turn: 20, b: [], f: [], shots: [], pins: [], gifts: [], made: 0, next: 0.4, group: 0, boss: null, met: 0, toys: 0, downs: who.map(() => 0), ouch: who.map(() => 0) };
  w.b = who.map(q => ({ i: q.i, x: CX + (q.i - (n - 1) / 2) * Math.min(190, 1400 / n), y: 470 + (q.i % 2) * 110, dx: 0, dy: 0, fire: 0, face: q.i < n / 2 ? -1 : 1, cool: 0, out: 0, safe: 0, gun: 0, lv: [1, 0, 0, 0], mate: -1, join: 0, shield: 0, lead: true, goal: [CX, 442], think: 0 })); say(w, 'ready'); return w;
}
function add(w: Sky, k: number, d: number, off: number, y: number, late = 0) { if (w.f.length < 30) w.f.push({ n: w.made++, k, x: d > 0 ? -50 - off : WIDE + 50 + off, y, d, hp: life[k] + (w.who.length > 4 && k > 1 ? 2 : 0), at: w.t + late, y0: y, cool: 0.7 + roll(w), vy: roll(w) < 0.5 ? -190 : 190 }); }
function group(w: Sky) {
  const n = w.who.length, g = w.group++, d = roll(w) < 0.5 ? 1 : -1, y = 170 + roll(w) * 520, k = g < 2 ? 0 : Math.floor(roll(w) * 5); if (g % 2 === 1) for (let j = 0; j < 1 + Math.floor(n / 3); j++) add(w, 4, j % 2 ? d : -d, j * 60, 180 + roll(w) * 500);
  if (k === 0 || k === 4) { const m = 4 + Math.ceil(n / 3); for (const s of n > 2 || roll(w) < 0.5 ? [d, -d] : [d]) for (let j = 0; j < m; j++) add(w, 0, s, j * 66, s === d ? y : 860 - y, j * 0.15); } else if (k === 1) for (let j = 0; j < 3 + Math.ceil(n / 3); j++) add(w, 1, j % 2 ? d : -d, j * 70, 130 + roll(w) * 620); else if (k === 2) for (let j = 0; j < 1 + Math.floor(n / 3); j++) add(w, 2, j % 2 ? -d : d, j * 120, 160 + roll(w) * 540); else for (let j = 0; j < 2 + Math.floor(n / 3); j++) add(w, 3, j % 2 ? -d : d, j * 90, 180 + roll(w) * 520);
}
function down(w: Sky, f: Foe, by: number, who: number) {
  f.hp -= by; if (f.hp > 0) { say(w, 'ping', f.x, f.y, who); return; } w.pts[who] += worth[f.k]; w.downs[who]++; say(w, 'pop', f.x, f.y, who, worth[f.k]);
  if (f.k === 4 && w.gifts.length < 6) { const t = w.toys++; w.gifts.push({ x: f.x, y: f.y, k: t % 6 === 3 ? 4 : 1 + Math.floor(roll(w) * 3), t: 9, vx: (CX - f.x) * 0.09 }); }
  if (f.k === 1 && w.pace) for (let j = 0; j < 4; j++) if (w.pins.length < 20) w.pins.push({ x: f.x, y: f.y, vx: Math.cos(j * 1.571 + 0.785) * 150, vy: Math.sin(j * 1.571 + 0.785) * 150 });
}
function part(w: Sky, b: Bird) { const m = b.mate; for (const q of [b, w.b[m]]) if (q && q.join > 0) { q.join = 0; q.mate = -1; q.lead = true; q.safe = 1.6; } say(w, 'part', b.x, b.y, b.i); }
function hurt(w: Sky, b: Bird) {
  if (b.join > 0) { const l = b.lead || b.mate > 7 ? b : w.b[b.mate]; l.shield--; for (const q of [l, w.b[l.mate]]) if (q) q.safe = 0.9; say(w, 'clang', b.x, b.y, b.i); if (l.shield <= 0) part(w, l); return; }
  if (b.gun) { if (--b.lv[b.gun] <= 0) { b.lv[b.gun] = 0; b.gun = 0; } } b.out = 1.8; b.fire = 0; w.ouch[b.i]++; say(w, 'out', b.x, b.y, b.i);
}
function shoot(w: Sky, b: Bird) {
  const big = b.join > 0, g = b.gun, v = b.lv[g], p = big ? 2 : 1; let any = false; for (const d of [-1, 1]) { if (!(b.fire & (d < 0 ? 1 : 2))) continue; any = true; b.face = d; const x = b.x + d * (big ? 74 : 40), add = (vy: number, k: number, hp: number, y = 0) => { if (w.shots.length < 70) w.shots.push({ x, y: b.y + y, vx: d * (k === 2 ? 1500 : 1200), vy, who: b.i, k, hp, hit: [] }); };
    if (g === 1) for (let j = 0; j < (v > 1 ? 5 : 3); j++) add((j - (v > 1 ? 2 : 1)) * 190, 1, p); else if (g === 2) add(0, 2, 3 * p + v * 2); else { add(0, 0, p); if (g === 3) for (let j = 0; j < Math.min(2, v); j++) add(0, 3, p, j ? 62 : -62); } if (big) { add(-330, 0, p); add(330, 0, p); } }
  if (any) { b.cool = [0.21, 0.34, 0.62, 0.27][g]; say(w, g === 2 ? 'zap' : 'fire', b.x, b.y, b.i); }
}
function join(w: Sky, b: Bird) { let m = -1, d = 1e9; for (const q of w.b) if (q !== b && q.out <= 0 && q.join <= 0) { const z = Math.hypot(q.x - b.x, q.y - b.y); if (z < d) { d = z; m = q.i; } } b.join = 12; b.shield = 4; b.lead = true; b.safe = 0.8; if (m >= 0) { b.mate = m; const q = w.b[m]; q.mate = b.i; q.join = 12; q.lead = false; q.safe = 0.8; } else b.mate = 8; w.pts[b.i] += 100; if (m >= 0) w.pts[m] += 100; say(w, 'join', b.x, b.y, b.i, m + 1); }
function boss(w: Sky) {
  const c = w.boss!, q = [0.8, 1, 1.25][w.pace]; c.t += DT; if (c.gone > 0) { if ((c.gone -= DT) <= 0) { w.boss = null; w.next = 0.5; } return; } if (c.y < 442) { c.y += 300 * DT; return; }
  c.x = CX + Math.sin(c.t * 0.5) * 170; if ((c.next -= DT) > 0) return; if (c.out) { c.out = 0; c.next = 0.8; return; } c.last = -c.last; c.out = c.last; c.next = 2.3; say(w, 'cuckoo', c.x + c.out * 190, c.y - 70); const n = 10 + w.pace * 2, a0 = roll(w) * 6.3; for (let j = 0; j < n; j++) w.pins.push({ x: c.x, y: c.y + 20, vx: Math.cos(a0 + j * 6.283 / n) * 210 * q, vy: Math.sin(a0 + j * 6.283 / n) * 210 * q });
}
/** 2: the cuckoo, 1: the clock's case */
export function onClock(c: Clock, x: number, y: number) { if (c.out && Math.abs(x - (c.x + c.out * 185)) < 62 && Math.abs(y - (c.y - 70)) < 60) return 2; return Math.abs(x - c.x) < 128 && y > c.y - 215 && y < c.y + 170 ? 1 : 0; }
function step(w: Sky) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  const q = [0.8, 1, 1.25][w.pace]; if ((w.turn -= DT) <= 0) { w.turn = 18; w.way = -w.way; say(w, 'turn'); } w.far += (w.boss ? 20 : 130) * w.way * DT;
  if (w.boss) boss(w); else if (((w.met === 0 && w.clock < 66) || (w.met === 1 && w.clock < 27)) && w.clock > 13) { const hp = Math.round((34 + 34 * w.who.length) * (w.met ? 0.8 : 1)); w.boss = { hp, max: hp, x: CX, y: -260, t: 0, out: 0, next: 0.6, gone: 0, last: roll(w) < 0.5 ? 1 : -1 }; w.met++; say(w, 'boss'); } if ((w.next -= DT) <= 0) { group(w); w.next = [2.7, 2.1, 1.6][w.pace] * (w.boss ? 2.4 : 1) / (1 + w.who.length * 0.04); }
  const alive = w.b.filter(b => b.out <= 0), near = (f: Foe) => alive.reduce<Bird | null>((a, b) => (!a || Math.hypot(b.x - f.x, b.y - f.y) < Math.hypot(a.x - f.x, a.y - f.y) ? b : a), null);
  for (const f of w.f) { const age = w.t - f.at;
    if (f.k === 0) { f.x += f.d * 300 * q * DT; if (age > 0) f.y = f.y0 + Math.sin(age * 2.6) * 110; } else if (f.k === 1) { f.x += f.d * 95 * q * DT; f.y = f.y0 + Math.sin(age * 1.6) * 34; }
    else if (f.k === 2) { f.x += f.d * 80 * q * DT; f.y = f.y0 + Math.sin(age) * 40; if ((f.cool -= DT) <= 0 && f.x > 60 && f.x < WIDE - 60) { f.cool = 1.9 / q; const s = near(f); if (s && w.pins.length < 22) { const a = Math.atan2(s.y - f.y, s.x - f.x); for (const e of [-0.22, 0.22]) w.pins.push({ x: f.x, y: f.y, vx: Math.cos(a + e) * 240 * q, vy: Math.sin(a + e) * 240 * q }); say(w, 'spit', f.x, f.y); } } }
    else if (f.k === 3) { f.x += f.d * 230 * q * DT; f.y += f.vy * q * DT; if ((f.y < 60 && f.vy < 0) || (f.y > TALL - 60 && f.vy > 0)) f.vy = -f.vy; } else { f.x += f.d * 150 * DT; f.y = f.y0 + Math.sin(age * 2) * 26; } }
  for (const b of w.b) {
    if (b.out > 0) { if ((b.out -= DT) <= 0) { b.out = 0; b.safe = 2.6; b.x = CX + (roll(w) - 0.5) * 700; b.y = 760; } continue; } b.safe = Math.max(0, b.safe - DT); if (b.join > 0 && b.lead && (b.join -= DT) <= 0) { b.join = 0.01; part(w, b); }
    const m = b.join > 0 ? w.b[b.mate] : null; if (b.join > 0 && !b.lead && m) { b.join = m.join; b.x = m.x; b.y = m.y; } else { let dx = b.dx, dy = b.dy; if (m) { dx = Math.max(-1, Math.min(1, dx + m.dx)); dy = Math.max(-1, Math.min(1, dy + m.dy)); } const z = dx && dy ? 0.76 : 1; b.x = Math.max(56, Math.min(WIDE - 56, b.x + dx * MOVE * z * DT)); b.y = Math.max(56, Math.min(TALL - 56, b.y + dy * MOVE * z * DT)); }
    if ((b.cool -= DT) <= 0 && b.fire) shoot(w, b);
    for (const g of w.gifts) if (g.t > 0 && Math.hypot(g.x - b.x, g.y - b.y) < 66) { if (g.k === 4) { if (b.join > 0) continue; join(w, b); } else { b.lv[g.k] = Math.min(3, b.lv[g.k] + 1); b.gun = g.k; w.pts[b.i] += 50; say(w, 'toy', b.x, b.y, b.i, g.k); } g.t = 0; }
  }
  for (const g of w.gifts) { g.t -= DT; g.x = Math.max(60, Math.min(WIDE - 60, g.x + g.vx * DT)); g.y += Math.sin(g.t * 3) * 0.7; }
  for (const s of w.shots) { s.x += s.vx * DT; s.y += s.vy * DT; for (const f of w.f) if (s.hp > 0 && f.hp > 0 && f.x > 20 && f.x < WIDE - 20 && !s.hit.includes(f.n) && Math.abs(f.x - s.x) < (f.k === 2 ? 74 : 42) && Math.abs(f.y - s.y) < (f.k === 2 ? 50 : 38)) { const had = f.hp; down(w, f, s.hp, s.who); s.hit.push(f.n); s.hp = s.k === 2 ? s.hp - Math.max(1, Math.min(had, 2)) : 0; }
    const c = w.boss; if (s.hp > 0 && c && !c.gone) { const k = onClock(c, s.x, s.y); if (k === 2) { c.hp -= s.hp; w.pts[s.who] += s.hp * 10; say(w, 'hit', s.x, s.y, s.who); s.hp = 0; if (c.hp <= 0) { c.gone = 2.2; w.pts[s.who] += 500; for (const b of w.b) w.pts[b.i] += 300; w.pins = []; say(w, 'beat', c.x, c.y, s.who, 500); } } else if (k) s.hp = 0; } }
  for (const p of w.pins) { p.x += p.vx * DT; p.y += p.vy * DT; }
  for (const b of w.b) if (b.out <= 0 && b.safe <= 0 && (b.lead || b.join <= 0)) { const r = b.join > 0 ? 24 : 0, p = w.pins.findIndex(p => Math.hypot(p.x - b.x, p.y - b.y) < 24 + r), f = w.f.find(f => f.hp > 0 && Math.abs(f.x - b.x) < (f.k === 2 ? 76 : 42) + r && Math.abs(f.y - b.y) < 38 + r), c = w.boss; if (p >= 0) w.pins.splice(p, 1); if (f && b.join > 0) down(w, f, 3, b.i); if (p >= 0 || f || (c && !c.gone && onClock(c, b.x, b.y))) hurt(w, b); }
  w.shots = w.shots.filter(s => s.hp > 0 && s.x > -30 && s.x < WIDE + 30 && s.y > -20 && s.y < TALL + 20); w.pins = w.pins.filter(p => p.x > -20 && p.x < WIDE + 20 && p.y > -20 && p.y < TALL + 20); w.gifts = w.gifts.filter(g => g.t > 0); w.f = w.f.filter(f => f.hp > 0 && (f.d > 0 ? f.x < WIDE + 80 : f.x > -80));
}
function swap(w: Sky, b: Bird) { for (let k = 1; k < 5; k++) { const g = (b.gun + k) % 4; if (b.lv[g]) { if (g !== b.gun) { b.gun = g; say(w, 'swap', b.x, b.y, b.i, g); } return; } } }
function think(w: Sky, i: number, level: number) {
  const b = w.b[i]; if (b.out > 0 || w.stage !== 'go') { b.dx = b.dy = b.fire = 0; return; } if (w.t < b.think) return; b.think = w.t + [0.32, 0.18, 0.1][level]; const own = WIDE * (0.16 + 0.68 * (i + 0.5) / w.b.length), c = w.boss && !w.boss.gone && w.boss.y > 200 ? w.boss : null;
  let gx = own, gy = b.goal[1], best = 1e9, side = 0; if (c && c.out) { side = -c.out; gx = c.x + c.out * (380 + (i % 4) * 90); gy = c.y - 70; } else for (const f of w.f) { if (f.x < 30 || f.x > WIDE - 30) continue; const d = Math.abs(f.y - b.y) + Math.abs(f.x - b.x) * 0.3 + ((f.n * 5 + i * 3) % 8) * 30; if (d < best) { best = d; gy = f.y; side = Math.sign(f.x - b.x) || 1; } }
  const gift = w.gifts.filter(g => Math.hypot(g.x - b.x, g.y - b.y) < 520 && !(g.k === 4 && b.join > 0)).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (gift && (gift.k + i) % 3) { gx = gift.x; gy = gift.y; } b.goal = [gx, Math.max(80, Math.min(800, gy + (roll(w) - 0.5) * [120, 60, 26][level]))]; b.fire = side < 0 ? 1 : side > 0 ? 2 : 0; if (roll(w) < [0.3, 0.1, 0][level]) b.fire = 0; if (roll(w) < 0.01) swap(w, b);
  const wary = roll(w) < [0.5, 0.8, 0.97][level]; let bx = 0, by = 0, low = 1e9; for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) { const x = b.x + dx * 78, y = b.y + dy * 78; let bad = Math.abs(x - gx) * 0.6 + Math.abs(y - b.goal[1]); if (wary) { for (const p of w.pins) for (const t of [0.1, 0.28, 0.48]) { const d = Math.hypot(p.x + p.vx * t - x, p.y + p.vy * t - y); if (d < 76) bad += (76 - d) * 16; } for (const f of w.f) for (const t of [0.1, 0.32]) if (Math.abs(f.x + f.d * (f.k === 0 ? 300 : 160) * t - x) < 100 && Math.abs(f.y - y) < 76) bad += 800; if (c && onClock(c, x + Math.sign(c.x - x) * 60, y)) bad += 2500; } if (x < 90 || x > WIDE - 90 || y < 80 || y > TALL - 80) bad += 300; if (bad < low) { low = bad; bx = dx; by = dy; } } b.dx = bx; b.dy = by;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** b: [x, y, facing, out, safe, toy, how good, mate, seconds joined, leading, shield]. shots: [x, y, who + 8 x kind + 32 if going right + 64 x place in VY]. boss: [x, y, strength left, cuckoo's side, seconds since beaten] */
export interface Snap { t: number; stage: number; clock: number; far: number; way: number; b: number[][]; f: number[][]; shots: number[][]; pins: number[][]; gifts: number[][]; boss: number[] | null; pts: number[]; ev: World['ev'] }
export const WINGS: Rules<Sky, Snap> = {
  id: 'wings', four: false, eight: true, buttons: [{ id: 'right', label: 'Right ▶', colour: '#e8842f', main: true }, { id: 'left', label: '◀ Left', colour: '#3f92ff' }, { id: 'swap', label: 'Swap', colour: '#7a5cff' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const b = w.b[i]; b.dx = Math.sign(m.x); b.dy = -Math.sign(m.y); b.fire = (m.b & 1 ? 2 : 0) | (m.b & 2 ? 1 : 0); if (taps[0] && !b.fire && b.cool <= 0 && b.out <= 0 && w.stage === 'go') { b.fire = 2; shoot(w, b); b.fire = 0; } if (taps[1] && !b.fire && b.cool <= 0 && b.out <= 0 && w.stage === 'go') { b.fire = 1; shoot(w, b); b.fire = 0; } if (taps[2]) swap(w, b); },
  role: () => 'tin bird',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), far: r0(w.far), way: w.way, b: w.b.map(b => [r0(b.x), r0(b.y), b.face, r2(b.out), b.safe > 0 ? 1 : 0, b.gun, b.lv[b.gun], b.mate, r0(b.join * 10) / 10, b.lead ? 1 : 0, b.shield]), f: w.f.map(f => [f.n % 1000, f.k, r0(f.x), r0(f.y), f.d]), shots: w.shots.map(s => [r0(s.x), r0(s.y), s.who + s.k * 8 + (s.vx > 0 ? 32 : 0) + VY.indexOf(s.vy) * 64]), pins: w.pins.map(p => [r0(p.x), r0(p.y), r0(p.vx), r0(p.vy)]), gifts: w.gifts.map(g => [r0(g.x), r0(g.y), g.k, r0(g.t * 10) / 10]), boss: w.boss ? [r0(w.boss.x), r0(w.boss.y), r2(Math.max(0, w.boss.hp / w.boss.max)), w.boss.out, r2(w.boss.gone)] : null, pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
