// The fight itself, sixty steps a second, the same everywhere. No DOM. Up is less y, as on a screen; a fighter's place is between its feet.
// Being hit adds wobble, and the more you wobble the further the next one sends you. Go over the edge of the picture and you are out, until your next life.
import { arena, shift, OUT, TRAIN, type Arena } from './arena';
import { MOVES, TRICK_WAIT, WHO, type Move, type Who } from './cast';
import { pressed, type PadMsg } from '../party/pad';

export const DT = 1 / 60;
export const BTN = { jump: 0, hit: 1, trick: 2, guard: 3 };
export type Thing = '' | 'cane' | 'cracker';
export interface Fighter {
  rid: string; who: number; side: number; x: number; y: number; vx: number; vy: number; face: number;
  wob: number; lives: number; /** slab underfoot, or -1 */ on: number; move: string; /** seconds into it */ mt: number; /** already hit by it */ got: string[]; /** winding up: how long, and which way */ wind: number; aim: string;
  stun: number; inv: number; /** frozen for a moment by a hit */ stop: number; jumps: number; leapt: boolean; tired: number; /** Trick has to rest */ rest: number;
  guard: number; guarding: boolean; dizzy: number; dodge: number; dodged: boolean; hang: number; hangSide: number; hangT: number; drop: number;
  has: Thing; uses: number; /** 0 in play; else seconds until back */ back: number; /** out of lives: a robin with snowballs */ bird: boolean; reload: number; place: number;
  kos: number; falls: number; dealt: number; by: string; byT: number; help: boolean;
  /** leaning down on something thin */ sink: number; x0: number; y0: number; b: number; n: number[]; /** seconds since each was pressed */ since: number[]; seen: boolean;
}
export type ShotKind = 'yarn' | 'flame' | 'needle' | 'snow' | 'cracker';
export interface Shot { k: ShotKind; by: string; side: number; x: number; y: number; vx: number; vy: number; t: number; got: string[] }
export interface Gift { k: 'pie' | 'cane' | 'cracker'; x: number; y: number; vy: number; t: number }
/** something to see or hear. a and b: whose places in the list, or -1. z: how big */
export interface Event { n: number; k: string; x: number; y: number; a: number; b: number; z: number }
export interface World { arena: string; t: number; /** seconds left */ left: number; sudden: boolean; f: Fighter[]; shots: Shot[]; gifts: Gift[]; ev: Event[]; evn: number; tip: number; vtip: number; next: number; done: boolean; items: boolean; teams: boolean; rnd: number }

const G = 2500, FALL = 860, AIR = 2300, LAND = 5200;
const who = (f: Fighter) => WHO[f.who];
function rnd(w: World) { w.rnd = (w.rnd * 16807) % 2147483647; return w.rnd / 2147483647; }
function ev(w: World, k: string, x: number, y: number, a = -1, b = -1, z = 1) { w.ev.push({ n: ++w.evn, k, x: Math.round(x), y: Math.round(y), a, b, z: Math.round(z * 100) / 100 }); if (w.ev.length > 14) w.ev.shift(); }
const idx = (w: World, rid: string) => w.f.findIndex(f => f.rid === rid);
/** still in the fight */
export const playing = (f: Fighter) => !f.bird && f.lives > 0;
const foes = (w: World, a: Fighter, b: Fighter) => a !== b && (!w.teams || a.side !== b.side);

export function newFighter(rid: string, whoI: number, side: number, lives: number, help: boolean): Fighter {
  return { rid, who: whoI, side, x: 0, y: 0, vx: 0, vy: 0, face: 1, wob: 0, lives, on: -1, move: '', mt: 0, got: [], wind: 0, aim: '', stun: 0, inv: 0, stop: 0, jumps: 0, leapt: false, tired: 0, rest: 0, guard: 100, guarding: false, dizzy: 0, dodge: 0, dodged: false, hang: -1, hangSide: 0, hangT: 0, drop: 0, has: '', uses: 0, back: 0, bird: false, reload: 0, place: 0, kos: 0, falls: 0, dealt: 0, by: '', byT: 0, help, sink: 0, x0: 0, y0: 0, b: 0, n: [0, 0, 0, 0], since: [9, 9, 9, 9], seen: false };
}
export function newWorld(id: string, fs: Fighter[], secs: number, items: boolean, teams: boolean, seed: number): World {
  const a = arena(id), w: World = { arena: id, t: 0, left: secs, sudden: false, f: fs, shots: [], gifts: [], ev: [], evn: 0, tip: 0, vtip: 0, next: 7, done: false, items, teams, rnd: (seed % 2147483646) + 1 };
  fs.forEach((f, i) => { const p = a.in[i % a.in.length]; f.x = p[0]; f.y = p[1]; f.face = f.x < 960 ? 1 : -1; }); return w;
}
/** what a pad says. The first message only tells us where its counters stand */
export function hear(f: Fighter, m: PadMsg) { f.x0 = m.x; f.y0 = m.y; m.n.forEach((n, i) => { if (f.seen && pressed(n, f.n[i])) f.since[i] = 0; f.n[i] = n; }); f.b = m.b; f.seen = true; }
export function letGo(f: Fighter) { f.x0 = f.y0 = f.b = 0; f.seen = false; }
/** the computers press buttons too */
export function tap(f: Fighter, i: number, hold = false) { f.since[i] = 0; f.b = hold ? f.b | (1 << i) : f.b & ~(1 << i); }
const held = (f: Fighter, i: number) => !!(f.b & (1 << i));
/** pressed within the last eighth of a second, and not used yet */
function took(f: Fighter, i: number) { if (f.since[i] < 0.13) { f.since[i] = 9; return true; } return false; }

export function slabs(w: World, a: Arena = arena(w.arena)) { return a.slabs.map((s, i) => { const d = shift(a, i, w.t, w.tip); return { x: s.x + d[0], y: s.y + d[1], w: s.w, h: s.h }; }); }

/** how fast a hit sends someone */
export const speedOf = (m: Move, wob: number, power: number, heavy: number) => ((m.base + m.grow * 1.75 * wob) * (0.7 + power * 0.3)) / (0.6 + heavy * 0.4);
function strike(w: World, by: Fighter | null, f: Fighter, m: Move, dir: number, x: number, y: number, k = 1) {
  if (f.inv > 0 || f.dodge > 0 || f.back > 0 || !playing(f)) return false;
  const bi = by ? idx(w, by.rid) : -1, fi = w.f.indexOf(f), p = by ? who(by).power : 1;
  if (f.guarding) { f.guard -= m.dmg * k * 2.6; f.vx += dir * 160; ev(w, 'block', x, y, bi, fi, m.dmg / 10); if (by) by.stop = Math.max(by.stop, 0.05); if (f.guard <= 0) { f.guard = 0; f.guarding = false; f.dizzy = 2.1; f.vy = -420; f.on = -1; ev(w, 'break', f.x, f.y - 60, bi, fi, 1.5); } return true; }
  const dmg = m.dmg * k * (0.75 + p * 0.25); f.wob = Math.min(250, f.wob + dmg); if (by) { by.dealt += dmg; f.by = by.rid; f.byT = 5; }
  // a big biter doesn't flinch while biting
  if (f.move === 'crunch' && f.mt < 0.5 && f.wob < 120) { ev(w, 'hit', x, y, bi, fi, 0.5); return true; }
  let v = speedOf(m, w.sudden ? Math.max(f.wob, 130) : f.wob, p, who(f).heavy) * Math.sqrt(k); if (f.help) v *= 0.82; v = Math.min(v, 2700);
  const a = (m.ang * Math.PI) / 180; f.vx = Math.cos(a) * v * dir; f.vy = -Math.sin(a) * v; if (m.ang < 0 && f.on >= 0) f.vy = -Math.abs(f.vy) * 0.7;
  // leaning on the stick bends the flight a little
  f.vx += f.x0 * v * 0.1; f.vy -= f.y0 * v * 0.08;
  if (f.vy < -40) { f.on = -1; } f.stun = Math.max(0.13, Math.min(1.05, v / 1900)); f.move = ''; f.wind = 0; f.hang = -1; f.dizzy = 0; f.tired = 0;
  const z = Math.min(2.4, v / 700), stop = Math.min(0.15, 0.03 + z * 0.045); f.stop = stop; if (by) by.stop = Math.max(by.stop, stop * 0.8);
  if (f.has && z > 1.2 && rnd(w) < 0.5) { f.has = ''; } ev(w, 'hit', x, y, bi, fi, z); return true;
}
function doMove(w: World, f: Fighter, k: string) {
  f.move = k; f.mt = 0; f.got = []; f.wind = 0; ev(w, 'swing', f.x, f.y - 50, w.f.indexOf(f), -1, k.slice(0, 3) === 'big' || k === 'cane' ? 1.6 : MOVES[k].dmg / 8);
}
/** the slower ones take longer over everything */
const pace = (f: Fighter) => who(f).slow;

function knockedOut(w: World, f: Fighter) {
  const i = w.f.indexOf(f), by = f.byT > 0 ? w.f.find(q => q.rid === f.by) : undefined; if (by && by !== f) by.kos++;
  ev(w, 'out', Math.max(40, Math.min(1880, f.x)), Math.max(40, Math.min(1040, f.y)), by ? w.f.indexOf(by) : -1, i, 2); f.falls++; f.lives--;
  Object.assign(f, { wob: 0, vx: 0, vy: 0, move: '', wind: 0, stun: 0, stop: 0, hang: -1, has: '', guard: 100, guarding: false, dizzy: 0, dodge: 0, tired: 0, by: '', byT: 0, on: -1, leapt: false, jumps: 0 });
  if (f.lives > 0) { f.back = 1.5; f.x = -999; f.y = -999; } else { f.place = 1 + w.f.filter(playing).length; f.bird = true; f.x = 960; f.y = 150; f.reload = 2; }
}
/** drift from one speed to another by at most so much */
const to = (v: number, want: number, by: number) => (v < want ? Math.min(want, v + by) : Math.max(want, v - by));

function fighter(w: World, f: Fighter, S: ReturnType<typeof slabs>, was: ReturnType<typeof slabs>) {
  const W = who(f), i = w.f.indexOf(f); for (let b = 0; b < 4; b++) f.since[b] += DT;
  if (f.bird) { // still in the room: flies about up there and drops snow on whoever it likes
    f.vx = to(f.vx, f.x0 * 620, 3000 * DT); f.vy = to(f.vy, -f.y0 * 260, 2000 * DT); f.x = Math.max(60, Math.min(1860, f.x + f.vx * DT)); f.y = Math.max(90, Math.min(330, f.y + f.vy * DT)); if (Math.abs(f.vx) > 40) f.face = Math.sign(f.vx);
    f.reload = Math.max(0, f.reload - DT); const go = took(f, BTN.hit) || took(f, BTN.trick); if (go && !f.reload && !w.sudden) { f.reload = 2.6; w.shots.push({ k: 'snow', by: f.rid, side: f.side, x: f.x, y: f.y + 24, vx: f.vx * 0.5, vy: 60, t: 0, got: [] }); ev(w, 'throw', f.x, f.y, i); } return;
  }
  if (f.lives <= 0) return;
  if (f.back > 0) { f.back -= DT; if (f.back <= 0) { f.back = 0; const a = arena(w.arena), spots = a.in.slice().sort((p, q) => near(w, q[0], q[1]) - near(w, p[0], p[1])); const p = w.arena === 'train' ? spots.find(q => q[0] < 730 || q[0] > 1180)! : spots[0]; f.x = p[0]; f.y = p[1] - 260; f.vy = 0; f.inv = 2.2; f.face = f.x < 960 ? 1 : -1; ev(w, 'back', f.x, f.y, i); } return; }
  if (f.stop > 0) { f.stop -= DT; return; }
  for (const k of ['inv', 'byT', 'rest', 'drop'] as const) f[k] = Math.max(0, f[k] - DT);
  const X = Math.abs(f.x0) < 0.2 ? 0 : f.x0, Y = f.y0;

  // ---- hanging on the edge ----
  if (f.hang >= 0) {
    const s = S[f.hang]; f.x = f.hangSide < 0 ? s.x - W.hw * 0.7 : s.x + s.w + W.hw * 0.7; f.y = s.y + W.h * 0.75; f.vx = f.vy = 0; f.hangT += DT; f.face = -f.hangSide;
    if (took(f, BTN.jump)) { f.hang = -1; f.vy = -W.jump * 1.02; f.vx = -f.hangSide * 180; f.inv = Math.max(f.inv, 0.25); f.jumps = 0; ev(w, 'jump', f.x, f.y, i); }
    else if (Y > 0.6 || X * -f.hangSide > 0.6 || took(f, BTN.hit) || took(f, BTN.guard)) { if (f.hangT > 0.16) { f.x = f.hangSide < 0 ? s.x + W.hw : s.x + s.w - W.hw; f.y = s.y; f.on = f.hang; f.hang = -1; f.inv = Math.max(f.inv, 0.3); f.jumps = 0; } }
    else if (Y < -0.6 || f.hangT > 3) { f.hang = -1; f.drop = 0.45; } if (f.hang >= 0) return;
  }
  // ---- what the player wants ----
  const down = f.on >= 0; if (down) { f.jumps = 0; f.leapt = false; f.dodged = false; }
  f.guard = Math.min(100, f.guard + (f.guarding ? -13 : 11) * DT);
  if (f.stun > 0) { f.stun -= DT; f.guarding = false; } else if (f.dizzy > 0) { f.dizzy -= DT; f.guarding = false; } else if (f.dodge > 0) { f.dodge -= DT; if (f.dodge <= 0) f.vx *= 0.3; } else if (f.move) moving(w, f, i);
  else {
    if (X && !f.wind) f.face = Math.sign(X);
    if (!f.wind && took(f, BTN.jump) && !(f.tired > 0)) { f.guarding = false; if (down) { if (Y < -0.6 && !S[f.on].h) { f.drop = 0.22; f.on = -1; f.y += 4; } else { f.vy = -W.jump; f.on = -1; ev(w, 'jump', f.x, f.y, i); } } else if (f.jumps < 1) { f.jumps++; f.vy = -W.jump * 0.93; f.vx = X * W.run; ev(w, 'hop', f.x, f.y, i); } }
    else if (f.tired > 0) { /* used up: only steering until the ground */ }
    else if (took(f, BTN.trick)) { f.guarding = false; f.wind = 0; if (Y > 0.45) { if (!f.leapt) { f.leapt = true; doMove(w, f, 'leap'); } } else if (!f.rest) { f.rest = TRICK_WAIT; doMove(w, f, W.trick); } }
    else if (f.on >= 0 && held(f, BTN.guard) && f.guard > 4) { if (took(f, BTN.guard) && Math.abs(X) > 0.5) roll(w, f, Math.sign(X), i); else { if (X && f.guarding && f.since[BTN.guard] > 0.05 && Math.abs(X) > 0.9 && f.since[BTN.guard] < 0.3) roll(w, f, Math.sign(X), i); else f.guarding = true; } }
    else if (!down && took(f, BTN.guard) && !f.dodged) { f.dodged = true; f.dodge = 0.36; f.inv = Math.max(f.inv, 0.3); f.vx = X * 520; f.vy = -Y * 420; ev(w, 'dodge', f.x, f.y - 40, i); }
    else {
      f.guarding = false;
      if (f.wind > 0) { f.wind += DT; if (!held(f, BTN.hit) || f.wind > 1.1) { const big = f.wind > 0.22, k = f.aim; if (f.has === 'cane' && k !== 'up' && k !== 'down') { doMove(w, f, 'cane'); if (--f.uses <= 0) f.has = ''; } else doMove(w, f, big ? 'big' + (k === 'jab' ? 'side' : k) : k); } }
      else if (took(f, BTN.hit)) {
        f.aim = Y > 0.5 ? 'up' : Y < -0.5 ? 'down' : Math.abs(X) > 0.4 ? 'side' : 'jab';
        if (f.has === 'cracker') { f.has = ''; w.shots.push({ k: 'cracker', by: f.rid, side: f.side, x: f.x + f.face * 40, y: f.y - 66, vx: f.face * (Y > 0.5 ? 240 : 760), vy: Y > 0.5 ? -900 : -320, t: 0, got: [] }); ev(w, 'throw', f.x, f.y - 60, i); }
        else if (down) f.wind = DT; else doMove(w, f, f.aim === 'down' ? 'stamp' : f.aim);
      }
    }
  }
  // ---- how it moves ----
  const busy = f.stun > 0 || f.dizzy > 0 || !!f.move || f.guarding || f.wind > 0;
  if (f.on >= 0) { const s = S[f.on], o = was[f.on]; f.x += s.x - o.x; f.y = s.y; f.vy = 0; if (f.dodge <= 0) f.vx = to(f.vx, busy ? 0 : X * W.run, (f.stun > 0 ? 1500 : busy ? 2600 : LAND) * DT); }
  else {
    const g = f.stun > 0 ? G * 0.62 : f.move === 'leap' && f.mt < 0.3 ? 0 : W.id === 'pom' && f.vy > 0 && held(f, BTN.jump) ? G * 0.42 : G;
    if (f.dodge <= 0) { f.vy += g * DT; const top = Y < -0.7 && f.stun <= 0 ? FALL * 1.45 : W.id === 'pom' && held(f, BTN.jump) ? FALL * 0.42 : FALL; if (f.vy > top && f.stun <= 0) f.vy = to(f.vy, top, 5000 * DT); }
    if (f.stun > 0) { f.vx = to(f.vx, 0, 620 * DT); } else if (f.dizzy <= 0 && f.dodge <= 0 && f.move !== 'zip') f.vx = Math.abs(f.vx) > W.run && Math.sign(f.vx) === Math.sign(X || f.vx) ? to(f.vx, X * W.run, 500 * DT) : to(f.vx, X * W.run * (f.tired > 0 ? 0.75 : 0.95), (X ? AIR : 700) * DT);
  }
  land(w, f, S, was, W, i);
  if (f.x < OUT.l || f.x > OUT.r || f.y > OUT.b || (f.y < OUT.t && f.stun > 0)) { knockedOut(w, f); return; }
  // a little help: the leap home comes by itself
  if (f.help && f.on < 0 && f.hang < 0 && f.stun <= 0 && !f.move && f.vy > 200 && !f.leapt && !f.tired && f.y > 860 && !S.some(s => s.y > f.y - 10 && f.x > s.x && f.x < s.x + s.w)) { const s = closest(S, f.x); f.x0 = Math.sign(s.x + s.w / 2 - f.x); f.leapt = true; doMove(w, f, 'leap'); }
}
function roll(w: World, f: Fighter, d: number, i: number) { f.guarding = false; f.dodge = 0.34; f.inv = Math.max(f.inv, 0.28); f.vx = d * 760; f.face = -d; f.guard = Math.max(0, f.guard - 8); ev(w, 'dodge', f.x, f.y - 40, i); }
const closest = (S: { x: number; y: number; w: number; h: number }[], x: number) => S.filter(s => s.h).sort((a, b) => Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x))[0];
const near = (w: World, x: number, y: number) => Math.min(9999, ...w.f.filter(q => playing(q) && q.back <= 0).map(q => Math.hypot(q.x - x, q.y - y)));

/** part way through a hit or a trick */
function moving(w: World, f: Fighter, i: number) {
  const m = MOVES[f.move], q = pace(f), W = who(f), t0 = f.mt; f.mt += DT; const s = m.start * q, l = s + m.live, e = l + m.end * q, k = f.move, X = f.x0;
  const now = (t: number) => t0 < t && f.mt >= t;
  if (k === 'leap') { if (now(s)) { f.vy = -1130; f.on = -1; ev(w, 'leap', f.x, f.y, i); } if (f.mt > s && f.mt < l) { f.vy = to(f.vy, -520, 1500 * DT); f.vx = to(f.vx, X * W.run * 0.95, 4200 * DT); if (X) f.face = Math.sign(X); } }
  else if (m.push && now(s)) { f.vx = f.face * m.push[0]; if (k === 'zip') f.vy = 0; }
  if (k === 'roll' && f.mt > s && f.mt < l) { f.vx = f.face * 780; if (f.on < 0) f.vy = Math.min(f.vy, 420); } if (k === 'zip' && f.mt > s && f.mt < l) { f.vx = f.face * 1500; f.vy = 0; } if (k === 'zip' && now(l)) f.vx *= 0.25;
  if (now(s)) { const shot = (sk: ShotKind, vx: number, vy: number, y = 56) => w.shots.push({ k: sk, by: f.rid, side: f.side, x: f.x + f.face * 34, y: f.y - y, vx: f.face * vx, vy, t: 0, got: [] });
    if (k === 'yarn') shot('yarn', 520, -420); if (k === 'flame') shot('flame', 900, 0, 72); if (k === 'spikes') { shot('needle', 760, -90); shot('needle', 660, -330, 66); shot('needle', 520, -560, 76); } if (k === 'ring') ev(w, 'ring', f.x, f.y - 50, i); if (k === 'steam') ev(w, 'steam', f.x, f.y - 60, i); }
  if (m.live && f.mt > s && f.mt < l) {
    if (k === 'steam') { const n = Math.floor((f.mt - s) / 0.1); if (n !== Math.floor((t0 - s) / 0.1)) f.got = []; }
    const bx = f.x + f.face * m.box[0] * W.reach, by = f.y - m.box[1] * (0.6 + W.h / 240), bw = m.box[2] * W.reach, bh = m.box[3];
    for (const o of w.f) { if (!foes(w, f, o) || !playing(o) || o.back > 0 || f.got.includes(o.rid)) continue; const O = who(o); if (Math.abs(o.x - bx) > bw / 2 + O.hw || Math.abs(o.y - O.h / 2 - by) > bh / 2 + O.h / 2) continue; const dir = m.both ? Math.sign(o.x - f.x) || f.face : k === 'roll' || k === 'zip' ? Math.sign(f.vx) || f.face : f.face; if (strike(w, f, o, m, dir, (o.x + bx) / 2, (o.y - O.h / 2 + by) / 2)) { f.got.push(o.rid); if (k === 'stamp') f.vy = -520; } }
  }
  if (f.mt >= e) { f.move = ''; if (k === 'leap' && f.on < 0) f.tired = 99; }
}

/** the ground, walls and edges */
function land(w: World, f: Fighter, S: ReturnType<typeof slabs>, was: ReturnType<typeof slabs>, W: Who, i: number) {
  if (f.on >= 0) { f.x += f.vx * DT; const s = S[f.on]; if (f.x < s.x - 14 || f.x > s.x + s.w + 14) { // don't slide off while guarding or winding up
      if ((f.guarding || f.wind > 0 || f.move) && f.stun <= 0) { f.x = Math.max(s.x - 10, Math.min(s.x + s.w + 10, f.x)); f.vx = 0; } else { f.on = -1; f.jumps = 0; } }
    if (f.on >= 0 && f.y0 < -0.8 && !s.h && f.since[BTN.guard] > 0.3 && !f.move && !f.wind && f.stun <= 0 && f.x0 === 0) { f.sink += DT; if (f.sink > 0.18) { f.sink = 0; f.on = -1; f.drop = 0.22; f.y += 4; } } else f.sink = 0; return; }
  const y0 = f.y, x0 = f.x; f.x += f.vx * DT; f.y += f.vy * DT;
  for (let n = 0; n < S.length; n++) { const s = S[n], o = was[n], over = f.x > s.x - 12 && f.x < s.x + s.w + 12;
    if (over && f.vy >= 0 && y0 <= o.y + 6 && f.y >= s.y && (s.h || f.drop <= 0)) {
      if (f.stun > 0.1 && f.vy > 700) { f.y = s.y - 1; f.vy *= -0.55; f.vx *= 0.8; ev(w, 'thud', f.x, s.y, i, -1, 1); return; }
      const v = f.vy; f.y = s.y; f.vy = 0; f.on = n; f.jumps = 0; f.tired = 0; f.leapt = false; f.stun = Math.min(f.stun, 0.12); if (f.move === 'stamp' || f.move === 'up' || f.move === 'side' || f.move === 'jab' || f.move === 'leap') { f.move = ''; } if (v > 500) ev(w, 'land', f.x, s.y, i, -1, v / 900); return; }
    if (!s.h) continue; const top = f.y - W.h; if (f.y <= s.y + 8 || top >= s.y + s.h || f.x + W.hw * 0.7 <= s.x || f.x - W.hw * 0.7 >= s.x + s.w) continue;
    // against the side, or a bump on the head
    if (x0 + W.hw * 0.7 <= s.x + 16 || x0 - W.hw * 0.7 >= s.x + s.w - 16) { const L = x0 < s.x + s.w / 2; f.x = L ? s.x - W.hw * 0.7 : s.x + s.w + W.hw * 0.7; if (f.stun > 0.1 && Math.abs(f.vx) > 500) { f.vx *= -0.6; ev(w, 'thud', f.x, f.y - 50, i); } else f.vx = 0; }
    else if (f.vy < 0) { f.y = s.y + s.h + W.h; f.vy = 60; }
    else { const L = f.x < s.x + s.w / 2; f.x = L ? s.x - W.hw * 0.7 : s.x + s.w + W.hw * 0.7; }
  }
  // catch the edge on the way down
  if (f.vy > 0 && f.stun <= 0 && f.drop <= 0 && f.dodge <= 0 && (!f.move || f.move === 'leap')) for (let n = 0; n < S.length; n++) { const s = S[n]; if (!s.h || s.y > 1000) continue; const top = f.y - W.h; if (top < s.y - 34 || top > s.y + 46) continue; const L = Math.abs(f.x - s.x), R = Math.abs(f.x - s.x - s.w), side = f.x <= s.x + 8 && L < 62 ? -1 : f.x >= s.x + s.w - 8 && R < 62 ? 1 : 0; if (!side || f.x0 * side > 0.5 || w.f.some(q => q !== f && q.hang === n && q.hangSide === side)) continue; Object.assign(f, { hang: n, hangSide: side, hangT: 0, move: '', wind: 0, tired: 0, leapt: false, jumps: 0, dodged: false, vx: 0, vy: 0 }); f.inv = Math.max(f.inv, 0.35); ev(w, 'grab', f.x, s.y, i); return; }
}

const SHOT: Record<ShotKind, { m: Move; r: number; life: number; g: number }> = { yarn: { m: MOVES.yarn, r: 30, life: 2.4, g: 1500 }, flame: { m: MOVES.flame, r: 24, life: 0.95, g: 0 }, needle: { m: MOVES.spikes, r: 18, life: 0.7, g: 900 }, snow: { m: { ...MOVES.flame, dmg: 5, base: 260, grow: 2.2, ang: 30 }, r: 26, life: 3, g: 1500 }, cracker: { m: { ...MOVES.bigside, dmg: 18, base: 460, grow: 9.4, ang: 52 }, r: 24, life: 2.2, g: 1500 } };
function shots(w: World, S: ReturnType<typeof slabs>) {
  w.shots = w.shots.filter(s => {
    const k = SHOT[s.k]; s.t += DT; s.vy += k.g * DT; const y0 = s.y; s.x += s.vx * DT; s.y += s.vy * DT; const by = w.f.find(f => f.rid === s.by) || null; let end = s.t > k.life || s.y > OUT.b || s.x < OUT.l || s.x > OUT.r;
    for (const b of S) if (s.x > b.x && s.x < b.x + b.w && s.vy > 0 && y0 + k.r <= b.y + 10 && s.y + k.r >= b.y) { if (s.k === 'yarn') { s.y = b.y - k.r; s.vy *= -0.62; } else if (k.g) end = true; } else if (b.h && s.x > b.x && s.x < b.x + b.w && s.y > b.y && s.y < b.y + b.h) end = true;
    const hit = (f: Fighter, r: number) => { const W = who(f); return playing(f) && f.back <= 0 && Math.abs(f.x - s.x) < r + W.hw && Math.abs(f.y - W.h / 2 - s.y) < r + W.h / 2; };
    for (const f of w.f) { if (f.rid === s.by || (w.teams && f.side === s.side) || s.got.includes(f.rid) || !hit(f, k.r)) continue; if (f.inv > 0 || f.dodge > 0) continue; if (s.k !== 'cracker') strike(w, by, f, k.m, Math.sign(s.vx) || 1, s.x, s.y); s.got.push(f.rid); end = true; break; }
    if (end && s.k === 'cracker') { ev(w, 'bang', s.x, s.y, by ? w.f.indexOf(by) : -1, -1, 2); for (const f of w.f) if ((f.rid === s.by || !w.teams || f.side !== s.side) && hit(f, 105)) strike(w, f.rid === s.by ? null : by, f, k.m, Math.sign(f.x - s.x) || 1, (f.x + s.x) / 2, (f.y - 50 + s.y) / 2); } else if (end && s.y < 1100) ev(w, 'puff', s.x, s.y, -1, -1, s.k === 'snow' ? 1 : 0.6); return !end;
  });
}
function gifts(w: World, S: ReturnType<typeof slabs>) {
  if (w.items && w.t > w.next && w.gifts.length < 3 && !w.sudden) { w.next = w.t + 6 + rnd(w) * 5; const L = S.filter(s => s.y < 1000), s = L[Math.floor(rnd(w) * L.length)], r = rnd(w); w.gifts.push({ k: r < 0.3 ? 'pie' : r < 0.65 ? 'cane' : 'cracker', x: s.x + 50 + rnd(w) * (s.w - 100), y: -40, vy: 0, t: 0 }); }
  w.gifts = w.gifts.filter(g => {
    g.t += DT; const y0 = g.y; g.vy = Math.min(340, g.vy + 700 * DT); g.y += g.vy * DT; for (const s of S) if (g.x > s.x && g.x < s.x + s.w && y0 <= s.y + 12 && g.y >= s.y) { g.y = s.y; g.vy = 0; break; }
    for (const f of w.f) { if (!playing(f) || f.back > 0 || f.stun > 0 || Math.abs(f.x - g.x) > 56 || Math.abs(f.y - g.y) > 86) continue; if (g.k !== 'pie' && f.has) continue; if (g.k === 'pie') f.wob = Math.max(0, f.wob - 35); else { f.has = g.k; f.uses = 5; } ev(w, g.k === 'pie' ? 'eat' : 'pick', g.x, g.y - 20, w.f.indexOf(f)); return false; }
    return g.t < 16 && g.y < OUT.b;
  });
}

/** one sixtieth of a second */
export function step(w: World) {
  if (w.done) return; const a = arena(w.arena), was = slabs(w, a); w.t += DT; w.left -= DT;
  if (a.id === 'scales') { const on = (i: number) => w.f.reduce((s, f) => s + (f.on === i && playing(f) ? who(f).heavy : 0), 0), want = Math.max(-150, Math.min(150, (on(1) - on(2)) * 75)); w.vtip += ((want - w.tip) * 14 - w.vtip * 5) * DT; w.tip += w.vtip * DT; }
  if (a.id === 'train') { const k = w.t % TRAIN.every, o = (w.t - DT) % TRAIN.every; if (k >= TRAIN.shake && o < TRAIN.shake) ev(w, 'whistle', 955, 760); if (k >= TRAIN.fall && o < TRAIN.fall) ev(w, 'uncouple', 955, 800); }
  const S = slabs(w, a); for (const f of w.f) fighter(w, f, S, was); shots(w, S); gifts(w, S);
  // nobody stands inside anybody else
  for (let i = 0; i < w.f.length; i++) for (let j = i + 1; j < w.f.length; j++) { const p = w.f[i], q = w.f[j]; if (p.on < 0 || p.on !== q.on || p.dodge > 0 || q.dodge > 0) continue; const d = q.x - p.x, m = 52; if (Math.abs(d) < m) { const k = (m - Math.abs(d)) * 4 * DT * (d < 0 ? -1 : 1 ); p.x -= k; q.x += k; } }
  const sides = new Set(w.f.filter(playing).map(f => (w.teams ? 's' + f.side : f.rid))); if (sides.size <= 1) { w.done = true; return; }
  if (w.left <= 0 && !w.sudden) { // time: most lives wins; if that is a tie, those who tie fight on, and the next good hit settles it
    const score = new Map<string, number>(); w.f.forEach(f => { const k = w.teams ? 's' + f.side : f.rid; score.set(k, (score.get(k) || 0) + (playing(f) ? f.lives : 0)); }); const top = Math.max(...score.values());
    const drop = w.f.filter(f => playing(f) && score.get(w.teams ? 's' + f.side : f.rid)! < top).sort((p, q) => p.lives - q.lives || q.wob - p.wob); for (const f of drop) { f.place = w.f.filter(playing).length; f.lives = 0; f.bird = true; f.x = 960; f.y = 150; }
    if ([...score.values()].filter(x => x === top).length > 1) { w.sudden = true; w.left = 25; w.f.filter(playing).forEach(f => { f.lives = 1; }); ev(w, 'sudden', 960, 400); } else w.done = true;
  } else if (w.sudden && w.left <= 0) { // still nobody: whoever wobbles least
    const l = w.f.filter(playing).sort((p, q) => p.wob - q.wob), keep = l[0]; for (const f of l.slice(1).reverse()) if (!w.teams || f.side !== keep.side) { f.place = w.f.filter(playing).length; f.lives = 0; f.bird = true; } w.done = true;
  }
}
