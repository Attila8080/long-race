// Cold Hearts' pictures. The castle, the hall, the yard, the hearts and Sir Antlers are pictures from art/ (the hearts and the stag are models: art.py); beds, snowmen and ice
// are painted here, each once and kept.
import { path as P, oval as E, round as B, line as L, glow, shade, once, type G2 } from '../party/brush';
import { act, badge, figure, CW, CH, type Mood } from '../party/cast';
import { rr } from '../party/stage';
import { dots } from '../party/light';
import { ART, type StartScene } from '../party/start';
import type { PubPlayer } from './engine';
import { TUNES } from './sound';

export const C = { night: '#0b1030', navy: '#141b44', panel: '#1b2454', edge: '#33407f', gold: '#ffc873', ember: '#ff7a3c', ice: '#9fdcff', deep: '#2b7fd0', red: '#e2445c', cream: '#fff3dc', dim: '#aeb8e6', ink: '#141433', win: '#4cc38a' };
export const DISP = "'Cinzel Decorative', Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif';
export const COLOURS = ['#e2445c', '#3f8fe8', '#f0a92c', '#43a85c', '#9a62dc', '#ee7ab4', '#ef7a32', '#27b0ac', '#8b9bbb', '#b7cf3c'];
export const colour = (p: PubPlayer) => COLOURS[p.hue % COLOURS.length];
const store = new Map<string, HTMLCanvasElement>(), backs = new Map<string, HTMLCanvasElement>();

// ---------- photographs ----------
const loaded = new Map<string, HTMLImageElement>();
/** a picture from art/ once it has arrived */
export function pic(id: string): HTMLImageElement | null {
  let i = loaded.get(id); if (!i) { const f = ART.find(a => a.split('.')[0] === id); if (!f) return null; i = new Image(); i.src = '../art/' + f; loaded.set(id, i); } return i.complete && i.naturalWidth ? i : null;
}
export const HEART = { warm: 'C9_cold_ember', cold: 'C9_cold_ice' };
export const heartUrl = (h: 'warm' | 'cold') => { const f = ART.find(a => a.split('.')[0] === HEART[h]); return f ? '../art/' + f : ''; };
export const ready = () => ['S9_cold_hall', 'S9_cold', FIRE, HEART.warm, HEART.cold, 'C9_cold_stag_shut', 'C9_cold_stag_talk', 'C9_cold_stag_blink'].forEach(pic);
/** a scene behind everything, darkened by dark (0 to 1) so that words can be read on it. near: how much closer to stand, looking at the middle of the top */
export function backdrop(id: string, dark: number, near = 1): HTMLCanvasElement {
  // each is as big as the screen, so only the three in use are kept
  const i = pic(id), w = dots(1920), key = ['back', id, dark, near, i ? 1 : 0, w].join(), had = backs.get(key); if (had) return had; if (backs.size > 2) { const k0 = backs.keys().next().value!; backs.get(k0)!.width = 0; backs.delete(k0); }
  return once(backs, key, w, w * 0.5625, g => {
    g.scale(w / 1920, w / 1920); g.fillStyle = L(g, 0, 0, 0, 1080, '#0a0e2c', '#26306a'); g.fillRect(0, 0, 1920, 1080); if (i) g.drawImage(i, 960 - 960 * near, 0, 1920 * near, 1080 * near); if (dark) { g.fillStyle = `rgba(9,12,38,${dark})`; g.fillRect(0, 0, 1920, 1080); }
  });
}
export function heart(g: G2, h: 'warm' | 'cold', x: number, y: number, s: number) {
  const i = pic(HEART[h]); if (i) { g.drawImage(i, x - s / 2, y - s / 2, s, s); return; }
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); P(g, 'M0 34 C-46 4 -34 -32 -12 -28 C-4 -27 0 -20 0 -14 C0 -20 4 -27 12 -28 C34 -32 46 4 0 34Z', h === 'warm' ? C.ember : C.ice); g.restore();
}
/** Sir Antlers, hung with the middle of his picture at x, y */
export function stag(g: G2, x: number, y: number, h: number, now: number, talking: boolean) {
  const f = talking && Math.floor(now / 150) % 3 ? 'talk' : now % 4300 < 140 ? 'blink' : 'shut', i = pic('C9_cold_stag_' + f) || pic('C9_cold_stag_shut'); if (!i) return; const w = (h * i.naturalWidth) / i.naturalHeight;
  g.save(); g.translate(x, y); g.rotate(Math.sin(now / 1900) * 0.012); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore();
}

// ---------- the guests ----------
function snowman(c: string) {
  return once(store, 'snow' + c, 240, 330, g => {
    E(g, 120, 316, 92, 12, 'rgba(10,14,40,.35)'); B(g, 120, 248, 84, 74, '#dfe9ff'); B(g, 120, 142, 58, 56, '#e9f0ff'); P(g, 'M62 184 C96 208 146 208 180 184 L182 204 C146 226 96 226 60 206Z', c); P(g, 'M156 200 L178 262 L154 266 L140 208Z', shade(c, -0.18));
    E(g, 100, 132, 7, 9, '#17162c'); E(g, 140, 132, 7, 9, '#17162c'); P(g, 'M120 144 L164 156 L120 160Z', '#f58a32'); P(g, 'M98 170 Q120 184 142 170', '', '#17162c', 5); [232, 260].forEach(y => E(g, 120, y, 7, 7, '#17162c'));
    P(g, 'M72 96 H168 V108 H72Z', '#1b1a30'); P(g, 'M88 40 H152 V98 H88Z', '#23213f'); P(g, 'M88 80 H152 V96 H88Z', c); P(g, 'M40 214 L4 172 M22 192 L8 200 M200 214 L236 172 M218 192 L232 200', '', '#5a3a2a', 8);
  });
}
function ice(w: number, h: number) {
  return once(store, `ice${Math.round(w)}x${Math.round(h)}`, w + 20, h + 20, g => {
    g.translate(10, 10); g.fillStyle = L(g, 0, 0, w, h, 'rgba(206,240,255,.78)', 'rgba(108,186,255,.55)', 'rgba(190,232,255,.72)'); rr(g, 0, 0, w, h, w * 0.14); g.fill(); g.strokeStyle = 'rgba(240,252,255,.95)'; g.lineWidth = Math.max(3, w * 0.03); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = Math.max(2, w * 0.022); g.beginPath(); g.moveTo(w * 0.16, h * 0.4); g.lineTo(w * 0.4, h * 0.1); g.moveTo(w * 0.14, h * 0.58); g.lineTo(w * 0.62, h * 0.06); g.moveTo(w * 0.66, h * 0.92); g.lineTo(w * 0.9, h * 0.6); g.stroke();
  });
}
/** a guest standing with their feet at y: themselves, frozen solid, or a snowman once they are out */
export function guest(g: G2, p: PubPlayer, x: number, y: number, h: number, now: number, mood: Mood, seed: number, frozen = false) {
  if (p.out && !frozen) { const k = (h * 0.92) / 330; g.drawImage(snowman(colour(p)), x - 120 * k, y - 330 * k, 240 * k, 330 * k); return; }
  if (!frozen) { act(g, p.icon, colour(p), mood, x, y, h, now, seed); return; }
  const w = (h * CW) / CH; g.drawImage(figure(p.icon, colour(p), 'sad', { scale: h > 170 ? 1.2 : 0.7 }), x - w / 2, y - h, w, h); g.drawImage(ice(w * 1.08, h * 1.02), x - w * 0.54 - 10, y - h * 1.03 - 10);
}
export function head(g: G2, p: PubPlayer, x: number, y: number, r: number) { if (p.out) { const c = snowman(colour(p)); g.drawImage(c, 50, 30, 140, 160, x - r, y - r * 1.2, r * 2, r * 2.28); } else badge(g, p.icon, colour(p), x, y, r); }

// ---------- the bedrooms ----------
const WALL = ['#6e4a34', '#4d5578', '#33599a', '#6a5a80', '#9c4f6c', '#4c5a52'];
/** an empty bedroom, w by h */
export function bedroom(n: number, w: number, h: number, dawn: boolean): HTMLCanvasElement {
  return once(store, ['room', n, Math.round(w), Math.round(h), dawn].join(), w, h, g => {
    const c = shade(WALL[n], dawn ? 0.06 : -0.36); g.fillStyle = L(g, 0, 0, 0, h, shade(c, 0.12), shade(c, -0.25)); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < w; x += 46) g.fillRect(x, 0, 20, h * 0.86);
    g.fillStyle = L(g, 0, h * 0.86, 0, h, '#4a2c20', '#2a1712'); g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = shade(c, -0.45); g.fillRect(0, h * 0.84, w, 6);
    // a window, and the door they would have to creep out of
    const ww = 74, wx = w - 118, wy = 58; g.fillStyle = shade(c, -0.55); rr(g, wx - 8, wy - 8, ww + 16, 112, 34); g.fill(); g.fillStyle = dawn ? L(g, 0, wy, 0, wy + 96, '#ffd9a8', '#ffb3b8') : L(g, 0, wy, 0, wy + 96, '#0d1540', '#33479a'); rr(g, wx, wy, ww, 96, 28); g.fill(); g.fillStyle = shade(c, -0.55); g.fillRect(wx + ww / 2 - 3, wy, 6, 96); g.fillRect(wx, wy + 46, ww, 6);
    if (!dawn) { g.fillStyle = '#fff'; [[14, 20], [58, 30], [22, 70]].forEach(([a, b]) => { g.fillRect(wx + a, wy + b, 3, 3); }); }
  });
}
/** somebody in bed: x is the middle, y the floor. awake: eyes open */
export function bed(g: G2, p: PubPlayer, x: number, y: number, w: number, h: number, now: number, seed: number, awake: boolean, frozen: boolean) {
  const c = colour(p), k = (h * 0.98) / CH, breath = frozen ? 0 : Math.sin(now / 900 + seed) * h * 0.008; g.fillStyle = '#5b3524'; rr(g, x - w / 2, y - h * 0.86, w, h * 0.8, 18); g.fill(); g.fillStyle = '#7a4a30'; rr(g, x - w / 2 + 8, y - h * 0.82, w - 16, h * 0.6, 12); g.fill(); g.fillStyle = '#eef2ff'; rr(g, x - w * 0.4, y - h * 0.62, w * 0.8, h * 0.34, 20); g.fill();
  const f = figure(p.icon, c, frozen ? 'sad' : 'idle', { blink: !awake && !frozen, scale: h > 170 ? 1.2 : 0.7 }); g.save(); g.beginPath(); g.rect(x - w, y - h * 1.3, w * 2, h * 1.02); g.clip(); g.drawImage(f, x - (CW * k) / 2, y - h * 1.02, CW * k, CH * k); g.restore();
  g.fillStyle = L(g, 0, y - h * 0.4, 0, y, shade(c, 0.1), shade(c, -0.35)); rr(g, x - w * 0.47, y - h * 0.4 - breath, w * 0.94, h * 0.4 + breath, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, x - w * 0.47, y - h * 0.4 - breath, w * 0.94, h * 0.075, 8); g.fill();
  if (frozen) g.drawImage(ice(w * 0.98, h * 0.98), x - w * 0.49 - 10, y - h * 0.98 - 10);
}

// ---------- fire, the globe, gold ----------
const FIRE = 'C9_cold_fire';
/** the hall's own fire, cut out and in red as well */
const blaze = (red: boolean) => { const i = pic(FIRE); return i && once(store, 'fire' + red, 360, 348, g => { g.drawImage(i, 0, 0, 360, 348); if (red) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(226,20,60,.62)'; g.fillRect(0, 0, 360, 348); } }); };
/** a fire burning up from y, w wide and h high: the same flame three times, each flickering in its own time */
export function flames(g: G2, x: number, y: number, w: number, h: number, now: number, red: boolean) {
  const f = blaze(red); if (!f) return; [[-0.27, 0.68, -1], [0.27, 0.74, 1], [0, 1, 1]].forEach(([dx, k, way], n) => { const up = h * k * (0.93 + 0.07 * Math.sin(now / 95 + n * 2.3)), wide = w * 0.62 * k; g.save(); g.translate(x + dx * w, y); g.transform(way, 0, Math.sin(now / 240 + n * 1.7) * 0.07, 1, 0, 0); g.drawImage(f, -wide / 2, -up, wide, up); g.restore(); });
}
export function globe(g: G2, x: number, y: number, r: number, now: number) {
  E(g, x, y, r, r, glow(g, x - r * 0.3, y - r * 0.4, r * 0.1, r * 1.1, '#cfeaff', '#4d7fd0', '#1a2a66')); E(g, x, y + r * 0.62, r * 0.72, r * 0.26, '#eaf3ff'); for (let i = 0; i < 26; i++) { const a = now / 260 + i * 1.9, q = r * (0.25 + ((i * 37) % 60) / 100); E(g, x + Math.cos(a) * q, y + Math.sin(a * 1.3) * q * 0.9, 5, 5, '#fff'); }
  g.fillStyle = '#6b3f26'; rr(g, x - r * 0.72, y + r * 0.84, r * 1.44, r * 0.34, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, r * 0.84, 3.5, 4.4); g.stroke();
}
/** a heap of gold, bigger with more in it */
export function gold(g: G2, x: number, y: number, n: number) { const m = Math.min(26, Math.ceil(n / 45)); for (let i = 0; i < m; i++) { const row = i < 9 ? 0 : i < 16 ? 1 : i < 22 ? 2 : 3, first = [0, 9, 16, 22][row], per = [9, 7, 6, 4][row]; const cx = x + (i - first - (Math.min(per, m - first) - 1) / 2) * 34, cy = y - row * 15; E(g, cx, cy + 5, 21, 10, '#9a6410'); E(g, cx, cy, 21, 10, '#ffcf5c'); E(g, cx - 4, cy - 2, 11, 4, '#fff0b8'); } }

// ---------- the vault and the ice ----------
/** the four signs on the dials, each on its own round plate: owl, candle, key, crown */
const plate = (n: number) => once(store, 'sign' + n, 160, 160, g => {
  E(g, 80, 80, 78, 78, '#5a4320'); E(g, 80, 80, 72, 72, glow(g, 60, 50, 8, 100, '#fff6dd', '#e9cf95', '#b98d45'));
  if (n === 0) { P(g, 'M40 50 L58 58 H102 L120 50 C124 78 122 128 80 132 C38 128 36 78 40 50Z', '#6b4a32'); E(g, 80, 104, 23, 23, '#d9b98a'); [62, 98].forEach(x => { E(g, x, 74, 17, 17, '#fff'); E(g, x, 75, 8, 9, '#1a1430'); }); P(g, 'M80 78 L88 90 L80 100 L72 90Z', '#ef8a2c'); }
  if (n === 1) { g.fillStyle = '#d23b52'; rr(g, 64, 66, 32, 58, 6); g.fill(); E(g, 80, 66, 16, 5, '#ff8b98'); P(g, 'M80 64 V56', '', '#1a1430', 4); P(g, 'M80 22 C96 40 92 58 80 58 C68 58 64 40 80 22Z', '#ff8a2a'); P(g, 'M80 36 C88 46 86 56 80 56 C74 56 72 46 80 36Z', '#ffe27a'); g.fillStyle = '#7a5520'; rr(g, 48, 120, 64, 12, 6); g.fill(); }
  if (n === 2) { g.strokeStyle = '#27407e'; g.lineWidth = 13; g.beginPath(); g.arc(80, 48, 19, 0, 7); g.stroke(); g.fillStyle = '#27407e'; rr(g, 73, 64, 14, 70, 4); g.fill(); rr(g, 84, 98, 24, 12, 3); g.fill(); rr(g, 84, 118, 18, 12, 3); g.fill(); }
  if (n === 3) { P(g, 'M34 56 L58 80 L80 40 L102 80 L126 56 L116 116 H44Z', '#8a3fc4'); g.fillStyle = '#5f2592'; rr(g, 42, 108, 76, 16, 5); g.fill(); [[34, 54], [80, 38], [126, 54]].forEach(([x, y]) => E(g, x, y, 8, 8, '#e2445c')); }
});
export function sign(g: G2, n: number, x: number, y: number, s: number) { g.drawImage(plate(n), x - s / 2, y - s / 2, s, s); }
/** the same picture for a phone's buttons */
const urls: string[] = []; export const signUrl = (n: number) => urls[n] || (urls[n] = plate(n).toDataURL());
/** the vault door, h high with its middle at x, y. open: 0 to 1 */
export function vault(g: G2, x: number, y: number, h: number, open: number) {
  const door = once(store, 'vault', 520, 520, q => {
    E(q, 260, 260, 256, 256, '#20263f'); E(q, 260, 260, 244, 244, glow(q, 180, 150, 30, 340, '#c9d3ea', '#8693b8', '#4a557d')); E(q, 260, 260, 196, 196, '#39426a'); E(q, 260, 260, 188, 188, glow(q, 190, 170, 20, 280, '#aab6d6', '#6f7ca4', '#434d75')); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; E(q, 260 + Math.cos(a) * 220, 260 + Math.sin(a) * 220, 13, 13, '#e6c06a'); E(q, 257 + Math.cos(a) * 220, 257 + Math.sin(a) * 220, 6, 6, '#fff0c0'); }
    q.strokeStyle = '#e6c06a'; q.lineWidth = 16; for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + 0.5; q.beginPath(); q.moveTo(260 - Math.cos(a) * 96, 260 - Math.sin(a) * 96); q.lineTo(260 + Math.cos(a) * 96, 260 + Math.sin(a) * 96); q.stroke(); } q.lineWidth = 14; q.beginPath(); q.arc(260, 260, 66, 0, 7); q.stroke(); E(q, 260, 260, 26, 26, '#fff0c0');
  });
  E(g, x, y, h * 0.5, h * 0.5, '#0a0d22'); if (open > 0) { E(g, x, y, h * 0.46, h * 0.46, glow(g, x, y + h * 0.2, 10, h * 0.5, '#fff2b8', '#ffb53a', '#5a2c10')); gold(g, x, y + h * 0.28, 1200); }
  const w = h * (1 - 0.8 * open); g.drawImage(door, x - h / 2 - open * h * 0.1, y - h / 2, w, h);
}
export function sack(g: G2, x: number, y: number, h: number) {
  const c = once(store, 'sack', 140, 160, q => { P(q, 'M50 44 C10 70 2 150 26 154 H114 C138 150 130 70 90 44Z', L(q, 0, 40, 140, 160, '#d9a865', '#8a5a2c')); P(q, 'M44 22 C56 30 84 30 96 22 L90 46 H50Z', '#c08d4c'); P(q, 'M46 46 H94', '', '#6b3a1e', 9); E(q, 70, 102, 25, 25, '#ffcf5c'); E(q, 70, 102, 17, 17, '#e9a92e'); }); g.drawImage(c, x - h * 0.44, y - h, h * 0.88, h);
}
/** a frozen lake across the whole screen from y down, with a hole in it for each sack lost */
export function lake(g: G2, y: number) {
  const c = once(store, 'lake', 960, 270, q => { P(q, 'M0 34 C180 2 340 26 520 12 C700 -2 840 26 960 8 V270 H0Z', '#f4f8ff'); P(q, 'M0 62 C200 30 360 52 540 38 C720 26 850 50 960 34 V250 C700 270 300 262 0 250Z', L(q, 0, 40, 0, 270, '#bfe4fb', '#5fa3d8')); P(q, 'M90 110 L180 128 L236 116 L310 150 M180 128 L170 170 M600 90 L680 120 L770 108 M680 120 L700 176 L650 210 M420 190 L500 176 L540 206', '', 'rgba(255,255,255,.75)', 3); P(q, 'M60 200 L150 190 M330 84 L430 78 M790 180 L890 170', '', 'rgba(255,255,255,.4)', 7); }); g.drawImage(c, 0, y, 1920, 1080 - y);
}
export function hole(g: G2, x: number, y: number, w: number) { E(g, x, y, w, w * 0.3, '#e9f6ff'); E(g, x, y + w * 0.03, w * 0.86, w * 0.23, '#123a68'); P(g, `M${x - w * 1.5} ${y - w * 0.12} L${x - w} ${y} M${x + w} ${y} L${x + w * 1.6} ${y + w * 0.16} M${x + w * 0.4} ${y - w * 0.26} L${x + w * 0.7} ${y - w * 0.55}`, '', '#fff', 5); }
/** drifting snow and mist, thick enough to hide what somebody does in it */
export function mist(g: G2, y: number, now: number, thick: number, mid: number) { const c = once(store, 'mist', 320, 160, q => { q.scale(1, 0.5); E(q, 160, 160, 160, 160, glow(q, 160, 160, 4, 158, 'rgba(236,244,255,.95)', 'rgba(226,238,255,.5)', 'rgba(226,238,255,0)')); }); g.globalAlpha = thick; for (let i = 0; i < 9; i++) { const w = 760 + (i % 3) * 160, x = ((i * 290 + now * (0.03 + (i % 4) * 0.012)) % 2700) - 500; g.drawImage(c, x, y + (i % 3) * 62 - 130, w, 330); } [-150, 160].forEach((d, i) => g.drawImage(c, mid + d - 420 + Math.sin(now / 900 + i * 2) * 60, y - 150, 840, 400)); g.globalAlpha = 1; }

/** the stand-in for the start picture, until art/S9_cold.webp is there */
function paintCastle(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, 1080, '#0a0f34', '#5b5fa6'); g.fillRect(0, 0, 1920, 1080); E(g, 980, 300, 70, 70, '#fff2d6'); g.fillStyle = '#2b3054'; g.fillRect(1100, 430, 560, 420); [[1080, 330], [1300, 240], [1600, 360]].forEach(([x, y]) => { g.fillStyle = '#343a63'; g.fillRect(x, y, 120, 520); P(g, `M${x - 16} ${y} L${x + 60} ${y - 170} L${x + 136} ${y}Z`, '#dfe8ff'); });
  g.fillStyle = '#ffbf62'; for (let i = 0; i < 9; i++) g.fillRect(1150 + (i % 5) * 96, 520 + Math.floor(i / 5) * 120, 30, 50); E(g, 1300, 1080, 1300, 300, '#dbe5ff');
}
export const SCENE: StartScene = {
  art: 'S9_cold', paint: paintCastle, music: TUNES.theme, snow: true,
  how: [['Your heart', 'Only your phone knows if it is warm or cold.'], ['By day', 'Earn gold in the vault and on the ice. A Cold Heart can spoil it, and then the candles go out.'], ['Go to bed', 'The TV shows who sleeps in which room. A Cold Heart creeps out and freezes somebody.'], ['Tell the tale', 'If you shared a room, your phone shows whose bed was empty. You can tell the truth, or lie.'], ['The round table', 'Talk, then vote. One guest is sent out in the snow. Snowmen still share a vote.'], ['The fire', 'With four left, hearts stay hidden. If a Cold Heart is still there at the end, the cold take all the gold you earned.']],
};
