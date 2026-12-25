// Sounds on a player's own phone, for their own moments. The TV's are in scares.ts.
import { tone, play } from '../party/audio';
import { knock } from './scares';
import type { View } from './engine';
export function sounds(v: View, was: View, me: number) {
  const a = v.phase, b = was.phase; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  if (a.k === 'show' && v.you && v.you.must.length) { knock(2); return; }
  if (a.k === 'over') { if (v.players[me]?.rid === a.winner) [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 1.2, 'triangle', 0.08)); return; }
  if (v.turn !== me) return;
  if (a.k === 'turn') knock(3);
  else if (a.k === 'end' && b.k === 'show') { tone(622, 0, 0.5, 'sine', 0.1); tone(587, 0.16, 0.8, 'sine', 0.1); }
  else if (a.k === 'wrong') play('X8_laugh', 0.8);
}
