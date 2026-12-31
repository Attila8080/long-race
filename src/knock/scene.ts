// The rooms behind the fights and the ground to stand on, painted in code, each once and kept at the size the screen shows it.
// A picture called art/S1_knock_<arena> goes in front of the painted room when there is one; the ground is always painted here, because it moves and has to be exactly where the rules say.
import { W, H, type G2 } from '../party/stage';
import { dots, light } from '../party/light';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { path as P, oval as E, round as R, line as L, glow, shade } from '../party/brush';
import { figure, HUES } from './look';
import { TUNES } from './sound';
import type { Arena, Slab } from './arena';
import type { Fig } from './engine';
const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1), INK = '#20131f';
const rect = (g: G2, x: number, y: number, w: number, h: number, c: string | CanvasGradient) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const halo = (g: G2, x: number, y: number, r: number, c: string) => { g.fillStyle = glow(g, x, y, 0, r, c, 'rgba(0,0,0,0)'); g.fillRect(x - r, y - r, r * 2, r * 2); };
/** the edges go dark, so the fight stands out */
const dusk = (g: G2) => { const q = g.createRadialGradient(960, 500, 420, 960, 540, 1180); q.addColorStop(0, 'rgba(8,4,24,0)'); q.addColorStop(1, 'rgba(8,4,24,.72)'); rect(g, 0, 0, W, H, q); };
function moonWindow(g: G2, x: number, y: number, w: number, h: number) { rect(g, x - 18, y - 18, w + 36, h + 36, '#33254a'); rect(g, x, y, w, h, L(g, 0, y, 0, y + h, '#132a5e', '#3d64a8')); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + rnd(i, 4) * 0.6; E(g, x + rnd(i, 1) * w, y + rnd(i, 2) * h, 2, 2, '#fff'); } g.globalAlpha = 1; E(g, x + w * 0.68, y + h * 0.27, w * 0.13, w * 0.13, '#fff6d8'); rect(g, x + w / 2 - 7, y, 14, h, '#33254a'); rect(g, x, y + h * 0.46, w, 14, '#33254a'); P(g, `M${x} ${y + h} v-34 q${w * 0.2} -26 ${w * 0.4} -6 t${w * 0.6} -4 v44Z`, '#e8f1ff'); }

const ROOM: Record<string, (g: G2) => void> = {
  mantel(g) { // a fireplace, close up: the wall and its mirror above, the fire's glow from below
    rect(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#2a2150', '#503062', '#7a3d4c')); for (let x = 0; x < W; x += 96) for (let y = 30; y < 880; y += 120) P(g, `M${x + ((y / 120) & 1) * 48} ${y} q14 18 0 40 q-14 -22 0 -40Z`, 'rgba(255,220,255,.055)');
    E(g, 960, 300, 372, 272, '#6b4417'); E(g, 960, 300, 362, 262, L(g, 600, 60, 1320, 560, '#f0c66a', '#96661f', '#e5b354')); E(g, 960, 300, 326, 228, L(g, 700, 80, 1200, 520, '#40588f', '#2a3768', '#1b2247')); P(g, 'M740 200 L900 90 M720 270 L1000 84', '', 'rgba(255,255,255,.12)', 24);
    halo(g, 960, 1130, 820, 'rgba(255,140,50,.55)'); rect(g, 430, 910, 1060, 170, '#160a14'); for (const [n, w, h, c] of [[7, 130, 150, '#c93a1c'], [8, 96, 118, '#ff7a28'], [9, 60, 78, '#ffd05a']] as const) for (let i = 0; i < n; i++) { const x = 500 + ((i + 0.5) * 920) / n, q = h * (0.7 + rnd(i, n) * 0.6), y = 1086, d = (rnd(i, n + 3) - 0.5) * 40; g.globalAlpha = 0.85; P(g, `M${x - w / 2} ${y} C${x - w * 0.6} ${y - q * 0.6} ${x + d} ${y - q * 0.5} ${x + d * 1.4} ${y - q} C${x + d + w * 0.25} ${y - q * 0.6} ${x + w * 0.6} ${y - q * 0.5} ${x + w / 2} ${y}Z`, c); } g.globalAlpha = 1;
    const wall = L(g, 0, 860, 0, H, '#8f4a42', '#4a2230'); rect(g, 150, 874, 290, 206, wall); rect(g, 1480, 874, 290, 206, wall); for (let y = 880; y < H; y += 44) for (let x = 150; x < 1770; x += 74) if (x < 420 || x > 1470) { g.strokeStyle = 'rgba(30,10,20,.4)'; g.lineWidth = 4; g.strokeRect(x + (((y - 880) / 44) & 1) * 30, y, 74, 44); }
    for (const [x, c] of [[190, '#d8433f'], [1650, '#3f9e5c']] as const) { P(g, `M${x} 850 h84 v110 q46 20 40 58 q-6 26 -48 20 l-72 -10 q-14 -60 -4 -178Z`, L(g, x, 0, x + 110, 0, shade(c, 0.15), shade(c, -0.35)), INK, 5); P(g, `M${x - 8} 844 h100 v34 h-100Z`, '#f6efe6', INK, 5); }
  },
  train(g) { // under the tree, along the skirting
    rect(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#16304f', '#28506e', '#3f6f78')); for (let x = 0; x < W; x += 160) rect(g, x, 0, 80, 640, 'rgba(255,255,255,.035)'); moonWindow(g, 1290, 70, 380, 350); rect(g, 0, 640, W, 150, L(g, 0, 640, 0, 790, '#f0e6da', '#a89a9c')); rect(g, 0, 640, W, 10, '#fff'); rect(g, 0, 700, W, 5, 'rgba(60,40,70,.35)');
    rect(g, 0, 790, W, 290, L(g, 0, 790, 0, H, '#7e4a2f', '#2f1720')); for (let i = -8; i < 9; i++) P(g, `M${960 + i * 90} 790 L${960 + i * 330} 1080`, '', 'rgba(20,8,16,.45)', 4);
    P(g, 'M180 -80 L620 560 Q400 640 -260 560Z', L(g, 0, 0, 620, 0, '#14523f', '#1f7a50')); for (let i = 0; i < 90; i++) { const y = 30 + rnd(i, 1) * 520, w = 60 + y * 0.62, x = 180 + (rnd(i, 2) - 0.5) * w * 1.4; P(g, `M${x} ${y} q16 22 36 24 q-22 8 -44 0Z`, 'rgba(120,230,160,.16)'); } [['#e5484d', 90, 200], ['#f3b93f', 300, 330], ['#5aa7e8', 60, 440], ['#d56bd0', 380, 480], ['#f3b93f', 190, 90]].forEach(([c, x, y]) => R(g, +x, +y, 25, 25, String(c))); for (let i = 0; i < 16; i++) { const x = 30 + rnd(i, 7) * 420, y = 110 + rnd(i, 8) * 420; halo(g, x, y, 34, ['rgba(255,220,120,.8)', 'rgba(255,120,120,.7)', 'rgba(140,220,255,.7)'][i % 3]); }
    for (const [x, y, w, h, c, r] of [[60, 640, 210, 180, '#c23b50', '#ffe08a'], [250, 700, 130, 120, '#3b7fc2', '#fff'], [1660, 660, 200, 170, '#7a4fb8', '#8ff0c0']] as const) { rect(g, x, y, w, h, L(g, x, 0, x + w, 0, shade(c, 0.1), shade(c, -0.4))); rect(g, x + w / 2 - 12, y, 24, h, r); E(g, x + w / 2 - 22, y - 10, 25, 14, r, 0.4); E(g, x + w / 2 + 22, y - 10, 25, 14, r, -0.4); }
    rect(g, 0, 944, W, 14, '#d5dbe6'); rect(g, 0, 958, W, 8, '#6f7788'); for (let x = 10; x < W; x += 74) rect(g, x, 966, 44, 24, '#4a2a20'); rect(g, 0, 990, W, 10, 'rgba(0,0,0,.35)');
  },
  tree(g) { // high in the branches, the room far off
    rect(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#0c1f38', '#143a4a', '#0d2f33')); for (let i = 0; i < 26; i++) halo(g, rnd(i, 1) * W, rnd(i, 2) * H, 40 + rnd(i, 3) * 90, ['rgba(255,200,110,.24)', 'rgba(255,120,130,.2)', 'rgba(130,200,255,.2)'][i % 3]);
    P(g, 'M900 1080 L936 -20 H984 L1020 1080Z', L(g, 900, 0, 1020, 0, '#5c3b29', '#2a1916'));
    for (let row = 0; row < 6; row++) for (const s of [-1, 1]) { const y = 20 + row * 200 + (s > 0 ? 70 : 0), len = 760 + row * 70; for (let k = 0; k < 3; k++) { const c = ['#0c3a34', '#10493c', '#175a45'][k]; g.save(); g.translate(960, y + k * 34); g.scale(s, 1); P(g, `M0 0 Q${len * 0.5} 10 ${len} ${150 - k * 20} Q${len * 0.5} ${130 - k * 10} 0 ${90}Z`, c); for (let i = 0; i < 20; i++) { const t = i / 20, x = len * t, yy = 10 + t * t * 135; P(g, `M${x} ${yy} l34 44 M${x + 10} ${yy} l6 50`, '', c, 9); } g.restore(); } }
    const cs = ['#e5484d', '#f3b93f', '#5aa7e8', '#d56bd0', '#f0f4ff']; for (let i = 0; i < 17; i++) { const x = 60 + rnd(i, 11) * 1800, y = 60 + rnd(i, 12) * 960, r = 22 + rnd(i, 13) * 22; P(g, `M${x} ${y - r} v-22`, '', '#d9b65a', 3); R(g, x, y, r, r, cs[i % 5]); E(g, x - r * 0.35, y - r * 0.4, r * 0.2, r * 0.14, 'rgba(255,255,255,.85)', -0.6); } for (let i = 0; i < 34; i++) { const x = rnd(i, 21) * W, y = rnd(i, 22) * H; halo(g, x, y, 42, ['rgba(255,220,120,.75)', 'rgba(255,110,110,.65)', 'rgba(120,220,255,.65)'][i % 3]); E(g, x, y, 5, 7, '#fff8e0'); } rect(g, 0, 0, W, H, 'rgba(6,16,34,.34)');
  },
  scales(g) { // the kitchen worktop at midnight
    rect(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#27304f', '#46506f')); for (let y = 0; y < 760; y += 96) for (let x = -48; x < W; x += 148) { const c = ((x + 48) / 148 + y / 96 * 3) % 7 === 0 ? '#5f7ea3' : '#5a6687'; rect(g, x + ((y / 96) & 1) * 74 + 3, y + 3, 142, 90, L(g, 0, y, 0, y + 96, shade(c, 0.05), shade(c, -0.22))); } moonWindow(g, 110, 90, 330, 330);
    P(g, 'M1240 90 H1810', '', '#1c1626', 14); for (const [x, c, r] of [[1310, '#c56a3b', 62], [1480, '#c9ced9', 74], [1660, '#c56a3b', 54]] as const) { P(g, `M${x} 92 V210`, '', '#1c1626', 7); E(g, x, 210 + r, r + 5, r + 5, INK); R(g, x, 210 + r, r, r, c); E(g, x, 210 + r, r * 0.72, r * 0.72, shade(c, -0.3)); }
    rect(g, 0, 760, W, 40, L(g, 0, 760, 0, 800, '#2a2036', '#17101f')); rect(g, 0, 930, W, 150, L(g, 0, 930, 0, H, '#c99a68', '#6d432c')); rect(g, 0, 930, W, 12, '#f0c896'); for (let i = 0; i < 12; i++) P(g, `M0 ${960 + i * 13} Q${500 + rnd(i) * 900} ${950 + i * 13 + rnd(i, 2) * 26} 1920 ${962 + i * 13}`, '', 'rgba(70,30,20,.16)', 3);
    for (const [x, w, h, c, t] of [[60, 130, 210, '#e9dcc3', 'TEA'], [200, 110, 170, '#e9dcc3', 'SALT'], [1730, 140, 230, '#cf5148', 'FLOUR']] as const) { rect(g, x, 930 - h, w, h, L(g, x, 0, x + w, 0, shade(c, 0.1), shade(c, -0.35))); rect(g, x - 6, 916 - h, w + 12, 24, shade(c, -0.45)); g.fillStyle = 'rgba(40,20,30,.7)'; g.font = "34px 'Bowlby One', Impact, sans-serif"; g.textAlign = 'center'; g.fillText(t, x + w / 2, 930 - h / 2); } halo(g, 960, 240, 640, 'rgba(255,214,140,.22)');
  },
};
const kept = new Map<string, HTMLCanvasElement>(), photos = new Map<string, HTMLImageElement>();
export function room(id: string): HTMLCanvasElement {
  let c = kept.get(id); if (c) return c; while (kept.size > (light.on ? 0 : 1)) { const k = kept.keys().next().value!; kept.get(k)!.width = 0; kept.delete(k); }
  c = document.createElement('canvas'); const w = light.on ? dots(W) : 1600, h = light.on ? dots(H) : 900; c.width = w; c.height = h; kept.set(id, c); const g = c.getContext('2d')!, art = 'S1_knock_' + id, me = c;
  g.save(); g.scale(w / W, h / H); (ROOM[id] || ROOM.mantel)(g); dusk(g); g.restore();
  if (ART.some(a => a.split('.')[0] === art)) { const old = photos.get(art), im = old || new Image(), on = () => { g.drawImage(im, 0, 0, w, h); g.save(); g.scale(w / W, h / H); dusk(g); g.restore(); }; if (old && old.complete && old.naturalWidth) on(); else { im.onload = () => { if (kept.get(id) === me) on(); }; if (!old) { photos.set(art, im); im.src = sceneUrl({ ...SCENE, art }); } } } return c;
}

// ---------- the ground ----------
const GROUND: Record<string, (g: G2, i: number, w: number, h: number) => void> = {
  mantel(g, i, w, h) {
    if (!i) { rect(g, 0, 0, w, h, L(g, 0, 0, 0, h, '#c98d5c', '#7d472f', '#3d1d1d')); rect(g, -18, 0, w + 36, 26, L(g, 0, 0, 0, 26, '#f7d29c', '#a96b41')); P(g, `M-18 0 H${w + 18} V26 H-18Z`, '', INK, 5); P(g, `M0 26 H${w} V${h} H0Z`, '', INK, 5); for (let x = 60; x < w - 30; x += 92) P(g, `M${x} 40 q23 26 46 0`, '', 'rgba(255,220,160,.55)', 5);
      for (let k = 0; k <= 8; k++) { const x = (k * w) / 8; if (k) P(g, `M${x - w / 8} 14 Q${x - w / 16} 66 ${x} 14`, '', '#2c8a50', 15); } for (let k = 0; k < 24; k++) { const t = ((k + 0.5) % 3) / 3, x = (Math.floor(k / 3) + t) * (w / 8); E(g, x, 14 + Math.sin(t * Math.PI) * 27, 6, 6, k % 2 ? '#e5484d' : '#ffd968'); } }
    else if (i === 1) { for (const x of [36, w - 36]) { rect(g, x - 9, 16, 18, 194, L(g, x - 9, 0, x + 9, 0, '#ffe39a', '#9c6a1e')); P(g, `M${x - 9} 16 h18 v194 h-18Z`, '', INK, 4); E(g, x, 110, 16, 12, INK); R(g, x, 110, 13, 9, '#f0c14f'); } board(g, w, '#a8343c'); g.fillStyle = '#ffe8b8'; g.font = "15px 'Bowlby One', Impact, sans-serif"; g.textAlign = 'center'; g.fillText('BEDTIME STORIES', w / 2, 21); }
    else { P(g, `M40 20 H${w - 40} L${w - 16} 280 H16Z`, L(g, 0, 0, w, 0, '#8a5330', '#5a3020', '#2f1614'), INK, 5); E(g, w / 2, 130, 84, 84, INK); E(g, w / 2, 130, 77, 77, '#e2b04e'); E(g, w / 2, 130, 66, 66, '#fff8e2'); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; P(g, `M${w / 2 + Math.cos(a) * 52} ${130 + Math.sin(a) * 52} L${w / 2 + Math.cos(a) * 60} ${130 + Math.sin(a) * 60}`, '', INK, 5); } P(g, `M${w / 2} 130 L${w / 2 - 6} 84 M${w / 2} 130 L${w / 2 + 10} 98`, '', INK, 7); board(g, w, '#7a4428'); }
  },
  train(g, i, w, h) {
    const wheels = (xs: number[], r: number, y = 154) => xs.forEach(x => { E(g, x, y - r, r + 4, r + 4, INK); R(g, x, y - r, r, r, '#c8433c'); E(g, x, y - r, r * 0.45, r * 0.45, '#ffd968'); for (let a = 0; a < 3; a++) P(g, `M${x - Math.cos(a) * r * 0.9} ${y - r - Math.sin(a) * r * 0.9} L${x + Math.cos(a) * r * 0.9} ${y - r + Math.sin(a) * r * 0.9}`, '', INK, 3); });
    if (i === 3) { P(g, `M${w / 2} -520 V-26 M${w / 2} -26 L18 6 M${w / 2} -26 L${w - 18} 6`, '', '#cdd5e4', 6); board(g, w, '#d99a35'); for (let x = 14; x < w - 20; x += 44) P(g, `M${x} 26 l16 -22 h14 l-16 22Z`, INK); return; }
    const c = ['#2f7f5a', '#c9862f', '#a63a4a'][i], b = i === 1 ? 152 - 30 : 164 - 10; wheels(i === 1 ? [62, w - 62] : i ? [70, 170, w - 170, w - 70] : [70, 160, w - 90], i === 1 ? 26 : 30, i === 1 ? 128 : b + 20);
    if (!i) { P(g, `M10 14 H${w - 10} V${h} H10Z`, L(g, 0, 0, 0, h, shade(c, 0.25), c, shade(c, -0.45)), INK, 5); for (const x of [150, 250, 350]) rect(g, x, 16, 10, h - 4, '#ffd968'); P(g, `M10 34 L-46 ${h + 20} H20 Z`, '#ffd968', INK, 5); E(g, 14, 48, 17, 17, INK); E(g, 14, 48, 13, 13, '#fff3b8'); board(g, w, shade(c, -0.25)); return; }
    P(g, `M6 14 H${w - 6} V${h} H6Z`, L(g, 0, 0, 0, h, shade(c, 0.22), c, shade(c, -0.45)), INK, 5); if (i === 2) for (let k = 0; k < 5; k++) { P(g, `M${34 + k * 80} 36 h58 v46 h-58Z`, L(g, 0, 36, 0, 82, '#fff2b0', '#ffb84d'), INK, 4); } else { for (let x = 30; x < w - 20; x += 46) P(g, `M${x} 28 V${h - 4}`, '', 'rgba(40,16,10,.4)', 4); g.fillStyle = '#fff1cf'; g.font = "27px 'Bowlby One', Impact, sans-serif"; g.textAlign = 'center'; g.fillText('MIND THE GAP', w / 2, 56); } board(g, w, shade(c, -0.25));
  },
  tree(g, i, w, h) {
    const d = h || 24, c = i ? '#1f7a50' : '#1a6b48'; P(g, `M0 8 Q${w / 2} ${d * 0.5} ${w} 8 L${w - 30} ${d + 8} Q${w / 2} ${d + 26} 30 ${d + 8}Z`, L(g, 0, 0, 0, d + 20, '#6b4430', '#2f1a17'), INK, 5); for (let k = 0; k < w / 15; k++) { const x = 6 + k * 15, q = Math.sin((x / w) * Math.PI); P(g, `M${x} 4 L${x - 14} ${d * 0.6 + 22 + q * 16} L${x + 16} ${d * 0.5 + 16 + q * 14}Z`, k % 3 ? c : shade(c, 0.2)); }
    P(g, `M-6 6 Q${w * 0.25} -5 ${w / 2} 3 T${w + 6} 6 Q${w * 0.8} 18 ${w * 0.62} 13 Q${w * 0.4} 22 ${w * 0.24} 13 Q8 22 -6 6Z`, '#f4f9ff', INK, 4); if (i) { const x = i % 2 ? w * 0.22 : w * 0.8, k = ['', '#e5484d', '#5aa7e8', '#f3b93f', '#d56bd0'][i]; P(g, `M${x} 34 v18`, '', '#d9b65a', 4); E(g, x, 76, 27, 27, INK); R(g, x, 76, 24, 24, k); E(g, x - 9, 66, 5, 3.4, '#fff', -0.6); } else for (let k = 0; k < 7; k++) { const x = 50 + k * 90; P(g, `M${x} 46 q4 10 0 16`, '', INK, 3); E(g, x, 74, 7, 11, ['#ffd968', '#ff7a6b', '#8fe0ff'][k % 3]); }
  },
  scales(g, i, w, h) {
    if (!i) { P(g, `M0 10 H${w} L${w - 34} ${h + 4} H34Z`, L(g, 0, 0, w, 0, '#ef6a5f', '#c23b45', '#6e1a30'), INK, 5); E(g, w / 2, 62, 66, 40, INK); E(g, w / 2, 62, 60, 35, '#fff8e2'); for (let k = -3; k < 4; k++) { const a = k * 0.4 - Math.PI / 2; P(g, `M${w / 2 + Math.cos(a) * 46} ${74 + Math.sin(a) * 38} L${w / 2 + Math.cos(a) * 54} ${74 + Math.sin(a) * 46}`, '', INK, 4); } board(g, w, '#8f2436'); }
    else if (i === 3) { P(g, `M${w / 2 - 13} 14 h26 v256 h-26Z`, L(g, w / 2 - 13, 0, w / 2 + 13, 0, '#ffe39a', '#9c6a1e'), INK, 4); board(g, w, '#c98f2c'); } else { P(g, `M0 8 Q10 62 ${w * 0.3} 66 H${w * 0.7} Q${w - 10} 62 ${w} 8Z`, L(g, 0, 0, w, 0, '#f2d68c', '#c08f36', '#6d4a15'), INK, 5); P(g, `M${w * 0.18} 34 Q${w * 0.3} 52 ${w * 0.5} 52`, '', 'rgba(255,255,255,.6)', 6); board(g, w, '#d6a746'); }
  },
};
/** the edge you stand on: always a pale line, so it is plain where the ground is */
function board(g: G2, w: number, c: string) { P(g, `M0 0 H${w} V22 H0Z`, L(g, 0, 0, 0, 22, shade(c, 0.45), c), INK, 5); P(g, `M6 5 H${w - 6}`, '', 'rgba(255,255,255,.55)', 4); }
const pieces = new Map<string, HTMLCanvasElement>(), M = 60, UP = 10;
/** how far each hangs down */
const DEEP: Record<string, number[]> = { mantel: [84, 222, 290], train: [190, 150, 190, 40], tree: [120, 116, 116, 116, 116], scales: [128, 78, 78, 280] };
export function ground(g: G2, a: Arena, i: number, s: Slab, scale: number) {
  const k = a.id + i + '/' + scale; let c = pieces.get(k); const w = s.w + M * 2, h = DEEP[a.id][i] + UP + 10;
  if (!c) { if (pieces.size > 9) { pieces.forEach(x => { x.width = 0; }); pieces.clear(); } c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale); const q = c.getContext('2d')!; q.scale(scale, scale); q.translate(M, UP); GROUND[a.id](q, i, s.w, s.h); pieces.set(k, c); }
  const at = (x: number) => (light.on ? Math.round(x * scale) / scale : x); if (a.id === 'train' && i === 3) P(g, `M${s.x + s.w / 2} -10 V${s.y - 24} M${s.x + s.w / 2} ${s.y - 26} L${s.x + 18} ${s.y + 6} M${s.x + s.w / 2} ${s.y - 26} L${s.x + s.w - 18} ${s.y + 6}`, '', '#aeb9cc', 6); g.drawImage(c, at(s.x - M), at(s.y - UP), c.width / scale, c.height / scale);
}

// ---------- the start screen, until there is a picture for it ----------
function start(g: G2) {
  ROOM.mantel(g); rect(g, 0, 0, W, H, 'rgba(10,4,26,.22)'); g.save(); g.translate(420, 90); g.scale(1.12, 1.12); g.save(); g.translate(180, 780); GROUND.mantel(g, 0, 1240, 74); g.restore();
  const f = (who: number, x: number, y: number, pose: string, face: number, z: number, o: Partial<Fig> = {}) => { g.save(); g.translate(x, y); g.scale(z, z); figure(g, { rid: '', who, side: 0, x: 0, y: 0, vx: 0, vy: 0, face, wob: 0, lives: 1, pose, pt: 0.13, inv: false, guard: 100, dizzy: false, has: '', bird: false, gone: false, wind: 0.5, load: 0, ...o }, { px: 3, now: 1234, hue: HUES[who] }); g.restore(); };
  P(g, 'M700 470 L850 520 L800 380 L900 500 L980 330 L970 500 L1110 420 L1010 540 L1140 600 L990 590 L1020 720 L920 610 L820 700 L860 580Z', '#ffe27a', '#fff', 8); f(3, 640, 778, 'bigside', 1, 2.7); f(0, 1010, 560, 'stun', -1, 2.5, { vx: 300 }); f(6, 380, 780, 'run', 1, 2.1, { vx: 500 }); f(4, 1230, 780, 'guard', -1, 2.1); f(5, 1130, 330, 'roll', -1, 1.9); f(2, 760, 330, 'air', 1, 1.9, { vy: -500 }); g.restore();
}
export const SCENE: StartScene = {
  art: 'S1_knock', paint: start, music: TUNES.theme, snow: false,
  how: [['Knock them off', 'Every hit adds wobble. The more somebody wobbles, the further the next hit sends them.'], ['Hit, and hold to wallop', 'Tap for a quick one, hold for a big one. Lean the stick to choose which way.'], ['Tricks', 'Everybody has their own. With the stick up, Trick is a leap that gets you home.'], ['Guard', 'Hold it to block. Lean and press it to roll out of the way.'], ['Out of lives?', 'You come back as a robin and drop snowballs on whoever is left.']],
};
