// Gingerbread Getaway's pictures, all painted here: the snowy hill by moonlight, the house at the end of it, the runners and
// the four chasers. The start screen is Attila's Leonardo picture, art/S9_getaway;
// what paint() draws stands in if that file is missing. The colours here follow it: dusk, a low sun, lilac snow.
import { rr, type G2 } from '../party/stage';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';

export const COLOURS = ['#ff6f61', '#5cc8ff', '#ffd047', '#8fe07a', '#ff9ed2', '#c5a8ff', '#ffa14a', '#6fe3cf'];
const at = (i: number, k: number) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const oval = (g: G2, x: number, y: number, a: number, b = a, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
const poly = (g: G2, ...p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const line = (g: G2, w: number, c: string, ...p: number[]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter'; };
const curve = (g: G2, w: number, c: string, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); g.lineCap = 'butt'; };

// ---------- the runners ----------
/** where each badge is worn on a figure 100 tall, feet at 0: x, y, size */
const WORN: [string, number, number, number][] = [['🎩', 2, -108, 34], ['🧣', 4, -48, 34], ['👑', 1, -104, 30], ['🎀', 14, -99, 26], ['🦺', 0, -40, 34], ['🥽', 2, -80, 40], ['🌸', 15, -98, 22], ['🎧', 0, -84, 50]];
/** a gingerbread runner, h tall, feet at x, y. run: 0 standing, 1 running flat out */
export function runner(g: G2, icon: number, c: string, x: number, y: number, h: number, t: number, run = 1, sad = false) {
  const k = h / 100, s = Math.sin(t / 85) * run; g.save(); g.translate(x, y - Math.abs(Math.cos(t / 85)) * 7 * run * k); g.scale(k, k); g.rotate(0.1 * run);
  const limbs = (w: number, col: string) => { line(g, w, col, -5, -34, -8 - 15 * s, -9); line(g, w, col, 5, -34, 8 + 15 * s, -9); line(g, w, col, -9, -55, -28 - 5 * run, -48 + 13 * s - 6 * run); line(g, w, col, 9, -55, 28 + 5 * run, -48 - 13 * s - 6 * run); };
  const body = (o: number, col: string) => { g.fillStyle = col; oval(g, 0, -43, 17 + o, 21 + o); oval(g, 0, -79, 21 + o, 20 + o); };
  limbs(21, '#5d2c0e'); body(3, '#5d2c0e'); limbs(15, '#c9782f'); body(0, '#c9782f'); g.fillStyle = 'rgba(255,214,150,.35)'; oval(g, -7, -87, 8, 6, -0.6);
  // icing
  line(g, 2.6, '#fff', -34 - 4 * run, -52 + 13 * s - 6 * run, -30 - 5 * run, -43 + 13 * s - 6 * run); line(g, 2.6, '#fff', 34 + 4 * run, -52 - 13 * s - 6 * run, 30 + 5 * run, -43 - 13 * s - 6 * run);
  line(g, 2.6, '#fff', -15 - 15 * s, -13, -2 - 15 * s, -13); line(g, 2.6, '#fff', 2 + 15 * s, -13, 15 + 15 * s, -13);
  g.fillStyle = '#fff'; oval(g, -6, -82, 4.6, 5.4); oval(g, 9, -82, 4.6, 5.4); g.fillStyle = '#2a1206'; oval(g, -5, -81.5, 2.4, 3); oval(g, 10, -81.5, 2.4, 3);
  if (sad) curve(g, 2.6, '#fff', -4, -67, 2, -73, 9, -67); else curve(g, 2.6, '#fff', -6, -72, 2, -63, 11, -72); g.fillStyle = 'rgba(255,120,110,.6)'; oval(g, -13, -74, 4, 3); oval(g, 15, -74, 4, 3);
  g.fillStyle = c; oval(g, 0, -52, 4.4); oval(g, 0, -40, 4.4); oval(g, 0, -28, 4.4);
  const [e, ex, ey, es] = WORN[icon % WORN.length]; emoji(g, e, ex, ey, es); g.restore();
}
export function emoji(g: G2, e: string, x: number, y: number, s: number) { const f = g.font, a = g.textAlign, c = g.fillStyle; g.fillStyle = '#000'; g.font = `${s}px sans-serif`; g.textAlign = 'center'; g.fillText(e, x, y + s * 0.36); g.font = f; g.textAlign = a; g.fillStyle = c; }
/** just the face, on a disc of the player's colour */
export function head(g: G2, icon: number, c: string, x: number, y: number, r: number) { g.save(); g.fillStyle = c; oval(g, x, y, r); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); runner(g, icon, c, x - r * 0.05, y + r * 2.75, r * 3.4, 0, 0); g.restore(); }

// ---------- the chasers: feet at x, y; facing right ----------
export function chaser(g: G2, face: number, x: number, y: number, h: number, t: number, run = 1, happy = 0) {
  const k = h / 300, s = Math.sin(t / 110) * run, b = Math.abs(Math.cos(t / 110)) * 10 * run; g.save(); g.translate(x, y - b * k); g.scale(k, k); g.rotate(0.07 * run); [fox, count, granny, yeti, giant][face % 5](g, s, t, happy); g.restore();
}
/** two legs in boots, behind everything else */
function legs(g: G2, s: number, c: string, boot: string, w = 26) { for (const d of [-1, 1]) { const fx = d * 26 + d * 32 * s; line(g, w, c, d * 18, -78, fx * 0.8, -40, fx, -14); g.fillStyle = boot; oval(g, fx + 9, -10, 26, 13); } }
function eyes(g: G2, x: number, y: number, gap: number, r: number, c: string) { g.fillStyle = '#fff'; oval(g, x, y, r, r * 1.15); oval(g, x + gap, y, r, r * 1.15); g.fillStyle = c; oval(g, x + r * 0.35, y + 1, r * 0.5, r * 0.62); oval(g, x + gap + r * 0.35, y + 1, r * 0.5, r * 0.62); g.fillStyle = '#fff'; oval(g, x + r * 0.5, y - r * 0.2, r * 0.18); oval(g, x + gap + r * 0.5, y - r * 0.2, r * 0.18); }
function fox(g: G2, s: number, t: number, happy: number) {
  const w = Math.sin(t / 200) * 14;
  g.fillStyle = '#d9661f'; g.beginPath(); g.moveTo(-40, -90); g.bezierCurveTo(-130, -40, -190, -120 + w, -176, -200 + w); g.bezierCurveTo(-140, -210 + w, -90, -170, -30, -120); g.fill(); g.fillStyle = '#fff3e2'; g.beginPath(); g.moveTo(-176, -200 + w); g.quadraticCurveTo(-186, -150 + w, -160, -130 + w); g.quadraticCurveTo(-140, -160 + w, -136, -196 + w); g.fill();
  legs(g, s, '#b4501a', '#3b1420'); g.fillStyle = '#7d1836'; g.beginPath(); g.moveTo(-34, -186); g.lineTo(36, -186); g.quadraticCurveTo(66, -110, 62 + 8 * s, -62); g.quadraticCurveTo(0, -44, -70 + 8 * s, -62); g.quadraticCurveTo(-60, -120, -34, -186); g.fill();
  g.fillStyle = '#fff3e2'; for (let i = 0; i < 8; i++) oval(g, -64 + i * 17.5 + 8 * s, -60 + (i % 7 ? 6 : 0), 12, 10); g.fillStyle = '#ffcf5a'; [-150, -124, -98].forEach(y => oval(g, 10, y, 6)); line(g, 24, '#96224a', -18, -164, 30, -138 - 10 * s, 88, -150 + 16 * s); g.fillStyle = '#3b1420'; oval(g, 96, -152 + 16 * s, 17, 14);
  g.fillStyle = '#d9661f'; poly(g, -46, -262, -34, -322, 0, -276); poly(g, 6, -276, 34, -326, 50, -264); g.fillStyle = '#3b1420'; poly(g, -38, -300, -34, -322, -20, -302); poly(g, 24, -306, 34, -326, 40, -300);
  g.fillStyle = '#ee7d2d'; oval(g, 2, -236, 56, 48); g.beginPath(); g.moveTo(24, -262); g.quadraticCurveTo(90, -238, 118, -216); g.quadraticCurveTo(112, -196, 60, -194); g.lineTo(0, -194); g.fill(); g.fillStyle = '#fff3e2'; g.beginPath(); g.moveTo(112, -210); g.quadraticCurveTo(60, -222, 6, -204); g.quadraticCurveTo(10, -184, 50, -188); g.quadraticCurveTo(100, -188, 112, -210); g.fill();
  g.fillStyle = '#2a1206'; oval(g, 116, -217, 11, 9); curve(g, 4, '#2a1206', 104, -203, 74, -190 + happy * 8, 48, -202); eyes(g, 6, -244, 38, 12, '#2f6b3a'); line(g, 5, '#2a1206', -10, -264, 16, -258); line(g, 5, '#2a1206', 38, -260, 58, -266); g.strokeStyle = '#ffcf5a'; g.lineWidth = 4; g.beginPath(); g.arc(46, -243, 18, 0, 7); g.stroke();
  g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) oval(g, -26 + i * 12, -182 + Math.sin(i * 0.63) * 9, 6); g.fillStyle = '#ffcf5a'; poly(g, -26, -278, -30, -304, -14, -290, -2, -314, 10, -290, 26, -304, 22, -278); g.fillStyle = '#ff5f74'; oval(g, -2, -288, 5);
}
function count(g: G2, s: number, t: number, happy: number) {
  const f = 14 * Math.sin(t / 160); g.fillStyle = '#22143d'; g.beginPath(); g.moveTo(-20, -200); g.quadraticCurveTo(-120, -150, -150 - f, -54 + f); g.quadraticCurveTo(-120, -66, -104, -40); g.quadraticCurveTo(-82, -62, -58, -34); g.quadraticCurveTo(-34, -60, 0, -44); g.lineTo(40, -190); g.fill(); g.fillStyle = '#a51d3f'; g.beginPath(); g.moveTo(-6, -190); g.quadraticCurveTo(-60, -140, -76, -62); g.lineTo(-12, -56); g.lineTo(26, -186); g.fill();
  legs(g, s, '#2c2140', '#120a1f'); g.fillStyle = '#352858'; rr(g, -36, -186, 76, 120, 24); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-14, -186); g.lineTo(38, -186); g.quadraticCurveTo(44, -130, 14, -112); g.quadraticCurveTo(-14, -130, -14, -186); g.fill(); emoji(g, '🍪', 14, -148, 24);
  line(g, 24, '#352858', -14, -166, 40, -134 - 12 * s, 90, -168 + 14 * s); g.fillStyle = '#d9d2ea'; oval(g, 98, -172 + 14 * s, 15); line(g, 8, '#d9d2ea', 100, -174 + 14 * s, 118, -190 + 14 * s); line(g, 8, '#d9d2ea', 104, -168 + 14 * s, 124, -172 + 14 * s);
  g.fillStyle = '#22143d'; poly(g, -56, -170, -74, -246, -8, -190); poly(g, 60, -170, 84, -240, 24, -190); g.fillStyle = '#a51d3f'; poly(g, -48, -178, -60, -226, -12, -192); poly(g, 54, -178, 70, -222, 26, -192);
  g.fillStyle = '#cfc6e4'; poly(g, -46, -246, -80, -286, -30, -272); poly(g, 48, -246, 82, -286, 34, -272); g.fillStyle = '#e4deF2'.toLowerCase(); oval(g, 2, -240, 50, 56); g.fillStyle = '#1b1130'; g.beginPath(); g.moveTo(-50, -244); g.quadraticCurveTo(-46, -306, 2, -304); g.quadraticCurveTo(50, -306, 54, -244); g.quadraticCurveTo(40, -276, 8, -254); g.quadraticCurveTo(-26, -276, -50, -244); g.fill();
  eyes(g, -8, -236, 34, 11, '#a51d3f'); line(g, 5, '#1b1130', -22, -254, -2, -248); line(g, 5, '#1b1130', 18, -248, 40, -254); curve(g, 4, '#1b1130', -14, -208, 12, -194 + happy * 8, 38, -210); g.fillStyle = '#fff'; poly(g, -4, -205, 6, -202, 0, -188); poly(g, 20, -202, 30, -206, 26, -188); g.fillStyle = '#c98a4a'; [[-14, -196], [4, -184], [36, -198], [16, -180]].forEach(([a, b]) => oval(g, a, b, 3)); g.fillStyle = 'rgba(200,90,140,.35)'; oval(g, -26, -218, 9, 6); oval(g, 44, -218, 9, 6);
}
function granny(g: G2, s: number, t: number, happy: number) {
  legs(g, s, '#f3e6d0', '#20202c', 22); g.fillStyle = '#2b5fa8'; g.beginPath(); g.moveTo(-42, -120); g.lineTo(46, -120); g.lineTo(76 + 8 * s, -54); g.quadraticCurveTo(0, -36, -72 + 8 * s, -54); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) oval(g, -64 + i * 18.5 + 8 * s, -52 + (i % 7 ? 6 : 0), 10, 7);
  g.fillStyle = '#c3263d'; rr(g, -44, -192, 92, 88, 22); g.fill(); g.fillStyle = '#ffcf5a'; rr(g, -44, -122, 92, 14, 5); g.fill(); [-178, -158, -138].forEach(y => { line(g, 5, '#ffcf5a', -24, y, 28, y); g.fillStyle = '#ffe49a'; oval(g, 2, y, 6); }); g.fillStyle = '#ffcf5a'; oval(g, -40, -184, 18, 10); oval(g, 44, -184, 18, 10);
  const a = -0.5 + 0.35 * Math.sin(t / 110); line(g, 24, '#c3263d', 40, -176, 74, -190, 84, -224); g.save(); g.translate(86, -236); g.rotate(a); g.fillStyle = '#d99a56'; rr(g, -13, -84, 26, 74, 10); g.fill(); g.fillStyle = '#9b5c25'; rr(g, -6, -104, 12, 22, 6); g.fill(); rr(g, -6, -12, 12, 26, 6); g.fill(); g.restore(); g.fillStyle = '#f0c9a0'; oval(g, 86, -234, 15); line(g, 24, '#c3263d', -38, -172, -66, -138 + 12 * s);
  g.fillStyle = '#dfe3ee'; oval(g, 0, -262, 56, 46); oval(g, -20, -316, 26, 22); g.fillStyle = '#f0c9a0'; rr(g, -40, -272, 84, 56, 24); g.fill(); const jaw = 8 + 7 * Math.abs(Math.sin(t / 130)) + happy * 6; g.fillStyle = '#7a1626'; rr(g, -26, -226, 60, jaw + 14, 6); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.fillRect(-23 + i * 11.4, -226, 9.4, 9); } g.fillStyle = '#e9bd90'; rr(g, -30, -218 + jaw, 68, 26, 8); g.fill(); line(g, 3, '#8f5b33', -30, -214 + jaw, -30, -194 + jaw); line(g, 3, '#8f5b33', 38, -214 + jaw, 38, -194 + jaw);
  eyes(g, -8, -250, 34, 9, '#2b5fa8'); g.strokeStyle = '#20202c'; g.lineWidth = 4; [-6, 28].forEach(x => { g.beginPath(); g.arc(x, -249, 15, 0, 7); g.stroke(); }); line(g, 4, '#20202c', 9, -250, 13, -250); g.fillStyle = 'rgba(230,70,80,.55)'; oval(g, -27, -232, 10); oval(g, 42, -232, 8, 10); g.fillStyle = '#dfe3ee'; g.beginPath(); g.moveTo(-44, -254); g.quadraticCurveTo(-30, -296, 4, -280); g.quadraticCurveTo(40, -296, 48, -254); g.quadraticCurveTo(28, -276, 4, -268); g.quadraticCurveTo(-24, -276, -44, -254); g.fill(); line(g, 4, '#c3263d', -52, -330, 14, -300); line(g, 4, '#ffcf5a', -46, -296, 8, -334);
}
function yeti(g: G2, s: number, t: number, happy: number) {
  legs(g, s, '#dcebf7', '#5b86ad', 36); const fur = (x: number, y: number, a: number, b: number, c: string, n = 26) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const q = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 1.09 : 0.98; g.lineTo(x + Math.cos(q) * a * r, y + Math.sin(q) * b * r); } g.fill(); };
  line(g, 40, '#c4dcef', -50, -170, -92, -124 + 16 * s); fur(0, -150, 80, 96, '#dcebf7'); fur(6, -132, 46, 56, '#f5fbff', 18); line(g, 38, '#dcebf7', 48, -176, 88, -160 - 8 * s, 116, -186 + 12 * s); g.fillStyle = '#5b86ad'; oval(g, 122, -190 + 12 * s, 18); fur(4, -248, 66, 58, '#dcebf7'); g.fillStyle = '#7fb2da'; oval(g, 14, -240, 46, 38); g.fillStyle = '#9cc8ea'; oval(g, 18, -222, 32, 18);
  eyes(g, 0, -250, 36, 12, '#1d3c5c'); g.strokeStyle = '#ffcf5a'; g.lineWidth = 5; g.beginPath(); g.arc(38, -249, 19, 0, 7); g.stroke(); curve(g, 3, '#ffcf5a', 56, -242, 76, -200, 52, -170); g.fillStyle = '#1d3c5c'; oval(g, 24, -230, 9, 6); curve(g, 4, '#1d3c5c', -2, -214, 20, -204 + happy * 10, 44, -216); g.fillStyle = '#fff'; poly(g, 4, -211, 14, -208, 9, -198); poly(g, 28, -208, 38, -212, 34, -199); line(g, 8, '#f5fbff', -14, -272, 12, -266); line(g, 8, '#f5fbff', 28, -268, 52, -276);
  g.fillStyle = '#c3263d'; poly(g, 6, -182, -28, -198, -28, -164); poly(g, 6, -182, 40, -198, 40, -164); g.fillStyle = '#8c1730'; oval(g, 6, -181, 9); g.fillStyle = '#1b2440'; rr(g, -36, -312, 78, 24, 8); g.fill(); poly(g, -66, -316, 4, -344, 74, -316, 4, -290); line(g, 4, '#ffcf5a', 4, -317, 58, -306, 62, -280 + 4 * Math.sin(t / 140)); g.fillStyle = '#ffcf5a'; oval(g, 62, -274 + 4 * Math.sin(t / 140), 7, 11);
}
/** the one in the start picture: a gingerbread giant who stayed in the oven too long */
function giant(g: G2, s: number, t: number, happy: number) {
  const D = '#3d1d12', B = '#54291a', ice = '#f4eee6', a = 14 * s; line(g, 50, D, -58, -196, -112, -150 + a, -104, -88 + a); for (const d of [-1, 1]) { const fx = d * 34 + d * 30 * s; line(g, 50, d < 0 ? D : B, d * 26, -92, fx, -26); line(g, 6, ice, fx - 24, -44, fx - 10, -38, fx + 6, -46, fx + 24, -40); }
  g.fillStyle = B; g.beginPath(); g.moveTo(-92, -206); g.quadraticCurveTo(0, -250, 96, -206); g.quadraticCurveTo(84, -120, 50, -78); g.lineTo(-48, -78); g.quadraticCurveTo(-82, -120, -92, -206); g.fill(); line(g, 52, B, 66, -196, 120, -164 - a, 134, -116 - a); g.fillStyle = B; oval(g, 136, -106 - a, 32, 28); oval(g, -104, -76 + a, 30, 27); for (let i = 0; i < 3; i++) line(g, 13, B, 128 + i * 14, -100 - a, 140 + i * 16, -70 - a + Math.abs(i - 1) * 8);
  line(g, 6, ice, 100, -152 - a, 118, -144 - a, 132, -154 - a, 154, -148 - a); line(g, 6, ice, -128, -122 + a, -112, -114 + a, -98, -124 + a, -80, -116 + a); line(g, 7, ice, -80, -214, -62, -192, -44, -210, -24, -186, 0, -208, 24, -186, 46, -210, 64, -192, 82, -214); g.fillStyle = '#d42f45'; [-160, -130, -102].forEach(y => oval(g, 4, y, 9));
  g.fillStyle = B; oval(g, 10, -256, 50, 48); g.fillStyle = ice; g.beginPath(); g.moveTo(-38, -266); g.quadraticCurveTo(-34, -312, 12, -310); g.quadraticCurveTo(58, -310, 60, -264); g.quadraticCurveTo(52, -284, 44, -268); g.quadraticCurveTo(34, -290, 22, -274); g.quadraticCurveTo(8, -292, -4, -272); g.quadraticCurveTo(-20, -288, -38, -266); g.fill();
  for (const x of [-4, 32]) { const q = g.createRadialGradient(x, -250, 2, x, -250, 30); q.addColorStop(0, 'rgba(255,70,50,.95)'); q.addColorStop(1, 'rgba(255,50,40,0)'); g.fillStyle = q; oval(g, x, -250, 30); g.fillStyle = '#ffd9a0'; poly(g, x - 12, -256, x + 12, -250, x + 8, -242, x - 9, -243); } line(g, 7, D, -20, -264, 4, -256); line(g, 7, D, 26, -256, 50, -264);
  g.fillStyle = '#1c0b06'; g.beginPath(); g.moveTo(-14, -228); g.quadraticCurveTo(14, -236, 42, -228); g.quadraticCurveTo(38, -204 + happy * 8, 14, -204 + happy * 8); g.quadraticCurveTo(-10, -204 + happy * 8, -14, -228); g.fill(); g.fillStyle = ice; for (let i = 0; i < 5; i++) poly(g, -9 + i * 10, -230, 0 + i * 10, -230, -4 + i * 10, -219);
}
/** the chaser's face on a disc */
export function mug(g: G2, face: number, c: string, x: number, y: number, r: number) { g.save(); g.fillStyle = c; oval(g, x, y, r); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); chaser(g, face, x - r * 0.12, y + r * 3.15, r * 3.9, 0, 0); g.restore(); }

// ---------- the place ----------
/** home: its door is at x, y (bottom middle) */
export function house(g: G2, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); const q = g.createRadialGradient(0, -60, 10, 0, -60, 260); q.addColorStop(0, 'rgba(255,196,90,.55)'); q.addColorStop(1, 'rgba(255,196,90,0)'); g.fillStyle = q; g.fillRect(-260, -320, 520, 520);
  g.fillStyle = '#7a3c14'; g.fillRect(-112, -156, 224, 156); g.fillStyle = '#b5682a'; g.fillRect(-106, -156, 212, 152); g.fillStyle = '#a45a20'; for (let i = 0; i < 5; i++) g.fillRect(-106, -130 + i * 28, 212, 3);
  g.fillStyle = '#7a3c14'; g.fillRect(52, -286, 34, 80); g.fillStyle = '#fff'; rr(g, 46, -296, 46, 18, 9); g.fill(); g.fillStyle = '#9c5220'; poly(g, -146, -140, 0, -280, 146, -140); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-154, -136); g.lineTo(0, -288); g.lineTo(154, -136); for (let i = 0; i < 9; i++) g.quadraticCurveTo(154 - i * 34 - 17, -112 - 0, 154 - (i + 1) * 34, -142 - 0); g.closePath(); g.fill(); g.fillStyle = '#9c5220'; poly(g, -106, -150, 0, -252, 106, -150);
  ['#ff6f61', '#ffd047', '#8fe07a', '#5cc8ff', '#ff9ed2', '#ffd047', '#ff6f61'].forEach((c, i) => { g.fillStyle = c; oval(g, -84 + i * 28, -158 - (84 - Math.abs(-84 + i * 28)) * 0.86, 9); }); g.fillStyle = '#ffe28a'; oval(g, 0, -196, 20); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(0, -196, 20, 0, 7); g.moveTo(-20, -196); g.lineTo(20, -196); g.moveTo(0, -216); g.lineTo(0, -176); g.stroke();
  for (const d of [-1, 1]) { g.fillStyle = '#ffe28a'; rr(g, d * 72 - 22, -112, 44, 48, 8); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; rr(g, d * 72 - 22, -112, 44, 48, 8); g.stroke(); line(g, 4, '#fff', d * 72, -110, d * 72, -66); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-36, 0); g.lineTo(-36, -70); g.arc(0, -70, 36, Math.PI, 0); g.lineTo(36, 0); g.fill(); g.fillStyle = '#ffcf5a'; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-28, -70); g.arc(0, -70, 28, Math.PI, 0); g.lineTo(28, 0); g.fill();
  for (const d of [-1, 1]) cane(g, d * 122, 0, 96, d); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 4, 150, 14, 0, 0, 7); g.fill(); g.restore();
}
export function cane(g: G2, x: number, y: number, h: number, d = 1) {
  const w = h * 0.13, path = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.72); g.arc(x + d * h * 0.17, y - h * 0.72, h * 0.17, d > 0 ? Math.PI : 0, d > 0 ? 0 : Math.PI, d < 0); g.stroke(); };
  g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = w; path(); g.lineCap = 'butt'; g.strokeStyle = '#e23b4c'; g.lineWidth = w; g.setLineDash([w * 0.9, w * 1.1]); path(); g.setLineDash([]);
}
/** the biscuit tin, with whoever has been caught looking out */
export function tin(g: G2, x: number, y: number, w: number, who: { icon: number; c: string }[]) {
  const h = w * 0.5; g.fillStyle = '#5f1024'; oval(g, x, y - h, w / 2, w * 0.1); who.forEach((p, i) => { const n = who.length, px = x + (n > 1 ? (i / (n - 1) - 0.5) * w * 0.72 : 0), s = Math.min(w * 0.5, (w * 1.7) / n + 20); runner(g, p.icon, p.c, px, y - h + s * 0.52, s, 0, 0, true); });
  g.fillStyle = '#b3203b'; g.beginPath(); g.moveTo(x - w / 2, y - h); g.ellipse(x, y - h, w / 2, w * 0.1, 0, Math.PI, 0, true); g.lineTo(x + w / 2, y); g.ellipse(x, y, w / 2, w * 0.1, 0, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#ffcf5a'; for (let i = 0; i < 7; i++) { const a = -1 + i / 3; oval(g, x + a * w * 0.42, y - h * 0.45 + (1 - a * a) * w * 0.08, w * 0.035); } g.strokeStyle = '#ffcf5a'; g.lineWidth = w * 0.025; g.beginPath(); g.ellipse(x, y - h, w / 2, w * 0.1, 0, Math.PI, 0, true); g.stroke();
}
function land(g: G2, moonX: number, trees = true, sky = 760) {
  const q = g.createLinearGradient(0, 0, 0, sky); q.addColorStop(0, '#1c2750'); q.addColorStop(0.6, '#6d5a90'); q.addColorStop(1, '#f5ad7c'); g.fillStyle = q; g.fillRect(0, 0, 1920, 1080);
  g.fillStyle = '#fff'; for (let i = 0; i < 170; i++) { g.globalAlpha = 0.25 + at(i, 3) * 0.7; oval(g, at(i, 1) * 1920, at(i, 2) * 560, 0.8 + at(i, 4) * 2.2); } g.globalAlpha = 1;
  const m = g.createRadialGradient(moonX, 230, 60, moonX, 230, 560); m.addColorStop(0, 'rgba(255,225,190,.5)'); m.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = m; g.fillRect(0, 0, 1920, 900); g.fillStyle = '#fff4d2'; oval(g, moonX, 230, 118); g.fillStyle = 'rgba(214,186,130,.35)'; oval(g, moonX - 36, 205, 26); oval(g, moonX + 40, 262, 18); oval(g, moonX + 18, 180, 12);
  const hill = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 1080); g.lineTo(0, p[0]); for (let i = 1; i < p.length; i++) { const x0 = ((i - 1) / (p.length - 1)) * 1920, x1 = (i / (p.length - 1)) * 1920; g.bezierCurveTo((x0 + x1) / 2, p[i - 1], (x0 + x1) / 2, p[i], x1, p[i]); } g.lineTo(1920, 1080); g.fill(); };
  const tree = (x: number, y: number, h: number, c: string) => { for (let k = 0; k < 3; k++) { const w = h * (0.2 + k * 0.1), ty = y - h + k * h * 0.26; g.fillStyle = c; poly(g, x, ty, x - w, ty + h * 0.42, x + w, ty + h * 0.42); g.fillStyle = 'rgba(240,250,255,.85)'; poly(g, x, ty, x - w * 0.55, ty + h * 0.23, x - w * 0.1, ty + h * 0.17, x + w * 0.25, ty + h * 0.25, x + w * 0.5, ty + h * 0.2); } };
  hill('#6c6ea6', 560, 470, 600, 500, 590, 520); if (trees) for (let i = 0; i < 34; i++) tree(at(i, 7) * 1920, 600 + at(i, 8) * 40, 70 + at(i, 9) * 60, '#33396b'); hill('#a9aedb', 660, 610, 680, 640, 690, 640);
  if (trees) for (let i = 0; i < 9; i++) tree(60 + i * 225 + at(i, 5) * 90, 760, 150 + at(i, 6) * 90, '#2a3060'); return { hill, tree };
}
function paint(g: G2) {
  const { hill } = land(g, 1130); hill('#cdd1f0', 860, 800, 790, 730, 700, 720); hill('#f1f3fd', 1000, 980, 930, 860, 800, 790); house(g, 1700, 812, 1.12);
  // the trail, and everyone on it
  g.strokeStyle = 'rgba(120,180,200,.5)'; g.lineWidth = 7; g.setLineDash([16, 20]); g.beginPath(); g.moveTo(700, 1010); g.bezierCurveTo(1000, 960, 1250, 880, 1640, 822); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(40,90,120,.25)'; oval(g, 850, 1000, 150, 18); ([[1130, 940, 172], [1270, 906, 156], [1385, 880, 142], [1490, 858, 130]] as number[][]).forEach(([x, y, h], i) => { g.fillStyle = 'rgba(40,90,120,.25)'; oval(g, x, y, h * 0.32, 8); runner(g, [0, 1, 4, 3][i], COLOURS[i], x, y, h, i * 130 + 60, 1); });
  chaser(g, 0, 850, 1000, 460, 60, 1, 1); g.fillStyle = '#c9782f'; for (let i = 0; i < 16; i++) oval(g, 960 + at(i, 11) * 160, 950 + at(i, 12) * 60, 2 + at(i, 13) * 5);
}
export const SCENE: StartScene = {
  art: 'S9_getaway', paint, music: TUNES.theme, snow: true,
  how: [['Fill your pockets', 'Everyone at once: a minute of quick questions. Each right answer is worth 1,000 coins.'], ['Run for it', 'Start close to the chaser for more coins, or further away for fewer. Right answers move you. They move the chaser too.'], ['Caught? In the tin', 'You leave your coins behind, but you can still help from in there.'], ['The last dash', 'Those who got home take turns for two minutes. Then the chaser has two minutes to catch you all.']],
};
const views = new Map<string, HTMLCanvasElement>();
/** the hill with nobody on it, for behind the game: Attila's gingerbread village, or the drawn one without it. Both his pictures have the
 *  edge of the snow at the same height as the drawn hill, so everything stands where it should */
export function backdrop(dash = false): HTMLCanvasElement {
  const id = dash ? 'S9_getaway_dash' : 'S9_getaway_trail', kept = views.get(id); if (kept) return kept; const c = document.createElement('canvas'); views.set(id, c); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; const { hill, tree } = land(g, 1480, false, 440); hill('#8f8fc6', 370, 330, 392, 350, 384, 340); for (let i = 0; i < 46; i++) tree(at(i, 7) * 1920, 404 + at(i, 8) * 14, 46 + at(i, 9) * 44, i % 3 ? '#33396b' : '#454b82');
  hill('#c9cdee', 414, 392, 406, 396, 408, 400); [[250, 1], [420, 0.8], [980, 0.7], [1130, 0.95]].forEach(([x, k]) => { g.fillStyle = '#4a2a3c'; g.fillRect(x, 400 - 34 * k, 70 * k, 38 * k); g.fillStyle = '#f1f3fd'; poly(g, x - 9 * k, 400 - 32 * k, x + 35 * k, 400 - 72 * k, x + 79 * k, 400 - 32 * k); g.fillStyle = '#ffd36b'; g.fillRect(x + 12 * k, 400 - 24 * k, 15 * k, 17 * k); g.fillRect(x + 42 * k, 400 - 24 * k, 15 * k, 17 * k); });
  hill('#e6e9fa', 450, 428, 440, 430, 438, 434); g.fillStyle = 'rgba(150,155,215,.28)'; for (let i = 0; i < 60; i++) oval(g, at(i, 21) * 1920, 480 + at(i, 22) * 580, 14 + at(i, 23) * 40, 3 + at(i, 24) * 3);
  if (ART.some(a => a.split('.')[0] === id)) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, 1920, 1080); im.src = sceneUrl({ ...SCENE, art: id }); } return c;
}
