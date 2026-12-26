// Wrap Stars' paper: the stages and the rappers, and everything that folds. The pictures are Attila's; until one is in art/, a cut-paper stand-in is drawn.
// Folding is done with nothing but stretched and slanted pictures, which even a TV draws quickly.
import { shade, type G2 } from '../party/brush';
import { ART, type StartScene } from '../party/start';
import { C, DISP, TEXT, backdrop as dawn, doll } from '../paper/scene';
import { TUNES } from './sound';
import { ROUNDS } from './rounds';
export { C, DISP, TEXT, doll, COLOURS, SIDE, DW, DH, headUrl, dollUrl, scissors, head, type Mood } from '../paper/scene';
export const W = 1920, H = 1080;
/** the four pads: a colour, and a shape that can be told apart without it */
export const PADS = [{ c: '#f2ae1c', name: 'Bell' }, { c: '#e4412f', name: 'Ho' }, { c: '#1c8a54', name: 'Clap' }, { c: '#2b6fc9', name: 'Pop' }];
/** jaws: the pieces of the rapper's picture that drop to open a mouth: left, right, top, bottom, as parts of the whole */
export const LOOK: Record<string, { c: string; dark: string; tint: string; jaws: number[][]; doll: number }> = {
  nana: { c: '#e4412f', dark: '#6b1a2c', tint: '', jaws: [[0.42, 0.59, 0.375, 0.45]], doll: 8 }, captain: { c: '#d8352a', dark: '#5a1418', tint: '#e08a1e', jaws: [[0.446, 0.562, 0.402, 0.456]], doll: 7 }, drift: { c: '#2b6fc9', dark: '#17305e', tint: '#2f7fe0', jaws: [[0.42, 0.57, 0.335, 0.385]], doll: 3 },
  sprouts: { c: '#7a4fc0', dark: '#2d1a55', tint: '#7a4fc0', jaws: [[0.485, 0.527, 0.172, 0.24], [0.237, 0.271, 0.245, 0.3], [0.743, 0.777, 0.245, 0.3]], doll: 6 }, rewind: { c: '#12868a', dark: '#0d4648', tint: '#12a08a', jaws: [[0.41, 0.63, 0.314, 0.342]], doll: 4 }, red: { c: '#c97a0a', dark: '#1d2350', tint: '#4458c8', jaws: [[0.42, 0.56, 0.336, 0.55]], doll: 0 },
};
type Pic = HTMLImageElement | HTMLCanvasElement;
const got = new Map<string, HTMLImageElement | null>();
/** a picture from art/, or null while it is on its way or if there isn't one */
export function art(id: string): HTMLImageElement | null {
  let i = got.get(id); if (i === undefined) { const f = ART.find(a => a.split('.')[0] === id); i = f ? new Image() : null; if (i) i.src = '../art/' + f; got.set(id, i); } return i && i.complete && i.naturalWidth ? i : null;
}
const made = new Map<string, HTMLCanvasElement>();
function canvas(key: string, w: number, h: number, paint: (g: G2) => void) { let c = made.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); made.set(key, c); if (made.size > 40) made.delete(made.keys().next().value!); } return c; }
const n1 = (r: number) => r + 1;
/** a round's stage; -1 is the lobby's and the scoreboards' */
export function stage(r: number): Pic {
  const a = r < 0 ? art('S6_wrap_stage') : art(`C${n1(r)}_wrapstage_${ROUNDS[r].id}`); if (a) return a;
  return canvas('stage' + r, 960, 540, g => { g.scale(0.5, 0.5); g.drawImage(dawn(), 0, 0); const c = r >= 0 && LOOK[ROUNDS[r].id].tint; if (c) { g.globalCompositeOperation = 'hue'; g.fillStyle = c; g.fillRect(0, 0, W, H); } });
}
/** fetch what the next round needs while there is time */
export function ready(r: number) { if (r >= 0 && r < ROUNDS.length) { stage(r); rapper(r); } }
function rapper(r: number): Pic { const id = ROUNDS[r].id; return art(`C${n1(r)}_wrap_${id}`) || doll(LOOK[id].doll, LOOK[id].c, 'happy', 2.4); }

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), soft = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
/** up, a little too far, and back: how a card springs open */
export const spring = (x: number) => { const k = clamp(x); return k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };

// ---------- folding ----------
/** a whole picture folded in four, opening: first the right half swings over, then the bottom. p: 0 folded, 1 flat. It starts in the middle of the stage and ends covering it */
export function unfold(g: G2, img: Pic, p: number, back = C.paper) {
  if (p >= 1) { g.drawImage(img, 0, 0, W, H); return; } const iw = img.width, ih = img.height, hw = W / 2, hh = H / 2, a = soft(p * 2), b = soft(p * 2 - 1);
  const part = (sx: number, sy: number, x: number, y: number, w = hw, h = hh) => g.drawImage(img, sx * iw / 2, sy * ih / 2, iw / 2 * (w / hw), ih / 2 * (h / hh), x, y, w, h);
  g.save(); g.translate((1 - a) * hw / 2, (1 - b) * hh / 2); g.shadowColor = 'rgba(40,6,18,.5)'; g.fillStyle = 'rgba(40,6,18,.35)'; g.fillRect(14, 18, hw * (1 + Math.max(0, -Math.cos(a * Math.PI))), hh * (1 + Math.max(0, -Math.cos(b * Math.PI)))); g.shadowColor = 'transparent';
  /** a flap turning about a crease: turn 0 lies folded over, 1 lies flat; what is seen first is the back of the paper */
  const c1 = -Math.cos(a * Math.PI), c2 = -Math.cos(b * Math.PI);
  part(0, 0, 0, 0); if (b > 0) part(1, 0, hw, 0);
  if (b <= 0) { g.save(); g.transform(c1, Math.sin(a * Math.PI) * -0.13, 0, 1, hw, 0); if (c1 < 0) { g.fillStyle = back; g.fillRect(0, 0, hw, hh); } else part(1, 0, 0, 0); g.fillStyle = `rgba(40,6,18,${0.4 * (1 - Math.abs(c1))})`; g.fillRect(0, 0, hw, hh); g.restore(); }
  else { g.save(); g.transform(1, 0, Math.sin(b * Math.PI) * -0.1, c2, 0, hh); if (c2 < 0) { g.fillStyle = back; g.fillRect(0, 0, W, hh); } else { part(0, 1, 0, 0); part(1, 1, hw, 0); } g.fillStyle = `rgba(40,6,18,${0.4 * (1 - Math.abs(c2))})`; g.fillRect(0, 0, W, hh); g.restore(); }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(hw - 1.5, 0, 3, b > 0 ? hh : 0); g.restore();
}
/** a strip of paper pleated like a concertina, pulled out from its left edge. paint draws it flat, w by h; p: 0 shut, 1 flat */
export function pleats(g: G2, x: number, y: number, w: number, h: number, p: number, paint: (g: G2) => void, n = 8) {
  if (p <= 0) return; if (p >= 1) { g.save(); g.translate(x, y); paint(g); g.restore(); return; }
  const step = w / n, k = Math.max(0.04, soft(p)), slant = Math.sqrt(1 - k * k) * 0.35; let at = x;
  for (let i = 0; i < n; i++) { const d = i % 2 ? -1 : 1; g.save(); g.transform(k, d * slant * 0.5, 0, 1, at, y + (d > 0 ? 0 : slant * step * 0.5)); g.beginPath(); g.rect(0, -4, step + 1, h + 12); g.clip(); g.translate(-i * step, 0); paint(g); g.fillStyle = `rgba(40,6,18,${(d > 0 ? 0.1 : 0.42) * (1 - k)})`; g.fillRect(i * step, 0, step + 1, h); g.restore(); at += step * k; }
}
/** a card standing up from its bottom edge, as in a pop-up book. Everything paint draws is measured from the middle of that edge */
export function popup(g: G2, x: number, y: number, p: number, paint: (g: G2) => void, lean = 0) { if (p <= 0) return; const k = p >= 1 ? 1 : spring(p); g.save(); g.transform(1, 0, lean + (1 - Math.min(1, k)) * 0.35, Math.max(0.02, k), x, y); paint(g); g.restore(); }

/** a square note with its four corners folded to the middle. open: 0 shut to 1, when the corners have sprung out and the picture inside shows. mark: what to draw inside */
export function note(g: G2, x: number, y: number, s: number, c: string, open: number, icon: number | null, scratch: boolean, dim = 1) {
  const h = s / 2, o = clamp(open), tip = (1 - o * 1.62) * h; g.save(); g.translate(x, y); g.globalAlpha *= dim; g.fillStyle = 'rgba(40,6,18,.25)'; g.fillRect(-h + 5, -h + 7, s, s);
  g.fillStyle = o > 0.5 ? '#fffaf0' : shade(c, -0.25); g.fillRect(-h, -h, s, s); if (o > 0.35 && icon !== null) glyph(g, icon, 0, 0, s * 0.36, c, scratch);
  // the corners: one triangle a side, its tip going from the middle to outside
  for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(-h, -h); g.lineTo(h, -h); g.lineTo(0, -h + (tip > 0 ? tip : tip * 0.62)); g.closePath(); g.fillStyle = tip > 0 ? shade(c, [0.18, 0, -0.16, 0.06][i]) : shade(c, 0.45); g.fill(); g.restore(); }
  if (o < 0.35 && icon !== null) glyph(g, icon, 0, 0, s * 0.3, '#fffaf0', scratch); g.restore();
}
/** a pad's sign: bell, ho (a big round shout), clap (a burst), pop (a cork flying up); or which way to swipe */
export function glyph(g: G2, i: number, x: number, y: number, r: number, c: string, scratch = false) {
  g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = r * 0.34; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (scratch) { g.rotate([0, -Math.PI / 2, Math.PI / 2, Math.PI][i]); g.moveTo(0, r * 0.85); g.lineTo(0, -r * 0.7); g.moveTo(-r * 0.7, -r * 0.1); g.lineTo(0, -r * 0.8); g.lineTo(r * 0.7, -r * 0.1); g.stroke(); }
  else if (i === 0) { g.moveTo(-r * 0.85, r * 0.55); g.quadraticCurveTo(-r * 0.55, r * 0.3, -r * 0.55, -r * 0.2); g.quadraticCurveTo(-r * 0.5, -r * 0.9, 0, -r * 0.9); g.quadraticCurveTo(r * 0.5, -r * 0.9, r * 0.55, -r * 0.2); g.quadraticCurveTo(r * 0.55, r * 0.3, r * 0.85, r * 0.55); g.closePath(); g.fill(); g.beginPath(); g.arc(0, r * 0.74, r * 0.22, 0, 7); g.fill(); }
  else if (i === 1) { g.arc(0, 0, r * 0.68, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill(); }
  else if (i === 2) { for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, q = k % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
  else { g.arc(0, -r * 0.3, r * 0.42, 0, 7); g.fill(); for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(k * r * 0.4, r * 0.45); g.lineTo(k * r * 0.62, r * 0.88); g.stroke(); } }
  g.restore();
}
/** a folded bird, flapping. t: seconds */
export function bird(g: G2, x: number, y: number, s: number, c: string, t: number) {
  const f = Math.sin(t * 9), tri = (l: number[], q: string) => { g.fillStyle = q; g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.closePath(); g.fill(); };
  g.save(); g.translate(x, y); g.scale(s, s); tri([-8, 0, 30, -50 * f - 6, 24, 4], shade(c, -0.3)); tri([-52, -24, -6, -6, 0, 16], shade(c, -0.12)); tri([-14, 2, 40, 2, 8, 24], c); tri([28, 6, 62, -26, 44, 6], shade(c, 0.2)); tri([62, -26, 78, -18, 58, -14], C.gold); tri([-16, 0, 22, 4, -6, -58 * f - 10], shade(c, 0.32)); g.restore();
}
/** a pleated fan behind the rapper that opens as the room gets better. k: 0 shut to 1, a full half circle */
export function fan(g: G2, x: number, y: number, r: number, k: number, c: string) {
  const n = 18, all = Math.PI * (0.12 + 0.88 * clamp(k)), a0 = -Math.PI / 2 - all / 2; for (let i = 0; i < n; i++) { const a = a0 + (all * i) / n, b = a0 + (all * (i + 1)) / n; g.fillStyle = i % 2 ? shade(c, -0.22) : shade(c, 0.22); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos((a + b) / 2) * r * 1.05, y + Math.sin((a + b) / 2) * r * 1.05); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); g.closePath(); g.fill(); }
}
/** the rapper as a paper puppet, h tall, standing on x, y. nod: up and down with the beat, -1 to 1. mouth: 0 shut to 1 wide */
export function puppet(g: G2, r: number, x: number, y: number, h: number, nod: number, mouth: number, lean = 0) {
  const img = rapper(r), k = h / img.height, w = img.width * k, gap = mouth * h * 0.026; g.save(); g.transform(1, 0, lean, 1, x, y - nod * h * 0.008); g.drawImage(img, -w / 2, -h, w, h);
  if (gap > 1) for (const [l, r2, a, b] of LOOK[ROUNDS[r].id].jaws) { const X = l * w - w / 2, W2 = (r2 - l) * w; g.fillStyle = '#3a1016'; g.fillRect(X, a * h - h, W2, gap + 1); g.drawImage(img, l * img.width, a * img.height, (r2 - l) * img.width, (b - a) * img.height, X, a * h - h + gap, W2, (b - a) * h); } g.restore();
}
/** the picture and words the game opens with */
export const SCENE: StartScene = { art: 'S6_wrap', paint: g => { g.drawImage(dawn(), 0, 0); [[1380, 0], [1560, 4], [1200, 9]].forEach(([x, i], n) => g.drawImage(doll(i, ['#e4412f', '#12868a', '#e59a0c'][n], 'happy', 2), x - 200, 330)); }, music: TUNES.theme, snow: false, how: [
  ['Tap along.', 'A rapper raps on four pads, and your phone has the same four. See each line coming, and tap it on the beat.'], ['Score.', 'Near is 5, perfect is 10, and a line with every tap perfect counts double. It all grows as it gets harder.'], ['Six rounds.', 'Copy it, share it out, spin it, remember it, say it backwards, and make up your own.'], ['Get the room going.', 'The better you all do, the bigger the music gets.']] };
