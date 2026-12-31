// The start screen. Its picture (art/S1_buzz.webp) is taken inside the game's own room; without the file a plain one is painted.
import { W, H, type G2 } from '../party/stage';
import type { StartScene } from '../party/start';
import { TUNES } from './sound';
function paint(g: G2) { const s = g.createLinearGradient(0, 0, W, H); s.addColorStop(0, '#17112e'); s.addColorStop(1, '#5a2a3c'); g.fillStyle = s; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,220,150,${0.2 + (i % 5) * 0.12})`; g.beginPath(); g.arc((i * 733) % W, (i * 389) % H, 3 + (i % 4) * 2, 0, 7); g.fill(); } }
export const SCENE: StartScene = {
  art: 'S1_buzz', paint, music: TUNES.theme, snow: false,
  how: [['Your phone is the cockpit', 'It shows the view from your own drone. Slide a thumb anywhere to turn, climb and dive.'], ['Follow the rings', 'Go through them in order. The gold one is next, and an arrow points the way when you lose it.'], ['Grab the presents', 'A turbo, a snowball for the drone in front, or a bubble that keeps snowballs off.'], ['New to flying?', 'Choose "Lots" of autopilot help on your phone, and it gets round by itself while you join in.']],
};
