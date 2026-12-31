// What the fight sounds like: knocks, bells, pops and whistles made on the spot, with a few of the site's own recordings. The tunes are in compose.mjs.
import { tone, noise, play, preload } from '../party/audio';
import type { Event } from './world';
import type { View } from './engine';
const bell = (f: number, at = 0, vol = 0.1, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const TUNES = { theme: ['K4_knock_theme', 'J4_folk'], fight: ['K5_knock_fight', 'O2_buzz_race'], last: ['K6_knock_last', 'K5_knock_fight'] };
export function tune(v: View, last: boolean): string[] { const k = v.phase.k; return k === 'intro' || k === 'fight' ? (last ? TUNES.last : TUNES.fight) : TUNES.theme; }
export function air(v: View): Record<string, number> { const on = v.phase.k === 'fight' || v.phase.k === 'intro'; return { Z1_fire: on && v.arena === 'mantel' ? 0.13 : 0, Z2_clock: on && v.arena === 'scales' ? 0.08 : 0, Y4_wind: on && v.arena === 'tree' ? 0.05 : 0 }; }
let ready = false;
export function hearEvent(e: Event) {
  if (!ready) { ready = true; preload(['R7_knock', 'Z7_glass', 'Z3_cheer', 'Z4_bigcheer', 'Z6_gasp', 'Z5_snowball', 'L2_popper', 'Z7_partyhorn']); } const z = e.z;
  switch (e.k) {
    case 'hit': play('R7_knock', Math.min(0.9, 0.35 + z * 0.24), 0, 0, 1.5 - z * 0.32); noise(0, 0.06 + z * 0.05, 0.1 + z * 0.08, 900 - z * 260); tone(300 - z * 50, 0, 0.09 + z * 0.06, 'triangle', 0.1 + z * 0.03, 90); if (z > 1.5) { tone(900, 0.03, 0.5, 'sine', 0.05, 240); play('Z7_glass', 0.2, 0, 0.5, 1.3); } break;
    case 'swing': noise(0, 0.09 + z * 0.03, 0.045 * z, 1500 - z * 300, 1.2); break; case 'block': tone(520, 0, 0.12, 'triangle', 0.09, 380); break; case 'break': play('Z7_glass', 0.6); tone(700, 0, 0.7, 'sine', 0.09, 120); break;
    case 'jump': tone(300, 0, 0.12, 'sine', 0.05, 520); break; case 'hop': tone(420, 0, 0.12, 'sine', 0.05, 720); break; case 'leap': tone(320, 0, 0.42, 'sine', 0.08, 1250); break; case 'land': noise(0, 0.05, 0.05, 260); break; case 'thud': noise(0, 0.12, 0.16, 180); tone(120, 0, 0.16, 'sine', 0.13, 60); break; case 'dodge': noise(0, 0.16, 0.06, 2000, 2); break; case 'grab': tone(620, 0, 0.06, 'triangle', 0.06); break;
    case 'out': tone(1300, 0, 0.55, 'sine', 0.1, 130); play('Z7_glass', 0.5, 0.42); noise(0.42, 0.3, 0.2, 300); play('Z6_gasp', 0.3, 0.1); break; case 'back': bells([659, 880], 0.07, 0, 0.05); break;
    case 'ring': for (let i = 0; i < 9; i++) bell(i % 2 ? 1760 : 1480, i * 0.045, 0.06, 0.16); break; case 'steam': noise(0, 0.6, 0.14, 3200, 0.5); tone(1500, 0.1, 0.5, 'sine', 0.03, 2300); break; case 'throw': tone(620, 0, 0.18, 'triangle', 0.06, 240); break; case 'puff': noise(0, 0.08, 0.06, 1100); break;
    case 'bang': play('L2_popper', 0.9); noise(0, 0.25, 0.2, 500); break; case 'eat': bells([784, 988, 1175], 0.05, 0, 0.06); break; case 'pick': tone(700, 0, 0.09, 'triangle', 0.07, 1050); break; case 'whistle': for (const f of [740, 880, 1109]) { tone(f, 0, 0.35, 'triangle', 0.035); tone(f, 0.45, 0.8, 'triangle', 0.035); } break; case 'uncouple': play('R7_knock', 0.7, 0, 0, 0.5); break;
    case 'sudden': bells([392, 392, 392], 0.22, 0, 0.12); break;
  }
}
export const beep = (n: number) => (n ? tone(660, 0, 0.16, 'triangle', 0.13) : bells([988, 1319], 0.05, 0, 0.12));
export const over = (big: boolean) => { play(big ? 'Z4_bigcheer' : 'Z3_cheer', 0.55); bells([523, 659, 784, 1047, 1319], 0.09, 0, 0.09); };
export const tock = () => tone(1100, 0, 0.05, 'square', 0.025);
