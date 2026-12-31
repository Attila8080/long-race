// Daft Sports Day: eight eggs with legs, five events. Running is Left and Right by turns, quick and even; Go does whatever the event needs. All lanes play at once, on one screen.
// Lengths are in stage pixels along the lane; `METRES` turns them into something to be proud of.
import type { PadMsg } from '../../party/pad';
import { DT, dice, roll, say, type Opts, type Rules, type Who, type World } from '../machine';

export const WIDE = 1716, TALL = 884;
export interface Event { id: string; name: string; tell: string; /** where they set off, and the line that matters */ from: number; line: number; /** speed at full tilt */ fast: number; tries: number; secs: number; unit: 's' | 'm' | '' }
export const EVENTS: Event[] = [
  { id: 'dash', name: 'The Egg Dash', tell: 'Left, right, left, right! Quick and even', from: 120, line: 1560, fast: 150, tries: 1, secs: 20, unit: 's' },
  { id: 'hurdles', name: 'Milk Bottle Hurdles', tell: 'Run, and press Go to jump', from: 120, line: 1560, fast: 146, tries: 1, secs: 22, unit: 's' },
  { id: 'hop', name: 'Hop, Skip and Splosh', tell: 'Go at the white line, then Go at each landing', from: 90, line: 640, fast: 235, tries: 2, secs: 10, unit: 'm' },
  { id: 'welly', name: 'Welly Throwing', tell: 'Run up, press Go, then Go again halfway up', from: 70, line: 480, fast: 215, tries: 2, secs: 10, unit: 'm' },
  { id: 'pies', name: 'Custard Pie Catch', tell: 'Press the side the pie comes from', from: 858, line: 858, fast: 0, tries: 1, secs: 60, unit: '' },
];
export const METRES = [0, 0, 1 / 26, 1 / 12, 1], HURDLES = [330, 510, 690, 870, 1050, 1230, 1410], PIES = 18, FLY = 1;
/** when each pie lands, and from which side: the same for everybody */
const memo = new Map<string, { t: number; side: number }[]>();
export function pies(seed: number, pace: number) { const k = seed + '/' + pace; let l = memo.get(k); if (l) return l; const d = dice(seed * 13 + 7); let t = 2; l = Array.from({ length: PIES }, (_, i) => { t += Math.max([0.62, 0.5, 0.42][pace], 1.25 - i * 0.06) * (0.85 + d() * 0.3); return { t, side: d() < 0.5 ? -1 : 1 }; }); if (memo.size > 6) memo.clear(); memo.set(k, l); return l; }
/** st: 0 running, 1 over a hurdle, 2 flat out, 3 taking aim, 4 thrown, 5 hopping, 6 finished, 7 no good */
export interface Egg { i: number; x: number; v: number; h: number; st: number; foot: number; last: number; gap: number; pw: number; flow: number; t: number; n: number; q: number; ang: number; wx: number; wh: number; res: number; best: number; got: number; place: number; hit: number[]; bot: number; goal: number }
export interface Sports extends World { die: number; seed: number; pace: number; stage: 'ready' | 'go' | 'stop'; clock: number; ev5: number; part: 'card' | 'play' | 'rest' | 'tally'; turn: number; since: number; e: Egg[]; wins: number[]; ouch: number[] }
export const PLACE = [500, 350, 250, 180, 130, 90, 60, 40], CARD = 4.2;
function make(who: Who[], o: Opts): Sports {
  const w: Sports = { t: 0, done: false, mark: 0, ev: [], who, pts: who.map(() => 0), die: o.seed % 1e6, seed: o.seed % 100000, pace: o.pace, stage: 'ready', clock: CARD, ev5: 0, part: 'card', turn: 0, since: 0, e: [], wins: who.map(() => 0), ouch: who.map(() => 0) };
  w.e = who.map(q => ({ i: q.i, x: 0, v: 0, h: 0, st: 0, foot: 0, last: 0, gap: 0.5, pw: 0, flow: 0, t: 0, n: 0, q: 0, ang: 0, wx: 0, wh: 0, res: 0, best: 0, got: 0, place: 0, hit: [], bot: 0, goal: 0 })); set(w); say(w, 'ready'); return w;
}
function set(w: Sports) { const E = EVENTS[w.ev5]; w.since = 0; for (const a of w.e) Object.assign(a, { x: E.from, v: 0, h: 0, st: 0, foot: 0, last: -1, gap: 0.5, pw: 0, flow: 0, t: 0, n: 0, q: 0, ang: 0, wx: 0, wh: 0, res: 0, hit: [], bot: 0, goal: roll(w) }, w.turn ? {} : { best: 0, got: 0, place: 0 }); }
const LAND = (w: Sports) => [0.27, 0.21, 0.16][w.pace], y = (a: Egg) => a.i * 100;
/** one stride. foot: 1 left, 2 right */
function stride(w: Sports, a: Egg, foot: number) {
  const E = EVENTS[w.ev5]; if (w.part !== 'play') return; if (E.id === 'pies') { grab(w, a, foot === 1 ? -1 : 1); return; } if (a.st !== 0) return;
  if (foot === a.foot) { a.pw *= 0.7; a.flow = 0; a.last = w.since; return; } a.foot = foot; const g = a.last < 0 ? 0.45 : Math.min(0.6, w.since - a.last), even = Math.abs(g - a.gap) / a.gap < 0.3; a.last = w.since; a.gap = Math.max(0.05, a.gap * 0.5 + g * 0.5); a.pw = a.gap < 0.14 ? 0.86 : Math.min(1, 0.235 / a.gap); a.flow = Math.max(0, Math.min(1, a.flow + (even ? 0.1 : -0.16)));
}
function grab(w: Sports, a: Egg, side: number) {
  const l = pies(w.seed, w.pace); let k = -1, d = 1; l.forEach((p, i) => { const e = Math.abs(p.t - w.since); if (a.hit[i] === undefined && e < d) { d = e; k = i; } }); if (k < 0 || d > 0.34) return; a.t = 0.25; a.foot = side < 0 ? 1 : 2; if (l[k].side !== side) { a.hit[k] = 0; a.t = 0.5; a.q = 0; w.ouch[a.i]++; say(w, 'splat', 858, y(a), a.i); return; }
  const good = d < [0.17, 0.14, 0.11][w.pace]; a.hit[k] = good ? 2 : 1; a.res += good ? 56 : 36; a.q = good ? 2 : 1; say(w, good ? 'yum' : 'nab', 858 + side * 60, y(a), a.i, good ? 56 : 36);
}
function go(w: Sports, a: Egg) {
  const E = EVENTS[w.ev5]; if (w.part !== 'play') return;
  if (E.id === 'hurdles' && a.st === 0 && a.v > 0.1) { a.st = 1; a.t = 0; say(w, 'jump', a.x, y(a), a.i); }
  else if (E.id === 'hop') { if (a.st === 0 && a.x > 330) { a.st = 5; a.n = 0; a.t = 0; a.q = -1; a.wx = a.x; a.goal = roll(w); say(w, 'hop', a.x, y(a), a.i, 0); } else if (a.st === 5 && a.n < 2 && a.q < 0) { const d = Math.abs(a.t - 0.55); if (a.t > 0.2) a.q = Math.max(0, 1 - d / LAND(w)); } }
  else if (E.id === 'welly') { if (a.st === 0 && a.x > 190) { a.st = 3; a.t = 0; say(w, 'aim', a.x, y(a), a.i); } else if (a.st === 3 && a.t > 0.12) fling(w, a); }
}
export const sweep = (t: number, pace: number) => { const k = (t / [1.5, 1.15, 0.9][pace]) % 1; return 8 + 74 * (k < 0.5 ? k * 2 : 2 - k * 2); };
function fling(w: Sports, a: Egg) { a.st = 4; a.ang = sweep(a.t, w.pace); a.t = 0; a.q = Math.min(1130, 50 + 960 * Math.pow(a.v, 1.4) * Math.sin((a.ang * Math.PI) / 90)); a.wx = a.x; a.wh = 40; say(w, 'fling', a.x, y(a), a.i); }
function foul(w: Sports, a: Egg) { a.st = 7; a.t = 0; w.ouch[a.i]++; say(w, 'foul', a.x, y(a), a.i); }
function flat(w: Sports, a: Egg) { a.st = 2; a.t = 0; w.ouch[a.i]++; say(w, 'crack', a.x, y(a), a.i); }
function mark(w: Sports, a: Egg, px: number) { const E = EVENTS[w.ev5]; a.res = Math.max(0, Math.round(px * METRES[w.ev5] * 100) / 100); a.st = 6; a.t = 0; const top = a.res > a.best; if (top) a.best = a.res; say(w, 'mark', Math.min(1600, E.line + Math.max(0, px)), y(a), a.i, Math.round(a.res * 100)); }
/** what a result is worth before the places */
export const worth = (k: number, r: number) => (!r ? 0 : k < 2 ? Math.max(150, Math.round(1000 - (r - [10.2, 11.4][k]) * 75)) : Math.round(r * [0, 0, 52, 10, 1][k]));
function move(w: Sports, a: Egg) {
  const E = EVENTS[w.ev5]; a.t += DT; const slow = a.st === 6 || a.st === 7, quiet = w.since - a.last;
  if (E.id === 'pies') { a.t -= DT * 2; const l = pies(w.seed, w.pace); l.forEach((p, i) => { if (a.hit[i] === undefined && w.since > p.t + 0.24) { a.hit[i] = 0; a.t = 0.5; a.q = 0; w.ouch[a.i]++; say(w, 'splat', 858, y(a), a.i); } }); a.best = a.res; return; }
  if (a.st === 0) { const want = quiet > 0.55 ? 0 : a.pw * (1 + 0.16 * a.flow); a.v += (want - a.v) * Math.min(1, DT * 2.7); } else if (slow) a.v = Math.max(0, a.v - DT * 1.3); else if (a.st === 2 || a.st === 3) a.v = a.st === 2 ? a.v * 0.93 : a.v;
  if (a.st !== 3 && a.st !== 4 && a.st !== 5) a.x += a.v * E.fast * DT; if (slow) a.x = Math.min(a.x, E.id === 'welly' ? E.line + 60 : 1660);
  if (E.unit === 's') {
    if (a.st === 1) { const k = a.t / 0.56; a.h = 190 * k * (1 - k); if (k >= 1) { a.st = 0; a.h = 0; a.last = Math.max(a.last, w.since - 0.25); } } if (a.st === 2 && a.t > [0.55, 0.75, 0.95][w.pace]) { a.st = 0; a.pw = 0.3; a.last = w.since; }
    if (E.id === 'hurdles' && a.n < HURDLES.length && a.x >= HURDLES[a.n]) { a.n++; if (a.st !== 2 && a.h < 20) { a.h = 0; a.hit[a.n - 1] = 1; flat(w, a); } else if (a.h > 40) { w.pts[a.i] += 20; } }
    if (a.st < 2 && a.x >= E.line) { a.st = 6; a.h = 0; a.t = 0; a.res = a.best = Math.round((w.since - (a.x - E.line) / Math.max(20, a.v * E.fast)) * 100) / 100; say(w, 'home', a.x, y(a), a.i, Math.round(a.res * 100)); }
  } else if (E.id === 'hop') {
    if (a.st === 0 && a.x > E.line + 10) foul(w, a);
    if (a.st === 5) { const n = a.n, far = [128, 118, 205][n] * a.v * (n ? 0.5 + 0.5 * Math.max(0, a.q > 1 ? 1 : a.goal) : 1), k = Math.min(1, a.t / 0.55); a.x = a.wx + far * k; a.h = [150, 130, 260][n] * k * (1 - k); if (k >= 1) { if (n === 2) { mark(w, a, a.x - E.line); say(w, 'splosh', a.x, y(a), a.i); a.v = 0; } else if (a.q >= 0) { a.n++; a.wx = a.x; a.goal = a.q; a.q = -1; a.t = 0; say(w, 'hop', a.x, y(a), a.i, a.n); } else if (a.t > 0.55 + LAND(w)) { a.h = 0; mark(w, a, a.x - E.line); a.v = 0; w.ouch[a.i]++; say(w, 'crack', a.x, y(a), a.i); } } }
  } else {
    if (a.st === 0 && a.x > E.line) foul(w, a); if (a.st === 3 && a.t > [3.4, 2.7, 2.1][w.pace]) fling(w, a);
    if (a.st === 4) { const T = 0.75 + (a.ang / 82) * 1.15, k = Math.min(1, a.t / T); a.wx = a.x + a.q * k; a.wh = 40 * (1 - k) + 4 * k * (1 - k) * (60 + a.ang * 3.4); if (k >= 1) { mark(w, a, a.wx - E.line + 0); say(w, 'thud', a.wx, y(a), a.i); a.v = 0; } }
  }
}
function tally(w: Sports) {
  const E = EVENTS[w.ev5], up = E.unit === 's', on = w.e.filter(a => a.best > 0).sort((a, b) => (up ? a.best - b.best : b.best - a.best)); let last = -1, p = 0; on.forEach((a, k) => { if (a.best !== last) { p = k; last = a.best; } a.place = p + 1; }); const n = w.e.length;
  for (const a of w.e) { a.got = worth(w.ev5, a.best) + (a.place && n > 1 ? PLACE[a.place - 1] : 0); w.pts[a.i] += a.got; if (a.place === 1) { w.wins[a.i]++; say(w, 'win', a.x, y(a), a.i, a.got); } } w.part = 'tally'; w.clock = 4; say(w, 'tally');
}
function step(w: Sports) {
  w.t += DT; if (w.done) return; const E = EVENTS[w.ev5]; w.clock -= DT;
  if (w.part === 'card') { if (Math.ceil(w.clock) < Math.ceil(w.clock + DT) && w.clock < 2.99 && w.clock > 0) say(w, 'tick', 0, 0, -1, Math.ceil(w.clock)); if (w.clock <= 0) { w.part = 'play'; w.stage = 'go'; w.clock = E.secs; w.since = 0; say(w, 'go'); } return; }
  if (w.part === 'play') { w.since += DT; for (const a of w.e) move(w, a); const busy = E.id === 'pies' ? w.since < pies(w.seed, w.pace)[PIES - 1].t + 0.7 : w.e.some(a => a.st < 6); if (!busy || w.clock <= 0) { for (const a of w.e) if (a.st < 6 && E.unit === 's') a.best = 0; if (w.turn + 1 < E.tries) { w.part = 'rest'; w.clock = 1.7; } else tally(w); } return; }
  if (w.part === 'rest') { if (w.clock <= 0) { w.turn++; set(w); w.part = 'card'; w.clock = 2.6; say(w, 'again', 0, 0, -1, w.turn + 1); } return; }
  if (w.stage === 'stop') { if (w.clock <= 0) w.done = true; return; } if (w.clock <= 0) { if (w.ev5 + 1 >= EVENTS.length) { w.stage = 'stop'; w.clock = 1; say(w, 'stop'); return; } w.ev5++; w.turn = 0; set(w); w.part = 'card'; w.clock = CARD; say(w, 'next', 0, 0, -1, w.ev5); }
}
function think(w: Sports, i: number, level: number) {
  if (w.part !== 'play') return; const a = w.e[i], E = EVENTS[w.ev5], err = (k: number) => (a.goal - 0.5) * 2 * k;
  if (E.id === 'pies') { const l = pies(w.seed, w.pace), k = l.findIndex((_, j) => a.hit[j] === undefined); if (k < 0) return; const d = dice(w.seed + i * 977 + k * 31), late = (d() - 0.5) * [0.62, 0.38, 0.22][level], wrong = d() < [0.2, 0.08, 0.02][level]; if (w.since >= l[k].t + late) grab(w, a, wrong ? -l[k].side : l[k].side); return; }
  if (a.st === 0) { if (E.id === 'hurdles' && a.n < HURDLES.length) { const want = HURDLES[a.n] - a.v * E.fast * (0.27 + (dice(w.seed + i * 71 + a.n)() - 0.5) * [0.5, 0.34, 0.16][level]); if (a.x >= want && a.x < HURDLES[a.n]) { go(w, a); return; } }
    if (E.id === 'hop' && a.x >= E.line - [70, 38, 16][level] + err([75, 34, 14][level]) - 4) { go(w, a); return; } if (E.id === 'welly' && a.x >= E.line - [60, 34, 18][level] + err([50, 28, 12][level])) { go(w, a); return; }
    if (w.since >= a.bot) { a.bot = w.since + [0.36, 0.292, 0.248][level] * (1 + (roll(w) - 0.5) * [0.6, 0.35, 0.18][level]); stride(w, a, a.foot === 1 ? 2 : 1); } return; }
  if (a.st === 5 && a.n < 2 && a.q < 0) { if (a.t >= 0.53 + (dice(w.seed + i * 53 + a.n + w.turn * 7)() - 0.5) * [0.5, 0.26, 0.12][level]) go(w, a); return; }
  if (a.st === 3) { const T = [1.5, 1.15, 0.9][w.pace], aim = 0.25 * T + (dice(w.seed + i * 37 + w.turn)() - 0.5) * T * [0.42, 0.24, 0.12][level]; if (a.t >= Math.max(0.13, aim)) go(w, a); }
}
const r0 = Math.round, r2 = (x: number) => Math.round(x * 100) / 100, PART = { card: 0, play: 1, rest: 2, tally: 3 };
/** e: [x, height, state, foot, speed, angle of aim, welly x, welly height, this result, best, place, points won, last pie, hurdles down] */
export interface Snap { t: number; stage: number; part: number; clock: number; since: number; seed: number; pace: number; k: number; turn: number; e: number[][]; pts: number[]; ev: World['ev'] }
export const SPORTS: Rules<Sports, Snap> = {
  id: 'sports', four: false, taps: true, buttons: [{ id: 'go', label: 'Go!', colour: '#ff8a1f', main: true }, { id: 'left', label: 'Left', colour: '#3f92ff' }, { id: 'right', label: 'Right', colour: '#e0406a' }], make, step, think,
  hear(w, i, _m: PadMsg, taps) { const a = w.e[i]; if (taps[0]) go(w, a); if (taps[1]) stride(w, a, 1); if (taps[2]) stride(w, a, 2); },
  role: () => 'good egg',
  snap: w => ({ t: r2(w.t), stage: w.stage === 'ready' ? 0 : w.stage === 'go' ? 1 : 2, part: PART[w.part], clock: r2(w.clock), since: r2(w.since), seed: w.seed, pace: w.pace, k: w.ev5, turn: w.turn, e: w.e.map(a => [r0(a.x), r0(a.h), a.st, a.foot, r2(a.v), a.st === 3 ? r0(sweep(a.t, w.pace)) : 0, r0(a.wx), r0(a.wh), a.res, a.best, a.place, a.got, a.t > 0 ? a.q + 1 : 0, a.hit.reduce((s, h, j) => s + (h === 1 && w.ev5 === 1 ? 1 << j : 0), 0)]), pts: w.pts.slice(), ev: w.ev.slice(-9) }),
};
