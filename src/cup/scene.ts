// Tournament Night's pictures: a floodlit winter arena, a gold cup, and the players' animals. Painted in code, each once and kept.
// The start screen's picture is replaced by art/S1_cup.webp when that file exists.
import { path as P, oval as E, round as B, line as L, glow, shade, once, type G2 } from '../party/brush';
import { figure } from '../party/cast';
import type { StartScene } from '../party/start';
export const DISP = "'Bungee', 'Fredoka', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export const C = { bg: '#0b1236', panel: 'rgba(12,18,58,.9)', card: 'rgba(255,255,255,.08)', gold: '#ffcc3d', snow: '#fff8ea', dim: '#b9c3ea', ink: '#141036', red: '#ff5964', green: '#4fe08a', cyan: '#53d8ff' };
export const COLOURS = ['#ff5a4d', '#2fb4ff', '#ffb52e', '#43c96b', '#b57bff', '#ff7ac0', '#23c9b8', '#ff8a3c', '#8fa2ff', '#a8d94a', '#e0637c', '#5ec7ee'];
export const SIDE = ['#ff5a4d', '#3aa0ff', '#43c96b', '#c07bff'];
const store = new Map<string, HTMLCanvasElement>();
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** the cup, 400 by 480, standing on its foot */
export function trophy(g: G2) {
  const au = (x0: number, x1: number) => L(g, x0, 0, x1, 0, '#8a5200', '#ffd75a', '#fff6c8', '#f6b21e', '#a86400', '#ffcf4a', '#7a4600');
  [-1, 1].forEach(s => { const x = (n: number) => 200 + s * n; P(g, `M${x(112)} 92 C${x(196)} 70 ${x(196)} 214 ${x(84)} 236`, '', '#7a4600', 34); P(g, `M${x(112)} 92 C${x(196)} 70 ${x(196)} 214 ${x(84)} 236`, '', '#f3b32a', 24); P(g, `M${x(116)} 88 C${x(188)} 72 ${x(188)} 200 ${x(90)} 228`, '', 'rgba(255,250,210,.7)', 6); });
  P(g, 'M74 50 H326 C330 180 296 270 226 296 V350 H174 V296 C104 270 70 180 74 50Z', au(74, 326)); E(g, 200, 50, 126, 22, '#8a5200'); E(g, 200, 48, 118, 17, L(g, 82, 0, 318, 0, '#5a3200', '#c98410', '#5a3200'));
  P(g, 'M96 78 C98 170 124 238 164 268', '', 'rgba(255,255,255,.75)', 11); E(g, 200, 318, 40, 13, '#c98410'); P(g, 'M174 350 H226 L254 398 H146Z', au(146, 254)); P(g, 'M116 398 H284 V462 H116Z', L(g, 0, 398, 0, 462, '#3a2a78', '#1a1248')); P(g, 'M104 458 H296 V476 H104Z', '#120c36'); P(g, 'M150 414 H250 V446 H150Z', au(150, 250));
  // a star on the front
  let d = ''; for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 56, a = -Math.PI / 2 + (i * Math.PI) / 5; d += `${i ? 'L' : 'M'}${200 + Math.cos(a) * r} ${164 + Math.sin(a) * r} `; } P(g, d + 'Z', '#fffbe0', '#b36c00', 6);
}
export const cupPic = (k = 1) => once(store, 'cup' + k, 400 * k, 480 * k, g => { g.scale(k, k); trophy(g); });

/** the arena: seats full of people, floodlights, snow on the ground */
function arena(g: G2, dimmed: boolean) {
  g.fillStyle = L(g, 0, 0, 0, 1080, '#070b28', '#1a1f66', '#3a2a86'); g.fillRect(0, 0, 1920, 1080); for (let i = 0; i < 90; i++) E(g, rnd(i) * 1920, rnd(i + 200) * 330, 1 + rnd(i + 400) * 1.8, 1 + rnd(i + 400) * 1.8, `rgba(255,255,255,${0.3 + rnd(i + 50) * 0.6})`);
  // the stands: rows of heads in two banks that meet in the middle
  P(g, 'M0 330 C480 470 1440 470 1920 330 V800 H0Z', L(g, 0, 330, 0, 800, '#2c2376', '#171145')); const hats = ['#ff5a4d', '#ffcc3d', '#43c96b', '#3aa0ff', '#c07bff', '#fff8ea'];
  for (let r = 0; r < 8; r++) for (let x = -20 + (r % 2) * 19; x < 1940; x += 38) { const n = r * 60 + x / 38, y = 372 + r * 47 + Math.sin((x / 1920) * Math.PI) * 104 * (1 - r / 9), c = hats[Math.floor(rnd(n) * 6)]; E(g, x, y + 18, 17, 15, shade(c, -0.55)); E(g, x, y, 10, 11, ['#f3c9a0', '#8a5a38', '#e0ab7c', '#5f3c28'][Math.floor(rnd(n + 9) * 4)]); P(g, `M${x - 11} ${y - 4} C${x - 9} ${y - 18} ${x + 9} ${y - 18} ${x + 11} ${y - 4}Z`, shade(c, -0.15)); }
  g.fillStyle = L(g, 0, 330, 0, 800, 'rgba(8,8,40,.15)', 'rgba(8,8,40,.72)'); g.fillRect(0, 330, 1920, 480);
  // the ground
  P(g, 'M0 770 C520 700 1400 700 1920 770 V1080 H0Z', L(g, 0, 720, 0, 1080, '#dfe8ff', '#94a6ea', '#5763bd')); E(g, 960, 930, 760, 120, 'rgba(255,255,255,.35)'); E(g, 960, 930, 610, 88, L(g, 0, 850, 0, 1010, '#f8fbff', '#b9c8fb'));
  // floodlights
  for (const [x, a, c] of [[150, 0.42, '255,240,190'], [560, 0.16, '170,220,255'], [1360, -0.16, '255,190,230'], [1770, -0.42, '255,240,190']] as [number, number, string][]) { const q = g.createLinearGradient(x, 60, x + Math.sin(a) * 1000, 60 + Math.cos(a) * 1000); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); P(g, `M${x - 24} 62 L${x + 24} 62 L${x + Math.sin(a + 0.16) * 1050} ${60 + Math.cos(a + 0.16) * 1050} L${x + Math.sin(a - 0.16) * 1050} ${60 + Math.cos(a - 0.16) * 1050}Z`, q); E(g, x, 60, 60, 60, glow(g, x, 60, 4, 60, `rgba(${c},.9)`, `rgba(${c},0)`)); for (let k = -1; k < 2; k++) B(g, x + k * 30, 56, 15, 15, '#fff6d8'); }
  // bunting of lights across the top
  P(g, 'M0 0 Q480 190 960 70 T1920 0', '', '#1c1656', 6); for (let i = 0; i <= 34; i++) { const t = i / 34, x = t * 1920, y = t < 0.5 ? 2 * (1 - 2 * t) * 2 * t * 190 + 4 * t * t * 70 : (1 - (2 * t - 1)) ** 2 * 70 + 2 * (1 - (2 * t - 1)) * (2 * t - 1) * -50; const c = hats[i % 5]; E(g, x, Math.max(2, y) + 12, 26, 26, glow(g, x, Math.max(2, y) + 12, 2, 26, c + 'aa', c + '00')); B(g, x, Math.max(2, y) + 12, 9, 12, c); }
  if (dimmed) { g.fillStyle = 'rgba(9,11,44,.72)'; g.fillRect(0, 0, 1920, 1080); }
}
export const backdrop = () => once(store, 'back', 1920, 1080, g => arena(g, true));
export const stageLit = () => once(store, 'lit', 1920, 1080, g => { arena(g, false); g.fillStyle = 'rgba(9,11,44,.3)'; g.fillRect(0, 0, 1920, 1080); });

export const TUNES = { theme: ['J5_cup_theme', 'V3_champions_theme'], tense: ['J6_cup_tense', 'V4_champions_duel'], win: ['V5_champions_win'] };
export const SCENE: StartScene = {
  art: 'S1_cup', music: TUNES.theme, snow: true,
  paint(g) {
    arena(g, false); g.save(); E(g, 1330, 960, 330, 60, 'rgba(40,40,120,.45)'); P(g, 'M1080 880 H1580 V1000 H1080Z', L(g, 0, 880, 0, 1000, '#ffd75a', '#b87410')); P(g, 'M1060 866 H1600 V894 H1060Z', '#fff3bd'); E(g, 1330, 560, 460, 460, glow(g, 1330, 560, 40, 460, 'rgba(255,220,110,.75)', 'rgba(255,200,80,0)')); g.drawImage(cupPic(2), 1330 - 270, 872 - 640, 540, 648);
    ([[0, 0, 1010, 1030, 470], [1, 1, 1650, 1030, 470], [2, 3, 860, 1060, 380], [7, 4, 1810, 1060, 400]] as number[][]).forEach(([i, c, x, y, h]) => { const f = figure(i, COLOURS[c], 'happy', { hat: i === 1, wave: i !== 2, scale: 2 }); g.drawImage(f, x - (h * 260) / 720, y - h, (h * 260) / 360, h); }); g.restore();
    for (let i = 0; i < 130; i++) { const x = 760 + rnd(i + 900) * 1160, y = rnd(i + 1200) * 1000; g.save(); g.translate(x, y); g.rotate(rnd(i) * 6); g.fillStyle = COLOURS[i % 12]; g.fillRect(-8, -4, 16, 8); g.restore(); }
  },
  how: [['One night, all the games', 'Vote for the next game. Everyone plays it, then the scores come back here.'], ['Everyone plays everyone', 'Two points for each person you beat. More for beating somebody above you, or the leader.'], ['Or a knockout', 'Lose your match and lose a life. If you are out you still play, and the best can come back.'], ['Star and call', 'Double your points once a night, and call who will win every game.'], ['Teams', 'Swap players between games, or in the middle of one from the bench.']],
};
