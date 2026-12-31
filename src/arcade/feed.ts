// The picture of a moment. Where the game is worked out it is this very moment; anywhere else it is made from the snapshots that arrive, a little late, so there is nearly always a next one to move towards.
import { world } from './engine';
import { GAMES } from './games';
import { SHOWS } from './shows';
const LATE = 165, held: { at: number; id: string; s: any }[] = [];
export function feed(d: any, at: number) { if (!d || !SHOWS[d.id] || !d.s) return; const z = held[held.length - 1]; if (z && (at < z.at || z.id !== d.id || d.s.t < z.s.t)) held.length = 0; held.push({ at, id: d.id, s: d.s }); if (held.length > 8) held.shift(); }
export const forget = () => { held.length = 0; };
export function moment(id: string, now: number): any {
  const w = world(now); if (w) return w.id === id ? GAMES[id].snap(w.w) : null;
  const n = held.length; if (!n || held[n - 1].id !== id || now - held[n - 1].at > 6000) return null; const t = now - LATE, i = held.findIndex(x => x.at > t); if (i === 0 || n < 2) return held[0].s;
  const b = held[i < 0 ? n - 1 : i], a = held[i < 0 ? n - 2 : i - 1]; return SHOWS[id].mix(a.s, b.s, Math.min(2.2, (t - a.at) / (b.at - a.at || 1)));
}
