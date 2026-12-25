// What happened between two views, as a sound, and the voice that reads the lines out. Handbells, a slide whistle, boings, and an
// audience (audio/README.md and src/stocking/README.md say where the recordings come from). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload, sound, hearVoice } from '../party/audio';
import type { View } from './engine';
/** composed for this game in code; each falls back to one the site already has */
export const TUNES = { theme: ['N1_stocking_theme', 'J4_folk'], play: ['N2_stocking_play', 'J1_musicbox'], final: ['N3_stocking_final', 'N2_stocking_play', 'J1_musicbox'] };
export function tune(v: View): string[] { const k = v.phase.k; if (k === 'lobby' || k === 'intro' || k === 'over') return TUNES.theme; return v.round && (v.round.kind === 'board' || v.round.kind === 'pair') ? TUNES.final : TUNES.play; }
/** what is behind it all: the fire under the stockings, and the family round it */
export function air(v: View): Record<string, number> { const k = v.phase.k; return k === 'write' || k === 'choose' ? { Z1_fire: 0.28 } : { Z1_fire: 0.24, B2_party: 0.07 }; }
const bell = (f: number, at = 0, vol = 0.1, len = 0.9) => { tone(f, at, len, 'sine', vol); tone(f * 2.76, at, len * 0.45, 'sine', vol * 0.35); };
const bells = (l: number[], gap = 0.1, at = 0, vol = 0.1) => l.forEach((f, i) => bell(f, at + i * gap, vol));
const slide = (up: boolean, at = 0, len = 0.45) => tone(up ? 420 : 1300, at, len, 'sine', 0.12, up ? 1500 : 320);
const boing = (at = 0) => { for (let i = 0; i < 5; i++) tone(170 + (i % 2) * 90, at + i * 0.075, 0.1, 'triangle', 0.16 - i * 0.025, 250 - (i % 2) * 70); };
const wah = (at = 0) => { tone(233, at, 0.28, 'sawtooth', 0.06, 220); tone(208, at + 0.3, 0.6, 'sawtooth', 0.07, 150); };
const stuff = () => { noise(0, 0.12, 0.2, 900, 1.2); tone(300, 0.02, 0.14, 'sine', 0.12, 620); };
const roll = (n: number, at = 0) => { for (let i = 0; i < n; i++) noise(at + i * 0.055, 0.05, 0.07 + (0.14 * i) / n, 210, 1.5); };
const sleigh = (n: number, at = 0) => { for (let i = 0; i < n; i++) noise(at + i * 0.15, 0.08, i % 2 ? 0.06 : 0.11, 7800, 5); };
const laugh = (at = 0, big = false) => play(big ? 'N5_biglaugh' : 'N4_laugh', big ? 0.55 : 0.4, at), cheer = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.4 : 0.3, at, big ? 4 : 1.6);
const score = (v: View) => v.round ? v.round.answers.filter(a => a.done).length : 0;

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, r = v.round, moved = a.k !== b.k || ('at' in a && 'at' in b && a.at !== b.at);
  if (me) {
    if (!moved || !r) return; const mine = r.answers.find(x => x.rid === me);
    if (a.k === 'choose' && r.by === me) bells([784, 988, 1175]); else if (a.k === 'write') bell(988, 0, 0.09, 0.4); else if (a.k === 'tally' && mine && mine.laughs) bells([880, 1109, 1319], 0.08);
    else if (['show', 'boardshow', 'pairshow'].includes(a.k) && mine && mine.hit && !(was.round && was.round.answers.some(x => x.rid === me && x.hit))) bells([1047, 1319, 1568], 0.08); return;
  }
  preload(['N4_laugh', 'N5_biglaugh', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww', 'Z7_partyhorn']);
  if (!moved) { if (a.k === 'write' && score(v) > score(was)) stuff(); if (a.k === 'lobby' && v.players.length > was.players.length) { sleigh(3); bell(1047, 0.05); } return; }
  switch (a.k) {
    case 'intro': sleigh(16); bells([392, 494, 587, 784, 587, 784, 988], 0.13); play('Z7_partyhorn', 0.3, 1.1); cheer(1, true); break;
    case 'choose': bells([587, 784], 0.14); break;
    case 'write': slide(true); bell(1175, 0.4, 0.1); break;
    case 'show': {
      if (!r) break; const l = r.answers.filter(x => x.open), x = l[l.length - 1];
      if (!x) { roll(26); break; } if (l.length === 1) { bell(784, 0, 0.14); bell(1175, 0.1, 0.12); break; }
      if (!x.t) { wah(); break; } slide(true, 0, 0.25); if (x.hit) { bells([784, 988, 1175, 1568], 0.08, 0.3, 0.13); cheer(0.4); } else boing(0.3); break;
    }
    case 'laugh': laugh(0.1); break;
    case 'tally': { const best = r ? Math.max(0, ...r.answers.map(x => x.laughs)) : 0; if (best > 1) { laugh(0.1, true); play('Z7_partyhorn', 0.25, 0.8); } else if (best) laugh(0.1); else bells([587, 494], 0.16); break; }
    case 'daftintro': boing(); slide(false, 0.45); slide(true, 0.9); laugh(1.3); break;
    case 'vote': slide(true); laugh(0.3); break;
    case 'votes': roll(16); bells([523, 659, 784, 1047], 0.1, 0.9); laugh(1, true); break;
    case 'score': bells([392, 494, 587], 0.12); sleigh(5); break;
    case 'finalintro': roll(24); bells([392, 494, 587, 784], 0.13, 1.3); cheer(1.4, true); break;
    case 'boardshow': { if (!r) break; const n = r.board.filter(x => x.t).length; if (!n) { roll(36); break; } bells([[523, 659], [587, 784], [784, 988, 1175, 1568]][n - 1], 0.1, 0, 0.13); if (r.answers.some(x => x.hit && x.got === r.board[3 - n].n)) cheer(0.2, n === 3); break; }
    case 'pairintro': roll(20); bells([440, 523, 659], 0.13, 1.1); break;
    case 'pairshow': { if (!r) break; const l = r.answers.filter(x => x.open), x = l[l.length - 1]; if (!x) { roll(26); break; } roll(12); if (x.hit) { bells([784, 988, 1175, 1568], 0.08, 0.9, 0.14); cheer(0.9); } else if (x.t && x.pick) { boing(0.9); play('Z6_aww', 0.3, 1.1); } else wah(0.9); break; }
    case 'over': sleigh(20); bells([392, 494, 587, 784, 587, 784, 988, 1175], 0.13); cheer(0.2, true); play('Z7_partyhorn', 0.3, 2.2); break;
  }
}

// ---------- reading the lines out ----------
let voice: SpeechSynthesisVoice | null = null;
function pick() { try { const l = speechSynthesis.getVoices().filter(x => /^en/i.test(x.lang)), n = (x: SpeechSynthesisVoice) => (/natural|enhanced|premium|neural/i.test(x.name) ? 4 : 0) + (/GB/i.test(x.lang) ? 2 : 0); voice = l.sort((a, b) => n(b) - n(a))[0] || null; } catch { voice = null; } }
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch { /* no speech here */ }
export function say(t: string, rate = 0.95) { if (!sound.on || !t) return; try { const u = new SpeechSynthesisUtterance(t); if (voice) u.voice = voice; u.rate = rate; speechSynthesis.cancel(); speechSynthesis.speak(u); hearVoice(t, rate); } catch { /* no speech here */ } }
/** the TV reads each new line, and each answer as it is turned over */
export function speak(v: View, was: View | null) {
  const r = v.round, a = v.phase, b = was && was.phase; if (!r || !v.settings.voice || (b && a.k === b.k && 'at' in a && 'at' in b && a.at === b.at)) return;
  const l = r.answers.filter(x => x.open), x = l[l.length - 1];
  if (a.k === 'write') say(r.line.replace(/"/g, '').replace('_', 'blank'), 0.92); else if (a.k === 'show' && x && x.t) say(x.t, 1);
}
