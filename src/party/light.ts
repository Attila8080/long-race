// A TV's browser runs on a small chip. Whatever is drawn on a TV is drawn light: fewer, smaller pictures a second and plainer
// sound, so that nothing stutters. With no TV the phones draw the game themselves (board.ts), and they get everything.
import { quality } from '../quality';
/** scale: how many of the TV canvas's own dots there are to one of the stage's */
export const light = { on: false, scale: 1 };
/** how wide to paint something kept that covers w of the stage. On a TV that is exactly as many dots as it has: a picture put down dot for dot costs
 *  about a tenth of one that is stretched on the way */
export const dots = (w: number) => (light.on ? Math.max(1, Math.round(w * light.scale)) : w);
/** a TV set to the low picture: leave out what costs a lot and is hardly missed */
export const low = () => light.on && !quality.high;

/** pictures kept at the exact size a TV shows them, the last used at the end */
const kept = new Map<string, { c: HTMLCanvasElement; id: number }>(), ids = new WeakMap<object, number>(), asked = new Set<string>(); let last = 0, held = 0;
/** about 20 MB altogether, and the biggest single one */
const MOST = 5e6, BIG = 3e6;
/** put a finished picture down, w by h of the stage. Shrinking or stretching one costs a TV more than anything else it draws, so the second time it is wanted at a size,
 *  a copy is made at that size, and from then on that is what goes down. Not for a picture that is still changing (mark it late) */
export function put(g: CanvasRenderingContext2D, src: HTMLCanvasElement | HTMLImageElement, x: number, y: number, w: number, h: number) {
  const W = Math.round(w * light.scale), H = Math.round(h * light.scale), sw = (src as HTMLImageElement).naturalWidth || src.width, sh = (src as HTMLImageElement).naturalHeight || src.height;
  if (!light.on || W < 8 || H < 8 || (W === sw && H === sh) || (src as any).late) { g.drawImage(src, x, y, w, h); return; }
  let id = ids.get(src); if (!id) ids.set(src, (id = ++last)); const key = id + '/' + W + '/' + H; let k = kept.get(key);
  if (k) kept.delete(key); else {
    if (!asked.has(key) || W * H > BIG) { if (asked.size > 400) asked.clear(); asked.add(key); g.drawImage(src, x, y, w, h); return; }
    const c = document.createElement('canvas'), q = c.getContext('2d'); if (!q) { g.drawImage(src, x, y, w, h); return; } c.width = W; c.height = H; q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, W, H); k = { c, id }; held += W * H;
  }
  kept.set(key, k); while (held > MOST) { const [old, o] = kept.entries().next().value!; kept.delete(old); held -= o.c.width * o.c.height; o.c.width = 0; }
  g.drawImage(k.c, x, y, w, h);
}
