// Mistletoe Manor's pictures, all painted in code: the eight suspects, the eight weapons, and the house seen from above.
// A finished picture in art/ takes over from the painted one: M1_ to M8_ for suspects, N1_ to N8_ for weapons and U1_ to
// U9_ for rooms, in the order of board.ts, square, such as M1_holly.jpg.
import { SUSPECTS, ROOMS, COLS, ROWS, MIDDLE, W0, R0, N_CARDS, kindOf, isCorridor } from './board';
type G2 = CanvasRenderingContext2D;
declare const __ART__: string[];
const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];
/** the plan's scale and place on the 1920x1080 stage */
export const S = 42, BX = 24, BY = 36, BW = COLS * S, BH = ROWS * S;
/** how much of the top of a room is the wall you look at */
const FACE = 30;

// ---------- brushes ----------
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
/** lighter (f > 0) or darker (f < 0) */
export function shade(c: string, f: number) { const n = parseInt(c.slice(1), 16), k = (v: number) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`; }
function P(g: G2, d: string, fill: string | CanvasGradient | '', stroke = '', w = 0) { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p); } }
function E(g: G2, x: number, y: number, a: number, b: number, fill: string | CanvasGradient, rot = 0) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); }
function L(g: G2, x0: number, y0: number, x1: number, y1: number, ...cs: string[]) { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }
function R(g: G2, x: number, y: number, r0: number, r1: number, ...cs: string[]) { const q = g.createRadialGradient(x, y, r0, x, y, r1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }
function ball(g: G2, x: number, y: number, r: number, c: string) { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r * 1.1); q.addColorStop(0, shade(c, 0.65)); q.addColorStop(0.45, c); q.addColorStop(1, shade(c, -0.5)); E(g, x, y, r, r, q); }
function round(g: G2, x: number, y: number, w: number, h: number, r: number) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ---------- the suspects, on a 200 x 200 square ----------
interface Face { skin: string; hair: string; eye: string; brow: number; lip: string; mouth?: string; old?: boolean; lash?: boolean }
const FACES: Face[] = [
  { skin: '#f0c4a2', hair: '#2a1620', eye: '#4a7a4a', brow: 3, lip: '#c4142c', lash: true },
  { skin: '#e0a883', hair: '#e9edf2', eye: '#2f6fb8', brow: 6, lip: '#a8604e', old: true },
  { skin: '#8a5636', hair: '#1c1214', eye: '#3a2214', brow: 3.6, lip: '#7a3a30', lash: true },
  { skin: '#eab08c', hair: '#8a4a1c', eye: '#6a4a20', brow: 5.5, lip: '#a65046' },
  { skin: '#c98d62', hair: '#1a1024', eye: '#6fae5a', brow: 3, lip: '#7c1f5a', lash: true },
  { skin: '#f6cdb0', hair: '#d9772c', eye: '#3f8a9a', brow: 3, lip: '#d8486a', mouth: 'sing', lash: true },
  { skin: '#a8714a', hair: '#cfd2d8', eye: '#3a2a1a', brow: 5.5, lip: '#8a4a3c', old: true },
  { skin: '#f2cfba', hair: '#f6f4f0', eye: '#7a8aa0', brow: 3.4, lip: '#b8606a', old: true },
];
function backdrop(g: G2, c: string) {
  g.fillStyle = R(g, 78, 70, 8, 150, shade(c, 0.12), shade(c, -0.45), shade(c, -0.8)); g.fillRect(0, 0, 200, 200);
  g.globalAlpha = 0.1; for (let y = 0; y < 9; y++) for (let x = 0; x < 8; x++) P(g, `M${x * 28 + (y % 2) * 14} ${y * 25 - 10} q9 10 0 22 q-9 -12 0 -22Z`, '#fff'); g.globalAlpha = 1;
}
function suspect(g: G2, i: number) {
  const f = FACES[i], dk = shade(f.skin, -0.3), col = SUSPECTS[i].color === '#f1ece2' ? '#8b86a8' : SUSPECTS[i].color; backdrop(g, col);
  const cloth = (c: string, d = 'M12 204 C16 160 54 150 82 143 L118 143 C146 150 184 160 188 204Z') => P(g, d, L(g, 20, 0, 190, 0, shade(c, 0.12), c, shade(c, -0.55)));
  // behind the head
  if (i === 0) { P(g, 'M62 98 C50 40 78 26 100 26 C124 26 150 40 138 98 C134 118 130 112 132 90 L68 90 C70 112 66 118 62 98Z', f.hair); E(g, 100, 26, 24, 17, L(g, 80, 10, 124, 40, shade(f.hair, 0.22), f.hair)); }
  if (i === 2) [[66, 62], [76, 44], [100, 36], [124, 44], [134, 62], [60, 82], [140, 82], [62, 100], [138, 100]].forEach(([x, y]) => E(g, x, y, 17, 17, shade(f.hair, 0.06)));
  if (i === 4) P(g, 'M58 84 C50 124 48 150 62 166 L140 166 C152 148 150 124 142 84Z', f.hair);
  if (i === 5) { P(g, 'M58 78 C44 112 50 150 40 172 C64 176 72 160 74 140Z', L(g, 40, 80, 80, 170, shade(f.hair, 0.2), shade(f.hair, -0.25))); P(g, 'M142 78 C156 112 150 150 160 172 C136 176 128 160 126 140Z', shade(f.hair, -0.35)); }
  if (i === 6) [[56, 76], [52, 92], [58, 106], [144, 76], [148, 92], [142, 106], [62, 60], [138, 60]].forEach(([x, y], n) => E(g, x, y, 15, 12, shade('#cfd2d8', n > 2 ? -0.25 : 0), n));
  if (i === 7) { E(g, 100, 30, 24, 20, L(g, 80, 14, 124, 46, '#fff', '#b9b6c6')); E(g, 100, 74, 47, 42, L(g, 60, 40, 146, 80, '#fff', '#a9a6ba')); }
  // clothes
  cloth(['#b3182a', '#1d2f5e', '#e8ebe6', '#8a4a12', '#4e2280', '#d94a8c', '#155f5c', '#6e6a86'][i]);
  P(g, 'M83 118 L83 148 Q100 166 117 148 L117 118Z', L(g, 83, 0, 117, 0, shade(f.skin, -0.12), dk)); P(g, 'M83 128 Q100 150 117 126 L117 134 Q100 158 83 138Z', 'rgba(40,10,20,.28)');
  if (i === 0) { P(g, 'M52 160 Q100 206 148 160 L128 147 Q100 176 72 147Z', L(g, 60, 0, 146, 0, f.skin, dk)); for (let n = 0; n < 11; n++) ball(g, 70 + n * 6, 153 + Math.sin((n / 10) * Math.PI) * 15, 3.6, '#efe6da'); }
  if (i === 1) { P(g, 'M74 146 L100 178 L126 146 L134 152 L108 204 L92 204 L66 152Z', '#f2efe6'); P(g, 'M93 170 L107 170 L112 204 L88 204Z', '#15203c'); [[34, 164], [166, 164]].forEach(([x, y]) => { E(g, x, y, 22, 9, L(g, x - 20, y - 8, x + 20, y + 8, '#ffe08a', '#a86f14')); for (let n = -3; n < 4; n++) P(g, `M${x + n * 6} ${y + 5} v13`, '', '#d9a02e', 3); }); [[70, 184], [130, 184]].forEach(([x, y]) => ball(g, x, y, 5, '#e8b440')); }
  if (i === 2) { P(g, 'M80 144 L100 190 L120 144 L132 150 L114 204 L86 204 L68 150Z', '#2f7a48'); P(g, 'M66 150 L88 204 L60 204Z', '#cfd6cf'); P(g, 'M134 150 L112 204 L142 204Z', '#a9b3ab'); P(g, 'M72 150 C64 186 88 194 92 176 M128 150 C140 178 128 190 124 194', '', '#30343c', 5); ball(g, 124, 196, 8, '#c9d2da'); }
  if (i === 3) { P(g, 'M76 146 L100 196 L124 146 L138 154 L112 204 L88 204 L62 154Z', '#3c1a0c'); P(g, 'M84 146 L100 172 L116 146Z', '#f4ecdc'); P(g, 'M100 160 L80 150 L82 172Z M100 160 L120 150 L118 172Z', '#7a1420'); ball(g, 100, 161, 5, '#7a1420'); }
  if (i === 4) { P(g, 'M46 168 Q100 212 154 168 L130 147 Q100 170 70 147Z', L(g, 60, 0, 146, 0, f.skin, dk)); P(g, 'M66 150 Q100 184 134 150', '', '#e0b25c', 4); P(g, 'M100 168 l9 13 -9 14 -9 -14Z', L(g, 92, 168, 110, 196, '#d9a6ff', '#5a1aa8'), '#e0b25c', 2.5); }
  if (i === 5) { P(g, 'M62 140 C80 160 120 160 138 140 C148 152 146 168 130 170 C110 178 88 178 70 170 C54 166 52 152 62 140Z', L(g, 60, 0, 146, 0, '#fff4fa', '#e79cc2')); P(g, 'M112 166 L138 170 L142 204 L116 204Z', L(g, 112, 0, 142, 0, '#fbe2ee', '#d987b2')); for (let n = 0; n < 4; n++) P(g, `M${70 + n * 20} 150 l-6 18`, '', '#c8306e', 5); }
  if (i === 6) { P(g, 'M80 146 L100 180 L120 146 L130 152 L108 204 L92 204 L70 152Z', '#f0eadb'); P(g, 'M100 160 L74 148 L76 176Z M100 160 L126 148 L124 176Z', '#28c4bd', '#0d6f6a', 2); ball(g, 100, 161, 6, '#28c4bd'); }
  if (i === 7) { P(g, 'M14 204 C20 164 58 150 80 146 L100 196 L120 146 C142 150 180 164 186 204Z', L(g, 20, 0, 186, 0, '#cfc8e4', '#5b5678')); for (let n = 0; n < 8; n++) P(g, `M${26 + n * 9} ${204 - n * 6} l10 -10 M${174 - n * 9} ${204 - n * 6} l-10 -10`, '', 'rgba(255,255,255,.35)', 2); E(g, 100, 176, 11, 14, L(g, 90, 162, 112, 190, '#ffe3ea', '#b9707e')); P(g, 'M100 168 q5 -4 6 2 q0 6 -6 10 q-6 -4 -6 -10 q1 -6 6 -2', '#8a2a3e'); }
  // head
  E(g, 65, 92, 7, 12, f.skin); E(g, 135, 92, 7, 12, dk);
  const head = 'M64 82 C64 52 80 44 100 44 C120 44 136 52 136 82 C136 112 120 139 100 139 C80 139 64 112 64 82Z';
  P(g, head, L(g, 62, 60, 140, 110, shade(f.skin, 0.2), f.skin, dk));
  g.save(); g.clip(new Path2D(head)); E(g, 146, 100, 34, 70, 'rgba(50,10,40,.22)'); E(g, 76, 106, 12, 8, 'rgba(230,80,70,.2)'); E(g, 120, 106, 11, 8, 'rgba(200,50,60,.2)'); P(g, 'M64 62 Q100 44 136 62 L136 40 L64 40Z', 'rgba(40,10,30,.25)'); g.restore();
  // eyes, looking sideways at somebody
  [84, 116].forEach((x, n) => {
    E(g, x, 88, 12, 9, 'rgba(60,20,40,.2)'); P(g, `M${x - 10} 90 Q${x} 79 ${x + 10} 90 Q${x} 97 ${x - 10} 90Z`, n ? '#e6dfdc' : '#fbf7f2');
    g.save(); g.clip(new Path2D(`M${x - 10} 90 Q${x} 79 ${x + 10} 90 Q${x} 97 ${x - 10} 90Z`)); E(g, x + 3, 89, 5.6, 5.6, f.eye); E(g, x + 3, 89, 2.7, 2.7, '#0c0608'); E(g, x + 1.2, 87, 1.6, 1.6, '#fff'); g.fillStyle = 'rgba(40,10,30,.3)'; g.fillRect(x - 12, 80, 24, 6); g.restore();
    P(g, `M${x - 11} 90 Q${x} 78 ${x + 11} 89`, '', '#24101a', f.lash ? 3 : 2.1); if (f.lash) P(g, n ? `M${x + 10} 88 l5 -4` : `M${x - 10} 89 l-5 -4`, '', '#24101a', 2.2);
    P(g, n ? `M${x - 11} 75 Q${x + 2} 66 ${x + 13} 74` : `M${x - 13} 71 Q${x - 1} 68 ${x + 11} 76`, '', i === 7 || i === 1 || i === 6 ? '#d3d3da' : f.hair, f.brow);
    if (f.old) P(g, `M${x - 8} 99 Q${x} 103 ${x + 8} 99`, '', 'rgba(80,30,30,.35)', 1.6);
  });
  P(g, 'M101 86 C100 98 94 106 96 110 C99 114 105 114 108 110', '', shade(f.skin, -0.42), 2.4); P(g, 'M98 84 C97 94 96 98 95 104', '', 'rgba(255,240,225,.45)', 3);
  if (f.old) P(g, 'M80 108 Q76 118 80 125 M120 108 Q124 118 120 125 M84 60 Q100 56 116 60', '', 'rgba(80,30,30,.3)', 2);
  if (f.mouth === 'sing') { E(g, 101, 124, 8, 9.5, '#5a0f1e'); E(g, 101, 130, 5.5, 3.6, '#e06a78'); P(g, 'M93 120 Q101 114 109 120', '', f.lip, 4); P(g, 'M94 129 Q101 136 108 129', '', f.lip, 3.4); }
  else if (f.lash) { P(g, 'M87 122 Q94 116 100 119 Q106 116 114 121 Q101 133 87 122Z', f.lip); P(g, 'M87 122 Q101 124 114 121', '', shade(f.lip, -0.5), 1.8); P(g, 'M95 127 q6 2 11 0', '', 'rgba(255,255,255,.35)', 2); }
  else { P(g, 'M88 122 Q101 126 114 119', '', shade(f.lip, -0.35), 3); }
  // hair, hats and everything worn
  if (i === 0) { P(g, 'M62 88 C58 48 80 36 104 38 C130 38 142 56 138 88 C132 70 122 58 104 58 C88 58 74 66 62 88Z', L(g, 64, 36, 140, 80, shade(f.hair, 0.3), f.hair)); P(g, 'M118 36 q12 -16 26 -10 q-4 6 0 10 q-8 2 -9 8 q-9 -4 -17 -8Z M116 40 q6 16 20 18 q-2 -7 3 -10 q-7 -3 -6 -9Z', L(g, 116, 26, 140, 56, '#4fc46c', '#14602c')); [[116, 36], [122, 42], [113, 44]].forEach(([x, y]) => ball(g, x, y, 5, '#e8202c')); [64, 136].forEach(x => { ball(g, x, 108, 4, '#efe6da'); P(g, `M${x} 111 l4 8 -4 9 -4 -9Z`, '#d8343f', '#e0b25c', 1.4); }); }
  if (i === 1) { P(g, 'M64 94 C62 134 78 160 100 160 C122 160 138 134 136 94 C130 108 124 112 114 111 Q100 105 86 111 C76 112 70 108 64 94Z', L(g, 66, 90, 138, 156, '#ffffff', '#dfe5ee', '#8f9bb4')); for (let n = 0; n < 7; n++) P(g, `M${76 + n * 8} 126 q${(n - 3) * 1.5} 14 ${(n - 3) * -1} 24`, '', 'rgba(110,125,160,.4)', 2); P(g, 'M90 121 Q101 125 112 120', '', '#7a3a34', 4); P(g, 'M100 113 C90 108 78 114 74 121 C86 121 94 121 100 116 C106 121 116 121 128 120 C122 112 110 108 100 113Z', '#fff'); P(g, 'M56 62 C50 34 70 18 100 18 C130 18 150 34 144 62 Q100 48 56 62Z', L(g, 56, 20, 146, 60, '#ffffff', '#e8edf6', '#96a3c0')); P(g, 'M58 60 Q100 46 142 60 L141 71 Q100 58 59 71Z', '#16233f'); P(g, 'M60 70 Q100 56 140 70 Q124 82 100 80 Q76 82 60 70Z', L(g, 60, 60, 140, 82, '#33456e', '#070d1c')); P(g, 'M100 34 v18 M93 40 h14 M91 48 q9 9 18 0', '', '#e8b440', 3.4); }
  if (i === 2) { P(g, 'M62 78 C62 50 80 40 100 40 C120 40 138 50 138 78 C130 60 118 56 100 57 C82 56 70 60 62 78Z', shade(f.hair, 0.1)); [84, 116].forEach(x => { g.strokeStyle = '#e0b25c'; g.lineWidth = 3; g.beginPath(); g.arc(x, 90, 14, 0, 7); g.stroke(); P(g, `M${x - 8} 84 l7 -5`, '', 'rgba(255,255,255,.6)', 2.6); }); P(g, 'M98 89 q3 -3 5 0', '', '#e0b25c', 3); P(g, 'M136 46 q10 -14 20 -4 q4 12 -10 14 q-10 0 -10 -10Z', L(g, 134, 36, 156, 58, '#6ed47f', '#1a6b36')); P(g, 'M128 56 q0 -14 -12 -12 q-8 10 4 16Z', '#2f9e55'); }
  if (i === 3) { P(g, 'M62 84 C54 66 64 50 74 48 C68 60 68 70 66 88Z M138 84 C146 66 136 50 126 48 C132 60 132 70 134 88Z', L(g, 60, 40, 140, 90, shade(f.hair, 0.25), shade(f.hair, -0.4))); P(g, 'M78 48 Q100 36 124 47 Q104 44 78 48Z', f.hair); E(g, 90, 54, 11, 5, 'rgba(255,255,255,.3)', -0.3); P(g, 'M100 114 C90 108 78 114 70 122 C62 128 54 124 56 114 C48 124 56 138 70 134 C84 132 94 124 100 118 C106 124 116 132 130 134 C144 138 152 124 144 114 C146 124 138 128 130 122 C122 114 110 108 100 114Z', L(g, 56, 110, 146, 134, shade(f.hair, 0.25), shade(f.hair, -0.35))); g.strokeStyle = '#f0c04a'; g.lineWidth = 3.4; g.beginPath(); g.arc(116, 90, 15, 0, 7); g.stroke(); E(g, 116, 90, 13, 13, 'rgba(200,230,255,.18)'); P(g, 'M108 84 l8 -6', '', 'rgba(255,255,255,.75)', 3); P(g, 'M129 98 C140 116 138 140 130 160', '', '#f0c04a', 1.8); E(g, 101, 110, 9, 6, 'rgba(220,60,50,.35)'); }
  if (i === 4) { P(g, 'M56 74 C48 30 76 10 102 12 C132 12 152 34 144 74 C124 58 78 58 56 74Z', L(g, 56, 12, 146, 72, '#b47aee', '#6c2fb0', '#2c0f52')); P(g, 'M62 60 C80 34 116 30 140 56 M58 70 C76 48 122 44 143 68 M80 20 C92 34 98 44 100 54', '', 'rgba(30,5,60,.45)', 3); P(g, 'M101 40 l9 12 -9 13 -9 -13Z', L(g, 92, 40, 112, 66, '#ff9ab0', '#a00a34'), '#e0b25c', 3); P(g, 'M101 38 C92 16 104 2 118 0 C122 14 112 28 101 38Z', L(g, 100, 0, 120, 38, '#fff', '#9a7ac8')); P(g, 'M66 88 C70 74 92 76 100 84 C108 76 130 74 134 88 C134 104 112 106 104 96 L97 96 C90 106 68 104 66 88Z M75 90 Q84 98 93 90 Q84 81 75 90Z M107 90 Q116 98 125 90 Q116 81 107 90Z', ''); g.fillStyle = L(g, 66, 76, 134, 104, '#3a1a5c', '#12061f'); g.fill(new Path2D('M64 88 C68 72 92 75 100 83 C108 75 132 72 136 88 C136 106 112 108 104 97 L97 97 C90 108 66 106 64 88Z M74 90 Q84 99 94 90 Q84 80 74 90Z M106 90 Q116 99 126 90 Q116 80 106 90Z'), 'evenodd'); P(g, 'M64 88 C68 72 92 75 100 83 C108 75 132 72 136 88', '', '#e0b25c', 2.4); [64, 136].forEach(x => { g.strokeStyle = '#f0c04a'; g.lineWidth = 3; g.beginPath(); g.arc(x, 116, 9, 0, 7); g.stroke(); }); }
  if (i === 5) { P(g, 'M60 80 C62 60 84 54 104 56 C122 56 138 62 140 82 C126 70 118 66 108 66 C100 76 76 72 60 80Z', L(g, 60, 54, 140, 80, shade(f.hair, 0.3), shade(f.hair, -0.25))); P(g, 'M56 62 C54 28 78 16 100 16 C122 16 146 28 144 62Z', L(g, 56, 16, 146, 60, '#ff9acb', '#e04a92', '#8c1a56')); for (let n = 0; n < 5; n++) P(g, `M${68 + n * 16} 60 C${72 + n * 14} 40 ${84 + n * 8} 26 ${96 + n * 2} 18`, '', 'rgba(255,255,255,.22)', 3); P(g, 'M54 60 Q100 46 146 60 Q150 70 146 76 Q100 60 54 76 Q50 68 54 60Z', L(g, 54, 0, 146, 0, '#fff', '#f1bfd8')); [[100, 13], [92, 9], [108, 9], [100, 4]].forEach(([x, y]) => E(g, x, y, 10, 9, '#fff')); }
  if (i === 6) { P(g, 'M66 118 C66 142 84 152 100 152 C118 152 134 140 134 116 C126 132 114 134 100 133 C86 134 74 132 66 118Z', L(g, 66, 116, 136, 150, '#f3f4f6', '#8e93a2')); P(g, 'M100 114 C90 110 82 114 78 120 Q100 118 124 119 C118 112 110 110 100 114Z', '#e6e8ec'); [84, 116].forEach(x => { g.strokeStyle = '#1c2430'; g.lineWidth = 3.4; g.strokeRect(x - 13, 81, 26, 18); P(g, `M${x - 8} 86 l6 -4`, '', 'rgba(255,255,255,.6)', 2.6); }); P(g, 'M97 88 h6', '', '#1c2430', 3.4); P(g, 'M66 60 Q100 44 134 60 L134 44 L66 44Z', '#0e3b3a'); P(g, 'M34 40 L100 14 L168 40 L100 62Z', L(g, 34, 14, 168, 60, '#2c8f8a', '#0f4a48', '#062625')); P(g, 'M100 38 C130 40 146 46 148 72', '', '#f0c04a', 3); P(g, 'M144 70 h8 l3 20 h-14Z', '#f0c04a'); }
  if (i === 7) { P(g, 'M58 84 C58 54 78 42 100 42 C122 42 142 54 142 84 C132 64 116 62 100 50 C84 62 68 64 58 84Z', L(g, 58, 42, 142, 84, '#fff', '#c9c6d6')); [84, 116].forEach(x => { g.strokeStyle = '#8f8a9c'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, 94, 12, 8, 0, 0, 7); g.stroke(); }); P(g, 'M96 93 q4 -3 8 0', '', '#8f8a9c', 2.4); P(g, 'M66 40 L134 20 M70 22 L130 42', '', '#c98a4a', 4); ball(g, 66, 40, 5, '#d8343f'); ball(g, 70, 22, 5, '#d8343f'); }
  // firelight from below, dark from above
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = L(g, 20, 200, 170, 10, 'rgba(255,150,50,.75)', 'rgba(255,190,120,.1)', 'rgba(20,10,70,.7)'); g.fillRect(0, 0, 200, 200); g.globalCompositeOperation = 'source-over';
  g.fillStyle = R(g, 100, 92, 70, 150, 'rgba(10,0,20,0)', 'rgba(10,0,20,.62)'); g.fillRect(0, 0, 200, 200);
}

// ---------- the weapons, on a 200 x 200 square. With bare, no background ----------
function weapon(g: G2, w: number) {
  switch (w) {
    case 0: E(g, 100, 158, 86, 15, 'rgba(0,0,0,.4)'); E(g, 100, 148, 86, 20, L(g, 20, 130, 180, 166, '#fdfdfd', '#8f9ab0')); E(g, 100, 143, 72, 14, '#cbd6e6');
      P(g, 'M34 122 C32 78 72 52 108 54 C148 56 170 86 164 122 C160 148 128 152 100 152 C66 152 36 150 34 122Z', L(g, 50, 54, 140, 152, '#ffd9a0', '#d98a44', '#6e3212')); P(g, 'M118 98 C146 84 172 96 168 118 C162 140 130 144 118 130Z', L(g, 118, 90, 170, 140, '#f0b068', '#7a3a16')); P(g, 'M160 104 L184 84', '', '#f4ead2', 9); ball(g, 187, 80, 7, '#f4ead2'); ball(g, 180, 78, 6, '#f4ead2'); P(g, 'M44 108 C62 96 78 100 82 116 C78 132 56 136 46 126Z', L(g, 44, 98, 82, 134, '#f2b870', '#8a451c'));
      g.globalAlpha = 0.85; P(g, 'M52 84 C74 56 128 48 150 78 C140 72 134 84 126 74 C118 86 108 68 98 80 C88 70 78 88 70 76 C64 86 58 78 52 84Z', L(g, 0, 54, 0, 90, '#fff', '#a9d8f6')); g.globalAlpha = 1; [[60, 150], [84, 154], [124, 154], [146, 148]].forEach(([x, y], n) => P(g, `M${x - 6} ${y - 4} h12 l-6 ${22 + (n % 2) * 12}Z`, L(g, 0, y, 0, y + 30, '#e8f8ff', '#7ec0ea'))); break;
    case 1: P(g, 'M20 60 C70 10 130 40 110 90 C92 136 40 120 60 84 C84 44 176 70 172 120 C168 168 96 180 60 160', '', '#0d2a18', 9); P(g, 'M20 60 C70 10 130 40 110 90 C92 136 40 120 60 84 C84 44 176 70 172 120 C168 168 96 180 60 160', '', '#2d8a4c', 4.5);
      [[36, 44, 0], [72, 30, 1], [104, 48, 2], [108, 94, 3], [76, 116, 0], [58, 86, 1], [92, 64, 2], [138, 74, 3], [170, 106, 0], [156, 148, 1], [112, 168, 2], [66, 162, 3]].forEach(([x, y, c]) => { const k = ['#ff4a3c', '#ffcf4a', '#4ae07c', '#4aa8ff'][c]; g.fillStyle = R(g, x, y, 0, 26, k, 'rgba(0,0,0,0)'); g.globalAlpha = 0.55; g.fillRect(x - 26, y - 26, 52, 52); g.globalAlpha = 1; P(g, `M${x} ${y - 13} C${x + 9} ${y - 5} ${x + 7} ${y + 8} ${x} ${y + 9} C${x - 7} ${y + 8} ${x - 9} ${y - 5} ${x} ${y - 13}Z`, R(g, x - 2, y - 2, 0, 13, '#fff', k)); }); P(g, 'M60 160 L30 172', '', '#1c1c22', 9); P(g, 'M34 164 L20 162 M38 178 L24 184', '', '#c9cfd6', 4); break;
    case 2: P(g, 'M28 176 L38 184 L176 40 C178 26 172 18 164 20 C120 52 70 112 28 176Z', 'rgba(0,0,0,.35)'); P(g, 'M66 122 C98 76 134 38 172 12 C178 40 150 86 92 146Z', L(g, 90, 60, 124, 104, '#ffffff', '#c8d2de', '#5f6d80')); P(g, 'M78 134 C120 96 154 56 172 12 C178 40 150 86 92 146Z', L(g, 100, 80, 130, 100, '#eef4fa', '#8796aa')); P(g, 'M62 116 L98 152', '', '#e0b25c', 11); P(g, 'M72 140 L34 178', '', '#1c0e08', 25); P(g, 'M72 140 L34 178', '', '#6b3516', 19); P(g, 'M68 136 L32 172', '', 'rgba(255,200,140,.4)', 4); [[62, 150], [50, 162], [38, 174]].forEach(([x, y]) => ball(g, x, y, 3.6, '#e0b25c')); P(g, 'M150 40 q10 -10 14 -20 q4 22 -8 40 q-3 14 -8 6 q-2 -10 -6 -4 q-4 -8 8 -22Z', '#b3101e'); E(g, 140, 88, 4, 6, '#b3101e'); break;
    case 3: P(g, 'M58 18 L146 18 C140 70 120 130 98 190 C84 140 66 70 58 18Z', L(g, 58, 0, 146, 0, '#f4fdff', '#9ad6f6', '#3c86c8')); P(g, 'M78 24 C84 70 90 120 97 168 C98 110 98 60 96 24Z', 'rgba(255,255,255,.75)'); P(g, 'M118 24 C116 70 108 120 100 172 C116 126 130 70 136 24Z', 'rgba(20,80,160,.35)'); [44, 74, 104, 134].forEach((y, n) => P(g, `M${64 + n * 8} ${y} Q100 ${y + 12} ${140 - n * 9} ${y - 4}`, '', 'rgba(255,255,255,.45)', 3)); P(g, 'M34 22 Q48 2 72 8 Q100 -6 128 8 Q156 2 166 22 Q156 36 138 28 Q120 40 100 28 Q78 42 62 28 Q44 36 34 22Z', L(g, 0, 0, 0, 36, '#fff', '#b9d4ee')); E(g, 98, 194, 5, 4, '#9ad6f6'); break;
    case 4: E(g, 100, 182, 44, 9, 'rgba(0,0,0,.4)'); P(g, 'M92 116 L108 116 L110 168 L90 168Z', L(g, 90, 0, 110, 0, '#fff', '#7f8ca4')); E(g, 100, 174, 38, 9, L(g, 62, 0, 138, 0, '#f8fbff', '#74819a')); P(g, 'M52 34 C48 88 70 120 100 120 C130 120 152 88 148 34Z', 'rgba(210,230,255,.28)', 'rgba(240,248,255,.75)', 3); P(g, 'M54 56 C54 92 74 114 100 114 C126 114 146 92 146 56 Q100 66 54 56Z', L(g, 54, 0, 146, 0, '#d8284a', '#8a0f3a', '#3c0420')); E(g, 100, 56, 46, 7, '#e84a68'); g.fillStyle = R(g, 100, 40, 0, 60, 'rgba(120,255,120,.5)', 'rgba(120,255,120,0)'); g.fillRect(30, -20, 140, 100); P(g, 'M80 50 C70 36 90 30 80 12 M104 48 C94 34 116 26 104 6 M126 50 C118 38 134 32 126 18', '', 'rgba(150,255,140,.6)', 4); P(g, 'M62 48 C62 74 68 92 80 102', '', 'rgba(255,255,255,.7)', 5); E(g, 122, 60, 12, 12, '#f29a3a'); E(g, 122, 60, 8, 8, '#ffc86a'); break;
    case 5: P(g, 'M72 184 L72 78 C72 26 146 26 146 78 L146 92', '', 'rgba(0,0,0,.45)', 34); P(g, 'M68 178 L68 74 C68 22 142 22 142 74 L142 88', '', '#7a0c1c', 30); P(g, 'M68 178 L68 74 C68 22 142 22 142 74 L142 88', '', '#fff7f0', 25); g.save(); g.lineCap = 'butt'; for (let n = 0; n < 5; n++) P(g, `M55 ${168 - n * 22} L81 ${156 - n * 22}`, '', '#d2162e', 9); [[60, 58, 82, 66], [78, 34, 92, 54], [108, 28, 106, 50], [134, 42, 120, 58], [130, 74, 155, 70]].forEach(([a, b, c, d]) => P(g, `M${a} ${b} L${c} ${d}`, '', '#d2162e', 9)); g.restore(); P(g, 'M60 174 L60 76 C60 50 78 38 96 34', '', 'rgba(255,255,255,.7)', 4.5); P(g, 'M56 176 L68 198 L80 176Z', '#fff7f0'); P(g, 'M40 112 C54 96 66 108 68 118 C72 106 90 98 98 114 C90 128 76 124 68 120 C60 126 46 126 40 112Z', L(g, 40, 100, 98, 126, '#4fc46c', '#14602c')); ball(g, 68, 118, 7, '#e0b25c'); break;
    case 6: E(g, 100, 182, 60, 9, 'rgba(0,0,0,.4)'); P(g, 'M50 146 L150 146 L160 178 L40 178Z', L(g, 40, 0, 160, 0, '#a8652c', '#5c2f10', '#2c1406')); P(g, 'M50 150 H150', '', '#e0b25c', 5); E(g, 100, 88, 66, 66, R(g, 80, 64, 4, 76, '#f2fbff', '#6fa8dc', '#17305e')); g.save(); g.beginPath(); g.arc(100, 88, 63, 0, 7); g.clip(); P(g, 'M30 124 Q100 100 170 124 L170 170 L30 170Z', '#eef6ff'); P(g, 'M84 116 V84 L104 66 L124 84 V116Z', '#3a2440'); P(g, 'M78 86 L104 60 L130 86Z', '#f4f8ff'); g.fillStyle = '#ffc85a'; g.fillRect(92, 90, 8, 10); g.fillRect(108, 90, 8, 10); g.fillStyle = '#b3182a'; g.fillRect(99, 104, 10, 13); P(g, 'M52 120 L64 80 L76 120Z', '#1d5a3a'); P(g, 'M134 122 L144 90 L154 122Z', '#1d5a3a'); for (let n = 0; n < 30; n++) E(g, 40 + (n * 47) % 122, 30 + (n * 71) % 100, 2, 2, '#fff'); g.restore(); P(g, 'M56 72 C62 46 82 34 98 32', '', 'rgba(255,255,255,.85)', 7); P(g, 'M130 34 L118 58 L136 70 L122 96', '', 'rgba(255,255,255,.75)', 2.2); break;
    case 7: E(g, 100, 172, 62, 9, 'rgba(0,0,0,.4)'); P(g, 'M92 20 h16 v44 h-16Z', L(g, 92, 0, 108, 0, '#8a5228', '#3a1c0a')); ball(g, 100, 18, 12, '#6b3516'); P(g, 'M100 56 C70 56 68 92 62 122 C58 140 44 148 40 160 L160 160 C156 148 142 140 138 122 C132 92 130 56 100 56Z', L(g, 44, 0, 158, 0, '#8d98a8', '#ffffff', '#aeb9c8', '#4c586c')); P(g, 'M52 146 Q100 160 148 146 M66 112 Q100 122 134 112', '', 'rgba(40,55,80,.45)', 3); E(g, 100, 160, 60, 9, '#303a4c'); ball(g, 100, 168, 11, '#b9c4d2'); P(g, 'M80 78 C74 100 72 116 68 130', '', 'rgba(255,255,255,.9)', 6); P(g, 'M70 48 C80 36 98 46 100 56 C104 44 124 38 132 50 C124 64 108 62 100 58 C90 64 76 62 70 48Z', L(g, 70, 40, 132, 62, '#e8303e', '#7a0c1c')); ball(g, 100, 56, 7, '#c4142c'); break;
  }
}

// ---------- the house from above ----------
const FLOOR = ['#26345c', '#8a5a34', '#c9c2b0', '#6b4426', '#5c1a26', '#5a4024', '#5a5560', '#d9cfbd', '#7a4a2a'];
const PAPER = ['#22305e', '#6b2446', '#5d7a6e', '#23452f', '#7a1c2a', '#2f4f38', '#3c3844', '#8a6a2e', '#1f5a62'];
export const FLOORS = FLOOR;
const names = (i: number) => ROOMS[i];
interface Pen { box(c: string, a: number, b: number, p: number, q: number, r?: number): void; disc(c: string, a: number, b: number, r: number): void; cast(on: boolean, d?: number): void }
function pen(g: G2, k: number): Pen {
  const cast = (on: boolean, d = 6) => { g.shadowColor = on ? 'rgba(0,0,0,.6)' : 'transparent'; g.shadowBlur = on ? d * 1.6 * k : 0; g.shadowOffsetX = on ? d * 0.6 * k : 0; g.shadowOffsetY = on ? d * k : 0; };
  return { cast,
    box(c, a, b, p, q, r = 4) { cast(true); round(g, a, b, p, q, r); g.fillStyle = L(g, a, b, a + p * 0.4, b + q, shade(c, 0.18), c, shade(c, -0.28)); g.fill(); cast(false); round(g, a + 1, b + 1, p - 2, q - 2, r); g.strokeStyle = 'rgba(255,235,205,.22)'; g.lineWidth = 1.4; g.stroke(); },
    disc(c, a, b, r) { cast(true, r * 0.3); E(g, a, b, r, r, c); cast(false); ball(g, a, b, r, c); } };
}
function planks(g: G2, w: number, h: number, c: string, t: number, r: () => number, up = false) {
  g.save(); if (up) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; }
  for (let y = 0; y < h; y += t) for (let x = -r() * 90; x < w;) { const l = 70 + r() * 90; g.fillStyle = shade(c, (r() - 0.55) * 0.34); g.fillRect(x, y, l, t); g.strokeStyle = 'rgba(20,8,4,.2)'; g.lineWidth = 0.7; for (let n = 0; n < 3; n++) { const a = y + 3 + r() * (t - 6); g.beginPath(); g.moveTo(x + 3, a); g.bezierCurveTo(x + l * 0.3, a + r() * 3, x + l * 0.6, a - r() * 3, x + l - 3, a); g.stroke(); } g.strokeStyle = 'rgba(15,5,5,.55)'; g.lineWidth = 1.2; g.strokeRect(x, y, l, t); g.fillStyle = 'rgba(255,225,180,.1)'; g.fillRect(x + 1, y + 1, l - 2, 1.2); x += l; }
  g.restore();
}
function tiles(g: G2, w: number, h: number, t: number, a: string, b: string, r: () => number) { for (let y = 0; y * t < h; y++) for (let x = 0; x * t < w; x++) marble(g, x * t, y * t, t, (x + y) % 2 ? a : b, r); }
function marble(g: G2, x: number, y: number, t: number, c: string, r: () => number) {
  g.fillStyle = L(g, x, y, x + t, y + t, shade(c, 0.07 + r() * 0.05), shade(c, -0.1 - r() * 0.06)); g.fillRect(x, y, t, t); g.save(); g.beginPath(); g.rect(x, y, t, t); g.clip(); g.strokeStyle = parseInt(c.slice(1, 3), 16) > 120 ? 'rgba(110,80,70,.2)' : 'rgba(210,190,220,.13)'; g.lineWidth = 0.9;
  for (let n = 0; n < 2; n++) { g.beginPath(); g.moveTo(x + r() * t, y); g.bezierCurveTo(x + r() * t, y + t * 0.3, x + r() * t, y + t * 0.6, x + r() * t, y + t); g.stroke(); } g.restore(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, t, 1.2); g.fillRect(x, y, 1.2, t); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + t - 1.2, t, 1.2); g.fillRect(x + t - 1.2, y, 1.2, t);
}
function rug(g: G2, p: Pen, x: number, y: number, w: number, h: number, a: string, b: string, gold = '#d9b26a') {
  g.strokeStyle = '#d8c7a0'; g.lineWidth = 1.4; for (let n = 2; n < h; n += 5) { g.beginPath(); g.moveTo(x - 6, y + n); g.lineTo(x + w + 6, y + n); g.stroke(); }
  p.cast(true, 2); g.fillStyle = a; g.fillRect(x, y, w, h); p.cast(false);
  [[4, gold, 1.6], [8, b, 7], [14, gold, 1.4]].forEach(([d, c, l]) => { g.strokeStyle = c as string; g.lineWidth = l as number; g.strokeRect(x + (d as number), y + (d as number), w - 2 * (d as number), h - 2 * (d as number)); });
  for (let n = 0; n * 12 < w - 24; n++) { [y + 8, y + h - 8].forEach(q => E(g, x + 14 + n * 12, q, 2, 2, gold)); } for (let n = 0; n * 12 < h - 24; n++) { [x + 8, x + w - 8].forEach(q => E(g, q, y + 14 + n * 12, 2, 2, gold)); }
  g.save(); g.beginPath(); g.rect(x + 16, y + 16, w - 32, h - 32); g.clip(); g.globalAlpha = 0.55; for (let m = 0; m * 18 < h; m++) for (let n = 0; n * 22 < w; n++) { const u = x + 20 + n * 22 + (m % 2) * 11, v = y + 22 + m * 18; P(g, `M${u} ${v - 5} l4 5 -4 5 -4 -5Z`, b); E(g, u, v, 1.3, 1.3, gold); } g.globalAlpha = 1;
  const cx = x + w / 2, cy = y + h / 2, q = Math.min(w, h) * 0.3; E(g, cx, cy, q * 1.7, q, b); E(g, cx, cy, q * 1.5, q * 0.84, a); E(g, cx, cy, q, q * 0.55, gold); E(g, cx, cy, q * 0.85, q * 0.45, b); g.restore();
  g.fillStyle = 'rgba(0,0,0,.07)'; for (let n = 0; n < h; n += 3) g.fillRect(x, y + n, w, 1);
}
function chair(g: G2, p: Pen, x: number, y: number, c: string, rot = 0, s = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); p.box('#3a1f10', -14, -13, 28, 27, 6); p.box(c, -11, -7, 22, 19, 6); p.box('#4a2814', -14, -17, 28, 8, 4); g.restore(); }
function books(g: G2, x: number, y: number, w: number, h: number, r: () => number, up: boolean) { const cs = ['#8c2430', '#2a4a7a', '#2f6a44', '#a8762a', '#5a2f6a', '#c9b68c', '#1f5a5e']; let at = 0; const len = up ? h : w; while (at < len - 3) { const t = Math.min(len - at, 4 + r() * 6), c = cs[Math.floor(r() * 7)], inn = r() * 4; g.fillStyle = shade(c, r() * 0.2 - 0.1); if (up) g.fillRect(x + inn, y + at, w - inn, t - 0.8); else g.fillRect(x + at, y + inn, t - 0.8, h - inn); g.fillStyle = 'rgba(255,220,140,.6)'; if (t > 6) { if (up) g.fillRect(x + w * 0.6, y + at + 1, 1.5, t - 3); else g.fillRect(x + at + 1, y + h * 0.6, t - 3, 1.5); } at += t; } }

function floor(g: G2, i: number, w: number, h: number, r: () => number) {
  switch (i) {
    case 0: tiles(g, w, h, 28, '#2b3a66', '#1f2a50', r); break;
    case 2: tiles(g, w, h, 24, '#d6cfbe', '#5f8279', r); break;
    case 7: tiles(g, w, h, 30, '#e2d8c4', '#a87f5a', r); break;
    case 4: g.fillStyle = FLOOR[4]; g.fillRect(0, 0, w, h); g.globalAlpha = 0.35; for (let y = 0; y < h / 26; y++) for (let x = 0; x < w / 30 + 1; x++) { const u = x * 30 + (y % 2) * 15, v = y * 26; P(g, `M${u} ${v - 11} C${u + 9} ${v - 4} ${u + 7} ${v + 6} ${u} ${v + 11} C${u - 7} ${v + 6} ${u - 9} ${v - 4} ${u} ${v - 11}Z`, '#8c2c3a'); E(g, u, v, 2, 3.4, '#d9a05a'); } g.globalAlpha = 1; break;
    case 6: for (let y = 0; y < h; y += 30) for (let x = -(y % 60 ? 24 : 0); x < w;) { const l = 38 + r() * 26; g.fillStyle = '#241f28'; g.fillRect(x, y, l, 30); round(g, x + 1.5, y + 1.5, l - 3, 27, 6); g.fillStyle = L(g, x, y, x + l, y + 30, shade('#66606c', r() * 0.18), shade('#4c4652', -r() * 0.2)); g.fill(); for (let n = 0; n < 5; n++) E(g, x + 5 + r() * (l - 10), y + 4 + r() * 22, r() * 2.4, r() * 1.6, 'rgba(0,0,0,.2)'); x += l; } break;
    default: planks(g, w, h, FLOOR[i], i === 1 ? 15 : 19, r, i === 5);
  }
}
/** the wall you look at along the top of a room */
function face(g: G2, i: number, w: number) {
  const c = PAPER[i]; g.fillStyle = L(g, 0, 0, 0, FACE, shade(c, -0.25), c); g.fillRect(0, 0, w, FACE);
  if (i === 6) { for (let y = 0; y < 3; y++) for (let x = -(y % 2) * 14; x < w; x += 28) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.5; g.strokeRect(x, y * 9, 28, 9); } }
  else { g.fillStyle = 'rgba(255,230,180,.09)'; for (let x = 0; x < w; x += 14) g.fillRect(x, 0, 6, FACE - 8); g.fillStyle = L(g, 0, FACE - 9, 0, FACE, '#6b4426', '#2c1608'); g.fillRect(0, FACE - 9, w, 9); g.fillStyle = 'rgba(255,220,160,.35)'; g.fillRect(0, FACE - 9, w, 1.2); }
  if (i < 3) [w * 0.12, w * 0.5, w * 0.88].forEach(x => { g.fillStyle = '#ece4d6'; g.fillRect(x - 21, 1, 42, 22); g.fillStyle = L(g, 0, 2, 0, 22, '#0f1c4a', '#4a63a8'); g.fillRect(x - 18, 3, 36, 18); g.fillStyle = '#dfeaff'; for (let n = 0; n < 7; n++) g.fillRect(x - 16 + (n * 13) % 32, 4 + (n * 7) % 15, 1.6, 1.6); g.fillStyle = '#ece4d6'; g.fillRect(x - 1.2, 3, 2.4, 18); g.fillRect(x - 18, 11, 36, 1.8); g.fillStyle = '#fff'; g.fillRect(x - 21, 20, 42, 4); });
  else if (i !== 6) { const at = i === 4 ? [w * 0.5, w * 0.83] : i === 7 ? [40, w - 40] : i === 8 ? [w * 0.5, w * 0.72] : [44, w - 44]; at.forEach((x, n) => { g.fillStyle = '#d9a84a'; g.fillRect(x - 15, 1, 30, 20); g.fillStyle = L(g, 0, 3, 0, 19, ['#3a4a3a', '#4a2a3a'][n % 2], '#120a14'); g.fillRect(x - 12, 4, 24, 14); E(g, x, 9, 3, 3.4, '#d9b08c'); P(g, `M${x - 6} 18 q6 -8 12 0Z`, ['#7a2430', '#22365e'][n % 2]); }); }
}
/** what stands in each room, along the walls so the pieces have the middle */
function furnish(g: G2, p: Pen, i: number, w: number, h: number, r: () => number) {
  const { box, disc } = p;
  switch (i) {
    case 0: { // a star chart in the floor, the great telescope, a globe
      const cx = w / 2, cy = h / 2 + 14; [74, 68, 46].forEach((q, n) => { g.strokeStyle = n === 1 ? 'rgba(224,178,92,.35)' : 'rgba(224,178,92,.8)'; g.lineWidth = n === 1 ? 5 : 1.8; g.beginPath(); g.arc(cx, cy, q, 0, 7); g.stroke(); }); for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6; P(g, `M${cx + Math.cos(a) * 46} ${cy + Math.sin(a) * 46} L${cx + Math.cos(a) * 68} ${cy + Math.sin(a) * 68}`, '', 'rgba(224,178,92,.6)', 1.4); }
      const st = [[-28, -20], [-10, -30], [8, -14], [26, -24], [30, 6], [6, 24], [-22, 16]]; P(g, 'M' + st.map(([a, b]) => `${cx + a} ${cy + b}`).join('L'), '', 'rgba(200,220,255,.5)', 1); st.forEach(([a, b]) => E(g, cx + a, cy + b, 2.6, 2.6, '#fff'));
      p.cast(true); P(g, `M40 ${h - 40} L16 ${h - 16} M40 ${h - 40} L70 ${h - 20} M40 ${h - 40} L34 ${h - 74}`, '', '#4a2a14', 6); g.save(); g.translate(42, h - 46); g.rotate(-0.95); g.fillStyle = L(g, 0, -12, 0, 12, '#ffe6a0', '#c98f2c', '#5a3408'); g.fillRect(-26, -7, 34, 14); g.fillRect(6, -10, 40, 20); g.fillRect(44, -13, 26, 26); p.cast(false); g.fillStyle = '#7a4c10'; [-26, 6, 44, 66].forEach(x => g.fillRect(x, x > 40 ? -13 : -10, 3.5, x > 40 ? 26 : 20)); E(g, 70, 0, 4, 12, '#9ad0ff'); g.restore();
      box('#5a3418', w - 62, 98, 40, 92, 4); g.fillStyle = '#e8dcc0'; g.fillRect(w - 56, 106, 26, 32); P(g, `M${w - 52} 112 h18 M${w - 52} 118 h14 M${w - 52} 124 h18`, '', '#54607e', 1.4); disc('#3a7ab0', w - 42, 164, 15); P(g, `M${w - 50} 158 q6 -6 10 0 q-2 8 -8 6Z M${w - 40} 168 q6 -4 8 2 q-4 6 -8 2Z`, '#5aa05a'); break; }
    case 1: { // the grand piano, a harp, three chairs for an audience
      rug(g, p, w * 0.2, 92, w * 0.42, 100, '#5a1838', '#2c3a66');
      g.save(); g.translate(w - 110, 60); p.cast(true, 9); const lid = 'M6 84 L6 26 C6 2 40 -4 58 8 C74 18 70 34 84 44 C96 54 94 84 94 84Z'; P(g, lid, L(g, 0, 0, 94, 84, '#4a4450', '#141016', '#050406')); p.cast(false); P(g, 'M14 78 L14 28 C14 10 40 4 54 14 C66 24 64 38 78 48', '', 'rgba(255,255,255,.28)', 2); for (let n = 0; n < 9; n++) P(g, `M${20 + n * 7} 76 L${20 + n * 5} ${22 + n * 4}`, '', 'rgba(224,178,92,.35)', 0.8); box('#1a1418', 2, 82, 98, 20, 3); g.fillStyle = '#fbf6ea'; g.fillRect(6, 87, 90, 13); g.fillStyle = '#0c080a'; for (let n = 0; n < 18; n++) { g.fillRect(6 + n * 5, 87, 0.8, 13); if (n % 7 !== 2 && n % 7 !== 6) g.fillRect(9.4 + n * 5, 87, 3, 7.5); } box('#7a1c2c', 30, 112, 40, 17, 5); g.restore();
      p.cast(true); P(g, 'M28 126 L28 62 C40 46 56 60 66 74 L32 128Z', '', '#d9a23a', 6); p.cast(false); for (let n = 1; n < 8; n++) P(g, `M${28 + n * 4.8} ${58 + n * 2} L${29 + n * 3.6} ${122 - n * 5}`, '', 'rgba(255,245,210,.7)', 0.8); [0, 1, 2].forEach(n => chair(g, p, 34, h - 88 + n * 32, '#a3243a', Math.PI / 2 * -1, 0.86)); break; }
    case 2: { // the range, copper pans, the table with the bird
      box('#2e2b30', 14, 52, 44, 138, 4); [0, 1, 2].forEach(n => { disc('#17151a', 36, 76 + n * 38, 14); g.strokeStyle = '#ff7a3a'; g.lineWidth = 2.4; g.beginPath(); g.arc(36, 76 + n * 38, 9, 0, 7); g.stroke(); }); disc('#c9703a', 36, 76, 13); E(g, 36, 76, 9, 9, '#7a1f12'); disc('#c9703a', 36, 152, 12); E(g, 36, 152, 8.5, 8.5, '#d8c48a'); P(g, 'M48 76 l16 6 M46 160 l14 10', '', '#8a4a20', 4); g.fillStyle = '#e0b25c'; g.fillRect(56, 58, 3, 126);
      box('#8a5a30', w - 70, 82, 50, 114, 4); box('#c99a5e', w - 62, 90, 32, 40, 4); g.save(); g.translate(w - 64, 92); g.scale(0.2, 0.2); weapon(g, 0); g.restore(); [[-56, 146, '#c4302c'], [-46, 154, '#d9742c'], [-34, 146, '#4f9a44']].forEach(([a, b, c]) => disc(c as string, w + (a as number), b as number, 6)); box('#d6dce4', w - 58, 170, 26, 16, 3); box('#cfd6de', w / 2 - 36, 34, 72, 24, 3); box('#8fa0b0', w / 2 - 28, 38, 24, 15, 3); box('#8fa0b0', w / 2 + 4, 38, 24, 15, 3); break; }
    case 3: { // walls of books, a chair and a green lamp
      rug(g, p, 72, 62, w - 144, 84, '#1f4a34', '#7a2430'); [[12, 28], [w - 40, 28]].forEach(([x, q]) => { box('#3a2010', x, 38, q, h - 52, 2); [[0, 12], [14, 12]].forEach(([o]) => books(g, x + 2 + o, 42, 11, h - 60, r, true)); });
      box('#4a2814', 52, h - 52, 34, 30, 3); disc('#2f9a5a', 69, h - 38, 9); E(g, 69, h - 38, 4, 4, '#dfffd0'); chair(g, p, w - 66, 84, '#7a2c22', Math.PI / 2, 1.15); g.fillStyle = '#efe4c8'; g.save(); g.translate(w - 84, h - 34); g.rotate(-0.4); g.fillRect(-11, -7, 10, 14); g.fillRect(1, -7, 10, 14); g.restore(); break; }
    case 4: { // the long table laid for eight, one chair on its back
      rug(g, p, 28, 72, w - 56, h - 130, '#4a0f1c', '#1f2c4e'); [0, 1, 2, 3].forEach(n => { chair(g, p, w / 2 - 99 + n * 66, 106, '#8c2434'); if (n !== 2) chair(g, p, w / 2 - 99 + n * 66, 264, '#8c2434', Math.PI); }); chair(g, p, w / 2 + 40, 292, '#8c2434', 2.2);
      p.cast(true, 10); round(g, w / 2 - 142, 116, 284, 138, 10); g.fillStyle = L(g, 0, 116, 60, 254, '#fffaf0', '#e9dcc4', '#b9a688'); g.fill(); p.cast(false); g.strokeStyle = 'rgba(160,130,90,.5)'; g.lineWidth = 1.4; round(g, w / 2 - 136, 122, 272, 126, 8); g.stroke(); g.fillStyle = L(g, 0, 0, 0, 1, '#8c1f30', '#8c1f30'); g.fillRect(w / 2 - 142, 170, 284, 30);
      [0, 1, 2, 3].forEach(n => [140, 232].forEach((y, m) => { const x = w / 2 - 99 + n * 66; p.cast(true, 2); E(g, x, y, 14, 14, '#f6f2ea'); p.cast(false); g.strokeStyle = '#c99a3a'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.stroke(); E(g, x, y, 8, 8, '#ece4d4'); P(g, `M${x - 19} ${y - 9} v18 M${x + 19} ${y - 9} v18`, '', '#a9b2be', 2); if (!(n === 2 && m)) { E(g, x + 20, y + (m ? -17 : 17), 4.4, 4.4, '#7a1228'); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(x + 20, y + (m ? -17 : 17), 5.4, 0, 7); g.stroke(); } }));
      P(g, `M${w / 2 + 44} 212 q14 -8 26 0 q16 -2 14 12 q-10 14 -22 8 q-20 4 -18 -20Z`, 'rgba(110,8,30,.75)'); [-100, 0, 100].forEach(o => { disc('#d9a23a', w / 2 + o, 185, 9); [-13, 0, 13].forEach(q => E(g, w / 2 + o + q, 185, 4, 4, '#fff6d8')); }); box('#4a2412', w - 44, 292, 28, 66, 3); disc('#cfd6de', w - 30, 312, 8); disc('#7a1c2c', w - 30, 336, 8); break; }
    case 5: { // the bear, the antlers and the silver
      g.save(); g.translate(w / 2, h / 2 + 18); p.cast(true, 3); P(g, 'M-46 -20 C-70 -48 -84 -40 -74 -26 L-52 0 L-78 26 C-80 42 -62 40 -46 22 C-20 34 24 34 44 22 L66 38 C80 40 80 26 72 18 L56 0 L72 -20 C80 -36 64 -42 44 -22 C20 -34 -20 -34 -46 -20Z', L(g, -70, -40, 60, 40, '#8a5a34', '#5a3418', '#2e180a')); p.cast(false); for (let n = 0; n < 70; n++) { const a = r() * 6.3, q = r() * 24; P(g, `M${Math.cos(a) * q * 2} ${Math.sin(a) * q} l${5} ${1.5}`, '', 'rgba(255,220,170,.16)', 1); } disc('#6b4022', 62, 0, 17); disc('#4a2a14', 54, -15, 6); disc('#4a2a14', 54, 15, 6); E(g, 76, 0, 9, 8, '#a07850'); E(g, 82, 0, 4, 4, '#120a08'); E(g, 68, -7, 2.4, 2.4, '#ffcc4a'); E(g, 68, 7, 2.4, 2.4, '#ffcc4a'); g.restore();
      [0, 1].forEach(n => { const x = n ? w - 46 : 14; box('#5a3216', x, 40, 32, h - 54, 3); g.fillStyle = 'rgba(190,220,255,.18)'; g.fillRect(x + 4, 44, 24, h - 62); [0, 1, 2].forEach(m => { const y = 60 + m * 32, c = (m + n) % 2 ? '#cfd8e2' : '#e6b23c'; disc(c, x + 16, y, 8); P(g, `M${x + 7} ${y - 3} q-4 5 2 8 M${x + 25} ${y - 3} q4 5 -2 8`, '', c, 2); }); P(g, `M${x + 6} 48 L${x + 14} ${h - 22}`, '', 'rgba(255,255,255,.35)', 3); }); break; }
    case 6: { // barrels, racks, cobwebs
      [0, 1, 2].forEach(n => { const y = 42 + n * 46; p.cast(true); round(g, 14, y, 56, 40, 14); g.fillStyle = L(g, 0, y, 0, y + 40, '#b9763e', '#7a4420', '#371a08'); g.fill(); p.cast(false); P(g, `M16 ${y + 13} H68 M15 ${y + 27} H69`, '', 'rgba(40,18,6,.5)', 1.4); [24, 58].forEach(x => { g.fillStyle = L(g, 0, y, 0, y + 40, '#a9aeb8', '#4a4e58'); g.fillRect(x, y + 1, 5, 38); }); }); P(g, 'M72 152 q10 -4 14 4 q8 10 -4 14 q-14 2 -10 -18Z', 'rgba(90,6,28,.8)');
      box('#3a2010', w - 58, 40, 42, 118, 2); for (let y = 0; y < 5; y++) for (let x = 0; x < 2; x++) { E(g, w - 47 + x * 20, 54 + y * 22, 8, 8, '#160a06'); ball(g, w - 47 + x * 20, 54 + y * 22, 6, ['#2f6a3a', '#5a1428', '#2a4a34'][(x + y) % 3]); } g.strokeStyle = 'rgba(235,235,245,.45)'; g.lineWidth = 0.9; for (let n = 1; n < 5; n++) { g.beginPath(); g.moveTo(8 + n * 10, 31); g.quadraticCurveTo(10 + n * 4, 33 + n * 4, 8, 31 + n * 9); g.stroke(); } P(g, 'M8 31 L46 46 M8 31 L26 62 M8 31 L40 34', '', 'rgba(235,235,245,.45)', 0.9); break; }
    case 7: { // two staircases, the red carpet, armour on guard
      g.fillStyle = '#7a1424'; p.cast(true, 2); g.fillRect(w / 2 - 44, 24, 88, h - 24); p.cast(false); g.fillStyle = '#d9a84a'; [-40, 36].forEach(o => g.fillRect(w / 2 + o, 24, 3.5, h - 24)); g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 24; y < h; y += 3) g.fillRect(w / 2 - 44, y, 88, 1);
      [0, 1].forEach(n => { const x = n ? w - 68 : 14; p.cast(true, 9); g.fillStyle = '#5a3216'; g.fillRect(x, 48, 54, 92); p.cast(false); for (let b = 0; b < 8; b++) { const y = 48 + b * 11.5; g.fillStyle = L(g, 0, y, 0, y + 11.5, shade('#a8733e', 0.25 - b * 0.07), shade('#6b3f1c', -b * 0.06)); g.fillRect(x + 4, y, 46, 10.5); g.fillStyle = shade('#a3243a', 0.05 - b * 0.07); g.fillRect(x + 14, y, 26, 10.5); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 4, y + 10, 46, 1.6); } [x, x + 49].forEach(q => { g.fillStyle = L(g, q, 0, q + 5, 0, '#d9a868', '#5a3010'); g.fillRect(q, 46, 5, 98); }); disc('#c98f4a', x + 2, 144, 5); disc('#c98f4a', x + 52, 144, 5); });
      [w / 2 - 66, w / 2 + 66].forEach(x => { disc('#5a6474', x, 60, 12); disc('#c3cdd9', x, 60, 8); P(g, `M${x - 5} 60 h10`, '', '#12161e', 2); disc('#8f9aaa', x - 12, 64, 5); disc('#8f9aaa', x + 12, 64, 5); }); break; }
    case 8: { // the fire, the sofa, the drinks
      rug(g, p, 70, 66, w - 150, 108, '#164a50', '#7a2c30'); p.cast(true, 8); round(g, 14, 58, 40, 116, 14); g.fillStyle = L(g, 14, 0, 54, 0, '#6b2a1c', '#a8482f'); g.fill(); p.cast(false); [0, 1, 2].forEach(n => box('#b95a3c', 24, 66 + n * 34, 27, 31, 7)); g.save(); g.translate(38, 80); g.rotate(0.4); box('#e0b25c', -8, -8, 17, 17, 4); g.restore();
      box('#b9ada0', w - 48, 58, 40, 118, 3); box('#120a0c', w - 44, 78, 28, 78, 3); g.fillStyle = '#8a8078'; g.fillRect(w - 50, 74, 6, 86); [0, 1, 2].forEach(n => P(g, `M${w - 38} ${92 + n * 22} l16 ${n % 2 ? 7 : -5}`, '', '#3a1c0e', 7)); chair(g, p, w - 82, h - 42, '#1f5a62', 2.5, 1.2); box('#4a2814', w / 2 - 24, h - 30, 48, 18, 4); disc('#c9862c', w / 2 - 10, h - 21, 5); disc('#dfe8f2', w / 2 + 8, h - 21, 4); break; }
  }
}
/** one room, drawn from its own corner */
function paintRoom(g: G2, i: number, k: number) {
  const o = names(i), w = o.w * S, h = o.h * S, r = dice(101 + i * 977), p = pen(g, k);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); floor(g, i, w, h, r); face(g, i, w); furnish(g, p, i, w, h, r); p.cast(false);
  // corners gather dark
  g.fillStyle = L(g, 0, FACE, 0, FACE + 26, 'rgba(5,0,12,.6)', 'rgba(5,0,12,0)'); g.fillRect(0, FACE, w, 26); g.fillStyle = L(g, 0, 0, 24, 0, 'rgba(5,0,12,.55)', 'rgba(5,0,12,0)'); g.fillRect(0, 0, 24, h); g.fillStyle = L(g, w, 0, w - 18, 0, 'rgba(5,0,12,.45)', 'rgba(5,0,12,0)'); g.fillRect(w - 18, 0, 18, h); g.fillStyle = L(g, 0, h, 0, h - 16, 'rgba(5,0,12,.4)', 'rgba(5,0,12,0)'); g.fillRect(0, h - 16, w, 16);
  // walls: a dark cut with a lit edge
  const wall = (x: number, y: number, a: number, b: number) => { g.fillStyle = '#1a0f1c'; g.fillRect(x, y, a, b); }; wall(0, 0, w, 4); wall(0, 0, 8, h); wall(w - 8, 0, 8, h); wall(0, h - 8, w, 8); g.strokeStyle = 'rgba(214,170,120,.4)'; g.lineWidth = 1.4; g.strokeRect(8, 3, w - 16, h - 11); g.restore();
  // doors stand open on a worn threshold
  o.doors.forEach(d => { const x = (d.x - o.x) * S, y = (d.y - o.y) * S, side = d.x < o.x ? 0 : d.x >= o.x + o.w ? 2 : d.y < o.y ? 1 : 3, [a, b, c, e] = side === 0 ? [-3, y + 4, 12, S - 8] : side === 2 ? [w - 9, y + 4, 12, S - 8] : side === 1 ? [x + 4, -3, S - 8, FACE + 3] : [x + 4, h - 9, S - 8, 12];
    g.fillStyle = side % 2 ? L(g, a, 0, a + c, 0, '#7a4a22', '#c98f4e', '#7a4a22') : L(g, 0, b, 0, b + e, '#7a4a22', '#c98f4e', '#7a4a22'); g.fillRect(a, b, c, e); g.fillStyle = '#3a1c0c'; if (side % 2) { g.fillRect(a - 4, b, 4, e); g.fillRect(a + c, b, 4, e); p.box('#8a5228', a - 3, side === 1 ? b + e - 2 : b - 26, 6, 28, 2); } else { g.fillRect(a, b - 4, c, 4); g.fillRect(a, b + e, c, 4); p.box('#8a5228', side ? a - 24 : a + 8, b - 4, 28, 6, 2); } });
  if (o.tunnel !== undefined) { const t = trap(i); g.save(); g.translate(t.x, t.y); p.box('#4a2a14', -17, -17, 34, 34, 3); g.fillStyle = L(g, 0, -13, 0, 13, '#020104', '#1a1220'); g.fillRect(-13, -13, 26, 26); for (let n = 0; n < 3; n++) { g.fillStyle = shade('#8a7a6a', -n * 0.27); g.fillRect(-11 + n * 2, 8 - n * 7, 22 - n * 4, 4); } g.strokeStyle = '#e0b25c'; g.lineWidth = 2; g.strokeRect(-16, -16, 32, 32); g.restore(); }
}
function trap(i: number) { const o = names(i); return { x: o.x ? 30 : o.w * S - 30, y: o.y ? o.h * S - 30 : 62 }; }

/** the whole plan at k times size */
export function paintPlan(W: number, H: number, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d')!; g.scale(k, k); const r = dice(4242), p = pen(g, k);
  g.fillStyle = L(g, 0, 0, W, H, '#1a0f22', '#120a1a'); g.fillRect(0, 0, W, H); p.cast(true, 12); round(g, BX - 12, BY - 12, BW + 24, BH + 24, 10); g.fillStyle = '#1a0f1c'; g.fill(); p.cast(false); g.strokeStyle = 'rgba(224,178,92,.45)'; g.lineWidth = 2; g.stroke();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isCorridor(x, y)) marble(g, BX + x * S, BY + y * S, S, (x + y) % 2 ? '#cfc0a2' : '#5a4450', r);
  // the walls' shadows across the corridor
  const solid = [...ROOMS, MIDDLE]; g.save(); g.beginPath(); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isCorridor(x, y)) g.rect(BX + x * S, BY + y * S, S, S); g.clip(); solid.forEach(o => { p.cast(true, 16); g.fillStyle = '#000'; g.fillRect(BX + o.x * S, BY + o.y * S, o.w * S, o.h * S); p.cast(false); }); g.restore();
  ROOMS.forEach((o, i) => { g.save(); g.translate(BX + o.x * S, BY + o.y * S); paintRoom(g, i, k); g.restore(); });
  g.save(); g.translate(BX + MIDDLE.x * S, BY + MIDDLE.y * S); middle(g, p, MIDDLE.w * S, MIDDLE.h * S); g.restore();
  return cv;
}
/** the tree, and where he was found */
function middle(g: G2, p: Pen, w: number, h: number) {
  const c = w / 2, r = dice(9); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); planks(g, w, h, '#5a2c22', 17, r); rug(g, p, 22, 26, w - 44, h - 50, '#5c1224', '#1f3a2c');
  // chalk
  g.save(); g.translate(c, 238); const body = 'M-92 -4 C-92 -18 -72 -18 -70 -6 L-60 -12 L-30 -16 L-44 -34 L-30 -40 L-10 -16 L30 -14 L84 -26 L88 -14 L40 0 L88 10 L84 24 L28 12 L-12 14 L-36 34 L-50 26 L-32 12 L-60 8 L-70 4 C-74 14 -92 10 -92 -4Z'; g.globalAlpha = 0.9; P(g, body, 'rgba(20,0,10,.28)', '#f4f0e6', 3); g.globalAlpha = 1; g.restore();
  // tree
  p.cast(true, 14); E(g, c, 178, 30, 10, '#2a140a'); p.cast(false); g.fillStyle = '#4a2814'; g.fillRect(c - 7, 160, 14, 22);
  for (let n = 0; n < 6; n++) { const y = 26 + n * 22, a = 24 + n * 12, b = y + 42; p.cast(true, 5); let d = `M${c} ${y - 10} `; d += `Q${c + a * 0.4} ${y + 20} ${c + a} ${b} `; for (let m = 0; m < 6; m++) { const x = c + a - (m + 0.5) * a / 3, e = c + a - (m + 1) * a / 3; d += `Q${x} ${b + 9} ${e} ${b - (m === 5 ? 0 : 4)} `; } d += `Q${c - a * 0.4} ${y + 20} ${c} ${y - 10}Z`; P(g, d, L(g, c - a, y, c + a, b, '#4aa566', '#1f6a3c', '#0b3018')); p.cast(false); g.strokeStyle = 'rgba(190,255,200,.14)'; g.lineWidth = 1; for (let m = 0; m < 12; m++) { const x = c + (r() - 0.5) * a * 1.4, q = y + 16 + r() * 22; g.beginPath(); g.moveTo(x, q); g.lineTo(x + (x - c) * 0.12, q + 8); g.stroke(); } P(g, `M${c - a * 0.8} ${b - 6} Q${c} ${b + 6} ${c + a * 0.8} ${b - 10}`, '', 'rgba(240,200,90,.75)', 2); }
  [[-14, 66], [16, 76], [-30, 100], [4, 104], [34, 112], [-46, 134], [-16, 138], [22, 144], [54, 146], [-62, 168], [-30, 172], [40, 174], [70, 172], [2, 170]].forEach(([a, b], n) => ball(g, c + a, b, 5.4, ['#e0303c', '#e8b440', '#3f8ae0', '#b05ae0'][n % 4]));
  let d = 'M'; for (let n = 0; n < 10; n++) { const a = -Math.PI / 2 + n * Math.PI / 5, q = n % 2 ? 6 : 15; d += `${c + Math.cos(a) * q} ${18 + Math.sin(a) * q}L`; } P(g, d.slice(0, -1) + 'Z', R(g, c, 18, 0, 16, '#fff8d0', '#f0b030'));
  [[-86, 176, 30, 24, '#3f6ae0', '#fff'], [-60, 186, 24, 18, '#d8343f', '#e8b440'], [62, 180, 32, 24, '#2f9e55', '#e0303c'], [90, 160, 20, 20, '#8f4fd6', '#ffe08a']].forEach(([a, b, x, y, q, z]) => { p.box(q as string, c + (a as number) - 12, b as number, x as number, y as number, 2); g.fillStyle = z as string; g.fillRect(c + (a as number) - 14 + (x as number) / 2, b as number, 4, y as number); g.fillRect(c + (a as number) - 12, (b as number) + (y as number) / 2 - 2, x as number, 4); });
  envelope(g, p, c, 238, 1); g.restore(); g.strokeStyle = '#1a0f1c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.strokeStyle = 'rgba(224,178,92,.6)'; g.lineWidth = 1.6; g.strokeRect(9, 9, w - 18, h - 18);
}
/** the sealed envelope, centred. It is 100 wide */
export function envelope(g: G2, p: Pen | null, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); const q = p || pen(g, 1); q.box('#efe0bd', -50, -30, 100, 60, 4); P(g, 'M-49 29 L-8 -2 M49 29 L8 -2', '', 'rgba(140,105,60,.6)', 1.6); P(g, 'M-49 -28 L0 9 L49 -28Z', L(g, 0, -28, 0, 9, '#fbf0d4', '#d9c394'), '#a88a56', 1.6); E(g, 1, 7, 13, 12.4, 'rgba(60,0,10,.5)'); ball(g, 0, 5, 12.5, '#b3182a'); P(g, 'M-5 9 V1 L0 6 L5 1 V9', '', 'rgba(70,0,12,.75)', 2.2); g.restore();
}

// ---------- lamps, for the lighting ----------
export interface Lamp { x: number; y: number; r: number; c: string; kind: 'fire' | 'candle' | 'lamp' | 'moon' | 'tree'; flame?: number; room: number }
const at = (i: number, x: number, y: number) => ({ x: BX + ROOMS[i].x * S + x, y: BY + ROOMS[i].y * S + y, room: i });
const MX = BX + MIDDLE.x * S + MIDDLE.w * S / 2, MY = BY + MIDDLE.y * S;
export const LAMPS: Lamp[] = [
  { ...at(0, 147, 110), r: 230, c: '120,160,255', kind: 'moon' }, { ...at(0, 250, 120), r: 130, c: '255,190,110', kind: 'candle', flame: 1 },
  { ...at(1, 238, 78), r: 230, c: '255,176,90', kind: 'candle', flame: 1.2 }, { ...at(1, 60, 60), r: 170, c: '120,150,240', kind: 'moon' },
  { ...at(2, 36, 114), r: 210, c: '255,128,60', kind: 'fire' }, { ...at(2, 240, 60), r: 170, c: '255,200,130', kind: 'lamp' },
  { ...at(3, 69, 130), r: 190, c: '170,255,150', kind: 'lamp' }, { ...at(3, 200, 60), r: 170, c: '255,180,95', kind: 'lamp' },
  { ...at(4, 68, 185), r: 210, c: '255,176,90', kind: 'candle', flame: 1 }, { ...at(4, 168, 185), r: 230, c: '255,176,90', kind: 'candle', flame: 1.1 }, { ...at(4, 268, 185), r: 210, c: '255,176,90', kind: 'candle', flame: 1 },
  { ...at(5, 60, 40), r: 180, c: '255,170,90', kind: 'lamp' }, { ...at(5, 234, 40), r: 180, c: '255,170,90', kind: 'lamp' },
  { ...at(6, 150, 60), r: 200, c: '190,220,130', kind: 'candle', flame: 0.9 },
  { ...at(7, 104, 100), r: 200, c: '255,190,105', kind: 'lamp' }, { ...at(7, 232, 100), r: 200, c: '255,190,105', kind: 'lamp' },
  { ...at(8, 262, 118), r: 330, c: '255,120,40', kind: 'fire', flame: 3 },
  { x: MX, y: MY + 120, r: 330, c: '255,190,120', kind: 'tree', room: -1 },
];
export const TREE = [[-22, 60], [10, 58], [-8, 84], [24, 92], [-38, 112], [-6, 118], [40, 126], [-54, 148], [-22, 152], [12, 156], [48, 160], [62, 156], [-70, 172], [-6, 182], [28, 180]].map(([a, b], n) => ({ x: MX + a, y: MY + b, c: ['255,90,80', '255,214,110', '110,240,150', '120,180,255'][n % 4], n }));

// ---------- pictures for cards and pieces ----------
const done = new Map<number, HTMLCanvasElement | HTMLImageElement>();
const fileOf = (c: number) => { const k = kindOf(c), n = c - [0, W0, R0][k] + 1, f = ART.find(a => a.indexOf('MNU'[k] + n + '_') === 0); return f ? '../art/' + f : ''; };
function paintCard(c: number, size: number) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d')!, k = kindOf(c); g.scale(size / 200, size / 200);
  if (k === 0) suspect(g, c);
  else if (k === 1) { g.fillStyle = R(g, 100, 96, 10, 150, '#7a5a78', '#3a2440', '#140a1a'); g.fillRect(0, 0, 200, 200); g.save(); g.translate(14, 10); g.scale(0.86, 0.86); weapon(g, c - W0); g.restore(); g.fillStyle = R(g, 100, 100, 80, 150, 'rgba(10,0,20,0)', 'rgba(10,0,20,.5)'); g.fillRect(0, 0, 200, 200); }
  else { const i = c - R0, o = names(i), w = o.w * S, h = o.h * S, z = 200 / Math.min(w, h); g.save(); g.translate((200 - w * z) / 2, (200 - h * z) / 2); g.scale(z, z); paintRoom(g, i, z * size / 200); g.restore(); g.globalCompositeOperation = 'multiply'; const f = LAMPS.find(l => l.room === i)!; g.fillStyle = R(g, 100, 100, 20, 160, '#fff', f.kind === 'moon' ? '#5a68b0' : '#8a5a60'); g.fillRect(0, 0, 200, 200); g.globalCompositeOperation = 'source-over'; }
  return cv;
}
/** the square picture for a card. A file from art/ replaces the painted one once it has loaded */
export function picture(c: number): HTMLCanvasElement | HTMLImageElement {
  let v = done.get(c); if (!v) { v = paintCard(c, 400); done.set(c, v); const f = fileOf(c); if (f) { const im = new Image(); im.onload = () => done.set(c, im); im.src = f; } }
  return v;
}
/** a weapon on its own, for the floor plan */
const bare = new Map<number, HTMLCanvasElement>();
export function thing(w: number) { let v = bare.get(w); if (!v) { v = document.createElement('canvas'); v.width = v.height = 120; const g = v.getContext('2d')!; g.scale(0.6, 0.6); weapon(g, w); bare.set(w, v); } return v; }
/** classes p0, p1 ... for a phone: <i class="pic p3"></i> shows card 3 */
let styled = false;
export function phonePictures() {
  if (styled) return; styled = true; const st = document.createElement('style'); let css = '';
  for (let c = 0; c < N_CARDS; c++) css += `.p${c}{background-image:url('${fileOf(c) || paintCard(c, 240).toDataURL('image/jpeg', 0.86)}')}`;
  st.textContent = css; document.head.appendChild(st);
}
