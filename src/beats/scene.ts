// Bauble Beats' pictures: the places, and the strings of lights that are the beats. The places are Attila's when they are in art/, and painted here until then.
// Light for a TV: a string of lights is painted once each time it changes, and a frame only adds the lights that are sounding.
import { glow, line, once, oval, round, shade, type G2 } from '../party/brush';
import { act } from '../party/cast';
import { dots, put } from '../party/light';
import { ART, type StartScene } from '../party/start';
import { STEPS, bit, type Pat } from './music';
import { TUNES } from './sound';
export const W = 1920, H = 1080, DISP = "'Lilita One', 'Fredoka', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export const C = { night: '#141a4a', deep: '#0c1033', panel: 'rgba(13,17,56,.86)', snow: '#f4f8ff', dim: '#b9c4f0', gold: '#ffc93c', ink: '#1a1440', win: '#3ddc84', red: '#ff5a5f', pink: '#ff7ad9', edge: 'rgba(160,185,255,.4)' };
/** the four rows of every beat. The last is the player's own sound */
export const ROW = ['#ff5a5f', '#ffc93c', '#3ddc84', '#ff7ad9'];
export const COLOURS = ['#ff5a5f', '#2fb5ff', '#ffb02e', '#35c46a', '#a56bff', '#ff6fc0', '#20c9c0', '#f2853a'], SIDE: Record<string, string> = { A: '#e8424a', B: '#1f8fe0' };
const store = new Map<string, HTMLCanvasElement>(), pics = new Map<string, HTMLImageElement | null>();
function art(id: string): HTMLImageElement | null { let i = pics.get(id); if (i === undefined) { const f = ART.find(a => a.split('.')[0] === id); i = f ? new Image() : null; if (i) i.src = '../art/' + f; pics.set(id, i); } return i && i.complete && i.naturalWidth ? i : null; }

// ---------- places ----------
export type Place = 'lab' | 'band' | 'stage' | '';
const SKY: Record<Place, [string, string, string]> = { '': ['#0b1140', '#2a2a7c', '#6a4aa8'], lab: ['#3a1e16', '#6b3a20', '#a8642c'], band: ['#17305f', '#3f6bb0', '#a9c8ec'], stage: ['#12072e', '#4a1470', '#c03a8c'] };
function paint(g: G2, p: Place) {
  const [a, b, c] = SKY[p]; g.fillStyle = line(g, 0, 0, 0, H, a, b, c); g.fillRect(0, 0, W, H); const r = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
  if (p === 'lab') { for (let y = 0; y < H; y += 120) { g.fillStyle = y % 240 ? 'rgba(0,0,0,.09)' : 'rgba(255,220,160,.05)'; g.fillRect(0, y, W, 120); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, W, 4); } g.fillStyle = glow(g, W / 2, 460, 60, 900, 'rgba(255,214,140,.5)', 'rgba(255,214,140,0)'); g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const x = 110 + i * 212; g.fillStyle = '#2c140c'; g.fillRect(x - 95, 1010, 190, 14); round(g, x, 960, 42, 48, ROW[i % 4]); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 20, 925, 9, 36); } return; }
  for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r(i) * 0.6})`; g.beginPath(); g.arc(r(i + 500) * W, r(i + 900) * 620, 1 + r(i + 40) * 2.2, 0, 7); g.fill(); }
  if (p === 'stage') { ['255,110,200', '255,201,60', '60,220,220', '165,107,255'].forEach((c2, i) => { const x = 330 + i * 420; const q = g.createLinearGradient(x, 0, x + (i % 2 ? -260 : 260), 900); q.addColorStop(0, `rgba(${c2},.55)`); q.addColorStop(1, `rgba(${c2},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x - 18, 0); g.lineTo(x + 18, 0); g.lineTo(x + (i % 2 ? -120 : 420), 920); g.lineTo(x + (i % 2 ? -420 : 120), 920); g.fill(); }); }
  else for (let i = 0; i < 3; i++) { g.strokeStyle = ['rgba(80,255,190,.16)', 'rgba(120,200,255,.16)', 'rgba(230,120,255,.13)'][i]; g.lineWidth = 90; g.beginPath(); for (let x = -50; x <= W + 50; x += 60) g.lineTo(x, 220 + i * 70 + Math.sin(x / 260 + i) * 60); g.stroke(); }
  const hill = (y: number, h: number, c2: string, n: number) => { g.fillStyle = c2; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 30) g.lineTo(x, y + Math.sin(x / 310 + n) * h + Math.sin(x / 120 + n * 3) * h * 0.25); g.lineTo(W, H); g.fill(); }; hill(820, 50, p === 'stage' ? '#2c0f52' : '#8fb0e4', 1); hill(905, 36, p === 'stage' ? '#1a0838' : '#c9dcf8', 4);
  if (p !== 'stage') for (let i = 0; i < 15; i++) { const x = (i * 137 + 40) % W, y = 850 + r(i) * 70, k = 0.6 + r(i + 7) * 0.7; g.fillStyle = shade('#2a5a63', (r(i + 3) - 0.5) * 0.3); for (let t = 0; t < 3; t++) { g.beginPath(); g.moveTo(x, y - (170 - t * 40) * k); g.lineTo(x + (34 + t * 16) * k, y - (80 - t * 38) * k); g.lineTo(x - (34 + t * 16) * k, y - (80 - t * 38) * k); g.fill(); } }
  for (let j = 0; j < 3; j++) { g.strokeStyle = 'rgba(10,14,40,.8)'; g.lineWidth = 4; const Y = (x: number) => 20 + j * 34 + Math.sin(((x + j * 230) / 640) * Math.PI) ** 2 * 90; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, Y(x)); g.stroke(); for (let x = 30 + j * 25; x < W; x += 78) { const c2 = [...ROW, '#2fb5ff'][Math.floor(x / 78 + j) % 5]; g.fillStyle = glow(g, x, Y(x) + 14, 2, 34, c2, 'rgba(0,0,0,0)'); g.fillRect(x - 34, Y(x) - 20, 68, 68); round(g, x, Y(x) + 14, 9, 12, c2); } }
}
export function backdrop(g: G2, p: Place) {
  const a = art(p ? 'S3_beats_' + p : 'S3_beats'); const c = once(store, 'back' + p + dots(W) + !!a, dots(W), dots(W) * H / W, q => { q.scale(dots(W) / W, dots(W) / W); if (a) { const k = Math.max(W / a.naturalWidth, H / a.naturalHeight), w = a.naturalWidth * k, h = a.naturalHeight * k; q.imageSmoothingQuality = 'high'; q.drawImage(a, (W - w) / 2, (H - h) / 2, w, h); q.fillStyle = 'rgba(10,12,44,.2)'; q.fillRect(0, 0, W, H); } else paint(q, p); }); if (store.size > 60) tidy(); g.drawImage(c, 0, 0, W, H);
}
/** old strings of lights make room for new ones; the places stay */
function tidy() { let n = store.size - 40; for (const k of Array.from(store.keys())) { if (n <= 0) break; if (k.indexOf('back') !== 0) { store.delete(k); n--; } } }

// ---------- strings of lights ----------
function bulb(g: G2, x: number, y: number, r: number, c: string, on: boolean) {
  if (!on) { oval(g, x, y, r * 0.62, r * 0.62, 'rgba(150,170,240,.2)'); g.strokeStyle = 'rgba(180,200,255,.34)'; g.lineWidth = Math.max(1.5, r * 0.09); g.stroke(); return; }
  oval(g, x, y, r * 1.5, r * 1.5, glow(g, x, y, r * 0.5, r * 1.5, c + '66', c + '00')); round(g, x, y, r * 0.84, r * 0.84, c); oval(g, x - r * 0.28, y - r * 0.34, r * 0.2, r * 0.13, 'rgba(255,255,255,.85)', -0.6); g.fillStyle = '#e8c56a'; g.fillRect(x - r * 0.16, y - r * 1.02, r * 0.32, r * 0.22);
}
/** a bulb at the moment it sounds */
function flash(c: string) { return once(store, 'flash' + c, 128, 128, g => { oval(g, 64, 64, 64, 64, glow(g, 64, 64, 12, 64, '#ffffff', c, c + '00')); round(g, 64, 64, 27, 27, shade(c, 0.5)); }); }
export interface Box { x: number; y: number; w: number; h: number }
/** where a light is in its box. half: only every other one is there */
export const spotOf = (b: Box, r: number, s: number, rows: number, half: boolean): [number, number, number] => { const n = half ? 8 : STEPS, cw = b.w / n, ch = b.h / rows, k = half ? s / 2 : s; return [b.x + cw * (k + 0.5), b.y + ch * (r + 0.5) + Math.sin(((k % (n / 4)) + 0.5) / (n / 4) * Math.PI) * ch * 0.08, Math.min(cw * 0.42, ch * 0.4)]; };
/** the lights of a beat in a box, with the step that is sounding lit up. at: which step that is, or -1. rows: how many to show. dark: don't let on which are lit */
export function strings(g: G2, p: Pat, b: Box, at: number, half: boolean, rows = 4, dark = false) {
  const key = ['s', dark ? 'dark' : p.slice(0, rows).join('.'), b.w, b.h, half, rows].join(), k = dots(b.w) / b.w, c = once(store, key, b.w * k, b.h * k, q => {
    q.scale(k, k); const o = { x: 0, y: 0, w: b.w, h: b.h }, n = half ? 8 : 16; for (let i = 0; i < 4; i += 2) { q.fillStyle = 'rgba(140,165,255,.1)'; q.fillRect((i * b.w) / 4, 0, b.w / 4, b.h); }
    for (let r = 0; r < rows; r++) { q.strokeStyle = 'rgba(200,215,255,.28)'; q.lineWidth = 2; q.beginPath(); for (let i = 0; i <= n * 4; i++) { const u = (i / 4) % (n / 4) / (n / 4); q.lineTo((i / (n * 4)) * b.w, (b.h / rows) * (r + 0.5) + Math.sin(u * Math.PI) * (b.h / rows) * 0.08 - Math.min(b.w / n, b.h / rows) * 0.36); } q.stroke(); for (let s = 0; s < STEPS; s += half ? 2 : 1) { const [x, y, z] = spotOf(o, r, s, rows, half); bulb(q, x, y, z, ROW[r], !dark && bit(p, r, s)); } }
  }); if (store.size > 60) tidy(); g.drawImage(c, b.x, b.y, b.w, b.h); if (at < 0) return; const s = Math.floor(at) % STEPS, u = at % 1, col = half ? s - (s % 2) : s, [cx] = spotOf(b, 0, col, rows, half), cw = b.w / (half ? 8 : 16);
  g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(cx - cw / 2, b.y, cw, b.h); if (!dark) for (let r = 0; r < rows; r++) if (bit(p, r, col)) { const [x, y, z] = spotOf(b, r, col, rows, half), h = z * (3.7 - u * 0.9); put(g, flash(ROW[r]), x - h / 2, y - h / 2, h, h); }
}
/** confetti and snow: little squares coming down */
export function falling(g: G2, l: { x: number; y: number; r: number; a: number }[], dt: number, party: boolean) { l.forEach((f, i) => { f.y += (26 + f.r * (party ? 13 : 7)) * dt; f.a += dt * 2; f.x += Math.sin(f.a) * 18 * dt; if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; } if (party) { g.fillStyle = [...ROW, '#2fb5ff', '#fff'][i % 6]; const k = Math.abs(Math.cos(f.a * 1.4)); g.fillRect(f.x - f.r * k, f.y - f.r, f.r * 2 * k, f.r * 2); } else { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(f.x - f.r / 2, f.y - f.r / 2, f.r, f.r); } }); }

export const SCENE: StartScene = { art: 'S3_beats', paint: g => { paint(g, ''); [[1130, 0], [1370, 2], [1610, 6]].forEach(([x, i], n) => act(g, i, [COLOURS[0], COLOURS[4], COLOURS[3]][n], 'happy', x, 1010, 460, n * 700, n, true)); strings(g, [0x1111, 0x1010, 0x5555, 0x4040], { x: 960, y: 200, w: 860, h: 330 }, -1, false); }, music: TUNES.theme, snow: true, how: [
  ['Make a sound.', 'Record a silly noise on your phone, or twist a toy one. It is your own drum for the whole game.'], ['Switch on lights.', 'A beat is a string of lights that goes round and round. Every light you switch on plays a sound.'], ['Win the crowd.', 'Rebuild a hidden beat, play in the band while the crowd shouts, and battle with a beat of your own.'], ['Take a bow.', 'At the end, everything you all made becomes one song.']] };
