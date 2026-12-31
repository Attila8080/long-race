// Paper Chain's pictures: a sunrise made of cut paper, the players as paper dolls holding hands, and Madam Snip, a folded-paper goose.
// All drawn here, each painted once and kept. The start screen's picture is replaced by art/S9_paper.webp when that file exists.
import { path as P, oval as E, line as L, shade, once, type G2 } from '../party/brush';
import type { StartScene } from '../party/start';
import { TUNES } from './sound';
export const C = { ink: '#3a1626', paper: '#fff6e8', edge: '#e6cfae', berry: '#7c2740', deep: '#551a2d', red: '#e4412f', teal: '#12868a', gold: '#ffc145', win: '#1c8a54', dim: '#87606a', off: '#d9bfae' };
export const DISP = "'Bowlby One', 'Fredoka', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export const COLOURS = ['#e4412f', '#12868a', '#e59a0c', '#3f8f3a', '#7a4fc0', '#d9468c', '#2b6fc9', '#a85a24'], SIDE: Record<string, string> = { A: '#d8352a', B: '#12868a' };
export const LOOPS = ['#e4412f', '#ffc145', '#12868a', '#fff6e8', '#7a4fc0', '#3f8f3a', '#d9468c', '#2b6fc9'];
const store = new Map<string, HTMLCanvasElement>(), INK = C.ink;
const poly = (g: G2, pts: number[], c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };

// ---------- the dolls ----------
export type Mood = 'idle' | 'happy' | 'sad' | 'think';
/** a doll's box: hands reach its left and right edges, so dolls drawn side by side hold hands */
export const DW = 200, DH = 330;
const SKIN = ['#f7cfa8', '#8a5434', '#e8b186', '#fadcc0', '#b87a4c', '#5f3a26', '#f3c29a', '#cf9464', '#ffe2cc', '#74452c', '#deA878', '#f0bc92'], HAIR = ['#6b3a1c', '#1d1418', '#c98a2c', '#b5432a', '#2a1a14', '#17110f', '#e3b04a', '#3b2418', '#8d8a96', '#241712', '#54301a', '#d8662e'];
const SHAPE = 'M4 190 C30 176 58 164 78 152 L122 152 C142 164 170 176 196 190 L196 214 C170 204 150 198 136 194 L156 272 L122 272 L122 318 L104 318 L104 274 L96 274 L96 318 L78 318 L78 272 L44 272 L64 194 C50 198 30 204 4 214Z';
function hat(g: G2, i: number) {
  const ball = (x: number, y: number, r: number, c: string) => E(g, x, y, r, r, c);
  switch (i) {
    case 0: P(g, 'M58 76 C62 36 100 14 140 34 L146 56 C130 48 134 60 140 76Z', C.red); P(g, 'M52 72 H146 V86 H52Z', '#fff'); ball(146, 58, 11, '#fff'); break;
    case 1: P(g, 'M66 78 L100 8 L134 78Z', C.gold); P(g, 'M76 58 L118 44 M70 72 L128 60', '', C.teal, 6); ball(100, 10, 9, C.red); break;
    case 2: P(g, 'M58 80 L54 34 L78 56 L100 26 L122 56 L146 34 L142 80Z', C.gold); ball(100, 66, 6, C.red); ball(76, 68, 4, C.teal); ball(124, 68, 4, C.teal); break;
    case 3: P(g, 'M56 80 C54 26 146 26 144 80Z', '#2b6fc9'); P(g, 'M52 70 H148 V86 H52Z', '#cfe3ff'); ball(100, 30, 13, '#fff'); break;
    case 4: for (const s of [-1, 1]) P(g, `M${100 + s * 20} 62 C${100 + s * 28} 40 ${100 + s * 30} 28 ${100 + s * 52} 14 M${100 + s * 30} 40 L${100 + s * 54} 38 M${100 + s * 28} 34 L${100 + s * 28} 14`, '', '#8a5a2e', 8); P(g, 'M58 76 C74 60 126 60 142 76', '', C.red, 9); break;
    case 5: P(g, 'M100 4 L110 30 L138 32 L116 48 L124 76 L100 60 L76 76 L84 48 L62 32 L90 30Z', C.gold); break;
    case 6: P(g, 'M56 80 C60 50 90 40 150 22 C142 44 142 60 144 80Z', '#3f8f3a'); P(g, 'M52 74 L64 90 L76 74 L88 90 L100 74 L112 90 L124 74 L136 90 L148 74Z', C.red); ball(150, 22, 8, C.gold); break;
    case 7: P(g, 'M70 16 H130 V72 H70Z', '#2a2233'); P(g, 'M70 56 H130 V70 H70Z', C.red); P(g, 'M50 70 H150 V82 H50Z', '#2a2233'); break;
    case 8: P(g, 'M56 80 C54 28 146 28 144 80Z', '#6b3a20'); P(g, 'M62 52 C74 26 126 26 138 52 C130 66 122 50 112 62 C102 74 94 52 84 62 C76 70 70 62 62 52Z', '#fff6e8'); ball(94, 28, 7, C.red); ball(106, 28, 7, C.red); break;
    case 9: P(g, 'M100 2 L122 34 L112 34 L132 58 L120 58 L144 84 L56 84 L80 58 L68 58 L88 34 L78 34Z', '#2f8a4a'); [[92, 50], [110, 66], [84, 74]].forEach(([x, y], n) => ball(x, y, 5, [C.gold, C.red, '#fff'][n])); break;
    case 10: P(g, 'M56 78 C74 58 126 58 144 78', '', '#fff', 8); for (const s of [-1, 1]) { ball(100 + s * 50, 88, 15, '#fff'); ball(100 + s * 50, 88, 9, C.teal); } P(g, 'M100 60 V24 M84 32 L116 52 M116 32 L84 52', '', '#9ed4f2', 6); break;
    case 11: P(g, 'M58 80 L64 40 H136 L142 80Z', '#d9468c'); P(g, 'M100 58 C80 30 60 40 66 56 C72 70 90 66 100 58 C120 30 140 40 134 56 C128 70 110 66 100 58Z', C.gold); break;
  }
}
/** one paper doll, kept as a picture */
export function doll(i: number, c: string, mood: Mood = 'idle', k = 1): HTMLCanvasElement {
  if (store.size > 200) store.clear();
  return once(store, ['doll', i, c, mood, k].join(), DW * k, (DH + 10) * k, g => {
    g.scale(k, k); g.lineJoin = 'round'; const face = 'M100 62 a44 44 0 1 0 .1 0Z';
    g.save(); g.translate(5, 8); P(g, SHAPE, 'rgba(70,15,30,.28)', 'rgba(70,15,30,.28)', 8); P(g, face, 'rgba(70,15,30,.28)', 'rgba(70,15,30,.28)', 8); g.restore();
    P(g, SHAPE, C.paper, C.paper, 10); P(g, face, C.paper, C.paper, 12);
    P(g, SHAPE, L(g, 40, 150, 160, 290, shade(c, 0.16), c, shade(c, -0.2)));
    g.save(); g.clip(new Path2D(SHAPE)); g.fillStyle = 'rgba(255,250,240,.82)'; g.strokeStyle = 'rgba(255,250,240,.82)';
    switch (i % 4) {
      case 0: for (let y = 206; y < 270; y += 22) g.fillRect(40, y, 120, 8); break;
      case 1: for (let y = 200, r = 0; y < 270; y += 18, r++) for (let x = 48 + (r % 2) * 11; x < 160; x += 22) E(g, x, y, 4.5, 4.5, 'rgba(255,250,240,.82)'); break;
      case 2: for (let y = 210; y < 268; y += 24) { let d = 'M36 ' + y; for (let x = 0; x < 13; x++) d += ` L${46 + x * 10} ${y + (x % 2 ? 0 : 10)}`; P(g, d, '', 'rgba(255,250,240,.82)', 5); } break;
      default: P(g, 'M100 192 L124 226 H112 L132 254 H68 L88 226 H76Z', 'rgba(255,250,240,.82)');
    }
    g.fillStyle = '#fff6e8'; g.fillRect(40, 264, 120, 9); g.fillStyle = shade(c, -0.55); g.fillRect(70, 274, 60, 46); g.fillStyle = SKIN[i]; g.fillRect(0, 180, 17, 40); g.fillRect(183, 180, 17, 40); g.fillStyle = '#fff6e8'; g.fillRect(17, 176, 6, 44); g.fillRect(177, 176, 6, 44); g.restore();
    P(g, 'M80 152 C90 166 110 166 120 152Z', '#fff6e8');
    P(g, face, HAIR[i]); if (i % 3 === 1) for (const s of [-1, 1]) E(g, 100 + s * 44, 126, 15, 20, HAIR[i]); g.save(); g.clip(new Path2D(face)); E(g, 100, 116, 37, 39, SKIN[i]); g.restore();
    // the face: simple shapes, as if cut out and stuck on
    for (const s of [-1, 1]) { E(g, 100 + s * 24, 121, 8, 6, 'rgba(228,65,47,.38)'); const x = 100 + s * 15; if (mood === 'happy') P(g, `M${x - 7} 107 Q${x} 97 ${x + 7} 107`, '', INK, 4.5); else { E(g, x, 106, 6, mood === 'sad' ? 6 : 7.5, INK); E(g, x - 2 + (mood === 'think' ? 3 : 0), 103, 2.2, 2.2, '#fff'); } if (mood === 'sad' || mood === 'think') P(g, `M${x - 8} ${mood === 'sad' ? 96 + s * 3 : 93 - s * 3} L${x + 8} ${mood === 'sad' ? 96 - s * -5 - 5 : 93 + s * 2}`, '', INK, 3.6); }
    if (mood === 'happy') P(g, 'M84 122 H116 C114 142 86 142 84 122Z', '#8a1c2c'); else if (mood === 'sad') P(g, 'M88 134 Q100 122 112 134', '', INK, 4.5); else if (mood === 'think') P(g, 'M92 131 L110 127', '', INK, 4.5); else P(g, 'M87 125 Q100 138 113 125', '', INK, 4.5);
    g.save(); g.shadowColor = 'rgba(70,15,30,.35)'; g.shadowBlur = 4 * k; g.shadowOffsetY = 3 * k; hat(g, i); g.restore();
  });
}
const urls = new Map<string, string>();
/** the same doll for the phone, as an address for an img */
export function dollUrl(i: number, c: string, mood: Mood = 'idle') { const k = [i, c, mood].join(); let u = urls.get(k); if (!u) { u = doll(i, c, mood, 1).toDataURL(); urls.set(k, u); } return u; }
/** head and hat only, round enough for a badge */
export function head(i: number, c: string, mood: Mood = 'idle') { return once(store, ['head', i, c, mood].join(), 130, 170, g => g.drawImage(doll(i, c, mood, 1), 35, 0, 130, 158, 0, 0, 130, 158)); }
export function headUrl(i: number, c: string) { const k = 'h' + i + c; let u = urls.get(k); if (!u) { u = head(i, c).toDataURL(); urls.set(k, u); } return u; }

// ---------- Madam Snip ----------
/** scissors, pivot at 0,0, blades to the right. open: 0 shut to 1 wide */
export function scissors(g: G2, open: number, s = 1) {
  g.save(); g.scale(s, s); for (const d of [-1, 1]) {
    g.save(); g.rotate(d * open * 0.42); P(g, `M-14 ${d * 6} L170 ${d * 1} L150 ${d * -11} L-10 ${d * -9}Z`, L(g, 0, -12, 0, 12, '#ffffff', '#c3cbd6', '#8d98a8'), '#6d7787', 2); P(g, `M-10 ${d * 2} C-40 ${d * 4} -46 ${d * 22} -62 ${d * 30}`, '', C.red, 15);
    g.strokeStyle = C.red; g.lineWidth = 14; g.beginPath(); g.ellipse(-92, d * 38, 32, 23, d * 0.35, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath(); g.ellipse(-92, d * 38, 35, 26, d * 0.35, 3.4, 5); g.stroke(); g.restore();
  }
  E(g, 0, 0, 8, 8, '#5d6675'); E(g, -2, -2, 3, 3, '#fff'); g.restore();
}
/** Madam Snip without her scissors: 430 x 650, facing right */
function body(cross: boolean) {
  return once(store, 'goose' + cross, 450, 660, g => {
    const all = (sh: boolean) => { const c = (x: string) => (sh ? 'rgba(70,15,30,.3)' : x);
      P(g, 'M180 540 V612 M232 540 V612', '', c('#e98a1a'), 12); poly(g, [150, 626, 186, 600, 222, 626], c('#f59a23')); poly(g, [204, 626, 238, 600, 276, 626], c('#d97a12'));
      poly(g, [20, 410, 150, 335, 170, 470], c('#efeaf4')); poly(g, [150, 335, 285, 345, 170, 470], c('#ffffff')); poly(g, [285, 345, 338, 450, 170, 470], c('#e0d9ea')); poly(g, [170, 470, 338, 450, 255, 568], c('#c8c0d8')); poly(g, [20, 410, 170, 470, 118, 556], c('#d6cfe3')); poly(g, [170, 470, 255, 568, 118, 556], c('#b5accb'));
      poly(g, [200, 352, 256, 130, 262, 362], c('#ffffff')); poly(g, [256, 130, 306, 148, 262, 362], c('#e8e2f0')); poly(g, [306, 148, 316, 380, 262, 362], c('#cbc3da'));
      poly(g, [232, 128, 274, 58, 330, 86], c('#ffffff')); poly(g, [232, 128, 330, 86, 322, 142], c('#ebe5f2')); poly(g, [232, 128, 322, 142, 258, 172], c('#d0c8de'));
      poly(g, [330, 86, 416, 120, 322, 118], c('#ffab35')); poly(g, [322, 118, 416, 120, 322, 144], c('#d97a12')); poly(g, [246, 76, 232, 22, 258, 44, 270, 6, 286, 40, 312, 18, 308, 76], c('#dfe5ee')); };
    g.save(); g.translate(8, 12); all(true); g.restore(); all(false);
    P(g, 'M246 70 H308', '', '#9aa5b6', 6); [[258, 58, C.red], [277, 54, C.teal], [297, 58, C.gold]].forEach(([x, y, c]) => E(g, +x, +y, 5, 5, c as string));
    // spectacles, and one very straight eyebrow
    E(g, 296, 104, 9, 10, INK); E(g, 293, 100, 3, 3, '#fff'); g.strokeStyle = '#4a2630'; g.lineWidth = 5; g.beginPath(); g.arc(296, 104, 20, 0, 7); g.stroke(); P(g, 'M277 100 L240 112', '', '#4a2630', 5); P(g, cross ? 'M272 84 L318 96' : 'M274 82 Q296 70 318 84', '', INK, 7); if (!cross) P(g, 'M330 134 Q350 146 372 130', '', '#8a4a08', 4);
    // a bow, and lace at the collar
    for (let i = 0; i < 6; i++) E(g, 214 + i * 19, 352 + Math.sin(i / 1.6) * 9, 14, 12, i % 2 ? '#fff6e8' : '#f3dfd0'); poly(g, [262, 352, 212, 326, 216, 384], C.red); poly(g, [262, 352, 314, 330, 312, 386], '#b92c1e'); E(g, 262, 354, 11, 12, '#ff6a55');
  });
}
/** the whole of her, feet at x, y. open: how wide the scissors are, or below 0 when they are elsewhere. She faces right */
export function goose(g: G2, x: number, y: number, h: number, open: number, cross = true, tilt = 0) {
  const k = h / 640; g.save(); g.translate(x, y); g.scale(k, k); g.rotate(tilt); g.translate(-200, -628); g.drawImage(body(cross), 0, 0);
  if (open >= 0) { g.save(); g.translate(366, 404); g.rotate(-0.5 + tilt); scissors(g, open, 0.95); g.restore(); } poly(g, [112, 392, 262, 384, 300, 440], '#ffffff'); poly(g, [112, 392, 300, 440, 196, 490], '#e0d9ea'); P(g, 'M112 392 L300 440', '', 'rgba(90,60,110,.25)', 2); g.restore();
}

// ---------- the chain ----------
/** one loop of the paper chain, seen a little from the side */
export function loop(g: G2, x: number, y: number, r: number, c: string, on: boolean) {
  g.save(); g.translate(x, y); if (!on) { g.strokeStyle = 'rgba(58,22,38,.38)'; g.lineWidth = 5; g.setLineDash([12, 10]); g.beginPath(); g.ellipse(0, 0, r, r * 0.74, 0, 0, 7); g.stroke(); g.restore(); return; }
  const ring = (dy: number, col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(0, dy, r, r * 0.74, 0, 0, 7); g.stroke(); }; ring(9, 'rgba(70,15,30,.25)', r * 0.3); ring(5, shade(c, -0.35), r * 0.3); ring(0, c, r * 0.3); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = r * 0.05; g.beginPath(); g.ellipse(0, -2, r * 1.09, r * 0.82, 0, 3.5, 5.6); g.stroke(); g.restore();
}

// ---------- the paper world ----------
const rnd = (i: number, k: number) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
function flake(g: G2, x: number, y: number, r: number) { g.save(); g.translate(x, y); g.rotate(r); g.strokeStyle = '#fffaf2'; g.lineWidth = r * 0.16; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(-r * 0.28, -r * 0.86); g.lineTo(0, -r * 0.58); g.lineTo(r * 0.28, -r * 0.86); g.stroke(); } g.restore(); }
function fir(g: G2, x: number, y: number, h: number, c: string) { for (let i = 0; i < 3; i++) { const t = y - h + (i * h) / 4.2, w = h * (0.2 + i * 0.1); poly(g, [x, t, x + w, t + h * 0.42, x, t + h * 0.38], shade(c, -0.14)); poly(g, [x, t, x - w, t + h * 0.42, x, t + h * 0.38], c); } g.fillStyle = '#7a4630'; g.fillRect(x - h * 0.04, y - h * 0.1, h * 0.08, h * 0.1); }
function world(g: G2, low: boolean) {
  g.fillStyle = L(g, 0, 0, 0, 1080, '#ee7f6d', '#f7a58a', '#fdd0ae', '#ffe6cb'); g.fillRect(0, 0, 1920, 1080); g.save(); g.shadowColor = 'rgba(120,30,40,.3)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
  // rings of paper round the sun
  [[640, '#f28f79'], [500, '#f6a086'], [370, '#fab798'], [250, '#ffd9a0']].forEach(([r, c]) => E(g, 1330, 620, +r, +r, c as string));
  const cloud = (x: number, y: number, s: number) => P(g, `M${x} ${y} h${230 * s} a${34 * s} ${34 * s} 0 0 0 ${-20 * s} ${-60 * s} a${52 * s} ${52 * s} 0 0 0 ${-92 * s} ${-26 * s} a${42 * s} ${42 * s} 0 0 0 ${-74 * s} ${26 * s} a${32 * s} ${32 * s} 0 0 0 ${-44 * s} ${60 * s}Z`, '#fff1e2'); cloud(110, 250, 1); cloud(1560, 190, 1.1); cloud(690, 130, 0.7);
  g.shadowBlur = 0; g.shadowOffsetY = 0; for (let i = 0; i < 16; i++) { g.save(); g.globalAlpha = 0.85; flake(g, 40 + rnd(i, 1) * 1840, 40 + rnd(i, 2) * 480, 14 + rnd(i, 3) * 22); g.restore(); } g.shadowBlur = 22; g.shadowOffsetY = -5;
  const y0 = low ? 150 : 0; ['#f5b8a4', '#f9d3c4', '#fdeade', '#ffffff'].forEach((c, n) => {
    const y = 690 + n * 82 + y0; g.fillStyle = c; g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 24) g.lineTo(x, y + Math.sin(x / (250 - n * 22) + n * 2.1) * (44 - n * 7) + Math.sin(x / 93 + n) * 6); g.lineTo(1920, 1080); g.closePath(); g.fill(); g.save(); g.shadowBlur = 8; g.shadowOffsetY = 4;
    if (n < 3) for (let i = 0; i < 9; i++) { const x = rnd(i, n + 7) * 1920, b = y + Math.sin(x / (250 - n * 22) + n * 2.1) * (44 - n * 7) + Math.sin(x / 93 + n) * 6 + 8; fir(g, x, b, 60 + n * 34 + rnd(i, n) * 40, ['#7fa99a', '#4b8f86', '#1f7a72'][n]); } g.restore();
  }); g.restore();
  // the fibres in the paper
  g.fillStyle = 'rgba(90,30,20,.035)'; for (let i = 0; i < 2600; i++) g.fillRect(rnd(i, 4) * 1920, rnd(i, 5) * 1080, 1 + rnd(i, 6) * 7, 1.3);
}
export const backdrop = () => once(store, 'world', 1920, 1080, g => world(g, true));

function paint(g: G2) {
  world(g, false); goose(g, 1010, 850, 660, 0.75, true, 0.03); const x0 = 1180, w = 148; [[2, 'think'], [6, 'idle'], [0, 'happy'], [9, 'idle'], [5, 'sad']].forEach(([i, m], n) => { const k = w / DW * 1.12; g.save(); g.translate(x0 + n * w, 640 + Math.sin(n * 0.9) * 26); g.drawImage(doll(i as number, COLOURS[n], m as Mood, 2), 0, 0, DW * k * 0.9, (DH + 10) * k); g.restore(); });
  for (let i = 0; i < 11; i++) loop(g, 1130 + i * 82, 96 + Math.sin((i / 10) * Math.PI) * 120, 48, LOOPS[i % 8], true);
}
export const SCENE: StartScene = {
  art: 'S9_paper', paint, music: TUNES.theme, snow: true,
  how: [['Build the chain', 'Answer in turn, against the clock. Every right answer in a row makes the paper chain longer.'], ['Bank it', 'One wrong answer tears it. Bank the metres before your question, and they are safe.'], ['Snip', 'After each round, vote for your flimsiest link. Madam Snip does the rest.'], ['The scraps', 'Snipped? Keep answering on your phone, vote, and race for the sticky tape to get back in. The last two fight for the whole chain.']],
};
