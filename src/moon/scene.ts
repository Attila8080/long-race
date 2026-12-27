// Over the Moon's pictures: the quayside in the snow with its green arch bridge, the clouds, the moon and what is past it, all painted in code and
// once each. Attila's Leonardo pictures take over when they are in art/: S6_moon (start screen), S6_moon_clouds and S6_moon_space (behind the ladders).
import { line as L, glow, round as B, oval as E, path as P, shade, type G2 } from '../party/brush';
import { ART, type StartScene } from '../party/start';
import { TUNES } from './sound';
export const C = { night: '#0d1440', ink: '#141a3c', cream: '#fff6df', gold: '#ffd257', dim: '#bcc8f2', panel: '#1b2560', red: '#e2484a', good: '#2fa866', heart: '#ff5d73', wood: '#c98a45', woodDk: '#7d4d22' };
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sheet = (w: number, h: number, f: (g: G2) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return c; };
const kept = new Map<string, HTMLCanvasElement>(), keep = (k: string, w: number, h: number, f: (g: G2) => void) => { let c = kept.get(k); if (!c) { c = sheet(w, h, f); kept.set(k, c); } return c; };

/** snowy roofs along a river, under an arch bridge. The ground is at the bottom of the picture */
export const town = () => keep('town', 1920, 560, g => {
  const r = dice(11), base = 560;
  // far bank
  for (let x = -20; x < 1940; x += 46 + r() * 40) { const h = 70 + r() * 110, w = 60 + r() * 50; g.fillStyle = '#1d2a68'; g.fillRect(x, base - 90 - h, w, h + 90); g.fillStyle = '#ffd98a'; for (let y = base - 76 - h; y < base - 100; y += 24) for (let q = x + 9; q < x + w - 12; q += 19) if (r() < 0.4) g.fillRect(q, y, 8, 11); }
  // the bridge
  const arch = (w: number, c: string, dy = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(330, base - 70 + dy); g.quadraticCurveTo(940, base - 780 + dy, 1550, base - 70 + dy); g.stroke(); };
  const at = (k: number) => { const u = 1 - k; return [u * u * 330 + 2 * u * k * 940 + k * k * 1550, u * u * (base - 70) + 2 * u * k * (base - 780) + k * k * (base - 70)]; };
  arch(34, '#0f3f3a'); arch(24, '#2f8a72'); arch(6, '#7fd0b0', -8); g.strokeStyle = '#2f8a72'; g.lineWidth = 5; for (let k = 0.16; k < 0.85; k += 0.045) { const [x, y] = at(k); if (y < base - 178) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, base - 172); g.stroke(); } }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.beginPath(); for (let k = 0.2; k <= 0.81; k += 0.05) { const [x, y] = at(k); k === 0.2 ? g.moveTo(x, y - 17) : g.lineTo(x, y - 17); } g.stroke();
  g.fillStyle = '#1f6a5a'; g.fillRect(180, base - 178, 1540, 22); g.fillStyle = '#f2f6ff'; g.fillRect(180, base - 184, 1540, 8); for (const x of [300, 1500]) { g.fillStyle = L(g, x, 0, x + 80, 0, '#c9b48c', '#8d7a58'); g.fillRect(x, base - 270, 80, 270); g.fillStyle = '#f2f6ff'; g.fillRect(x - 6, base - 278, 92, 12); }
  for (let x = 210; x < 1700; x += 62) { E(g, x, base - 190, 15, 15, 'rgba(255,214,120,.25)'); E(g, x, base - 190, 5, 5, '#ffe9ae'); }
  // the near roofs, warm windows, snow on top
  for (let x = -30; x < 1950;) { const w = 120 + r() * 80, h = 60 + r() * 70, c = ['#8a3b3a', '#a8623c', '#5c4a86', '#3f6a7a', '#93513f'][Math.floor(r() * 5)], y = base - h; g.fillStyle = L(g, x, 0, x + w, 0, shade(c, 0.12), shade(c, -0.35)); g.fillRect(x, y, w, h); P(g, `M${x - 10} ${y + 6} L${x + w / 2} ${y - 52} L${x + w + 10} ${y + 6}Z`, '#e9f0ff'); P(g, `M${x + w / 2} ${y - 52} L${x + w + 10} ${y + 6} L${x + w * 0.62} ${y + 6}Z`, '#b9c6ec'); g.fillStyle = shade(c, -0.3); g.fillRect(x + w * 0.7, y - 58, 18, 36); g.fillStyle = '#fff'; g.fillRect(x + w * 0.7 - 3, y - 62, 24, 8);
    for (let q = x + 18; q < x + w - 26; q += 38) { E(g, q + 10, y + 34, 24, 26, 'rgba(255,205,110,.18)'); g.fillStyle = '#ffdc8c'; g.fillRect(q, y + 22, 20, 25); g.fillStyle = 'rgba(90,50,20,.6)'; g.fillRect(q + 9, y + 22, 2, 25); } x += w + 6; }
  P(g, `M0 ${base} V${base - 22} Q240 ${base - 44} 480 ${base - 24} T960 ${base - 26} T1440 ${base - 24} T1920 ${base - 22} V${base}Z`, '#f2f6ff');
});
/** one bank of cloud */
export const cloud = (n: number) => keep('cloud' + n, 900, 260, g => { const r = dice(30 + n * 7); for (let q = 0; q < 26; q++) { const x = 90 + r() * 720, k = 1 - Math.abs(x - 450) / 450, z = 40 + k * 60 * (0.5 + r()); g.fillStyle = glow(g, x - z * 0.2, 190 - k * 70 - z * 0.3, z * 0.1, z * 1.15, '#f4f6ff', n % 2 ? '#a9b4ea' : '#b9c6f4', 'rgba(130,145,220,0)'); g.beginPath(); g.arc(x, 180 - k * 70 * r(), z * 1.15, 0, 7); g.fill(); } });
/** a big friendly moon */
export const moon = () => keep('moon', 720, 720, g => {
  g.fillStyle = glow(g, 360, 360, 200, 358, 'rgba(255,240,190,.55)', 'rgba(255,240,190,0)'); g.fillRect(0, 0, 720, 720); E(g, 360, 360, 250, 250, glow(g, 280, 270, 20, 420, '#fffdf0', '#ffe9ac', '#e0ac5c'));
  for (const [x, y, r] of [[230, 230, 34], [500, 280, 46], [440, 180, 20], [210, 400, 24], [510, 470, 30], [330, 540, 36], [270, 170, 14]]) { E(g, x, y, r, r * 0.9, 'rgba(190,140,70,.28)'); E(g, x + 3, y + 4, r * 0.82, r * 0.72, 'rgba(255,240,190,.5)'); }
  [-1, 1].forEach(s => { P(g, `M${360 + s * 84 - 30} 336 Q${360 + s * 84} 300 ${360 + s * 84 + 30} 336`, '', '#7a4e22', 12); E(g, 360 + s * 138, 396, 34, 22, 'rgba(255,120,90,.3)'); }); P(g, 'M286 408 Q360 492 434 408', '', '#7a4e22', 13);
});
const planet = (n: number) => keep('planet' + n, 360, 300, g => {
  const c = ['#e88a5a', '#7fb4f2', '#c58af0', '#7fdca8', '#f2c25a'][n % 5], ring = n % 2 === 0, half = (a: number, b: number) => { g.strokeStyle = 'rgba(255,235,190,.75)'; g.lineWidth = 15; g.beginPath(); g.ellipse(180, 150, 158, 40, -0.25, a, b); g.stroke(); };
  if (ring) half(Math.PI, Math.PI * 2); B(g, 180, 150, 92, 92, c); g.save(); g.beginPath(); g.arc(180, 150, 92, 0, 7); g.clip(); for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,40,.12)'; g.fillRect(80, 72 + q * 34, 200, 15); } g.restore(); if (ring) half(0, Math.PI);
});
const stars = () => keep('stars', 1920, 1080, g => { const r = dice(5); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; const q = r() < 0.08 ? 3.4 : 0.8 + r() * 1.4; g.beginPath(); g.arc(r() * 1920, r() * 1080, q, 0, 7); g.fill(); } });
const galaxy = () => keep('galaxy', 960, 540, g => { const r = dice(77); g.translate(480, 270); g.rotate(-0.35); for (let i = 0; i < 900; i++) { const a = r() * 13, d = a * 30 + r() * 46, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.42; g.fillStyle = ['rgba(255,190,240,.5)', 'rgba(160,190,255,.5)', 'rgba(255,240,200,.6)'][i % 3]; g.beginPath(); g.arc(x, y, 0.8 + r() * 1.8, 0, 7); g.fill(); } g.fillStyle = glow(g, 0, 0, 0, 150, 'rgba(255,240,210,.85)', 'rgba(200,150,255,0)'); g.fillRect(-160, -160, 320, 320); });

// how the sky's colour goes, by rung
const SKY: [number, string, string][] = [[0, '#101a52', '#4a5fae'], [45, '#16246c', '#6d7fd0'], [100, '#111a5c', '#4a4aa0'], [150, '#0a0f3a', '#33206e'], [260, '#070824', '#2a1250'], [420, '#050514', '#161040']];
const mix = (a: string, b: string, k: number) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return `rgb(${[16, 8, 0].map(s => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k)).join()})`; };
function sky(alt: number): [string, string] { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < alt) i++; const [a, b] = [SKY[i], SKY[i + 1]], k = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0]))); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
const shots = new Map<string, HTMLImageElement | null>();
export function shot(id: string) { if (!shots.has(id)) { const f = ART.find(a => a.split('.')[0] === id); if (!f) shots.set(id, null); else { const im = new Image(); im.src = '../art/' + f; shots.set(id, im); } } const im = shots.get(id); return im && im.complete && im.naturalWidth ? im : null; }
/** everything behind the ladders. alt: the rung in the middle of the picture. ground: where rung 0 is, for the town to stand on */
export function backdrop(g: G2, alt: number, ground: number, now: number, calm: boolean) {
  const [a, b] = sky(alt), PX = 9, y = (at: number, far = 1) => 540 - (at - alt) * PX * far, t = calm ? 0 : now / 1000; g.fillStyle = L(g, 0, 0, 0, 1080, a, b); g.fillRect(0, 0, 1920, 1080);
  const pic = (id: string, from: number, till: number) => { const im = shot(id); if (!im) return false; const k = Math.max(0, Math.min(1, (alt - from) / 18, (till - alt) / 18)); if (k > 0) { g.globalAlpha = k; g.drawImage(im, 0, 0, 1920, 1080); g.globalAlpha = 1; } return true; };
  const s = stars(), sy = (alt * 1.6) % 1080; g.globalAlpha = Math.min(1, 0.35 + alt / 120); g.drawImage(s, 0, sy); g.drawImage(s, 0, sy - 1080); g.globalAlpha = 1;
  const clouds = pic('S6_moon_clouds', 34, 128), space = pic('S6_moon_space', 124, 1e9);
  if (!space) { const gy = y(190, 0.5); if (gy > -560 && gy < 1100) g.drawImage(galaxy(), 700, gy - 270); for (let n = Math.max(0, Math.floor((alt - 230) / 45)), end = n + 11; n < end; n++) { const py = y(155 + n * 45, 0.8), z = 0.6 + ((n * 7) % 5) * 0.16; if (py > -200 && py < 1280) g.drawImage(planet(n), n % 2 ? 150 + ((n * 131) % 200) : 1120 + ((n * 97) % 260), py - 150 * z, 360 * z, 300 * z); } }
  if (!clouds) { const my = y(100, 0.75); if (my > -380 && my < 1460) g.drawImage(moon(), 1040, my - 360); for (let n = 0; n < 9; n++) { const cy = y(34 + n * 7.5, 1.15), x = ((n * 517 + t * (7 + (n % 3) * 5)) % 2800) - 880; if (cy > -260 && cy < 1200) { g.globalAlpha = 0.72; g.drawImage(cloud(n % 3), x, cy - 130, 900, 260); } } g.globalAlpha = 1; }
  if (ground < 1700) g.drawImage(town(), 0, ground - 540);
}

/** a sparkly ladder, red sides and gold rungs, between two heights on the screen. y(n): the height of rung n. step: draw every one, or every other from far off */
export function ladder(g: G2, x: number, w: number, top: number, bottom: number, from: number, till: number, y: (n: number) => number, now: number, dim: boolean, step = 1) {
  from = Math.ceil(from / step) * step; g.save(); if (dim) g.globalAlpha = 0.4; const each = (f: (n: number, q: number) => void) => { for (let n = from; n <= till; n += step) { const q = y(n); if (q >= top && q <= bottom) f(n, q); } }, bar = (c: string, h: number, dy: number) => { g.fillStyle = c; each((_, q) => g.fillRect(x - w / 2, q + dy, w, h)); };
  bar('#8a5208', 6, 0); bar('#f7b92c', 4, -1); bar('#fff0a8', 1.6, -1);
  for (const s of [-1, 1]) { const r = x + (s * w) / 2; g.fillStyle = '#6d0a16'; g.fillRect(r - 9, top, 18, bottom - top); g.fillStyle = C.gold; g.fillRect(r - 8, top, 16, bottom - top); g.fillStyle = L(g, r - 6, 0, r + 6, 0, '#ff6a5c', '#d8182c', '#8f0c1e'); g.fillRect(r - 6, top, 12, bottom - top); }
  // glitter: fixed to the ladder, so it moves with it, and each speck catches the light in its own time
  const t = now / 1000, tw = (n: number, k: number) => { const u = Math.sin(t * (1.4 + ((n * 7 + k * 3) % 5) * 0.45) + n * 2.4 + k * 1.9); return u > 0 ? u * u : 0; };
  each((n, q) => { for (const s of [-1, 1]) { const r = x + (s * w) / 2, k = s > 0 ? 1 : 0; g.fillStyle = n % 2 ? '#fff3c0' : '#ffc4b0'; g.globalAlpha = (dim ? 0.3 : 1) * (0.35 + 0.65 * tw(n, k)); g.fillRect(r - 4 + ((n * 5 + k * 3) % 8), q - 5 + ((n * 3) % 7), 2.6, 2.6); } });
  each((n, q) => { const k = n % 3, a = tw(n * 3, k + 2); if (a < 0.55 || (n / step) % 2) return; const px = k ? x + (k === 1 ? -1 : 1) * (w / 2) : x - w * 0.3 + ((n * 17) % 10) * w * 0.06, r = (a - 0.4) * 15; g.globalAlpha = (dim ? 0.3 : 1) * a; g.fillStyle = '#fffbe0'; g.beginPath(); g.moveTo(px, q - r); g.lineTo(px + r * 0.18, q - r * 0.18); g.lineTo(px + r, q); g.lineTo(px + r * 0.18, q + r * 0.18); g.lineTo(px, q + r); g.lineTo(px - r * 0.18, q + r * 0.18); g.lineTo(px - r, q); g.lineTo(px - r * 0.18, q - r * 0.18); g.fill(); }); g.restore();
}
/** what Panda throws: bamboo, a snowball or a stottie (a big flat North East bread bun) */
export const thing = (k: number) => keep('thing' + k, 200, 200, g => {
  E(g, 100, 100, 100, 100, glow(g, 100, 100, 50, 100, 'rgba(12,18,62,.6)', 'rgba(12,18,62,0)'));
  if (k === 0) { g.translate(100, 100); g.rotate(0.5); for (let i = -1; i < 2; i++) { g.fillStyle = L(g, -17, 0, 17, 0, '#c8f07a', '#6cc03a', '#2f7d22'); g.beginPath(); g.roundRect ? g.roundRect(-16, i * 52 - 25, 32, 50, 7) : g.rect(-16, i * 52 - 25, 32, 50); g.fill(); g.fillStyle = '#e9ffc0'; g.fillRect(-18, i * 52 - 27, 36, 6); } P(g, 'M14 -30 C44 -64 74 -58 84 -44 C62 -30 36 -24 14 -30Z M-14 24 C-40 -4 -68 -2 -80 12 C-58 26 -34 30 -14 24Z', '#3da33a', '#1f6a24', 3); }
  if (k === 1) { B(g, 100, 100, 74, 74, '#dfe9ff'); E(g, 76, 72, 24, 17, 'rgba(255,255,255,.95)', -0.6); [[120, 130], [140, 98], [92, 146]].forEach(([x, y]) => E(g, x, y, 9, 6, 'rgba(130,150,210,.4)')); }
  if (k === 2) { E(g, 100, 116, 84, 54, '#8a4e1c'); E(g, 100, 104, 84, 54, glow(g, 80, 80, 8, 100, '#ffe2a6', '#eab25e', '#b8712c')); E(g, 100, 98, 12, 7, '#9a5c22'); [[58, 94], [138, 88], [80, 124], [126, 122], [92, 72]].forEach(([x, y]) => E(g, x, y, 13, 6, 'rgba(255,250,235,.75)')); }
});
export function heart(g: G2, x: number, y: number, r: number, c = C.heart) { P(g, `M${x} ${y + r} C${x - r * 1.9} ${y - r * 0.25} ${x - r * 0.95} ${y - r * 1.45} ${x} ${y - r * 0.45} C${x + r * 0.95} ${y - r * 1.45} ${x + r * 1.9} ${y - r * 0.25} ${x} ${y + r}Z`, c); E(g, x - r * 0.5, y - r * 0.45, r * 0.24, r * 0.17, 'rgba(255,255,255,.75)', -0.6); }

function paint(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, 1080, '#0b1244', '#27398c', '#6d7fd0'); g.fillRect(0, 0, 1920, 1080); g.drawImage(stars(), 0, 0); g.drawImage(moon(), 1240, -30, 640, 640); g.globalAlpha = 0.8; g.drawImage(cloud(0), 1050, 470, 900, 230); g.drawImage(cloud(1), 640, 580, 760, 190); g.globalAlpha = 1; g.drawImage(town(), 0, 520);
  g.save(); g.translate(1130, 1080); g.rotate(0.19); ladder(g, 0, 120, -1300, 0, 0, 44, n => -n * 28 - 14, 0, false); g.restore();
}
export const SCENE: StartScene = {
  art: 'S6_moon', paint, music: TUNES.theme, snow: true,
  how: [['The dash', 'Tap quick answers for thirty seconds. Every right one is two more lives.'], ['Climb', 'Every answer is a number. Your guess is how many rungs you go up.'], ['Low or high', 'Too low costs a life for every one you are short. Too high and you fall off.'], ['Lamps', 'Each tenth rung is worth more. Step off any time and keep the last lamp you passed.'], ['Spot on', 'An exact guess makes that lamp safe, even if you fall, and wins five lives.'], ['Cass, Panda and Logi', 'Find their presents on the ladder and they will help you out. And watch for the panda suit.']],
};
