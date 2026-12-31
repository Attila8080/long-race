// The arcade between games: coins, tickets and fanfares, in the square waves of the time. Machines make their own noises; the tunes are in compose.mjs.
import { play, tone } from '../party/audio';
export const TUNES = { room: ['A4_arcade_room'] };
const run = (l: number[], gap: number, vol = 0.05, len = 0.12) => l.forEach((f, i) => tone(f, i * gap, len, 'square', vol));
export const coin = () => { tone(988, 0, 0.08, 'square', 0.06); tone(1319, 0.08, 0.35, 'square', 0.06); };
export const count = (n: number) => (n ? tone(523, 0, 0.12, 'square', 0.06) : tone(1047, 0, 0.35, 'square', 0.06));
export const ticket = (i: number) => tone(660 + i * 40, 0, 0.05, 'square', 0.035);
export const won = (big: boolean) => { run([523, 659, 784, 1047, 784, 1047, 1319], 0.1); play(big ? 'Z4_bigcheer' : 'Z3_cheer', 0.5, 0.2); };
export const record = () => run([1047, 1319, 1568, 2093, 1568, 2093], 0.08, 0.045);
