// Was that in time? Used by the host, which keeps the score, and by each phone, which can't wait to be told. No DOM.
import type { Note } from './rounds';
/** how far out a tap may be, in milliseconds */
export const GREAT = 60, GOOD = 125;
/** a tap: milliseconds after the answer started, and the pad */
export type Tap = [number, number];
export interface Tally { /** for each note: 0 not yet, 1 near enough, 2 spot on */ hits: number[]; /** taps that hit nothing */ extra: number }
export const blank = (n: number): Tally => ({ hits: Array.from({ length: n }, () => 0), extra: 0 });
/** ms a beat; own: which pads are this player's, as bits; any: every pad will do. Marks the tally and says how it went: 0 a miss, 1 good, 2 great */
export function tap(notes: Note[], y: Tally, [t, p]: Tap, beat: number, own: number, any: boolean, k = 1): number {
  let best = -1, off = GOOD * k; notes.forEach((n, i) => { const d = Math.abs(t - n.t * beat); if (!y.hits[i] && own & (1 << n.p) && (any || n.p === p) && d <= off) { best = i; off = d; } });
  if (best < 0) { y.extra++; return 0; } return (y.hits[best] = off <= GREAT * k ? 2 : 1);
}
/** 0 to 1. A stray tap costs half a note, so drumming on everything gets nowhere */
export function worth(notes: Note[], y: Tally, own: number): number {
  let n = 0, sum = 0; notes.forEach((x, i) => { if (own & (1 << x.p)) { n++; sum += [0, 0.7, 1][y.hits[i]]; } }); return n ? Math.max(0, Math.min(1, (sum - y.extra * 0.5) / n)) : 0;
}
/** every note of yours and nothing else */
export const clean = (notes: Note[], y: Tally, own: number) => !y.extra && notes.some(n => own & (1 << n.p)) && notes.every((n, i) => !(own & (1 << n.p)) || y.hits[i] > 0);
/** making it up: on the beat or halfway between, plenty of it, and not all on one pad. Tapping as fast as you can lands off the beat as often as on */
export function freestyle(taps: Tap[], beat: number, k = 1): number {
  if (!taps.length) return 0; const half = beat / 2, slots = new Set<number>(), pads = new Set<number>(); let on = 0;
  for (const [t, p] of taps) { const n = Math.round(t / half); if (Math.abs(t - n * half) <= GREAT * k && n >= 0 && n < 16) { on++; slots.add(n); pads.add(p); } }
  const tidy = Math.max(0, (on / taps.length - 0.4) / 0.6), much = Math.min(1, slots.size / 8), many = [0, 0.6, 0.8, 1, 1][pads.size]; return tidy * much * many;
}
/** the shift that would have made most of these taps right: how far a player's sound is behind, or their phone's clock is out. null when it can't be told */
export function drift(notes: Note[], taps: Tap[], beat: number, own: number): number | null {
  const mine = notes.filter(n => own & (1 << n.p)); if (mine.length < 3 || taps.length < 3) return null; let best = 0, at = 0;
  for (let s = -320; s <= 320; s += 10) { let q = 0; for (const n of mine) { let d = 1e9; for (const [t] of taps) d = Math.min(d, Math.abs(t - s - n.t * beat)); q += Math.max(0, 1 - d / 90); } q -= Math.abs(s) / 4000; if (q > best) { best = q; at = s; } }
  return best / Math.max(mine.length, taps.length) > 0.45 ? at : null;
}
/** the sound check: how long after each beat this person taps. from: the first beat to count, ms. null if they weren't really tapping along */
export function lagOf(taps: number[], beat: number, from: number): number | null {
  const EARLY = 150, l = taps.filter(t => t > from - EARLY).map(t => { const x = (((t + EARLY) % beat) + beat) % beat; return x - EARLY; }).sort((a, b) => a - b); if (l.length < 5) return null;
  const m = l[l.length >> 1], near = l.filter(x => Math.abs(x - m) < 90); if (near.length < l.length * 0.6 || near.length < 5) return null; return Math.round(near.reduce((a, b) => a + b, 0) / near.length);
}
export const median = (l: number[]) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
