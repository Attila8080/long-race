// Milk Round: cows on bicycles, one long street, a bottle for every doorstep. The street goes by at its own pace, so nobody is ever left behind.
// Places along the street (x) are counted from where it begins; a rider's own x is on the screen, `cam` is how far the street has gone. y is depth: houses at the top, the road below.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884, SECS = 108, DAY = 36, PLOT = 340, STEP = 372, KERB = 446, LEAD = 70, FULL = 10, NEAR = 50, SPOT = 19;
const keen = (seed: number, h: number) => dice(seed * 41 + h * 7919 + 5)() < 0.58;
/** house h: whether it wants milk (never three in a row that don't), and what it looks like. Its step is at `door` */
export const house = (seed: number, h: number) => { const d = dice(seed * 41 + h * 7919 + 5); d(); return { yes: keen(seed, h) || (!keen(seed, h - 1) && !keen(seed, h - 2)), look: Math.floor(d() * 6), tree: d() < 0.5 }; };
export const door = (h: number) => 560 + h * PLOT, slots = (n: number) => Math.ceil(n / 2);
export interface Cow { i: number; x: number; y: number; dx: number; dy: number; out: number; safe: number; air: number; spin: number; milk: number; cool: number; today: number; think: number; to: number; late: number }
/** k: 0 bin, 1 hole in the road, 2 puddle, 3 parked car, 4 dog, 5 old lady, 6 football, 7 a car coming, 8 crate of milk, 9 ramp */
export interface Bit { n: number; k: number; x: number; y: number; vx: number; vy: number; t: number }
export interface Pint { n: number; x: number; y: number; x0: number; y0: number; t: number; far: number; who: number }
export interface Milk extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; cam: number; day: number; round: Cow[]; bits: Bit[]; pints: Pint[]; got: Record<number, number>; made: number; ahead: number; sent: number[]; ouch: number[] }
/** how near is a hit: along, and in depth */
const BOX = [[34, 20], [36, 16], [44, 20], [78, 28], [40, 22], [28, 20], [28, 20], [84, 30], [44, 30], [44, 34]];
export const speed = (w: { pace: number; day: number }) => [185, 228, 268][w.pace] + (w.day - 1) * 26;
function make(who: Who[], o: Opts): Milk {
  const w: Milk = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: 3.4, cam: 0, day: 1, round: [], bits: [], pints: [], got: {}, made: 0, ahead: 1500, sent: who.map(() => 0), ouch: who.map(() => 0) }, n = who.length;
  w.round = who.map((q, j) => ({ i: q.i, x: 220 + (j % 2) * 130, y: KERB + 40 + ((j + 0.5) * 340) / n, dx: 0, dy: 0, out: 0, safe: 2, air: 0, spin: 0, milk: FULL, cool: 0, today: 0, think: 0, to: 0, late: 0 })); say(w, 'ready'); return w;
}
function toss(w: Milk, c: Cow) { if (c.cool > 0 || c.out > 0 || w.stage !== 'go') return; if (!c.milk) { c.cool = 0.3; say(w, 'none', c.x, c.y - 60, c.i); return; } c.milk--; c.cool = 0.24; const x = w.cam + c.x; w.pints.push({ n: w.made++, x, y: c.y - 46, x0: x, y0: c.y - 46, t: 0, far: 0.2 + (c.y - STEP) / 1150, who: c.i }); say(w, 'toss', c.x, c.y - 50, c.i); }
function hop(w: Milk, c: Cow, far = 0.62) { if (c.air > 0 || c.out > 0 || c.spin > 0) return; c.air = far; say(w, 'hop', c.x, c.y, c.i); }
function spill(w: Milk, c: Cow) { if (c.safe > 0 || c.out > 0) return; c.out = 1.15; c.milk = Math.max(0, c.milk - 1); w.ouch[c.i]++; say(w, 'crash', c.x, c.y - 30, c.i); }
/** a bottle comes down */
function land(w: Milk, b: Pint) {
  const h = Math.round((b.x - 560) / PLOT), x = b.x - w.cam, off = b.x - door(h), me = b.who; if (h < 0) return; const it = house(w.seed, h), n = w.got[h] || 0, room = slots(w.who.length);
  if (it.yes && Math.abs(off) <= NEAR && n < room) { w.got[h] = n + 1; const best = Math.abs(off) <= SPOT, pay = best ? 350 : 250, c = w.round[me]; w.pts[me] += pay; w.sent[me]++; c.today++; say(w, best ? 'spot' : 'home', x, STEP - 20, me, pay); return; }
  if (!it.yes && Math.abs(off + 84) <= 62 && n < room) { w.got[h] = n + 1; w.pts[me] += 100; say(w, 'splosh', x, STEP - 110, me, 100); return; } say(w, 'smash', x, STEP + 8, me);
}
function spawn(w: Milk) {
  const q = roll(w), x = w.ahead, lane = KERB + 40 + roll(w) * 340, add = (k: number, y: number, vx = 0, vy = 0, dx = 0) => w.bits.push({ n: w.made++, k, x: x + dx, y, vx, vy, t: 0 }), d = w.day;
  if (q < 0.17) add(8, lane); else if (q < 0.28) { add(9, lane); if (roll(w) < 0.7) add(3, lane, 0, 0, 175); } else if (q < 0.4) add(0, KERB + 6 + roll(w) * 40); else if (q < 0.52) add(1, lane); else if (q < 0.62) add(2, lane); else if (q < 0.71) add(3, KERB + 60); else if (q < 0.82) add(4, STEP + 40); else if (q < 0.88) add(5, KERB - 6, 0, 46); else if (q < 0.94) add(6, KERB, 0, 105 + d * 12); else add(7, KERB + 200 + roll(w) * 190, -150 - d * 25, 0, 500);
  /** more riders, more crates */
  if (roll(w) < (w.who.length - 2) * 0.035) add(8, KERB + 40 + roll(w) * 340, 0, 0, 130);
  w.ahead += [360, 285, 235][w.pace] * (0.65 + roll(w) * 0.7) * (1 - (d - 1) * 0.1);
}
function step(w: Milk) {
  w.t += DT; if (w.done) return; w.clock -= DT; if (w.stage === 'ready') { if (w.clock <= 0) { w.stage = 'go'; w.clock = SECS; say(w, 'go'); } return; } if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; }
  if (w.clock <= 0) { sunset(w); w.stage = 'stop'; w.clock = 2.2; say(w, 'stop'); return; } const day = Math.min(3, 1 + Math.floor((SECS - w.clock) / DAY)); if (day > w.day) { sunset(w); w.day = day; say(w, 'day', 0, 0, -1, day); }
  const v = speed(w); w.cam += v * DT; while (w.ahead < w.cam + WIDE + 260) spawn(w); for (const k of Object.keys(w.got)) if (door(+k) < w.cam - 300) delete w.got[+k];
  for (const c of w.round) {
    c.cool -= DT; c.safe = Math.max(0, c.safe - DT); if (c.out > 0) { c.x = Math.max(60, c.x - v * 0.45 * DT); if ((c.out -= DT) <= 0) { c.out = 0; c.safe = 1.8; say(w, 'up', c.x, c.y, c.i); } continue; } if (c.air > 0) { c.air = Math.max(0, c.air - DT); if (!c.air) say(w, 'land', c.x, c.y, c.i); }
    if (c.spin > 0) { c.spin -= DT; c.x -= 70 * DT; } else { const k = c.air > 0 ? 0.5 : 1; c.x += c.dx * 300 * k * DT; c.y += -c.dy * 270 * k * DT; } c.x = Math.max(60, Math.min(WIDE - 240, c.x)); c.y = Math.max(KERB - 22, Math.min(TALL - 26, c.y));
  }
  for (const a of w.round) for (const b of w.round) if (a.i < b.i && !a.out && !b.out && Math.abs(a.x - b.x) < 58 && Math.abs(a.y - b.y) < 24) { const s = a.y < b.y || (a.y === b.y && a.i % 2) ? -1 : 1; a.y += s * 70 * DT; b.y -= s * 70 * DT; const q = a.x < b.x ? -1 : 1; a.x += q * 40 * DT; b.x -= q * 40 * DT; }
  w.bits = w.bits.filter(o => {
    o.t += DT; if (o.k === 4) { let to: Cow | null = null, d = 460; for (const c of w.round) if (!c.out && c.safe <= 0) { const e = Math.hypot(w.cam + c.x - o.x, (c.y - o.y) * 1.3); if (e < d) { d = e; to = c; } } if (o.t < 900 && to) { o.t = o.vx || o.vy ? o.t : 0; const a = Math.atan2(to.y - o.y, w.cam + to.x + 60 - o.x); o.vx = Math.cos(a) * 190 + v * 0.75; o.vy = Math.sin(a) * 110; if (o.t > [1.5, 2.2, 3][w.pace]) { o.t = 999; say(w, 'woof', o.x - w.cam, o.y); } else if (o.t < DT * 1.5) say(w, 'woof', o.x - w.cam, o.y); } if (o.t >= 900) { o.vx *= 0.95; o.vy *= 0.95; } } else if (o.k === 6 || o.k === 5) { if (o.x > w.cam + WIDE - (o.k === 6 ? 500 : 250)) { o.t = 0; return true; } }
    o.x += o.vx * DT; o.y += o.vy * DT; for (const c of w.round) { if (c.out > 0) continue; const [a, b] = BOX[o.k]; if (Math.abs(w.cam + c.x - o.x) > a || Math.abs(c.y - o.y) > b) continue; if (o.k === 8) { if (c.milk >= FULL) continue; c.milk = Math.min(FULL, c.milk + 5); w.pts[c.i] += 50; say(w, 'crate', c.x, c.y - 40, c.i, 50); return false; } if (o.k === 9) { if (!c.air && c.spin <= 0) { c.air = 1.15; w.pts[c.i] += 150; say(w, 'ramp', c.x, c.y - 40, c.i, 150); } continue; } if (c.air > 0) continue; if (o.k === 2 || o.k === 1) { if (c.safe <= 0 && c.spin <= 0) { c.spin = o.k === 2 ? 0.7 : 0.4; c.safe = 1.2; say(w, 'skid', c.x, c.y, c.i); } continue; } if (o.k === 4) { if (c.safe <= 0) { spill(w, c); o.t = 999; } continue; } spill(w, c); }
    return o.x > w.cam - 160 && o.y < TALL + 60; });
  w.pints = w.pints.filter(b => { b.t += DT; const k = Math.min(1, b.t / b.far); b.x = b.x0 + LEAD * k; b.y = b.y0 + (STEP - b.y0) * k - 230 * k * (1 - k); if (k < 1) return true; land(w, b); return false; });
}
/** the end of a day: whoever took round the most gets a little extra */
function sunset(w: Milk) { const top = Math.max(...w.round.map(c => c.today)); if (top > 0) for (const c of w.round) if (c.today === top) { w.pts[c.i] += 500; say(w, 'best', c.x, c.y - 70, c.i, 500); } for (const c of w.round) c.today = 0; }
function think(w: Milk, i: number, level: number) {
  const c = w.round[i]; if (c.out > 0 || w.stage !== 'go') { c.dx = c.dy = 0; return; } const x = w.cam + c.x, v = speed(w);
  if (c.milk > 0 && c.cool <= 0) for (let h = Math.max(0, Math.floor((x - 560) / PLOT) - 1); h < (x - 560) / PLOT + 2; h++) { const it = house(w.seed, h), n = w.got[h] || 0; if (n >= slots(w.who.length) || w.pints.some(p => p.who === i && Math.abs(p.x0 + LEAD - door(h) + (it.yes ? 0 : 84)) < 90)) continue; const want = door(h) - (it.yes ? 0 : 84), e = (dice(w.seed + i * 131 + h * 17)() - 0.5) * [210, 100, 44][level]; if (x + LEAD >= want + e && x + LEAD < want + e + 30 && (it.yes || level > 0)) { toss(w, c); break; } }
  if (w.t < c.think) return; c.think = w.t + [0.32, 0.16, 0.09][level]; let best = 1e9, goal = c.y; for (let k = 0; k < 9; k++) { const y = KERB + 8 + k * 47; let bad = Math.abs(y - c.y) * 0.5 + roll(w) * [90, 25, 5][level] + Math.abs(y - KERB - 120 - ((i * 67) % 230)) * 0.12; for (const o of w.bits) { const dx = o.x + o.vx * 0.4 - x, [a, b] = BOX[o.k]; if (dx < -a - 20 || dx > [230, 380, 520][level]) continue; const oy = o.y + o.vy * Math.max(0, dx / v), d = Math.abs(oy - y); if (o.k === 8 || o.k === 9) { if (d < b && (o.k === 9 || c.milk < FULL - 3)) bad -= 110; } else if (d < b + 16) bad += 260 - dx * 0.3; } for (const q of w.round) if (q !== c && Math.abs(q.x - c.x) < 90 && Math.abs(q.y - y) < 26) bad += 40; if (bad < best) { best = bad; goal = y; } }
  c.dy = Math.abs(goal - c.y) < 14 ? 0 : goal < c.y ? 1 : -1; const home = 260 + ((i * 331 + w.seed) % 760); c.dx = Math.abs(home - c.x) < 40 ? 0 : home > c.x ? 1 : -1;
  if (level && !c.air && w.bits.some(o => o.k < 8 && o.x - x > 10 && o.x + o.vx * 0.3 - x < 110 && Math.abs(o.y - c.y) < BOX[o.k][1] + 8 && o.k !== 3 && o.k !== 7)) hop(w, c);
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100;
/** round: [x on the screen, y, seconds down, safe, seconds in the air, spinning, bottles left, today]. bits: [number, kind, x, y, vx, vy]. pints: [number, x, y, who]. got: [house, bottles] */
export interface Snap { t: number; stage: number; clock: number; seed: number; cam: number; v: number; day: number; round: number[][]; bits: number[][]; pints: number[][]; got: number[][]; pts: number[]; ev: World['ev'] }
export const MILK: Rules<Milk, Snap> = {
  id: 'milk', four: false, eight: true, buttons: [{ id: 'throw', label: 'Throw', colour: '#3f92e0', main: true }, { id: 'hop', label: 'Hop', colour: '#5fb85a' }], make, step, think,
  hear(w, i, m: PadMsg, taps) { const c = w.round[i]; c.dx = Math.abs(m.x) < 0.3 ? 0 : Math.sign(m.x); c.dy = Math.abs(m.y) < 0.3 ? 0 : Math.sign(m.y); if (taps[0]) toss(w, c); if (taps[1] && w.stage === 'go') hop(w, c); },
  role: () => 'milk cow',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, clock: r2(w.clock), seed: w.seed, cam: r0(w.cam), v: w.stage === 'go' ? speed(w) : 0, day: w.day, round: w.round.map(c => [r0(c.x), r0(c.y), r2(c.out), c.safe > 0 ? 1 : 0, r2(c.air), c.spin > 0 ? 1 : 0, c.milk, c.today]), bits: w.bits.filter(o => o.x < w.cam + WIDE + 150).slice(0, 18).map(o => [o.n % 1000, o.k, r0(o.x), r0(o.y), r0(o.vx), r0(o.vy)]), pints: w.pints.map(b => [b.n % 1000, r0(b.x), r0(b.y), b.who]), got: Object.entries(w.got).map(([h, n]) => [+h, n]), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
