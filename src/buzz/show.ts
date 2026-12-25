// What the phones' and the TV's pictures share: everyone else's drones moving smoothly between the few places we hear of, the colours, and the scene itself.
import type { V3 } from './model';
import { World, type Cam, type Flyer, type Scene } from './draw';
import { room } from './fly';
import type { Course } from './course';
import { T, type Item, type PubPlayer, type Spot, type View } from './engine';

export const HUES = ['#ff5a4d', '#3fb6ff', '#ffc933', '#4fd67c', '#ff86cf', '#a98bff', '#ff9440', '#b8e04a'];
export const hue = (v: View, p: PubPlayer) => HUES[v.players.map(q => q.rid).sort().indexOf(p.rid) % HUES.length];
const rgb = (h: string): V3 => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)) as V3;
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

let world: World | null = null;
/** one picture-maker for the page: the pilot's view and the board take turns with it */
export function theWorld() { if (!world) { const c = document.createElement('canvas'); c.width = 640; c.height = 360; world = new World(c); } return world; }

/** the race's clock in seconds: under zero before the start. The giants move by it, the same everywhere */
export function clockOf(v: View, now: number): number { const ph = v.phase; if (ph.k === 'lobby') return (now % 1e6) / 1000; const t = (now - ph.at) / 1000; return ph.k === 'race' ? t : ph.k === 'grid' ? t - T.grid / 1000 : ph.k === 'intro' ? t - (T.grid + T.intro) / 1000 : t + 40; }

/** places heard of, and where a drone was between them. It is shown a moment late, so that there is always a next place to fly to */
export class Tracks {
  private m = new Map<string, { t: number; s: Spot }[]>(); private race = '';
  constructor(public late: number) {}
  hear(v: View) { const r = v.race + v.phase.k.replace(/grid|race|result/, 'r'); if (r !== this.race) { this.race = r; this.m.clear(); } for (const p of v.players) { let l = this.m.get(p.rid); if (!l) this.m.set(p.rid, (l = [])); const z = l[l.length - 1]; if (z && z.t >= p.when) { if (z.t === p.when) z.s = p.at; continue; } const s = p.at.slice() as Spot; if (z) for (const i of [3, 4, 5]) s[i] = z.s[i] + near(s[i] - z.s[i]); if (z && Math.hypot(s[0] - z.s[0], s[1] - z.s[1], s[2] - z.s[2]) > 2) l.length = 0; l.push({ t: p.when, s }); if (l.length > 8) l.shift(); } }
  at(rid: string, now: number): Spot | null {
    const l = this.m.get(rid); if (!l || !l.length) return null; const t = now - this.late, n = l.length; if (n === 1 || t <= l[0].t) return l[0].s; let i = 1; while (i < n - 1 && l[i].t < t) i++; const a = l[i - 1], b = l[i], dt = b.t - a.t || 1, k = Math.min(1 + Math.min(1, 220 / dt), (t - a.t) / dt); if (k > 1) return a.s.map((x, j) => x + (b.s[j] - x) * k) as Spot;
    const p = l[i - 2] || a, q = l[i + 1] || b, k2 = k * k, k3 = k2 * k; return a.s.map((x, j) => { const m0 = ((b.s[j] - p.s[j]) / (b.t - p.t || 1)) * dt, m1 = ((q.s[j] - x) / (q.t - a.t || 1)) * dt; return (2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b.s[j] + (k3 - k2) * m1; }) as Spot;
  }
}

/** smoke, sparks, snow and streamers */
export class Bits {
  l: { p: V3; v: V3; r: number; c: V3; a: number; t: number; far: number; drop: number }[] = []; tails = new Map<string, V3[]>(); private at = 0;
  burst(p: V3, n: number, c: V3[], v: number, r: number, far = 0.7, drop = 0.6) { for (let i = 0; i < n && this.l.length < 220; i++) { const a = Math.random() * 6.28, y = Math.random() * 2 - 1, q = Math.sqrt(1 - y * y), s = v * (0.4 + Math.random() * 0.6); this.l.push({ p: p.slice() as V3, v: [Math.cos(a) * q * s, y * s, Math.sin(a) * q * s], r: r * (0.5 + Math.random()), c: c[i % c.length], a: 1, t: 0, far: far * (0.6 + Math.random() * 0.6), drop }); } }
  move(dt: number, fl: { rid: string; f: Flyer }[]) {
    this.l = this.l.filter(b => { b.t += dt; b.v[1] -= b.drop * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; b.a = Math.max(0, 1 - b.t / b.far); return b.t < b.far; });
    this.at += dt; const drop = this.at > 0.03; if (drop) this.at = 0; if (drop) for (const { rid, f } of fl) { let l = this.tails.get(rid); if (!l) this.tails.set(rid, (l = [])); const z = l[l.length - 1]; if (z && Math.hypot(z[0] - f.p[0], z[1] - f.p[1], z[2] - f.p[2]) > 0.8) l.length = 0; l.push(f.p.slice() as V3); while (l.length > (f.burn > 0.1 ? 22 : 11)) l.shift(); if (f.snow && Math.random() < 0.6) this.burst(f.p, 1, [[0.8, 0.9, 1]], 0.12, 0.012, 0.8, 0.5); }
  }
}
export function flyer(v: View, p: PubPlayer, s: Spot, now: number): Flyer { return { p: [s[0], s[1], s[2]], yaw: s[3], pitch: s[4], roll: s[5], c: rgb(hue(v, p)), burn: p.turbo > now ? Math.min(1, (p.turbo - now) / 400) : 0, shield: p.shield > now, snow: p.snow > now }; }
/** g: the ring that whoever we are watching needs next. mine: leave their streamer out, it would be in their eyes */
export function sceneOf(v: View, c: Course, t: number, fl: { rid: string; f: Flyer }[], g: number, bits: Bits, mine = ''): Scene {
  const n = c.rings.length, S = room(), last = g >= v.total;
  const under = fl.map(({ f }) => { let y = f.p[1] - 0.05; for (let i = 0; i < 14 && y > 0.01; i++) { const d = S.at(f.p[0], y, f.p[2], t, 0.6); if (d < 0.008) break; y -= Math.max(0.01, d * 0.9); } const h = f.p[1] - y; return { p: [f.p[0], y + 0.012, f.p[2]] as V3, r: 0.035 + h * 0.045, a: Math.max(0.05, 0.6 - h * 0.45) }; });
  return { t, flyers: fl.map(x => x.f), hoops: c.rings.map((r, i) => { const k = (i - (g % n) + n) % n; return { p: r.p, yaw: r.yaw, pitch: r.pitch, r: r.r, look: last ? 1 : k === 0 ? 3 : k === 1 ? 2 : 1 }; }), gifts: v.settings.gifts ? c.gifts : [], balls: [], puffs: bits.l.map(b => ({ p: b.p, r: b.r, c: b.c, a: b.a })), under, trails: fl.filter(x => x.rid !== mine).map(x => ({ path: bits.tails.get(x.rid) || [], c: x.f.c })) };
}
/** a camera behind a drone, brought closer when something solid is in the way */
export function behind(p: V3, yaw: number, pitch: number, back: number, up: number, t: number, fov: number, roll = 0): Cam {
  const S = room(); let k = 1; const at = (q: number): V3 => [p[0] - Math.sin(yaw) * back * q, p[1] + up * (0.4 + 0.6 * q), p[2] - Math.cos(yaw) * back * q]; for (let q = 0.25; q <= 1.001; q += 0.125) if (S.at(...at(q), t, 0.2) < 0.035) { k = Math.max(0.2, q - 0.125); break; } const e = at(k); e[0] = Math.max(-3.93, Math.min(2.03, e[0])); e[1] = Math.max(0.05, Math.min(2.5, e[1])); return { p: e, yaw, pitch, roll, fov };
}
export function lookAt(p: V3, q: V3, fov: number, roll = 0): Cam { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; return { p, yaw: Math.atan2(d[0], d[2]), pitch: -Math.atan2(d[1], Math.hypot(d[0], d[2])), roll, fov }; }
export const nth = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export type { Item };
