// The grade, slammed down like the last frame of a manga fight: fat slanted letters, speed lines, a flash and a gleam. The TV and the phones use the same.
// Light for a TV: the lettering and the lines are each painted once, and a frame only turns, stretches and fades them.
import { put } from './light';
type G2 = CanvasRenderingContext2D;
export const LETTERS = "Bangers,'Lilita One',Sniglet,sans-serif";
/** top of the letter, bottom, the light around it */
const PAINT: Record<string, [string, string, string]> = { S: ['#fff7c2', '#ff9d00', '#ffd23e'], A: ['#d8ffd0', '#12a150', '#5dffa0'], B: ['#d5f3ff', '#1c7fe0', '#6cc8ff'], C: ['#f3e4ff', '#8a4fe0', '#c39bff'], D: ['#ffe6c7', '#e06a1c', '#ff9d55'], E: ['#ffd9d5', '#c8202c', '#ff6a60'] };
export const glow = (s: string) => PAINT[s[0]][2];
const kept = new Map<string, HTMLCanvasElement>(); let font = false, asked = false;
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** ask for the lettering before it is wanted */
export function fetchLetters() { if (asked) return; asked = true; try { document.fonts.load(`100px Bangers`, 'SABCDE+-').then(l => { font = l.length > 0; kept.clear(); }, () => {}); } catch { /* an old TV: another of the page's fonts will do */ } }
const W = 330, H = 250;
/** the letter itself, dark behind and white around */
function letter(s: string): HTMLCanvasElement {
  const key = s + font; let c = kept.get(key); if (c) return c; c = sheet(W, H); const g = c.getContext('2d')!, [a, b] = PAINT[s[0]], x = s.length > 1 ? 128 : 165, y = 212; g.translate(W / 2, H / 2); g.transform(1, -0.07, -0.13, 1, 0, 0); g.translate(-W / 2, -H / 2); g.textAlign = 'center'; g.lineJoin = 'round';
  const put = (f: (t: string, x: number, y: number) => void) => { g.font = `210px ${LETTERS}`; f(s[0], x, y); if (s.length > 1) { g.font = `150px ${LETTERS}`; f(s[1] === '-' ? '–' : s[1], x + 104, y - 62); } }, line = (w: number, col: string, dx = 0, dy = 0) => { g.strokeStyle = col; g.lineWidth = w; put((t, p, q) => g.strokeText(t, p + dx, q + dy)); };
  line(34, '#0b0d26', 7, 9); line(34, '#0b0d26'); line(20, '#fff'); line(9, '#0b0d26'); const fill = g.createLinearGradient(0, 60, 0, 215); fill.addColorStop(0, a); fill.addColorStop(0.48, a); fill.addColorStop(0.5, b); fill.addColorStop(1, b); g.fillStyle = fill; put((t, p, q) => g.fillText(t, p, q));
  kept.set(key, c); return c;
}
/** speed lines, bright in the middle */
function lines(s: string): HTMLCanvasElement {
  const key = 'l' + s[0]; let c = kept.get(key); if (c) return c; c = sheet(440, 440); const g = c.getContext('2d')!, col = glow(s); g.translate(220, 220); const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, w = 0.035 + ((i * 7) % 5) * 0.013, r = 150 + ((i * 37) % 70); g.fillStyle = i % 3 ? col : '#fff'; g.globalAlpha = i % 3 ? 0.75 : 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); g.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const f = g.createRadialGradient(0, 0, 40, 0, 0, 218); f.addColorStop(0, '#000'); f.addColorStop(0.5, 'rgba(0,0,0,.8)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-220, -220, 440, 440); kept.set(key, c); return c;
}
function halo(s: string): HTMLCanvasElement { const key = 'h' + s[0]; let c = kept.get(key); if (c) return c; c = sheet(128, 128); const g = c.getContext('2d')!, f = g.createRadialGradient(64, 64, 4, 64, 64, 64); f.addColorStop(0, '#fff'); f.addColorStop(0.35, glow(s)); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); kept.set(key, c); return c; }
let work: HTMLCanvasElement | null = null;
/** draw it with its middle here. t: seconds since it landed (nothing before 0). size: how tall. The better the grade, the more light there is on it. part: the light can go behind other things, and the letter on top */
export function stamp(g: G2, s: string, x: number, y: number, size: number, t: number, i = 0, part: 'all' | 'light' | 'letter' = 'all') {
  if (!s || t < 0) return; fetchLetters(); const land = 0.16, k = Math.min(1, t / land), z = (size / 170) * (t < land ? 3.2 - 2.2 * k * k : 1 + 0.12 * Math.exp(-(t - land) * 9) * Math.cos((t - land) * 34)), top = 'SAB'.includes(s[0]), best = s[0] === 'S', q = size / 170;
  g.save(); g.translate(x, y);
  if (t >= land && part !== 'letter') {
    const u = t - land, beat = 0.75 + Math.sin(t * 3.4 + i) * 0.25, h = size * (best ? 2.5 : 1.9); g.globalAlpha = (best ? 0.6 : top ? 0.42 : 0.22) * beat; put(g, halo(s), -h / 2, -h / 2, h, h);
    if (top) { g.save(); g.rotate(t * (best ? 0.5 : 0.22) + i); const r = 440 * q * (best ? 0.98 : 0.8) * Math.min(1, 0.5 + u * 4); g.globalAlpha = best ? 0.95 : s[0] === 'A' ? 0.6 : 0.32; put(g, lines(s), -r / 2, -r / 2, r, r); g.restore(); }
    if (u < 0.35) { const f = size * (1 + u * 9); g.globalAlpha = 1 - u / 0.35; g.drawImage(halo(s), -f / 2, -f / 2, f, f); } // the flash as it lands
  }
  if (part === 'light') { g.restore(); return; }
  g.globalAlpha = k; const c = letter(s), w = W * z, hh = H * z, m = ((t + i * 0.35) % 2.6) / 0.55;
  // a gleam runs across it now and then
  if (t > 0.5 && m < 1) { if (!work) work = sheet(W, H); const p = work.getContext('2d')!; p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, W, H); p.drawImage(c, 0, 0); p.globalCompositeOperation = 'source-atop'; p.fillStyle = 'rgba(255,255,255,.85)'; const a = -90 + m * (W + 180); p.beginPath(); p.moveTo(a, 0); p.lineTo(a + 46, 0); p.lineTo(a - 34, H); p.lineTo(a - 80, H); p.fill(); g.drawImage(work, -w / 2, -hh / 2, w, hh); } else put(g, c, -w / 2, -hh / 2, w, hh);
  // and an S throws off stars
  if (best && t > land) { g.fillStyle = '#fff'; for (let j = 0; j < 5; j++) { const u = (t * 0.7 + j / 5) % 1, a = j * 2.4 + i, d = size * (0.45 + u * 0.55), r = size * 0.1 * Math.sin(u * Math.PI); g.globalAlpha = 1; const X = Math.cos(a) * d, Y = Math.sin(a) * d * 0.8; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X + r * 0.2, Y - r * 0.2); g.lineTo(X + r, Y); g.lineTo(X + r * 0.2, Y + r * 0.2); g.lineTo(X, Y + r); g.lineTo(X - r * 0.2, Y + r * 0.2); g.lineTo(X - r, Y); g.lineTo(X - r * 0.2, Y - r * 0.2); g.fill(); } }
  g.restore();
}
/** when each player's lands, in seconds from the start of the screen: one after another, over about a second and a half */
export const lands = (i: number, n: number, from: number) => from + (i * 1.5) / Math.max(4, n);
