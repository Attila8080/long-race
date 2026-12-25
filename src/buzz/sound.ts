// What the race sounds like. The TV has the music, the commentary of beeps and cheers, and a swarm of little motors; each phone only its own drone.
import { tone, noise, play, preload } from '../party/audio';
import type { View } from './engine';
const bell = (f: number, at = 0, vol = 0.1, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
export const TUNES = { theme: ['O1_buzz_theme', 'J4_folk'], race: ['O2_buzz_race', 'O1_buzz_theme', 'J3_jazz'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'grid' || k === 'race' ? TUNES.race : TUNES.theme; }
export function air(v: View): Record<string, number> { const k = v.phase.k; return { O3_buzz_drones: k === 'race' ? 0.16 : k === 'grid' ? 0.1 : 0, B2_party: k === 'lobby' || k === 'over' ? 0.12 : 0.07 }; }
export const own = {
  ring: (n: number) => { const f = [523, 587, 659, 784, 880][n % 5]; tone(f, 0, 0.25, 'sine', 0.13); tone(f * 1.5, 0.05, 0.3, 'sine', 0.08); },
  lap: () => bells([784, 988, 1175, 1568], 0.07, 0, 0.11),
  bump: (k: number) => { noise(0, 0.12, 0.2 * k + 0.05, 240); tone(150, 0, 0.14, 'triangle', 0.16 * k + 0.04, 70); },
  gift: () => bells([1047, 1319, 1760], 0.06, 0, 0.1),
  turbo: () => { noise(0, 0.9, 0.22, 900, 0.5); tone(160, 0, 1.1, 'sawtooth', 0.05, 620); },
  snowed: () => { play('Z5_snowball', 0.8); noise(0.02, 0.3, 0.25, 700); },
  saved: () => { tone(880, 0, 0.3, 'sine', 0.12, 1760); }, bubble: () => tone(440, 0, 0.35, 'sine', 0.1, 1100), throwIt: () => tone(700, 0, 0.25, 'triangle', 0.1, 200),
};
let beeped = -1, seen = 0;
/** called for every picture on the TV: the start lights keep time by themselves */
export function lights(v: View, now: number, until: number) { if (v.phase.k !== 'grid') { beeped = -1; return; } const n = Math.ceil((until - now) / 1000); if (n !== beeped && n <= 3 && n > 0) tone(440, 0, 0.22, 'square', 0.07); beeped = n; }
export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (!same) switch (a.k) {
    case 'intro': play('Z1_sleighbells', 0.4); bells([392, 494, 587, 784], 0.13, 0.2); preload(['Z3_cheer', 'Z4_bigcheer', 'Z5_snowball', 'Z6_aww', 'Z7_partyhorn']); break;
    case 'race': tone(880, 0, 0.7, 'square', 0.08); play('Z3_cheer', 0.35); noise(0.05, 1.4, 0.12, 700, 0.5); break;
    case 'result': bells([523, 659, 784, 1047], 0.12); break;
    case 'over': play('Z4_bigcheer', 0.45); play('Z7_partyhorn', 0.4, 0.6); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.3); break;
  } else if (a.k === 'lobby' && v.players.length > was.players.length) bells([659, 988]);
  const top = v.notes.length ? v.notes[v.notes.length - 1].n : 0; if (top < seen || (!same && a.k === 'intro')) seen = 0;
  for (const n of v.notes) { if (n.n <= seen) continue; seen = n.n; if (n.k === 'snow') { play('Z5_snowball', 0.55); play('Z6_aww', 0.25, 0.3); } else if (n.k === 'turbo') noise(0, 0.8, 0.12, 1000, 0.5); else if (n.k === 'miss') tone(900, 0, 0.3, 'sine', 0.08, 1700); else if (n.k === 'fin') { bells([784, 1047, 1319], 0.08); play(v.players.filter(p => p.fin).length < 2 ? 'Z4_bigcheer' : 'Z3_cheer', 0.4); } }
}
