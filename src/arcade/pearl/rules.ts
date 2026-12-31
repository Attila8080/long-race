// Pearl Diver: little submarines through sea caves, all on one screen that drifts along by itself. Each finds a pearl that shoots for them, can be sent out
// in front, and stops bubbles. Then the old anglerfish. The caves come from the seed and the distance, so nobody has to be told their shape.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, SPEED = [1250, 1500, 1250], BOSS_X = 1370;
const wave = (seed: number, x: number, z: number) => { const i = Math.floor(x / z), f = x / z - i, e = f * f * (3 - 2 * f), a = dice(seed + i * 7919)(), b = dice(seed + (i + 1) * 7919)(); return a + (b - a) * e; };
/** how far the rock comes down, and where it starts at the bottom, this far into the cave */
export const roof = (seed: number, x: number) => 16 + wave(seed + 1, x, 430) * 105 + wave(seed + 2, x, 150) * 40;
export const bed = (seed: number, x: number) => TALL - 30 - wave(seed + 3, x, 390) * 110 - wave(seed + 4, x, 140) * 42;
/** 0 fish, 1 crab, 2 jellyfish, 3 swordfish, 4 clam with a pearl */
export interface Foe { n: number; k: number; x: number; y: number; hp: number; at: number; y0: number; mode: number; cool: number; up: boolean }
export interface Sub { i: number; x: number; y: number; dx: number; dy: number; held: boolean; charge: number; cool: number; out: number; safe: number; /** the pearl: 0 none, 1 in front, 2 behind, 3 sent out, 4 coming back */ pod: number; px: number; py: number; pcool: number; bite: number; big: boolean; goal: number[]; think: number; pack: number }
export interface Boss { hp: number; max: number; x: number; y: number; t: number; open: number; next: number; gone: number }
export interface Shot { x: number; y: number; who: number; /** 0 a shot, 1 a wave, 2 from a pearl */ k: number; hit: number[]; hp: number }
export interface Sea extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; far: number; s: Sub[]; f: Foe[]; shots: Shot[]; bub: { x: number; y: number; vx: number; vy: number }[]; made: number; next: number; group: number; boss: Boss | null; met: number; foes: number[]; ouch: number[] }
const SECS = 105, DRIFT = 120, MOVE = 390, FULL = 0.9;
function make(who: Who[], o: Opts): Sea {
  const n = who.length, w: Sea = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, far: 0, s: [], f: [], shots: [], bub: [], made: 0, next: 0.5, group: 0, boss: null, met: 0, foes: who.map(() => 0), ouch: who.map(() => 0) };
  w.s = who.map(q => ({ i: q.i, x: 230 + (q.i % 2) * 130, y: 442 + (q.i - (n - 1) / 2) * Math.min(90, 560 / n), dx: 0, dy: 0, held: false, charge: 0, cool: 0, out: 0, safe: 0, pod: 0, px: 0, py: 0, pcool: 0, bite: 0, big: false, goal: [300, 442], think: 0, pack: 0 })); say(w, 'ready'); return w;
}
const worth = [50, 100, 120, 150, 100], life = [1, 2, 3, 2, 3];
function add(w: Sea, k: number, x: number, y: number, at = w.t) { if (w.f.length < 28) w.f.push({ n: w.made++, k, x, y, hp: k === 0 ? 1 : life[k] + (w.who.length > 4 ? 1 : 0), at, y0: y, mode: 0, cool: 0.8 + roll(w) * 1.4, up: false }); }
function group(w: Sea) {
  const n = w.who.length, g = w.group++, need = w.s.filter(s => !s.pod || !s.big).length; if (g % 2 === 1 && need) for (let j = 0; j < Math.min(3, Math.ceil(need / 2)); j++) add(w, 4, WIDE + 60 + j * 120, 270 + roll(w) * 340);
  const k = g < 2 ? 0 : Math.floor(roll(w) * 5), y = 250 + roll(w) * 380;
  if (k === 0 || k === 4) for (let j = 0; j < 4 + Math.ceil(n / 2); j++) add(w, 0, WIDE + 40 + j * 74, y, w.t + j * 0.16);
  else if (k === 1) for (let j = 0; j < 2 + Math.floor(n / 3); j++) { add(w, 1, WIDE + 60 + j * 190, 0); w.f[w.f.length - 1].up = (j + g) % 2 === 0; }
  else if (k === 2) for (let j = 0; j < 2 + Math.floor(n / 3); j++) add(w, 2, WIDE + 50 + j * 150, 180 + roll(w) * 520);
  else for (let j = 0; j < 2 + Math.floor(n / 3); j++) add(w, 3, WIDE + 50 + j * 130, 200 + roll(w) * 480);
}
function pop(w: Sea, f: Foe, by: number, who: number) {
  f.hp -= by; if (f.hp > 0) { say(w, 'ping', f.x, f.y, who); return; } w.pts[who] += worth[f.k]; w.foes[who]++; say(w, 'pop', f.x, f.y, who, worth[f.k]);
  if (f.k === 4) { const s = w.s[who]; if (!s.pod) { s.pod = 4; s.px = f.x; s.py = f.y; say(w, 'pearl', f.x, f.y, who); } else if (!s.big) { s.big = true; say(w, 'big', f.x, f.y, who); } }
}
function hurt(w: Sea, s: Sub) { s.out = 1.8; s.charge = 0; s.big = false; w.ouch[s.i]++; say(w, 'out', s.x, s.y, s.i); }
function wound(w: Sea, by: number, who: number, x: number, y: number) { const b = w.boss!; if (b.gone || b.x > BOSS_X + 60) return; b.hp -= by; w.pts[who] += by * 10; say(w, 'hit', x, y, who); if (b.hp <= 0) { b.gone = 2.2; w.pts[who] += 500; for (const s of w.s) w.pts[s.i] += 300; w.bub = []; say(w, 'beat', b.x, b.y, who, 500); } }
/** is this spot on the anglerfish? 2: where it hurts, 1: elsewhere */
export function onBoss(b: Boss, x: number, y: number) { if (Math.hypot(x - (b.x - 190), y - (b.y - 205)) < 52) return 2; if (b.open > 0 && Math.hypot(x - (b.x - 110), (y - b.y - 30) * 1.1) < 95) return 2; return Math.hypot((x - b.x - 50) / 1.35, y - b.y) < 175 ? 1 : 0; }
function boss(w: Sea) {
  const b = w.boss!; b.t += DT; if (b.gone > 0) { b.y += 60 * DT; if ((b.gone -= DT) <= 0) { w.boss = null; w.next = 0.6; } return; } if (b.x > BOSS_X) b.x -= 230 * DT; else b.y = 450 + Math.sin(b.t * 0.7) * 150; b.open = Math.max(0, b.open - DT); if ((b.next -= DT) > 0 || b.x > BOSS_X + 20) return; const k = Math.floor(roll(w) * 3), q = [0.8, 1, 1.25][w.pace]; b.open = 1.5; say(w, 'roar', b.x, b.y);
  if (k < 2) { const n = 5 + w.pace + (w.who.length > 4 ? 2 : 0); for (let j = 0; j < n; j++) { const a = Math.PI + (j - (n - 1) / 2) * 0.24; w.bub.push({ x: b.x - 170, y: b.y + 30, vx: Math.cos(a) * 270 * q, vy: Math.sin(a) * 270 * q }); } } else for (let j = 0; j < 3 + (w.who.length >> 1); j++) add(w, 0, b.x - 150 + j * 60, b.y + 30, w.t + j * 0.16); b.next = 2.5 / q;
}
function step(w: Sea) {
  w.t += DT; if (w.done) return; w.clock -= DT;
  if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { w.stage = 'stop'; w.clock = 2; say(w, 'stop'); return; }
  const q = [0.8, 1, 1.25][w.pace], drift = w.boss ? 0 : DRIFT; w.far += drift * DT; const rf = (x: number) => roof(w.seed, w.far + x), bd = (x: number) => bed(w.seed, w.far + x);
  if (w.boss) boss(w); else if ((w.met === 0 && w.clock < 68) || (w.met === 1 && w.clock < 24)) { if (w.clock > 12) { const hp = Math.round((28 + 32 * w.who.length) * (w.met ? 0.8 : 1)); w.boss = { hp, max: hp, x: WIDE + 330, y: 450, t: 0, open: 0, next: 1, gone: 0 }; say(w, 'boss'); } w.met++; } else if ((w.next -= DT) <= 0) { group(w); if (w.who.length > 4 && roll(w) < 0.7) group(w); w.next = [2.7, 2, 1.5][w.pace]; }
  for (const f of w.f) {
    const age = w.t - f.at; if (f.k === 0) { if (age < 0) { f.x -= drift * DT; continue; } f.x -= 250 * q * DT; f.y = f.y0 + Math.sin(age * 3) * 90; }
    else if (f.k === 1) { f.x -= drift * DT; f.y = f.up ? rf(f.x) + 26 : bd(f.x) - 26; if ((f.cool -= DT) <= 0 && f.x < WIDE - 40 && f.x > 200) { f.cool = 2.3 / q; const s = near(w, f); if (s && w.bub.length < 26) { const d = Math.hypot(s.x - f.x, s.y - f.y) || 1; w.bub.push({ x: f.x, y: f.y, vx: (s.x - f.x) / d * 230 * q, vy: (s.y - f.y) / d * 230 * q }); say(w, 'spit', f.x, f.y); } } }
    else if (f.k === 2) { const s = near(w, f); f.x -= (110 + 30 * q) * DT; if (s) f.y += Math.sign(s.y - f.y) * Math.min(55 * q, Math.abs(s.y - f.y)) * DT + Math.sin(age * 5) * 0.8; }
    else if (f.k === 3) { if (f.mode === 0) { f.x -= 260 * DT; if (f.x < WIDE - 130) { f.mode = 1; f.cool = 0.9; } } else if (f.mode === 1) { const s = near(w, f); if (s) f.y += Math.max(-150 * DT, Math.min(150 * DT, s.y - f.y)); if ((f.cool -= DT) <= 0) { f.mode = 2; say(w, 'dash', f.x, f.y); } } else f.x -= 860 * q * DT; }
    else f.x -= (drift + 40) * DT;
  }
  for (const s of w.s) {
    if (s.out > 0) { if ((s.out -= DT) <= 0) { s.out = 0; s.safe = 2; s.x = 160; s.y = 442; s.held = false; if (s.pod) s.pod = 4; } }
    else {
      s.safe = Math.max(0, s.safe - DT); const z = s.dx && s.dy ? 0.76 : 1; s.x = Math.max(60, Math.min(WIDE - 70, s.x + s.dx * MOVE * z * DT)); s.y += s.dy * MOVE * z * DT; s.y = Math.max(rf(s.x) + 24, Math.min(bd(s.x) - 24, s.y)); s.cool -= DT;
      if (s.held) { const c = s.charge; s.charge = Math.min(1, s.charge + DT / FULL); if (c < 1 && s.charge >= 1) say(w, 'full', s.x, s.y, s.i); } else if (s.charge > 0) { if (s.charge > 0.35) { w.shots.push({ x: s.x + 50, y: s.y, who: s.i, k: 1, hit: [], hp: Math.round(3 + s.charge * 6) }); say(w, 'wave', s.x, s.y, s.i); s.cool = 0.3; } s.charge = 0; }
      if (!s.held && s.cool <= 0) { w.shots.push({ x: s.x + 44, y: s.y + 4, who: s.i, k: 0, hit: [], hp: 1 }); s.cool = 0.34; say(w, 'fire', s.x, s.y, s.i); }
    }
    if (s.pod) {
      const hx = s.x + (s.pod === 2 ? -58 : 62); if (s.pod < 3) { s.px = hx; s.py = s.y; } else if (s.pod === 3) { if (s.px < s.pack) s.px = Math.min(s.pack, s.px + 900 * DT); } else { const dx = s.x - s.px, dy = s.y - s.py, d = Math.hypot(dx, dy) || 1, v = 820 * DT; if (d < 66) s.pod = dx > 0 && s.big ? 2 : 1; else { s.px += dx / d * v; s.py += dy / d * v; } }
      if (s.out <= 0 && (s.pcool -= DT) <= 0) { s.pcool = s.big ? 0.42 : 0.75; w.shots.push({ x: s.px + 16, y: s.py, who: s.i, k: 2, hit: [], hp: 1 }); }
      if ((s.bite -= DT) <= 0) { let b = false; for (const f of w.f) if (f.hp > 0 && Math.abs(f.x - s.px) < 50 && Math.abs(f.y - s.py) < 46) { pop(w, f, 1, s.i); b = true; } if (w.boss && onBoss(w.boss, s.px + 14, s.py) === 2) { wound(w, 1, s.i, s.px, s.py); b = true; } if (b) s.bite = 0.2; }
      const r = s.big ? 36 : 28; if (w.bub.some(b => Math.hypot(b.x - s.px, b.y - s.py) < r)) w.bub = w.bub.filter(b => Math.hypot(b.x - s.px, b.y - s.py) >= r);
    }
  }
  for (const z of w.shots) {
    z.x += SPEED[z.k] * DT; const r = z.k === 1 ? 26 + z.hp * 4 : 8; for (const f of w.f) if (f.hp > 0 && z.hp > 0 && f.x < WIDE - 40 && !z.hit.includes(f.n) && Math.abs(f.x - z.x) < 36 + r * 0.5 && Math.abs(f.y - z.y) < 26 + r) { const had = f.hp; pop(w, f, z.hp, z.who); z.hit.push(f.n); z.hp -= Math.max(1, had); }
    if (z.hp > 0 && w.boss) { const k = onBoss(w.boss, z.x, z.y); if (k === 2) { wound(w, z.hp, z.who, z.x, z.y); z.hp = 0; } else if (k === 1) { z.hp = 0; if (z.k === 1) say(w, 'ping', z.x, z.y, z.who); } } if (z.hp > 0 && (z.y < rf(z.x) || z.y > bd(z.x))) z.hp = 0;
  }
  for (const b of w.bub) { b.x += b.vx * DT; b.y += b.vy * DT; }
  for (const s of w.s) if (s.out <= 0 && s.safe <= 0) { if (w.bub.some(b => Math.hypot(b.x - s.x, b.y - s.y) < 27) || w.f.some(f => f.hp > 0 && w.t >= f.at && Math.abs(f.x - s.x) < 48 && Math.abs(f.y - s.y) < 32) || (w.boss && !w.boss.gone && onBoss(w.boss, s.x, s.y) > 0)) hurt(w, s); }
  w.shots = w.shots.filter(z => z.hp > 0 && z.x < WIDE + 40); w.bub = w.bub.filter(b => b.x > -30 && b.x < WIDE + 30 && b.y > 0 && b.y < TALL); w.f = w.f.filter(f => f.hp > 0 && f.x > -70);
}
const near = (w: Sea, f: Foe) => { let b: Sub | null = null, d = 1e9; for (const s of w.s) if (s.out <= 0) { const q = Math.hypot(s.x - f.x, s.y - f.y); if (q < d) { d = q; b = s; } } return b; };
function pearl(w: Sea, s: Sub) { if (s.pod === 1 || s.pod === 2) { s.pod = 3; s.pack = Math.min(WIDE - 90, s.px + 760); say(w, 'send', s.px, s.py, s.i); } else if (s.pod === 3) { s.pod = 4; say(w, 'call', s.px, s.py, s.i); } }
function think(w: Sea, i: number, level: number) {
  const s = w.s[i]; if (s.out > 0 || w.stage !== 'go') { s.dx = s.dy = 0; s.held = false; return; } if (w.t < s.think) return; s.think = w.t + [0.3, 0.17, 0.09][level];
  if (s.held ? s.charge >= 1 && roll(w) < 0.4 : roll(w) < [0.02, 0.05, 0.05][level] * (w.boss ? 2 : 1)) s.held = !s.held; if (s.pod && roll(w) < (s.pod === 3 ? 0.03 : w.boss ? 0.05 : 0.006)) pearl(w, s);
  const base = 170 + ((i * 3) % 5) * 95; let ty = s.goal[1], best = 1e9; const b = w.boss; if (b && !b.gone && b.x < BOSS_X + 100) ty = b.open > 0 ? b.y + 30 : b.y - 205; else for (const f of w.f) { if (f.x < s.x + 90 || f.x > WIDE - 20) continue; const d = Math.abs(f.y - s.y) + (f.x - s.x) * 0.25 + ((f.n * 5 + i * 3) % 8) * 40 - (f.k === 4 && (!s.pod || !s.big) ? 500 : 0); if (d < best) { best = d; ty = f.y; } } s.goal = [base, ty + (roll(w) - 0.5) * [90, 50, 26][level]];
  let bx = 0, by = 0, low = 1e9; for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) { const x = s.x + dx * 70, y = s.y + dy * 70; let bad = Math.abs(x - s.goal[0]) * 0.5 + Math.abs(y - s.goal[1]); if (roll(w) < [0.6, 0.85, 0.98][level]) { for (const q of w.bub) for (const t of [0.12, 0.3, 0.5]) { const d = Math.hypot(q.x + q.vx * t - x, q.y + q.vy * t - y); if (d < 74) bad += (74 - d) * 16; } for (const f of w.f) { const v = f.k === 0 ? 250 : f.k === 3 ? (f.mode === 2 ? 860 : 0) : 130; for (const t of [0.1, 0.35]) if (Math.abs(f.x - v * t - x) < 95 && Math.abs(f.y - y) < 70) bad += 900; if (f.k === 3 && f.mode > 0 && f.x > x && Math.abs(f.y - y) < 60) bad += 500; } } if (y < 90 || y > 800 || x < 80) bad += 300; if (bad < low) { low = bad; bx = dx; by = dy; } } s.dx = bx; s.dy = by;
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** s: [x, y, dy, out, safe, charge, pearl, its x, its y, big]. f: [number, kind, x, y, mode, upside down]. shots: [x, y, who, kind, strength]. boss: [x, y, left of its strength, mouth open, seconds since beaten] */
export interface Snap { t: number; stage: number; clock: number; seed: number; far: number; still: boolean; s: number[][]; f: number[][]; shots: number[][]; bub: number[][]; boss: number[] | null; pts: number[]; ev: World['ev'] }
export const PEARL: Rules<Sea, Snap> = {
  id: 'pearl', four: false, eight: true, buttons: [{ id: 'charge', label: 'Charge', colour: '#e8842f', main: true }, { id: 'pearl', label: 'Pearl', colour: '#8f6bff' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const s = w.s[i]; s.dx = Math.sign(m.x); s.dy = -Math.sign(m.y); s.held = !!(m.b & 1); if (taps[1]) pearl(w, s); },
  role: () => 'diver',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, far: r0(w.far), still: !!w.boss, s: w.s.map(s => [r0(s.x), r0(s.y), s.dy, r2(s.out), s.safe > 0 ? 1 : 0, r2(s.charge), s.pod, r0(s.px), r0(s.py), s.big ? 1 : 0]), f: w.f.filter(f => f.x < WIDE + 70).map(f => [f.n % 1000, f.k, r0(f.x), r0(f.y), f.mode, f.up ? 1 : 0]), shots: w.shots.map(z => [r0(z.x), r0(z.y), z.who, z.k, z.k === 1 ? z.hp : 0]), bub: w.bub.map(b => [r0(b.x), r0(b.y), r0(b.vx), r0(b.vy)]), boss: w.boss ? [r0(w.boss.x), r0(w.boss.y), r2(Math.max(0, w.boss.hp / w.boss.max)), w.boss.open > 0 ? 1 : 0, r2(w.boss.gone)] : null, pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
