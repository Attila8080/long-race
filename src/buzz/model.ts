// The room, as a list of shapes: walls, table, tree, kitchen and four giants. No DOM and no graphics. Two things are made from it:
//   bake.ts turns it into triangles with the light already worked out (public/room.bin), once, on a computer;
//   Solid (solid.ts) measures how far a drone is from the nearest thing, while the game runs, so what you see is what you bump into.
// Units are metres, life size: x runs across the table, y up, z along the table. The drones are 9 cm across, which is what makes the people giants.
import { LOOKS, type Look } from './looks';
export type V3 = [number, number, number];
export type Col = number; // 0xrrggbb
/** a surface. pat: which pattern the picture draws on it (draw.ts). gloss 0 to 1. glow: gives off its own light */
export interface Mat { c: Col; pat?: Pat; gloss?: number; glow?: number }
export const PATS = ['plain', 'stripes', 'nordic', 'quilt', 'knit', 'planks', 'cloth', 'runner', 'hair', 'oak', 'concrete', 'screen', 'night', 'leather', 'dots', 'chilli', 'floral', 'glass', 'fleck', 'flowers', 'robins'] as const;
export type Pat = (typeof PATS)[number];
/** the pattern is laid straight on from the front, round this spot, so that it runs across a whole body without a seam */
export interface Wrap { p: V3; yaw: number }
/** the solid shapes. cap: a rod from a to b, r thick at a and q at b. ell: an egg. box: r is the rounding. cyl, cone: upright, h high from p */
export type Prim =
  | { t: 'cap'; a: V3; b: V3; r: number; q: number; m: Mat; flat?: Wrap }
  | { t: 'ell'; p: V3; s: V3; yaw: number; m: Mat; flat?: Wrap }
  | { t: 'box'; p: V3; s: V3; yaw: number; tip: number; r: number; m: Mat }
  | { t: 'cyl'; p: V3; r: number; h: number; m: Mat }
  | { t: 'cone'; p: V3; r: number; h: number; m: Mat };
/** shapes with a surface of their own, which bake.ts makes directly */
export type Hard =
  | { t: 'box'; p: V3; s: V3; yaw: number; tip: number; m: Mat; cut?: number }
  | { t: 'lathe'; p: V3; prof: [number, number][]; m: Mat; seg?: number }
  | { t: 'tube'; path: V3[]; r: number; m: Mat; seg?: number }
  | { t: 'cloth'; m: Mat } | { t: 'runner'; m: Mat } | { t: 'tree'; p: V3; r: number; h: number; m: Mat };
export type Move = '' | 'head0' | 'head1' | 'head2' | 'head3' | 'arm0' | 'arm1' | 'arm2' | 'arm3';
/** k: how softly its shapes melt into each other. cell: how fine the triangles are; 0 = only solid, hard shapes make the picture. soft: drones go straight through */
export interface Part { id: string; move: Move; pivot: V3; k: number; cell: number; prims: Prim[]; hard: Hard[]; soft?: boolean }
export interface Lamp { p: V3; c: Col; s: number; set: 'tree' | 'curtain' | 'post' }
export interface Eye { p: V3; r: number; yaw: number; head: number; iris: Col; lid: Col }
export interface Model { parts: Part[]; lamps: Lamp[]; eyes: Eye[] }

/** how far the room goes: x, y and z, from and to */
export const ROOM = { x: [-4, 2.15], y: [0, 2.55], z: [-4.2, 4.7] };
export const TABLE = { z: -0.2, hx: 0.55, hz: 1.4, y: 0.75 };
/** who sits where: x, z, and which way they face */
export const SEATS: { x: number; z: number; yaw: number }[] = [
  { x: 0, z: 1.62, yaw: Math.PI }, { x: -0.97, z: 0.36, yaw: Math.PI / 2 }, { x: 0.97, z: -0.42, yaw: -Math.PI / 2 }, { x: 0.97, z: 0.46, yaw: -Math.PI / 2 },
];
export const TREE = { x: 1.45, z: -2.0, r: 0.62, h: 2.1 };
export const POST = { x: -2.0, z: 1.0, r: 0.13 };

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const turnY = (v: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };

export function build(looks: Look[] = LOOKS): Model {
  const parts: Part[] = [], lamps: Lamp[] = [], eyes: Eye[] = [];
  const part = (id: string, k = 0, cell = 0, move: Move = '', pivot: V3 = [0, 0, 0]): Part => { const p: Part = { id, move, pivot, k, cell, prims: [], hard: [] }; parts.push(p); return p; };

  // ---------- the shell ----------
  const WALL: Mat = { c: 0xe9e6e0 }, YEL: Mat = { c: 0xf0cf74 }, FRAME: Mat = { c: 0x232c3d, gloss: 0.4 }, OAK: Mat = { c: 0xc98f4e, pat: 'oak', gloss: 0.15 }, CEIL: Mat = { c: 0xf4f1ea };
  const shell = part('shell'), [x0, x1] = ROOM.x, [, y1] = ROOM.y, [z0, z1] = ROOM.z, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wx = (x1 - x0) / 2, wz = (z1 - z0) / 2;
  const box = (g: Part, p: V3, s: V3, m: Mat, o: { yaw?: number; tip?: number; cut?: number; solid?: boolean; show?: boolean } = {}) => {
    const q = { t: 'box' as const, p, s, yaw: o.yaw || 0, tip: o.tip || 0, m };
    if (o.show !== false) g.hard.push({ ...q, cut: o.cut }); if (o.solid !== false) g.prims.push({ ...q, r: 0 });
  };
  const lathe = (g: Part, p: V3, prof: [number, number][], m: Mat, seg = 20, solid = true) => { g.hard.push({ t: 'lathe', p, prof, m, seg }); if (solid) { const r = Math.max(...prof.map(q => q[0])), h = Math.max(...prof.map(q => q[1])); g.prims.push({ t: 'cyl', p, r, h, m }); } };
  const tube = (g: Part, path: V3[], r: number, m: Mat, seg = 6, solid = false) => { g.hard.push({ t: 'tube', path, r, m, seg }); if (solid) for (let i = 1; i < path.length; i++) g.prims.push({ t: 'cap', a: path[i - 1], b: path[i], r, q: r, m }); };
  box(shell, [cx, -0.05, cz], [wx, 0.05, wz], { c: 0xcfcac2, pat: 'planks', gloss: 0.3 }, { cut: 0.11 });
  box(shell, [cx, y1 + 0.05, cz], [wx, 0.05, wz], CEIL, { cut: 0.3 });
  box(shell, [x0 - 0.05, y1 / 2, cz], [0.05, y1 / 2, wz], WALL, { cut: 0.16 });
  box(shell, [cx, y1 / 2, z1 + 0.05], [wx, y1 / 2, 0.05], WALL, { cut: 0.16 });
  box(shell, [cx, y1 / 2, z0 - 0.05], [wx, y1 / 2, 0.05], WALL, { cut: 0.16 });
  // the yellow wall stands forward of the television's, with a pillar at its end
  box(shell, [0.8, y1 / 2, -3.5], [1.35, y1 / 2, 0.7], YEL, { cut: 0.14 }); box(shell, [-0.68, y1 / 2, -3.35], [0.16, y1 / 2, 0.85], WALL, { cut: 0.14 });
  for (const [px, pz, sx, sz] of [[(x0 - 0.84) / 2, z0 + 0.012, (-0.84 - x0) / 2, 0.012], [x0 + 0.012, cz, 0.012, wz], [0.8, -2.79, 1.35, 0.012]]) box(shell, [px, 0.07, pz], [sx, 0.07, sz], { c: 0xf6f4ef }, { solid: false, cut: 0.4 });
  // the garden doors: night outside, and a curtain of little lights
  box(shell, [x1 + 0.03, y1 / 2, cz], [0.03, y1 / 2, wz], { c: 0x0c1426, pat: 'night', gloss: 1 }, { cut: 0.25 });
  for (const z of [-2.75, -1.75, -0.75, 0.25, 1.25, 2.25]) box(shell, [x1 - 0.03, y1 / 2, z], [0.035, y1 / 2, 0.045], FRAME, { cut: 0.3 });
  box(shell, [x1 - 0.03, 0.05, -0.25], [0.035, 0.05, 2.5], FRAME, { cut: 0.4 }); box(shell, [x1 - 0.03, 2.42, -0.25], [0.035, 0.1, 2.5], FRAME, { cut: 0.4 });
  box(shell, [x1 - 0.06, y1 / 2, 3.5], [0.06, y1 / 2, 1.2], WALL, { cut: 0.16 });
  for (let i = 0; i < 40; i++) { const z = -2.7 + i * 0.125, n = 7 + Math.floor(rnd(i) * 10); for (let j = 0; j < n; j++) lamps.push({ p: [x1 - 0.09, 2.3 - j * 0.135 - rnd(i, j) * 0.05, z + (rnd(j, i) - 0.5) * 0.03], c: j % 4 ? 0xdbe9ff : 0xffffff, s: 0.5 + rnd(i * 9 + j) * 0.35, set: 'curtain' }); }
  for (const x of [-2.9, -1.4, 0, 1.2]) for (const z of [-1.6, 0.2, 2.2, 3.8]) shell.hard.push({ t: 'lathe', p: [x, y1 - 0.012, z], prof: [[0, 0], [0.055, 0], [0.07, 0.006], [0.075, 0.012]], m: { c: 0xfff6e0, glow: 1 }, seg: 16 });

  // ---------- the lounge ----------
  const lounge = part('lounge');
  box(lounge, [-2.35, 1.42, z0 + 0.04], [0.72, 0.41, 0.03], { c: 0x11131a, gloss: 0.8 }); box(lounge, [-2.35, 1.42, z0 + 0.073], [0.69, 0.385, 0.004], { c: 0xffffff, pat: 'screen', glow: 1 }, { solid: false });
  box(lounge, [-3.6, 0.36, -3.86], [0.36, 0.03, 0.3], OAK, { yaw: 0.0 }); box(lounge, [-3.6, 0.75, -3.86], [0.36, 0.02, 0.3], OAK); box(lounge, [-3.94, 0.38, -3.86], [0.02, 0.36, 0.3], OAK); box(lounge, [-3.26, 0.38, -3.86], [0.02, 0.36, 0.3], OAK); box(lounge, [-3.6, 0.04, -3.86], [0.36, 0.04, 0.3], OAK);
  const SOFA: Mat = { c: 0xa9a69f, pat: 'knit' }, sofa = part('sofa', 0.03, 0.055);
  const soft = (g: Part, p: V3, s: V3, r: number, m: Mat, yaw = 0, tip = 0) => { g.prims.push({ t: 'box', p, s, yaw, tip, r, m }); };
  soft(sofa, [-3.45, 0.24, -1.2], [0.5, 0.16, 1.1], 0.07, SOFA); soft(sofa, [-3.85, 0.5, -1.2], [0.14, 0.38, 1.15], 0.1, SOFA); soft(sofa, [-3.42, 0.34, -2.35], [0.48, 0.28, 0.12], 0.09, SOFA); soft(sofa, [-3.42, 0.34, -0.05], [0.48, 0.28, 0.12], 0.09, SOFA);
  soft(sofa, [-3.62, 0.6, -2.0], [0.07, 0.2, 0.2], 0.06, { c: 0xb8303c, pat: 'knit' }, 0.3, 0.2); soft(sofa, [-3.62, 0.6, -0.5], [0.07, 0.2, 0.2], 0.06, { c: 0x2f6f55, pat: 'dots' }, -0.3, 0.2);
  // a twig reindeer, a robin and a parcel or two on the lounge floor
  const deer = part('deer', 0.02, 0.016), TWIG: Mat = { c: 0x6a4526, pat: 'hair' }, d0: V3 = [-2.75, 0, -3.3], D = (x: number, y: number, z: number): V3 => [d0[0] + x, y, d0[2] + z];
  deer.prims.push({ t: 'ell', p: D(0, 0.36, 0), s: [0.11, 0.12, 0.2], yaw: 0, m: TWIG }, { t: 'cap', a: D(0, 0.42, 0.14), b: D(0, 0.64, 0.24), r: 0.055, q: 0.045, m: TWIG }, { t: 'cap', a: D(0, 0.68, 0.24), b: D(0, 0.64, 0.38), r: 0.062, q: 0.038, m: TWIG }, { t: 'ell', p: D(0, 0.645, 0.42), s: [0.03, 0.028, 0.026], yaw: 0, m: { c: 0xd8232f, gloss: 0.8 } });
  for (const s of [-1, 1]) { for (const z of [-0.13, 0.13]) deer.prims.push({ t: 'cap', a: D(s * 0.06, 0.32, z), b: D(s * 0.075, 0.02, z), r: 0.032, q: 0.024, m: TWIG }); deer.prims.push({ t: 'cap', a: D(s * 0.03, 0.72, 0.22), b: D(s * 0.13, 0.93, 0.18), r: 0.017, q: 0.011, m: TWIG }, { t: 'cap', a: D(s * 0.08, 0.83, 0.2), b: D(s * 0.18, 0.86, 0.24), r: 0.013, q: 0.009, m: TWIG }, { t: 'cap', a: D(s * 0.05, 0.71, 0.2), b: D(s * 0.13, 0.73, 0.17), r: 0.022, q: 0.012, m: TWIG }); }
  deer.prims.push({ t: 'cap', a: D(-0.05, 0.5, 0.2), b: D(0.05, 0.5, 0.2), r: 0.05, q: 0.05, m: { c: 0xc22a35, pat: 'knit' } });
  // the post with lights wound round it
  lathe(lounge, [POST.x, 0, POST.z], [[POST.r, 0], [POST.r, 0.6], [POST.r, 1.2], [POST.r, 1.8], [POST.r, y1]], { c: 0xf4f2ec }, 28);
  for (let i = 0; i < 90; i++) { const a = i * 0.62, y = 0.12 + i * 0.026; lamps.push({ p: [POST.x + Math.cos(a) * (POST.r + 0.012), y, POST.z + Math.sin(a) * (POST.r + 0.012)], c: 0xffe2a0, s: 0.6, set: 'post' }); }

  // ---------- the sideboard, with its cards ----------
  const side = part('sideboard'), sy = 0.83, sz = -2.53;
  box(side, [0.32, sy - 0.02, sz], [0.86, 0.022, 0.25], OAK, { cut: 0.12 }); box(side, [0.32, 0.43, sz - 0.01], [0.83, 0.38, 0.22], OAK, { cut: 0.12 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -0.22 + i * 0.54, y = 0.64 - j * 0.32; box(side, [x, y, sz + 0.215], [0.25, 0.145, 0.012], { ...OAK, c: 0xd69d5b }, { cut: 0.1 }); tube(side, [[x - 0.05, y, sz + 0.23], [x - 0.04, y, sz + 0.255], [x + 0.04, y, sz + 0.255], [x + 0.05, y, sz + 0.23]], 0.007, { c: 0xb9bcc4, gloss: 1 }); }
  const CARDS: [number, number, number, Col, Col][] = [[-0.34, 0.1, 0.14, 0x4a3a7a, 0xe9d9ff], [-0.12, 0.13, 0.1, 0xf2f0ea, 0x2f7a4e], [0.1, 0.09, 0.15, 0x243a7c, 0xf0c45c], [0.3, 0.085, 0.12, 0x1f4a3a, 0xe8c86a], [0.52, 0.1, 0.17, 0xc8431f, 0xffe2a0], [0.74, 0.1, 0.14, 0xf0c9c0, 0xb8303c], [0.96, 0.08, 0.12, 0x9cc7e0, 0xffffff]];
  CARDS.forEach(([x, w, h, c, d], i) => { const z = sz + 0.05 + (i % 2) * 0.05; box(side, [x, sy + h, z], [w, h, 0.004], { c }, { tip: -0.16, yaw: (i % 3 - 1) * 0.12 }); box(side, [x, sy + h, z + 0.007], [w * 0.5, h * 0.55, 0.002], { c: d }, { tip: -0.16, yaw: (i % 3 - 1) * 0.12, solid: false }); });
  box(side, [0.62, sy + 0.2, sz - 0.14], [0.19, 0.2, 0.035], { c: 0x4b2a86, gloss: 0.5 }, { tip: -0.06 }); box(side, [0.62, sy + 0.2, sz - 0.098], [0.13, 0.07, 0.004], { c: 0xe9b949, gloss: 0.8 }, { solid: false, tip: -0.06 });
  // a city at night over it
  box(side, [0.5, 1.92, -2.785], [0.85, 0.3, 0.015], { c: 0x182238 }); for (let i = 0; i < 46; i++) box(side, [-0.3 + i * 0.0355, 1.66 + rnd(i, 3) * 0.13, -2.767], [0.012, 0.03 + rnd(i, 4) * 0.12, 0.003], { c: [0x2b3d66, 0x35507a, 0x24345a, 0x9a7440][i % 4], glow: 0.3 }, { solid: false });

  // ---------- the tree, and what's under it ----------
  const tree = part('tree'), T: V3 = [TREE.x, 0.22, TREE.z]; tree.hard.push({ t: 'tree', p: T, r: TREE.r, h: TREE.h, m: { c: 0x2c6b3c } });
  tree.prims.push({ t: 'cone', p: T, r: TREE.r * 0.86, h: TREE.h, m: { c: 0x2c6b3c } }); lathe(tree, [T[0], 0, T[2]], [[0.17, 0], [0.2, 0.2], [0.18, 0.21], [0, 0.21]], { c: 0x8a2430, pat: 'knit' });
  const BAUB: Col[] = [0xc4202c, 0xd9dde4, 0xc4202c, 0xf4efe6, 0xd8a33a]; const cone = (y: number) => TREE.r * (1 - (y - T[1]) / TREE.h);
  for (let i = 0; i < 74; i++) { const f = (i + 0.5) / 74, y = T[1] + 0.12 + Math.pow(f, 1.25) * TREE.h * 0.8, a = i * 2.399, r = cone(y) * 1.0 + 0.012, b = 0.026 + rnd(i) * 0.014, p: V3 = [T[0] + Math.cos(a) * r, y - 0.03, T[2] + Math.sin(a) * r]; tree.hard.push({ t: 'lathe', p: [p[0], p[1] - b, p[2]], prof: ball(b, 8), m: { c: BAUB[i % 5], gloss: 1 }, seg: 12 }); }
  for (let i = 0; i < 210; i++) { const f = (i + 0.5) / 210, y = T[1] + 0.08 + Math.pow(f, 1.3) * TREE.h * 0.88, a = i * 2.399 + 1, r = cone(y) * (0.9 + rnd(i, 2) * 0.16); lamps.push({ p: [T[0] + Math.cos(a) * r, y, T[2] + Math.sin(a) * r], c: 0xffc861, s: 0.6 + rnd(i) * 0.4, set: 'tree' }); }
  { const y = T[1] + TREE.h; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + Math.PI / 2; tree.hard.push({ t: 'tube', path: [[T[0], y + 0.05, T[2]], [T[0] + Math.cos(a) * 0.1, y + 0.05 + Math.sin(a) * 0.1, T[2]]], r: 0.016, m: { c: 0xffd566, glow: 0.9 }, seg: 5 }); } }
  const gift = (x: number, z: number, w: number, h: number, d: number, c: Col, rib: Col, yaw: number, pat: Pat = 'plain') => {
    const g = tree, e = 0.004; box(g, [x, h / 2, z], [w / 2, h / 2, d / 2], { c, pat, gloss: 0.3 }, { yaw }); box(g, [x, h / 2, z], [w * 0.07, h / 2 + e, d / 2 + e], { c: rib, gloss: 0.5 }, { yaw, solid: false }); box(g, [x, h / 2, z], [w / 2 + e, h / 2 + e, d * 0.07], { c: rib, gloss: 0.5 }, { yaw, solid: false });
    for (const s of [-1, 1]) { const o = turnY([s * w * 0.17, 0, 0], yaw), q = turnY([s * w * 0.09, 0, d * 0.09], yaw); tube(g, [[x, h, z], [x + q[0], h + w * 0.16, z + q[2]], [x + o[0] * 1.5, h + w * 0.13, z + o[2] * 1.5], [x, h + 0.01, z]], 0.012, { c: rib, gloss: 0.5 }); }
  };
  gift(1.0, -1.35, 0.32, 0.2, 0.26, 0xc4202c, 0xf5e6c0, 0.3); gift(1.42, -1.22, 0.26, 0.3, 0.26, 0x24603f, 0xe8b93c, -0.2, 'dots'); gift(1.8, -1.42, 0.3, 0.16, 0.22, 0x2f4f96, 0xe6edf7, 0.5); gift(0.72, -1.72, 0.22, 0.26, 0.2, 0xf1ece2, 0xc4202c, 0.1, 'dots'); gift(-3.0, -2.75, 0.34, 0.24, 0.3, 0x6a3a92, 0xf0c75a, 0.4); gift(-2.3, -3.6, 0.26, 0.18, 0.3, 0xc4202c, 0xf5e6c0, -0.3, 'stripes');

  // ---------- the kitchen ----------
  const kit = part('kitchen'), DOOR: Mat = { c: 0x6a6c72, pat: 'concrete', gloss: 0.15 }, TOP: Mat = { c: 0xf4f3f0, gloss: 0.6 }, STEEL: Mat = { c: 0xb9bec6, gloss: 1 }, DARK: Mat = { c: 0x17181c, gloss: 0.8 };
  box(kit, [-0.35, 0.45, 4.4], [2.43, 0.45, 0.3], DOOR, { cut: 0.16 }); box(kit, [-0.35, 0.92, 4.38], [2.45, 0.02, 0.33], TOP, { cut: 0.12 });
  box(kit, [1.75, 0.45, 3.55], [0.33, 0.45, 0.6], DOOR, { cut: 0.16 }); box(kit, [1.74, 0.92, 3.55], [0.35, 0.02, 0.62], TOP, { cut: 0.12 });
  for (let i = 0; i < 6; i++) box(kit, [-2.3 + i * 0.62, 0.47, 4.095], [0.3, 0.4, 0.008], { ...DOOR, c: 0x74767d }, { cut: 0.15, solid: false });
  for (let i = 0; i < 5; i++) box(kit, [-2.25 + i * 0.62, 2.02, 4.52], [0.305, 0.4, 0.17], { ...DOOR, c: 0x74767d }, { cut: 0.16 });
  box(kit, [-3.2, 1.2, 4.38], [0.36, 1.2, 0.32], DOOR, { cut: 0.16 }); for (const [y, h] of [[1.42, 0.3], [0.85, 0.24]]) { box(kit, [-3.2, y, 4.05], [0.31, h, 0.012], DARK, { cut: 0.2 }); tube(kit, [[-3.45, y + h - 0.06, 4.0], [-2.95, y + h - 0.06, 4.0]], 0.012, STEEL); } box(kit, [-3.2, 1.5, 3.985], [0.17, 0.17, 0.008], { c: 0xc4202c, pat: 'knit' }, { solid: false }); box(kit, [-3.2, 1.5, 3.976], [0.172, 0.022, 0.004], { c: 0x1c1c1e }, { solid: false }); box(kit, [-3.2, 1.5, 3.972], [0.03, 0.03, 0.004], { c: 0xe9b949, gloss: 0.8 }, { solid: false });
  box(kit, [-1.3, 1.27, 4.685], [0.55, 0.32, 0.012], { c: 0x14161f, pat: 'chilli', gloss: 0.7 }); box(kit, [-1.3, 0.945, 4.38], [0.36, 0.006, 0.25], DARK);
  // the window, with its blind
  box(kit, [0.95, 1.5, 4.69], [0.52, 0.45, 0.015], { c: 0x10192c, gloss: 1 }); for (const x of [0.43, 0.95, 1.47]) box(kit, [x, 1.5, 4.665], [0.03, 0.48, 0.02], { c: 0xf6f5f1 }); for (const y of [1.04, 1.96]) box(kit, [0.95, y, 4.665], [0.55, 0.03, 0.02], { c: 0xf6f5f1 });
  for (let i = 0; i < 3; i++) box(kit, [0.95, 2.18 - i * 0.1, 4.62 + i * 0.012], [0.58, 0.07, 0.025], { c: 0xe9d9b0, pat: 'floral' }, { cut: 0.2 });
  box(kit, [1.985, 1.62, 3.3], [0.012, 0.3, 0.16], { c: 0x6fa3c4 }); box(kit, [1.97, 1.65, 3.3], [0.006, 0.18, 0.1], { c: 0xf0d9a8 }, { solid: false }); box(kit, [1.963, 1.6, 3.3], [0.004, 0.09, 0.05], { c: 0xb7532f }, { solid: false });
  // pans, bottles, fruit
  const pan = (x: number, z: number, r: number, h: number, y = 0.94) => { lathe(kit, [x, y, z], [[0, 0], [r, 0.004], [r, h * 0.5], [r, h], [r * 1.05, h], [r * 0.9, h + 0.015], [r * 0.2, h + 0.03], [0.012, h + 0.035], [0.016, h + 0.055], [0, h + 0.06]], STEEL, 22); };
  pan(-0.55, 4.42, 0.09, 0.08); pan(-0.3, 4.45, 0.11, 0.12); pan(-0.06, 4.42, 0.08, 0.1); pan(-1.45, 4.42, 0.1, 0.1, 0.952);
  const bottle = (g: Part, x: number, z: number, y: number, h: number, c: Col, lab: Col) => { const r = h * 0.125; lathe(g, [x, y, z], [[0, 0], [r, 0.003], [r, h * 0.55], [r * 0.9, h * 0.63], [r * 0.4, h * 0.75], [r * 0.38, h * 0.97], [r * 0.45, h], [0, h]], { c, gloss: 1 }, 16); g.hard.push({ t: 'lathe', p: [x, y, z], prof: [[r * 1.02, h * 0.16], [r * 1.02, h * 0.46]], m: { c: lab }, seg: 16 }, { t: 'lathe', p: [x, y, z], prof: [[r * 0.5, h * 0.84], [r * 0.5, h * 1.005], [0, h * 1.005]], m: { c: lab, gloss: 0.6 }, seg: 12 }); };
  bottle(kit, 0.22, 4.4, 0.94, 0.32, 0x1f3a24, 0xe9b949); bottle(kit, 0.34, 4.45, 0.94, 0.3, 0x3a1420, 0xf1ece2); bottle(kit, 1.62, 3.75, 0.94, 0.31, 0x1f3a24, 0xf1ece2);
  lathe(kit, [1.7, 0.94, 3.2], [[0.05, 0], [0.09, 0.02], [0.14, 0.07], [0.15, 0.09], [0.135, 0.085], [0.06, 0.03], [0, 0.028]], { c: 0xe6c93c, gloss: 0.6 }, 22);
  const fruit = part('fruit', 0.004, 0.012); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const f = (q: number): V3 => [1.63 + i * 0.035, 1.0 + Math.sin(q * 0.75) * 0.05, 3.1 + q * 0.055]; fruit.prims.push({ t: 'cap', a: f(j), b: f(j + 1), r: j ? 0.018 : 0.011, q: j < 3 ? 0.018 : 0.009, m: { c: 0xf2cf3a } }); }
  // the island: stools, a turkey and all the trimmings
  box(kit, [-1.75, 0.45, 2.95], [1.15, 0.45, 0.33], DOOR, { cut: 0.16 }); box(kit, [-1.75, 0.92, 2.9], [1.25, 0.022, 0.48], TOP, { cut: 0.12 });
  const plate = (g: Part, x: number, z: number, y: number, r: number, m: Mat) => lathe(g, [x, y, z], [[r * 0.65, 0], [r, 0.016], [r, 0.02], [r * 0.97, 0.02], [r * 0.7, 0.011], [r * 0.62, 0.006], [0, 0.006]], m, 36);
  plate(kit, -1.6, 2.9, 0.942, 0.24, { c: 0xf4f3f0, gloss: 0.6 });
  const bird = part('turkey', 0.02, 0.014), ROAST: Mat = { c: 0xb8692a, gloss: 0.7 }; bird.prims.push({ t: 'ell', p: [-1.6, 1.05, 2.9], s: [0.15, 0.1, 0.115], yaw: 0, m: ROAST }); for (const s of [-1, 1]) bird.prims.push({ t: 'cap', a: [-1.55, 1.05, 2.9 + s * 0.09], b: [-1.42, 1.1, 2.9 + s * 0.06], r: 0.05, q: 0.02, m: ROAST }, { t: 'cap', a: [-1.42, 1.1, 2.9 + s * 0.06], b: [-1.37, 1.115, 2.9 + s * 0.05], r: 0.012, q: 0.016, m: { c: 0xf2e6cf } });
  for (let i = 0; i < 11; i++) { const a = i * 0.571; bird.prims.push({ t: 'ell', p: [-1.6 + Math.cos(a) * 0.19, 0.975, 2.9 + Math.sin(a) * 0.17], s: [0.025, 0.023, 0.025], yaw: 0, m: { c: i % 3 ? 0x5d9a3c : 0xd8a04a, gloss: 0.4 } }); }
  box(kit, [-2.35, 0.97, 2.95], [0.17, 0.03, 0.11], { c: 0xa8451f, gloss: 0.4 }); box(kit, [-2.35, 0.99, 2.95], [0.155, 0.02, 0.095], { c: 0xd9a24e, pat: 'dots' }, { solid: false }); lathe(kit, [-1.05, 0.942, 2.78], [[0.05, 0], [0.085, 0.05], [0.09, 0.07], [0.08, 0.065], [0, 0.05]], { c: 0xf4f3f0, gloss: 0.6 }); bottle(kit, -0.8, 3.02, 0.942, 0.24, 0xc9a04a, 0xf1ece2); plate(kit, -2.72, 2.8, 0.942, 0.12, { c: 0xf4f3f0, gloss: 0.6 });
  const stools = part('stools', 0.03, 0.022); for (const x of [-2.45, -1.75, -1.05]) { stools.prims.push({ t: 'ell', p: [x, 0.66, 2.18], s: [0.2, 0.045, 0.18], yaw: 0, m: { c: 0xd9d4ca, pat: 'leather' } }, { t: 'box', p: [x, 0.76, 2.03], s: [0.17, 0.09, 0.012], yaw: 0, tip: -0.15, r: 0.03, m: { c: 0xd9d4ca, pat: 'leather' } }); lathe(kit, [x, 0, 2.18], [[0.19, 0], [0.18, 0.015], [0.03, 0.03], [0.025, 0.3], [0.025, 0.62]], STEEL, 20, false); kit.prims.push({ t: 'cyl', p: [x, 0, 2.18], r: 0.03, h: 0.62, m: STEEL }); }

  // ---------- the table and everything on it ----------
  const tab = part('table'), Y = TABLE.y; tab.hard.push({ t: 'cloth', m: { c: 0xa3a4ad, pat: 'cloth', gloss: 0.25 } }, { t: 'runner', m: { c: 0x7c1420, pat: 'runner', gloss: 0.45 } });
  tab.prims.push({ t: 'box', p: [0, Y - 0.17, TABLE.z], s: [TABLE.hx, 0.17, TABLE.hz], yaw: 0, tip: 0, r: 0.16, m: { c: 0xb9bac0 } });
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(tab, [s * 0.4, 0.2, TABLE.z + e * 1.1], [0.035, 0.2, 0.035], OAK);
  const GOLD: Mat = { c: 0xd9a441, gloss: 0.9 }, PLATES: [number, number][] = [[0.02, 0.98], [-0.36, 0.3], [0.36, 0.5], [0.36, -0.36], [-0.35, -0.62], [0.33, -1.1]]; for (const [x, z] of PLATES) plate(tab, x, z, Y + 0.002, 0.165, GOLD);
  const GLASS: Mat = { c: 0xdfeaf5, pat: 'glass', gloss: 1 };
  const flute = (x: number, z: number, c: Col, fill = 0.5) => { lathe(tab, [x, Y, z], [[0.034, 0], [0.03, 0.003], [0.005, 0.01], [0.004, 0.09], [0.016, 0.105], [0.025, 0.15], [0.027, 0.2], [0.024, 0.235]], GLASS, 18); tab.hard.push({ t: 'lathe', p: [x, Y, z], prof: [[0, 0.1], [0.014, 0.106], [0.023, 0.15], [0.0245, 0.15 + 0.08 * fill], [0, 0.15 + 0.08 * fill]], m: { c, gloss: 0.8 }, seg: 16 }); };
  flute(0.27, 0.19, 0xe9cf6a, 0.3); flute(0.2, -0.62, 0xe9cf6a, 0.1); flute(-0.24, 0.02, 0xf5a31a, 0.6);
  const tumbler = (x: number, z: number) => { lathe(tab, [x, Y, z], [[0, 0.008], [0.03, 0.008], [0.03, 0], [0.032, 0.002], [0.04, 0.13], [0.038, 0.13], [0.03, 0.012]], GLASS, 18); tab.hard.push({ t: 'lathe', p: [x, Y, z], prof: [[0.033, 0.055], [0, 0.055]], m: { c: 0xcfe2f2, gloss: 1 }, seg: 18 }); }; tumbler(0.16, -0.36); tumbler(-0.13, -0.78); tumbler(-0.3, -1.12);
  lathe(tab, [-0.2, Y, 0.62], [[0.038, 0], [0.034, 0.003], [0.005, 0.01], [0.0045, 0.085], [0.02, 0.095], [0.042, 0.13], [0.045, 0.16], [0.036, 0.215]], GLASS, 22); tab.hard.push({ t: 'lathe', p: [-0.2, Y, 0.62], prof: [[0, 0.092], [0.018, 0.097], [0.04, 0.13], [0.0425, 0.15], [0, 0.15]], m: { c: 0x5a0f22, gloss: 0.9 }, seg: 20 });
  // the board game they are playing: a green tray, a little field with a fence, and a pink pig
  const gz = -0.05, gx = 0.03, GRN: Mat = { c: 0x4fae3a }, BOXW: Mat = { c: 0xf3f1ec, pat: 'dots' }; box(tab, [gx, Y + 0.008, gz], [0.135, 0.006, 0.135], GRN); for (const s of [-1, 1]) { box(tab, [gx + s * 0.137, Y + 0.03, gz], [0.004, 0.03, 0.14], BOXW); box(tab, [gx, Y + 0.03, gz + s * 0.137], [0.14, 0.03, 0.004], BOXW); } box(tab, [gx, Y + 0.025, gz - 0.05], [0.133, 0.02, 0.003], GRN); box(tab, [gx - 0.03, Y + 0.025, gz - 0.095], [0.003, 0.02, 0.042], GRN);
  for (let i = 0; i < 22; i++) tab.hard.push({ t: 'lathe', p: [gx - 0.1 + rnd(i) * 0.2, Y + 0.015 + (i % 3) * 0.003, gz - 0.02 + rnd(i, 1) * 0.13], prof: [[0.0125, 0], [0.0115, 0.004], [0, 0.004]], m: { c: i % 3 ? 0x9fd8c8 : 0x5a4a92 }, seg: 12 });
  box(tab, [0.0, Y + 0.004, 0.36], [0.1, 0.003, 0.085], { c: 0x3d9a4a }, { yaw: 0.2 }); for (let i = 0; i < 26; i++) { const e = i / 26 * 4, q = Math.floor(e), f = (e - q) * 2 - 1, l: V3 = q === 0 ? [f * 0.065, 0, -0.05] : q === 1 ? [0.065, 0, f * 0.05] : q === 2 ? [-f * 0.065, 0, 0.05] : [-0.065, 0, -f * 0.05], o = turnY(l, 0.2); box(tab, [o[0], Y + 0.022, 0.36 + o[2]], [0.0045, 0.018, 0.0025], { c: 0x7d7f8c }, { yaw: 0.2 + (q % 2) * 1.57, solid: false }); }
  const pig = part('pig', 0.006, 0.006), PK: Mat = { c: 0xf05c9c, gloss: 0.4 }, P = (x: number, y: number, z: number): V3 => [0.14 + x, Y + 0.022 + y, 0.83 + z]; pig.prims.push({ t: 'ell', p: P(0, 0.034, 0), s: [0.021, 0.02, 0.032], yaw: 0, m: PK }, { t: 'ell', p: P(0, 0.05, -0.034), s: [0.016, 0.015, 0.015], yaw: 0, m: PK }, { t: 'cap', a: P(0, 0.047, -0.046), b: P(0, 0.047, -0.052), r: 0.008, q: 0.008, m: { c: 0xff8dbd } }); for (const s of [-1, 1]) for (const z of [-0.02, 0.02]) pig.prims.push({ t: 'cap', a: P(s * 0.011, 0.02, z), b: P(s * 0.012, 0.0, z), r: 0.007, q: 0.007, m: PK }); for (const s of [-1, 1]) pig.prims.push({ t: 'cap', a: P(s * 0.009, 0.06, -0.03), b: P(s * 0.014, 0.071, -0.032), r: 0.005, q: 0.003, m: PK });
  // phones, a remote, books, napkins, pens
  const slab = (x: number, z: number, y: number, s: V3, yaw: number, m: Mat) => box(tab, [x, Y + y, z], s, m, { yaw }); slab(0.42, 0.88, 0.006, [0.038, 0.005, 0.078], 1.25, DARK); slab(-0.3, 0.78, 0.007, [0.04, 0.007, 0.08], 0.7, { c: 0xa08cc8, gloss: 0.4 });
  slab(-0.33, -0.2, 0.012, [0.075, 0.012, 0.11], 0.35, { c: 0x23507a }); slab(-0.32, -0.21, 0.035, [0.07, 0.011, 0.105], 0.15, { c: 0xd08a4a }); slab(-0.32, -0.2, 0.053, [0.024, 0.007, 0.095], -0.1, DARK); slab(-0.08, -1.05, 0.004, [0.07, 0.004, 0.07], 0.4, { c: 0xc4202c, pat: 'dots' }); slab(0.15, -1.32, 0.004, [0.1, 0.003, 0.05], 0.2, { c: 0xc4202c }); slab(0.03, 0.95, 0.028, [0.004, 0.004, 0.065], 0.9, DARK); slab(0.4, 0.46, 0.028, [0.004, 0.004, 0.06], -0.7, { c: 0xf4f3f0 }); for (let i = 0; i < 4; i++) slab(-0.42 + i * 0.006, 0.12 - i * 0.02, 0.005 + i * 0.002, [0.03, 0.001, 0.045], 0.3 + i * 0.25, { c: 0xf7f6f2 });

  // ---------- chairs ----------
  const CH: Mat = { c: 0x6b6d73, pat: 'leather', gloss: 0.35 }, chrome = part('chrome'); let nc = 0;
  const chair = (x: number, z: number, yaw: number) => { const g = part('chair' + nc++, 0.03, 0.024), at = (v: V3): V3 => { const o = turnY(v, yaw); return [x + o[0], v[1], z + o[2]]; };
    g.prims.push({ t: 'box', p: at([0, 0.455, 0.02]), s: [0.2, 0.03, 0.2], yaw, tip: 0, r: 0.03, m: CH }, { t: 'box', p: at([0, 0.76, -0.235]), s: [0.195, 0.29, 0.016], yaw, tip: -0.13, r: 0.03, m: CH });
    for (const s of [-1, 1]) tube(chrome, [at([s * 0.18, 0.44, -0.1]), at([s * 0.18, 0.435, 0.2]), at([s * 0.18, 0.4, 0.235]), at([s * 0.18, 0.04, 0.2]), at([s * 0.18, 0.014, 0.16]), at([s * 0.18, 0.014, -0.24])], 0.012, STEEL, 8, true); tube(chrome, [at([-0.18, 0.014, -0.24]), at([0.18, 0.014, -0.24])], 0.012, STEEL, 8); };
  SEATS.forEach(s => { const o = turnY([0, 0, -0.03], s.yaw); chair(s.x + o[0], s.z + o[2], s.yaw); }); chair(-0.92, -0.62, Math.PI / 2 + 0.12); chair(0.05, -1.98, 0.08); chair(0.96, -1.18, -Math.PI / 2 - 0.1); chair(-1.5, -3.2, 0.5);
  // a Santa hat over the back of one
  const hat = part('hat', 0.02, 0.014), RED: Mat = { c: 0xc4141f, pat: 'knit' }, FUR: Mat = { c: 0xf7f5f0, pat: 'knit' }; hat.prims.push({ t: 'cap', a: [1.2, 1.04, -1.27], b: [1.24, 0.99, -1.05], r: 0.085, q: 0.07, m: RED }, { t: 'cap', a: [1.24, 0.99, -1.05], b: [1.33, 0.78, -0.98], r: 0.065, q: 0.03, m: RED }, { t: 'ell', p: [1.335, 0.735, -0.975], s: [0.045, 0.045, 0.045], yaw: 0, m: FUR }, { t: 'cap', a: [1.19, 1.0, -1.36], b: [1.22, 0.93, -1.18], r: 0.034, q: 0.034, m: FUR });
  // toys on the chair by the television
  const toys = part('toys', 0.012, 0.018); for (const [x, c, d] of [[-1.62, 0xe38a2c, 0xf6d9a8], [-1.4, 0xf2c23a, 0xc4202c]] as [number, Col, Col][]) { const m: Mat = { c, pat: 'knit' }, n: Mat = { c: d, pat: 'knit' }; toys.prims.push({ t: 'ell', p: [x, 0.58, -3.2], s: [0.08, 0.1, 0.07], yaw: 0, m: n }, { t: 'ell', p: [x, 0.74, -3.17], s: [0.075, 0.07, 0.07], yaw: 0, m }, { t: 'ell', p: [x, 0.725, -3.1], s: [0.035, 0.028, 0.03], yaw: 0, m: n }); for (const s of [-1, 1]) toys.prims.push({ t: 'ell', p: [x + s * 0.055, 0.8, -3.18], s: [0.026, 0.026, 0.016], yaw: 0, m }, { t: 'cap', a: [x + s * 0.06, 0.62, -3.17], b: [x + s * 0.1, 0.54, -3.1], r: 0.026, q: 0.03, m }, { t: 'cap', a: [x + s * 0.04, 0.52, -3.16], b: [x + s * 0.06, 0.51, -3.02], r: 0.034, q: 0.036, m }); }

  looks.forEach((l, i) => giant(l, i));
  return { parts, lamps, eyes };

  // ---------- a giant ----------
  function giant(l: Look, i: number) {
    const st = SEATS[i], w = l.wide, at = (x: number, y: number, z: number): V3 => { const o = turnY([x, y, z], st.yaw); return [st.x + o[0], y, st.z + o[2]]; };
    const SKIN: Mat = { c: l.skin }, TOPM: Mat = l.top, SLV: Mat = l.sleeve || l.top, LEGS: Mat = l.legs, SHOE: Mat = { c: l.shoe, gloss: 0.3 }, HAIR: Mat = { c: l.hair, pat: 'hair' };
    let flat: Wrap | undefined; const cap = (g: Part, a: V3, b: V3, r: number, q: number, m: Mat) => g.prims.push({ t: 'cap', a, b, r, q, m, flat }), ell = (g: Part, p: V3, s: V3, m: Mat) => g.prims.push({ t: 'ell', p, s, yaw: st.yaw, m, flat });
    const body = part('body' + i, 0.045, 0.02);
    const TORSO = l.vest || TOPM; ell(body, at(0, 0.58, -0.02), [0.185 * w, 0.13, 0.16], LEGS); flat = { p: at(0, 0, 0), yaw: st.yaw };
    cap(body, at(0, 0.62, -0.02), at(0, 0.98, 0.0), 0.165 * w, 0.17 * w, TORSO); cap(body, at(-0.13 * w, 1.03, -0.01), at(0.13 * w, 1.03, -0.01), 0.085, 0.085, TORSO); if (l.chest) cap(body, at(-0.075, 0.93, 0.12), at(0.075, 0.93, 0.12), 0.075, 0.075, TORSO); if (l.belly) ell(body, at(0, 0.76, 0.055), [0.185 * w, 0.17, 0.17], TORSO); if (l.vest) cap(body, at(0, 1.05, -0.05), at(0, 1.09, -0.05), 0.105, 0.095, TORSO); flat = undefined;
    for (const s of [-1, 1]) { cap(body, at(s * 0.1, 0.57, 0.02), at(s * 0.12, 0.54, 0.4), 0.092, 0.07, LEGS); cap(body, at(s * 0.12, 0.54, 0.4), at(s * 0.12, 0.1, 0.36), 0.066, 0.045, LEGS); cap(body, at(s * 0.12, 0.05, 0.36), at(s * 0.13, 0.04, 0.5), 0.048, 0.042, SHOE); }
    if (l.skirt) { cap(body, at(0, 0.56, 0.05), at(0, 0.5, 0.4), 0.17, 0.17, LEGS); }
    if (l.scarf) { ell(body, at(0, 1.1, 0.01), [0.1, 0.045, 0.095], l.scarf); cap(body, at(0.02, 1.06, 0.12), at(0.05, 0.86, 0.19), 0.03, 0.035, l.scarf); }
    const arm = (g: Part, hd: Part, s: number, elbow: V3, hand: V3, to: V3) => { // to: which way the fingers point
      const S = at(s * 0.215 * w, 1.0, 0), E = at(...elbow), H = at(...hand); cap(g, S, E, 0.072, 0.058, SLV); cap(g, E, H, 0.056, 0.036, l.fore || SLV); if (l.cuff) { const f = (k: number): V3 => [E[0] + (H[0] - E[0]) * k, E[1] + (H[1] - E[1]) * k, E[2] + (H[2] - E[2]) * k]; cap(g, f(0.9), f(0.98), 0.042, 0.042, { c: l.cuff, pat: 'knit' }); }
      const fw = turnY(to, st.yaw), P = (k: number, side: number, up: number): V3 => { const r = turnY([1, 0, 0], st.yaw); return [H[0] + fw[0] * k + r[0] * side, H[1] + fw[1] * k + up, H[2] + fw[2] * k + r[2] * side]; };
cap(hd, P(-0.01, 0, 0), P(0.035, 0, 0.002), 0.029, 0.031, SKIN); for (const e of [-0.02, 0, 0.02]) cap(hd, P(0.035, e, 0.002), P(0.07, e * 1.1, 0.003), 0.017, 0.016, SKIN); for (let f = 0; f < 4; f++) { const q = (f - 1.5) * 0.0215; cap(hd, P(0.07, q, 0.004), P(0.105, q * 1.18, 0.001), 0.0118, 0.0112, SKIN); cap(hd, P(0.105, q * 1.18, 0.001), P(0.139 - Math.abs(f - 1.4) * 0.009, q * 1.22, -0.011), 0.0112, 0.0102, SKIN); } cap(hd, P(0.02, -s * 0.03, 0), P(0.055, -s * 0.052, 0.002), 0.0155, 0.0135, SKIN); cap(hd, P(0.055, -s * 0.052, 0.002), P(0.088, -s * 0.056, 0), 0.013, 0.011, SKIN);
    };
    const p = POSE[i], sh: V3 = at(-0.215 * w, 1.0, 0); arm(body, part('hand' + i, 0.007, 0.0085), 1, p.l[0], p.l[1], p.l[2]);
    const mv = part('arm' + i, 0.03, 0.017, ('arm' + i) as Move, sh); arm(mv, part('grip' + i, 0.007, 0.0085, ('arm' + i) as Move, sh), -1, p.r[0], p.r[1], p.r[2]);
    cap(body, at(0, 1.06, -0.01), at(0, 1.16, 0.005), 0.062, 0.056, SKIN); if (l.collar) ell(body, at(0, 1.075, 0), [0.088, 0.03, 0.085], { ...TOPM, c: l.collar });
    // the head: larger than life, as in a cartoon
    const hy = 1.33, head = part('head' + i, 0.018, l.cut === 'long' ? 0.0105 : 0.009, ('head' + i) as Move, at(0, 1.14, 0)), h = (x: number, y: number, z: number): V3 => at(x, hy + y, z);
    ell(head, h(0, 0.02, 0.0), [0.128, 0.142, 0.135], SKIN); ell(head, h(0, -0.065, 0.022), [0.098, 0.085, 0.102], SKIN); for (const s of [-1, 1]) { ell(head, h(s * 0.055, -0.045, 0.088), [0.038, 0.033, 0.034], { c: l.cheek }); ell(head, h(s * 0.13, 0.0, 0.0), [0.02, 0.036, 0.026], SKIN); cap(head, h(s * 0.03, 0.074 + l.brow, 0.135), h(s * 0.078, 0.063 + l.brow, 0.116), 0.0085, 0.006, { c: l.brows }); }
    ell(head, h(0, -0.012, 0.142), [0.0205 * l.nose, 0.023, 0.026], { c: l.cheek }); cap(head, h(0, 0.02, 0.13), h(0, -0.008, 0.142), 0.012, 0.016, SKIN);
    { const smile = (y: number, w: number, z: number, up: number) => Array.from({ length: 9 }, (_, k): V3 => { const a = k / 4 - 1; return h(a * w, y + a * a * up, z - a * a * w * 0.42); }), L: Mat = { c: l.lips };
      if (l.laugh) { ell(head, h(0, -0.076, 0.112), [0.037, 0.024, 0.021], { c: 0x4a0d16 }); head.hard.push({ t: 'tube', path: smile(-0.068, 0.034, 0.1325, 0.012), r: 0.0062, m: { c: 0xffffff, gloss: 0.5 }, seg: 6 }, { t: 'tube', path: smile(-0.061, 0.044, 0.1315, 0.012), r: 0.0042, m: L, seg: 6 }, { t: 'tube', path: smile(-0.099, 0.041, 0.127, 0.044), r: 0.0048, m: L, seg: 6 }); } else head.hard.push({ t: 'tube', path: smile(-0.083, 0.046, 0.1255, 0.02), r: 0.0052, m: L, seg: 6 }); }
    hair(l, head, h, HAIR, cap, ell);
    for (const s of [-1, 1]) eyes.push({ p: h(s * 0.048, 0.022, 0.108), r: 0.0275, yaw: st.yaw, head: i, iris: l.iris, lid: l.lid });
    if (l.glasses) { const G: Mat = { c: l.glasses, gloss: 0.6 }; for (const s of [-1, 1]) { const ring: V3[] = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.2832, x = Math.cos(a), y = Math.sin(a), sq = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.7); ring.push(h(s * 0.05 + sq(x) * 0.041, 0.017 + sq(y) * 0.031, 0.151 - Math.abs(s * 0.05 + sq(x) * 0.041) * 0.12)); } head.hard.push({ t: 'tube', path: ring, r: 0.0042, m: G, seg: 6 }, { t: 'tube', path: [h(s * 0.09, 0.025, 0.14), h(s * 0.135, 0.028, 0.08), h(s * 0.143, 0.022, -0.01)], r: 0.004, m: G, seg: 6 }); } head.hard.push({ t: 'tube', path: [h(-0.01, 0.024, 0.149), h(0, 0.028, 0.153), h(0.01, 0.024, 0.149)], r: 0.004, m: G, seg: 6 }); }
    if (l.hat) { cap(head, h(0, 0.095, -0.01), h(0.0, 0.12, -0.02), 0.142, 0.12, { c: 0xc4141f, pat: 'knit' }); cap(head, h(0, 0.15, -0.02), h(0.07, 0.27, -0.06), 0.1, 0.05, { c: 0xc4141f, pat: 'knit' }); cap(head, h(0.07, 0.27, -0.06), h(0.17, 0.2, -0.1), 0.05, 0.024, { c: 0xc4141f, pat: 'knit' }); ell(head, h(0.185, 0.165, -0.105), [0.036, 0.036, 0.036], { c: 0xf7f5f0, pat: 'knit' }); for (let k = 0; k < 14; k++) { const f = (q: number): V3 => { const a = q / 14 * 6.2832; return h(Math.sin(a) * 0.136, 0.092 + Math.cos(a) * 0.012, Math.cos(a) * 0.142 - 0.005); }; cap(head, f(k), f(k + 1), 0.024, 0.024, { c: 0xf7f5f0, pat: 'knit' }); } }
  }
  function hair(l: Look, g: Part, h: (x: number, y: number, z: number) => V3, m: Mat, cap: (g: Part, a: V3, b: V3, r: number, q: number, m: Mat) => void, ell: (g: Part, p: V3, s: V3, m: Mat) => void) {
    const crown = () => { ell(g, h(0, 0.062, -0.03), [0.143, 0.122, 0.138], m); ell(g, h(0, 0.0, -0.055), [0.137, 0.135, 0.108], m); };
    if (l.cut === 'long') { crown(); for (const s of [-1, 1]) { cap(g, h(s * 0.03, 0.15, 0.06), h(s * 0.122, 0.05, 0.055), 0.036, 0.034, m); cap(g, h(s * 0.125, 0.05, 0.03), h(s * 0.142, -0.14, 0.035), 0.037, 0.038, m); cap(g, h(s * 0.142, -0.14, 0.035), h(s * 0.12, -0.36, 0.085), 0.04, 0.026, m); cap(g, h(s * 0.09, 0, -0.1), h(s * 0.1, -0.4, -0.135), 0.07, 0.038, m); } cap(g, h(0, 0, -0.12), h(0, -0.42, -0.165), 0.075, 0.045, m); }
    else if (l.cut === 'bob') { crown(); for (const s of [-1, 1]) { cap(g, h(s * 0.115, 0.07, 0.02), h(s * 0.133, -0.09, 0.02), 0.045, 0.046, m); cap(g, h(s * 0.1, 0, -0.08), h(s * 0.11, -0.11, -0.065), 0.062, 0.052, m); } cap(g, h(-0.06, 0, -0.11), h(-0.06, -0.12, -0.095), 0.06, 0.05, m); cap(g, h(0.06, 0, -0.11), h(0.06, -0.12, -0.095), 0.06, 0.05, m); for (let k = 0; k < 6; k++) cap(g, h(-0.055 + k * 0.022, 0.138 - Math.abs(k - 2.5) * 0.006, 0.055), h(-0.085 + k * 0.034, 0.098 - Math.abs(k - 2.5) * 0.004, 0.115 - Math.abs(k - 2.5) * 0.012), 0.026, 0.015, m); }
    else if (l.cut === 'curls') { for (let k = 0; k < 46; k++) { const y = 1 - (k / 45) * 1.25, a = k * 2.399, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * r; if (z > 0.45 && y < 0.62) continue; ell(g, h(Math.sin(a) * r * 0.138, 0.03 + y * 0.142, -0.02 + z * 0.132), [0.038, 0.038, 0.038], m); } }
    else { ell(g, h(0, 0.045, -0.045), [0.139, 0.118, 0.115], m); for (const s of [-1, 1]) { cap(g, h(s * 0.122, 0.06, 0.03), h(s * 0.13, -0.015, 0.02), 0.022, 0.014, m); cap(g, h(s * 0.09, 0.02, -0.085), h(s * 0.075, -0.075, -0.085), 0.05, 0.035, m); } cap(g, h(0.05, 0.155, 0.045), h(-0.065, 0.142, 0.075), 0.03, 0.026, m); cap(g, h(0.07, 0.13, 0.06), h(0.1, 0.1, 0.05), 0.026, 0.02, m); }
  }
}
/** the outline of a ball, to spin round */
export function ball(r: number, n: number): [number, number][] { return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.sin(a) * r, r - Math.cos(a) * r]; }); }

/** each giant's arms, left (on their +x side) and right: elbow, wrist, and which way the fingers point, in their own space */
const POSE: { l: [V3, V3, V3]; r: [V3, V3, V3] }[] = [
  { l: [[0.31, 0.82, 0.2], [0.19, 0.815, 0.47], [-0.35, -0.1, 0.93]], r: [[-0.32, 0.83, 0.2], [-0.15, 0.83, 0.53], [0.1, -0.1, 1]] },
  { l: [[0.29, 0.82, 0.2], [0.15, 0.94, 0.4], [-0.3, 0.45, 0.8]], r: [[-0.29, 0.82, 0.2], [-0.13, 0.95, 0.4], [0.3, 0.45, 0.8]] },
  { l: [[0.28, 0.82, 0.24], [0.17, 0.815, 0.5], [-0.2, -0.1, 0.95]], r: [[-0.27, 0.83, 0.28], [-0.14, 1.07, 0.3], [0.45, 0.8, -0.35]] },
  { l: [[0.28, 0.82, 0.22], [0.12, 0.815, 0.46], [-0.6, -0.1, 0.75]], r: [[-0.33, 0.87, 0.2], [-0.33, 1.13, 0.3], [0.1, 0.95, 0.2]] },
];
