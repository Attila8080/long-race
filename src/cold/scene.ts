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

/** the stand-in for the start picture, until art/S9_cold.webp is there */
function paintCastle(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, 1080, '#0a0f34', '#5b5fa6'); g.fillRect(0, 0, 1920, 1080); E(g, 980, 300, 70, 70, '#fff2d6'); g.fillStyle = '#2b3054'; g.fillRect(1100, 430, 560, 420); [[1080, 330], [1300, 240], [1600, 360]].forEach(([x, y]) => { g.fillStyle = '#343a63'; g.fillRect(x, y, 120, 520); P(g, `M${x - 16} ${y} L${x + 60} ${y - 170} L${x + 136} ${y}Z`, '#dfe8ff'); });
  g.fillStyle = '#ffbf62'; for (let i = 0; i < 9; i++) g.fillRect(1150 + (i % 5) * 96, 520 + Math.floor(i / 5) * 120, 30, 50); E(g, 1300, 1080, 1300, 300, '#dbe5ff');
}
export const SCENE: StartScene = {
  art: 'S9_cold', paint: paintCastle, music: TUNES.theme, snow: true,
  how: [['Your heart', 'Your phone tells you, and only you, if your heart is warm or cold. Two or three guests are cold.'], ['Go to bed', 'The TV shows who sleeps in which room. A Cold Heart creeps out and freezes somebody.'], ['Tell the tale', 'If you shared a room, your phone shows whose bed was empty. You can tell the truth, or lie.'], ['The round table', 'Talk, then vote. One guest goes out in the snow and shows their heart.'], ['Never out', 'The frozen become snowmen. They listen at doors and share a vote.'], ['The fire', 'With four left, hearts stay hidden. If a Cold Heart is still there at the end, the cold take all the gold you earned.']],
};
