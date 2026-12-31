// The start screen. Its picture (art/S4_woolly.webp) was taken inside the game; without the file a plain one is painted.
import { W, H, type G2 } from '../party/stage';
import type { StartScene } from '../party/start';
import { TUNES } from './sound';
function paint(g: G2) { const s = g.createLinearGradient(0, 0, 0, H); ['#2b2a63', '#7a4a8c', '#f09a7a'].forEach((c, i) => s.addColorStop(i / 2, c)); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#b5483f'; g.fillRect(0, 860, W, 220); g.fillStyle = '#fff3e2'; g.fillRect(0, 850, W, 26); }
export const SCENE: StartScene = {
  art: 'S4_woolly', paint, music: TUNES.theme, snow: false,
  how: [['Your phone is the gamepad', 'Slide your left thumb to run. Tap Jump for a hop, or hold it for a big one.'], ['Bump the presents', 'Hit them with your head for wool, or a jumper that lets you jump twice, glide, throw snowballs or thump.'], ['Bounce on the beasts', 'Socks, moths and sprouts can be jumped on. Pincushions can\'t.'], ['Keep up', 'Fall, or get left behind, and you float in a bubble. Press Jump to pop out, or let a friend touch you.']],
};
