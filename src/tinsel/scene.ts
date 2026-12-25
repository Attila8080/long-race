// Tinsel Town's pictures: the squares with their little houses, trees, coins, dice, deeds and crackers, all painted here.
// The start screen (art/S8_tinsel) and the square in the middle of the board (art/S8_tinsel_square) are Attila's from Leonardo.
import { rr, wrap, W, H, type G2 } from '../party/stage';
import { path as P, oval as E, round as B, line as L, glow, shade, once } from '../party/brush';
import type { StartScene } from '../party/start';
import { SQUARES, QUARTERS, STAR, FARES, cell } from './town';
import { rent, treeCost, type Deeds } from './engine';
import { TUNES } from './sound';
declare const __ART__: string[];
export const DISP = "'Lilita One', 'Arial Black', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export const C = { ink: '#241a3d', paper: '#fff8ea', gold: '#ffc93c', red: '#d6303a', green: '#2f9a55', dim: '#6d6389', night: '#1d1840', panel: 'rgba(28,20,62,.9)' };
/** the board's grid on the TV */
export const X0 = 3, Y0 = 5, CW = 174, CH = 146;
export const middle = (i: number): [number, number] => { const [c, r] = cell(i); return [X0 + (c + 0.5) * CW, Y0 + (r + 0.5) * CH]; };

const pics = new Map<string, HTMLImageElement>();
/** a picture from art/, or null until it has arrived */
export function pic(id: string): HTMLImageElement | null {
  let im = pics.get(id);
  if (!im) { im = new Image(); const f = (typeof __ART__ !== 'undefined' ? __ART__ : []).find(a => a.split('.')[0] === id); if (f) im.src = '../art/' + f; pics.set(id, im); }
  return im.complete && im.naturalWidth ? im : null;
}

// ---------- small things ----------
/** a chocolate coin: the town's money */
export function coin(g: G2, x: number, y: number, r: number) {
  E(g, x, y + r * 0.12, r, r, '#a8650b'); E(g, x, y, r, r, '#ffd45a'); g.strokeStyle = '#d18f17'; g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y, r * 0.74, 0, 7); g.stroke();
  g.save(); g.translate(x, y); g.scale(r / 20, r / 20); P(g, 'M0 -11 L3 -3.6 L11 -3.4 L4.8 1.4 L7 9 L0 4.6 L-7 9 L-4.8 1.4 L-11 -3.4 L-3 -3.6Z', '#c47f10'); g.restore(); E(g, x - r * 0.4, y - r * 0.5, r * 0.22, r * 0.12, 'rgba(255,255,255,.85)', -0.7);
}
export function star(g: G2, x: number, y: number, r: number, c = '#ffd23e') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#a8650b'; g.lineWidth = r * 0.1; g.stroke(); }
/** a Christmas tree with its foot at y, h tall */
export function tree(g: G2, x: number, y: number, h: number, top = false) {
  g.save(); g.translate(x, y); g.scale(h / 100, h / 100); P(g, 'M-6 0 V-16 H6 V0Z', '#7a4a22');
  for (const [w, a, b] of [[36, -12, -52], [28, -36, -74], [19, -60, -96]]) { P(g, `M0 ${b} L${w} ${a} Q0 ${a + 9} ${-w} ${a}Z`, L(g, -w, 0, w, 0, '#3cae62', '#1f7a44', '#135230')); P(g, `M${-w * 0.72} ${a - 7} Q0 ${a + 5} ${w * 0.72} ${a - 7}`, '', 'rgba(255,255,255,.55)', 4); }
  const l = ['#ffd23e', '#ff5a4e', '#6fd3ff', '#ff9ad5']; [[-20, -17], [4, -14], [22, -19], [-11, -39], [13, -41], [0, -60], [-7, -72]].forEach(([a, b], i) => B(g, a, b, 5, 5, l[i % 4])); if (top) star(g, 0, -99, 15); g.restore();
}
/** one face of a die */
export function die(g: G2, x: number, y: number, s: number, n: number, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = 'rgba(10,5,30,.4)'; rr(g, -s / 2 + 4, -s / 2 + 9, s, s, s * 0.2); g.fill(); g.fillStyle = L(g, -s / 2, -s / 2, s / 2, s / 2, '#ffffff', '#ffe9dc', '#e9c5bd'); rr(g, -s / 2, -s / 2, s, s, s * 0.2); g.fill(); g.strokeStyle = '#d6303a'; g.lineWidth = s * 0.05; g.stroke();
  const q = s * 0.26, d: [number, number][] = [[0, 0], [-q, -q], [q, q], [q, -q], [-q, q], [-q, 0], [q, 0]], on = [[], [0], [1, 2], [0, 1, 2], [1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6]][n]; on.forEach(i => B(g, d[i][0], d[i][1], s * 0.1, s * 0.1, '#d6303a')); g.restore();
}
function sleigh(g: G2, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); [[-8, -22], [6, -26], [17, -20], [-1, -31]].forEach(([a, b], i) => i % 2 ? coin(g, a, b, 10) : (g.fillStyle = i ? '#3cae62' : '#6fb7ff', g.fillRect(a - 9, b - 9, 18, 18), g.fillStyle = '#fff', g.fillRect(a - 2, b - 9, 4, 18)));
  P(g, 'M-42 -30 C-34 -34 -28 -24 -30 -14 L30 -14 C34 -22 34 -34 42 -38 C46 -10 34 8 14 8 H-18 C-36 8 -44 -8 -42 -30Z', L(g, 0, -34, 0, 8, '#ef4a4a', '#a5151f'), '#ffd45a', 3); P(g, 'M-24 8 V18 M16 8 V18 M-44 12 C-50 22 -38 20 -30 20 H30 C46 20 50 8 40 4', '', '#ffd45a', 4); g.restore();
}
export function cracker(g: G2, x: number, y: number, k: number, open = 0) {
  g.save(); g.translate(x, y); g.scale(k, k); for (const s of [-1, 1]) { g.save(); g.translate(s * open * 34, 0); g.rotate(s * open * 0.35); P(g, `M0 -15 H${s * 26} L${s * 32} -7 L${s * 54} -19 L${s * 48} 0 L${s * 54} 19 L${s * 32} 7 L${s * 26} 15 H0Z`, L(g, 0, -17, 0, 17, '#ff6a5e', '#d6303a', '#8f1520')); P(g, `M${s * 27} -13 V13`, '', '#ffd45a', 5); g.restore(); } if (!open) star(g, 0, 0, 11); g.restore();
}
/** a row of three gabled houses in a street's colour, standing on y, w wide */
function houses(g: G2, x: number, y: number, w: number, c: string, seed: number) {
  const walls = [shade(c, 0.28), c, shade(c, -0.2)], n = 3, hw = w / n;
  for (let i = 0; i < n; i++) {
    const k = (seed * 7 + i * 5) % 6, h = 21 + k * 1.6, a = x + i * hw + 1, b = hw - 2, top = y - h, wall = walls[(seed + i) % 3], m = a + b / 2, pk = top - 15 - (k % 3) * 3;
    if ((seed + i) % 2) { g.fillStyle = '#8a5a48'; g.fillRect(a + b * 0.7, pk + 1, 7, 16); g.fillStyle = '#fff'; g.fillRect(a + b * 0.7 - 1, pk - 2, 9, 4); }
    g.fillStyle = wall; g.fillRect(a + 3, top, b - 6, h); g.beginPath(); g.moveTo(a + 3, top + 1); g.lineTo(m, pk + 5); g.lineTo(a + b - 3, top + 1); g.fill();
    P(g, `M${a - 1} ${top + 4} L${m} ${pk + 1} L${a + b + 1} ${top + 4}`, '', '#ffffff', 6); P(g, `M${a} ${top + 8} L${m} ${pk + 6}`, '', 'rgba(60,40,110,.25)', 2);
    g.fillStyle = '#ffe28a'; const dy = y - h + 7; g.fillRect(a + 9, dy, 8, 9); g.fillRect(a + b - 17, dy, 8, 9); E(g, m, top - 3, 4, 4, '#ffe28a'); g.fillStyle = shade(wall, -0.5); g.fillRect(m - 5, y - 14, 10, 14); E(g, m, y - 14, 5, 5, shade(wall, -0.5)); B(g, m, y - 9, 2.6, 2.6, '#d6303a');
  }
}

// ---------- the squares ----------
/** draw one square with its corner at x, y. who: what to put in its bottom strip */
export function square(g: G2, i: number, x: number, y: number, d: Deeds, who: { name: string; c: string } | null) {
  const q = SQUARES[i], w = CW - 6, h = CH - 6, st = q.k === 'street', c = st ? QUARTERS[q.g].c : q.k === 'stop' ? '#514a86' : q.k === 'cracker' ? '#a81f2c' : q.k === 'bill' ? '#6b5a50' : q.k === 'fire' ? '#7a2f12' : q.k === 'home' ? '#1f7a44' : '#2f6f9c', ink = st ? QUARTERS[q.g].ink : '#ffffff', foot = st || q.k === 'stop' ? 32 : q.k === 'bill' ? 32 : 0;
  g.save(); g.translate(x + 3, y + 3); g.fillStyle = 'rgba(8,4,30,.5)'; rr(g, 0, 4, w, h, 14); g.fill(); rr(g, 0, 0, w, h, 14); g.save(); g.clip();
  g.fillStyle = L(g, 0, 0, 0, 62, '#43357f', '#c987b8', '#ffd3b0'); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 7; k++) g.fillRect((k * 53 + i * 31) % w, (k * 17 + i * 11) % 28, 2, 2);
  g.fillStyle = '#f4f0ff'; g.beginPath(); g.moveTo(0, 54); g.quadraticCurveTo(w * 0.3, 44, w * 0.6, 52); g.quadraticCurveTo(w * 0.85, 58, w, 50); g.lineTo(w, 70); g.lineTo(0, 70); g.fill(); const m = w / 2;
  if (st) { houses(g, 8, 54, w - 16, c, i); const t = d[i] ? d[i].t : 0; if (t === STAR) tree(g, m, 60, 60, true); else for (let k = 0; k < t; k++) tree(g, m + (k - (t - 1) / 2) * 44, 59, 41); }
  else if (q.k === 'stop') sleigh(g, m, 41, 1); else if (q.k === 'cracker') cracker(g, m, 34, 1.15); else if (q.k === 'home') { houses(g, m - 30, 62, 60, '#e0383f', 2); tree(g, 28, 64, 50, true); tree(g, w - 28, 64, 50, true); }
  else if (q.k === 'fire') { g.fillStyle = '#5c2716'; g.fillRect(0, 0, w, 72); g.fillStyle = '#8f4527'; for (let r = 0; r < 6; r++) for (let k = -1; k < 8; k++) g.fillRect(k * 26 + (r % 2) * 13 + 1, r * 12 + 1, 24, 10); P(g, `M${m - 34} 72 V34 Q${m} 8 ${m + 34} 34 V72Z`, '#1a0a08'); P(g, `M${m - 24} 72 C${m - 30} 50 ${m - 12} 48 ${m - 12} 32 C${m} 40 ${m - 2} 46 ${m + 4} 30 C${m + 22} 46 ${m + 28} 56 ${m + 22} 72Z`, '#ff7a1c'); P(g, `M${m - 13} 72 C${m - 16} 58 ${m - 4} 58 ${m - 2} 46 C${m + 8} 56 ${m + 16} 60 ${m + 11} 72Z`, '#ffd84f'); for (const s of [-1, 1]) P(g, `M${m + s * 52} 12 h10 v22 q0 8 ${s * 9} 8 h-10 q-9 -1 -9 -9Z`, '#d6303a'); }
  else if (q.k === 'snow') { P(g, `M${m - 58} 72 Q${m - 46} 18 ${m} 16 Q${m + 46} 18 ${m + 58} 72Z`, L(g, 0, 16, 0, 72, '#ffffff', '#b9cdf2')); P(g, `M${m - 17} 72 V56 Q${m} 34 ${m + 17} 56 V72Z`, '#34406f'); P(g, `M${m - 44} 44 H${m + 44} M${m - 20} 24 V44 M${m + 20} 24 V44`, '', 'rgba(80,110,180,.4)', 2.5); P(g, `M${w - 26} 66 L${w - 14} 20`, '', '#8a5a2b', 5); P(g, `M${w - 38} 72 L${w - 33} 52 L${w - 19} 56 L${w - 22} 74Z`, '#d6303a'); }
  else if (q.k === 'slide') { P(g, `M0 72 L44 14 L70 40 L104 4 L${w} 72Z`, L(g, 0, 4, 0, 72, '#ffffff', '#8fa9e0')); [[62, 58, 15], [92, 50, 12], [118, 60, 17], [36, 63, 10]].forEach(([a, b, r]) => B(g, a, b, r, r, '#eef3ff')); }
  else if (i < 16) { g.save(); g.translate(m, 38); g.rotate(-0.15); g.fillStyle = L(g, 0, -14, 0, 14, '#6fd3ff', '#2c86c4'); rr(g, -46, -14, 92, 28, 12); g.fill(); g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) E(g, -36 + k * 18, k % 2 ? 5 : -5, 3, 3, '#fff'); E(g, 46, 0, 7, 14, '#fff3da'); E(g, 46, 0, 3, 7, '#b98a5a'); g.restore(); }
  else { P(g, `M6 18 Q${m / 2 + 6} 52 ${m} 26 Q${m * 1.5} 6 ${w - 6} 34`, '', '#26371f', 4); [[24, 32, '#ffd23e'], [48, 41, '#ff5a4e'], [74, 34, '#6fd3ff'], [98, 24, '#ffd23e'], [124, 23, '#ff9ad5'], [148, 33, '#7ee08a']].forEach(([a, b, k]) => { E(g, a as number, (b as number) + 8, 15, 15, 'rgba(255,240,180,.35)'); B(g, a as number, (b as number) + 7, 7, 10, k as string); }); }
  g.fillStyle = c; g.fillRect(0, 58, w, h - 58); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, 56, w, 3); g.fillStyle = ink; g.textAlign = 'center';
  const words = q.name.split(' '), size = foot ? 24 : 29; g.font = `${size}px ${DISP}`; const one = words.length === 1 || g.measureText(q.name).width < w - 14, half = words.length === 3 ? words[0].length + words[1].length < 11 ? 2 : 1 : 1, lines = one ? [q.name] : [words.slice(0, half).join(' '), words.slice(half).join(' ')], mid = 59 + (h - 59 - foot) / 2; lines.forEach((l, k) => g.fillText(l, m, mid + size * 0.36 + (k - (lines.length - 1) / 2) * (size - 1), w - 10));
  if (foot) { const y1 = h - foot; g.fillStyle = who ? who.c : 'rgba(255,248,234,.96)'; g.fillRect(0, y1, w, foot); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y1, w, 2); g.font = `800 23px ${TEXT}`; if (who) { g.fillStyle = '#fff'; const r = rent(d, i), t = String(r), tw = g.measureText(t).width; g.textAlign = 'left'; let nm = who.name; if (g.measureText(nm).width > w - tw - 40) nm = nm.split(' ')[0]; g.fillText(nm, 9, h - 8, w - tw - 46); g.textAlign = 'right'; g.fillText(t, w - 8, h - 8); coin(g, w - tw - 21, h - 16, 9); } else { g.fillStyle = C.ink; const t = (q.k === 'bill' ? 'Pay ' : '') + q.price, tw = g.measureText(t).width; g.fillText(t, m + 11, h - 8); coin(g, m - tw / 2 - 5, h - 16, 10); } }
  g.restore(); if (who) { g.strokeStyle = who.c; g.lineWidth = 6; rr(g, 2, 2, w - 4, h - 4, 12); g.stroke(); } g.restore();
}
let board: { key: string; c: HTMLCanvasElement } | null = null;
/** every square, painted once at exactly the size it will be shown, so that the lettering stays sharp. Painted again when a deed changes */
export function town(g: G2, d: Deeds, owner: (i: number) => { name: string; c: string } | null) {
  let k = g.canvas.width / W; const t = (g as any).getTransform ? g.getTransform() : null; if (t) k = Math.sqrt(t.a * t.a + t.b * t.b); k = Math.max(0.1, Math.min(2, k));
  const who = SQUARES.map((_, i) => (d[i] ? owner(i) : null)), key = [k.toFixed(4), !!pic('S8_tinsel_square'), fontsIn(), JSON.stringify(d), who.map(w => (w ? w.name + w.c : '')).join()].join('|');
  if (!board || board.key !== key) {
    const c = board ? board.c : document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const b = c.getContext('2d')!; b.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); b.fillStyle = L(b, 0, 0, 0, H, '#1b1642', '#2c1f57'); b.fillRect(0, 0, W, H);
    const im = pic('S8_tinsel_square'), x = X0 + CW, y = Y0 + CH, w = 9 * CW, h = 5 * CH; b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip(); if (im) b.drawImage(im, 1175 - 990, y - 100, 1980, 949); else { b.fillStyle = glow(b, W / 2, H / 2, 60, 800, '#5c6fae', '#2b2a63', '#171338'); b.fillRect(x, y, w, h); } b.fillStyle = 'rgba(22,14,52,.18)'; b.fillRect(x, y, w, h); b.restore();
    SQUARES.forEach((_, i) => { const [a, r] = cell(i); square(b, i, X0 + a * CW, Y0 + r * CH, d, who[i]); }); board = { key, c };
  }
  g.drawImage(board.c, 0, 0, W, H);
}
/** the lettering arrives a moment after the page, and a board painted before that is painted again */
function fontsIn() { try { return document.fonts.check("20px 'Lilita One'") && document.fonts.check('800 20px Nunito'); } catch { return true; } }

/** a deed, 400 wide and 500 tall, with the rent that applies now picked out */
export function deed(g: G2, i: number, x: number, y: number, k: number, d: Deeds) {
  const q = SQUARES[i], st = q.g >= 0, u = st ? QUARTERS[q.g] : null, now = d[i] ? (st ? d[i].t : FARES.indexOf(rent(d, i))) : -1; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = 'rgba(8,4,30,.45)'; rr(g, 6, 12, 400, 500, 26); g.fill(); g.fillStyle = C.paper; rr(g, 0, 0, 400, 500, 26); g.fill();
  g.fillStyle = u ? u.c : '#514a86'; rr(g, 14, 14, 372, 118, 18); g.fill(); g.fillStyle = u ? u.ink : '#fff'; g.textAlign = 'center'; g.font = `44px ${DISP}`; const s = Math.min(44, (44 * 340) / g.measureText(q.name).width); g.font = `${s}px ${DISP}`; g.fillText(q.name, 200, 74, 344); g.font = `800 25px ${TEXT}`; g.fillText(u ? `${u.name} Quarter` : 'Sleigh stop', 200, 112);
  const rows: [string, number][] = u ? [['Rent', u.rent[0]], ['1 tree', u.rent[1]], ['2 trees', u.rent[2]], ['3 trees', u.rent[3]], ['Star', u.rent[4]]] : [['1 stop', FARES[1]], ['2 stops', FARES[2]], ['3 stops', FARES[3]], ['All 4', FARES[4]]];
  rows.forEach(([a, n], r) => { const yy = 172 + r * 50, on = u ? r === now : r + 1 === now; if (on) { g.fillStyle = '#ffe9a8'; rr(g, 20, yy - 32, 360, 46, 12); g.fill(); } g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 31px ${TEXT}`; g.fillText(a, 36, yy); g.textAlign = 'right'; g.font = `35px ${DISP}`; g.fillText(String(on && u ? rent(d, i) : n), 364, yy + 1); });
  g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; if (u) { g.fillText(`A tree costs ${treeCost(i)}`, 200, 424); } else wrap(g, 'Rent goes up with every stop you own', 200, 394, 320, 30, 2); g.fillStyle = C.ink; g.font = `42px ${DISP}`; const t = String(q.price), tw = g.measureText(t).width; g.fillText(t, 218, 475); coin(g, 218 - tw / 2 - 26, 460, 19); g.restore();
}

const store = new Map<string, HTMLCanvasElement>();
/** the start picture, softened, behind the lobby and the titles */
export function backdrop(): HTMLCanvasElement {
  const im = pic('S8_tinsel'); return once(store, im ? 'back' : 'bare', 480, 270, g => { if (im) { g.drawImage(im, 0, 0, 24, 14); g.imageSmoothingEnabled = true; const c = document.createElement('canvas'); c.width = 60; c.height = 34; const b = c.getContext('2d')!; b.drawImage(im, 0, 0, 60, 34); g.drawImage(c, 0, 0, 480, 270); } else { g.scale(0.25, 0.25); paintStart(g); } g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(29,20,64,.45)'; g.fillRect(0, 0, 480, 270); });
}
function paintStart(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, H, '#3a2c7a', '#b06bb0', '#ffc2a0'); g.fillRect(0, 0, W, H); P(g, `M0 760 Q500 640 1000 760 T1920 700 V1080 H0Z`, '#efeaff'); g.save(); g.translate(900, 800); g.scale(3, 3); QUARTERS.slice(0, 3).forEach((q, i) => houses(g, i * 100, 0, 96, q.c, i)); g.restore(); tree(g, 1560, 830, 480, true); g.save(); sleigh(g, 1350, 960, 4); g.restore();
}
export const SCENE: StartScene = {
  art: 'S8_tinsel', paint: paintStart, music: TUNES.theme, snow: true,
  how: [['Throw and buy', 'Land on a street nobody owns and it can be yours. Say no, and everyone bids for it in secret.'], ['Plant trees', 'With two streets of a colour you can plant a tree on each. With all three, go right up to a star. Rents shoot up.'], ['Trade', "Offer deeds and coins to anyone from your phone, even when it isn't your go."], ['Keep secrets', 'Your coins are on your phone, and so is the colour you wish for. Every street you own in it is worth 150 more at the end.'], ['Win', 'When time is up there is one last round. Coins, deeds, trees and wishes all count.']],
};
