// The start screen: Attila's picture, art/S4_snap, once there is one; until then the painted cracker.
import { TUNES } from './sound';
import { paintScene } from './art';
import { sceneUrl, type StartScene } from '../party/start';
export const SCENE: StartScene = {
  art: 'S4_snap', paint: paintScene, music: TUNES.theme, snow: true,
  how: [['Name what you see', 'Pictures on the TV, answers on your phone. Everyone at once, and as many goes as you like.'], ['Get the full set', 'Name them all and a cracker goes off, with bonus points inside.'], ['Pick a theme', 'Six pictures, all yours. Miss any and the others can take them.'], ['Think fast', 'Name the picture under the ice, then all twelve pics of Christmas.']],
};
let dim: HTMLCanvasElement | null = null;
/** the same picture, darker, behind the lobby and the titles */
export function backdrop(): HTMLCanvasElement {
  if (dim) return dim; const c = (dim = document.createElement('canvas')); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; g.fillStyle = '#052527'; g.fillRect(0, 0, 1920, 1080);
  const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 1920, 1080); g.fillStyle = 'rgba(4,30,33,.66)'; g.fillRect(0, 0, 1920, 1080); }; im.src = sceneUrl(SCENE); return c;
}
