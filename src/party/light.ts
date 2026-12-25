// A TV's browser runs on a small chip. Whatever is drawn on a TV is drawn light: fewer, smaller pictures a second and plainer
// sound, so that nothing stutters. With no TV the phones draw the game themselves (board.ts), and they get everything.
import { quality } from '../quality';
export const light = { on: false };
/** a TV set to the low picture: leave out what costs a lot and is hardly missed */
export const low = () => light.on && !quality.high;
