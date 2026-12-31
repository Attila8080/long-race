// What happened between two views, as a sound: baubles that ring and crack, a heart in the dark, gold, and a claw. The tunes are in compose.mjs, and Madame Magpie
// is recorded by voices.mjs.
import { tone, noise, play, preload, duck, readyVoice, speakClip } from '../party/audio';
import { prefs } from '../soundprefs';
import type { View } from './engine';
import { cue } from './lines';
export const TUNES = { theme: ['G2_gold_theme', 'Q1_lobby'], talk: ['G3_gold_talk', 'J3_jazz'], choose: ['G4_gold_choose'] };
/** nothing at all while the choices are being shown: you should hear people breathe */
export function tune(v: View): string[] { switch (v.phase.k) { case 'reveal': case 'lastreveal': return []; case 'choose': case 'lastchoose': return TUNES.choose; case 'race': case 'raced': case 'claim': case 'pick': case 'open': case 'talk': case 'settle': case 'lasttalk': case 'lastintro': return TUNES.talk; default: return TUNES.theme; } }
export function air(v: View): Record<string, number> { return v.phase.k === 'reveal' || v.phase.k === 'lastreveal' ? { Z8_drone: 0.2 } : { Z1_fire: 0.07 }; }
const NEED = ['Z7_glass', 'Z6_gasp', 'Z6_aww', 'Z4_bigcheer', 'Z3_cheer', 'X8_laugh', 'Y2_stab', 'Z8_drone', 'Z1_fire', 'Y1_whisper'];
const bell = (f: number, at = 0, vol = 0.09, len = 1) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.28); }, bells = (l: number[], gap = 0.1, at = 0, vol = 0.08) => l.forEach((f, i) => bell(f, at + i * gap, vol));
const boom = (at = 0, vol = 0.3) => { tone(70, at, 1.3, 'sine', vol, 38); noise(at, 0.4, vol * 0.5, 150, 0.8); };
export const beat = (vol = 1) => { tone(62, 0, 0.17, 'sine', 0.34 * vol, 38); tone(54, 0.24, 0.15, 'sine', 0.24 * vol, 34); };
export const gold = (n = 7, at = 0) => { for (let i = 0; i < n; i++) bell(1500 + ((i * 7) % 5) * 270, at + i * 0.07, 0.045, 0.3); };
/** a bauble comes open */
export const crack = (coal: boolean, lie: boolean) => { play('Z7_glass', 0.4, 0, 0, 1.25); if (coal) { boom(0.03, 0.4); play('Z6_aww', 0.35, 0.3); } else gold(6, 0.05); if (lie) { tone(233, 0.45, 0.45, 'sawtooth', 0.05, 175); tone(196, 0.75, 0.7, 'sawtooth', 0.05, 139); play('Z6_gasp', 0.5, 0.3); } };
export const drum = (secs: number) => { for (let t = 0; t < secs; t += 0.075) noise(t, 0.07, 0.08 + 0.18 * (t / secs), 210, 1); };
export const shown = (m: 'share' | 'snatch') => { play('Z7_glass', 0.5); duck(0.1, 3); if (m === 'share') bells([523, 659, 784, 1047], 0.09, 0.05, 0.1); else { boom(0, 0.55); play('Y2_stab', 0.9, 0, 2.5); noise(0.05, 0.3, 0.5, 2600, 2); } };
export const outcome = (snatched: number) => { if (snatched === 0) { play('Z4_bigcheer', 0.4, 0, 3.5); gold(12, 0.1); } else if (snatched === 1) { play('X8_laugh', 0.5, 0.1, 3); gold(16, 0.3); play('Z6_gasp', 0.5); } else { play('Z6_aww', 0.55); boom(0.1); tone(196, 0.3, 1.3, 'triangle', 0.14, 98); } };
export const tick = (last: boolean) => tone(last ? 880 : 660, 0, 0.07, 'sine', 0.08);
/** Madame Magpie. Gone if voices are off, in the game or on this screen; her words are on the picture anyway */
export function speak(v: View, late: boolean, always: boolean) { const c = cue(v, late); if (c && v.settings.voice && prefs.voice) speakClip(c.clip, always); }
export function soon(v: View) { const c = cue(v, true); if (c && v.settings.voice && prefs.voice) readyVoice(c.clip); }

export function sounds(v: View, was: View) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), r = v.round, z = was.round;
  if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) bells([659, 988]); return; }
  if (!same) switch (a.k) {
    case 'intro': preload(NEED); bells([440, 523, 659, 880], 0.14); return; case 'race': bells([784, 988, 784, 988, 1175], 0.09); return; case 'raced': bells(v.race!.best < 0 ? [392, 330] : [659, 784, 988, 1319], 0.1); return; case 'claim': bells([659, 880, 1175], 0.13); return; case 'pick': bells([587, 494], 0.22); return; case 'open': boom(0, 0.2); return; case 'talk': case 'lasttalk': bells([440, 440], 0.3, 0, 0.1); return;
    case 'choose': case 'lastchoose': boom(0, 0.4); bells([440, 415, 392], 0.25, 0.1, 0.07); return; case 'reveal': case 'lastreveal': boom(0, 0.35); return; case 'settle': gold(5, 0.3); return; case 'lastintro': boom(); bells([294, 440, 587, 880], 0.22, 0.2); return; case 'over': play('Z4_bigcheer', 0.4, 0, 4); bells([440, 554, 659, 880, 1109], 0.12, 0, 0.1); return; default: return;
  }
  if (v.race && was.race && v.race.done.filter(Boolean).length > was.race.done.filter(Boolean).length) bell(1047, 0, 0.06, 0.3);
  if (!r || !z) return; const n = (l: boolean[]) => l.filter(Boolean).length;
  if (n(r.claimed) > n(z.claimed) || n(r.in) > n(z.in)) bell(784, 0, 0.06, 0.4); if (n(r.called) > n(z.called)) tone(520, 0, 0.08, 'triangle', 0.05); if (n(r.looked) > n(z.looked)) { play('Y1_whisper', 0.6, 0, 1.6); tone(311, 0, 0.9, 'triangle', 0.09, 294); } if (r.whispers > z.whispers) play('Y1_whisper', 0.35, 0, 1);
  const c = r.chat[r.chat.length - 1]; if (c && !z.chat.some(x => x.id === c.id)) { if (c.k === 'warn') { tone(196, 0, 0.3, 'triangle', 0.1); tone(185, 0.12, 0.3, 'triangle', 0.09); } else if (c.k === 'promise') bells([523, 659], 0.1, 0, 0.07); else tone(392, 0, 0.2, 'triangle', 0.08, 440); }
}
