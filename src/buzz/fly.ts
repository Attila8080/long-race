// How a drone flies, bumps into things and gets through rings. Each phone works out its own, so steering answers at once however slow the line is. No DOM.
import { build, type V3 } from './model';
import { Solid } from './solid';
import { gone, type Course } from './course';

export const CRUISE = 1.2, TURBO = 2.05, SNOWED = 0.6, R = 0.05;
/** faster than this, all the way, is not possible: what a phone says is checked against it */
export const TOP = TURBO * 1.02;
export type Help = 0 | 1 | 2;
export interface Fly { p: V3; yaw: number; pitch: number; roll: number; v: number; vy: number; turn: number; /** pushed about by bumps */ kick: V3; /** rings passed, counting from the start line */ g: number; /** where along the line, in all */ d: number; bump: number; lost: number }
/** x: right is +1. y: up is +1 */
export interface Stick { x: number; y: number; brake: boolean; turbo: boolean; snow: boolean; help: Help }
let solid: Solid | null = null;
export const room = () => solid || (solid = new Solid(build()));

/** the starting grid: rows of two, behind the line */
export function grid(c: Course, i: number): { d: number; side: number } { return { d: -0.32 - Math.floor(i / 2) * 0.17 - (i % 2) * 0.06, side: (i % 2 ? 1 : -1) * 0.075 }; }
export function place(c: Course, d: number, side: number, up = 0): { p: V3; yaw: number; pitch: number } { const o = c.on(d), l = Math.hypot(o.dir[0], o.dir[2]) || 1; return { p: [o.p[0] - (o.dir[2] / l) * side, o.p[1] + up, o.p[2] + (o.dir[0] / l) * side], yaw: Math.atan2(o.dir[0], o.dir[2]), pitch: -Math.asin(o.dir[1]) * 0.5 }; }
export function ready(c: Course, i: number): Fly { const g = grid(c, i), q = place(c, g.d, g.side); return { p: q.p, yaw: q.yaw, pitch: 0, roll: 0, v: 0, vy: 0, turn: 0, kick: [0, 0, 0], g: 0, d: g.d, bump: 0, lost: 0 }; }
/** put back just before the ring it is after */
export function rescue(f: Fly, c: Course) { const d = f.g ? gone(c, f.g) - 0.42 : -0.3, q = place(c, d, 0); f.p = q.p; f.yaw = q.yaw; f.pitch = f.roll = f.turn = f.vy = 0; f.v = 0.4; f.kick = [0, 0, 0]; f.d = d; f.lost = 0; }
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hold = (x: number, m: number) => (x < -m ? -m : x > m ? m : x);

/** t: the race's clock in seconds, which is what the giants move by. Returns what happened */
export function step(f: Fly, s: Stick, dt: number, t: number, c: Course, total: number): { ring: boolean; hit: number; back: boolean } {
  const out = { ring: false, hit: 0, back: false }, S = room(); if (f.g >= total) s = { x: 0, y: 0, brake: false, turbo: false, snow: false, help: 2 };
  f.d = c.near(f.p, f.d, 0.5); const need = gone(c, f.g), ring = c.rings[f.g % c.rings.length], over = f.d > need + 0.12 && f.g < total;
  // where the helper would steer: along the line, or back to the ring if it was missed
  const aim = over ? ring.p : c.on(f.d + 0.3 + f.v * 0.12).p, dx = aim[0] - f.p[0], dy = aim[1] - f.p[1], dz = aim[2] - f.p[2], flat = Math.hypot(dx, dz), off = near(Math.atan2(dx, dz) - f.yaw);
  const pull = s.help === 2 ? 1 : s.help === 1 ? 0.62 : 0, ix = Math.abs(s.x), iy = Math.abs(s.y);
  let x = s.x + hold(-off * 2.1, 1) * pull * (1 - ix * 0.8), y = s.y + hold((dy / Math.max(0.15, flat)) * 2.2, 1) * pull * (1 - iy * 0.8); x = hold(x, 1); y = hold(y, 1);
  f.turn += (x - f.turn) * Math.min(1, dt * 9); f.vy += (y - f.vy) * Math.min(1, dt * 8);
  const want = (s.turbo ? TURBO : CRUISE * (s.help === 2 ? 0.95 : 1)) * (s.snow ? SNOWED : 1) * (s.brake ? 0.42 : 1) * (1 - Math.abs(f.turn) * 0.24) * (over && s.help ? 0.6 : 1); f.v += (want - f.v) * Math.min(1, dt * (s.turbo ? 5 : 2.6));
  f.yaw -= f.turn * 3.1 * dt; f.roll = f.turn * 0.62; f.pitch += (0.13 * (f.v / CRUISE) - f.vy * 0.4 - f.pitch) * Math.min(1, dt * 7);
  const k = Math.exp(-dt * 4.5); for (let i = 0; i < 3; i++) f.kick[i] *= k;
  const was = f.p.slice() as V3, climb = f.vy * Math.max(0.55, f.v * 0.8); f.p[0] += (Math.sin(f.yaw) * f.v + f.kick[0]) * dt; f.p[1] += (climb + f.kick[1]) * dt; f.p[2] += (Math.cos(f.yaw) * f.v + f.kick[2]) * dt;
  const gap = S.at(f.p[0], f.p[1], f.p[2], t, 0.3) - R; f.bump = Math.max(0, f.bump - dt);
  if (gap < 0) { const n = S.out(f.p[0], f.p[1], f.p[2], t), into = Math.max(0, -(Math.sin(f.yaw) * n[0] + Math.cos(f.yaw) * n[2])); for (let i = 0; i < 3; i++) { f.p[i] -= n[i] * gap; f.kick[i] = n[i] * (0.25 + into * 0.75); } if (!f.bump) { out.hit = 0.3 + into * 0.7; f.bump = 0.35; } f.v *= 1 - into * 0.45; /* the nose comes round, so that nobody is left pushing at a wall */ const side = Math.sin(f.yaw) * n[2] - Math.cos(f.yaw) * n[0]; f.yaw += (side >= 0 ? -1 : 1) * into * dt * -4; }
  // through the ring? Near enough to its middle counts, whichever way it was taken
  if (f.g < total) { const q = ring.p, m = 0.5, e = Math.min(Math.hypot(f.p[0] - q[0], f.p[1] - q[1], f.p[2] - q[2]), Math.hypot((f.p[0] + was[0]) * m - q[0], (f.p[1] + was[1]) * m - q[1], (f.p[2] + was[2]) * m - q[2])), n = Math.sin(ring.yaw) * (f.p[0] - q[0]) + Math.cos(ring.yaw) * (f.p[2] - q[2]); if (e < ring.r * 1.05 && (n > -0.03 || e < 0.06)) { f.g++; f.lost = 0; f.d = Math.max(f.d, need); out.ring = true; } }
  f.lost += dt; if (f.lost > 9 && f.g < total) { rescue(f, c); out.back = true; } return out;
}
