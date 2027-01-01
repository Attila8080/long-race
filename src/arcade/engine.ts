// The arcade round the machines: who is in, which machine is next, tickets, high scores, and what each screen is told. No DOM.
// Machines score as they please; what counts for the night is tickets for your place on each, so a machine that hands out thousands is worth no more than any other.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { pressed, readPad } from '../party/pad';
import { DT, type World } from './machine';
import { GAMES, READY } from './games';
import { LIST } from './list';

export interface Player extends Seat { tickets: number; /** from the machine just played */ got: number; pts: number; place: number; wins: number; best: boolean }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'play' | 'result' | 'over'; at: number };
export interface Top { name: string; pts: number }
export interface State extends PartyState { game: 'arcade'; players: Record<string, Player>; phase: Phase; round: number; tour: string[]; w: World | null; ran: number; seed: number; tops: Record<string, Top>; pads: Record<string, number[]>; /** alone: the machine they have just played, which needs no explaining again */ met?: string }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; i: number; tickets: number; got: number; pts: number; place: number; wins: number; best: boolean; role: string }
export interface View { game: 'arcade'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; machine: string; tour: string[]; round: number; until: number; tops: Record<string, Top>; solo: boolean }

export const T = { intro: 9000, result: 9000, sec: 1000 };
export const LEVELS = ['Beginner', 'Regular', 'Champion'];
export const TICKETS = [10, 7, 5, 4, 3, 2, 1, 1];
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
function to(s: State, p: Phase) { s.phase = p; s.v++; }
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- high scores, kept on the device that hosts ----------
const TOPS = 'arcade.tops';
/** what the machines show before anybody has played them */
const HOUSE: Top = { name: 'The house', pts: 1500 };
function readTops(): Record<string, Top> { const o: Record<string, Top> = {}; let d: any = null; try { d = JSON.parse(localStorage.getItem(TOPS) || 'null'); } catch { /* none kept, or no DOM */ } for (const m of LIST) { const t = d && own(d, m.id) ? (d as any)[m.id] : null; o[m.id] = t && typeof t.pts === 'number' && typeof t.name === 'string' ? { name: t.name.slice(0, 16), pts: t.pts } : { ...HOUSE }; } return o; }
function keepTops(t: Record<string, Top>) { try { localStorage.setItem(TOPS, JSON.stringify(t)); } catch { /* */ } }

function newGame(prev?: State): State {
  const s: State = { game: 'arcade', v: 1, players: {}, settings: { machine: READY.length > 1 ? 'night' : READY[0].id, rounds: 3, pace: 1 }, phase: { k: 'lobby' }, round: 0, tour: [], w: null, ran: 0, seed: Math.floor(Math.random() * 1e9), tops: prev ? prev.tops : readTops(), pads: {} };
  if (prev) { if (prev.solo) s.met = prev.tour[prev.round]; s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, ...FRESH }; }); } return s;
}
const FRESH = { tickets: 0, got: 0, pts: 0, place: 0, wins: 0, best: false };
function start(s: State, now: number) {
  everyone(s).forEach(p => Object.assign(p, FRESH)); const n = +s.settings.rounds, pick = String(s.settings.machine); let bag: string[] = [];
  s.tour = Array.from({ length: n }, () => { if (pick !== 'night') return pick; if (!bag.length) bag = shuffle(READY.map(m => m.id)); return bag.pop()!; }); s.round = 0; set(s, now);
}
/** everybody to the next machine */
function set(s: State, now: number) { const G = GAMES[s.tour[s.round]]; s.w = G.make(everyone(s).map((p, i) => ({ rid: p.rid, i })), { seed: s.seed + s.round * 7717, pace: +s.settings.pace }); s.pads = {}; s.ran = now; to(s, { k: 'intro', at: s.solo ? now - T.intro + (s.met === G.id ? 3 : 6) * T.sec : now }); }

// ---------- playing ----------
let live: State | null = null;
/** work the machine out up to now. The TV's picture calls this too, so nothing waits for the host's clock */
export function run(s: State, now: number) {
  if (s.phase.k !== 'play' || !s.w || s.w.done) { s.ran = now; return; }
  const w = s.w, G = GAMES[s.tour[s.round]], most = Math.max(18, Math.ceil((80 / T.sec) * 60)); let n = Math.floor((now - s.ran) / T.sec / DT + 1e-6); if (n <= 0) return; if (n > most) { s.ran = now - most * DT * T.sec; n = most; } s.ran += n * DT * T.sec; // after a long gap the game just carries on
  const was = w.mark, away = w.who.map(q => { const p = s.players[q.rid]; return !p ? 0 : p.bot ? p.level : !p.online && now - p.offAt > 2500 ? 0 : -1; });
  for (let i = 0; i < n && !w.done; i++) { w.who.forEach((q, k) => { if (away[k] >= 0) G.think(w, q.i, away[k]); }); G.step(w); }
  if (w.mark !== was) s.v++;
}
/** the machine as this very page is working it out. Null on a phone or TV that only watches */
export function world(now: number): { w: World; id: string } | null { if (!live || !live.w || live.phase.k === 'lobby') return null; run(live, now); return { w: live.w, id: live.tour[live.round] }; }

function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; live = s;
  if (a.k === 'pad' && s.w && (s.phase.k === 'play' || s.phase.k === 'intro')) {
    const G = GAMES[s.tour[s.round]], m = readPad(a, G.buttons.length), q = s.w.who.find(x => x.rid === rid); if (!m || !q || a.id !== G.id) return; const was = s.pads[rid]; s.pads[rid] = m.n;
    if (s.phase.k !== 'play') return; run(s, now); G.hear(s.w, q.i, m, m.n.map((n, i) => (was && was.length === m.n.length ? pressed(n, was[i]) : 0)));
  }
  if (a.k === 'skip' && s.phase.k === 'intro') { s.phase.at = Math.min(s.phase.at, now - T.intro + Math.round(1200 / 1000 * T.sec)); s.v++; }
}
function finish(s: State, now: number) {
  const w = s.w!, id = s.tour[s.round], l = w.who.map(q => ({ p: s.players[q.rid], pts: w.pts[q.i] })).filter(x => x.p);
  for (const x of l) { x.p.pts = x.pts; x.p.place = l.filter(y => y.pts > x.pts).length + 1; x.p.got = x.pts > 0 ? TICKETS[x.p.place - 1] || 1 : 0; x.p.tickets += x.p.got; if (x.p.place === 1) x.p.wins++; x.p.best = false; }
  const top = l.filter(x => !x.p.bot).sort((a, b) => b.pts - a.pts)[0]; if (top && top.pts > s.tops[id].pts) { top.p.best = true; s.tops = { ...s.tops, [id]: { name: top.p.name, pts: top.pts } }; keepTops(s.tops); }
  to(s, { k: s.solo && l.length === 1 && s.round + 1 >= s.tour.length ? 'over' : 'result', at: now }); // nobody to count tickets against
}
const deadline = (s: State) => { const p = s.phase; return p.k === 'intro' ? p.at + T.intro : p.k === 'result' ? p.at + T.result : 0; };
function advance(s: State, now: number) {
  live = s; const was = s.v, due = deadline(s);
  if (s.phase.k === 'play') { run(s, now); if (s.w && s.w.done) finish(s, now); }
  else if (due && now >= due) { if (s.phase.k === 'intro') { s.ran = now; to(s, { k: 'play', at: now }); } else if (s.round + 1 < s.tour.length) { s.round++; set(s, now); } else to(s, { k: 'over', at: now }); }
  return s.v !== was;
}
export function viewFor(s: State, _rid: string | null): View {
  const id = s.tour[s.round] || '', w = s.w;
  return { game: 'arcade', v: s.v, settings: s.settings, phase: s.phase, machine: id, tour: s.tour, round: s.round, until: deadline(s), tops: s.tops, solo: !!s.solo,
    players: everyone(s).map((p, i) => { const q = w && w.who.find(x => x.rid === p.rid); return { rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, i: q ? q.i : i, tickets: p.tickets, got: p.got, pts: p.pts, place: p.place, wins: p.wins, best: p.best, role: q && id ? GAMES[id].role(w!, q.i) : '' }; }) };
}

export const RULES: GameRules<State, View> = {
  id: 'arcade', dir: 'arcade/', title: 'Arcade Cabinet', tagline: 'Pick a machine. Your phone is the joystick.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Pixel', 'Joystick Jo', 'Coin-Op', 'Blip', 'Turbo', 'Token', 'Hi-Score Hal', 'Lady Reset'],
  settings: [
    { key: 'machine', label: 'Machine', opts: [...(READY.length > 1 ? [{ name: 'Arcade night', small: 'A different one each time', v: 'night' }] : []), ...READY.map(m => ({ name: m.name, small: m.what, v: m.id }))] },
    { key: 'rounds', label: 'Goes', opts: [{ name: 'One', v: 1 }, { name: 'Three', v: 3 }, { name: 'Five', v: 5 }] },
    { key: 'pace', label: 'Speed', opts: [{ name: 'Gentle', small: 'Kinder for young ones', v: 0 }, { name: 'Classic', v: 1 }, { name: 'Fierce', small: 'For old hands', v: 2 }] },
  ],
  solo: { set: { rounds: 1 } }, newGame, seated: (s, rid) => { Object.assign(s.players[rid], FRESH); }, start, act, advance, viewFor,
  canStart: s => (everyone(s).length ? '' : 'Waiting for players'),
  pad: s => { if (!s.w || (s.phase.k !== 'play' && s.phase.k !== 'intro')) return null; const w = s.w, R = GAMES[s.tour[s.round]], roles = w.who.map(q => R.role(w, q.i)), same = roles.every(r => r === roles[0]); return { key: R.id + s.round, buttons: R.buttons, four: R.four, ...(R.eight ? { notches: 1 } : {}), taps: R.taps, extra: { id: R.id }, soon: s.phase.k === 'intro', ...(same ? {} : { role: (rid: string) => { const q = w.who.find(x => x.rid === rid); return q ? R.role(w, q.i) : ''; } }) }; },
  live: (s, now) => { if (!s.w || (s.phase.k !== 'play' && s.phase.k !== 'intro')) return null; run(s, now); const id = s.tour[s.round]; return { id, s: GAMES[id].snap(s.w) }; }, liveRate: 8,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; s.ran = now; s.pads = {}; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
