// What is hidden in each room, worked out from a seed, so that every screen comes to the same answer without being sent it. No DOM.
// Nothing here says when the door will slam: only the host knows that (engine.ts).
export type Room = 'cellar' | 'nursery' | 'pantry' | 'lift' | 'gallery';
export const ROOMS: Room[] = ['cellar', 'nursery', 'pantry', 'lift', 'gallery'];
/** a steady "random" number from 0 to 1 */
export function die(seed: number, ...k: number[]) { let h = seed | 0; for (const x of k) { h = Math.imul(h ^ (x + 0x9e3779b9), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; }
const ten = (x: number) => Math.round(x / 10) * 10;

// ---------- small things. Each player has their own nine at a time; take one and another turns up somewhere, worth more and slower to pick up ----------
export const SLOTS = 9;
export interface Item { x: number; y: number; val: number; /** seconds */ hold: number; look: number }
export function item(seed: number, who: number, slot: number, gen: number): Item {
  // each slot keeps to its own ninth of the room, so two are never on top of each other
  const x = ((slot % 3) + 0.2 + die(seed, who, slot, gen, 1) * 0.6) / 3, y = (Math.floor(slot / 3) + 0.2 + die(seed, who, slot, gen, 2) * 0.6) / 3;
  return { x, y, val: ten(10 + gen * 6 + die(seed, who, slot, gen, 3) * 20), hold: 0.55 + Math.min(4, gen) * 0.12, look: Math.floor(die(seed, who, slot, gen, 4) * 6) };
}
// ---------- three treasures, the same for everybody. First to hold on long enough has it ----------
export const PRIZES = [{ val: 100, hold: 2.6 }, { val: 160, hold: 4 }, { val: 250, hold: 6 }];
export const prize = (seed: number, k: number) => ({ ...PRIZES[k], x: 0.12 + (((k + die(seed, 77)) % 3) / 3) * 0.66 + die(seed, 70, k) * 0.08, y: 0.16 + die(seed, 71, k) * 0.68 });

// ---------- the nursery: the dolls look round ----------
/** the music box stops this long before they look */
export const HUSHED = 1.1;
/** the k-th time they look round: the music stops at a, they are looking from a + HUSHED to b */
export function looks(seed: number, upTo: number): [number, number][] { const out: [number, number][] = []; let t = 6 + die(seed, 40) * 4; for (let k = 0; t < upTo; k++) { const b = t + HUSHED + 1.4 + die(seed, 41, k) * 1.4; out.push([t, b]); t = b + 3.5 + die(seed, 42, k) * 6; } return out; }
/** which look is on now, if any. stare: they can see you */
export function look(seed: number, t: number): { k: number; stare: boolean; end: number } | null { const l = looks(seed, t + 0.01), k = l.length - 1; return k >= 0 && t < l[k][1] ? { k, stare: t >= l[k][0] + HUSHED, end: l[k][1] } : null; }

// ---------- the pantry: money piles up in your hand for as long as you leave it in the jar ----------
/** a jar hisses this long before it bites */
export const HISS = 0.75;
export const bite = (seed: number, who: number, slot: number, gen: number) => 1.6 + Math.pow(die(seed, who, slot, gen, 5), 1.2) * 4.6;
export const jar = (held: number) => (held < 0.5 ? 0 : ten(12 * Math.pow(held, 1.35)));

// ---------- the lift: the walls ----------
/** how much of the room has gone, 0 to 0.6: a little with time, and more with what everybody has taken */
export const squeeze = (t: number, taken: number, n: number) => Math.min(0.6, t / 160 + taken / (n * 1500));
