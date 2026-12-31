// The town's painted places: which picture belongs to which square, the little view of it on the board and the big one in the middle of the TV.
// A TV has little memory, so only the last few big pictures are held; the small views are cut out once and kept.
import { dots, light } from '../party/light';
import { rr, W, H, type G2 } from '../party/stage';
import { line as L, glow } from '../party/brush';
import { SQUARES, QUARTERS } from './town';
declare const __ART__: string[];
const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];
const START = 'S8_tinsel', SQUARE = 'S8_tinsel_square';
/** the part of a 1920 by 1080 picture that shows on the square: its left, top and width. tint: a wash of the street's colour, where the picture isn't its own */
export interface Place { id: string; x: number; y: number; w: number; tint: string }
/** what part of the start picture stands in for a place with no picture of its own */
const SPOTS: Record<number, [number, number, number]> = {
  0: [1500, 430, 420], 1: [0, 640, 380], 3: [330, 560, 380], 4: [780, 560, 380], 6: [640, 430, 380], 7: [180, 690, 380], 9: [880, 380, 380], 11: [560, 620, 380], 12: [850, 650, 380], 15: [1000, 480, 380],
  17: [420, 480, 380], 18: [700, 500, 380], 20: [260, 610, 380], 22: [900, 560, 380], 23: [470, 500, 380], 24: [520, 520, 380], 27: [1540, 440, 380], 30: [760, 640, 380], 31: [1120, 520, 420],
};
const own = (name: string) => ART.some(a => a.split('.')[0] === name);
export function place(i: number): Place | null {
  const q = SQUARES[i], id = q.g >= 0 ? `S8_tinsel_g${q.g}` : { stop: 'S8_tinsel_stop', fire: 'S8_tinsel_fire', snow: 'S8_tinsel_snow', slide: 'S8_tinsel_snow' }[q.k as string] || '';
  if (id && own(id)) { if (q.g >= 0) { const k = QUARTERS[q.g].squares.indexOf(i); return { id, x: [0, 560, 1120][k], y: 420, w: 800, tint: '' }; } return { id, x: 360, y: 380, w: 1200, tint: '' }; }
  if (q.k === 'stop') return { id: START, x: 1180, y: 610, w: 640, tint: '' }; const s = SPOTS[i]; return s ? { id: START, x: s[0], y: s[1], w: s[2], tint: q.g >= 0 ? QUARTERS[q.g].c : '' } : null;
}

// ---------- fetching ----------
const pics = new Map<string, HTMLImageElement>();
/** a picture from art/, or null until it has arrived. A phone takes the small copy where there is one */
export function pic(id: string): HTMLImageElement | null {
  let im = pics.get(id); if (im) { pics.delete(id); pics.set(id, im); } else {
    im = new Image(); const find = (n: string) => ART.find(a => a.split('.')[0] === n), f = (!light.on && find(id + '_phone')) || find(id); if (f) im.src = '../art/' + f; pics.set(id, im);
    if (light.on && pics.size > 5) for (const [k, o] of pics) if (k !== START && k !== id && o.complete) { pics.delete(k); break; }
  }
  return im.complete && im.naturalWidth ? im : null;
}
const put = (g: G2, im: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) => { const k = im.naturalWidth / W; g.imageSmoothingQuality = 'high'; g.drawImage(im, sx * k, sy * k, sw * k, sh * k, x, y, w, h); };

// ---------- on the board ----------
const views = new Map<string, HTMLCanvasElement>();
/** the view of a square's place, w by h, drawn by the caller once it is there */
export function view(i: number, w: number, h: number, k: number): HTMLCanvasElement | null {
  const p = place(i); if (!p) return null; const key = [i, w, h, k.toFixed(3)].join(), had = views.get(key); if (had) return had; const im = pic(p.id); if (!im) return null;
  if (views.size > 90) views.clear(); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d')!; g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); put(g, im, p.x, Math.min(p.y, H - (p.w * h) / w), p.w, (p.w * h) / w, 0, 0, w, h);
  if (p.tint) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.6; g.fillStyle = p.tint; g.fillRect(0, 0, w, h); g.globalAlpha = 0.16; g.globalCompositeOperation = 'color'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.6; g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#4a3a34'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  views.set(key, c); return c;
}

// ---------- in the middle ----------
/** the town square from above, and the town from the hill */
export const ABOVE = -1, HILL = -2, /** the square again, its tree to the left, with room for words */ SIDE = -3;
const big = new Map<string, HTMLCanvasElement>(); let shown = '', before: HTMLCanvasElement | null = null, last: HTMLCanvasElement | null = null, since = 0;
/** which picture fills the middle for a square: its own, or the town square */
export const where = (i: number) => (i >= 0 && place(i) ? i : SIDE);
/** fetch a place's picture before anyone gets there */
export function soon(i: number) { const p = i >= 0 ? place(i) : null; if (p) pic(p.id); }
function paint(i: number, w: number, h: number, dim: number): HTMLCanvasElement | null {
  const p = i >= 0 ? place(i) : null, id = p ? p.id : i === HILL ? START : SQUARE, key = [i, w, h, dim, light.scale].join(); const had = big.get(key); if (had) { big.delete(key); big.set(key, had); return had; }
  const im = pic(id); if (!im) return null; while (big.size > 2) { const [k, o] = big.entries().next().value!; big.delete(k); if (o !== before && o !== last) o.width = 0; }
  const c = document.createElement('canvas'); c.width = dots(w); c.height = dots(h); const g = c.getContext('2d')!; g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); rr(g, 0, 0, w, h, 30); g.clip();
  // a street's own picture closes in on that street; everything else is shown whole
  const k = p && SQUARES[i].g >= 0 && p.id !== START ? QUARTERS[SQUARES[i].g].squares.indexOf(i) : -1, zoom = p && p.id === START ? 1500 : k >= 0 ? 1560 : i === ABOVE ? 1500 : i === SIDE ? 1290 : 1920, sw = Math.min(zoom, (H * w) / h), sh = (sw * h) / w, left = W - sw, sx = p && p.id === START ? Math.max(0, Math.min(left, p.x + p.w / 2 - sw * 0.3)) : k >= 0 ? (left * k) / 2 : i === HILL ? left * 0.75 : i === SIDE ? left : left / 2, sy = p && p.id === START ? Math.max(0, Math.min(H - sh, p.y + 80 - sh / 2)) : (H - sh) * (i === ABOVE || i === SIDE ? 0.3 : 0.62); put(g, im, sx, sy, sw, sh, 0, 0, w, h);
  if (p && p.tint) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.25; g.fillStyle = p.tint; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (dim) { g.fillStyle = `rgba(24,15,56,${dim})`; g.fillRect(0, 0, w, h); }
  else if (i === ABOVE) { g.fillStyle = glow(g, w / 2, h * 0.45, 60, w * 0.62, 'rgba(30,18,70,.05)', 'rgba(26,15,62,.35)', 'rgba(20,11,50,.85)'); g.fillRect(0, 0, w, h); }
  else { g.fillStyle = L(g, 0, 0, w, 0, 'rgba(24,14,58,.04)', 'rgba(24,14,58,.2)', 'rgba(24,14,58,.72)', 'rgba(24,14,58,.78)'); g.fillRect(0, 0, w, h); g.fillStyle = L(g, 0, h - 170, 0, h, 'rgba(24,14,58,0)', 'rgba(24,14,58,.5)'); g.fillRect(0, h - 170, w, 170); }
  g.lineWidth = 10; g.strokeStyle = 'rgba(20,10,46,.55)'; rr(g, 0, 0, w, h, 30); g.stroke(); g.lineWidth = 5; g.strokeStyle = L(g, 0, 0, w, h, '#ffe9a8', '#d9961f', '#ffdf80', '#b87512', '#ffe08a'); rr(g, 2.5, 2.5, w - 5, h - 5, 28); g.stroke();
  big.set(key, c); return c;
}
/** which place fills the middle now, w by h. A new one takes over when its picture has come, and until then the last one stays. key changes with it */
export function middle(i: number, w: number, h: number, now: number, dim = 0): { key: string; c: HTMLCanvasElement | null } {
  const c = paint(i, w, h, dim); if (c && c !== last) { before = last && last.width === c.width && last.height === c.height ? last : null; last = c; since = now; shown = [i, w, h, dim, light.scale].join(); }
  return last && last.width === dots(w) && last.height === dots(h) ? { key: shown, c: last } : { key: 'none', c: null };
}
/** the last place, fading away over the new one */
export function fade(g: G2, x: number, y: number, w: number, h: number, now: number) { const f = (now - since) / 350; if (!before) return; if (f >= 1 || f < 0 || !before.width) { before = null; return; } g.globalAlpha = 1 - f; g.drawImage(before, x, y, w, h); g.globalAlpha = 1; }

// ---------- on a phone page ----------
/** the address of a place's picture, how big it must be and where to put it, as a style for the background of a box */
export function backing(i: number, wash: string): string {
  const p = place(i); if (!p) return ''; const f = ART.find(a => a.split('.')[0] === p.id + '_phone') || ART.find(a => a.split('.')[0] === p.id); if (!f) return '';
  const z = W / p.w, at = (v: number, all: number, part: number) => Math.round(Math.max(0, Math.min(1, v / Math.max(1, all - part))) * 100); return `background-image:${wash}url(../art/${f});background-size:${wash ? 'auto,' : ''}${Math.round(z * 100)}% auto;background-position:${wash ? '0 0,' : ''}${at(p.x, W, p.w)}% ${at(p.y, H, p.w * 0.37)}%;background-repeat:no-repeat`;
}
