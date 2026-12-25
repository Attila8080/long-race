// Sounds on a player's own phone, for their own moments. The TV's are in scares.ts.
import { tone } from '../party/audio';
import { knock, beats } from './scares';
import { T, type View } from './engine';
export function sounds(v: View, was: View, me: number) {
  const a = v.phase, b = was.phase; if (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at) return;
  if (a.k === 'show' && v.you && v.you.must.length) { knock(2); return; }
  if (a.k === 'over') { if (v.players[me]?.rid === a.winner) [392, 523, 659, 784].forEach((f, i) => tone(f, (a.why === 'solved' ? T.howl / 1000 + 2.6 : 0) + i * 0.1, 1.2, 'triangle', 0.08)); return; }
  if (v.turn !== me) return;
  if (a.k === 'turn') knock(3);
  else if (a.k === 'end' && b.k === 'show') { tone(622, 0, 0.5, 'sine', 0.1); tone(587, 0.16, 0.8, 'sine', 0.1); }
  else if (a.k === 'accuse') { // your phone's heart races along with the TV's
    const b = beats(T.drum / 1000), out: number[] = []; b.forEach((t, i) => { const n = i + 1 < b.length ? (b[i + 1] - t) * 1000 : 200, on = 30 + 60 * i / b.length; out.push(Math.round(on), Math.round(Math.max(20, n - on))); });
    try { navigator.vibrate?.(out); } catch { /* */ }
  }
}
