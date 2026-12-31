// One runner, moved on by one sixtieth of a second. No DOM and no chance, so the TV, a phone with no TV and the tests all get the same run from the same presses.
// Everybody runs in a world of their own (their own bells, beasts and Baroness), laid over everybody else's: nobody has to wait, and very little has to be sent.
// Speeds are in dots a step, sixty steps a second. x, y is the middle of a ball R across the ground.
import { CELL, along, cellOf, wrapA, type Thing, type Zone } from './track';

export const R = 38, DT = 1 / 60;
/** the feel of it: change it here */
export const FEEL = { run: 18.5, acc: 0.17, brake: 1.5, slope: 0.36, climb: 0.19, rollDown: 0.92, rollUp: 0.24, rollRub: 0.07, most: 46, jump: 20.5, low: 9, grav: 0.68, air: 0.32, fall: 40, hold: 7, dash0: 23, dash1: 37 };
export type Trick = 'dart' | 'bounce' | 'glide' | 'twirl';
export interface Input { /** -1, 0 or 1 */ x: number; j: boolean; r: boolean; /** presses so far */ jn: number; rn: number }
export interface Runner {
  x: number; y: number; vx: number; vy: number; /** speed along the ground */ g: number; /** track under foot, -1 in the air */ tr: number; s: number; a: number; f: 1 | -1;
  ball: boolean; /** winding up a dash, 0 to 1; -1 when not */ wind: number; lock: number; hurt: number; inv: number; up: boolean; /** the trick in the air: 0 still to use, 1 used, 2 going on */ tk: number; /** in a cannon since, in steps */ gun: number; gi: number; /** steps until put back down after a fall */ lost: number; keep: number;
  bells: number; gold: number; hits: number; shield: boolean; shoes: number; magnet: number; slow: number; /** taken, broken or beaten: which thing, and at which step */ got: Record<number, number>; sp: number;
  jn: number; rn: number; /** the Baroness: hits still to land, when the last was, when it began (steps) */ hp: number; hitAt: number; boss: number; /** finished, in steps */ fin: number; still: number;
}
export type News = 'jump' | 'roll' | 'wind' | 'dash' | 'land' | 'bell' | 'gold' | 'spring' | 'pad' | 'bump' | 'gun' | 'shot' | 'smash' | 'crate' | 'gift' | 'hurt' | 'spill' | 'shield' | 'dart' | 'bounce' | 'glide' | 'twirl' | 'lost' | 'back' | 'fin' | 'boss' | 'bosshit' | 'bossdown' | 'skid' | 'loop';
export interface World { say(k: News, x: number, y: number, n: number): void; /** a gust was found: the others get it */ gust(): void }

export function runner(z: Zone, i = 0): Runner {
  const x = z.start[0] + 60 + i * 0; return { x, y: z.start[1] - R, vx: 0, vy: 0, g: 0, tr: 0, s: 0, a: 0, f: 1, ball: false, wind: -1, lock: 0, hurt: 0, inv: 0, up: false, tk: 0, gun: 0, gi: -1, lost: 0, keep: 0, bells: 0, gold: 0, hits: 0, shield: false, shoes: 0, magnet: 0, slow: 0, got: {}, sp: 0, jn: 0, rn: 0, hp: HP, hitAt: -99, boss: 0, fin: 0, still: 0 };
}
export const HP = 4;
/** things that come and go by the clock. n: steps since the start */
export function whereIs(t: Thing, n: number): { x: number; y: number } {
  const s = n * DT; if (t.k === 'walk') return { x: t.x + Math.sin(s * 0.9 + t.q) * t.p, y: t.y }; if (t.k === 'fly') return { x: t.x + Math.sin(s * 1.3 + t.q) * t.p, y: t.y + Math.sin(s * 2.7 + t.q) * 40 }; return t;
}
/** which way a walker is going */
export const heading = (t: Thing, n: number) => (Math.cos(n * DT * (t.k === 'fly' ? 1.3 : 0.9) + t.q) >= 0 ? 1 : -1);
/** how far out the spikes are, 0 to 1 */
export const spikes = (t: Thing, n: number) => { if (!t.q) return 1; const k = ((n * DT) / t.q + ((t.x / 700) % 1)) % 1; return k < 0.45 ? 0 : k < 0.55 ? (k - 0.45) * 10 : k < 0.92 ? 1 : (1 - k) * 12.5; };
/** the Baroness's flying mangle, and the pins it drops */
export function mangle(z: Zone, r: Runner, n: number) { const s = (n - r.boss) * DT, low = Math.max(0, Math.sin(s * 1.15 - 0.9)); return { x: z.boss + Math.sin(s * 0.95) * 620, y: z.bossY - 520 + low * 330 }; }
export function pins(z: Zone, r: Runner, n: number): { x: number; y: number }[] { const out: { x: number; y: number }[] = []; if (!r.boss || r.hp <= 0) return out; const every = 95, k = Math.floor((n - r.boss) / every); for (let i = Math.max(1, k - 1); i <= k; i++) { const at = r.boss + i * every, p = mangle(z, r, at), u = n - at, y = p.y + 60 + 0.24 * u * u; if (y < z.bossY) out.push({ x: p.x, y }); } return out; }
export const ARENA = 900;

const things: number[] = [];
export function step(z: Zone, r: Runner, i: Input, n: number, trick: Trick, help: boolean, w: World) {
  const jump = i.jn !== r.jn, roll = i.rn !== r.rn; r.jn = i.jn; r.rn = i.rn;
  if (r.inv > 0) r.inv--; if (r.shoes > 0) r.shoes--; if (r.magnet > 0) r.magnet--; if (r.slow > 0) r.slow--; if (r.lock > 0) r.lock--; if (r.hurt > 0) r.hurt--;
  if (r.lost) { if (--r.lost === 0) { const p = z.safe[r.sp]; Object.assign(r, { x: p[0], y: p[1] - R, vx: 0, vy: 0, g: 0, tr: -1, a: 0, ball: false, wind: -1, inv: 110, tk: 0, f: 1 }); w.say('back', r.x, r.y, 0); } return; }
  if (r.fin) { r.keep = Math.max(0, r.g - 0.35); i = { ...i, x: 0 }; r.g = r.keep; r.ball = false; }
  if (r.gun > 0) { const t = z.things[r.gi]; if (--r.gun === 0) { r.x = t.x + t.p * 2; r.y = t.y - 90 + t.q * 2; r.vx = t.p; r.vy = t.q; r.ball = true; r.tr = -1; r.lock = 26; r.tk = 0; r.f = t.p < 0 ? -1 : 1; w.say('shot', r.x, r.y, 0); } return; }
  const x0 = r.x, dir = r.lock > 0 || r.hurt > 0 || r.fin ? 0 : i.x, top = FEEL.run * (r.shoes ? 1.35 : 1) * (r.slow ? 0.55 : 1) * (help ? 1.06 : 1), acc = FEEL.acc * (r.shoes ? 2 : 1);
  if (dir && r.wind < 0) r.f = dir > 0 ? 1 : -1;
  if (r.tr >= 0) ground(z, r, i, dir, top, acc, jump, roll, w, n); else air(z, r, i, dir, top, jump, roll, trick, w);
  touch(z, r, n, w); if (r.boss && r.hp > 0) lady(z, r, n, w);
  for (let k = r.sp + 1; k < z.safe.length && z.safe[k][0] < r.x; k++) if (Math.abs(z.safe[k][1] - r.y) < 700) r.sp = k;
  const deep = z.pit.get(cellOf(r.x)); if (r.y > (deep === undefined ? 1e5 : deep) + 620 || r.y > 1e5) { r.lost = 50; r.tr = -1; r.vx = r.vy = 0; r.shield = false; r.hits++; spill(r, w, 10); w.say('lost', r.x, r.y, 0); return; }
  if (z.boss && !r.boss && !r.fin && r.x > z.boss - 300 && r.tr >= 0) { r.boss = n; w.say('boss', r.x, r.y, 0); }
  if (r.boss && r.hp > 0) { const a = z.boss - ARENA + R, b = z.boss + ARENA - R; if (r.x < a || r.x > b) { const x = r.x < a ? a : b; if (r.tr >= 0) { r.s += (x - r.x) * Math.cos(r.a); r.g = 0; } r.x = x; r.vx = 0; } if (n - r.boss > 60 * 50) { r.hp = 0; w.say('bossdown', r.x, r.y, 1); } }
  if (r.x < z.start[0] - 40) { if (r.tr >= 0) r.s += z.start[0] - 40 - r.x; r.x = z.start[0] - 40; r.g = Math.max(0, r.g); r.vx = Math.max(0, r.vx); }
  if (!r.fin && r.x > z.finish) { r.fin = n + 1 - (r.x - z.finish) / Math.max(1, r.x - x0); r.wind = -1; w.say('fin', r.x, r.y, 0); }
  r.still = Math.abs(r.x - x0) < 1 ? r.still + 1 : 0;
}

function stand(z: Zone, r: Runner) { const p = along(z.tracks[r.tr], r.s); r.a = p.a; r.x = p.x + Math.sin(p.a) * R; r.y = p.y - Math.cos(p.a) * R; }
/** leave the ground with the speed there was on it */
function off(r: Runner) { r.vx = Math.cos(r.a) * r.g; r.vy = Math.sin(r.a) * r.g; r.tr = -1; r.wind = -1; r.up = false; r.tk = 0; }

function ground(z: Zone, r: Runner, i: Input, dir: number, top: number, acc: number, jump: boolean, roll: boolean, w: World, n: number) {
  const t = z.tracks[r.tr], sin = Math.sin(r.a), F = FEEL, grip = z.ice ? 0.45 : 1; let edge = false;
  if (jump && !r.fin && !r.hurt) { // straight out from the ground, whatever way it leans
    off(r); r.vx += Math.sin(r.a) * F.jump; r.vy -= Math.cos(r.a) * F.jump; r.ball = true; r.up = true; r.a = 0; w.say('jump', r.x, r.y, 0); return;
  }
  if (r.wind >= 0) { r.g *= 0.8; if (i.r) r.wind = Math.min(1, r.wind + 0.022); else { r.g = r.f * (F.dash0 + (F.dash1 - F.dash0) * r.wind) * (r.slow ? 0.6 : 1); r.wind = -1; r.ball = true; w.say('dash', r.x, r.y, 0); } stand(z, r); return; }
  if (roll && !r.fin && !r.hurt) { if (Math.abs(r.g) < 3.5) { r.wind = 0; r.ball = true; w.say('wind', r.x, r.y, 0); return; } if (!r.ball) { r.ball = true; w.say('roll', r.x, r.y, 0); } }
  if (r.ball) { r.g += (Math.sign(r.g) === Math.sign(sin) ? F.rollDown : F.rollUp) * sin; r.g -= Math.sign(r.g) * Math.min(Math.abs(r.g), F.rollRub * grip + (dir && dir !== Math.sign(r.g) ? 0.4 : 0)); if (Math.abs(r.g) < 2.5) r.ball = false; }
  else {
    if (Math.abs(r.g) > 0.3 || Math.abs(sin) > 0.4) r.g += (r.g * sin < 0 ? F.climb : F.slope) * sin;
    if (dir) { if (r.g * dir < 0) { if (Math.abs(r.g) > 13 && n % 6 === 0) w.say('skid', r.x, r.y, 0); r.g += dir * F.brake * grip; if (r.g * dir > 0) r.g = dir; } else if (Math.abs(r.g) < top) r.g = dir * Math.min(top, Math.abs(r.g) + acc); else if (r.slow) r.g -= dir * 0.5; else r.g -= dir * 0.075; }
    else if (!r.lock) r.g -= Math.sign(r.g) * Math.min(Math.abs(r.g), 0.26 * grip);
  }
  r.g = Math.max(-F.most, Math.min(F.most, r.g));
  // along the line, minding walls and edges on the way
  let to = r.s + r.g; const right = r.g > 0, seg = along(t, r.s).i;
  if (right) { for (let k = seg; k < t.d.length && t.d[k] - R <= to; k++) if (t.sharp[k] === 1) { if (t.d[k] - R < r.s - 20) continue; to = Math.min(to, Math.max(r.s, t.d[k] - R)); r.g = 0; r.ball = false; break; } else if (t.sharp[k] === -1 && t.d[k] <= to && t.d[k] > r.s - 1) { to = t.d[k] - 0.01; edge = true; break; } if (to >= t.len) { to = t.len; edge = true; } }
  else if (r.g < 0) { for (let k = seg; k >= 0 && t.d[k] + R >= to; k--) if (t.sharp[k] === 1 && t.d[k] <= r.s) { if (t.d[k] + R > r.s + 20) continue; to = Math.max(to, Math.min(r.s, t.d[k] + R)); r.g = 0; r.ball = false; break; } else if (t.sharp[k] === -1 && t.d[k] >= to && t.d[k] < r.s + 1) { to = t.d[k] + 0.01; edge = true; break; } if (to <= 0) { to = 0; edge = true; } }
  const was = along(t, r.s); r.s = to; const now = along(t, to); if (t.loop[now.i] && !t.loop[was.i] && Math.abs(r.g) > 16) w.say('loop', r.x, r.y, 0); stand(z, r);
  if (edge) { const g = r.g; off(r); r.x += Math.sign(g) * 2; return; }
  // too slow for something this steep
  const lean = Math.abs(r.a); if (lean > 0.8 && Math.abs(r.g) < F.hold) { if (lean > 1.45) { const b = r.ball; off(r); r.ball = b; r.lock = 14; } else if (!r.lock) r.lock = 26; }
}

function air(z: Zone, r: Runner, i: Input, dir: number, top: number, jump: boolean, roll: boolean, trick: Trick, w: World) {
  const F = FEEL; r.a = Math.abs(r.a) < 0.06 ? 0 : r.a * 0.9;
  if (dir && (r.vx * dir < top)) r.vx = dir > 0 ? Math.min(top, r.vx + F.air) : Math.max(-top, r.vx - F.air);
  if (r.up && !i.j && r.vy < -F.low) { r.vy = -F.low; } if (r.vy > -F.low) r.up = false;
  if (!r.hurt && r.tk === 0 && (roll || (jump && trick === 'twirl'))) {
    r.tk = 1; r.ball = true; w.say(trick, r.x, r.y, 0);
    if (trick === 'dart') { r.vx = r.f * Math.max(28, Math.abs(r.vx) + 6); r.vy = -3; } else if (trick === 'twirl') { r.vy = -17; } else if (trick === 'bounce') { r.vy = 36; r.vx *= 0.6; r.tk = 2; } else { r.tk = 2; r.vy = Math.min(r.vy, 2); }
  }
  r.vy = Math.min(F.fall, r.vy + F.grav); if (trick === 'glide' && r.tk === 2) { if (i.r) r.vy = Math.min(r.vy, 3.2); else r.tk = 1; }
  const m = Math.max(1, Math.ceil(Math.max(Math.abs(r.vx), Math.abs(r.vy)) / 13)); for (let k = 0; k < m && r.tr < 0; k++) { r.x += r.vx / m; r.y += r.vy / m; meet(z, r, i, trick, w); }
}
/** has it met a line, from its free side? */
function meet(z: Zone, r: Runner, i: Input, trick: Trick, w: World) {
  const l = z.seg.get(cellOf(r.x)); if (!l) return; let bt = -1, bj = 0, bd = 1e9, bk = 0;
  for (const [ti, j] of l) {
    const t = z.tracks[ti], ax = t.x[j - 1], ay = t.y[j - 1], L = t.d[j] - t.d[j - 1]; if (Math.abs(ay - r.y) > L + R + 4 || L < 0.01) continue; const tx = (t.x[j] - ax) / L, ty = (t.y[j] - ay) / L, nx = ty, ny = -tx, px = r.x - ax, py = r.y - ay, k = px * tx + py * ty; if (k < 0 || k > L) continue;
    const d = px * nx + py * ny; if (d >= R || d < -8 || r.vx * nx + r.vy * ny >= -0.001) continue; const pick = R - d + (ny < -0.5 ? 100 : 0); if (bt < 0 || pick > bd) { bt = ti; bj = j; bd = pick; bk = k; }
  }
  if (bt < 0) return; const t = z.tracks[bt], L = t.d[bj] - t.d[bj - 1], tx = (t.x[bj] - t.x[bj - 1]) / L, ty = (t.y[bj] - t.y[bj - 1]) / L, nx = ty, ny = -tx, d = (r.x - t.x[bj - 1]) * nx + (r.y - t.y[bj - 1]) * ny, v = r.vx * tx + r.vy * ty;
  if (ny < -0.45 || (t.loop[bj] && Math.abs(v) > FEEL.hold + 2)) {
    if (r.tk === 2 && trick === 'bounce' && ny < -0.45) { r.vy = -23; r.vx += nx * 8; r.y -= 2; r.tk = 0; r.up = false; w.say('land', r.x, r.y + R, 2); return; }
    const hard = r.vy; r.tr = bt; r.s = t.d[bj - 1] + bk; r.g = Math.max(-FEEL.most, Math.min(FEEL.most, v)); r.ball = !!i.r && Math.abs(v) > 4 && !r.hurt; r.tk = 0; r.wind = -1; r.hurt = Math.min(r.hurt, 12); if (hard > 8) w.say('land', r.x, r.y + R, 1); stand(z, r); return;
  }
  const q = r.vx * nx + r.vy * ny; r.vx -= q * nx; r.vy -= q * ny; r.x += nx * (R - d); r.y += ny * (R - d);
}

function spill(r: Runner, w: World, most: number) { const n = Math.min(most, r.bells); if (n > 0) { r.bells -= n; w.say('spill', r.x, r.y, n); } }
/** knocked: bells fly, and a moment is lost */
function ouch(r: Runner, from: number, w: World) {
  if (r.inv > 0 || r.fin) return; r.hits++; w.say('hurt', r.x, r.y, 0); if (r.shield) { r.shield = false; w.say('shield', r.x, r.y, 0); } else spill(r, w, 20);
  if (r.tr >= 0) off(r); r.tr = -1; r.ball = false; r.wind = -1; r.vx = r.x < from ? -8 : 8; r.vy = -13; r.hurt = 34; r.inv = 130; r.tk = 1; r.a = 0;
}
/** can it break things just now? Rolling, spinning, or coming down on top */
export const fierce = (r: Runner) => r.ball || r.wind >= 0;
function touch(z: Zone, r: Runner, n: number, w: World) {
  if (r.fin && r.g < 1) return; const l = z.near.get(cellOf(r.x)); if (!l) return; const pull = r.magnet ? 300 : 0;
  things.length = 0; for (const k of l) things.push(k);
  for (const k of things) {
    const t = z.things[k], got = r.got[k]; if (Math.abs(t.x - r.x) > 900) continue;
    switch (t.k) {
      case 'bell': { if (got !== undefined) break; const q = pull || R + 34; if (Math.abs(t.x - r.x) < q && Math.abs(t.y - r.y) < q + 6 && r.hurt < 20) { r.got[k] = n; r.bells++; w.say('bell', t.x, t.y, r.bells); } break; }
      case 'gold': if (got === undefined && Math.hypot(t.x - r.x, t.y - r.y) < R + 60) { r.got[k] = n; r.gold++; w.say('gold', t.x, t.y, r.gold); } break;
      case 'pad': if (r.tr >= 0 && Math.abs(t.x - r.x) < 75 && Math.abs(t.y - r.y) < 90) { const s = Math.sign(t.p); if (r.g * s < Math.abs(t.p)) { if (got === undefined || n - got > 20) w.say('pad', t.x, t.y, 0); r.got[k] = n; r.g = t.p; r.f = s > 0 ? 1 : -1; r.wind = -1; } } break;
      case 'spring': if (Math.abs(t.x - r.x) < 62 && t.y - r.y > -10 && t.y - r.y < R + 26 && (r.tr >= 0 || r.vy > -2) && (got === undefined || n - got > 12)) { r.got[k] = n; if (r.tr >= 0) off(r); r.tr = -1; r.vy = t.q; if (t.p) { r.vx = t.p; r.f = t.p > 0 ? 1 : -1; r.lock = 18; } r.y -= 6; r.up = false; r.ball = false; r.tk = 0; r.hurt = 0; r.a = 0; w.say('spring', t.x, t.y, 0); } break;
      case 'spike': if (Math.abs(t.x - r.x) < t.p / 2 + 16 && t.y - r.y > -20 && t.y - r.y < R + 26 && spikes(t, n) > 0.5) ouch(r, r.vx || r.g > 0 ? r.x + 1 : r.x - 1, w); break;
      case 'bump': { const dx = r.x - t.x, dy = r.y - t.y, d = Math.hypot(dx, dy) || 1; if (d < t.p + R) { if (r.tr >= 0) off(r); r.tr = -1; const v = Math.max(19, Math.hypot(r.vx, r.vy) * 0.85); r.vx = (dx / d) * v; r.vy = (dy / d) * v; r.x = t.x + (dx / d) * (t.p + R + 1); r.y = t.y + (dy / d) * (t.p + R + 1); r.up = false; r.ball = true; r.tk = 0; if (got === undefined || n - got > 60) { r.bells++; } r.got[k] = n; w.say('bump', t.x, t.y, k); } break; }
      case 'gun': if (Math.abs(t.x - r.x) < 60 && t.y - r.y > -10 && t.y - r.y < 150 && (got === undefined || n - got > 90)) { r.got[k] = n; r.gun = 34; r.gi = k; r.tr = -1; r.vx = r.vy = r.g = 0; r.x = t.x; r.y = t.y - 90; r.ball = true; r.wind = -1; r.a = 0; w.say('gun', t.x, t.y, 0); return; } break;
      case 'fan': if (Math.abs(t.x - r.x) < t.p / 2 && r.y < t.y && r.y > t.y - t.q) { if (r.tr >= 0) { off(r); r.tr = -1; r.vy = -6; } const lift = 1.35 * Math.min(1, (r.y - (t.y - t.q)) / 220 + 0.35); r.vy = Math.max(-17, r.vy - lift); r.up = false; r.tk = 0; } break;
      case 'belt': if (r.tr >= 0 && Math.abs(t.x + t.p / 2 - r.x) < t.p / 2 && Math.abs(t.y - r.y) < 160) { r.s = Math.max(0, Math.min(z.tracks[r.tr].len, r.s + t.q)); stand(z, r); } break;
      case 'crate': { if (got !== undefined) break; const h = t.p * 92, dx = t.x - r.x; if (Math.abs(dx) < 46 + R && r.y > t.y - h - R + 6 && r.y < t.y + 30) { const v = r.tr >= 0 ? r.g : r.vx; if (fierce(r) || Math.abs(v) > 21) { r.got[k] = n; w.say('crate', t.x, t.y - h / 2, t.p); if (r.tr >= 0) r.g *= 0.94; } else if (dx * v > 0) { if (r.tr < 0 && r.vy > 0 && r.y < t.y - h) { r.vy = -14; r.got[k] = n; w.say('crate', t.x, t.y - h / 2, t.p); } else { const nx = t.x - Math.sign(dx) * (46 + R); if (r.tr >= 0) { r.s += (nx - r.x) * Math.cos(r.a); r.g = 0; stand(z, r); } else { r.x = nx; r.vx = 0; } } } } break; }
      case 'gift': if (got === undefined && Math.abs(t.x - r.x) < 44 + R && t.y - r.y > -20 && t.y - r.y < 84 + R) { if (r.tr < 0 && r.vy > 2) { r.vy = -15; r.up = false; } r.got[k] = n; give(r, t.p, w); w.say('gift', t.x, t.y - 45, t.p); } break;
      case 'pin': case 'walk': case 'fly': {
        if (got !== undefined) break; const p = whereIs(t, n), dy = p.y - 36 - r.y, dx = p.x - r.x; if (Math.abs(dx) > 40 + R || Math.abs(dy) > 38 + R) break;
        if (t.k !== 'pin' && (fierce(r) || (r.tr < 0 && r.vy > 2 && dy > 20))) { r.got[k] = n; r.sp = r.sp; if (r.tr < 0) r.vy = r.vy > 0 ? -Math.max(12, Math.min(20, r.vy)) : r.vy; r.up = false; r.tk = 0; w.say('smash', p.x, p.y - 36, k); } else ouch(r, p.x, w); break;
      }
    }
  }
}
function give(r: Runner, what: number, w: World) { if (what === 0) r.bells += 10; else if (what === 1) r.shield = true; else if (what === 2) r.shoes = 60 * 9; else if (what === 3) r.magnet = 60 * 12; else w.gust(); }
/** the Baroness von Stole herself */
function lady(z: Zone, r: Runner, n: number, w: World) {
  const m = mangle(z, r, n), dx = r.x - m.x, dy = r.y - m.y; if (n - r.hitAt > 55 && Math.abs(dx) < 120 + R && Math.abs(dy) < 74 + R) {
    if (fierce(r)) { r.hp--; r.hitAt = n; const d = Math.hypot(dx, dy) || 1; if (r.tr >= 0) off(r); r.tr = -1; r.vx = (dx / d) * 15; r.vy = dy > 0 ? 9 : -17; r.up = false; r.tk = 0; w.say(r.hp ? 'bosshit' : 'bossdown', m.x, m.y, 0); if (!r.hp) r.bells += 20; } else ouch(r, m.x, w);
  }
  for (const p of pins(z, r, n)) if (Math.abs(p.x - r.x) < 26 + R && Math.abs(p.y - r.y) < 30 + R) ouch(r, p.x, w);
}
/** points for one run, before places */
export const points = (r: Runner) => r.bells + r.gold * 25 + Math.max(0, HP - r.hp) * 10;
export { CELL, wrapA };
