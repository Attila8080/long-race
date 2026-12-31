// Hide Till Dawn's pictures, painted in code: the start screen, the town at night from above with its thirteen buildings, and a room for every place with
// its four hiding places. A picture in art/ takes a painted one's place by name: S1_dawn (the start screen), S1_dawn_map (the snow under the town, without
// buildings) and S1_dawn_<place> (the room or street behind the hiding places). Everything is painted once and kept.
import { type G2 } from '../party/stage';
import { dots, light } from '../party/light';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { path as P, oval as E, round as B, line as L, glow, once, shade } from '../party/brush';
import { act as animal } from '../party/cast';
import { TUNES } from './sound';
import { AT, PLACES, ROADS, type Look } from './town';

/** a steady "random" number for drawing, 0 to 1 */
export const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
export const COL = ['#ff7f73', '#7fd4ff', '#ffd05e', '#7de0a0', '#ff9fd6', '#c3a6ff', '#ffb070', '#c5ec6a'];
const store = new Map<string, HTMLCanvasElement>(), INK = '#060b18', SNOW = '#dce9fb';
const make = (key: string, w: number, h: number, paint: (g: G2) => void) => once(store, key, w, h, paint);
const box = (g: G2, x: number, y: number, w: number, h: number, c: string | CanvasGradient) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const fir = (g: G2, x: number, y: number, s: number, c = '#16364a', snow = true) => { for (let k = 0; k < 4; k++) { const w = s * (0.2 + k * 0.11), t = y - s + k * s * 0.21; P(g, `M${x} ${t} L${x + w} ${t + s * 0.32} H${x - w}Z`, shade(c, -0.12 * (3 - k))); if (snow) P(g, `M${x} ${t} L${x + w * 0.55} ${t + s * 0.17} Q${x} ${t + s * 0.12} ${x - w * 0.62} ${t + s * 0.2}Z`, 'rgba(214,232,255,.75)'); } box(g, x - s * 0.04, y - s * 0.06, s * 0.08, s * 0.1, '#0c1420'); };
const pane = (g: G2, x: number, y: number, w: number, h: number, lit = true) => { box(g, x, y, w, h, lit ? '#ffcf6a' : '#1a2b48'); g.strokeStyle = 'rgba(20,14,20,.7)'; g.lineWidth = Math.max(1, w * 0.09); g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); };
/** a house: walls, a snowy roof. x is its middle, y the ground */
const house = (g: G2, x: number, y: number, w: number, h: number, r: number, c: string) => { box(g, x - w / 2, y - h, w, h, L(g, x - w / 2, 0, x + w / 2, 0, shade(c, 0.12), c, shade(c, -0.42))); P(g, `M${x - w / 2 - 7} ${y - h + 3} L${x} ${y - h - r} L${x + w / 2 + 7} ${y - h + 3}Z`, L(g, 0, y - h - r, 0, y - h, '#f6faff', '#a9c1e4')); };

// ---------- the buildings, as the map shows them ----------
export const BW = 200, BH = 180;
const BUILD: Record<string, (g: G2) => void> = {
  woods: g => { [[46, 128, 84], [150, 130, 92], [98, 112, 100], [70, 160, 80], [126, 164, 88]].forEach(([x, y, s]) => fir(g, x, y, s, '#1d5a4e')); },
  church: g => { house(g, 118, 156, 96, 58, 34, '#7787a6'); box(g, 46, 58, 40, 98, L(g, 46, 0, 86, 0, '#8d9dbd', '#5c6b8a')); P(g, 'M40 60 L66 4 L92 60Z', L(g, 0, 4, 0, 60, '#f6faff', '#9fb7dd')); P(g, 'M66 -6 V12 M59 2 H73', '', '#ffd36a', 4); E(g, 66, 84, 10, 14, '#ffcf6a'); [104, 132].forEach(x => P(g, `M${x - 8} 142 V122 Q${x} 108 ${x + 8} 122 V142Z`, '#ffcf6a')); },
  school: g => { house(g, 100, 156, 146, 62, 26, '#b4584c'); box(g, 84, 44, 32, 40, '#c46a5c'); P(g, 'M78 46 L100 20 122 46Z', '#eef5ff'); E(g, 100, 62, 11, 11, '#fff7dc'); P(g, 'M100 62 V54 M100 62 H106', '', INK, 2.5); [38, 62, 126, 150].forEach(x => pane(g, x, 108, 16, 22)); box(g, 90, 118, 20, 38, '#3a2030'); },
  station: g => { house(g, 88, 150, 128, 50, 26, '#4d7f78'); E(g, 88, 92, 12, 12, '#fff7dc'); P(g, 'M88 92 V84 M88 92 H94', '', INK, 2.5); [38, 62, 104, 128].forEach(x => pane(g, x, 112, 14, 22)); box(g, 10, 156, 184, 5, '#8a95a8'); for (let i = 0; i < 9; i++) box(g, 16 + i * 20, 160, 8, 8, '#4a4250'); P(g, 'M150 156 V128 H164 V116 H176 V128 H192 V156Z', '#d8483c'); E(g, 162, 157, 7, 7, '#222'); E(g, 182, 157, 7, 7, '#222'); },
  bridge: g => { P(g, 'M4 120 Q100 66 196 120 V146 H172 Q160 108 132 110 Q106 112 100 146 Q92 110 66 110 Q38 110 30 146 H4Z', L(g, 0, 80, 0, 150, '#9aa8c4', '#55627e')); P(g, 'M4 118 Q100 62 196 118', '', '#f2f8ff', 9); [34, 100, 166].forEach(x => { P(g, `M${x} ${x === 100 ? 86 : 104} v-34`, '', '#39445c', 4); E(g, x, x === 100 ? 50 : 68, 7, 7, '#ffd97a'); }); },
  hotel: g => { house(g, 100, 158, 104, 108, 24, '#8a5a96'); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) pane(g, 58 + c * 23, 62 + r * 27, 13, 18, (r * 3 + c * 5) % 4 !== 1); P(g, 'M80 138 H120 L126 148 H74Z', '#e8503c'); box(g, 90, 146, 20, 12, '#2a1626'); },
  square: g => { E(g, 100, 152, 84, 16, 'rgba(225,238,255,.5)'); fir(g, 100, 156, 146, '#1f6a4c'); [[84, 76, 0], [116, 92, 1], [92, 110, 2], [124, 126, 3], [74, 130, 4], [102, 60, 1], [104, 132, 0]].forEach(([x, y, c]) => E(g, x, y, 5.5, 5.5, ['#ff6a5a', '#ffd76a', '#7fd4ff', '#ff9fd6', '#9af0b0'][c])); P(g, 'M100 -2 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1Z', '#ffe27a'); },
  cinema: g => { box(g, 34, 70, 132, 86, L(g, 34, 0, 166, 0, '#4c5c9c', '#2c3668')); box(g, 28, 62, 144, 12, '#eef5ff'); P(g, 'M52 40 H148 V70 H52Z', '#e8455a'); for (let i = 0; i < 10; i++) { E(g, 58 + i * 9.4, 44, 2.6, 2.6, '#ffe9a0'); E(g, 58 + i * 9.4, 66, 2.6, 2.6, '#ffe9a0'); } P(g, 'M92 48 l18 7 -18 7Z', '#fff'); P(g, 'M36 100 H164 L172 112 H28Z', '#ffcf6a'); box(g, 82, 118, 36, 38, '#1a1430'); [44, 132].forEach(x => box(g, x, 118, 24, 28, '#c8506a')); },
  hospital: g => { house(g, 100, 156, 140, 82, 10, '#c2cfe2'); box(g, 86, 44, 28, 34, '#eef4ff'); P(g, 'M100 48 v24 M88 60 h24', '', '#e03a3a', 8); for (let r = 0; r < 2; r++) [38, 62, 126, 150].forEach((x, i) => pane(g, x, 88 + r * 30, 14, 18, (i + r) % 3 !== 0)); box(g, 88, 122, 24, 34, '#5c7090'); },
  graves: g => { P(g, 'M6 156 Q100 120 194 156Z', '#b6cbe8'); [[42, 146, 1], [80, 138, 1.15], [128, 142, 1.05], [164, 150, 0.9]].forEach(([x, y, s], i) => { if (i % 2) P(g, `M${x} ${y} v${-52 * s} M${x - 15 * s} ${y - 34 * s} h${30 * s}`, '', '#8492ac', 10 * s); else P(g, `M${x - 17 * s} ${y} v${-32 * s} q${17 * s} ${-24 * s} ${34 * s} 0 v${32 * s}Z`, L(g, x - 17, 0, x + 17, 0, '#a3b1ca', '#667591')); }); P(g, 'M184 150 V70 M184 100 L160 76 M184 88 L200 62 M184 78 L172 48', '', '#2a3448', 5); },
  fair: g => { g.strokeStyle = '#ff8a7a'; g.lineWidth = 5; g.beginPath(); g.arc(112, 74, 58, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; P(g, `M112 74 L${112 + Math.cos(a) * 58} ${74 + Math.sin(a) * 58}`, '', '#c8d8f2', 2.4); B(g, 112 + Math.cos(a) * 58, 74 + Math.sin(a) * 58, 9, 9, COL[i]); } P(g, 'M112 74 L84 156 M112 74 L140 156', '', '#8a98b4', 6); P(g, 'M12 156 V116 H74 V156Z', '#e8d8c0'); P(g, 'M6 118 L43 80 80 118Z', '#e8503c'); P(g, 'M28 118 L43 80 58 118Z', '#fff4e0'); },
  toys: g => { house(g, 100, 156, 116, 72, 38, '#3f8f86'); P(g, 'M40 98 H160 L170 116 H30Z', '#ff8a5a'); for (let i = 0; i < 4; i++) P(g, `M${54 + i * 30} 98 h15 l2 18 h-17Z`, '#fff4e0'); box(g, 50, 120, 44, 28, '#ffcf6a'); B(g, 72, 138, 9, 10, '#a5683a'); B(g, 72, 126, 8, 7, '#a5683a'); box(g, 110, 118, 28, 38, '#5a2a2a'); E(g, 100, 74, 12, 12, '#ffcf6a'); },
  harbour: g => { box(g, 0, 150, 200, 30, '#1d3f68'); P(g, 'M0 150 H110 V160 H0Z', '#7a6656'); P(g, 'M24 150 L32 44 H62 L70 150Z', L(g, 24, 0, 70, 0, '#fff', '#b9c6dc')); P(g, 'M28 104 L30 80 H64 L66 104Z', '#e8503c'); box(g, 32, 28, 30, 18, '#ffe48a'); P(g, 'M28 30 L47 10 66 30Z', '#e8503c'); P(g, 'M112 148 H188 L176 170 H124Z', '#c8483c'); P(g, 'M150 146 V74 L184 138 H150Z', '#eaf3ff'); P(g, 'M144 146 V88 L122 138 H144Z', '#c4d5ee'); },
};
export const building = (i: number) => make('b' + i, BW, BH, g => BUILD[PLACES[i].id](g));

// ---------- the town from above ----------
export const MX = (x: number) => 70 + x * 1250, MY = (y: number) => 172 + y * 690;
/** the snow, the river, the sea and the roads. The buildings go on top */
export const town = () => make('town', 1400, 948, g => {
  const f = file('S1_dawn_map'); g.fillStyle = L(g, 0, 0, 0, 948, '#2a4474', '#33538a', '#26406e'); g.fillRect(0, 0, 1400, 948);
  if (f) g.drawImage(f, 0, 0, 1400, 948); else {
    for (let i = 0; i < 46; i++) E(g, rnd(i, 1) * 1400, rnd(i, 2) * 948, 90 + rnd(i, 3) * 190, 24 + rnd(i, 4) * 50, i % 2 ? 'rgba(180,208,250,.10)' : 'rgba(10,22,54,.14)');
    P(g, 'M96 -10 C40 160 210 300 150 470 C110 600 10 660 -20 820 V640 C10 560 60 520 84 440 C120 300 -30 180 20 -10Z', L(g, 0, 0, 150, 0, '#12294e', '#1c3f70')); P(g, 'M96 -10 C40 160 210 300 150 470 C110 600 10 660 -20 820', '', 'rgba(220,236,255,.45)', 5);
    P(g, 'M1400 700 C1300 690 1290 780 1200 800 C1110 822 1080 880 1040 960 H1400Z', L(g, 0, 700, 0, 948, '#173a68', '#0c2142')); P(g, 'M1400 700 C1300 690 1290 780 1200 800 C1110 822 1080 880 1040 960', '', 'rgba(220,236,255,.55)', 7); for (let i = 0; i < 14; i++) P(g, `M${1180 + rnd(i, 7) * 200} ${830 + rnd(i, 8) * 110} q10 -7 20 0`, '', 'rgba(200,226,255,.35)', 3);
    for (let i = 0; i < 70; i++) { const x = rnd(i, 11) * 1400, y = rnd(i, 12) * 930 + 20; if (PLACES.some(p => Math.abs(MX(p.x) - x) < 125 && Math.abs(MY(p.y) - y) < 112) || (x > 1080 && y > 700) || x < 170) continue; fir(g, x, y, 34 + rnd(i, 13) * 30, '#20485c'); }
    for (let i = 0; i < 26; i++) { const x = 180 + rnd(i, 21) * 1100, y = 60 + rnd(i, 22) * 700; if (PLACES.some(p => Math.abs(MX(p.x) - x) < 130 && Math.abs(MY(p.y) - y) < 120)) continue; house(g, x, y, 34, 20, 15, ['#5b6c90', '#7a5a6a', '#56707a'][i % 3]); if (i % 3) box(g, x - 4, y - 13, 7, 8, '#ffcf6a'); }
  }
  for (const [w, c] of [[30, 'rgba(8,18,44,.55)'], [22, '#8fa9d2'], [15, '#c4d8f4']] as [number, string][]) for (const r of ROADS) { const [a, b, m] = bend(r); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.stroke(); }
  g.fillStyle = glow(g, 700, 440, 300, 920, 'rgba(4,8,24,0)', 'rgba(4,8,24,.18)', 'rgba(4,8,24,.72)'); g.fillRect(0, 0, 1400, 948);
});
/** a road's two ends and the point it leans towards */
export function bend(r: [number, number]): [number, number][] { const [p, q] = r.map(i => PLACES[i]), a: [number, number] = [MX(p.x), MY(p.y)], b: [number, number] = [MX(q.x), MY(q.y)], k = (rnd(r[0] * 13 + r[1], 5) - 0.5) * 0.22; return [a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k]]; }
/** a point along a road, 0 to 1, from the first place to the second */
export function along(from: number, to: number, t: number): [number, number] { const i = ROADS.findIndex(r => r.includes(from) && r.includes(to)); if (i < 0) return [MX(PLACES[to].x), MY(PLACES[to].y)]; const [a, b, m] = bend(ROADS[i]), u = ROADS[i][0] === from ? t : 1 - t, z = 1 - u; return [z * z * a[0] + 2 * z * u * m[0] + u * u * b[0], z * z * a[1] + 2 * z * u * m[1] + u * u * b[1]]; }

// ---------- pictures from art/ ----------
const files = new Map<string, HTMLImageElement>();
/** only what this picture belongs in is painted again: the town, or one place's room */
const again = (name: string) => { if (name === 'S1_dawn_map') { store.delete('town'); return; } const r = 'r' + PLACES.findIndex(p => 'S1_dawn_' + p.id === name) + '/'; store.forEach((_, k) => { if (k.slice(0, r.length) === r) store.delete(k); }); };
/** a picture that has arrived, or null. Whatever was painted without it is painted again */
function file(name: string): HTMLImageElement | null { const f = ART.find(a => a.split('.')[0] === name); if (!f || typeof Image === 'undefined') return null; let im = files.get(name); if (!im) { im = new Image(); im.onload = () => again(name); im.src = '../art/' + f; files.set(name, im); } return im.complete && im.naturalWidth ? im : null; }

// ---------- things to hide in: each stands in a box 260 by 260, its feet at 250 ----------
const wood = (g: G2, x: number, y: number, w: number, h: number, c: string) => { box(g, x, y, w, h, L(g, x, 0, x + w, 0, shade(c, 0.18), c, shade(c, -0.4))); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w * i) / 4, y + 4); g.lineTo(x + (w * i) / 4, y + h - 4); g.stroke(); } };
const THING: Record<Look, (g: G2) => void> = {
  cupboard: g => { wood(g, 44, 14, 172, 236, '#8a5a36'); box(g, 36, 6, 188, 16, '#a9764a'); g.strokeStyle = '#4a2c18'; g.lineWidth = 5; g.strokeRect(56, 34, 70, 200); g.strokeRect(134, 34, 70, 200); E(g, 118, 136, 6, 6, '#ffd36a'); E(g, 142, 136, 6, 6, '#ffd36a'); },
  bed: g => { P(g, 'M10 250 V60 H26 V250Z M234 250 V110 H250 V250Z', '#6e7890'); box(g, 20, 150, 220, 42, '#e8eefb'); P(g, 'M88 146 H240 V206 Q164 218 88 206Z', L(g, 0, 146, 0, 210, '#5a78c8', '#35498a')); P(g, 'M28 150 Q30 118 60 118 Q90 118 90 150Z', '#fff'); box(g, 20, 206, 220, 40, '#050912'); },
  curtain: g => { box(g, 10, 8, 240, 12, '#c8a050'); for (let i = 0; i < 6; i++) P(g, `M${20 + i * 37} 18 h37 q-8 110 4 232 h-45 q12 -120 4 -232Z`, L(g, 20 + i * 37, 0, 58 + i * 37, 0, '#d2435a', '#a12842', '#6c1830')); },
  chest: g => { P(g, 'M22 130 Q24 78 130 78 Q236 78 238 130Z', L(g, 0, 78, 0, 130, '#c86a44', '#8f4528')); wood(g, 22, 130, 216, 120, '#a5562f'); [50, 200].forEach(x => box(g, x, 82, 12, 168, '#e2b04a')); box(g, 114, 122, 32, 38, '#e2b04a'); E(g, 130, 142, 5, 7, INK); },
  barrel: g => { [[74, 0], [186, 0], [130, 1]].forEach(([x, up]) => { const y = up ? 20 : 120; P(g, `M${x - 44} ${y} Q${x - 62} ${y + 65} ${x - 44} ${y + 130} H${x + 44} Q${x + 62} ${y + 65} ${x + 44} ${y}Z`, L(g, x - 56, 0, x + 56, 0, '#b27a48', '#8a5630', '#4c2c16')); [18, 104].forEach(d => box(g, x - 54, y + d, 108, 9, '#6c7688')); E(g, x, y, 44, 9, '#5c3a20'); }); },
  sacks: g => { [[70, 0], [190, 0], [130, 74]].forEach(([x, u]) => { P(g, `M${x - 52} ${250 - u} Q${x - 70} ${170 - u} ${x - 18} ${146 - u} L${x - 28} ${124 - u} H${x + 28} L${x + 18} ${146 - u} Q${x + 70} ${170 - u} ${x + 52} ${250 - u}Z`, L(g, x - 60, 0, x + 60, 0, '#d8bf94', '#a98d62', '#6f5a3c')); }); },
  tree: g => { fir(g, 130, 252, 246, '#245c4c'); },
  statue: g => { box(g, 60, 206, 140, 44, L(g, 60, 0, 200, 0, '#b8c4da', '#6c7a96')); P(g, 'M92 206 Q84 120 108 96 Q92 60 130 48 Q168 60 152 96 Q176 120 168 206Z', L(g, 84, 0, 176, 0, '#dfe8f8', '#a3b0c9', '#66738f')); P(g, 'M104 110 Q34 60 30 150 Q60 128 96 160Z M156 110 Q226 60 230 150 Q200 128 164 160Z', L(g, 30, 0, 230, 0, '#cfdaee', '#75839f')); E(g, 130, 60, 24, 28, '#cfdaee'); P(g, 'M118 60 h8 M134 60 h8', '', '#4a566e', 4); },
  booth: g => { box(g, 56, 36, 148, 214, L(g, 56, 0, 204, 0, '#e24a40', '#a5262a')); box(g, 48, 18, 164, 24, '#f25a4c'); P(g, 'M52 20 Q130 -12 208 20Z', '#f4f9ff'); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(g, 74 + c * 40, 56 + r * 44, 32, 36, '#16243e'); },
  desk: g => { wood(g, 14, 120, 232, 130, '#7c5434'); box(g, 4, 104, 252, 22, '#a87648'); box(g, 60, 78, 60, 26, '#4a78b0'); box(g, 66, 66, 52, 13, '#c8503c'); P(g, 'M188 104 V70 M168 74 Q188 40 208 74Z', '#ffd36a', '#8a6a34', 5); },
  piano: g => { box(g, 24, 40, 212, 210, L(g, 24, 0, 236, 0, '#4a3444', '#1c121e')); box(g, 14, 146, 232, 20, '#fff'); for (let i = 0; i < 14; i++) box(g, 26 + i * 16, 146, 8, 12, '#111'); box(g, 14, 164, 232, 14, '#5c4254'); for (let i = 0; i < 7; i++) box(g, 44 + i * 26, 56 - (3 - Math.abs(3 - i)) * 14, 15, 70 + (3 - Math.abs(3 - i)) * 14, '#d8b45a'); },
  drawers: g => { box(g, 26, 20, 208, 230, L(g, 26, 0, 234, 0, '#b7c5d8', '#77879f')); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { g.strokeStyle = '#4c5a72'; g.lineWidth = 4; g.strokeRect(36 + c * 98, 32 + r * 72, 90, 62); box(g, 64 + c * 98, 56 + r * 72, 34, 9, '#3a4760'); } },
  boat: g => { P(g, 'M4 150 H256 Q240 246 190 250 H70 Q20 246 4 150Z', L(g, 0, 150, 0, 250, '#d8584a', '#7a2028')); P(g, 'M4 150 H256', '', '#fff', 12); P(g, 'M40 146 L200 60 M206 146 L70 70', '', '#c89a62', 10); E(g, 196, 60, 20, 11, '#c89a62', -0.5); },
  nets: g => { P(g, 'M10 250 Q40 90 130 70 Q220 90 250 250Z', '#2f5a5c'); g.strokeStyle = '#9adacb'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(20 + i * 28, 250); g.quadraticCurveTo(130 + (i - 4) * 14, 130, 130 + (4 - i) * 6, 72); g.stroke(); } for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(130, 250 - i * 36, 112 - i * 21, 12, 0, Math.PI, 0); g.stroke(); } [[60, 226], [196, 218], [130, 190]].forEach(([x, y]) => B(g, x, y, 15, 15, '#ff8a4a')); },
  log: g => { P(g, 'M40 150 H226 Q250 200 226 250 H40Z', L(g, 0, 150, 0, 250, '#8a6244', '#4a2e1c')); P(g, 'M50 148 Q130 128 226 150 L222 164 Q130 144 52 164Z', '#eef6ff'); E(g, 44, 200, 34, 50, '#a87c54'); E(g, 44, 200, 25, 39, '#0c0a10'); },
  tomb: g => { P(g, 'M24 250 V104 L130 40 L236 104 V250Z', L(g, 24, 0, 236, 0, '#9ba9c2', '#566480')); P(g, 'M14 108 L130 34 L246 108', '', '#eef6ff', 14); P(g, 'M92 250 V160 Q130 118 168 160 V250Z', '#10182a'); [106, 122, 138, 154].forEach(x => P(g, `M${x} 250 V148`, '', '#5a6884', 5)); },
  seats: g => { [[20, 90, 0.86], [0, 160, 1]].forEach(([x, y, s]) => { for (let i = 0; i < 4; i++) { const w = 60 * s, X = x + i * 64 * s + 4; P(g, `M${X} ${y + 90 * s} V${y + 14} q0 -14 14 -14 h${w - 28} q14 0 14 14 V${y + 90 * s}Z`, L(g, 0, y, 0, y + 90, '#c03a50', '#6a1a30')); } }); },
  trolley: g => { P(g, 'M26 80 L40 214 H220 L234 80Z', L(g, 0, 80, 0, 214, '#e8eefb', '#9caccb')); P(g, 'M20 82 Q50 34 90 66 Q120 24 160 62 Q210 34 240 82Z', '#fff'); box(g, 16, 76, 228, 12, '#6c7a96'); E(g, 64, 232, 16, 16, '#2a3448'); E(g, 196, 232, 16, 16, '#2a3448'); },
  bath: g => { P(g, 'M14 120 H246 Q240 226 200 232 H60 Q20 226 14 120Z', L(g, 0, 120, 0, 232, '#ffffff', '#9fb2d4')); box(g, 6, 110, 248, 16, '#fff'); [64, 196].forEach(x => E(g, x, 240, 12, 10, '#d8b45a')); P(g, 'M218 110 V74 H190', '', '#c8d2e4', 11); for (let i = 0; i < 9; i++) E(g, 34 + i * 20, 106 - (i % 3) * 8, 17, 15, 'rgba(240,248,255,.9)'); },
  arch: g => { P(g, 'M10 250 V110 Q10 20 130 20 Q250 20 250 110 V250 H200 V130 Q200 74 130 74 Q60 74 60 130 V250Z', L(g, 0, 20, 0, 250, '#a8b5ce', '#5a6884')); P(g, 'M60 250 V130 Q60 74 130 74 Q200 74 200 130 V250Z', '#050912'); g.strokeStyle = 'rgba(20,30,54,.45)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = Math.PI + (i / 7) * Math.PI; g.beginPath(); g.moveTo(130 + Math.cos(a) * 70, 128 + Math.sin(a) * 54); g.lineTo(130 + Math.cos(a) * 120, 116 + Math.sin(a) * 96); g.stroke(); } },
  drift: g => { P(g, 'M0 250 Q20 150 90 140 Q130 90 180 134 Q244 146 260 250Z', L(g, 0, 100, 0, 250, '#ffffff', '#a9c4ea')); P(g, 'M40 214 Q90 176 140 200 M150 172 Q190 160 220 200', '', 'rgba(110,146,200,.5)', 6); P(g, 'M186 140 L206 70 M200 92 L222 82 M196 108 L178 94', '', '#4a3a34', 6); },
  stall: g => { wood(g, 24, 150, 212, 100, '#8a5a36'); P(g, 'M30 150 V60 M230 150 V60', '', '#6a4428', 10); for (let i = 0; i < 7; i++) P(g, `M${10 + i * 34.3} 74 L${24 + i * 30.4} 22 h30.4 l4 52 q-17 18 -34.3 0Z`, i % 2 ? '#fff4e0' : '#e8503c'); [52, 96, 140, 184].forEach((x, i) => B(g, x + 10, 138, 18, 16, ['#ffb84a', '#e8503c', '#8fd06a', '#ffb84a'][i])); },
  ride: g => { P(g, 'M10 90 L130 14 L250 90Z', '#e8503c'); P(g, 'M58 90 L130 14 L106 90Z M154 90 L130 14 L202 90Z', '#fff4e0'); box(g, 122, 88, 16, 140, '#ffd36a'); box(g, 10, 226, 240, 24, '#4c5c9c'); [[62, 0], [198, 1]].forEach(([x, k]) => { P(g, `M${x} 90 V226`, '', '#ffd36a', 6); P(g, `M${x - 34} 190 Q${x - 30} 150 ${x} 156 L${x + 16} 128 Q${x + 40} 126 ${x + 38} 150 L${x + 26} 156 Q${x + 34} 186 ${x + 22} 194 V218 M${x - 26} 188 V218`, k ? '#f4eefc' : '#a5683a', k ? '#c3a6ff' : '#6a3e20', 6); }); },
  bears: g => { [[64, 250, 0.95, '#a5683a'], [196, 250, 0.95, '#d8a06a'], [130, 190, 1.05, '#8a4a5a']].forEach(([x, y, s, c]) => { const X = x as number, Y = y as number, k = s as number, C = c as string; B(g, X, Y - 40 * k, 46 * k, 42 * k, C); [-1, 1].forEach(d => { B(g, X + d * 28 * k, Y - 124 * k, 15 * k, 15 * k, C); B(g, X + d * 40 * k, Y - 12 * k, 18 * k, 14 * k, C); }); B(g, X, Y - 96 * k, 38 * k, 35 * k, C); E(g, X, Y - 86 * k, 17 * k, 13 * k, '#f4dcc0'); [-1, 1].forEach(d => E(g, X + d * 14 * k, Y - 104 * k, 4.5 * k, 5 * k, INK)); E(g, X, Y - 92 * k, 6 * k, 4 * k, INK); }); },
};
export const thing = (l: Look) => make('t' + l, 260, 260, g => THING[l](g));

// ---------- the rooms ----------
const WALL: Record<string, [string, string]> = { church: ['#5d6a88', '#8c7458'], school: ['#4d7a6c', '#a5794c'], hotel: ['#7a4460', '#8a4a3a'], cinema: ['#3c3f78', '#5c2438'], hospital: ['#8fb0b6', '#c3d2d8'], toys: ['#c07a4a', '#a56a40'] };
function deco(g: G2, id: string, w: number, h: number, y: number) {
  const u = h / 100, arch = (x: number, s: number, c: string) => P(g, `M${x - s} ${y - 12 * u} V${y - 30 * u} Q${x} ${y - 30 * u - s * 2} ${x + s} ${y - 30 * u} V${y - 12 * u}Z`, c, '#2c3448', 0.8 * u), win = (x: number, s: number) => { box(g, x - s, y - 34 * u, s * 2, 22 * u, L(g, 0, y - 34 * u, 0, y - 12 * u, '#1c3a78', '#3d66a8')); E(g, x + s * 0.3, y - 27 * u, 2.6 * u, 2.6 * u, '#f8f4dc'); g.strokeStyle = '#e8eefb'; g.lineWidth = 0.9 * u; g.strokeRect(x - s, y - 34 * u, s * 2, 22 * u); g.beginPath(); g.moveTo(x, y - 34 * u); g.lineTo(x, y - 12 * u); g.stroke(); };
  if (id === 'church') { [0.08, 0.48, 0.92].forEach((x, i) => arch(w * x, 7 * u, ['#c8506a', '#5a8ad8', '#e0a83c'][i])); } else if (id === 'school') { box(g, w * 0.38, y - 33 * u, w * 0.22, 18 * u, '#1c3a34'); g.fillStyle = '#e8f4ea'; g.font = `${7 * u}px 'Special Elite',serif`; g.textAlign = 'center'; g.fillText('RUN', w * 0.49, y - 21 * u); }
  else if (id === 'hotel') { for (let i = 0; i < 14; i++) box(g, (i * w) / 14, 0, w / 60, y, 'rgba(255,220,200,.10)'); win(w * 0.48, 7 * u); } else if (id === 'cinema') { P(g, `M${w * 0.5} ${2 * u} L${w * 0.02} ${y} H${w * 0.4}Z`, 'rgba(220,230,255,.13)'); for (let i = 0; i < 8; i++) E(g, w * (0.06 + i * 0.125), 4 * u, 1.4 * u, 1.4 * u, '#ffe9a0'); }
  else if (id === 'hospital') { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.4 * u; for (let k = 0; k < y; k += 6 * u) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } for (let k = 0; k < w; k += 9 * u) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, y); g.stroke(); } win(w * 0.48, 6 * u); } else if (id === 'toys') { [0.3, 0.62].forEach((r, k) => { box(g, w * 0.4, y * r, w * 0.17, 1.4 * u, '#6a4428'); for (let i = 0; i < 4; i++) B(g, w * (0.42 + i * 0.043), y * r - 3 * u, 2.4 * u, 2.6 * u, COL[(i + k * 3) % 8]); }); }
}
/** the room at a place, any shape, brightly lit. Hiding places go where AT says */
export const room = (i: number, w: number, h: number) => { w = Math.round(w); h = Math.round(h); return make(`r${i}/${w}/${h}`, w, h, g => {
  const p = PLACES[i], f = file('S1_dawn_' + p.id), y = h * 0.5, u = h / 100;
  if (f) { const s = Math.max(w / f.naturalWidth, h / f.naturalHeight); g.drawImage(f, (w - f.naturalWidth * s) / 2, (h - f.naturalHeight * s) / 2, f.naturalWidth * s, f.naturalHeight * s); }
  else if (p.out) {
    box(g, 0, 0, w, y, L(g, 0, 0, 0, y, '#1f3c7c', '#6f8fd0')); for (let k = 0; k < 40; k++) E(g, rnd(k, 1) * w, rnd(k, 2) * y * 0.8, 0.35 * u, 0.35 * u, '#fff'); E(g, w * 0.5, 13 * u, 6 * u, 6 * u, '#fdf6da');
    for (let k = 0; k < 9; k++) { const x = (k + 0.5) * (w / 9), s = (16 + rnd(k, i + 3) * 14) * u; if (i === 0 || i === 9 || k % 3 === i % 3) fir(g, x, y + 3 * u, s, '#2c4a7c'); else { house(g, x, y + 2 * u, w / 11, s * 0.5, s * 0.3, '#3c5488'); box(g, x - u, y - s * 0.3, 2.4 * u, 3 * u, '#ffcf6a'); } }
    box(g, 0, y, w, h - y, L(g, 0, y, 0, h, '#e6f0ff', '#9ab6de')); for (let k = 0; k < 16; k++) E(g, rnd(k, 5) * w, y + rnd(k, 6) * (h - y), 14 * u, 2 * u, 'rgba(120,152,204,.28)'); if (p.id === 'harbour' || p.id === 'bridge') box(g, 0, y - 1.5 * u, w, 5 * u, '#3a66a4');
  } else {
    const [a, b] = WALL[p.id]; box(g, 0, 0, w, y, L(g, 0, 0, 0, y, shade(a, 0.05), a)); deco(g, p.id, w, h, y); box(g, 0, y - 4 * u, w, 4 * u, shade(a, -0.4)); box(g, 0, y, w, h - y, L(g, 0, y, 0, h, b, shade(b, -0.35))); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.6 * u; for (let k = 0; k <= 10; k++) { g.beginPath(); g.moveTo(w * (0.15 + k * 0.07), y); g.lineTo(w * (-0.6 + k * 0.22), h); g.stroke(); }
  }
  p.spots.forEach((s, k) => { const z = size(w, h, k), x = AT[k][0] * w, b = AT[k][1] * h + z / 2; E(g, x, b - z * 0.03, z * 0.5, z * 0.06, 'rgba(6,12,30,.45)'); g.drawImage(thing(s.look), x - z / 2, b - z * 0.97, z, z); });
}); };
/** fetch a room's picture before anybody goes in */
export const early = (i: number) => { if (i >= 0) file('S1_dawn_' + PLACES[i].id); };
/** how big a hiding place is drawn */
export const size = (w: number, h: number, k: number) => Math.min(w * 0.44, h * 0.44) * (k < 2 ? 0.92 : 1.08);
/** rooms take a lot of memory: keep only the ones in use */
export function forget(keep: number[], shapes: string[]) { store.forEach((_, k) => { if (k[0] === 'r' && k[1] >= '0' && k[1] <= '9') { const [r, a, b] = k.split('/'); if (!keep.includes(Number(r.slice(1))) || !shapes.includes(a + '/' + b)) store.delete(k); } }); }

/** a round of light cut out of a bright picture. The one small canvas is used again and again */
let beam: HTMLCanvasElement | null = null;
const rounds = new Map<string, HTMLCanvasElement>();
export function torch(g: G2, pic: HTMLCanvasElement, w: number, h: number, x: number, y: number, r: number, a = 1) {
  if (light.on) { // on a TV the shape of the light is painted once, and everything goes down dot for dot
    x = Math.round(x); y = Math.round(y); r = Math.round(r); if (rounds.size > 12) rounds.clear();
    const pool = once(rounds, 'pool' + r, r * 2, r * 2, () => {}), mask = once(rounds, 'mask' + r, r * 2, r * 2, m => { const f = m.createRadialGradient(r, r, r * 0.35, r, r, r * 0.99); f.addColorStop(0, '#000'); f.addColorStop(0.7, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = f; m.fillRect(0, 0, r * 2, r * 2); }), q = pool.getContext('2d'); if (!q) return;
    q.globalCompositeOperation = 'copy'; q.drawImage(mask, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(pic, r - x, r - y, w, h); g.globalAlpha = a; g.drawImage(pool, x - r, y - r); g.globalAlpha = 1; return;
  }
  if (!beam) beam = document.createElement('canvas'); const n = Math.ceil(r * 2), c = beam; if (c.width < n || c.height < n) c.width = c.height = n; const q = c.getContext('2d'); if (!q) return; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.drawImage(pic, r - x, r - y, w, h);
  q.globalCompositeOperation = 'destination-in'; const f = q.createRadialGradient(r, r, r * 0.35, r, r, r * 0.99); f.addColorStop(0, '#000'); f.addColorStop(0.7, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, c.width, c.height); g.globalAlpha = a; g.drawImage(c, 0, 0, n, n, x - r, y - r, n, n); g.globalAlpha = 1;
}
/** a red or white edge to the picture */
export const edge = (c: string) => make('e' + c + light.scale, light.on ? dots(1920) : 480, light.on ? dots(948) : 270, g => { g.scale(g.canvas.width / 480, g.canvas.height / 270); const q = g.createRadialGradient(240, 135, 110, 240, 135, 290); q.addColorStop(0, c + '00'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 480, 270); });
/** a hunters' van from above and a little behind, lamp on the roof */
export const van = (c: string) => make('v' + c, 120, 90, g => { E(g, 60, 74, 48, 10, 'rgba(4,8,20,.5)'); P(g, 'M14 68 V34 Q14 22 28 22 H74 L96 40 H104 Q110 42 110 50 V68Z', L(g, 0, 20, 0, 70, shade(c, 0.25), c, shade(c, -0.45))); P(g, 'M72 28 L90 42 H72Z', '#12203c'); box(g, 24, 30, 38, 14, '#12203c'); E(g, 34, 70, 11, 11, '#10141e'); E(g, 88, 70, 11, 11, '#10141e'); E(g, 34, 70, 4, 4, '#aab6cc'); E(g, 88, 70, 4, 4, '#aab6cc'); box(g, 40, 14, 20, 9, '#ff4a3a'); });
/** a bag of money */
export const bag = () => make('bag', 90, 100, g => { P(g, 'M32 26 L22 8 Q45 18 68 8 L58 26 Q92 58 80 90 Q45 102 10 90 Q-2 58 32 26Z', L(g, 0, 10, 90, 100, '#ffe08a', '#e0a030', '#8a5a14')); P(g, 'M28 28 H62', '', '#7a4a10', 7); E(g, 45, 64, 17, 17, '#fff2c0'); P(g, 'M45 53 l3.4 7 7.6 1 -5.6 5.200 1.500 7.600 -6.900 -3.800 -6.900 3.800 1.500 -7.600 -5.600 -5.200 7.600 -1Z', '#c07a14'); });

// ---------- the start screen ----------
function paint(g: G2) {
  box(g, 0, 0, 1920, 1080, L(g, 0, 0, 0, 1080, '#070d24', '#142a5c', '#3a5c9c', '#8fb0dc')); for (let i = 0; i < 190; i++) E(g, rnd(i, 1) * 1920, rnd(i, 2) * 560, 0.8 + rnd(i, 3) * 1.7, 0.8 + rnd(i, 3) * 1.7, `rgba(255,255,255,${0.25 + rnd(i, 4) * 0.7})`);
  E(g, 1180, 200, 330, 330, glow(g, 1180, 200, 60, 330, 'rgba(255,246,214,.5)', 'rgba(190,212,255,.12)', 'rgba(190,212,255,0)')); B(g, 1180, 200, 84, 84, '#f8f0d2'); [[1150, 180, 16], [1206, 226, 22], [1196, 160, 10]].forEach(([x, y, r]) => E(g, x, y, r, r * 0.9, 'rgba(180,168,130,.35)'));
  P(g, 'M0 620 L200 470 330 560 560 400 760 560 930 470 1120 590 1330 440 1560 580 1740 470 1920 560 V800 H0Z', L(g, 0, 400, 0, 760, '#5f80ba', '#3c5a94')); P(g, 'M560 400 L640 466 590 470 560 500 520 456 470 470Z M1330 440 L1420 496 1370 498 1330 530 1290 484 1240 500Z M200 470 L262 512 210 516 170 508Z', 'rgba(240,248,255,.8)');
  for (let i = 0; i < 34; i++) fir(g, i * 58 + rnd(i, 9) * 30, 720 + rnd(i, 8) * 24, 120 + rnd(i, 7) * 80, '#1b3560', i % 2 === 0);
  // the town, going up a hill
  const row: [number, number, number, number, string][] = [[700, 700, 120, 110, '#3c4f80'], [840, 690, 110, 150, '#5a3f66'], [980, 712, 130, 120, '#37597a'], [1290, 706, 130, 150, '#4a4478'], [1440, 700, 120, 110, '#36587c'], [1590, 716, 140, 160, '#5c3c5c'], [1750, 708, 120, 120, '#3a5080']]; g.save(); g.translate(1130, 540); g.scale(1.75, 1.75); g.translate(-100, -60); g.drawImage(building(1), 0, 0); g.restore();
  row.forEach(([x, y, w, h, c], i) => { house(g, x, y, w, h, 60, c); for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) pane(g, x - w * 0.3 + k * w * 0.36, y - h + 24 + r * 46, 24, 30, rnd(i * 4 + r * 2 + k, 3) > 0.62); });
  box(g, 0, 700, 1920, 380, L(g, 0, 700, 0, 1080, '#a8c4ec', '#dfeeff', '#8facd8')); for (let i = 0; i < 30; i++) E(g, rnd(i, 31) * 1920, 740 + rnd(i, 32) * 320, 120, 12, 'rgba(90,124,184,.22)');
  // footprints, coming from the dark, up to the big snowdrift
  for (let i = 0; i < 17; i++) { const t = i / 16, x = 560 + t * 560, y = 1040 - t * 210 + Math.sin(t * 5) * 14, s = 1.25 - t * 0.5; E(g, x + (i % 2 ? 13 : -13) * s, y, 15 * s, 8 * s, 'rgba(52,84,146,.75)', -0.4); }
  // two hunters, black against the light of their own torches
  const man = (x: number, y: number, s: number, bx: number, by: number, w: number) => { const hx = x - 74 * s, hy = y - 128 * s; g.save(); const q = g.createLinearGradient(hx, hy, bx, by); q.addColorStop(0, 'rgba(255,244,190,.92)'); q.addColorStop(0.55, 'rgba(255,240,180,.42)'); q.addColorStop(1, 'rgba(255,240,180,.05)'); g.fillStyle = q; g.beginPath(); g.moveTo(hx, hy - 6 * s); g.lineTo(bx, by - w); g.lineTo(bx - 30, by + w); g.lineTo(hx, hy + 6 * s); g.fill(); g.restore(); g.save(); g.translate(x, y); g.scale(s, s); E(g, 6, 2, 74, 12, 'rgba(20,40,90,.5)'); P(g, 'M-26 0 L-20 -78 Q-46 -160 -20 -196 Q0 -212 26 -198 Q50 -160 34 -76 L38 0 H12 L8 -66 L0 0Z', '#050a1a'); P(g, 'M-14 -176 Q-50 -160 -72 -128', '', '#050a1a', 20); E(g, 2, -222, 24, 27, '#050a1a'); P(g, 'M-34 -232 H34 L22 -238 V-262 H-18 V-238Z', '#050a1a'); P(g, 'M-84 -136 L-62 -122 -56 -132 -78 -146Z', '#2a3a64'); E(g, -78, -140, 9, 9, '#fff6c8'); g.restore(); };
  man(1500, 850, 0.8, 1180, 860, 60); man(1770, 1020, 1.45, 1140, 900, 95);
  // whoever they are looking for, down behind the drift, eyes on the light
  g.save(); g.beginPath(); g.rect(860, 600, 420, 262); g.clip(); animal(g, 0, '#d8483c', 'sad', 1030, 1000, 330, 400, 0); g.restore(); P(g, 'M800 960 Q840 846 950 850 Q1010 806 1090 846 Q1200 850 1236 960 Q1020 1010 800 960Z', L(g, 0, 820, 0, 980, '#ffffff', '#b4cdf0')); E(g, 1150, 900, 120, 80, glow(g, 1150, 900, 8, 120, 'rgba(255,240,176,.85)', 'rgba(255,240,176,.4)', 'rgba(255,240,176,0)')); P(g, 'M870 920 Q930 880 990 900', '', 'rgba(110,146,200,.5)', 6);
 g.fillStyle = L(g, 0, 0, 800, 0, 'rgba(4,8,24,.72)', 'rgba(4,8,24,.4)', 'rgba(4,8,24,0)'); g.fillRect(0, 0, 800, 1080);
}
export const SCENE: StartScene = { art: 'S1_dawn', paint, music: TUNES.theme, snow: true, how: [['Hide', 'Every hour, choose a place in town and somewhere to hide in it. Secretly, on your phone.'], ['Hold your breath', 'When a torch stops on you, keep your thumb down. Breathe in the light and they hear you.'], ['Hunters', 'Drive to a place, sweep your torch, and open a door. Whoever you find joins the hunt.'], ['Get out', 'Last until dawn, or be at the open way out in the last hour.']] };
export { sceneUrl };
