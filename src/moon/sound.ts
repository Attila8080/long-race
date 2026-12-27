// What happened between two views, as a sound. Soft bells, wood and wind, nothing scratchy; the crowd and the snow are the site's own recordings,
// and the presenters are recorded (voices.mjs). me = this phone's player, or '' for the TV. The tunes are in compose.mjs.
import { tone, play, preload, duck } from '../party/audio';
import { prefs } from '../soundprefs';
import type { View } from './engine';
import { LINES, clipOf } from './hosts';
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
/** the scale the count climbs, so that every rung is a note and a long climb is a tune */
const SCALE = [0, 2, 4, 7, 9]; export const note = (n: number) => 262 * Math.pow(2, (SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);
/** one rung of the count. It wraps round so as not to get shrill */
export const rung = (n: number) => { const f = note(n % 15); tone(f, 0, 0.16, 'sine', 0.1); tone(f / 2, 0, 0.09, 'triangle', 0.07); };
export const pop = (n: number) => tone(500 - (n % 12) * 18, 0, 0.09, 'sine', 0.09, 300);
export const stay = () => { tone(196, 0, 0.14, 'triangle', 0.13); };
export const fall = (at = 0) => { tone(880, at, 1, 'sine', 0.1, 150); play('Z5_snowball', 0.6, at + 0.95); };
export const lampOn = (n = 0) => bells([784, 1175 + n * 40], 0.07, 0, 0.08);
export const spot = () => { bells([523, 659, 784, 1047, 1319, 1568], 0.07, 0, 0.1); play('Z4_bigcheer', 0.38, 0.1, 3.5); };
export const gift = () => bells([988, 1319, 1760], 0.09, 0, 0.08);
export const cheer = () => play('Z3_cheer', 0.3, 0, 1.8);
export const aww = () => play('Z6_aww', 0.32);
/** something soft leaves a paw */
export const chuck = (n: number) => { tone(300 + (n % 4) * 45, 0, 0.16, 'sine', 0.09, 620 + (n % 4) * 60); };
export const whee = () => { bells([392, 523, 659, 523, 659, 784], 0.1); play('Z3_cheer', 0.25, 0.3, 1.6); };
export const tick = (last: boolean) => tone(last ? 1047 : 784, 0, 0.07, 'sine', 0.1);
export const slam = (s: string) => { play('R7_knock', 0.5, 0, 0, 0.6); if (s[0] === 'S' || s[0] === 'A') bells([1047, 1319, 1568], 0.05, 0.08, 0.06); };
/** one of the presenters says something. Gone if voices are switched off; the words are on the screen anyway */
export function speak(i: number) { if (!prefs.voice) return; const t = LINES[i].t; play(clipOf(i), 0.95); duck(0.35, 0.8 + t.length / 13); }
/** have the next few ready, so that they come out on time */
export const warm = (on: string[]) => { if (prefs.voice) preload(LINES.map((l, i) => (on.includes(l.on) ? clipOf(i) : '')).filter(Boolean)); };

export const TUNES = { theme: ['M1_moon_theme', 'J4_folk'], play: ['M2_moon_climb', 'J2_lofi'], last: ['M3_moon_last', 'M2_moon_climb', 'J2_lofi'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : k === 'ready' || k === 'dash' || v.double || k === 'throw' ? TUNES.last : TUNES.play; }
/** wind, more of it the higher anybody is */
export function air(v: View): Record<string, number> { const top = Math.max(0, ...v.ladders.filter(l => l.st === 'on').map(l => l.pos)), on = v.phase.k === 'ask' || v.phase.k === 'show'; return { Y4_wind: on ? 0.04 + Math.round(Math.min(1, top / 120) * 4) * 0.02 : 0.03 }; }
const NEED = ['Z1_sleighbells', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z5_snowball', 'R7_knock'];

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), y = v.you, z = was.you;
  if (me) { // a phone only speaks up for its owner
    if (!same && (a.k === 'ask' || a.k === 'tally')) bells([784, 1175], 0.1, 0, 0.06);
    if (y && z && y.dash && z.dash && y.dash.i > z.dash.i) { if (y.dash.last) bell(note(5 + (y.dash.right % 10)), 0, 0.12, 0.3); else tone(220, 0, 0.22, 'triangle', 0.13, 165); }
    if (y && z && y.help && !z.help) gift(); return;
  }
  if (same) {
    if (a.k === 'lobby') { preload(NEED); warm(['hello', 'dash']); if (v.players.length > was.players.length) bells([659, 988]); }
    if (a.k === 'dash' && v.dash && was.dash) { const n = Object.keys(v.dash.right).reduce((s, r) => s + v.dash!.right[r], 0), m = Object.keys(was.dash.right).reduce((s, r) => s + was.dash!.right[r], 0); if (n > m) bell(note(5 + (n % 10)), 0, 0.045, 0.25); }
    if (a.k === 'ask') { if (v.done.length > was.done.length) tone(520 + v.done.length * 40, 0, 0.09, 'triangle', 0.08); if (Object.keys(v.ask!.whisper).length > Object.keys(was.ask!.whisper).length) gift(); } return;
  }
  switch (a.k) {
    case 'intro': play('Z1_sleighbells', 0.4); bells([392, 523, 659, 784, 1047], 0.12, 0.1); warm(['dash', 'dashed', 'double']); break;
    case 'ready': bells([523, 659, 784], 0.12); warm(['dashed', 'ask']); break;
    case 'dash': bells([1047, 1568], 0.09); break;
    case 'dashed': bells([784, 988, 1175, 1568], 0.09); cheer(); warm(['ask', 'clue', 'last']); break;
    case 'ask': bells([392, 587, 784], 0.11, 0, 0.07); warm(['near', 'far', 'fell', 'exact', 'spent', 'off', 'used', 'found', 'moon', 'end', 'suit']); break;
    case 'show': tone(131, 0, 1.4, 'triangle', 0.1, 196); break;
    case 'suit': warm(['paws']); break;
    case 'tally': bells([784, 1047], 0.12); break;
    case 'down': bells([392, 494, 587, 784, 988], 0.12); cheer(); warm(['over', 'double', 'dashed']); break;
    case 'over': play('Z1_sleighbells', 0.4); play('Z4_bigcheer', 0.42, 0.2, 4); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.2); break;
  }
}
