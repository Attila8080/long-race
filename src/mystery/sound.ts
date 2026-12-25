// What happened between two views, as a sound. me = this phone's seat, or -1 for the TV.
import { tone, noise } from '../party/audio';
import type { View } from './engine';
export function sounds(v: View, was: View, me: number) {
  const a = v.phase, b = was.phase; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  const mine = v.turn === me, tv = me < 0;
  switch (a.k) {
    case 'lobby': if (tv && v.players.length > was.players.length) { tone(660, 0, 0.15, 'triangle'); tone(990, 0.1, 0.2, 'triangle'); } break;
    case 'intro': if (tv) { [147, 185, 220, 294].forEach((f, i) => tone(f, i * 0.22, 1.6, 'triangle', 0.1)); noise(0, 1.6, 0.25, 180); } break;
    case 'turn': if (tv || mine) { tone(784, 0, 0.18, 'triangle', 0.1); tone(1175, 0.12, 0.3, 'triangle', 0.1); } break;
    case 'rolled': if (tv && a.dice.length) for (let i = 0; i < 7; i++) noise(i * 0.07, 0.05, 0.5, 1800 + i * 200, 2); break;
    case 'move': if (tv) { if (a.tunnel) tone(500, 0, 0.8, 'sine', 0.1, 90); else for (let i = 0; i < Math.min(a.path.length, 24); i++) tone(300 + (i % 2) * 60, i * 0.19, 0.06, 'square', 0.025); } break;
    case 'ask': if (tv) { if (a.i === 1) { tone(330, 0, 0.5, 'triangle', 0.1); tone(392, 0.15, 0.5, 'triangle', 0.1); } else tone(220, 0, 0.16, 'triangle', 0.09); } break;
    case 'show': if (tv) tone(523, 0, 0.35, 'sine', 0.1); break;
    case 'end': if (tv || mine) { if (b.k === 'show') { tone(988, 0, 0.2, 'sine', 0.1); tone(1319, 0.1, 0.35, 'sine', 0.1); } else [392, 370, 349, 330].forEach((f, i) => tone(f, i * 0.18, 0.4, 'triangle', 0.09)); } break;
    case 'accuse': if (tv) for (let i = 0; i < 60; i++) noise(i * 0.078, 0.06, 0.12 + i * 0.005, 160, 1.5); break;
    case 'wrong': if (tv) { tone(220, 0, 0.7, 'sawtooth', 0.07, 80); tone(165, 0.35, 0.9, 'sawtooth', 0.06, 60); } break;
    case 'over': if (tv || v.players[me]?.rid === a.winner) [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 1.3, 'triangle', 0.08)); break;
  }
}
