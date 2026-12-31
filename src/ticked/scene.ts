// Ticked Off!'s pictures, painted in code and once each: the inside of a giant clock, the same place when it goes red, and Tock the stopwatch.
// A Leonardo picture takes over when it is in art/: I1_ticked for the start screen, I1_ticked_room and I1_ticked_red behind the game.
import { line as L, glow, round as B, oval as E, path as P, shade, type G2 } from '../party/brush';
import { ART, type StartScene } from '../party/start';
import { dots, low, put } from '../party/light';
import { rr, W, H } from '../party/stage';
import { TUNES } from './sound';
export const C = { bg: '#072a33', ink: '#0b1d26', cream: '#fff4da', gold: '#ffc83d', orange: '#ff8a2b', dim: '#a9cfd2', panel: '#0d3f4a', red: '#ff3347', good: '#27c077' };
/** the answers' colours. Each also has its letter, for anyone who can't tell them apart */
export const ANS = ['#3b93ff', '#ff9226', '#22b573', '#b06bff'];
export const DISP = "Bungee, 'Lilita One', Sniglet, system-ui, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const TAU = Math.PI * 2, dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const kept = new Map<string, HTMLCanvasElement>();
function keep(k: string, w: number, h: number, f: (g: G2) => void) { let c = kept.get(k); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); kept.set(k, c); } return c; }
export function repaint() { kept.clear(); }
const shots = new Map<string, HTMLImageElement | null>();
export function shot(id: string) { if (!shots.has(id)) { const f = ART.find(a => a.split('.')[0] === id); if (!f) shots.set(id, null); else { const im = new Image(); im.src = '../art/' + f; shots.set(id, im); } } const im = shots.get(id); return im && im.complete && im.naturalWidth ? im : null; }

/** a cog wheel */
function cog(g: G2, x: number, y: number, r: number, n: number, c: string, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); const shape = (d: number) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, s = TAU / n; for (const [k, q] of [[0, 1], [0.18, 1.13], [0.42, 1.13], [0.6, 1]] as const) g.lineTo(Math.cos(a + s * k) * (r * q + d), Math.sin(a + s * k) * (r * q + d)); } g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,.32)'; g.save(); g.translate(r * 0.05, r * 0.08); shape(0); g.fill(); g.restore(); shape(0); g.fillStyle = L(g, -r, -r, r, r, shade(c, 0.35), c, shade(c, -0.45)); g.fill(); g.strokeStyle = shade(c, -0.55); g.lineWidth = Math.max(2, r * 0.02); g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.strokeStyle = shade(c, 0.4); g.lineWidth = r * 0.02; g.stroke(); const holes = r > 120 ? 6 : 5;
  for (let i = 0; i < holes; i++) { const a = (i / holes) * TAU; g.beginPath(); g.arc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.17, 0, TAU); g.fillStyle = 'rgba(0,14,20,.62)'; g.fill(); g.strokeStyle = shade(c, 0.25); g.lineWidth = r * 0.015; g.stroke(); }
  B(g, 0, 0, r * 0.2, r * 0.2, shade(c, 0.2)); g.restore();
}
/** the works, seen from inside: far wheels in the dark, near ones catching the light, and a boarded floor */
function works(g: G2, red: boolean) {
  const far = red ? '#7a1a26' : '#14606b', mid = red ? '#b3283a' : '#8f6a2e', near = red ? '#ff6a4d' : '#e0a23a';
  g.fillStyle = L(g, 0, 0, 0, H, ...(red ? ['#4a0714', '#8a1020', '#30040c'] : ['#04202b', '#0c4d58', '#041a22'])); g.fillRect(0, 0, W, H);
  g.fillStyle = glow(g, 440, 560, 60, 1050, red ? 'rgba(255,120,60,.55)' : 'rgba(110,235,220,.34)', 'rgba(0,0,0,0)'); g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.5; for (const [x, y, r, n] of [[1500, 220, 300, 26], [1010, 90, 190, 18], [1130, 560, 260, 24], [1720, 730, 250, 22], [60, 250, 220, 20]]) cog(g, x, y, r, n, far, r); g.globalAlpha = 1;
  g.fillStyle = red ? 'rgba(70,4,14,.45)' : 'rgba(3,30,40,.45)'; g.fillRect(0, 0, W, H); // haze between far and near
  for (let i = 0; i < 7; i++) { const x = 190 + i * 260; g.fillStyle = red ? 'rgba(255,150,90,.05)' : 'rgba(255,226,150,.06)'; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 70, -10); g.lineTo(x - 140, H); g.lineTo(x - 420, H); g.fill(); } // light through the slats
  for (const [x, y, r, n, t] of [[1890, 70, 170, 16, 0.1], [1660, -40, 130, 14, 0.4], [-20, 960, 230, 20, 0.2], [215, 1075, 120, 13, 0.9]]) cog(g, x, y, r, n, mid, t); cog(g, 1905, 1040, 150, 15, near, 0.3); cog(g, 20, 20, 110, 13, near, 0.7);
  const r = dice(9); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,${red ? 170 : 235},${red ? 110 : 180},${0.1 + r() * 0.4})`; g.beginPath(); g.arc(r() * W, r() * H, 0.8 + r() * 2.2, 0, TAU); g.fill(); } // dust in the light
  g.fillStyle = L(g, 0, 700, 0, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,.45)'); g.fillRect(0, 700, W, 380);
}
const room = (red: boolean) => {
  const w = dots(W), h = dots(H), id = red ? 'I1_ticked_red' : 'I1_ticked_room', im = shot(id); if (!red && im) shot('I1_ticked_red'); // the red one is fetched before it is needed
  if (!im && shots.get(id)) return keep('wait' + red, 16, 9, g => { g.fillStyle = red ? '#4a0710' : '#0c4a4d'; g.fillRect(0, 0, 16, 9); }); // on its way: a plain colour, not the painted room for a moment
  return keep([id, w].join(), w, h, g => {
    if (!im) { g.scale(w / W, h / H); works(g, red); return; }
    g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); g.fillStyle = red ? 'rgba(30,0,6,.18)' : 'rgba(3,30,38,.34)'; g.fillRect(0, 0, w, h); // a little darker, so words read on it
  });
};
/** heat: 0 calm to 1 red */
export function backdrop(g: G2, heat: number, beat: number) {
  if (heat < 1) g.drawImage(room(false), 0, 0, W, H); if (heat > 0) { g.globalAlpha = Math.min(1, heat); g.drawImage(room(true), 0, 0, W, H); g.globalAlpha = 1; if (beat > 0.02 && !low()) { g.fillStyle = `rgba(255,60,40,${(beat * 0.16).toFixed(3)})`; g.fillRect(0, 0, W, H); } }
}
/** a sign the words go on. Kept, so the shadow costs nothing */
export function sign(g: G2, x: number, y: number, w: number, h: number, fill = C.panel, edge = C.gold, r = 26) {
  w = Math.round(w); h = Math.round(h); if (kept.size > 90) for (const k of Array.from(kept.keys())) if (k[0] === '#') kept.delete(k);
  const c = keep(['#', w, h, fill, edge, r].join(), w + 40, h + 44, q => { q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 14; q.shadowOffsetY = 8; q.fillStyle = edge; rr(q, 18, 14, w, h, r); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = L(q, 0, 14, 0, 14 + h, shade(fill, 0.16), fill, shade(fill, -0.25)); rr(q, 23, 19, w - 10, h - 10, Math.max(4, r - 5)); q.fill(); q.fillStyle = 'rgba(255,255,255,.12)'; rr(q, 30, 24, w - 24, Math.min(26, h * 0.22), Math.min(13, r - 6)); q.fill(); });
  g.drawImage(c, Math.round(x) - 18, Math.round(y) - 14);
}

// ---------- Tock ----------
export type Face = 'smug' | 'worry' | 'panic' | 'shock' | 'happy' | 'sly';
export interface Watch { /** seconds shown by the hand, and on the little screen */ secs: number; text: string; face: Face; /** how far the winder has turned */ crown?: number; red?: boolean; /** the dial is covered up */ cover?: number; /** where it looks, -1 left to 1 right */ look?: number; time: number; talk?: boolean }
const R0 = 400, CX = 500, CY = 760;
/** the case and the dial, without anything that moves */
const body = (red: boolean) => keep('body' + red, 1000, 1240, g => {
  const c = red ? '#e8503a' : '#e3a02f'; g.translate(CX, CY);
  // the ring on top, the two buttons at its shoulders and the neck
  g.strokeStyle = shade(c, -0.45); g.lineWidth = 40; g.beginPath(); g.arc(0, -R0 - 215, 82, 0, TAU); g.stroke(); g.strokeStyle = L(g, -80, -700, 80, -560, shade(c, 0.6), c, shade(c, -0.3)); g.lineWidth = 27; g.beginPath(); g.arc(0, -R0 - 215, 82, 0, TAU); g.stroke();
  [-1, 1].forEach(s => { g.save(); g.rotate(s * 0.62); g.fillStyle = L(g, -30, 0, 30, 0, shade(c, 0.4), c, shade(c, -0.5)); rr(g, -26, -R0 - 92, 52, 70, 10); g.fill(); g.fillStyle = L(g, -50, 0, 50, 0, '#ff8f7d', '#e0303f', '#7d0d1b'); rr(g, -46, -R0 - 122, 92, 44, 16); g.fill(); g.restore(); });
  g.fillStyle = L(g, -50, 0, 50, 0, shade(c, 0.5), c, shade(c, -0.5)); rr(g, -46, -R0 - 90, 92, 90, 12); g.fill();
  E(g, 14, 26, R0 + 40, R0 + 40, 'rgba(0,0,0,.28)');
  E(g, 0, 0, R0 + 42, R0 + 42, shade(c, -0.6)); E(g, 0, 0, R0 + 36, R0 + 36, L(g, -300, -340, 300, 340, shade(c, 0.75), c, shade(c, -0.4), shade(c, 0.25))); E(g, 0, 0, R0 + 6, R0 + 6, L(g, -300, -340, 300, 340, shade(c, -0.5), c, shade(c, 0.6))); E(g, 0, 0, R0 - 10, R0 - 10, shade(c, -0.6));
  const D = R0 - 16; E(g, 0, 0, D, D, glow(g, -90, -130, 30, D * 1.35, '#fffdf3', '#fff1d0', red ? '#ffb59a' : '#e9c98b'));
  // the last ten seconds
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, D - 6, -TAU / 4, -TAU / 4 + TAU / 6); g.closePath(); g.fillStyle = 'rgba(255,60,70,.24)'; g.fill(); g.beginPath(); g.arc(0, 0, D - 16, -TAU / 4, -TAU / 4 + TAU / 6); g.strokeStyle = C.red; g.lineWidth = 22; g.stroke();
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0; g.save(); g.rotate(a); g.fillStyle = i <= 10 ? '#b5121f' : C.ink; g.fillRect(big ? -5 : -2, -D + 8, big ? 10 : 4, big ? 36 : 22); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 46px ${DISP}`; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, n = i * 5 || 60; g.fillStyle = n <= 10 || n === 60 ? '#b5121f' : C.ink; g.fillText(String(n), Math.sin(a) * (D - 78), -Math.cos(a) * (D - 78) + 4); } g.textBaseline = 'alphabetic';
  // the little screen
  g.fillStyle = shade(c, -0.35); rr(g, -137, 126, 274, 122, 24); g.fill(); g.fillStyle = L(g, 0, 134, 0, 240, '#05141b', '#0d2c37'); rr(g, -128, 135, 256, 104, 17); g.fill();
});
const shine = () => keep('shine', 800, 800, g => { g.translate(400, 400); g.beginPath(); g.arc(0, 0, 372, Math.PI * 1.06, Math.PI * 1.52); g.arc(60, 70, 372, Math.PI * 1.48, Math.PI * 1.08, true); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(); });
const lid = () => keep('lid', 800, 800, g => { g.translate(400, 400); E(g, 0, 0, 384, 384, glow(g, -110, -150, 20, 520, '#c8344f', '#8a1530', '#3f0615')); for (let i = 0; i < 18; i++) { g.save(); g.rotate((i / 18) * TAU); g.fillStyle = i % 2 ? 'rgba(255,190,170,.10)' : 'rgba(0,0,0,.14)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-62, -384); g.lineTo(62, -384); g.fill(); g.restore(); } g.strokeStyle = C.gold; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 376, 0, TAU); g.stroke(); g.fillStyle = C.gold; g.textAlign = 'center'; g.font = `400 330px ${DISP}`; g.fillText('?', 0, 122); });
/** digits in cells of their own, so that they don't shuffle about */
function digits(g: G2, s: string, y: number, z: number, c: string) { g.fillStyle = c; g.font = `400 ${z}px ${DISP}`; g.textAlign = 'center'; const w = [...s].map(x => (x === '.' ? z * 0.34 : z * 0.74)), all = w.reduce((a, b) => a + b, 0); let x = -all / 2; [...s].forEach((q, i) => { g.fillText(q, x + w[i] / 2, y); x += w[i]; }); }
export function watch(g: G2, x: number, y: number, R: number, o: Watch) {
  const k = R / R0, red = !!o.red, t = o.time, look = o.look === undefined ? 0.5 : o.look; g.save(); g.translate(Math.round(x), Math.round(y));
  // the winder goes behind the neck
  g.save(); g.scale(k, k); const cw = 86, turn = o.crown || 0; g.fillStyle = L(g, -cw, 0, cw, 0, '#fff0b8', '#e8a92f', '#7d4d10'); rr(g, -cw, -R0 - 160, cw * 2, 82, 18); g.fill(); g.fillStyle = 'rgba(80,40,0,.55)'; for (let i = 0; i < 9; i++) { const a = ((i / 9 + turn) % 1) * Math.PI; g.fillRect(-Math.cos(a) * (cw - 8) - 3, -R0 - 156, 6, 74); } g.restore();
  put(g, body(red), -CX * k, -CY * k, 1000 * k, 1240 * k); g.scale(k, k);
  if (!o.cover || o.cover < 1) {
    const a = (o.secs / 60) * TAU; g.save(); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(-9, 70); g.lineTo(-3, -298); g.lineTo(9, -298); g.lineTo(17, 70); g.fill(); g.fillStyle = red ? '#c3101f' : '#d9332f'; g.beginPath(); g.moveTo(-14, 76); g.lineTo(-5, -300); g.lineTo(0, -326); g.lineTo(5, -300); g.lineTo(14, 76); g.fill(); E(g, 0, 76, 25, 25, red ? '#c3101f' : '#d9332f'); g.restore();
    // the face, with the hub for a nose
    const f = o.face, wide = f === 'panic' || f === 'shock' ? 1.24 : f === 'sly' ? 0.8 : 1, blink = f !== 'shock' && t % 4.1 < 0.12, ey = -112, lx = f === 'panic' ? Math.sin(t * 23) * 0.6 : look;
    [-1, 1].forEach(s => { const X = s * 86; if (blink || f === 'happy') { P(g, f === 'happy' ? `M${X - 44} ${ey + 14} Q${X} ${ey - 46} ${X + 44} ${ey + 14}` : `M${X - 42} ${ey} Q${X} ${ey + 20} ${X + 42} ${ey}`, '', C.ink, 13); } else { E(g, X, ey, 54 * wide, 62 * wide, C.ink); E(g, X, ey, 46 * wide, 54 * wide, '#ffffff'); const pr = f === 'panic' || f === 'shock' ? 15 : 25; E(g, X + lx * 20, ey + (f === 'worry' ? 12 : 4), pr, pr * 1.15, C.ink); E(g, X + lx * 20 - pr * 0.35, ey - pr * 0.35 + 4, pr * 0.32, pr * 0.32, '#fff'); }
      const by = ey - 74 * wide, tilt = f === 'smug' ? (s > 0 ? -20 : 8) : f === 'sly' ? 24 : f === 'worry' ? -20 : f === 'panic' ? -28 : -4; P(g, `M${X - s * 50} ${by + tilt} Q${X} ${by - 14} ${X + s * 54} ${by - (f === 'sly' ? 14 : f === 'smug' ? 0 : -tilt * 0.6)}`, '', C.ink, 17); });
    B(g, 0, 0, 34, 34, red ? '#ff5a3c' : '#f0a82a');
    const my = 82, open = o.talk ? 10 + Math.abs(Math.sin(t * 13)) * 26 : 0;
    if (open || f === 'panic' || f === 'shock') { const mw = f === 'shock' ? 30 : f === 'panic' ? 58 + Math.sin(t * 19) * 8 : 46, mh = open || (f === 'shock' ? 34 : 24); E(g, 0, my + 8, mw, mh, '#5c0f1b'); E(g, 0, my + 8 + mh * 0.45, mw * 0.6, mh * 0.4, '#ff7b7b'); if (f === 'panic' && !open) { g.fillStyle = '#fff'; g.fillRect(-mw * 0.75, my - 9, mw * 1.5, 10); } }
    else P(g, f === 'smug' ? `M-50 ${my + 2} Q10 ${my + 34} 62 ${my - 16}` : f === 'sly' ? `M-56 ${my - 4} Q0 ${my + 40} 56 ${my - 4}` : f === 'worry' ? `M-46 ${my + 18} Q0 ${my - 14} 46 ${my + 18}` : `M-60 ${my - 10} Q0 ${my + 58} 60 ${my - 10}`, '', C.ink, 13);
    if (f === 'panic' || f === 'worry') { const d = (t * 0.8) % 1; g.globalAlpha = 1 - d; P(g, `M${-196} ${-190 + d * 90} q22 34 0 46 q-22 -12 0 -46Z`, '#59b8ff'); g.globalAlpha = 1; }
  }
  if (o.cover) { const q = Math.min(1, o.cover); g.save(); g.scale(q, q); put(g, lid(), -400, -400, 800, 800); g.restore(); if (q >= 1) { g.fillStyle = L(g, 0, 134, 0, 240, '#05141b', '#0d2c37'); rr(g, -128, 135, 256, 104, 17); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 7; g.stroke(); } }
  digits(g, o.text, 219, 88, red ? '#ff6a5c' : '#6ff3d8'); if (!low()) put(g, shine(), -400, -400, 800, 800); g.restore();
}

export const SCENE: StartScene = {
  art: 'I1_ticked', music: TUNES.theme,
  paint(g) { works(g, false); g.fillStyle = glow(g, 1330, 600, 100, 760, 'rgba(255,200,90,.5)', 'rgba(255,170,60,0)'); g.fillRect(0, 0, W, H); cog(g, 860, 930, 130, 14, '#c98a30', 0.2); cog(g, 1790, 330, 120, 13, '#c98a30', 0.5); watch(g, 1310, 640, 385, { secs: 7, text: '07.0', face: 'smug', time: 1, look: -0.7 }); },
  how: [['Quick is best', 'Everybody answers at once on their phones. Right is worth 100 points, and up to 100 more for being quick.'], ['Dead on', 'Each round starts with a watch you can\'t see. Stop it on the second. The nearest wins a free five seconds.'], ['The last ten seconds', 'Tock turns red. Now you can put time back: get one right, wind the watch up together, or buy five seconds for 100 points.'], ['Know when to stop', 'More time helps whoever is behind. If you are winning, let it run out!']],
};
