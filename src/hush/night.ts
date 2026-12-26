// What a night holds, worked out from a seed: the way the sleigh flies, the wind on the roof, when the sleeper stirs, which bricks stick out.
// The TV, the phones and the host each work out the same, so none of it has to be sent. Times are seconds since the round began. No DOM.

/** steady "random" numbers from a seed, the same everywhere */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const last = new Map<string, unknown>();
/** the last few of these are kept: they are asked for on every picture */
function kept<X>(key: string, make: () => X): X { if (!last.has(key)) { if (last.size > 12) last.clear(); last.set(key, make()); } return last.get(key) as X; }

// ---------- the flight. Heights go from 0, the rooftops, to 1, the top of the sky ----------
/** low: something standing on the ground, so fly over h. Otherwise a storm hanging down to h, so fly under it */
/** top: a storm over it as well, down to here, which leaves a gate to fly through */
export interface Block { t: number; low: boolean; h: number; look: number; top?: number }
export interface Spot { t: number; y: number }
export interface Flight { blocks: Block[]; stars: Spot[]; gifts: Spot[] }
export const FLY = 40, WIDE = 0.34;
/** on the TV: where the sleigh is, how far apart the reindeer are, and how many dots go by in a second */
export const SLEIGH = 330, PACE = 270, apart = (n: number) => Math.min(170, 640 / n);
/** how many seconds ahead of the sleigh each reindeer is. The first in the list leads */
export const ahead = (i: number, n: number) => (310 + (n - 1 - i) * apart(n)) / PACE;
export function flight(seed: number, lvl: number): Flight {
  return kept(`f${seed}/${lvl}`, () => {
    const r = dice(seed), blocks: Block[] = [], stars: Spot[] = [], gifts: Spot[] = [], gap = [3.6, 2.9, 2.65, 2.45, 2.3][lvl], gates = [0, 0.4, 0.45, 0.5, 0.55][lvl], more = 0.1 + lvl * 0.03; let low = r() < 0.5;
    for (let t = 5; t < FLY - 2.5; t += gap * (0.9 + r() * 0.25)) {
      const at = Math.round(t * 100) / 100, look = Math.floor(r() * 3), gate = blocks.length > 1 && r() < gates; if (gate) { const h = 0.16 + r() * 0.4; blocks.push({ t: at, low: true, h, look, top: h + 0.34 - lvl * 0.02 }); continue; }
      blocks.push({ t: at, low, h: low ? 0.5 + r() * more : 0.5 - r() * more, look }); low = r() < 0.75 ? !low : low;
    }
    for (let t = 2.6, n = 0; t < FLY - 1.2; t += 0.72, n++) { const y = Math.max(0.08, Math.min(0.92, way(blocks, t) + Math.sin(n * 0.9) * 0.05)); if (n % 7 === 3) gifts.push({ t, y: way(blocks, t) }); else stars.push({ t, y }); }
    return { blocks, stars, gifts };
  });
}
/** the middle of the gap at a block, and an easy line from one to the next */
const mid = (b: Block) => (b.top ? (b.h + b.top) / 2 : b.low ? b.h + (1 - b.h) * 0.45 : b.h * 0.52);
/** would somebody at this height fly into it? slack: by how much they may */
export const bump = (b: Block, y: number, slack = 0) => (b.low ? y < b.h - slack || (!!b.top && y > b.top + slack) : y > b.h + slack);
export function way(blocks: Block[], t: number): number {
  let a = { t: 0, y: 0.5 }, b = a; for (const x of blocks) { b = { t: x.t, y: mid(x) }; if (x.t >= t) break; a = b; } if (b.t <= a.t || t >= b.t) return b.y;
  const k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))); return a.y + (b.y - a.y) * k * k * (3 - 2 * k);
}

// ---------- the roof ----------
export const ROOF = 45, STEPS = 28;
/** further over than this and you are off the ridge; steadier than STEADY and you can take a step */
export const STEADY = 0.45;
/** how hard the wind pushes, and which way: -1 to 1 */
export function wind(seed: number, lvl: number, t: number): number { const a = (seed % 97) * 0.13, gust = Math.max(0, Math.sin(t * 0.83 + a * 3)); return (Math.sin(t * 0.61 + a) * 0.5 + Math.sin(t * 1.37 + a * 2) * 0.3) * (0.78 + lvl * 0.18) + Math.sin(t * 0.31 + a) * gust * (0.35 + lvl * 0.15); }
/** the lean a moment later. hand: which way you are holding it, -1 to 1. calm: how much the ropes of those already across take off the wind */
export function lean(x: number, hand: number, w: number, calm: number, dt: number) { return x + (x * 0.95 + w * 1.05 * calm + hand * 2.5) * dt; }

// ---------- the sleeper ----------
export const CREEP = 45;
/** how long there is to stop, by level */
export const GRACE = [1, 0.75, 0.65, 0.58, 0.52];
/** when they stir, as [from, to] */
export function stirs(seed: number, lvl: number): [number, number][] {
  return kept(`s${seed}/${lvl}`, () => { const r = dice(seed), out: [number, number][] = []; for (let t = 3.2 + r() * 2.2; t < CREEP - 2; ) { const l = 1.7 + r() * 1.3; out.push([Math.round(t * 100) / 100, Math.round((t + l) * 100) / 100]); t += l + (r() < 0.28 ? 1.3 + r() * 0.5 : 2.6 + r() * (3.6 - lvl * 0.5)); } return out; });
}
/** the same, with the times a noisy room disturbed them. Any that run into each other are one */
export function naps(seed: number, lvl: number, extra: [number, number][]): [number, number][] {
  if (!extra.length) return stirs(seed, lvl); const out: [number, number][] = []; stirs(seed, lvl).concat(extra).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { const l = out[out.length - 1]; if (l && a < l[1] + 0.5) l[1] = Math.max(l[1], b); else out.push([a, b]); }); return out;
}
export const stirring = (seed: number, lvl: number, t: number, extra: [number, number][] = []) => naps(seed, lvl, extra).filter(([a, b]) => t >= a && t < b)[0] || null;

// ---------- the chimney ----------
export const CLIMB = 45, TOP = 34;
/** how far the rope lets you get ahead of whoever is lowest */
export const ROPE = 6;
/** which side the next brick sticks out, for each climber: 0 left, 1 right */
export function brick(seed: number, who: number, n: number): 0 | 1 { return dice(seed * 31 + who * 1013 + n * 7919 + 5)() < 0.5 ? 0 : 1; }
