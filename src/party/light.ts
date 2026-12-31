// A TV's browser runs on a small chip. Whatever is drawn on a TV is drawn light: fewer, smaller pictures a second and plainer
// sound, so that nothing stutters. With no TV the phones draw the game themselves (board.ts), and they get everything.
import { quality } from '../quality';
/** scale: how many of the TV canvas's own dots there are to one of the stage's */
export const light = { on: false, scale: 1 };
/** how wide to paint something kept that covers w of the stage. On a TV that is exactly as many dots as it has: a picture put down dot for dot costs
 *  about a tenth of one that is stretched on the way */
export const dots = (w: number) => (light.on ? Math.max(1, Math.round(w * light.scale)) : w);
/** a TV set to the low picture: leave out what costs a lot and is hardly missed */
export const low = () => light.on && !quality.high;
