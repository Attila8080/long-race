// What happened between two views, as a sound: sleigh bells, handbells and a kitchen timer, with a crowd recorded for Champions (audio/Z*).
// me = this phone's player, or '' for the TV.
import { tone, noise, play, preload } from '../party/audio';
import { FIN_PIES, T, type View } from './engine';
/** a handbell: a note with the shimmer of a struck bell */
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.35); tone(f * 5.4, at, len * 0.2, 'sine', vol * 0.18); };
const bells = (l: number[], gap = 0.12, at = 0, vol = 0.09) => l.forEach((f, i) => bell(f, at + i * gap, vol));
const sleigh = (n: number, at = 0, gap = 0.17, vol = 0.13) => { for (let i = 0; i < n; i++) { noise(at + i * gap, 0.09, vol * (i % 2 ? 0.6 : 1), 7600, 5); noise(at + i * gap, 0.06, vol * 0.7, 10400, 6); } };
const roll = (n: number, at = 0) => { for (let i = 0; i < n; i++) noise(at + i * 0.055, 0.05, 0.08 + (0.16 * i) / n, 210, 1.5); };
const flop = (at = 0) => { tone(196, at, 0.35, 'triangle', 0.13, 140); tone(147, at + 0.3, 0.6, 'triangle', 0.13, 92); };
const ding = (at = 0) => { bell(2093, at, 0.13, 1.4); bell(2637, at + 0.02, 0.06, 1.1); }; // the oven timer
const cheer = (at = 0) => { bells([523, 659, 784, 1047, 1319], 0.09, at); sleigh(8, at + 0.1); };
/** the room joins in: a few friends, or the whole theatre */
const crowd = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.4 : 0.3, at, big ? 4 : 1.8), aww = (at = 0) => play('Z6_aww', 0.35, at);
/** its own tunes, best first; each falls back to one the site already has until its file is in audio/ */
export const TUNES = { theme: ['V6_mince_theme', 'J4_folk'], play: ['V7_mince_play', 'J1_musicbox'], final: ['V8_mince_final', 'V7_mince_play', 'J1_musicbox'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : k === 'finalintro' || k === 'final' || k === 'finalshow' ? TUNES.final : TUNES.play; }
/** what is behind it all: the kitchen: a fire in the range and something on the boil */
export function air(v: View): Record<string, number> { const k = v.phase.k; return k === 'lobby' || k === 'over' ? { Z1_fire: 0.18 } : { Z1_fire: 0.14, Z4_pot: k === 'final' || k === 'race' ? 0.21 : 0.11 }; }

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, tv = !me, same = a.k === b.k && (!('at' in a) || !('at' in b) || a.at === b.at);
  if (me) { // a phone only speaks up for its owner
    if (!same && (a.k === 'turn' || a.k === 'buzzed') && a.by === me) bells([784, 1175], 0.12);
    const y = v.you, z = was.you; if (y && z && y.noteN !== z.noteN) tone(160, 0, 0.22, 'triangle', 0.14);
    if (y && z && y.fin && z.fin && y.fin.pies > z.fin.pies) cheer(); return;
  }
  if (same) {
    if (a.k === 'lobby') preload(['Z1_sleighbells', 'Z2_hohoho', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww']);
    if (a.k === 'lobby' && v.players.length > was.players.length) { bells([659, 988]); sleigh(3); }
    if (a.k === 'race') { const n = (x: View) => Object.keys(x.runs || {}).reduce((t, r) => t + x.runs![r].marks.length, 0), w = (x: View) => Object.keys(x.runs || {}).filter(r => x.runs![r].pies).length; if (w(v) > w(was)) ding(); else if (n(v) > n(was)) tone(520, 0, 0.12, 'triangle', 0.07); }
    if (a.k === 'final') { const n = (x: View) => Object.keys(x.final || {}).reduce((t, r) => t + x.final![r].step, 0); if (n(v) > n(was)) ding(); }
    return;
  }
  switch (a.k) {
    case 'intro': play('Z1_sleighbells', 0.4); play('Z2_hohoho', 0.7, 2); bells([392, 523, 659, 784, 659, 784, 1047], 0.14); break;
    case 'round': sleigh(6); bells([523, 659, 784], 0.13); break;
    case 'turn': tone(660, 0, 0.12, 'triangle', 0.07); break;
    case 'race': sleigh(4); bells([784, 784, 1047], 0.18); break;
    case 'shown': { // one note a letter, as it turns over; the TV waits the same time
      const r = v.word!.rows[v.word!.rows.length - 1]; if (!r.w) { flop(); break; }
      r.m.split('').forEach((m, i) => { const t = (i * T.flip) / 1000 + 0.15; if (m === '2') bell(784 + i * 98, t, 0.14, 0.7); else if (m === '1') tone(523, t, 0.25, 'triangle', 0.13); else tone(165, t, 0.16, 'triangle', 0.12); });
      if (v.word!.won) { const t = (r.m.length * T.flip) / 1000 + 0.15; cheer(t); crowd(t); } break;
    }
    case 'pass': flop(); bell(1319, 1.1, 0.1); break;
    case 'done': if (v.word!.won) ding(); else { flop(); aww(0.3); } break;
    case 'raced': if (Object.keys(v.runs || {}).some(r => v.runs![r].pies)) { cheer(); crowd(); } else { flop(); aww(0.3); } break;
    case 'ready': { // three pips, then the bell that opens the buzzers
      if (!a.again) { roll(10); bells([523, 784], 0.12, 0.5); } const len = (a.again ? T.again : T.ready) / 1000; for (const n of [3, 2, 1]) tone(620, Math.max(0, len - n), 0.14, 'triangle', 0.16); break;
    }
    case 'puzzle': if (b.k === 'ready') ding(); else bell(1175, 0, 0.06, 0.4); break;
    case 'buzzed': tone(233, 0, 0.5, 'sawtooth', 0.09); sleigh(3); break;
    case 'wrong': flop(); break;
    case 'solved': if (v.puzzle!.won) { ding(); cheer(0.25); crowd(0.2); } else flop(); break;
    case 'score': bells([392, 494, 587], 0.12); break;
    case 'finalintro': roll(26); bells([392, 494, 587, 784], 0.14, 1.4); sleigh(10, 1.4); break;
    case 'final': ding(); sleigh(6); break;
    case 'finalshow': ding(); roll(30, 1.2); if (Object.keys(v.final!).some(r => v.final![r].pies! > FIN_PIES[0] + FIN_PIES[1] + FIN_PIES[2])) { cheer(3.2); crowd(3.2, true); } else bells([784, 659, 523], 0.15, 3.2); break;
    case 'over': play('Z1_sleighbells', 0.4); crowd(0.2, true); bells([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.14); break;
  }
}
