// What happened between two views, as a sound: the castle's bells, doors and wind, a heart that beats or cracks. Soft, with nothing scratchy.
// The tunes are in compose.mjs and Sir Antlers is recorded by voices.mjs. me = this phone's player, or '' for the TV.
import { tone, noise, play, preload, readyVoice, speakClip } from '../party/audio';
import { prefs } from '../soundprefs';
import type { View } from './engine';
import { ahead, cue } from './lines';

const bell = (f: number, at = 0, vol = 0.1, len = 1.3) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.4, 'sine', vol * 0.28); tone(f * 0.5, at, len * 0.8, 'sine', vol * 0.4); };
const bells = (l: number[], gap = 0.11, at = 0, vol = 0.08) => l.forEach((f, i) => bell(f, at + i * gap, vol));
const pluck = (f: number, at = 0, vol = 0.1) => { tone(f, at, 0.4, 'triangle', vol); tone(f * 2, at, 0.15, 'sine', vol * 0.4); };
const coin = (at = 0, vol = 0.05) => { tone(1568, at, 0.12, 'sine', vol); tone(2093, at + 0.06, 0.3, 'sine', vol); };
const beat = (at = 0, vol = 0.3) => { tone(62, at, 0.16, 'sine', vol, 42); tone(56, at + 0.24, 0.2, 'sine', vol * 0.8, 38); };
const boom = (at = 0) => { tone(73, at, 1.6, 'sine', 0.26, 44); noise(at, 0.5, 0.12, 160, 0.8); };
/** ice taking hold: small high bells tumbling upwards over a breath of wind */
const freeze = (at = 0) => { for (let i = 0; i < 12; i++) tone(1400 + i * 170 + (i % 3) * 90, at + i * 0.06, 0.35, 'sine', 0.035); noise(at, 1.2, 0.05, 5200, 0.6); };
/** a dial turning a notch, and the bolts of the vault */
const clack = (at = 0) => { noise(at, 0.04, 0.2, 2400, 3); tone(330, at, 0.07, 'square', 0.03, 220); };
const bolts = (at = 0) => [0, 0.14, 0.28].forEach(d => { noise(at + d, 0.09, 0.22, 420, 1.2); tone(98, at + d, 0.16, 'triangle', 0.2, 70); });
/** a sack put down on the far side, and one going through the ice */
export const thud = () => { noise(0, 0.1, 0.16, 300, 1); tone(120, 0, 0.18, 'sine', 0.22, 80); coin(0.06); };
export const splash = () => { noise(0, 0.08, 0.3, 3800, 1); noise(0.06, 0.9, 0.24, 700, 0.7); tone(180, 0.05, 0.6, 'sine', 0.18, 60); };
export const flip = () => { noise(0, 0.05, 0.22, 1700, 1); pluck(262, 0.02, 0.09); };
export const dig = (x: string) => { noise(0, 0.12, 0.16, 900, 0.8); if (+x) { coin(0.1); if (+x > 30) coin(0.24); } else if (x === 'bottle' || x === 'lantern') bells([659, 880, 1175], 0.08, 0.1); else tone(150, 0.08, 0.2, 'triangle', 0.1, 100); };
export const revealWarm = () => { beat(); beat(0.7); bells([392, 330, 262], 0.22, 0.1, 0.1); play('Z6_aww', 0.32, 0.5); };
export const revealCold = () => { freeze(); boom(); bells([523, 659, 784, 1047], 0.1, 0.6, 0.09); play('Z4_bigcheer', 0.34, 0.7, 3.5); };
export const hush = () => { boom(); play('Z9_door', 0.6, 0.2); };
export const truth = () => { play('Y4_wind', 0.25, 0, 3); boom(); };
export const said = (empty: boolean) => { if (empty) { tone(233, 0, 0.5, 'triangle', 0.12, 208); tone(277, 0, 0.5, 'triangle', 0.08, 247); } else pluck(440, 0, 0.07); };
export const tick = (last: boolean) => tone(last ? 880 : 660, 0, 0.07, 'sine', 0.09);
/** Sir Antlers. Gone if voices are off, in the game or on this screen; his words are on the picture anyway */
export function speak(v: View, late: boolean, always: boolean) { const c = cue(v, late); if (c && v.settings.voice && prefs.voice) speakClip(c.clip, always, 2.5); }
/** fetch what he may say next, so that he starts on time */
export function soon(v: View) { if (!v.settings.voice || !prefs.voice) return; const c = v.phase.k === 'out' || v.phase.k === 'over' ? cue(v, true) : null; if (c) readyVoice(c.clip); ahead(v).forEach(readyVoice); }

export const TUNES = { theme: ['C1_cold_theme', 'J1_musicbox'], table: ['C2_cold_table', 'J2_lofi'], night: ['C3_cold_night', 'J1_musicbox'] };
export function tune(v: View): string[] { switch (v.phase.k) { case 'talk': case 'vote': case 'votes': case 'tie': case 'say': case 'told': case 'crack': return TUNES.table; case 'bed': case 'night': case 'whisper': case 'dawn': case 'out': case 'fire': case 'fireshow': case 'fireintro': case 'carry': return TUNES.night; default: return TUNES.theme; } }
/** the fire in the hall by day, and wind round the towers at night */
export function air(v: View): Record<string, number> { const k = v.phase.k, dark = ['bed', 'night', 'whisper', 'out'].includes(k); return { Z1_fire: dark ? 0 : 0.16, Y4_wind: dark ? 0.14 : 0.02 }; }
const NEED = ['Z9_door', 'Z6_aww', 'Z4_bigcheer', 'Z3_cheer', 'Y4_wind'];

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), y = v.you, z = was.you;
  if (me) { // a phone only speaks up for its owner, and never in a way that gives anything away
    if (!same && ['job', 'say', 'night', 'talk', 'vote', 'fire', 'share', 'crack', 'carry'].includes(a.k)) bells([587, 880], 0.1, 0, 0.05);
    if (y && z && y.job && z.job) { Object.keys(y.job.box).forEach(n => { if (!(+n in z.job!.box)) dig(y.job!.box[+n]); }); } return;
  }
  if (same) {
    if (a.k === 'lobby') { preload(NEED); if (v.players.length > was.players.length) bells([587, 880]); }
    if (a.k === 'talk' && v.chat.length && (!was.chat.length || v.chat[v.chat.length - 1].id !== was.chat[was.chat.length - 1].id)) { const c = v.chat[v.chat.length - 1]; if (c.k === 'accuse') { pluck(196, 0, 0.12); pluck(185, 0.12, 0.1); } else if (c.k === 'claim') bells([440, 415], 0.14, 0, 0.09); else pluck(330, 0, 0.07); }
    if (a.k === 'job' && v.job && was.job) { const n = (x: View) => sum(x); if (n(v) > n(was)) { if (v.job.k === 'hunt') noise(0, 0.08, 0.06, 1100, 1); else pluck(v.job.k === 'ice' ? 392 : 330, 0, 0.05); } }
    if (a.k === 'crack' && v.job && was.job) { if (v.job.tried.length > was.job.tried.length) { bolts(); tone(147, 0.5, 0.9, 'triangle', 0.14, 110); } else if (v.job.dials.join() !== was.job.dials.join()) clack(); else if (Object.keys(v.job.doubts).length > Object.keys(was.job.doubts).length) pluck(208, 0, 0.05); } return;
  }
  switch (a.k) {
    case 'intro': boom(); play('Z9_door', 0.5, 0.3); bells([294, 440, 587, 698], 0.18, 0.4); break;
    case 'heart': beat(); beat(1); beat(2); break;
    case 'jobintro': bells([440, 587, 698, 880], 0.12); break;
    case 'crack': bells([294, 349, 440], 0.2, 0, 0.07); break;
    case 'carry': play('Y4_wind', 0.3, 0, 5); bells([440, 392], 0.4, 0.2, 0.06); break;
    case 'jobshow': { const j = v.job; if (!j) break; if (j.k === 'ice') break; if (j.k === 'vault') { bolts(); if (!j.open) { boom(0.5); break; } play('Z9_door', 0.5, 0.45); } for (let i = 0; i < 7; i++) coin(0.6 + i * 0.14, 0.04); bells([587, 698, 880, 1175], 0.12, 1.2); if (j.kept) tone(208, 2.2, 0.6, 'triangle', 0.1, 175); break; }
    case 'bed': bells([587, 523, 440, 349], 0.3, 0, 0.07); break;
    case 'night': boom(); play('Z9_door', 0.35, 2.4); break;
    case 'whisper': noise(0, 1.6, 0.05, 2600, 2); bells([466, 440], 0.4, 0.2, 0.06); break;
    case 'dawn': bells([294, 370, 440, 587], 0.16, 0, 0.07); if (v.nights[v.nights.length - 1].frozen) { freeze(1.2); play('Z6_aww', 0.25, 1.6); } else bells([740, 880, 1175], 0.12, 1.1, 0.06); break;
    case 'talk': bells([294, 294], 0.5, 0, 0.12); break;
    case 'vote': beat(); beat(0.9); bells([440, 415, 392], 0.2, 0.1, 0.07); break;
    case 'votes': if (v.cards.length) flip(); break;
    case 'tie': bells([440, 466, 440, 466], 0.13); break;
    case 'out': boom(); play('Z9_door', 0.7, 0.3); beat(2.6); beat(3.4); beat(4.1); break;
    case 'fireintro': boom(); bells([294, 349, 440], 0.3, 0.3); break;
    case 'fire': beat(); beat(1); break;
    case 'fireshow': noise(0, 1.4, 0.16, 700, 0.6); if (v.fires && v.fires.again) { tone(147, 0.2, 1.4, 'triangle', 0.14, 110); boom(0.2); } else bells([587, 740, 880, 1175], 0.12, 0.3); break;
    case 'over': beat(); beat(0.9); beat(1.7); break;
  }
}
const sum = (v: View) => Object.keys(v.job!.got).reduce((n, r) => n + v.job!.got[r], 0);
