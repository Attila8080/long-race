// The three courses: rings in the air round the room, and the line that runs through them. No DOM.
import type { V3 } from './model';
export interface Ring { p: V3; r: number; /** how far round the lap it is, in metres */ at: number; yaw: number; pitch: number }
export interface Course { id: string; name: string; what: string; len: number; rings: Ring[]; /** the presents, in threes */ gifts: V3[]; /** a spot this far round, and which way the line runs there */ on(d: number): { p: V3; dir: V3 }; /** the nearest place on the line, looking only this far either side of from */ near(p: V3, from: number, reach: number): number }
/** x, y, z, and the ring's size there: 0 for just a bend in the line */
type Way = [number, number, number, number];
const WAYS: { id: string; name: string; what: string; way: Way[]; gifts: number[] }[] = [
  { id: 'table', name: 'Table Top', what: 'Between the glasses and round every head', gifts: [0.17, 0.5, 0.83], way: [
    [0, 1.05, -1.25, 0.2], [0, 1.04, -0.5, 0.18], [0, 1.12, 0.35, 0.19], [0.36, 1.27, 1.0, 0.19], [0.6, 1.42, 1.62, 0.2], [0, 1.52, 2.1, 0], [-0.62, 1.4, 1.7, 0.19], [-1.0, 1.3, 1.02, 0.19], [-1.5, 1.35, 0.4, 0.2], [-1.12, 1.34, -0.28, 0.19], [-0.3, 1.2, -0.3, 0.18], [0.5, 1.33, -0.2, 0], [0.97, 1.4, 0.0, 0.17], [1.55, 1.42, -0.32, 0.19], [1.25, 1.42, -1.05, 0.2], [0.5, 1.28, -1.75, 0.19], [0.05, 1.15, -1.7, 0]] },
  { id: 'tree', name: 'Round the Tree', what: 'Baubles on one side, frosty glass on the other', gifts: [0.12, 0.48, 0.8], way: [
    [0, 1.2, -0.25, 0.2], [-0.02, 1.18, -1.1, 0.19], [0.02, 1.35, -1.85, 0.2], [0.55, 1.5, -2.2, 0.18], [1.12, 1.72, -2.45, 0], [1.6, 1.85, -2.45, 0.17], [1.86, 1.7, -1.95, 0.17], [1.72, 1.45, -1.2, 0.2], [1.72, 1.32, -0.35, 0.19], [1.72, 1.4, 0.55, 0.2], [1.25, 1.62, 1.35, 0.2], [0.3, 1.78, 1.68, 0.19], [-0.7, 1.55, 1.75, 0.2], [-1.6, 1.32, 1.75, 0], [-2.35, 1.25, 1.35, 0.2], [-2.42, 1.2, 0.65, 0], [-1.95, 1.25, 0.1, 0.2], [-1.2, 1.35, -0.2, 0.19], [-0.5, 1.28, -0.1, 0]] },
  { id: 'kitchen', name: 'Kitchen Dash', what: 'Over the turkey, past the pans and home', gifts: [0.1, 0.47, 0.75], way: [
    [0, 1.12, -0.6, 0.2], [0, 1.18, 0.35, 0.19], [0, 1.66, 1.25, 0.19], [-0.1, 1.72, 1.95, 0], [-0.55, 1.5, 2.55, 0.2], [-1.6, 1.42, 2.9, 0.19], [-2.55, 1.32, 3.05, 0.2], [-2.75, 1.27, 3.6, 0], [-2.2, 1.28, 3.95, 0.19], [-1.25, 1.28, 4.1, 0.18], [-0.3, 1.3, 4.1, 0.18], [0.6, 1.4, 3.95, 0.2], [1.12, 1.4, 3.35, 0], [1.2, 1.35, 2.55, 0.2], [1.62, 1.4, 1.6, 0.2], [1.72, 1.45, 0.5, 0.2], [1.62, 1.5, -0.45, 0.19], [1.2, 1.5, -1.15, 0.2], [0.5, 1.3, -1.6, 0.19], [0.05, 1.15, -1.35, 0]] },
];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], size = (a: V3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
function make(w: (typeof WAYS)[number]): Course {
  const n = w.way.length, FINE = 24, P = (i: number) => w.way[((i % n) + n) % n], pts: V3[] = [], at: number[] = [], knot: number[] = [];
  for (let i = 0; i < n; i++) { knot.push(pts.length); const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); for (let j = 0; j < FINE; j++) { const t = j / FINE, q = [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as V3; pts.push(q); } }
  let len = 0; pts.forEach((p, i) => { at.push(len); len += size(sub(pts[(i + 1) % pts.length], p)); });
  const wrap = (d: number) => ((d % len) + len) % len;
  const on = (d: number) => { d = wrap(d); let lo = 0, hi = pts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (at[m] <= d) lo = m; else hi = m - 1; } const a = pts[lo], b = pts[(lo + 1) % pts.length], e = sub(b, a), l = size(e), k = (d - at[lo]) / l; return { p: [a[0] + e[0] * k, a[1] + e[1] * k, a[2] + e[2] * k] as V3, dir: [e[0] / l, e[1] / l, e[2] / l] as V3 }; };
  const near = (p: V3, from: number, reach: number) => { let best = from, bd = 1e9; const N = Math.max(8, Math.ceil(reach / 0.05)); for (let i = -N; i <= N; i++) { const d = from + (i / N) * reach, q = size(sub(on(d).p, p)); if (q < bd) { bd = q; best = d; } } return best; };
  const rings: Ring[] = []; w.way.forEach((q, i) => { if (!q[3]) return; const d = at[knot[i]], v = on(d + 0.001).dir; rings.push({ p: [q[0], q[1], q[2]], r: q[3], at: d, yaw: Math.atan2(v[0], v[2]), pitch: -Math.asin(v[1]) }); });
  const gifts: V3[] = []; w.gifts.forEach(f => { let d = f * len; for (const r of rings) if (Math.abs(r.at - d) < 0.28) d = r.at + 0.36; const o = on(d), s: V3 = [o.dir[2], 0, -o.dir[0]], l = Math.hypot(s[0], s[2]); for (const k of [-0.13, 0, 0.13]) gifts.push([o.p[0] + (s[0] / l) * k, o.p[1], o.p[2] + (s[2] / l) * k]); });
  return { id: w.id, name: w.name, what: w.what, len, rings, gifts, on, near };
}
export const COURSES: Course[] = WAYS.map(make);
export const course = (id: string) => COURSES.filter(c => c.id === id)[0] || COURSES[0];
/** how far a drone has gone in all once it is through g rings. The first ring is the start line, so ring 0 comes round again at the end of every lap */
export function gone(c: Course, g: number) { const n = c.rings.length; return Math.floor(g / n) * c.len + c.rings[g % n].at; }
