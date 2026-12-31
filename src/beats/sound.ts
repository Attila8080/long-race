// What is heard besides the beats (mixer.ts): the crowd, and a few chimes. Quiet while something is playing, so as not to talk over it.
import { play, preload, tone } from '../party/audio';
import type { View } from './engine';
export const TUNES = { theme: ['N6_beats_theme', 'E7_wrap_theme'] };
/** only between the beats: everywhere else the mixer has the room to itself, and in the Sound Lab nobody wants a tune on their recording */
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'marks' ? TUNES.theme : []; }
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B2_party: k === 'lobby' ? 0.1 : k === 'marks' ? 0.14 : k === 'show' || k === 'band' ? 0.05 : 0 }; }
const NEED = ['Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z7_partyhorn'];
const ding = (l: number[], gap = 0.09, at = 0) => l.forEach((f, i) => { tone(f, at + i * gap, 0.6, 'sine', 0.09); tone(f * 2.76, at + i * gap, 0.25, 'sine', 0.03); });
export function slam(s: string) { tone(95, 0, 0.28, 'triangle', 0.3, 45); if (s[0] === 'S') ding([1047, 1319, 1568, 2093], 0.05, 0.08); else if (s[0] === 'A') ding([1047, 1568], 0.06, 0.08); else if (s[0] === 'E') tone(150, 0.05, 0.4, 'triangle', 0.1, 95); }
export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (same) {
    if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) ding([659, 988]); }
    if (a.k === 'lab' || a.k === 'ear' || a.k === 'make') { if (v.players.filter(p => p.done).length > was.players.filter(p => p.done).length && a.k !== 'ear') ding([784, 1175]); }
    if (a.k === 'band' && v.wish > was.wish) { const n = v.did ? v.did.length : 0, all = n === v.players.length; if (all && n > 1) play('Z4_bigcheer', 0.4, 0, 2.4); else if (n) play('Z3_cheer', 0.3, 0, 1.5); else play('Z6_aww', 0.35); } return;
  }
  switch (a.k) {
    case 'intro': ding([523, 659, 784, 1047]); play('Z3_cheer', 0.25, 0.5, 1.6); break;
    case 'show': if (b.k === 'show') play('Z3_cheer', 0.25, 0, 1); break;
    case 'marks': play('Z4_bigcheer', 0.35, 0.2, 3); break;
    case 'over': play('Z4_bigcheer', 0.5, 0, 3.5); play('Z7_partyhorn', 0.4, 0.8); break;
  }
}
