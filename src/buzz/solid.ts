// How far is this spot from the nearest thing? Negative means inside it. The same shapes the picture is made from, so nothing is hit that isn't there.
import type { Model, Move, Part, Prim, V3 } from './model';
/** a turn about a point, as three rows */
export type Turn = [V3, V3, V3];
export function turn(yaw: number, pitch: number, roll: number): Turn {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  return [[a * e + b * d * f, -a * f + b * d * e, b * c], [c * f, c * e, -d], [-b * e + a * d * f, b * f + a * d * e, a * c]];
}
/** how the giants move: slow, and the same on every screen, because it depends on nothing but the time in seconds */
export function pose(m: Move, t: number): Turn {
  const i = +m.slice(-1), s = (w: number, p = 0) => Math.sin(t * w + i * 1.9 + p);
  if (m.slice(0, 4) === 'head') return turn(s(0.43) * 0.22 + s(0.17, 1) * 0.12, s(0.61, 2) * 0.05 + (i === 3 ? Math.max(0, s(0.5)) * -0.08 : 0), s(0.37, 3) * 0.05);
  const big = [0.05, 0.05, 0.03, 0.09][i]; return turn(s(0.7) * big, s(0.9, 1) * big, s(0.55, 2) * big);
}
function prim(p: Prim, x: number, y: number, z: number): number {
  switch (p.t) {
    case 'cap': { const a = p.a, b = p.b, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; let h = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz + 1e-9); h = h < 0 ? 0 : h > 1 ? 1 : h; const dx = px - ux * h, dy = py - uy * h, dz = pz - uz * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r + (p.q - p.r) * h); }
    case 'ell': { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.p[0], dz = z - p.p[2], q0 = (dx * c - dz * s) / p.s[0], q1 = (y - p.p[1]) / p.s[1], q2 = (dx * s + dz * c) / p.s[2], k0 = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2), r0 = q0 / p.s[0], r1 = q1 / p.s[1], r2 = q2 / p.s[2], k1 = Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2); return k1 < 1e-6 ? -Math.min(p.s[0], p.s[1], p.s[2]) : (k0 * (k0 - 1)) / k1; }
    case 'box': { const l = local(p, x, y, z), ax = Math.abs(l[0]) - p.s[0] + p.r, ay = Math.abs(l[1]) - p.s[1] + p.r, az = Math.abs(l[2]) - p.s[2] + p.r, ox = Math.max(ax, 0), oy = Math.max(ay, 0), oz = Math.max(az, 0); return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(ax, ay, az), 0) - p.r; }
    case 'cyl': { const r = Math.hypot(x - p.p[0], z - p.p[2]) - p.r, h = Math.abs(y - p.p[1] - p.h / 2) - p.h / 2; return Math.hypot(Math.max(r, 0), Math.max(h, 0)) + Math.min(Math.max(r, h), 0); }
    case 'cone': { const f = (y - p.p[1]) / p.h, r = Math.hypot(x - p.p[0], z - p.p[2]), side = (r - p.r * (1 - f)) / Math.hypot(1, p.r / p.h), top = y > p.p[1] + p.h ? Math.hypot(r, y - p.p[1] - p.h) : -1e9; return Math.max(side, p.p[1] - y, top > 0 ? Math.min(top, side + 1) : -1e9); }
  }
}
/** a spot in a box's own space */
export function local(p: { p: V3; yaw: number; tip: number }, x: number, y: number, z: number): V3 {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.p[0], dy = y - p.p[1], dz = z - p.p[2], lx = dx * c - dz * s, lz = dx * s + dz * c; if (!p.tip) return [lx, dy, lz];
  const e = Math.cos(p.tip), f = Math.sin(p.tip); return [lx, dy * e + lz * f, -dy * f + lz * e];
}
export function one(p: Prim, q: V3) { return prim(p, q[0], q[1], q[2]); }
const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
interface Ball { p: Part; c: V3; r: number; each: { c: V3; r: number }[] }
function around(p: Prim): { lo: V3; hi: V3 } {
  if (p.t === 'cap') { const r = Math.max(p.r, p.q); return { lo: [0, 1, 2].map(i => Math.min(p.a[i], p.b[i]) - r) as V3, hi: [0, 1, 2].map(i => Math.max(p.a[i], p.b[i]) + r) as V3 }; }
  if (p.t === 'cyl' || p.t === 'cone') return { lo: [p.p[0] - p.r, p.p[1], p.p[2] - p.r], hi: [p.p[0] + p.r, p.p[1] + p.h, p.p[2] + p.r] };
  const w = Math.hypot(p.s[0], p.s[2]), tip = p.t === 'box' && p.tip ? 1 : 0, h = tip ? Math.hypot(p.s[1], p.s[2]) : p.s[1], v = tip ? Math.hypot(w, p.s[1]) : p.yaw ? w : 0;
  return { lo: [p.p[0] - (v || p.s[0]), p.p[1] - h, p.p[2] - (v || p.s[2])], hi: [p.p[0] + (v || p.s[0]), p.p[1] + h, p.p[2] + (v || p.s[2])] };
}
export function bounds(l: Prim[]) { const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (const p of l) { const b = around(p); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b.lo[i]); hi[i] = Math.max(hi[i], b.hi[i]); } } return { lo, hi }; }
/** one part by itself, still */
export function partAt(p: Part, x: number, y: number, z: number): number { let d = 1e9; for (const q of p.prims) { const e = prim(q, x, y, z); d = p.k && d < 1e8 ? melt(d, e, p.k) : Math.min(d, e); } return d; }

export class Solid {
  private balls: Ball[];
  /** moving: count the parts that move too */
  constructor(m: Model, public moving = true) {
    const ball = (l: Prim[]) => { const { lo, hi } = bounds(l); return { c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2] as V3, r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 }; };
    this.balls = m.parts.filter(p => p.prims.length && !p.soft && (moving || !p.move)).map(p => ({ p, ...ball(p.prims), each: p.prims.map(q => ball([q])) }));
  }
  /** far: further than this doesn't matter, which saves most of the work */
  at(x: number, y: number, z: number, t: number, far = 1): number {
    let best = far;
    for (const b of this.balls) {
      const p = b.p; let X = x, Y = y, Z = z;
      if (p.move) { const v = p.pivot, m = pose(p.move, t), dx = x - v[0], dy = y - v[1], dz = z - v[2]; X = v[0] + m[0][0] * dx + m[1][0] * dy + m[2][0] * dz; Y = v[1] + m[0][1] * dx + m[1][1] * dy + m[2][1] * dz; Z = v[2] + m[0][2] * dx + m[1][2] * dy + m[2][2] * dz; }
      if (Math.sqrt((X - b.c[0]) ** 2 + (Y - b.c[1]) ** 2 + (Z - b.c[2]) ** 2) - b.r > best + p.k) continue;
      let d = 1e9; for (let i = 0; i < p.prims.length; i++) { const e = b.each[i]; if (Math.sqrt((X - e.c[0]) ** 2 + (Y - e.c[1]) ** 2 + (Z - e.c[2]) ** 2) - e.r > Math.min(best, d) + p.k) continue; const f = prim(p.prims[i], X, Y, Z); d = p.k && d < 1e8 ? melt(d, f, p.k) : Math.min(d, f); }
      if (d < best) best = d;
    }
    return best;
  }
  /** which way is out */
  out(x: number, y: number, z: number, t: number): V3 { const e = 0.006, f = (a: number, b: number, c: number) => this.at(a, b, c, t, 0.5), n: V3 = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(n[0], n[1], n[2]); return l < 1e-6 ? [0, 1, 0] : [n[0] / l, n[1] / l, n[2] / l]; }
}
