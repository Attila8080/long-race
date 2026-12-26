// What is heard besides the songs (deck.ts): paper, the crowd, and the pads under people's thumbs.
import { play, preload, tone } from '../party/audio';
import type { View } from './engine';
import { ROUNDS, shown } from './rounds';
export const TUNES = { theme: ['E7_wrap_theme', 'V9_champions_play', 'J2_lofi'] };
/** the one sliding note of the record round, a little higher or lower for each way it is swiped */
export const SWIPE = [1.15, 0.9, 1, 0.8];
/** the four pads, and the slide */
export const PAD_SOUNDS = ['I1_wrap_bell', 'I2_wrap_ho', 'I3_wrap_clap', 'I4_wrap_pop', 'I5_wrap_slide'];
/** nothing under a song: the deck plays that */
export function tune(v: View): string[] { return v.phase.k === 'song' || v.phase.k === 'check' ? [] : TUNES.theme; }
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B2_party: k === 'lobby' || k === 'over' ? 0.12 : k === 'marks' ? 0.16 : 0 }; }
const NEED = ['Z5_pages', 'P4_snip', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww'];
export const paper = (vol = 0.5, at = 0) => play('Z5_pages', vol, at, 1.3, 1.25);
const ding = (l: number[], gap = 0.1, at = 0) => l.forEach((f, i) => { tone(f, at + i * gap, 0.7, 'sine', 0.09); tone(f * 2.76, at + i * gap, 0.3, 'sine', 0.03); });
/** the crowd speaks up after a line that was shown first; in a live round only when the music stops for a dance, so as not to talk over the rapper */
const cheer = (v: View) => shown(ROUNDS[v.set[v.round] || 0]) || (v.was!.line + 1) % 6 === 0;
/** a grade landing, and the shine on a good one */
export function slam(s: string) { tone(95, 0, 0.28, 'triangle', 0.3, 45); if (s[0] === 'S') ding([1047, 1319, 1568, 2093], 0.05, 0.08); else if (s[0] === 'A') ding([1047, 1568], 0.06, 0.08); else if (s[0] === 'E') tone(150, 0.05, 0.4, 'triangle', 0.1, 95); }
/** the TV's own noises, when the view changes */
export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (same) {
    if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) ding([659, 988]); }
    if (v.was && (!was.was || was.was.line !== v.was.line) && cheer(v)) { const r = v.was.room; if (r > 0.75) play('Z4_bigcheer', 0.35, 0, 2.2); else if (r > 0.45) play('Z3_cheer', 0.25, 0, 1.4); else if (r < 0.2) play('Z6_aww', 0.35); } return;
  }
  switch (a.k) {
    case 'check': ding([523, 659, 784]); break;
    case 'intro': paper(0.7); paper(0.6, 0.9); play('Z3_cheer', 0.25, 2.2, 1.6); break;
    case 'marks': paper(0.6); play('Z4_bigcheer', 0.35, 0.3, 3); ding([523, 659, 784, 1047], 0.1, 0.5); break;
    case 'over': paper(0.6); play('Z4_bigcheer', 0.5, 0.2, 4); ding([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.12, 0.4); break;
  }
}
