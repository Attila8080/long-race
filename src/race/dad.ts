// Dad in The Long Race: his 8-bit head (art/D1..D8, shared with Quiz Race) zooms in growing and
// sharpening from big chunky blocks like an old Amiga sprite, talks (his recorded lines, audio/H1..H8),
// then shrinks and blurs back into blocks. The same timeline runs on the TV canvas and on the phones.

import { LINES } from '../quiz/dad';
import type { Mood } from './engine';
import { artFile } from './art';

export type { Mood };
const FACE: Record<Mood, [string, string]> = { // picture id, emoji fallback
  hello: ['D1_neutral', '🙂'], surprise: ['D2_surprise', '😲'], sarcasm: ['D3_sarcasm', '😏'], despair: ['D4_despair', '😩'],
  elation: ['D5_elation', '🤩'], meltdown: ['D6_meltdown', '😱'], winner: ['D7_winner', '😂'], rest: ['D8_sadpout', '🥺'],
};
// Lines that only make sense in the Quiz Race (picking answers, its name) are left out here.
const SKIP = /answer|Quiz/i;
// out of season (the World theme), Dad keeps Christmas out of it too
const XMAS = /Christmas|Santa|turkey|mince|North Pole/i;
export const allVoiceIds = () => Object.values(LINES).flatMap(m => m.lines.map((_, i) => `${m.h}_${i + 1}`));

export interface Reaction { mood: Mood; text: string; voice: string; face: string | null; emoji: string }
function hash(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
/** one line for this mood, the same on every screen for the same seed, preferring lines Dad has recorded */
export function lineFor(mood: Mood, seed: string, recorded: (id: string) => boolean, xmas = true): Reaction {
  const m = LINES[mood], ids = m.lines.map((_, i) => `${m.h}_${i + 1}`);
  let pool = ids.map((_, i) => i).filter(i => !SKIP.test(m.lines[i]) && (xmas || !XMAS.test(m.lines[i])));
  if (!pool.length) pool = ids.map((_, i) => i);
  const have = pool.filter(i => recorded(ids[i]));
  const use = have.length ? have : pool;
  const i = use[hash(seed) % use.length];
  return { mood, text: m.lines[i], voice: ids[i], face: artFile(FACE[mood][0]), emoji: FACE[mood][1] };
}
/** how long Dad talks for when there is no clip to measure */
export const talkFor = (text: string) => 1.6 + text.length * 0.045;

// ---------- the zoom ----------
export const FACE_W = 36, FACE_H = 48;
const IN: [number, number][] = [[.2, 2], [.3, 3], [.4, 4], [.52, 6], [.64, 8], [.76, 12], [.88, 18], [1, 36]]; // [size, sprite width]
const OUT: [number, number][] = [[.92, 24], [.8, 18], [.68, 12], [.56, 9], [.5, 12], [.5, 36]];
const IN_MS = 85, OUT_MS = 90;
/** the head at t ms after he appears, talking for talk ms: [size 0-1, blockiness in sprite pixels, talking] */
export function faceAt(t: number, talk: number): { size: number; res: number; talking: boolean; done: boolean } {
  if (t < 0) return { size: 0, res: 1, talking: false, done: false };
  if (t < IN.length * IN_MS) { const [size, res] = IN[Math.floor(t / IN_MS)]; return { size, res, talking: false, done: false }; }
  t -= IN.length * IN_MS;
  if (t < talk) return { size: 1, res: FACE_W, talking: true, done: false };
  t -= talk;
  if (t < OUT.length * OUT_MS) { const [size, res] = OUT[Math.floor(t / OUT_MS)]; return { size, res, talking: false, done: false }; }
  return { size: 0.5, res: FACE_W, talking: false, done: true };
}
export const faceLength = (talk: number) => IN.length * IN_MS + talk + OUT.length * OUT_MS;

const lo = typeof document !== 'undefined' ? document.createElement('canvas') : null;
/** draw the head centred in the box (x, y, w, h): averaged down to res blocks wide, then scaled up with hard edges */
export function drawFace(g: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number, size: number, res: number, tilt = 0) {
  if (!lo || !im.naturalWidth || size <= 0) return;
  const rw = Math.max(1, Math.round(res)), rh = Math.max(1, Math.round(res * FACE_H / FACE_W));
  lo.width = rw; lo.height = rh;
  const lg = lo.getContext('2d')!; lg.imageSmoothingEnabled = true; lg.imageSmoothingQuality = 'high'; lg.clearRect(0, 0, rw, rh); lg.drawImage(im, 0, 0, rw, rh);
  const scale = Math.min(w / FACE_W, h / FACE_H) * size, dw = FACE_W * scale, dh = FACE_H * scale;
  g.save(); g.imageSmoothingEnabled = false;
  g.translate(x + w / 2, y + h / 2); g.rotate(tilt);
  g.drawImage(lo, -dw / 2, -dh / 2, dw, dh);
  g.restore();
}
const imgs = new Map<string, HTMLImageElement>();
export function faceImg(src: string) { let im = imgs.get(src); if (!im) { im = new Image(); im.src = src; imgs.set(src, im); } return im; }
