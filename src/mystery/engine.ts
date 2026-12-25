// Mistletoe Manor: the rules. A classic country-house whodunnit for up to 8 detectives. No DOM.
// One suspect, one weapon and one room are sealed in the envelope; everyone holds some of the other cards.
// On your turn: walk to a room (dice, a secret tunnel, or stay if someone's theory just dragged you there), then put a
// theory to the table. Going round from your left, the first player who holds one of those three cards must show you one,
// in secret. When you are sure, accuse: right wins, wrong and you are out (but you still answer other people's theories).
// The host keeps all of this. Phones and the TV only ever get viewFor().

import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { SUSPECTS, WEAPONS, ROOMS, STARTS, HAUNTS, KINDS, N_S, N_CARDS, W0, R0, route, kindOf } from './board';
import { botAct } from './brain';

export interface Detective extends Seat { suspect: number; hand: number[]; out: boolean; dragged: boolean; theories: number; haunted?: number }
/** cards: [suspect, weapon, room]. passed: who had nothing. by: who showed a card. card: which one, a secret */
export interface Theory { who: string; cards: [number, number, number]; passed: string[]; by: string; card: number }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; at: number }
  | { k: 'turn'; at: number }                                    // roll, tunnel, stay for a theory, or accuse
  | { k: 'rolled'; at: number; dice: number[]; steps: number }   // choose where to go
  | { k: 'move'; at: number; from: number; path: number[]; tunnel: boolean }
  | { k: 'theory'; at: number }                                  // in a room: choose a suspect and a weapon
  | { k: 'ask'; at: number; i: number }                          // i steps round the table from the asker
  | { k: 'show'; at: number; by: string }                        // by must choose a card to show
  | { k: 'end'; at: number }                                     // the asker looks at the card, then ends the turn or accuses
  | { k: 'accuse'; at: number; cards: [number, number, number] } // drum roll
  | { k: 'wrong'; at: number; cards: [number, number, number] }
  | { k: 'over'; at: number; winner: string; why: 'solved' | 'last' | 'escaped' };
export interface State extends PartyState {
  game: 'mystery'; players: Record<string, Detective>; phase: Phase; gid: string;
  order: string[]; turn: string; envelope: number[]; places: number[]; weapons: number[]; theories: Theory[]; turns: number;
  /** the last thing a ghost did, for the TV to act out */
  haunt?: { by: string; what: number; at: number };
}

/** what everyone may know */
export interface PubTheory { who: number; cards: [number, number, number]; passed: number[]; by: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; suspect: number; cards: number; out: boolean; dragged: boolean }
export interface View {
  game: 'mystery'; v: number; gid: string; settings: Record<string, SettingValue>; phase: Phase; until: number;
  players: PubPlayer[]; turn: number; places: number[]; weapons: number[]; theories: PubTheory[]; turns: number;
  haunt?: { by: number; what: number; at: number };
  /** only when the game is over: the envelope, and the cards each player held */
  envelope?: number[]; held?: number[][];
  /** only on that player's own phone. rest: when a ghost may haunt again. seen: cards shown to them. gave: cards they showed. n = the theory's number */
  you?: { i: number; hand: number[]; seen: { c: number; by: number; n: number }[]; gave: { c: number; to: number; n: number }[]; must: number[]; rest: number };
}

export const T = { intro: 11000, bot: 1700, away: 7000, awayShow: 3500, hop: 190, land: 700, ask: 1350, show: 45000, drum: 11500, wrong: 7500, howl: 2600, roll: 900, haunt: 12000, hush: 4500 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
const MANY = 999;
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
function shuffle<X>(a: X[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const inOrder = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

function newGame(prev?: State): State {
  const s: State = { game: 'mystery', v: 1, players: {}, settings: { walk: 'dice', time: 120, help: true, scare: true }, phase: { k: 'lobby' }, gid: Math.random().toString(36).slice(2, 10),
    order: [], turn: '', envelope: [], places: STARTS.slice(), weapons: WEAPONS.map(() => -1), theories: [], turns: 0 };
  if (prev) {
    s.settings = { ...prev.settings };
    inOrder(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, hand: [], out: false, dragged: false, theories: 0 }; });
  }
  return s;
}
function freeSuspect(s: State, from: number, me: string) {
  const used = inOrder(s).filter(p => p.rid !== me).map(p => p.suspect);
  for (let i = 0; i < N_S; i++) if (!used.includes((from + i) % N_S)) return (from + i) % N_S;
  return 0;
}
function seated(s: State, rid: string) { Object.assign(s.players[rid], { suspect: freeSuspect(s, 0, rid), hand: [], out: false, dragged: false, theories: 0 }); }

function start(s: State, now: number) {
  s.order = shuffle(inOrder(s).map(p => p.rid)); s.turn = s.order[0]; s.turns = 1; s.theories = []; delete s.haunt;
  s.envelope = KINDS.map(([a, b]) => a + Math.floor(Math.random() * (b - a)));
  s.places = STARTS.slice();
  const rooms = shuffle(ROOMS.map((_, i) => i)); s.weapons = WEAPONS.map((_, i) => rooms[i]);
  // deal from the end of the table, so whoever plays later gets the odd cards
  const deck = shuffle(Array.from({ length: N_CARDS }, (_, c) => c).filter(c => !s.envelope.includes(c))), n = s.order.length;
  for (const id of s.order) Object.assign(s.players[id], { hand: [], out: false, dragged: false, theories: 0, haunted: 0 });
  deck.forEach((c, i) => s.players[s.order[n - 1 - (i % n)]].hand.push(c));
  s.order.forEach(id => s.players[id].hand.sort((a, b) => a - b));
  s.phase = { k: 'intro', at: now }; s.v++;
}

const cur = (s: State) => s.players[s.turn];
const placeOf = (s: State, p: Detective) => s.places[p.suspect];
const theoryNow = (s: State): Theory | undefined => s.theories[s.theories.length - 1];
function to(s: State, p: Phase) { s.phase = p; s.v++; }
/** who has to do something now, or '' while the TV is telling the story */
function actor(s: State): string { const p = s.phase; return p.k === 'show' ? p.by : p.k === 'turn' || p.k === 'rolled' || p.k === 'theory' || p.k === 'end' ? s.turn : ''; }
/** when the current phase moves on by itself; 0 = never */
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  const p = s.players[actor(s)], limit = Number(s.settings.time) * 1000;
  if (p) {
    if (p.bot) return ph.at + T.bot + (ph.k === 'rolled' ? T.roll : 0); // long enough to see the dice land and the ways light up
    if (!p.online) return Math.max(ph.at, p.offAt) + (ph.k === 'show' ? T.awayShow : T.away);
    return ph.k === 'show' ? ph.at + T.show : limit ? ph.at + limit : 0;
  }
  switch (ph.k) {
    case 'intro': return ph.at + T.intro;
    case 'move': return ph.at + ph.path.length * T.hop + T.land;
    case 'ask': return ph.at + T.ask;
    case 'accuse': return ph.at + T.drum;
    case 'wrong': return ph.at + T.wrong;
  }
  return 0;
}

function nextTurn(s: State, now: number) {
  cur(s).dragged = false; // a room you were dragged to is only free on your very next turn
  const n = s.order.length, i = s.order.indexOf(s.turn);
  for (let k = 1; k <= n; k++) { const id = s.order[(i + k) % n]; if (!s.players[id].out) { s.turn = id; break; } }
  s.turns++; to(s, { k: 'turn', at: now });
}
function walk(s: State, path: number[], now: number, tunnel = false) {
  const p = cur(s), from = placeOf(s, p); p.dragged = false;
  s.places[p.suspect] = path[path.length - 1]; to(s, { k: 'move', at: now, from, path, tunnel });
}
function go(s: State, room: number, now: number): boolean {
  if (s.phase.k !== 'rolled' || !ROOMS[room] || placeOf(s, cur(s)) === room) return false;
  walk(s, route(placeOf(s, cur(s)), room).slice(0, s.phase.steps), now); return true;
}
function accuse(s: State, cards: number[], now: number) {
  if ((s.phase.k !== 'turn' && s.phase.k !== 'end') || cards.length !== 3 || cards.some((c, i) => !(c >= 0 && c < N_CARDS) || kindOf(c) !== i)) return;
  to(s, { k: 'accuse', at: now, cards: [cards[0], cards[1], cards[2]] });
}
const canShow = (p: Detective, t: Theory) => p.hand.filter(c => t.cards.includes(c));
function show(s: State, c: number, now: number) {
  const t = theoryNow(s); if (s.phase.k !== 'show' || !t) return;
  const p = s.players[s.phase.by]; if (!canShow(p, t).includes(c)) return;
  t.by = p.rid; t.card = c; to(s, { k: 'end', at: now });
}
/** when nobody chooses, show something the asker has seen already if there is one */
function showAny(s: State, now: number) {
  const t = theoryNow(s); if (s.phase.k !== 'show' || !t) return;
  const can = canShow(s.players[s.phase.by], t), before = can.filter(c => s.theories.some(o => o !== t && o.who === t.who && o.card === c));
  show(s, pick(before.length ? before : can), now);
}

function act(s: State, rid: string, a: any, now: number) {
  const p = s.players[rid]; if (!p || !own(s.players, rid)) return;
  if (a.k === 'suspect') { if (s.phase.k === 'lobby') { p.suspect = freeSuspect(s, p.suspect + 1, rid); s.v++; } return; }
  if (a.k === 'show') { if (s.phase.k === 'show' && s.phase.by === rid) show(s, Number(a.c), now); return; }
  if (a.k === 'haunt') { // ghosts take it in turns, and leave the big moments alone
    const what = Number(a.what), k = s.phase.k; if (!p.out || !HAUNTS[what] || k === 'lobby' || k === 'accuse' || k === 'wrong' || k === 'over') return;
    if (now < (p.haunted || 0) + T.haunt || (s.haunt && now < s.haunt.at + T.hush)) return;
    p.haunted = now; s.haunt = { by: rid, what, at: now }; s.v++; return;
  }
  if (rid !== s.turn || p.out) return;
  const at = placeOf(s, p), ph = s.phase.k;
  switch (a.k) {
    case 'roll': {
      if (ph !== 'turn') return;
      const dice = s.settings.walk === 'dice' ? [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)] : [];
      to(s, { k: 'rolled', at: now, dice, steps: dice.length ? dice[0] + dice[1] : MANY }); return;
    }
    case 'tunnel': if (ph === 'turn' && at < 100 && ROOMS[at].tunnel !== undefined) walk(s, [ROOMS[at].tunnel!], now, true); return;
    case 'stay': if (ph === 'turn' && at < 100 && p.dragged) { p.dragged = false; to(s, { k: 'theory', at: now }); } return;
    case 'go': go(s, Number(a.room), now); return;
    case 'theory': {
      const who = Number(a.s), what = Number(a.w); if (ph !== 'theory' || at >= 100 || !SUSPECTS[who] || !WEAPONS[what - W0]) return;
      s.theories.push({ who: rid, cards: [who, what, R0 + at], passed: [], by: '', card: -1 }); p.theories++;
      // the suspect and the weapon are brought to the room
      if (s.places[who] !== at) { s.places[who] = at; const q = inOrder(s).find(x => x.suspect === who); if (q) q.dragged = true; }
      s.weapons[what - W0] = at; to(s, { k: 'ask', at: now, i: 1 }); return;
    }
    case 'accuse': accuse(s, Array.isArray(a.cards) ? a.cards.map(Number) : [], now); return;
    case 'end': if (ph === 'end') nextTurn(s, now); return;
  }
}

function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due || now < due) return false;
  const ph = s.phase, id = actor(s), a = s.players[id];
  if (a) {
    if (ph.k === 'show') showAny(s, now);
    else {
      if (a.bot) act(s, id, botAct(viewFor(s, id), a.level), now); // computer players see what their phone would, nothing more
      if (s.phase === ph) nextTurn(s, now);                        // out of time, away, or nothing to do
    }
    return s.v !== before;
  }
  switch (ph.k) {
    case 'intro': to(s, { k: 'turn', at: now }); break;
    case 'move': if (placeOf(s, cur(s)) < 100) to(s, { k: 'theory', at: now }); else nextTurn(s, now); break;
    case 'ask': {
      const t = theoryNow(s)!, n = s.order.length;
      if (ph.i >= n) { to(s, { k: 'end', at: now }); break; }
      const q = s.players[s.order[(s.order.indexOf(t.who) + ph.i) % n]];
      if (canShow(q, t).length) to(s, { k: 'show', at: now, by: q.rid }); else { t.passed.push(q.rid); to(s, { k: 'ask', at: now, i: ph.i + 1 }); }
      break;
    }
    case 'accuse':
      if (ph.cards.every((c, i) => c === s.envelope[i])) to(s, { k: 'over', at: now, winner: s.turn, why: 'solved' });
      else { cur(s).out = true; to(s, { k: 'wrong', at: now, cards: ph.cards }); }
      break;
    case 'wrong': {
      const left = s.order.map(r => s.players[r]).filter(p => !p.out), people = s.order.some(r => !s.players[r].bot);
      if (people && !left.some(p => !p.bot)) to(s, { k: 'over', at: now, winner: '', why: 'escaped' }); // no person left to play for
      else if (left.length === 1) to(s, { k: 'over', at: now, winner: left[0].rid, why: 'last' });
      else nextTurn(s, now);
    }
  }
  return s.v !== before;
}

export function viewFor(s: State, rid: string | null): View {
  const ids = s.phase.k === 'lobby' ? inOrder(s).map(p => p.rid) : s.order, ix = (r: string) => ids.indexOf(r);
  const out: View = {
    game: 'mystery', v: s.v, gid: s.gid, settings: s.settings, phase: s.phase, until: deadline(s), turn: ix(s.turn), places: s.places, weapons: s.weapons, turns: s.turns,
    players: ids.map(r => { const p = s.players[r]; return { rid: r, name: p.name, bot: p.bot, level: p.level, online: p.online, suspect: p.suspect, cards: p.hand.length, out: p.out, dragged: p.dragged }; }),
    theories: s.theories.map(t => ({ who: ix(t.who), cards: t.cards, passed: t.passed.map(ix), by: ix(t.by) })),
  };
  if (s.haunt) out.haunt = { ...s.haunt, by: ix(s.haunt.by) };
  if (s.phase.k === 'over') { out.envelope = s.envelope; out.held = ids.map(r => s.players[r].hand); }
  const me = rid === null ? undefined : s.players[rid];
  if (me && s.phase.k !== 'lobby') {
    const t = theoryNow(s), seen: any[] = [], gave: any[] = [];
    s.theories.forEach((x, n) => { if (x.card < 0) return; if (x.who === rid) seen.push({ c: x.card, by: ix(x.by), n }); if (x.by === rid) gave.push({ c: x.card, to: ix(x.who), n }); });
    out.you = { i: ix(me.rid), hand: me.hand, seen, gave, must: s.phase.k === 'show' && s.phase.by === rid && t ? canShow(me, t) : [], rest: Math.max((me.haunted || 0) + T.haunt, s.haunt ? s.haunt.at + T.hush : 0) };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'mystery', dir: 'mystery/', title: 'Mistletoe Manor', tagline: 'A country-house whodunnit for up to 8 detectives', maxPlayers: 8, levels: LEVELS,
  botNames: ['Marple Syrup', 'Sherlock Gnomes', 'Poirot-gi', 'Inspector Paws', 'Clue-dolph', 'Miss Terry', 'Al E. Bye', 'Sir Cumstance'],
  settings: [
    { key: 'walk', label: 'Getting about', opts: [{ name: 'Dice', small: 'the classic way', v: 'dice' }, { name: 'Any room', small: 'quicker game', v: 'any' }] },
    { key: 'time', label: 'Thinking time', opts: [{ name: '1 min', v: 60 }, { name: '2 min', v: 120 }, { name: 'No limit', v: 0 }] },
    { key: 'scare', label: 'Scares', opts: [{ name: 'Terrifying', small: 'screams, lightning, ghosts', v: true }, { name: 'Gentle', small: 'no flashes or screams', v: false }] },
    { key: 'help', label: 'Notebook help', opts: [{ name: 'On', small: 'fills in who passed', v: true }, { name: 'Off', small: 'only cards you saw', v: false }] },
  ],
  newGame, seated, start, act, advance, viewFor,
  canStart: s => (Object.keys(s.players).length < 2 ? 'Two or more players needed' : ''),
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
