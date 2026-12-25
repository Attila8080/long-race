// Working out who holds what, from one player's own view. The computer detectives use it, and nothing here can see more
// than that player's phone does.
import type { View } from './engine';
import { KINDS, N_CARDS, ROOMS, R0, route } from './board';

const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
/** can[c][p]: could player p hold card c? The last column is the envelope.
 *  level 0 uses only its own cards, what it was shown, and its own theories; 1 also watches everyone else's; 2 also counts hands. */
export function deduce(v: View, level: number): boolean[][] {
  const n = v.players.length, me = v.you!, can = Array.from({ length: N_CARDS }, () => Array(n + 1).fill(true) as boolean[]);
  let moved = true;
  const no = (c: number, p: number) => { if (can[c][p]) { can[c][p] = false; moved = true; } };
  const is = (c: number, p: number) => { for (let q = 0; q <= n; q++) if (q !== p) no(c, q); };
  const sure = (c: number, p: number) => can[c][p] && can[c].filter(Boolean).length === 1;
  for (let c = 0; c < N_CARDS; c++) if (me.hand.includes(c)) is(c, me.i); else no(c, me.i);
  me.seen.forEach(x => is(x.c, x.by));
  const heard = v.theories.filter(t => level > 0 || t.who === me.i);
  heard.forEach(t => t.passed.forEach(p => t.cards.forEach(c => no(c, p))));
  while (moved) {
    moved = false;
    // somebody showed one of these three
    if (level > 0) heard.forEach(t => { if (t.by >= 0) { const m = t.cards.filter(c => can[c][t.by]); if (m.length === 1) is(m[0], t.by); } });
    // exactly one of each kind is in the envelope
    KINDS.forEach(([a, b]) => {
      const m: number[] = []; for (let c = a; c < b; c++) if (can[c][n]) m.push(c);
      const s = m.filter(c => sure(c, n)); if (s.length) m.forEach(c => { if (c !== s[0]) no(c, n); }); else if (m.length === 1) is(m[0], n);
    });
    // and everyone's hand has a known size
    if (level > 1) v.players.forEach((p, i) => {
      const m: number[] = []; for (let c = 0; c < N_CARDS; c++) if (can[c][i]) m.push(c);
      const s = m.filter(c => sure(c, i)); if (m.length === p.cards) m.forEach(c => is(c, i)); else if (s.length === p.cards) m.forEach(c => { if (!s.includes(c)) no(c, i); });
    });
  }
  return can;
}
/** what could still be in the envelope, by kind */
export function suspicions(v: View, level: number): number[][] {
  const n = v.players.length, can = deduce(v, level);
  return KINDS.map(([a, b]) => { const m: number[] = []; for (let c = a; c < b; c++) if (can[c][n]) m.push(c); return m; });
}

/** what a computer detective does next, as the message its phone would send */
export function botAct(v: View, level: number): any {
  const left = suspicions(v, level), mine = v.you!.hand, at = v.places[v.players[v.you!.i].suspect], ph = v.phase.k;
  const combos = left[0].length * left[1].length * left[2].length;
  if ((ph === 'turn' || ph === 'end') && (combos === 1 || (level === 0 && combos === 2 && Math.random() < 0.3))) return { k: 'accuse', cards: left.map(pick) };
  // rooms worth asking about; once the room is known, any of its own or that very room, so nobody muddies the answer
  const want = left[2].length > 1 ? left[2] : left[2].concat(mine.filter(c => c >= R0)), wanted = (r: number) => want.includes(R0 + r);
  switch (ph) {
    case 'turn':
      if (at < 100 && v.players[v.you!.i].dragged && wanted(at)) return { k: 'stay' };
      if (at < 100 && ROOMS[at].tunnel !== undefined && wanted(ROOMS[at].tunnel!)) return { k: 'tunnel' };
      return { k: 'roll' };
    case 'rolled': {
      const steps = v.phase.k === 'rolled' ? v.phase.steps : 0, rooms = ROOMS.map((_, r) => r).filter(r => r !== at), d = (r: number) => route(at, r).length;
      const good = rooms.filter(wanted), near = good.filter(r => d(r) <= steps);
      return { k: 'go', room: near.length ? pick(near) : (good.length ? good : rooms).sort((a, b) => d(a) - d(b))[0] };
    }
    case 'theory': {
      const choose = (k: number) => { const all = left[k], own = mine.filter(c => c >= KINDS[k][0] && c < KINDS[k][1]); return pick(all.length === 1 && own.length && level > 1 ? own : all); };
      return { k: 'theory', s: choose(0), w: choose(1) };
    }
    case 'end': return { k: 'end' };
  }
  return {};
}
