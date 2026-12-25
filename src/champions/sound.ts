// What happened between two views, as a sound. me = this phone's player, or '' for the TV.
import { tone, noise } from '../party/audio';
import type { View } from './engine';
const up = (l: number[], gap = 0.1, len = 0.35, vol = 0.09) => l.forEach((f, i) => tone(f, i * gap, len, 'triangle', vol));
export const LAND = 900; // how long an answer hangs in the air before the board says yes or no
/** Champions' own tunes, best first; each falls back to one the site already has until its file is in audio/ */
export const TUNES = { theme: ['V3_champions_theme', 'J2_lofi'], duel: ['V4_champions_duel', 'J2_lofi'], win: ['V5_champions_win', 'V3_champions_theme', 'J2_lofi'], play: ['J2_lofi'] };
export function tune(v: View): string[] {
  const k = v.phase.k; if (k === 'lobby' || k === 'intro') return TUNES.theme; if (k === 'over') return TUNES.win;
  return ['picked', 'bet', 'ready', 'buzz', 'answer', 'won'].includes(k) || (v.phase.k === 'said' && v.phase.duel) ? TUNES.duel : TUNES.play;
}
export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, tv = !me; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  switch (a.k) {
    case 'lobby': if (tv && v.players.length > was.players.length) up([523, 784]); break;
    case 'intro': if (tv) { up([392, 523, 659, 784, 659, 784, 1047], 0.13, 0.5); noise(0.78, 0.7, 0.2, 6000); } break;
    case 'round': if (tv) up([392, 523, 659], 0.12); break;
    case 'vote': case 'bet': if (tv) { tone(330, 0, 0.3, 'triangle', 0.1); tone(330, 0.25, 0.3, 'triangle', 0.1); } break;
    case 'picked': if (tv) { for (let i = 0; i < 14; i++) noise(i * 0.05, 0.05, 0.25, 220, 1.5); up([523, 659, 784, 1047].map(f => f), 0.02, 0.9); } break;
    case 'ready': if (tv) [0, 1, 2].forEach(i => tone(440, i * 1.1, 0.18, 'square', 0.05)); break;
    case 'buzz': if (tv) tone(880, 0, 0.5, 'square', 0.05); break;
    case 'answer': if (tv && b.k === 'buzz') tone(196, 0, 0.55, 'sawtooth', 0.12); break;
    case 'board': if (me && a.by === me) up([784, 1175], 0.12, 0.25); break;
    case 'said': if (tv) { const t = LAND / 1000; if (a.hit >= 0) { tone(1319, t, 0.9, 'sine', 0.16); tone(1976, t, 0.7, 'sine', 0.08); if (a.hit === 0) up([1047, 1319, 1568].map(f => f), 0.1, 0.5); } else { tone(130, t, 0.75, 'sawtooth', 0.16); tone(138, t, 0.75, 'square', 0.08); } } break;
    case 'won': if (tv) up([523, 659, 784, 1047], 0.09, 0.5); break;
    case 'steal': if (tv) [330, 311, 294, 277].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.1)); break;
    case 'steals': if (tv) { if (a.list.some(x => x.hit >= 0)) up([659, 831, 988, 1319], 0.1, 0.6); else tone(130, 0.9, 0.8, 'sawtooth', 0.14); } break;
    case 'reveal': if (tv) a.list.forEach((_, i) => tone(988, i * 0.9, 0.5, 'sine', 0.09)); break;
    case 'finalintro': if (tv) { for (let i = 0; i < 24; i++) noise(i * 0.06, 0.05, 0.1 + i * 0.012, 180, 1.5); up([392, 494, 587, 784], 0.12, 0.9); } break;
    case 'final': if (tv) up([784, 988], 0.12); break;
    case 'finalshow': if (tv) v.round!.slots.forEach((_, i) => tone(988 - i * 40, i * 0.7, 0.4, 'sine', 0.09)); break;
    case 'over': if (tv) { up([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.9); noise(0.9, 1.2, 0.2, 6500); } break;
  }
}
