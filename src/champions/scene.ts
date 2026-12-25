// Champions' pictures: Attila's stage, four ways. The first is the start screen; the others stand behind the game on the TV,
// dimmed so that the words are easy to read. Without the files, a plain stage is painted instead.
import { TUNES } from './sound';
import { sceneUrl, type StartScene } from '../party/start';
type G2 = CanvasRenderingContext2D;
function paint(g: G2) {
  const q = g.createLinearGradient(0, 0, 0, 1080); q.addColorStop(0, '#1a1450'); q.addColorStop(0.65, '#2d1a5e'); q.addColorStop(0.66, '#0e0c2b'); q.addColorStop(1, '#07061a'); g.fillStyle = q; g.fillRect(0, 0, 1920, 1080);
  g.globalAlpha = 0.16; for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#ff6458' : '#5aa6ff'; const x = 100 + i * 190; g.beginPath(); g.moveTo(x, -20); g.lineTo(960 + (x - 960) * 0.3 - 90, 760); g.lineTo(960 + (x - 960) * 0.3 + 90, 760); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#e9e4ff'; g.beginPath(); g.ellipse(960, 745, 420, 46, 0, 0, 7); g.fill();
  ([[590, '#e8322a'], [1330, '#2f6bff']] as [number, string][]).forEach(([x, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 75, 560); g.lineTo(x + 75, 560); g.lineTo(x + 50, 735); g.lineTo(x - 50, 735); g.fill(); });
}
export const SCENE: StartScene = {
  art: 'S2_champions', paint, music: TUNES.theme,
  how: [['Vote', 'You only see the category. Each side secretly picks a champion.'], ['Bet', 'Everyone else secretly bets on the head to head. Even against their own side.'], ['Play the board', 'The winner\'s side finds the top answers. Three strikes and the others can steal.'], ['Be the star', 'One side wins, and so does the player with the most points of their own.']],
};
/** how dark each picture is made, and what its own name adds to the first one's */
const ROOMS = { start: ['', 0.5], duel: ['_duel', 0.22], round: ['_round', 0.58], board: ['_board', 0.6] } as const;
const ready = new Map<string, HTMLCanvasElement>();
export function backdrop(k: keyof typeof ROOMS): HTMLCanvasElement {
  let c = ready.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = 1920; c.height = 1080; ready.set(k, c); const g = c.getContext('2d')!, [name, dim] = ROOMS[k];
  g.fillStyle = '#0e0c2b'; g.fillRect(0, 0, 1920, 1080);
  const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 1920, 1080); g.fillStyle = `rgba(10,8,34,${dim})`; g.fillRect(0, 0, 1920, 1080); }; im.src = sceneUrl({ ...SCENE, art: SCENE.art + name });
  return c;
}
