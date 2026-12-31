// Who is at the table. Shared by every game on the party layer.
import type { GameRules, PartyState } from './types';

export const seats = (s: PartyState) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const nextJoin = (s: PartyState) => seats(s).reduce((m, p) => Math.max(m, p.joined), 0) + 1;

export type JoinResult = 'in' | 'full' | 'started';
export function sit(G: GameRules, s: PartyState, rid: string, name: string): JoinResult {
  const p = s.players[rid];
  if (p) { p.online = true; if (name && s.phase.k === 'lobby') p.name = name; s.v++; return 'in'; }
  if (s.phase.k !== 'lobby' && !G.open) return 'started';
  // a code typed on another game's page takes a seat there first; when that person arrives here, the empty seat they left goes
  const ghost = seats(s).find(q => !q.bot && !q.online && !!name && q.name === name); if (ghost) delete s.players[ghost.rid];
  if (seats(s).length >= G.maxPlayers) removeBot(s, G.open); // a computer player gives up its seat for a person
  if (seats(s).length >= G.maxPlayers) return 'full';
  s.players[rid] = { rid, name: name || 'Player', bot: false, level: 1, online: true, joined: nextJoin(s), offAt: 0 };
  G.seated(s, rid); s.v++; return 'in';
}
export function setOnline(s: PartyState, rid: string, on: boolean, now: number) {
  const p = s.players[rid]; if (!p || p.online === on) return;
  p.online = on; if (!on) p.offAt = now; s.v++;
}
export function addBot(G: GameRules, s: PartyState) {
  if (s.phase.k !== 'lobby' || seats(s).length >= G.maxPlayers) return;
  const used = seats(s).map(p => p.name), name = G.botNames.find(n => !used.includes(n)) || 'Robot';
  let n = 1; while (s.players['bot' + n]) n++;
  const rid = 'bot' + n;
  s.players[rid] = { rid, name, bot: true, level: 1, online: true, joined: nextJoin(s), offAt: 0 };
  G.seated(s, rid); s.v++;
}
export function removeBot(s: PartyState, open = false) {
  if (s.phase.k !== 'lobby' && !open) return;
  const b = seats(s).filter(p => p.bot).pop(); if (b) { delete s.players[b.rid]; s.v++; }
}
export function cycleLevel(G: GameRules, s: PartyState, rid: string) {
  const p = s.players[rid]; if (s.phase.k === 'lobby' && p && p.bot) { p.level = (p.level + 1) % G.levels.length; s.v++; }
}
/** v is the option's number in the game's list, as buttons carry it */
export function choose(G: GameRules, s: PartyState, key: string, i: number) {
  const o = G.settings.find(x => x.key === key)?.opts[i]; if (s.phase.k === 'lobby' && o && !G.locked?.(s, key, o.v)) { s.settings[key] = o.v; s.v++; }
}
