// Cloudburst: weather frogs keep a village dry. Move the aim about the sky, send up an umbrella, and any drop that touches it bursts. A bursting drop splashes, and the splash bursts others.
import type { PadMsg } from '../../party/pad';
import { DT, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, HOMES = 8, GROUND = 800, POND = 846, SECS = 104, STORMS = 4, FULL = 4, FLY = 1500, OPEN = 1.1, REACH = 92, SPLASH = 58, RAYS = 270, NEED = 16, PAY = 50, CHAIN = 25, DRY = 60, KINDS = [50, 100, 150, 250, 300];
export const homeX = (k: number) => ((k + 0.5) * WIDE) / HOMES, frogX = (j: number, n: number) => (n > 6 ? 70 + (j * (WIDE - 140)) / (n - 1) : ((j + 0.5) * WIDE) / n);
/** something coming down. k: 0 a drop, 1 a fat one that comes apart, 2 a hailstone that gets out of the way, 3 a cloud going by, 4 a drop of sunshine. split: how low it comes apart, or when a cloud next rains */
export interface Drip { n: number; k: number; x: number; y: number; vx: number; vy: number; split: number }
/** an umbrella (k 0), a splash (1) or sunshine (2). t: seconds since it opened, below nothing on its way up. hits: how many it has burst, splashes and all, kept by the first */
export interface Pop { n: number; k: number; who: number; x: number; y: number; t: number; from: number; root: number; hits: number }
export interface Frog { i: number; x: number; ax: number; ay: number; vx: number; vy: number; dx: number; dy: number; left: number; more: number; sun: number; wet: number; burst: number; think: number; tx: number; ty: number; lock: number }
export interface Burst extends World { die: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; storm: number; rest: number; todo: number; next: number; homes_: number[]; frogs: Frog[]; drips: Drip[]; pops: Pop[]; made: number }
/** more frogs, more rain */
const crew = (w: Burst) => 0.3 + 0.75 * w.who.length;
function begin(w: Burst) { w.rest = 0; w.todo = Math.round((9 + w.storm * 4) * crew(w) * [0.8, 1, 1.2][w.pace]); w.next = 0.4; }
function make(who: Who[], o: Opts): Burst {
  const n = who.length, w: Burst = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, pace: o.pace, stage: 'ready', clock: 3.4, storm: 1, rest: 0, todo: 0, next: 0, homes_: Array(HOMES).fill(0), frogs: [], drips: [], pops: [], made: 0 };
  w.frogs = who.map((q, j) => ({ i: q.i, x: frogX(j, n), ax: frogX(j, n), ay: 430 + (j % 2) * 70, vx: 0, vy: 0, dx: 0, dy: 0, left: FULL, more: 0, sun: 0, wet: 0, burst: 0, think: 0, tx: frogX(j, n), ty: 430, lock: -1 })); begin(w); say(w, 'ready'); return w;
}
const fall = (w: Burst) => [78, 94, 112][w.pace] * (0.86 + w.storm * 0.27);
/** where it is going: mostly a house that is still dry, sometimes a frog */
function drop(w: Burst, k: number, x: number, y: number, v: number) { const dry = w.homes_.map((h, i) => (h ? -1 : i)).filter(i => i >= 0), to = roll(w) < 0.14 || !dry.length ? w.frogs[Math.floor(roll(w) * w.frogs.length)].x : homeX(dry[Math.floor(roll(w) * dry.length)]), d = Math.hypot(to - x, GROUND - y); w.drips.push({ n: w.made++, k, x, y, vx: ((to - x) / d) * v, vy: ((GROUND - y) / d) * v, split: k === 1 ? 250 + roll(w) * 170 : 0 }); }
function spawn(w: Burst) {
  const q = roll(w), v = fall(w) * (0.85 + roll(w) * 0.35), x = 60 + roll(w) * (WIDE - 120); w.todo--; w.next = (17 / ((9 + w.storm * 4) * crew(w))) * (0.4 + roll(w) * 1.2);
  if (q < 0.05) w.drips.push({ n: w.made++, k: 4, x, y: -30, vx: 0, vy: v * 0.9, split: 0 }); else if (w.storm > 1 && q < 0.14) { const s = roll(w) < 0.5 ? 1 : -1; w.drips.push({ n: w.made++, k: 3, x: s > 0 ? -90 : WIDE + 90, y: 80 + roll(w) * 100, vx: s * 170, vy: 0, split: 0.9 }); } else if (q < 0.3 + w.storm * 0.03) drop(w, 1, x, -30, v * 0.85); else if (w.storm > 2 && q < 0.52) drop(w, 2, x, -30, v * 1.1); else drop(w, 0, x, -30, v);
}
function burst(w: Burst, d: Drip, p: Pop) {
  const root = w.pops.find(q => q.n === p.root) || p, f = w.frogs.find(q => q.i === p.who)!, pay = KINDS[d.k] + Math.min(12, root.hits) * CHAIN; root.hits++; w.pts[p.who] += pay; f.burst++; if (p.k !== 2) f.sun = Math.min(NEED, f.sun + (d.k === 4 ? NEED : 1)); w.drips = w.drips.filter(q => q !== d); say(w, d.k === 4 ? 'gold' : d.k === 3 ? 'cloud' : 'burst', d.x, d.y, p.who, pay); if (root.hits > 1 && root.hits % 4 === 0) say(w, 'chain', d.x, d.y - 40, p.who, root.hits);
  if (p.k !== 2) w.pops.push({ n: w.made++, k: 1, who: p.who, x: d.x, y: d.y, t: 0, from: 0, root: root.n, hits: 0 });
}
/** how far an umbrella, a splash or the sun reaches just now */
export const reach = (k: number, t: number) => (t < 0 ? 0 : k === 1 ? SPLASH * Math.sin(Math.min(1, t / 0.4) * Math.PI) : k === 2 ? (t < 0.15 ? RAYS * (t / 0.15) : t < 0.8 ? RAYS : 0) : t < 0.16 ? REACH * (t / 0.16) : t < OPEN - 0.18 ? REACH : REACH * Math.max(0, (OPEN - t) / 0.18));
function step(w: Burst) {
  w.t += DT; if (w.done) return;
  for (const f of w.frogs) { const v = 860, a = 8000 * DT, wx = f.dx * v, wy = f.dy * v; if (w.stage !== 'stop') { f.vx += Math.max(-a, Math.min(a, wx - f.vx)); f.vy += Math.max(-a, Math.min(a, wy - f.vy)); f.ax = Math.max(20, Math.min(WIDE - 20, f.ax + f.vx * DT)); f.ay = Math.max(30, Math.min(GROUND - 90, f.ay + f.vy * DT)); } if (f.wet > 0) f.wet = Math.max(0, f.wet - DT); if (f.left < FULL) { f.more += DT; if (f.more >= 0.72) { f.more = 0; f.left++; } } }
  if (w.stage !== 'go') { w.clock -= DT; if (w.clock <= 0) { if (w.stage === 'ready') { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } else w.done = true; } if (w.stage !== 'go') return; }
  w.clock -= DT; if (w.clock <= 0) { w.clock = 2.2; w.stage = 'stop'; say(w, 'stop'); return; }
  if (w.rest > 0) { w.rest -= DT; if (w.rest <= 0) { w.storm++; w.homes_ = w.homes_.map(() => 0); begin(w); say(w, 'storm', WIDE / 2, 300, -1, w.storm); } }
  else { w.next -= DT; if (w.todo > 0 && w.next <= 0) spawn(w); if (w.todo <= 0 && !w.drips.length) { const dry = w.homes_.filter(h => !h).length; w.pts = w.pts.map(p => p + dry * DRY); say(w, 'dry', WIDE / 2, 420, -1, dry); w.rest = 2.6; } }
  for (const p of w.pops) p.t += DT; w.pops = w.pops.filter(p => p.t < (p.k === 1 ? 0.4 : p.k === 2 ? 0.95 : OPEN));
  for (const d of w.drips.slice()) {
    if (d.k === 2) for (const p of w.pops) if (p.k === 0 && p.t > -0.25) { const x = d.x - p.x, y = d.y - p.y, r = Math.hypot(x, y); if (r < 150 && y < 20) d.x += Math.sign(x || 1) * 130 * DT; }
    d.x += d.vx * DT; d.y += d.vy * DT; if (d.k === 3) { d.split -= DT; if (d.split <= 0) { d.split = 1.7; if (d.x > 60 && d.x < WIDE - 60) { drop(w, 0, d.x, d.y + 30, fall(w)); say(w, 'plip', d.x, d.y + 30); } } if (d.x < -100 || d.x > WIDE + 100) { w.drips = w.drips.filter(q => q !== d); continue; } }
    if (d.k === 1 && d.y > d.split) { w.drips = w.drips.filter(q => q !== d); for (let k = 0; k < 3; k++) drop(w, 0, d.x + (k - 1) * 26, d.y, fall(w) * 1.05); say(w, 'split', d.x, d.y); continue; }
    const p = w.pops.find(q => q.t >= 0 && Math.hypot(q.x - d.x, q.y - d.y) < reach(q.k, q.t) + (d.k === 3 ? 42 : d.k === 1 ? 20 : 13)); if (p) { burst(w, d, p); continue; }
    if (d.y > GROUND - 34) { const f = w.frogs.find(q => Math.abs(q.x - d.x) < 34), h = w.homes_.findIndex((q, i) => !q && Math.abs(homeX(i) - d.x) < 74); if (h >= 0 && d.k !== 4) { w.homes_[h] = 1; say(w, 'soak', homeX(h), GROUND - 40, -1, h); w.drips = w.drips.filter(q => q !== d); if (w.homes_.every(q => q)) { say(w, 'flood', WIDE / 2, 400); w.todo = 0; w.drips = []; } continue; } if (d.y > POND - 20) { if (f && d.k !== 4 && f.wet <= 0) { f.wet = 2.2; say(w, 'wet', f.x, POND - 30, f.i); } else say(w, 'plop', d.x, POND); w.drips = w.drips.filter(q => q !== d); } }
  }
}
function fire(w: Burst, f: Frog) { if (w.stage !== 'go' || f.wet > 0) return; if (f.left < 1) { say(w, 'none', f.x, POND - 60, f.i); return; } f.left--; const far = Math.hypot(f.ax - f.x, f.ay - POND), n = w.made++; w.pops.push({ n, k: 0, who: f.i, x: f.ax, y: f.ay, t: -far / FLY, from: far / FLY, root: n, hits: 0 }); say(w, 'fling', f.x, POND - 40, f.i); }
function shine(w: Burst, f: Frog) { if (w.stage !== 'go' || f.sun < NEED) return; f.sun = 0; const n = w.made++; w.pops.push({ n, k: 2, who: f.i, x: f.ax, y: f.ay, t: 0, from: 0, root: n, hits: 0 }); say(w, 'shine', f.ax, f.ay, f.i); }
function think(w: Burst, i: number, level: number) {
  const f = w.frogs.find(q => q.i === i); if (!f) return; f.think -= DT; let d = w.drips.find(q => q.n === f.lock);
  if (f.think <= 0 || !d) {
    f.think = [0.7, 0.45, 0.3][level]; let best = 1e9; f.lock = -1; for (const q of w.drips) { if (q.y < 95 || q.x < 0 || q.x > WIDE) continue; const taken = w.frogs.some(o => o !== f && o.lock === q.n), soon = w.pops.some(p => p.k === 0 && Math.hypot(p.x - q.x - q.vx * 0.5, p.y - q.y - q.vy * 0.5) < 80), far = Math.hypot(q.x - f.ax, q.y - f.ay), late = (GROUND - q.y) / Math.max(20, q.vy), cost = far * 1.1 + late * 90 + (taken ? 700 : 0) + (soon ? 900 : 0) - (q.k === 4 ? 500 : q.k === 3 ? 200 : 0); if (cost < best) { best = cost; f.lock = q.n; } }
    d = w.drips.find(q => q.n === f.lock); f.tx = (roll(w) - 0.5) * [230, 130, 60][level]; f.ty = (roll(w) - 0.5) * [170, 100, 50][level];
  }
  if (!d) { f.dx = f.dy = 0; return; }
  /** aim where it will be by the time the umbrella is up and open */
  const up = Math.hypot(d.x - f.x, d.y - POND) / FLY + 0.15, lead = [0.4, 0.8, 1][level], x = d.x + d.vx * up * lead + f.tx, y = Math.min(GROUND - 90, d.y + d.vy * up * lead + 10 + f.ty), ex = x - f.ax, ey = y - f.ay; f.dx = Math.abs(ex) < 22 ? 0 : Math.sign(ex); f.dy = Math.abs(ey) < 22 ? 0 : Math.sign(ey); if (Math.abs(ex) < 40 && Math.abs(ey) < 40 && (f.left > 1 || d.y > 420 || level < 1) && roll(w) < [0.05, 0.12, 0.3][level]) { fire(w, f); f.lock = -1; f.think = [0.75, 0.35, 0.12][level]; }
  if (f.sun >= NEED && w.drips.filter(q => Math.hypot(q.x - f.ax, q.y - f.ay) < RAYS).length > [2, 3, 4][level]) shine(w, f);
}
const one = (n: number) => Math.round(n), sec = (n: number) => Math.round(n * 100) / 100;
export interface Snap { t: number; stage: number; clock: number; pts: number[]; storm: number; rest: number; /** one letter each: 1 for wet */ homes: string; /** where its aim is, umbrellas left, sunshine saved up, wet */ frogs: number[][]; /** n, k, x, y */ drips: number[][]; /** n, k, who, x, y, t, how long it was on its way */ pops: number[][]; ev: World['ev'] }
export const BURST: Rules<Burst, Snap> = {
  id: 'burst', four: false, eight: true, buttons: [{ id: 'pop', label: 'Pop', colour: '#3fb8a8', main: true }, { id: 'sun', label: 'Sun', colour: '#f0a020' }], make, step, think, role: () => 'weather frog',
  hear(w: Burst, i: number, m: PadMsg, taps: number[]) { const f = w.frogs.find(q => q.i === i); if (!f) return; const x = Math.abs(m.x) > 0.3 ? Math.sign(m.x) : 0, y = Math.abs(m.y) > 0.3 ? -Math.sign(m.y) : 0, d = x && y ? 0.75 : 1; f.dx = x * d; f.dy = y * d; if (taps[0]) fire(w, f); if (taps[1]) shine(w, f); },
  snap: w => ({ t: sec(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: sec(Math.max(0, w.clock)), pts: w.pts, storm: w.storm, rest: w.rest > 0 ? 1 : 0, homes: w.homes_.join(''), frogs: w.frogs.map(f => [one(f.ax), one(f.ay), f.left, f.sun, f.wet > 0 ? sec(f.wet) : 0]), drips: w.drips.map(d => [d.n, d.k, one(d.x), one(d.y)]), pops: w.pops.map(p => [p.n, p.k, p.who, one(p.x), one(p.y), sec(p.t), sec(p.from)]), ev: w.ev.slice(-9) }),
};
