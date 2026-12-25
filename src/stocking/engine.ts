// Stocking Fillers: the rules. A fill-in-the-blank party game for 3 to 8 in the spirit of the TV shows Blankety Blank and Match Game. No DOM.
// One player at a time sits in the big chair and picks a stocking blind. It holds a line with a blank. Everyone fills it in secretly:
// answers that match the chair's score, and so does making people laugh. Daft rounds are only for laughs, and nobody's name is on them until
// the votes are in. The final is the big board (what would most people say?), then doubling up: pick somebody and say what they say.
// Points are satsumas. Playing in sides, a side's score is what its people earned, with more a head on the smaller side.
// Secrets: answers not yet turned over, votes, and who you picked never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { BOARD, CHAIR, DAFT, PAIR, shown, type Line } from './lines';
import { place, plain, rude, same } from './same';

/** pts: satsumas from the game. laughs: chuckles, worth LAUGH each playing solo, and nothing but glory in sides */
export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pts: number; laughs: number; chairs: number; note: string; noteN: number }
export type Kind = 'chair' | 'daft' | 'board' | 'pair';
export interface Round { kind: Kind; opts: number[]; line: number; by: string; text: Record<string, string>; pick: Record<string, string>; order: string[]; shown: number; votes: Record<string, string>; groups: { t: string; who: string[] }[]; tips: string[]; got: Record<string, number>; laughs: Record<string, number> }
export type Phase =
  | { k: 'lobby' }
  /** choose: the chair picks a stocking. write: everyone fills in the blank. show, boardshow, pairshow: turned over one at a time.
      laugh: a chuckle for somebody. vote, votes: the daft round's vote and its result */
  | { k: 'intro' | 'choose' | 'daftintro' | 'finalintro' | 'pairintro' | 'write' | 'show' | 'laugh' | 'tally' | 'vote' | 'votes' | 'score' | 'boardshow' | 'pairshow' | 'over'; at: number };
export interface State extends PartyState {
  game: 'stocking'; players: Record<string, Player>; phase: Phase; order: string[]; plan: { kind: Kind; by: string; opts: number[] }[]; at: number; used: string[]; round: Round | null; board: Record<string, number>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; pts: number; laughs: number; total: number; help: boolean }
/** one stocking on the TV. t stays '' until it has been turned over */
export interface PubAnswer { rid: string; done: boolean; open: boolean; t: string; hit: boolean; got: number; laughs: number; pick: string }
export interface View {
  game: 'stocking'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[]; nth: number; of: number;
  round: null | { kind: Kind; line: string; by: string; answers: PubAnswer[]; tips: string[]; board: { t: string; n: number }[];
    /** the daft round: answers with no names on them, until the votes are in */
    groups: { t: string; who: string[]; votes: number; pays: Record<string, number> }[]; voted: string[] };
  /** only on that player's own phone */
  you?: { rid: string; text: string; pick: string; vote: string; mine: number; choices: string[]; /** what the big board paid */ board: number; note: string; noteN: number };
}

export const T = { sec: 1000, intro: 7500, choose: 12000, daftintro: 5500, finalintro: 9000, pairintro: 8500, first: 1800, chair: 3400, turn: 2600, last: 1800, laugh: 16000, tally: 5500, vote: 30000, votes: 9500, score: 7000, tips: 1500, slot: 3400, pair: 4200, away: 5000, bot: 1000 };
export const MATCH = 5, LAUGH = 2, DAFTVOTE = 5, SLOTS = [30, 20, 10], CONSOLE = 5, MAX = 28;
export const LEVELS = ['Odd', 'Sensible', 'Mind reader'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Heels', 'Toes'], random: ['Heels', 'Toes'] };
/** where the lines already used are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };
const BANK: Record<Kind, Line[]> = { chair: CHAIR, daft: DAFT, board: BOARD, pair: PAIR };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const lineOf = (r: Round): Line => BANK[r.kind][r.line];
const total = (s: State, p: Player) => p.pts + (solo(s) ? p.laughs * LAUGH : 0);
/** everything pays more a head on the smaller side, so a bigger side has no head start */
function each(s: State, rid: string, n: number) { if (solo(s)) return n; const mine = table(s).filter(p => p.side === s.players[rid].side).length; return perHead(n, mine, s.order.length - mine); }
export function sideScore(s: State, side: string) { return table(s).reduce((n, p) => n + (p.side === side ? p.pts : 0), 0); }
function to(s: State, k: Exclude<Phase['k'], 'lobby'>, now: number) { s.phase = { k, at: now }; s.v++; }
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0, laughs: 0, chairs: 0, note: '', noteN: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'stocking', v: 1, players: {}, settings: { teams: 'solo', size: 'normal', time: 45, voice: true }, phase: { k: 'lobby' }, order: [], plan: [], at: -1, used: prev ? prev.used : memory.load(), round: null, board: {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) {
  const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon);
  for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length;
  return 0;
}
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, help: false, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
export const LEAST = 3;
function canStart(s: State): string {
  const all = everyone(s); if (all.length < LEAST) return 'Three or more needed. Computers count';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
/** how often each player is in the big chair. With fewer players, everyone gets more goes */
export function goes(size: string, n: number) { return size === 'short' ? (n < 5 ? 2 : 1) : size === 'long' ? (n < 5 ? 4 : n < 7 ? 3 : 2) : n < 5 ? 3 : n < 7 ? 2 : 1; }
/** lines not used lately on this screen; once a bank runs out, it starts again */
function deal(s: State, kind: Kind, n: number): number[] {
  const key = (i: number) => kind + ':' + BANK[kind][i].t, all = BANK[kind].map((_, i) => i); let left = all.filter(i => !s.used.includes(key(i)));
  if (left.length < n) { s.used = s.used.filter(u => u.slice(0, kind.length + 1) !== kind + ':'); left = all; }
  const got = shuffle(left.slice()).slice(0, n); s.used = s.used.concat(got.map(key)); return got;
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s); if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] })); s.order = all.map(p => p.rid); s.round = null; s.board = {};
  // the chair goes from side to side for as long as both have somebody waiting
  let turn = s.order.slice(); if (!solo(s)) { const a = turn.filter(r => side[r] === 'A'), b = turn.filter(r => side[r] === 'B'); turn = []; while (a.length || b.length) { const x = a.length >= b.length ? a : b; turn.push(x.shift()!); } }
  const n = goes(String(s.settings.size), all.length), chairs: string[] = []; for (let i = 0; i < n; i++) chairs.push(...turn);
  const lines = deal(s, 'chair', chairs.length * 2), acts = s.settings.size === 'short' ? 1 : s.settings.size === 'long' ? 3 : 2, daft = deal(s, 'daft', acts); s.plan = [];
  chairs.forEach((by, i) => { s.plan.push({ kind: 'chair', by, opts: lines.slice(i * 2, i * 2 + 2) }); for (let k = 0; k < acts; k++) if (i + 1 === Math.round((chairs.length * (k + 1)) / acts)) s.plan.push({ kind: 'daft', by: '', opts: [daft[k]] }); });
  s.plan.push({ kind: 'board', by: '', opts: deal(s, 'board', 1) }, { kind: 'pair', by: '', opts: deal(s, 'pair', 1) });
  memory.save(s.used); s.at = -1; to(s, 'intro', now);
}

// ---------- moving through the plan ----------
function next(s: State, now: number) {
  s.at++; const it = s.plan[s.at]; if (!it) { s.round = null; to(s, 'over', now); return; }
  if (it.kind === 'chair' && !here(s.players[it.by]) && table(s).some(here)) { s.round = null; next(s, now); return; } // nobody in the chair: on to the next
  s.round = { kind: it.kind, opts: it.opts, line: it.kind === 'chair' ? -1 : it.opts[0], by: it.by, text: {}, pick: {}, order: [], shown: 0, votes: {}, groups: [], tips: [], got: {}, laughs: {} };
  if (it.kind === 'board') s.round.tips = suggest(lineOf(s.round));
  to(s, it.kind === 'chair' ? 'choose' : it.kind === 'daft' ? 'daftintro' : it.kind === 'board' ? 'finalintro' : 'pairintro', now);
}
/** three ideas from the neighbours: at least one is on the board, and they don't say which */
function suggest(l: Line): string[] { const n = l.likely.length, top = Math.floor(Math.random() * 3), rest = shuffle(Array.from({ length: n }, (_, i) => i).filter(i => i !== top)).slice(0, 2).map(i => l.likely[i]); if (l.daft.length && Math.random() < 0.5) rest[0] = l.daft[0]; return shuffle([l.likely[top], ...rest]).map(shown); }
const hits = (r: Round, rid: string) => rid !== r.by && !!r.text[r.by] && !!r.text[rid] && same(lineOf(r), r.text[r.by], r.text[rid]);
/** writing is over */
function closed(s: State, now: number) {
  const r = s.round!, ph = table(s).map(p => p.rid);
  if (r.kind === 'chair') { r.order = [r.by].concat(shuffle(ph.filter(x => x !== r.by))); r.shown = 0; to(s, 'show', now); return; }
  if (r.kind === 'daft') {
    ph.filter(x => r.text[x]).forEach(x => { const g = r.groups.find(y => plain(y.t) === plain(r.text[x]) && (plain(y.t) !== '' || y.t === r.text[x])); if (g) g.who.push(x); else r.groups.push({ t: r.text[x], who: [x] }); });
    shuffle(r.groups); to(s, r.groups.length > 1 ? 'vote' : 'votes', now); return;
  }
  r.order = shuffle(ph); r.shown = 0; to(s, r.kind === 'board' ? 'boardshow' : 'pairshow', now);
}
function give(s: State, rid: string, amount: number) { const n = each(s, rid, amount); s.players[rid].pts += n; const g = s.round!.got; g[rid] = (g[rid] || 0) + n; }
/** the points for an answer that matches the chair's. A teammate's match pays them both; the other side pinches it. Alone on a side, everyone's match pays */
function pay(s: State, rid: string) {
  const r = s.round!, a = s.players[r.by], b = s.players[rid], mates = table(s).filter(p => p.side === a.side).length; give(s, rid, MATCH); if (solo(s) || a.side === b.side || mates < 2) give(s, r.by, MATCH);
}
/** where an answer comes on the big board: 0 to 2, or -1 */
const slot = (r: Round, rid: string) => { const i = r.text[rid] ? place(lineOf(r), r.text[rid]) : -1; return i < 3 ? i : -1; };
const boardPay = (r: Round, rid: string) => (!r.text[rid] ? 0 : slot(r, rid) >= 0 ? SLOTS[slot(r, rid)] : CONSOLE);
const paired = (r: Round, rid: string) => !!r.pick[rid] && same(lineOf(r), r.text[rid] || '', r.text[r.pick[rid]] || '');
/** doubles what the big board gave you; if that was nothing much, a match is still worth ten */
const pairPay = (s: State, r: Round, rid: string) => (paired(r, rid) ? Math.max(10, s.board[rid] || 0) : 0);
/** turn over the next one. False when there are none left */
function turnOver(s: State, now: number): boolean {
  const r = s.round!, k = s.phase.k, n = k === 'boardshow' ? 3 : r.order.length; if (r.shown >= n) return false; r.shown++;
  const rid = r.order[r.shown - 1];
  if (k === 'show' && r.shown > 1 && hits(r, rid)) pay(s, rid);
  if (k === 'boardshow') { table(s).forEach(p => { if (slot(r, p.rid) === 3 - r.shown) give(s, p.rid, SLOTS[3 - r.shown]); }); if (r.shown === 3) table(s).forEach(p => { if (slot(r, p.rid) < 0) give(s, p.rid, boardPay(r, p.rid)); s.board[p.rid] = boardPay(r, p.rid); }); }
  if (k === 'pairshow') give(s, rid, pairPay(s, r, rid));
  (s.phase as { at: number }).at = now; s.phase = { ...s.phase } as Phase; s.v++; return true;
}
function count(s: State, now: number) {
  const r = s.round!;
  if (r.kind === 'chair') { Object.keys(r.votes).forEach(v => { const x = r.votes[v]; if (x) { r.laughs[x] = (r.laughs[x] || 0) + 1; s.players[x].laughs++; } }); to(s, 'tally', now); return; }
  r.groups.forEach((g, i) => { const n = Object.keys(r.votes).filter(v => r.votes[v] === String(i)).length; g.who.forEach(w => { if (n) give(s, w, n * DAFTVOTE); }); }); to(s, 'votes', now);
}

// ---------- what phones send ----------
export function clean(t: unknown): string { return Array.from(String(typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAX).join('').trim(); }
/** may this player still do something in this vote? */
const canLaughAt = (r: Round, me: string, x: unknown) => typeof x === 'string' && r.order.includes(x) && x !== me && !!r.text[x];
const canVote = (r: Round, me: string, i: number) => !!r.groups[i] && !r.groups[i].who.includes(me);
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase, r = s.round;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid) || !r) return;
  switch (a.k) {
    case 'choose': if (ph.k === 'choose' && r.by === rid && (a.n === 0 || a.n === 1)) choose(s, a.n, now); return;
    case 'write': {
      if (ph.k !== 'write') return; const t = clean(a.t); if (!t) return;
      if (rude(t)) { tell(s, p, 'Grandma is watching. Try another one.'); return; }
      if (r.kind === 'pair') { if (!own(s.players, a.r) || !s.order.includes(a.r) || a.r === rid) return; r.pick[rid] = a.r; }
      r.text[rid] = t; p.note = ''; s.v++; return;
    }
    case 'undo': if (ph.k === 'write' && r.text[rid]) { delete r.text[rid]; delete r.pick[rid]; s.v++; } return;
    case 'laugh': if (ph.k === 'laugh' && (a.r === '' || canLaughAt(r, rid, a.r))) { r.votes[rid] = a.r; s.v++; } return;
    case 'vote': if (ph.k === 'vote' && Number.isInteger(a.n) && canVote(r, rid, a.n)) { r.votes[rid] = String(a.n); s.v++; } return;
  }
}
/** the stocking that wasn't picked goes back in the drawer for another day */
function choose(s: State, n: number, now: number) { const r = s.round!, other = r.opts[1 - n]; r.line = r.opts[n]; s.used = s.used.filter(u => u !== 'chair:' + CHAIR[other].t); memory.save(s.used); to(s, 'write', now); }

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase, r = s.round; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  switch (ph.k) {
    case 'choose': { const p = s.players[r!.by]; return here(p) ? ph.at + T.choose : Math.max(ph.at, p.offAt) + T.away; }
    case 'write': return ph.at + Number(s.settings.time) * T.sec;
    case 'show': return ph.at + (r!.shown === 0 ? T.first : r!.shown === 1 ? T.chair : T.turn) + (r!.shown === r!.order.length ? T.last : 0);
    case 'boardshow': return ph.at + T.slot + (r!.shown === 3 ? T.last * 2 : 0);
    case 'pairshow': return ph.at + (r!.shown ? T.pair : T.first);
    default: return ph.at + T[ph.k];
  }
}
/** nobody who is here still has something to do */
function allIn(s: State): boolean {
  const on = table(s).filter(here), r = s.round; if (!on.length || !r) return false;
  switch (s.phase.k) {
    case 'write': return on.every(p => r.text[p.rid]);
    case 'laugh': return on.every(p => own(r.votes, p.rid) || !r.order.some(x => canLaughAt(r, p.rid, x)));
    case 'vote': return on.every(p => own(r.votes, p.rid) || !r.groups.some((_, i) => canVote(r, p.rid, i)));
  }
  return false;
}
/** a weighted choice: the higher the pull, the more often the first few come up */
function lean(n: number, pull: number, d: number): number { const w = Array.from({ length: n }, (_, i) => Math.pow(pull, i)), all = w.reduce((a, b) => a + b, 0); let x = d * all; for (let i = 0; i < n; i++) { x -= w[i]; if (x < 0) return i; } return n - 1; }
/** what a computer player writes. It never looks at anybody else's answer */
export function invent(level: number, r: Round, me: string): string {
  const l = lineOf(r), daft = l.daft.length && (r.kind === 'daft' ? Math.random() < 0.8 : r.kind === 'chair' && Math.random() < (me === r.by ? 0.1 : [0.5, 0.3, 0.12][level]));
  const from = daft ? l.daft : l.likely; return shown(from[lean(from.length, daft ? 1 : [0.85, 0.62, 0.42][level], Math.random())]);
}
function bots(s: State, now: number) {
  const ph = s.phase, r = s.round; if (!('at' in ph) || !r) return;
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue; const d = dice(p.rid, ph.at), late = (sec: number) => now >= ph.at + sec * T.bot;
    if (ph.k === 'choose' && r.by === p.rid && late(2.5 + d * 2)) act(s, p.rid, { k: 'choose', n: d < 0.5 ? 0 : 1 }, now);
    else if (ph.k === 'write' && !r.text[p.rid] && late(4 + d * 11)) {
      const others = s.order.filter(x => x !== p.rid); act(s, p.rid, { k: 'write', t: invent(p.level, r, p.rid), r: others[Math.floor(Math.random() * others.length)] }, now);
    } else if (ph.k === 'laugh' && !own(r.votes, p.rid) && late(2 + d * 4)) {
      // computers can't tell a joke, but they can tell what they have never seen before
      const l = lineOf(r), can = r.order.filter(x => canLaughAt(r, p.rid, x)), w = can.map(x => { const i = place(l, r.text[x]); return i < 0 ? 5 : i >= l.likely.length ? 4 : 0.5; });
      let x = Math.random() * (w.reduce((a, b) => a + b, 0) + 1.5), pick = ''; for (let i = 0; i < can.length; i++) { x -= w[i]; if (x < 0) { pick = can[i]; break; } } act(s, p.rid, { k: 'laugh', r: pick }, now);
    } else if (ph.k === 'vote' && !own(r.votes, p.rid) && late(5 + d * 6)) { const can = r.groups.map((_, i) => i).filter(i => canVote(r, p.rid, i)); if (can.length) act(s, p.rid, { k: 'vote', n: can[Math.floor(Math.random() * can.length)] }, now); }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s)) return false;
  switch (s.phase.k) {
    case 'intro': case 'tally': case 'score': next(s, now); break;
    case 'choose': choose(s, Math.random() < 0.5 ? 0 : 1, now); break;
    case 'daftintro': case 'finalintro': case 'pairintro': to(s, 'write', now); break;
    case 'write': closed(s, now); break;
    case 'show': if (!turnOver(s, now)) { if (s.round!.order.some(x => s.round!.text[x])) to(s, 'laugh', now); else to(s, 'tally', now); } break;
    case 'laugh': case 'vote': count(s, now); break;
    case 'votes': to(s, 'score', now); break;
    case 'boardshow': case 'pairshow': if (!turnOver(s, now)) next(s, now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
/** "Give me choices": five answers for this line, some likely and some daft */
function choices(me: Player, r: Round): string[] {
  const l = lineOf(r), by = (a: string[]) => dice(me.rid, l.t, a[0]), pick = (x: string[][], n: number) => x.slice().sort((a, b) => by(a) - by(b)).slice(0, n), d = pick(l.daft, r.kind === 'daft' ? 3 : 2), k = pick(l.likely.slice(0, 5), 5 - d.length);
  return k.concat(d).map(shown).sort((a, b) => dice(me.rid, a) - dice(me.rid, b));
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)], r = lob ? null : s.round, chairs = s.plan.filter(x => x.kind === 'chair').length;
  const out: View = {
    game: 'stocking', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone, sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: sideScore(s, id) })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, pts: p.pts, laughs: p.laughs, total: total(s, p), help: p.help })),
    nth: s.plan.slice(0, s.at + 1).filter(x => x.kind === 'chair').length, of: chairs, round: null,
  };
  if (r) {
    const l = r.line >= 0 ? lineOf(r) : null, line = l && !['daftintro', 'finalintro', 'pairintro'].includes(ph.k) ? l.t : '', k = ph.k, open = (x: string) => (k === 'show' || k === 'pairshow' ? r.order.indexOf(x) < r.shown : ['laugh', 'tally', 'boardshow'].includes(k));
    const order = r.order.length ? r.order : s.order;
    out.round = {
      kind: r.kind, line, by: r.by, tips: k === 'write' ? r.tips : [], board: k === 'boardshow' && l ? l.likely.slice(0, 3).map((a, i) => ({ t: r.shown >= 3 - i ? shown(a) : '', n: SLOTS[i] })) : [],
      answers: r.kind === 'daft' && k !== 'write' ? [] : order.map(x => { const o = open(x); return { rid: x, done: !!r.text[x], open: o, t: o ? r.text[x] || '' : '', hit: o && (r.kind === 'chair' ? hits(r, x) : r.kind === 'board' ? slot(r, x) >= 0 && r.shown >= 3 - slot(r, x) : paired(r, x)), got: r.got[x] || 0, laughs: k === 'tally' ? r.laughs[x] || 0 : 0, pick: k === 'pairshow' && o ? r.pick[x] || '' : '' }; }),
      groups: k === 'vote' ? r.groups.map(g => ({ t: g.t, who: [], votes: 0, pays: {} })) : k === 'votes' ? r.groups.map((g, i) => ({ t: g.t, who: g.who, votes: Object.keys(r.votes).filter(v => r.votes[v] === String(i)).length, pays: Object.fromEntries(g.who.map(w => [w, r.got[w] || 0])) })) : [],
      voted: k === 'laugh' || k === 'vote' ? Object.keys(r.votes) : [],
    };
    // the pair on show are two people's answers, so the other half is shown with it
    if (k === 'pairshow') out.round.answers.forEach(a => { if (a.pick) { const b = out.round!.answers.find(x => x.rid === a.pick)!; if (!b.open) b.t = r.text[a.pick] || ''; } });
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && s.order.includes(me.rid)) out.you = { rid: me.rid, text: r ? r.text[me.rid] || '' : '', pick: r ? r.pick[me.rid] || '' : '', vote: r && own(r.votes, me.rid) ? r.votes[me.rid] || '-' : '', mine: r ? r.groups.findIndex(g => g.who.includes(me.rid)) : -1, choices: r && ph.k === 'write' && me.help && !r.tips.length ? choices(me, r) : [], board: each(s, me.rid, s.board[me.rid] || 0), note: me.note, noteN: me.noteN };
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'stocking', dir: 'stocking/', title: 'Stocking Fillers', tagline: 'Fill in the blank. The dafter the better.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Auntie Pat', 'Cousin Keith', 'Great-Aunt Dot', 'Uncle Norm', 'Nana Bev', 'Big Trevor', 'Little Sue', 'Barry Next Door'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'size', label: 'Game', opts: [{ name: 'Short', v: 'short' }, { name: 'Normal', v: 'normal' }, { name: 'Long', v: 'long' }] },
    { key: 'time', label: 'Time to write', opts: [{ name: '30s', v: 30 }, { name: '45s', v: 45 }, { name: '75s', v: 75 }] },
    { key: 'voice', label: 'Read the lines aloud', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
