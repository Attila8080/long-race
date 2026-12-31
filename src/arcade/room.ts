// The arcade itself: a dark room, a patterned carpet, and twenty machines in rows. The ones that can be played are lit; the rest wait under dust sheets.
import { W, H, rr, type G2 } from '../party/stage';
import { path as P, oval as E, round as R, line as L, glow, shade, once } from '../party/brush';
import { light } from '../party/light';
import type { StartScene } from '../party/start';
import { LIST, type Info } from './list';
import { GAMES } from './games';
import { TUNES } from './sound';
import { DISP } from './ui';
import { cat, mouse } from './crumbs/look';
const INK = '#120a2a', rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);

/** each machine's own little picture, about the middle of a box 100 across */
const ICON: Record<string, (g: G2) => void> = {
  crumbs: g => mouse(g, '#ffcf3f', 0),
  prickle: g => { for (let i = 0; i < 9; i++) { const a = Math.PI + i * 0.36; P(g, `M${Math.cos(a - 0.2) * 20 - 2} ${Math.sin(a - 0.2) * 18 + 8} L${Math.cos(a) * 40 - 2} ${Math.sin(a) * 34 + 8} L${Math.cos(a + 0.2) * 20 - 2} ${Math.sin(a + 0.2) * 18 + 8}Z`, '#6b4a2e', INK, 3); } R(g, -2, 8, 26, 19, '#8a6240'); P(g, 'M8 -2 Q34 4 40 16 Q24 28 4 26Z', '#f0c998', INK, 3); E(g, 40, 15, 5, 5, INK); E(g, 20, 8, 3.4, 4.4, INK); },
  swarm: g => { P(g, 'M-14 -26 H14 L20 20 H-20Z', glow(g, 0, 0, 3, 34, '#fff6b8', '#ffb52e', '#d9661a'), INK, 4); P(g, 'M-18 -26 H18 M-24 20 H24 M0 -26 V-38', '', '#3a2b6b', 7); for (const s of [-1, 1]) P(g, `M${s * 30} -14 q${s * 16} -16 ${s * 14} 4 q${s * -4} 12 ${s * -14} -4Z`, '#c9b8ff', INK, 3); },
  lark: g => { P(g, 'M-13 -18 H13 L22 38 H-22Z', '#fff', INK, 4); P(g, 'M-16 2 H16 L18 16 H-18Z', '#ff5d5d'); P(g, 'M-12 -34 H12 V-18 H-12Z', '#ffe27a', INK, 4); P(g, 'M-17 -34 L0 -46 17 -34Z', '#ff5d5d', INK, 4); P(g, 'M16 -28 L44 -40 V-14Z', 'rgba(255,240,150,.7)'); },
  lettuce: g => { [[-28, 14], [-12, 4], [4, 10], [20, 0]].forEach(([x, y], i) => { E(g, x, y, 14, 14, INK); R(g, x, y, 11.5, 11.5, i % 2 ? '#c6f04a' : '#58c44a'); }); E(g, 34, -8, 15, 15, INK); R(g, 34, -8, 12.5, 12.5, '#ff7a4a'); E(g, 38, -10, 4, 5, '#fff'); E(g, 39, -9, 2, 3, INK); P(g, 'M30 -22 l-4 -12 M38 -22 l4 -12', '', INK, 3.5); },
  hop: g => { const b = (x: number, y: number, c: string) => { P(g, `M${x} ${y - 11} l18 9 -18 9 -18 -9Z`, c, INK, 2.5); P(g, `M${x - 18} ${y - 2} l18 9 v15 l-18 -9Z`, shade(c, -0.45), INK, 2.5); P(g, `M${x + 18} ${y - 2} l-18 9 v15 l18 -9Z`, shade(c, -0.25), INK, 2.5); }; b(0, -10, '#ffd23f'); b(-18, 16, '#3fb8ff'); b(18, 16, '#ff8f3a'); R(g, 0, -28, 14, 11, '#58d66b'); for (const s of [-1, 1]) { E(g, s * 8, -38, 6, 6, '#58d66b'); E(g, s * 8, -38, 3, 3.6, INK); } },
  moles: g => { E(g, 0, 30, 40, 11, '#5a3218'); E(g, 0, 4, 25, 29, INK); R(g, 0, 4, 22.5, 26, '#6d5a78'); E(g, 0, 6, 9, 7, '#ff9db0'); for (const s of [-1, 1]) { E(g, s * 10, -8, 3, 3.6, '#fff'); E(g, s * 10, -8, 1.8, 2.4, INK); E(g, s * 22, 22, 9, 6, '#ffc2cf'); } P(g, 'M-20 -14 Q0 -40 20 -14Z', '#ffd23f', INK, 3.5); E(g, 0, -22, 6, 5, '#fff'); },
  coast: g => { P(g, 'M-40 14 Q-38 -2 -20 -4 L-8 -20 H16 L28 -4 Q42 -2 42 14Z', '#ff4f5e', INK, 4); P(g, 'M-12 -5 L-4 -15 H4 V-5Z M9 -5 V-15 H14 L21 -5Z', '#bfeaff'); for (const x of [-22, 24]) { E(g, x, 15, 11, 11, INK); E(g, x, 15, 5, 5, '#d6dcee'); } },
  sheep: g => { for (let i = 0; i < 8; i++) R(g, Math.cos(i * 0.785) * 20, Math.sin(i * 0.785) * 14 + 2, 13, 12, '#f4f4ff'); R(g, 0, 2, 20, 15, '#ffffff'); P(g, 'M-12 20 v16 M12 20 v16', '', INK, 6); E(g, 26, -8, 11, 13, '#3a3148'); E(g, 29, -11, 2.6, 3.4, '#fff'); P(g, 'M-36 -36 L-20 -20 M36 -40 L22 -26', '', '#9be0ff', 4); },
  cellar: g => { P(g, 'M-34 34 V-8 A34 34 0 0 1 34 -8 V34Z', '#6b6f8a', INK, 4); P(g, 'M-22 34 V-6 A22 22 0 0 1 22 -6 V34Z', '#1a0f30'); E(g, 0, 4, 10, 10, '#ffd23f'); E(g, 0, 4, 4, 4, '#1a0f30'); P(g, 'M0 14 V30 M0 22 h8 M0 29 h8', '', '#ffd23f', 5); },
};
Object.assign(ICON, {
  pearl: (g: G2) => { P(g, 'M-34 6 Q-32 -14 0 -14 Q32 -14 38 6 Q30 24 0 24 Q-30 24 -34 6Z', '#ffd23f', INK, 4); P(g, 'M-12 -14 V-28 H10 V-14Z M-34 6 L-46 -8 V20Z', '#ff8f3a', INK, 3.6); E(g, 14, 4, 11, 11, INK); E(g, 14, 4, 8, 8, '#bfeaff'); R(g, 48, 6, 10, 10, '#fff4ff'); },
  wings: (g: G2) => { P(g, 'M-6 -4 Q-44 -34 -46 0 Q-34 8 -8 12Z M6 -4 Q44 -34 46 0 Q34 8 8 12Z', '#c9d2e6', INK, 4); R(g, 0, 4, 18, 22, '#ffb84a'); E(g, -6, -4, 5, 5, '#fff'); E(g, 6, -4, 5, 5, '#fff'); E(g, -6, -4, 2.4, 2.4, INK); E(g, 6, -4, 2.4, 2.4, INK); P(g, 'M-4 4 L0 13 4 4Z', '#ff6a2f', INK, 2.4); },
  froth: (g: G2) => { E(g, 8, -4, 32, 32, 'rgba(190,240,255,.45)'); P(g, 'M-24 -4 A32 32 0 1 1 -24 -3', '', '#dff8ff', 4); R(g, 8, 4, 18, 16, '#e6eefc'); E(g, 2, 0, 3, 4, INK); E(g, 14, 0, 3, 4, INK); E(g, 8, 8, 4, 3, INK); R(g, -34, 26, 9, 9, '#bfeaff'); },
  sports: (g: G2) => { P(g, 'M-20 -40 L0 -4 20 -40', '', '#3f92ff', 12); E(g, 0, 14, 25, 25, INK); R(g, 0, 14, 21, 21, '#ffd23f'); P(g, 'M-5 6 L2 2 V26', '', INK, 6); },
  goose: (g: G2) => { P(g, 'M-34 14 Q-20 -12 12 0 Q10 -30 24 -36 Q38 -36 36 -22 L48 -18 36 -14 Q32 20 6 28 Q-24 30 -34 14Z', '#ffffff', INK, 4); E(g, 28, -28, 2.8, 3.4, INK); P(g, 'M36 -22 L48 -18 36 -14Z', '#ff9330', INK, 3); P(g, 'M-4 -8 L-10 -34', '', INK, 5); P(g, 'M-10 -36 h20 l-6 7 6 7 h-18Z', '#ff5252', INK, 3); },
  stomp: (g: G2) => { P(g, 'M-26 36 V0 Q-26 -36 4 -36 Q34 -36 38 -14 L18 -8 V36 H2 V18 H-10 V36Z', '#6fcf5a', INK, 4); E(g, 14, -22, 5, 6, '#fff'); E(g, 16, -21, 2.6, 3.4, INK); P(g, 'M22 -10 l4 7 4 -8 4 6', '#fff', INK, 2.4); P(g, 'M28 36 V14 H44 V36Z', '#ffb06a', INK, 3); },
  milk: (g: G2) => { P(g, 'M-14 -34 H14 V-20 Q24 -8 24 4 V38 H-24 V4 Q-24 -8 -14 -20Z', '#fff', INK, 4); P(g, 'M-24 8 H24 V26 H-24Z', '#7fb8ff'); P(g, 'M-14 -40 H14 V-30 H-14Z', '#ff5d5d', INK, 3); },
  marbles: (g: G2) => { P(g, 'M-44 26 L0 4 44 26 0 44Z', '#6a4fc0', INK, 4); E(g, 0, 0, 27, 27, INK); R(g, 0, 0, 24, 24, '#c77dff'); P(g, 'M-14 6 Q0 -16 14 -6', '', '#fff', 6); },
  bricks: (g: G2) => { ['#ff5252', '#ffd23f', '#3f92ff', '#58d66b', '#ff8f6a', '#c77dff'].forEach((c, i) => P(g, `M${-42 + (i % 3) * 28} ${-36 + (i > 2 ? 17 : 0)} h27 v15 h-27Z`, c, INK, 3)); E(g, 8, 12, 7, 7, '#fff'); P(g, 'M-26 32 h48', '', INK, 14); P(g, 'M-26 32 h48', '', '#9fe8ff', 8); },
  burst: (g: G2) => { P(g, 'M-40 2 Q-36 -34 0 -36 Q36 -34 40 2 Q26 -8 14 2 Q0 -8 -14 2 Q-26 -8 -40 2Z', '#5fd0c0', INK, 4); P(g, 'M0 -2 V30 Q0 40 10 38', '', INK, 6); for (const x of [-26, 26]) P(g, `M${x} 14 q8 12 0 16 q-8 -4 0 -16Z`, '#7fc8ff', INK, 2.4); },
} as Record<string, (g: G2) => void>);
const kept = new Map<string, HTMLCanvasElement>(), fonted = () => { try { return (document as any).fonts.check(`12px ${DISP}`) ? 1 : 0; } catch { return 1; } };
export const icon = (id: string, size = 100) => { const z = light.on ? light.scale : 2, n = Math.ceil(size * z); return once(kept, `i${id}${n}`, n, n, g => { g.scale(n / 100, n / 100); g.translate(50, 50); ICON[id](g); }); };
/** one machine, 200 wide and 330 tall, standing on y = 330 */
function machine(g: G2, m: Info, on: boolean) {
  if (!on) { // under its sheet, which hangs in folds
    E(g, 100, 326, 100, 10, 'rgba(0,0,0,.5)'); P(g, 'M26 22 Q100 2 174 22 C184 90 180 160 192 318 Q176 330 158 320 Q140 332 120 321 Q100 332 80 321 Q60 332 42 320 Q24 330 8 318 C20 160 16 90 26 22Z', L(g, 0, 0, 200, 0, '#3b3266', '#6a5f9c', '#544a86', '#2c2452'), '#1a1238', 4);
    P(g, 'M52 24 C44 120 50 220 40 316 M88 16 C84 110 90 220 80 318 M126 18 C132 130 122 220 124 318 M156 26 C160 130 156 220 164 314', '', 'rgba(20,10,48,.45)', 5); P(g, 'M66 40 C60 130 68 220 58 300 M140 40 C146 130 138 230 144 300', '', 'rgba(210,200,255,.13)', 7); g.save(); g.globalAlpha = 0.2; g.translate(100, 116); g.scale(0.8, 0.8); ICON[m.id](g); g.restore(); return;
  }
  E(g, 100, 326, 104, 11, 'rgba(0,0,0,.55)'); P(g, 'M12 0 H188 L194 74 180 92 186 176 200 206 V326 H0 V206 L14 176 20 92 6 74Z', L(g, 0, 0, 200, 0, '#2a1c66', '#5a42b8', '#2f2070'), INK, 11); P(g, 'M12 0 H188 L194 74 180 92 186 176 200 206 V326 H0 V206 L14 176 20 92 6 74Z', '', m.hue, 5);
  g.fillStyle = glow(g, 100, 38, 10, 110, '#fff', shade(m.hue, 0.45), m.hue); rr(g, 16, 10, 168, 56, 8); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; const words = m.name.toUpperCase().split(' '), rows = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words, most = Math.max(...rows.map(r => r.length)), z = Math.min(rows.length > 1 ? 18 : 22, 154 / most); g.font = `${z}px ${DISP}`; rows.forEach((r, i) => g.fillText(r, 101, (rows.length > 1 ? 34 : 47) + i * (z + 7)));
  P(g, 'M24 84 H176 L170 178 H30Z', '#080414', INK, 4); g.save(); g.clip(new Path2D('M28 88 H172 L167 175 H33Z')); g.fillStyle = L(g, 0, 88, 0, 178, '#1a1c5c', '#0a0626'); g.fillRect(20, 80, 160, 100); if (m.id === 'crumbs') { for (let i = 0; i < 6; i++) E(g, 40 + i * 24, 136, 3.4, 3.4, '#ffe7ae'); P(g, 'M20 104 H84 M112 104 H190 M20 168 H60 M88 168 H190', '', '#f2b45c', 7); } g.translate(m.id === 'crumbs' ? 128 : 100, 134); g.scale(0.74, 0.74); ICON[m.id](g); if (m.id === 'crumbs') { g.translate(-82, 0); cat(g, '#ec8a35', 0, {}); } g.restore();
  P(g, 'M32 90 L96 90 58 172 36 172Z', 'rgba(255,255,255,.09)'); P(g, 'M10 182 H190 L200 208 H0Z', L(g, 0, 180, 0, 210, shade(m.hue, 0.15), shade(m.hue, -0.3)), INK, 4); P(g, 'M58 196 v-14', '', '#d6dcee', 5); R(g, 58, 180, 8, 8, '#ff3d5e'); [['#3fe6ff', 122], ['#ffd23f', 146]].forEach(([c, x]) => { E(g, +x, 197, 9, 6, INK); E(g, +x, 195, 7, 4.6, String(c)); });
  g.save(); g.globalAlpha = 0.9; g.translate(100, 262); g.scale(0.62, 0.62); E(g, 0, 0, 70, 70, INK); E(g, 0, 0, 64, 64, m.hue); E(g, 0, 0, 55, 55, '#1c1050'); g.globalAlpha = 1; ICON[m.id](g); g.restore(); P(g, 'M66 306 h26 v14 h-26Z M108 306 h26 v14 h-26Z', '#1a0f30', INK, 2); E(g, 79, 311, 3, 3, '#ff3d5e'); E(g, 121, 311, 3, 3, '#ff3d5e');
}
export const ready = (m: Info) => !!GAMES[m.id];
/** a machine, painted once at this width */
export const cabinet = (m: Info, w: number) => { const z = light.on ? light.scale : 1.6, n = Math.ceil(w * z); return once(kept, `c${m.id}${n}${fonted()}`, n, Math.ceil(n * 1.7), g => { g.scale(n / 208, n / 208); g.translate(4, 4); machine(g, m, ready(m)); }); };

export function room(g: G2, neon = false) {
  g.fillStyle = L(g, 0, 0, 0, H, '#0b0626', '#24114e', '#3a1762'); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const x = i * 78; g.fillStyle = i % 2 ? 'rgba(255,79,154,.05)' : 'rgba(63,230,255,.04)'; P(g, `M${x} 0 h40 l-60 620 h-40Z`, g.fillStyle as string); }
  if (neon) for (const [y, c] of [[70, '#ff4f9a'], [96, '#3fe6ff']] as const) { g.shadowColor = c; g.shadowBlur = 40; P(g, `M-20 ${y} H1500 q40 0 60 40 t60 40 H1960`, '', c, 7); g.shadowBlur = 0; P(g, `M-20 ${y} H1500 q40 0 60 40 t60 40 H1960`, '', '#fff', 2); }
  // the carpet, going away from you
  g.save(); g.beginPath(); g.rect(0, 690, W, 390); g.clip(); g.fillStyle = L(g, 0, 690, 0, H, '#160a3a', '#2d1068'); g.fillRect(0, 690, W, 390); for (let r = 0; r < 12; r++) { const d = r / 12, y = 690 + d * d * 400, z = 0.18 + d; for (let k = -9; k < 10; k++) { const x = 960 + (k + (r % 2) / 2) * 210 * z, c = ['#ff4f9a', '#3fe6ff', '#ffd23f', '#7dff6b'][(r + k + 20) % 4]; g.globalAlpha = 0.25 + d * 0.35; const n = (r * 3 + k + 30) % 3, s = 30 * z; if (n === 0) P(g, `M${x - s} ${y + 6 * z} l${s * 0.6} ${-8 * z} ${s * 0.5} ${10 * z} ${s * 0.6} ${-9 * z}`, '', c, 6 * z); else if (n === 1) E(g, x, y, s * 0.55, s * 0.2, c); else P(g, `M${x - s * 0.6} ${y + 7 * z} L${x} ${y - 8 * z} L${x + s * 0.6} ${y + 7 * z}Z`, c); } } g.restore(); g.globalAlpha = 1;
}
function start(g: G2) {
  room(g, true); LIST.slice().reverse().forEach((m, r) => { const i = LIST.length - 1 - r, row = Math.min(2, Math.floor(i / 5)), k = row > 1 ? i - 10 : i % 5, w = [268, 178, 112][row], x = [640 + k * 262, 760 + k * 226, 716 + k * 119][row], y = [1000, 640, 345][row], on = ready(m); if (on) { g.fillStyle = glow(g, x + w / 2, y - w * 0.8, 10, w * 1.5, shade(m.hue, 0).replace('#', '#') + '66', 'rgba(0,0,0,0)'); g.fillRect(x - w, y - w * 2.6, w * 3, w * 3.4); E(g, x + w / 2, y + 18, w * 0.7, 26, m.hue + '55'); } g.save(); g.translate(x, y - w * 1.62); g.scale(w / 200, w / 200); machine(g, m, on); g.restore(); });
  for (let i = 0; i < 40; i++) { g.globalAlpha = rnd(i, 3) * 0.5; E(g, rnd(i, 1) * W, 120 + rnd(i, 2) * 600, 2.4, 2.4, '#fff'); } g.globalAlpha = 1; g.fillStyle = L(g, 0, 0, 900, 0, 'rgba(11,6,38,.94)', 'rgba(11,6,38,.7)', 'rgba(11,6,38,0)'); g.fillRect(0, 0, 900, H);
}
export const SCENE: StartScene = {
  art: 'S1_arcade', paint: start, music: TUNES.room, snow: false,
  how: [['Your phone is the joystick', 'Scan the code. Your left thumb steers, your right thumb has the button.'], ['Pick a machine', 'Each has its own rules, shown before it starts.'], ['Win tickets', 'Your place on each machine is worth tickets: ten for first, then seven, five and so on. Most tickets wins.'], ['Beat the machine', 'Every machine remembers its best score, and who set it.'], ['The dust sheets', 'More machines are on their way.']],
};
