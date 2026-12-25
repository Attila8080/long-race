// What happened between two views, as a sound: wooden pegs, handbells and birdsong, a cat, and the crowd recorded for Champions (audio/Z*).
// me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { T, type View } from './engine';
import { WEDGES } from './wheel';
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.35); tone(f * 5.4, at, len * 0.2, 'sine', vol * 0.18); };
const bells = (l: number[], gap = 0.12, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
/** a robin's phrase: quick, high and never quite the same */
const chirp = (at = 0, n = 5, vol = 0.05) => { for (let i = 0; i < n; i++) { const f = 2600 + Math.random() * 2200; tone(f, at + i * 0.1, 0.09, 'sine', vol, f * (0.7 + Math.random() * 0.7)); } };
const flop = (at = 0) => { tone(196, at, 0.35, 'triangle', 0.13, 140); tone(147, at + 0.3, 0.6, 'triangle', 0.13, 92); };
const roll = (n: number, at = 0) => { for (let i = 0; i < n; i++) noise(at + i * 0.055, 0.05, 0.08 + (0.16 * i) / n, 210, 1.5); };
const crowd = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.4 : 0.3, at, big ? 4 : 1.8), aww = (at = 0) => play('Z6_aww', 0.35, at);
const wind = () => { for (let i = 0; i < 4; i++) noise(i * 0.35, 0.7, 0.16, 420 + i * 130, 2); };
/** a peg going past the pointer. fast: 1 at full tilt, 0 when nearly still */
export const peg = (fast: number) => { noise(0, 0.03, 0.22 - fast * 0.1, 1900 - fast * 500, 2.5); tone(780 + fast * 240, 0, 0.035, 'square', 0.03); };
export const TUNES = { theme: ['F1_robin_theme', 'J4_folk'], play: ['F2_robin_play', 'J1_musicbox'], final: ['F3_robin_final', 'V8_mince_final'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : k === 'finalintro' || k === 'pick' || k === 'final' || k === 'finalshow' ? TUNES.final : TUNES.play; }
/** what is behind it all: the garden in the snow */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { B5_garden: k === 'lobby' || k === 'over' ? 0.26 : 0.18, Y4_wind: 0.05 }; }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (me) { // a phone only speaks up for its owner
    if (!same && (a.k === 'turn' || a.k === 'buzzed' || a.k === 'solve') && a.by === me) bells([784, 1175], 0.12);
    const y = v.you, z = was.you; if (!y || !z) return; if (y.noteN !== z.noteN) tone(160, 0, 0.22, 'triangle', 0.14); if (y.egg && !z.egg) { bell(1047, 0, 0.08); chirp(0.15, 3); } if (y.fin && z.fin && y.fin.state === 'won' && z.fin.state === 'go') bells([523, 659, 784, 1047, 1319], 0.09); return;
  }
  const eggs = (x: View) => x.players.filter(p => p.egg).length;
  if (same || eggs(v) > eggs(was)) {
    if (a.k === 'lobby') { preload(['Z1_sleighbells', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'F4_meow', 'F5_hiss', 'F6_robin']); if (v.players.length > was.players.length) { bells([659, 988]); chirp(0.2); } }
    if (eggs(v) > eggs(was)) { bell(1319, 0, 0.07); chirp(0.12, 3); } const busy = (x: View) => Object.keys(x.final || {}).filter(r => x.final![r].busy).length; if ((a.k === 'final' || a.k === 'pick') && busy(v) < busy(was)) bell(1568, 0, 0.09); if (same) return;
  }
  switch (a.k) {
    case 'intro': play('F6_robin', 0.6); play('Z1_sleighbells', 0.35, 1.2); bells([392, 523, 659, 784, 659, 784, 1047], 0.14, 1); break;
    case 'round': chirp(0, 6); bells([523, 659, 784], 0.13, 0.3); break;
    case 'toss': tone(v.board!.quick ? 620 : 520, 0, 0.12, 'triangle', 0.1); break;
    case 'buzzed': tone(233, 0, 0.5, 'sawtooth', 0.09); break;
    case 'wrong': flop(); aww(0.3); break;
    case 'turn': tone(660, 0, 0.12, 'triangle', 0.07); break;
    case 'letter': bells([784, 988], 0.09); break;
    case 'hit': for (let i = 0; i < a.n; i++) bell(659 * Math.pow(1.122, i), (i * T.letterUp) / 1000 + 0.2, 0.13, 1.2); if (a.gift) { const t = (a.n * T.letterUp) / 1000 + 0.6; roll(6, t); bells([784, 1047, 1319, 1568], 0.08, t + 0.4); } if (a.gain >= 150) crowd((a.n * T.letterUp) / 1000 + 0.3); break;
    case 'miss': flop(); if (a.saved) bells([784, 1047], 0.12, 1); break;
    case 'bad': if (WEDGES[a.w].k === 'cat') { play('F4_meow', 0.7); play('F5_hiss', 0.6, 1.3); aww(1.6); } else { wind(); if (a.saved) bells([784, 1047], 0.12, 1.4); } break;
    case 'solve': roll(10); break;
    case 'dusk': play('X4_owl', 0.5); bells([659, 587, 494, 392], 0.3, 0.4); break;
    case 'solved': if (v.board!.won) { bells([523, 659, 784, 1047, 1319], 0.09); chirp(0.5, 7); crowd(0.2, !v.board!.quick); } else { flop(); aww(0.3); } break;
    case 'score': bells([392, 494, 587], 0.12); break;
    case 'finalintro': roll(26); bells([392, 494, 587, 784], 0.14, 1.4); break;
    case 'pick': case 'final': bells([1047, 1319], 0.12); play('Z1_sleighbells', 0.3); break;
    case 'finalshow': roll(30, 0.8); if (Object.keys(v.final!).some(r => v.final![r].won)) { bells([523, 659, 784, 1047, 1319], 0.09, 3); crowd(3, true); } else { flop(3); aww(3.2); } break;
    case 'over': play('Z1_sleighbells', 0.4); crowd(0.2, true); play('F6_robin', 0.5, 1.5); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.14); break;
  }
}
