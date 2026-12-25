// What happened between two views, as a sound: real ice creaking, cracking and splashing (audio/U*), bells made of glass, and the crowd
// recorded for Champions (audio/Z*). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { CREAK, type View } from './engine';
/** an icicle, tapped */
const chime = (f: number, at = 0, vol = 0.1, len = 1.1) => { tone(f, at, len, 'sine', vol); tone(f * 3.01, at, len * 0.35, 'sine', vol * 0.3); tone(f * 6.2, at, len * 0.12, 'sine', vol * 0.16); };
const chimes = (l: number[], gap = 0.1, at = 0, vol = 0.09) => l.forEach((f, i) => chime(f, at + i * gap, vol));
const low = (at = 0) => { tone(147, at, 0.4, 'triangle', 0.13, 110); tone(98, at + 0.28, 0.8, 'triangle', 0.14, 62); };
const ICE = ['U4_creak', 'U5_crack', 'U6_splash', 'U7_steps', 'Y4_wind', 'Z1_sleighbells', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww'];
/** composed for this game; each falls back to a tune the site already has if its file is missing */
export const TUNES = { theme: ['U1_ice_theme', 'J1_musicbox'], play: ['U2_ice_cross', 'J1_musicbox'], last: ['U3_ice_last', 'U2_ice_cross', 'J1_musicbox'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'finalintro' || k === 'final' || k === 'finalshow' ? TUNES.last : ['lobby', 'intro', 'subject', 'vote', 'over'].includes(k) ? TUNES.theme : TUNES.play; }
/** what is behind it all: the lake: wind over the ice, and water under it */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { Y4_wind: k === 'final' || k === 'finalshow' ? 0.26 : 0.16, B4_lake: k === 'lobby' || k === 'over' ? 0.08 : 0.17 }; }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at), wait = a.k === 'step' || a.k === 'finalshow' ? ((v.until - a.at) * CREAK) / 1000 : 0;
  if (me) { // a phone only speaks up for its owner
    const y = v.you, z = was.you; if (!y) return;
    if (!same && a.k === 'choose' && y.crossing && b.k === 'picked') chimes([784, 1175], 0.12);
    if (!same && a.k === 'call' && y.calling) chime(988, 0, 0.08, 0.5);
    if (y.vote.length && z && !z.vote.length) chimes([659, 988], 0.12);
    if (!same && a.k === 'step' && z && z.call !== null) { if (z.call === a.held) chimes([1047, 1568], 0.09, wait); else low(wait); }
    if (!same && a.k === 'finalshow' && v.last!.got[me]) chimes([1047, 1319, 1568], 0.09, wait);
    return;
  }
  if (same) {
    if (a.k === 'lobby') { preload(ICE); if (v.players.length > was.players.length) chimes([659, 988]); }
    if (v.trip && was.trip && v.trip.at !== was.trip.at) play('U7_steps', 0.7, 0, 0.7);
    if ((a.k === 'call' && v.trip!.done.length > was.trip!.done.length) || (a.k === 'final' && v.last!.done.length > was.last!.done.length)) chime(1319, 0, 0.05, 0.4);
    return;
  }
  switch (a.k) {
    case 'intro': play('Y4_wind', 0.6, 0, 6.5); play('Z1_sleighbells', 0.35, 0.8); chimes([392, 494, 587, 784, 988, 1175], 0.16, 0.4); break;
    case 'subject': play('Y4_wind', 0.35, 0, 4); chimes([587, 784, 988], 0.14); break;
    case 'picked': chimes([392, 494, 587, 784], 0.09); play('Z3_cheer', 0.25, 0.3, 1.8); break;
    case 'choose': if (b.k === 'picked') play('U7_steps', 0.7, 0, 1.4); break;
    case 'call': tone(220, 0, 0.5, 'triangle', 0.12); tone(233, 0.02, 0.5, 'triangle', 0.08); break;
    case 'advice': chimes([784, 659], 0.16); break;
    case 'step':
      play('U7_steps', 0.7, 0, 0.6); play('U4_creak', 1, 0.15, Math.max(0.6, wait)); for (let i = 0; i < 5; i++) tone(70 + i * 5, i * wait * 0.2, 0.16, 'sine', 0.13);
      if (a.held) { chimes([659, 988, 1319, 1976], 0.07, wait, 0.1); if (v.trip!.floes.filter(f => f.st === 2).length % 4 === 0) play('Z3_cheer', 0.3, wait, 1.8); }
      else { play('U5_crack', 1, wait); play('U6_splash', 0.8, wait + 0.18); low(wait + 0.2); play('Z6_aww', 0.35, wait + 0.7); } break;
    case 'ashore': {
      const w = v.trip!.why; if (w === 'fell' || w === 'time') { if (w === 'time') play('U5_crack', 1); play('U6_splash', 1, w === 'time' ? 0.15 : 0, 0, 0.8); low(0.5); play('Z6_aww', 0.45, 0.7); }
      else if (w === 'sleigh') { play('Z1_sleighbells', 0.6); chimes([784, 988, 1175], 0.12, 0.4); play('Z3_cheer', 0.3, 0.8, 1.8); } else { play('Z4_bigcheer', 0.45, 0, 4); chimes([523, 659, 784, 1047, 1319, 1568], 0.1); } break;
    }
    case 'finalintro': play('Y4_wind', 0.8, 0, 8); play('U4_creak', 0.8, 1.2, 0, 0.7); chimes([392, 466, 587, 784], 0.2, 0.6); break;
    case 'final': chimes([587, 880], 0.12); break;
    case 'finalshow': {
      const f = v.last!, ps = Object.keys(f.picks), right = ps.filter(r => f.picks[r] === f.good).length; play('U7_steps', 0.8, 0, 0.8); play('U4_creak', 1, 0.2, Math.max(0.6, wait)); noise(0, wait, 0.05, 160);
      if (right < ps.length) { play('U5_crack', 1, wait); play('U6_splash', 0.9, wait + 0.15); } if (right) { chimes([659, 988, 1319, 1976], 0.07, wait + 0.1); play('Z3_cheer', 0.35, wait + 0.2, 1.8); } else play('Z6_aww', 0.45, wait + 0.6); break;
    }
    case 'over': play('Z1_sleighbells', 0.4); play('Z4_bigcheer', 0.45, 0.2, 4); chimes([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.14); break;
  }
}
