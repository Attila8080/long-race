// What happened between two views, as a sound: clockwork, bells and springs, and the site's own crowd. me = this phone's player, or '' for the TV.
// The tunes are in compose.mjs, Tock's voice in voices.mjs.
import { tone, noise, play, preload, readyVoice, speakClip } from '../party/audio';
import { prefs } from '../soundprefs';
import type { View } from './engine';
import { cue } from './lines';
const bell = (f: number, at = 0, vol = 0.1, len = 0.8) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.3); };
const bells = (l: number[], gap = 0.09, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
/** the stopwatch itself: tick, tock. In the red every second has a thump under it */
export const tick = (n: number, red: boolean) => { tone(n % 2 ? 1900 : 1500, 0, 0.035, 'square', red ? 0.06 : 0.035); noise(0, 0.03, red ? 0.12 : 0.07, 3200, 2); if (red) { tone(84, 0, 0.16, 'sine', 0.3, 48); tone(84, 0.2, 0.14, 'sine', 0.18, 48); } };
/** the last three */
export const pip = (n: number) => tone(n === 1 ? 1320 : 880, 0, 0.16, 'triangle', 0.14);
/** time going back on: a ratchet and a rising run */
export const rewind = (secs: number) => { const n = Math.min(16, 4 + secs * 2); for (let i = 0; i < n; i++) { noise(i * 0.045, 0.03, 0.11, 1800 + i * 160, 3); tone(330 * Math.pow(2, i / 9), i * 0.045, 0.07, 'triangle', 0.08); } bells([1047, 1568], 0.08, n * 0.045, 0.1); };
export const ratchet = (n: number) => { noise(0, 0.03, 0.09, 1500 + (n % 12) * 150, 3); };
export const alarm = () => { for (let i = 0; i < 18; i++) { tone(i % 2 ? 1760 : 1480, i * 0.055, 0.05, 'square', 0.045); bell(i % 2 ? 2093 : 1865, i * 0.055, 0.035, 0.12); } };
export const land = (n: number) => bell(520 + n * 60, 0, 0.08, 0.4);
export const slam = (s: string) => { play('R7_knock', 0.5, 0, 0, 0.6); if (s[0] === 'S' || s[0] === 'A') bells([1047, 1319, 1568], 0.05, 0.08, 0.06); };
export const cheer = () => play('Z3_cheer', 0.3, 0, 1.8);
const NEED = ['Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'R7_knock'];
/** Tock speaks. always: see speakClip */
export function speak(v: View, always: boolean) { const c = cue(v); if (c && prefs.voice) speakClip(c.clip, always, 1.5); }

export const TUNES = { theme: ['I6_ticked_theme', 'Q1_lobby'], play: ['I7_ticked_play', 'T7_think'], red: ['I8_ticked_red', 'I7_ticked_play', 'T8_final'] };
export const inRed = (v: View) => v.clock <= 10 * v.sec && ['ask', 'show', 'wind', 'wound', 'gasp', 'saved'].includes(v.phase.k);
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' || k === 'done' ? TUNES.theme : k === 'dead' || k === 'gasp' ? [] : inRed(v) || k === 'wind' ? TUNES.red : TUNES.play; }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), y = v.you, z = was.you;
  if (me) { // a phone only speaks up for its owner
    if (same || !y) return; const g = a.k === 'show' ? v.ask!.got![me] : null; if (g) { if (g.ok) bells([784, 1047, 1319], 0.06, 0, 0.09); else tone(196, 0, 0.3, 'triangle', 0.14, 130); } return;
  }
  if (same) {
    if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) bells([659, 988]); }
    if ((a.k === 'ask' || a.k === 'dead') && v.done.length > was.done.length) tone(600 + v.done.length * 60, 0, 0.08, 'triangle', 0.08);
    if (a.k === 'wind' && v.wind && was.wind && v.wind.total > was.wind.total) for (let i = 0; i < 3; i++) setTimeout(() => ratchet(v.wind!.total + i), i * 60);
    return;
  }
  const next = cue(v); if (next && prefs.voice) readyVoice(next.clip);
  switch (a.k) {
    case 'intro': bells([392, 523, 659, 784, 1047], 0.11, 0.1); break;
    case 'card': bells([523, 784, 1047], 0.1); noise(0, 0.3, 0.15, 900); break;
    case 'dead': bells([660, 660], 0.3, 0, 0.07); break;
    case 'deadshow': cheer(); break;
    case 'ask': noise(0, 0.14, 0.12, 1400, 1); tone(420, 0, 0.12, 'triangle', 0.08, 840); break;
    case 'show': { const g = v.ask!.got!, ok = Object.keys(g).filter(r => g[r].ok).length; if (ok) bells([784, 988, 1175], 0.06, 0, 0.09); else { tone(180, 0, 0.4, 'sawtooth', 0.07, 90); play('Z6_aww', 0.3); } if (v.clock <= 0) alarm(); break; }
    case 'wind': alarm(); break;
    case 'wound': if (v.wind!.secs) cheer(); break;
    case 'gasp': [0, 0.9, 1.8, 2.7].forEach(t => tone(72, t, 0.3, 'sine', 0.32, 44)); break;
    case 'saved': cheer(); break;
    case 'done': alarm(); play('Z3_cheer', 0.35, 0.9, 2.2); break;
    case 'over': play('Z4_bigcheer', 0.42, 0.2, 4); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.12, 0.2); break;
  }
}
