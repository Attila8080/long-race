// Turns the shapes in model.ts into the picture's triangles, with the light worked out once and for all, so that a phone or a TV only has to draw
// them. Run it after changing model.ts or looks.ts:   npx esbuild src/buzz/bake.ts --bundle --platform=node --outfile=/tmp/bake.cjs && node /tmp/bake.cjs
// Writes public/room.bin (read by draw.ts). With a file name after it, also writes the whole scene as a .glb for any 3D program.
import { writeFileSync, mkdirSync } from 'fs';
import { build, ball, PATS, ROOM, TABLE, TREE, type Hard, type Mat, type Part, type Prim, type V3 } from './model';
import { bounds, local, one, partAt, Solid } from './solid';

const M = build(), t0 = Date.now(), say = (...a: unknown[]) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.hypot(a[0], a[1], a[2]), norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lin = (c: number): V3 => [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => Math.pow(x / 255, 2.2)) as V3;
interface Vert { p: V3; n: V3; m: Mat; uv: [number, number]; c?: V3; /** the shape it belongs to */ b?: Prim }
/** one piece that moves as a whole */
interface Piece { move: string; pivot: V3; v: Vert[]; tri: number[] }

// ---------- soft shapes: a net pulled tight over them ----------
function net(p: Part, out: Piece) {
  const { lo, hi } = bounds(p.prims), h = p.cell, o = lo.map(x => x - h * 2.5) as V3, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 6), [nx, ny, nz] = n, id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const near = p.prims.map(q => { const b = bounds([q]); return { q, c: b.lo.map((l, i) => (l + b.hi[i]) / 2) as V3, r: len(sub(b.hi, b.lo)) / 2 }; });
  const d = new Float32Array(nx * ny * nz); let i = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const X = o[0] + x * h, Y = o[1] + y * h, Z = o[2] + z * h; let m = 1e9; for (const b of near) { const e = Math.hypot(X - b.c[0], Y - b.c[1], Z - b.c[2]) - b.r; if (e < m) m = e; } d[i] = m > h * 3 + p.k ? m : partAt(p, X, Y, Z); }
  const at = new Int32Array(nx * ny * nz).fill(-1), g = (q: V3): V3 => { const e = 0.0015, f = (a: number, b: number, c: number) => partAt(p, q[0] + a, q[1] + b, q[2] + c); return norm([f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)]); };
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let s = 0, c = 0; const sum: V3 = [0, 0, 0], v = (a: number, b: number, e: number) => d[id(x + a, y + b, z + e)]; for (let k = 0; k < 8; k++) if (v(k & 1, k >> 1 & 1, k >> 2) < 0) s++; if (!s || s === 8) continue;
    for (let k = 0; k < 8; k++) for (const ax of [1, 2, 4]) { if (k & ax) continue; const j = k | ax, a = v(k & 1, k >> 1 & 1, k >> 2), b = v(j & 1, j >> 1 & 1, j >> 2); if ((a < 0) === (b < 0)) continue; const f = a / (a - b); sum[0] += (k & 1) + (ax === 1 ? f : 0); sum[1] += (k >> 1 & 1) + (ax === 2 ? f : 0); sum[2] += (k >> 2) + (ax === 4 ? f : 0); c++; }
    let q: V3 = [o[0] + (x + sum[0] / c) * h, o[1] + (y + sum[1] / c) * h, o[2] + (z + sum[2] / c) * h]; for (let r = 0; r < 2; r++) q = add(q, g(q), -partAt(p, ...q) * 0.8);
    at[id(x, y, z)] = out.v.length; out.v.push({ p: q, n: g(q), ...skin(p, q) });
  }
  // a triangle across a seam takes the whole of its pattern from one side of it
  const copies = new Map<string, number>(), tri = (l: number[]) => { const o = out.v[l[0]], b = o.b!; out.tri.push(...l.map((i, k) => { const v = out.v[i]; if (!k || (v.b === b && Math.abs(v.uv[0] - o.uv[0]) < 0.06)) return i; const uv = spot(b, v.p), r = turnRound(b); while (r && uv[0] - o.uv[0] > r / 2) uv[0] -= r; while (r && o.uv[0] - uv[0] > r / 2) uv[0] += r; const key = i + '/' + p.prims.indexOf(b) + '/' + Math.round(uv[0] * 1000); let n = copies.get(key); if (n === undefined) { n = out.v.length; copies.set(key, n); out.v.push({ ...v, m: b.m, b, uv }); } return n; })); };
  const quad = (a: number, b: number, c: number, e: number, flip: boolean) => { if (flip) { tri([a, c, b]); tri([b, c, e]); } else { tri([a, b, c]); tri([b, e, c]); } };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const a = d[id(x, y, z)] < 0, A = (i: number, j: number, k: number) => at[id(x - i, y - j, z - k)];
    if (a !== d[id(x + 1, y, z)] < 0) quad(A(0, 1, 1), A(0, 0, 1), A(0, 1, 0), A(0, 0, 0), !a); if (a !== d[id(x, y + 1, z)] < 0) quad(A(1, 0, 1), A(1, 0, 0), A(0, 0, 1), A(0, 0, 0), !a); if (a !== d[id(x, y, z + 1)] < 0) quad(A(1, 1, 0), A(0, 1, 0), A(1, 0, 0), A(0, 0, 0), !a);
  }
}
/** which shape a spot belongs to, its colour blended a little at the seams, and where on the pattern it is */
function skin(p: Part, q: V3): { m: Mat; uv: [number, number]; c: V3; b: Prim } {
  let b = p.prims[0], bd = 1e9; const ds = p.prims.map(s => { const d = one(s, q); if (d < bd) { bd = d; b = s; } return d; }), c: V3 = [0, 0, 0]; let w = 0;
  p.prims.forEach((s, i) => { const k = Math.exp(-(ds[i] - bd) / 0.0025); if (k < 0.02) return; const l = lin(s.m.c); w += k; for (let j = 0; j < 3; j++) c[j] += l[j] * k; });
  return { m: b.m, uv: spot(b, q), c: c.map(x => x / w) as V3, b };
}
const turnRound = (b: Prim) => ((b.t === 'cap' || b.t === 'ell') && !b.flat ? 6.28318 * (b.t === 'cap' ? (b.r + b.q) / 2 : b.s[0]) : 0);
/** where on its pattern a spot is, in metres */
function spot(b: Prim, q: V3): [number, number] {
  if ((b.t === 'cap' || b.t === 'ell') && b.flat) { const l = local({ ...b.flat, tip: 0 }, ...q); return [l[0], l[1]]; }
  if (b.t === 'cap') { const u = sub(b.b, b.a), L = len(u) || 1e-6, ax = norm(u), r = sub(q, b.a), h = dot(r, ax), s = norm(cross(ax, Math.abs(ax[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])), e = cross(ax, s); return [Math.atan2(dot(r, e), dot(r, s)) * (b.r + b.q) / 2, Math.max(-b.r, Math.min(L + b.q, h))]; }
  if (b.t === 'ell') { const l = local({ p: b.p, yaw: b.yaw, tip: 0 }, ...q); return [Math.atan2(l[0], l[2]) * b.s[0], l[1]]; }
  const l = local({ p: b.p, yaw: b.t === 'box' ? b.yaw : 0, tip: b.t === 'box' ? b.tip : 0 }, ...q); return b.t === 'box' && b.s[1] < b.s[2] ? [l[0], l[2]] : [Math.abs(l[0]) > (b.t === 'box' ? b.s[0] * 0.97 : 0) ? l[2] : l[0], l[1]];
}

// ---------- hard shapes ----------
function grid(out: Piece, m: Mat, nu: number, nv: number, f: (u: number, v: number) => { p: V3; n: V3; uv: [number, number]; c?: V3 }, flip = false) {
  const s = out.v.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) out.v.push({ m, ...f(i / nu, j / nv) });
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1; if (flip) out.tri.push(a, c, b, b, c, e); else out.tri.push(a, b, c, b, e, c); }
}
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** the table's edge: straight sides, round ends. r: how far in from the edge */
function edge(a: number, r = 0): V3 { const hx = TABLE.hx - r, hz = TABLE.hz - r, c = Math.cos(a), s = Math.sin(a), e = 0.42; return [Math.sign(c) * Math.pow(Math.abs(c), e) * hx, 0, TABLE.z + Math.sign(s) * Math.pow(Math.abs(s), e * 1.25) * hz]; }
function hard(h: Hard, out: Piece) {
  const m = h.m;
  if (h.t === 'box') {
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), e = Math.cos(h.tip), f = Math.sin(h.tip), W = (l: V3): V3 => { const y = l[1] * e - l[2] * f, z = l[1] * f + l[2] * e; return [l[0] * c + z * s, y, -l[0] * s + z * c]; };
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, cut = h.cut || 9, n: V3 = [0, 0, 0]; n[ax] = sg; const q = add(h.p, W(n.map((x, i) => x * h.s[i]) as V3)); if (q[1] < 0.001 && n[1] < 0) continue; // nobody sees the underside
      grid(out, m, Math.max(1, Math.round(h.s[u] * 2 / cut)), Math.max(1, Math.round(h.s[v] * 2 / cut)), (a, b) => { const l: V3 = [0, 0, 0]; l[ax] = sg * h.s[ax]; l[u] = (a * 2 - 1) * h.s[u]; l[v] = (b * 2 - 1) * h.s[v]; return { p: add(h.p, W(l)), n: W(n), uv: ax === 1 ? [l[0], l[2]] : ax === 0 ? [l[2], l[1]] : [l[0], l[1]] }; }, sg < 0); }
  } else if (h.t === 'lathe') {
    const sg = h.seg || 16, P = h.prof; for (let i = 1; i < P.length; i++) { const [r0, y0] = P[i - 1], [r1, y1] = P[i], d = Math.hypot(r1 - r0, y1 - y0) || 1, tan = (k: number): [number, number] => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], t: [number, number] = [b[0] - a[0], b[1] - a[1]], own: [number, number] = [(r1 - r0) / d, (y1 - y0) / d], l = Math.hypot(...t) || 1; return (t[0] * own[0] + t[1] * own[1]) / l > 0.75 ? [t[0] / l, t[1] / l] : own; }; // sharp corners stay sharp
      const A = tan(i - 1), B = tan(i); grid(out, m, sg, 1, (u, v) => { const a = -u * Math.PI * 2, r = r0 + (r1 - r0) * v, y = y0 + (y1 - y0) * v, t = [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v]; return { p: [h.p[0] + Math.cos(a) * r, h.p[1] + y, h.p[2] + Math.sin(a) * r], n: norm([Math.cos(a) * t[1], -t[0], Math.sin(a) * t[1]]), uv: [a * Math.max(r0, r1), y] }; }, false); }
  } else if (h.t === 'tube') {
    const P = h.path, sg = h.seg || 6; let side: V3 = [0, 0, 0]; const rings = P.map((p, i) => { const d = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); if (!i) side = norm(cross(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])); else side = norm(add(side, d, -dot(side, d))); return { p, s: side, u: cross(d, side) }; });
    grid(out, m, sg, P.length - 1, (u, v) => { const r = rings[Math.round(v * (P.length - 1))], a = u * Math.PI * 2, n = add([r.s[0] * Math.cos(a), r.s[1] * Math.cos(a), r.s[2] * Math.cos(a)], r.u, Math.sin(a)); return { p: add(r.p, n, h.r), n, uv: [a * h.r, v] }; });
  } else if (h.t === 'cloth') {
    const Y = TABLE.y, N = 150, drop = 0.36, prof: [number, number][] = [[0.03, 0], [0.012, -0.003], [0.002, -0.014], [0, -0.04], [0, -0.1], [0, -0.17], [0, -0.24], [0, -0.3], [0, -drop]];
    grid(out, m, N, 14, (u, v) => { const e = edge(u * 6.28318, 0.03), k = v; return { p: [e[0] * k, Y, TABLE.z + (e[2] - TABLE.z) * k], n: [0, 1, 0], uv: [e[0] * k, e[2] * k] }; }, false);
    const at = (u: number, j: number): V3 => { const [r, y] = prof[j], a = u * 6.28318, fold = Math.max(0, -y - 0.03) / drop, w = (Math.sin(a * 23) * 0.6 + Math.sin(a * 9 + 1) * 0.6) * 0.028 * fold + 0.03 * fold, e = edge(a, r - w); return [e[0], Y + y, e[2]]; };
    grid(out, m, N, prof.length - 1, (u, v) => { const j = Math.round(v * (prof.length - 1)), p = at(u, j), a = sub(at(u + 0.002, j), at(u - 0.002, j)), b = sub(at(u, Math.min(prof.length - 1, j + 1)), at(u, Math.max(0, j - 1))); return { p, n: norm(cross(a, b)), uv: [u * 6.4, p[1]] }; }, false);
  } else if (h.t === 'runner') {
    const Y = TABLE.y + 0.0025, z0 = TABLE.z - TABLE.hz + 0.14, z1 = TABLE.z + TABLE.hz - 0.2; grid(out, m, 10, 60, (u, v) => { const z = z0 + (z1 - z0) * v, point = Math.min(1, Math.min(z - z0, z1 - z) / 0.16 + 0.02), x = (u - 0.5) * 0.36 * point; return { p: [x, Y + 0.0015 * Math.sin(v * 40 + u * 5), z], n: [0, 1, 0], uv: [x, z] }; }, true);
  } else if (h.t === 'tree') {
    // branches in rings, each a drooping spray of twigs, over a dark cone so that you can't see through
    const [x, y, z] = h.p, dark: Mat = { c: 0x12301d }; grid(out, dark, 20, 10, (u, v) => { const a = u * 6.28318, r = h.r * 0.74 * (1 - v); return { p: [x + Math.cos(a) * r, y + 0.03 + v * h.h * 0.97, z + Math.sin(a) * r], n: norm([Math.cos(a), 0.3, Math.sin(a)]), uv: [0, 0] }; }, true);
    const twig = (o: V3, d: V3, L: number, w: number, c: V3) => { const e = add(o, d, L), s = norm(cross(d, [0, 1, 0])), up = norm(cross(s, d)), b = out.v.length; for (const [q, k] of [[add(o, s, w), 0.55], [add(o, s, -w), 0.55], [add(o, up, w * 0.9), 0.8], [e, 1.25]] as [V3, number][]) out.v.push({ p: q, n: norm(add(up, sub(q, o), 3)), m, uv: [0, 0], c: c.map(n => n * k) as V3 }); out.tri.push(b, b + 2, b + 3, b + 2, b + 1, b + 3); };
    const rings = 21; for (let i = 0; i < rings; i++) { const f = i / rings, R = h.r * (1 - f) * 1.04 + 0.03, Y = y + f * h.h, n = Math.max(6, Math.round(32 * (1 - f) + 5)); for (let j = 0; j < n; j++) { const s = i * 97 + j, a = (j + rnd(s) * 0.8 + (i % 2) * 0.5) / n * 6.28318, L = R * (0.42 + rnd(s, 1) * 0.12), d0 = R - L, o: V3 = [x + Math.cos(a) * d0, Y + 0.05 + rnd(s, 2) * 0.03, z + Math.sin(a) * d0], D = norm([Math.cos(a), -0.28 - rnd(s, 3) * 0.3, Math.sin(a)]), g = lin([0x2f7a3e, 0x3b8a48, 0x25683a, 0x4a9a4e][s % 4]); twig(o, D, L, 0.024, g);
      for (let k = 0; k < 4; k++) { const t = 0.3 + (k >> 1) * 0.32, sd = k % 2 ? 1 : -1, side = norm(cross(D, [0, 1, 0])); twig(add(o, D, L * t), norm(add(D, side, sd * (0.85 - t * 0.3))), L * (0.55 - t * 0.3), 0.017, g); } } }
  }
}

// ---------- light: what the lamps on the ceiling, the tree, the doors and the television give each spot ----------
const still = new Solid(M, true), S = 0.045, G0: V3 = [ROOM.x[0] - 0.1, -0.1, ROOM.z[0] - 0.1], GN = [Math.ceil((ROOM.x[1] - ROOM.x[0] + 0.2) / S), Math.ceil((ROOM.y[1] + 0.2) / S), Math.ceil((ROOM.z[1] - ROOM.z[0] + 0.2) / S)], field = new Float32Array(GN[0] * GN[1] * GN[2]);
{ let i = 0; for (let z = 0; z < GN[2]; z++) for (let y = 0; y < GN[1]; y++) for (let x = 0; x < GN[0]; x++) field[i++] = still.at(G0[0] + x * S, G0[1] + y * S, G0[2] + z * S, 0, 0.6); } say('measured the room');
function far(p: V3) { const f = [0, 1, 2].map(i => Math.max(0, Math.min(GN[i] - 1.001, (p[i] - G0[i]) / S))), a = f.map(Math.floor), u = f.map((x, i) => x - a[i]), at = (i: number, j: number, k: number) => field[a[0] + i + GN[0] * (a[1] + j + GN[1] * (a[2] + k))], mx = (a: number, b: number, t: number) => a + (b - a) * t; return mx(mx(mx(at(0, 0, 0), at(1, 0, 0), u[0]), mx(at(0, 1, 0), at(1, 1, 0), u[0]), u[1]), mx(mx(at(0, 0, 1), at(1, 0, 1), u[0]), mx(at(0, 1, 1), at(1, 1, 1), u[0]), u[1]), u[2]); }
interface Light { p: V3; c: V3; k: number; soft: number; down?: boolean }
const LIGHTS: Light[] = [];
for (const x of [-2.9, -1.4, 0, 1.2]) for (const z of [-1.6, 0.2, 2.2, 3.8]) LIGHTS.push({ p: [x, ROOM.y[1] - 0.06, z], c: [1, 0.87, 0.7], k: x === 0 && z < 1 ? 1.5 : 0.75, soft: 7, down: true });
LIGHTS.push({ p: [TREE.x - 0.45, 1.0, TREE.z + 0.45], c: [1, 0.68, 0.28], k: 0.5, soft: 3 }, { p: [ROOM.x[1] - 0.25, 1.3, 1.1], c: [0.5, 0.68, 1], k: 0.42, soft: 3 }, { p: [ROOM.x[1] - 0.25, 1.3, -0.8], c: [0.5, 0.68, 1], k: 0.42, soft: 3 }, { p: [-2.35, 1.4, ROOM.z[0] + 0.35], c: [0.3, 0.5, 1], k: 0.55, soft: 3 }, { p: [-1.75, 1.75, 2.6], c: [1, 0.85, 0.65], k: 0.4, soft: 5 });
function light(p: V3, n: V3): V3 {
  let ao = 0, w = 0; for (const d of [0.03, 0.08, 0.17, 0.32, 0.5]) { const k = 1 / (1 + d * 5); w += k; ao += k * Math.min(1, Math.max(0, far(add(p, n, d)) / d)); } ao = Math.pow(ao / w, 1.15);
  const up = 0.5 + n[1] * 0.5, e: V3 = [0.150 + up * 0.10, 0.130 + up * 0.095, 0.135 + up * 0.095].map(x => x * (0.18 + 0.82 * ao)) as V3;
  for (const l of LIGHTS) { const d = sub(l.p, p), L = len(d), u: V3 = [d[0] / L, d[1] / L, d[2] / L], nl = dot(n, u) * 0.85 + 0.15; if (nl <= 0) continue; let k = l.k * nl / (0.35 + L * L * 0.55); if (l.down) k *= Math.pow(Math.max(0, u[1]), 1.4) * 1.5; if (k < 0.004) continue;
    let s = 1, t = 0.05; const o = add(p, n, 0.035); for (let i = 0; i < 26 && t < L - 0.1; i++) { const h = far(add(o, u, t)); if (h < 0.002) { s = 0; break; } s = Math.min(s, (l.soft * h) / t); t += Math.max(0.03, h * 0.9); } s = s * s * (3 - 2 * s); for (let i = 0; i < 3; i++) e[i] += l.c[i] * k * s; }
  return e;
}

// ---------- put it together ----------
const pieces: Piece[] = [{ move: '', pivot: [0, 0, 0], v: [], tri: [] }];
for (const p of M.parts) { let o = pieces[0]; if (p.move) { o = pieces.filter(q => q.move === p.move)[0]; if (!o) { o = { move: p.move, pivot: p.pivot, v: [], tri: [] }; pieces.push(o); } } const n = o.v.length; if (p.cell) net(p, o); p.hard.forEach(h => hard(h, o)); if (process.argv.includes('-v')) say(p.id, o.v.length - n); }
// an eye looks along +z; the lid is half a shell that turns down over it
const eye: Piece = { move: 'eye', pivot: [0, 0, 0], v: [], tri: [] }, lid: Piece = { move: 'lid', pivot: [0, 0, 0], v: [], tri: [] };
grid(eye, { c: 0xffffff, gloss: 1 }, 16, 12, (u, v) => { const a = u * 6.28318, b = v * Math.PI, n: V3 = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)]; return { p: n, n, uv: [b, 0], c: lin(0xffffff) }; }, true);
grid(lid, { c: 0xffffff }, 16, 6, (u, v) => { const a = u * Math.PI, b = v * Math.PI, n: V3 = [Math.cos(b), Math.sin(b) * Math.sin(a), Math.sin(b) * Math.cos(a)]; return { p: n.map(x => x * 1.09) as V3, n, uv: [0, 0], c: [1, 1, 1] }; });
say('shapes made:', pieces.reduce((a, p) => a + p.v.length, 0), 'corners,', pieces.reduce((a, p) => a + p.tri.length / 3, 0), 'triangles');
/** evens the light out a little from corner to corner, which takes away the blotches the coarse measuring leaves */
function even(p: Piece, e: V3[]) { for (let r = 0; r < 3; r++) { const s = e.map(x => [x[0] * 2, x[1] * 2, x[2] * 2, 2]); for (let i = 0; i < p.tri.length; i += 3) for (let j = 0; j < 3; j++) { const a = p.tri[i + j], b = p.tri[i + (j + 1) % 3]; if (dot(p.v[a].n, p.v[b].n) < 0.6) continue; for (let k = 0; k < 3; k++) { s[a][k] += e[b][k]; s[b][k] += e[a][k]; } s[a][3]++; s[b][3]++; } e = s.map(x => [x[0] / x[3], x[1] / x[3], x[2] / x[3]] as V3); } return e; }
const lit = (p: Piece) => { const own = p === eye || p === lid, E = own ? [] : even(p, p.v.map(v => (v.m.glow ? [1, 1, 1] : light(v.p, v.n)))); return p.v.map((v, i) => { const a = v.c || lin(v.m.c); if (own) return a; if (v.m.glow) return a.map(x => x * (0.6 + v.m.glow! * 0.9)) as V3; const e = E[i]; return [a[0] * e[0], a[1] * e[1], a[2] * e[2]] as V3; }); };

// each corner: x y z (1/8 mm... see SCALE), pattern spot, normal, gloss, colour. Triangles are sorted by pattern, so each pattern is one go
const SCALE = 6000, BIG = 2.5, bufs: Buffer[] = [], head: any = { scale: SCALE, big: BIG, pieces: [], lamps: [], eyes: M.eyes }; let off = 0; const glb: { p: number[]; n: number[]; c: number[]; i: number[] } = { p: [], n: [], c: [], i: [] };
const put = (b: Buffer) => { const at = off, pad = (4 - (b.length % 4)) % 4; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; return at; };
for (const p of [...pieces, eye, lid]) {
  const c = lit(p), sets = PATS.map(() => [] as number[]); for (let i = 0; i < p.tri.length; i += 3) sets[PATS.indexOf(p.v[p.tri[i]].m.pat || 'plain')].push(p.tri[i], p.tri[i + 1], p.tri[i + 2]);
  if (p !== eye && p !== lid) { const s = glb.p.length / 3; p.v.forEach((v, i) => { glb.p.push(...v.p); glb.n.push(...v.n); glb.c.push(...c[i].map(x => Math.min(1, x * 1.6))); }); sets.forEach((l, k) => { if (PATS[k] !== 'glass') l.forEach(i => glb.i.push(i + s)); }); }
  const runs: any[] = [];
  sets.forEach((l, k) => { // no more than 65,000 corners at a time, which is all that older screens can count to
    let i = 0; while (i < l.length) { const map = new Map<number, number>(), idx: number[] = []; for (; i < l.length && map.size < 65000; i += 3) for (let j = 0; j < 3; j++) { const q = l[i + j]; let n = map.get(q); if (n === undefined) { n = map.size; map.set(q, n); } idx.push(n); }
      const vb = Buffer.alloc(map.size * 20), cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(x))); let o = 0;
      map.forEach((_, q) => { const v = p.v[q], sc = p === eye || p === lid ? 20000 : SCALE; for (let j = 0; j < 3; j++) vb.writeInt16LE(cl(v.p[j] * sc, -32768, 32767), o + j * 2); vb.writeInt16LE(cl(v.uv[0] * 4000, -32768, 32767), o + 6); vb.writeInt16LE(cl(v.uv[1] * 4000, -32768, 32767), o + 8); vb.writeInt16LE(0, o + 10); for (let j = 0; j < 3; j++) vb.writeInt8(cl(v.n[j] * 127, -127, 127), o + 12 + j); vb.writeInt8(cl((v.m.gloss || 0) * 127, 0, 127), o + 15); for (let j = 0; j < 3; j++) vb[o + 16 + j] = cl(Math.sqrt(c[q][j] / BIG) * 255, 0, 255); vb[o + 19] = cl((v.m.glow || 0) * 255, 0, 255); o += 20; });
      runs.push({ pat: k, v: put(vb), nv: map.size, i: put(Buffer.from(new Uint16Array(idx).buffer)), ni: idx.length }); }
  });
  head.pieces.push({ move: p.move, pivot: p.pivot, runs });
}
head.lamps = put(Buffer.from(new Float32Array(M.lamps.flatMap((l, i) => [...l.p, ...lin(l.c), l.s, ['tree', 'curtain', 'post'].indexOf(l.set) + rnd(i) * 0.99])).buffer)); head.nl = M.lamps.length;
const js = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (js.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(js.length + pad.length); mkdirSync('src/buzz/public', { recursive: true }); const all = Buffer.concat([n, js, pad, ...bufs]); writeFileSync('src/buzz/public/room.bin', all); say('room.bin', (all.length / 1024).toFixed(0) + ' KB');

const file = process.argv.slice(2).find(a => /\.glb$/.test(a));
if (file) {
  for (const e of M.eyes) for (const [pc, r, turnTo] of [[eye, e.r, 0]] as [Piece, number, number][]) { const s = glb.p.length / 3, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw); pc.v.forEach(v => { const x = v.p[0], z = v.p[2]; glb.p.push(e.p[0] + (x * cy + z * sy) * r, e.p[1] + v.p[1] * r, e.p[2] + (-x * sy + z * cy) * r); glb.n.push(x * cy + z * sy, v.p[1], -x * sy + z * cy); glb.c.push(...(v.uv[0] < 0.3 ? [0.01, 0.01, 0.015] : v.uv[0] < 0.62 ? lin(e.iris) : [0.9, 0.9, 0.9])); }); pc.tri.forEach(i => glb.i.push(i + s)); void turnTo; }
  const A = [Buffer.from(new Float32Array(glb.p).buffer), Buffer.from(new Float32Array(glb.n).buffer), Buffer.from(new Float32Array(glb.c).buffer), Buffer.from(new Uint32Array(glb.i).buffer)], nv = glb.p.length / 3; let o = 0; const views = A.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i < 3 ? 34962 : 34963 }; o += b.length; return v; }), mn = [0, 1, 2].map(k => { let m = 1e9; for (let i = k; i < glb.p.length; i += 3) m = Math.min(m, glb.p[i]); return m; }), mx = [0, 1, 2].map(k => { let m = -1e9; for (let i = k; i < glb.p.length; i += 3) m = Math.max(m, glb.p[i]); return m; });
  let j = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Christmas table' }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }], materials: [{ doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.7 } }], accessors: [{ bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: mn, max: mx }, { bufferView: 1, componentType: 5126, count: nv, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: nv, type: 'VEC3' }, { bufferView: 3, componentType: 5125, count: glb.i.length, type: 'SCALAR' }], bufferViews: views, buffers: [{ byteLength: o }] }); while (j.length % 4) j += ' ';
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + o, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); const h2 = Buffer.alloc(8); h2.writeUInt32LE(o, 0); h2.writeUInt32LE(0x004e4942, 4); writeFileSync(file, Buffer.concat([h, Buffer.from(j), h2, ...A])); say('wrote', file);
}
void ball;
