// Champions: the rules. A team quiz for 2 to 8 where teammates are rivals too. No DOM.
// Each round: a category is announced; each side secretly votes for who goes up; everyone else secretly bets on the head to
// head; the two champions race to buzz; the winner's side fills in the rest of the board, three strikes and the other side
// can steal the lot. The last round is everyone alone. In sides, a pot goes to the winner's people: your answers are yours, and
// the rest is shared. Whoever is lent to the other side banks for the player they swapped with. So a side's score is what its people earned.
// Playing solo, the room votes two people up, the winner plays the board alone, and everyone else can steal.
// Secrets: votes, bets, purses, steal ideas and hidden answers never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { BOARDS, type Board } from './content';
import { find, norm } from './match';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; home: string; pts: number; purse: number; ups: number; note: string; noteN: number }
export interface Round {
  n: number; q: number; mult: number; swap: string[];
  votes: Record<string, string>; bets: Record<string, { on: string; stake: number }>;
  champs: string[]; up: Record<string, string[]>;           // up: who each side (or 'all') may vote for
  turn: number; tries: number; best: number; bestBy: string; // the head to head
  shown: Record<number, string>; missed: string[]; strikes: number; control: string; pot: number;
  ideas: Record<string, string>; locked: Record<string, boolean>;
  winner: string; stole: string[]; duelBy: string; gossip: string; got: Record<string, number>;
}
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'round' | 'vote' | 'picked' | 'bet' | 'ready' | 'buzz' | 'steal' | 'score' | 'finalintro' | 'final' | 'finalshow' | 'over'; at: number }
  | { k: 'answer' | 'board'; at: number; by: string }
  | { k: 'said'; at: number; by: string; text: string; hit: number; duel: boolean }
  | { k: 'won'; at: number; by: string; toss: boolean }
  | { k: 'steals'; at: number; list: { rid: string; text: string; hit: number }[] }
  | { k: 'reveal'; at: number; list: number[] };
export interface State extends PartyState {
  game: 'champions'; players: Record<string, Player>; phase: Phase;
  order: string[]; scores: Record<string, number>; plan: number[]; used: number[]; rd: Round | null; last: string[];
  finals: Record<string, string[]>; done: Record<string, boolean>;
}
export interface Slot { t: string; p: number; by: string; who?: string[] }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; loan: boolean; pts: number; help: boolean; total?: number; purse?: number }
export interface View {
  game: 'champions'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[];
  round: null | { n: number; of: number; mult: number; final: boolean; cat: string; q: string; slots: (Slot | null)[]; strikes: number; champs: string[]; control: string; pot: number; swap: string[]; done: string[]; duelBy: string; gossip: string; winner: string; stole: string[]; got: Record<string, number> };
  /** only on that player's own phone */
  you?: { rid: string; side: string; purse: number; vote: string[]; voted: string; betting: boolean; bet: { on: string; stake: number } | null; betWon: number; choices: string[]; idea: string; locked: boolean; stealer: 'lead' | 'help' | 'own' | ''; ideas: { name: string; t: string }[]; finals: string[]; done: boolean; note: string; noteN: number };
}

export const T = { sec: 1000, intro: 6000, round: 5500, vote: 25000, picked: 6500, bet: 25000, ready: 3600, buzz: 18000, said: 2700, won: 5000, steals: 4200, reveal: 900, after: 2600, score: 6500, finalintro: 7000, final: 60000, finalshow: 11000, away: 5000, bot: 1400 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
/** the purse everyone starts with: fuller on the smaller side */
export const purseFor = (mine: number, theirs: number) => perHead(PURSE, mine, theirs, 5);
export const STAKES = [10, 25, 50];
export const PURSE = 50, DUEL = 20, FINAL_N = 5;
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** where the questions already asked are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): number[] => [], save: (_: number[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const members = (s: State, side: string) => table(s).filter(p => p.side === side);
const here = (p: Player) => p.bot || p.online;
const board = (s: State): Board => BOARDS[s.rd!.q];
const hidden = (s: State) => board(s).answers.map((_, i) => i).filter(i => !(i in s.rd!.shown));
const match = (s: State, t: string) => find(t, board(s).answers.map(a => a.says));
const isFinal = (s: State) => !!s.rd && s.rd.n >= Number(s.settings.rounds);
function to(s: State, p: Phase) { s.phase = p; s.v++; for (const r of s.order) s.players[r].note = ''; }
function tell(p: Player, t: string) { p.note = t; p.noteN++; }

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'champions', v: 1, players: {}, settings: { teams: 'gb', rounds: 5, pack: 'mix', time: 30, twist: true }, phase: { k: 'lobby' }, order: [], scores: {}, plan: [], used: prev ? prev.used : memory.load(), rd: null, last: [], finals: {}, done: {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
const fresh = () => ({ side: '', home: '', pts: 0, purse: PURSE, ups: 0, note: '', noteN: 0 });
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
function canStart(s: State): string {
  const all = everyone(s); if (all.length < 2) return 'Two or more players needed';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid], home: side[p.rid] }));
  s.order = all.map(p => p.rid); s.last = []; s.finals = {}; s.done = {}; s.rd = null;
  all.forEach(p => { const mine = members(s, p.side).length; p.purse = purseFor(mine, solo(s) ? 0 : s.order.length - mine); });
  s.scores = {}; if (!solo(s)) { s.scores.A = 0; s.scores.B = 0; }
  const need = Number(s.settings.rounds) + 1, fits = BOARDS.map((_, i) => i).filter(i => s.settings.pack === 'mix' || BOARDS[i].pack === s.settings.pack);
  let left = fits.filter(i => !s.used.includes(i)); if (left.length < need) { s.used = s.used.filter(i => !fits.includes(i)); left = fits; }
  s.plan = shuffle(left.slice()).slice(0, need); s.used = s.used.concat(s.plan); memory.save(s.used);
  to(s, { k: 'intro', at: now });
}

// ---------- a round ----------
function openRound(s: State, n: number, now: number) {
  const of = Number(s.settings.rounds); table(s).forEach(p => { p.side = p.home; });
  const rd: Round = s.rd = { n, q: s.plan[n], mult: n === of - 1 ? 2 : 1, swap: [], votes: {}, bets: {}, champs: [], up: {}, turn: 0, tries: 0, best: -1, bestBy: '', shown: {}, missed: [], strikes: 0, control: '', pot: 0, ideas: {}, locked: {}, winner: '', stole: [], duelBy: '', gossip: '', got: {} };
  if (n >= of) { to(s, { k: 'finalintro', at: now }); return; }
  if (solo(s)) {
    const all = table(s).map(p => p.rid), rested = all.filter(r => !s.last.includes(r));
    rd.up.all = rested.length >= 3 ? rested : all;
  } else {
    // the twist: halfway through, one player from each side is lent to the other for a round
    if (s.settings.twist && n === Math.floor(of / 2) && members(s, 'A').length > 1 && members(s, 'B').length > 1) {
      const a = shuffle(members(s, 'A'))[0], b = shuffle(members(s, 'B'))[0]; a.side = 'B'; b.side = 'A'; rd.swap = [a.rid, b.rid];
    }
    // whoever went up last time sits this vote out, so the same person can't be sent every time
    for (const x of ['A', 'B']) { const all = members(s, x), on = all.filter(here), who = (on.length ? on : all).map(p => p.rid), rested = who.filter(r => !s.last.includes(r)); rd.up[x] = who.length >= 3 && rested.length ? rested : who; }
  }
  to(s, { k: 'round', at: now });
}
const ballot = (s: State, p: Player): string[] => { const l = s.rd!.up[solo(s) ? 'all' : p.side] || []; return solo(s) ? (l.length > 2 ? l.filter(r => r !== p.rid) : []) : l.length > 1 ? l : []; };
function count(s: State) {
  const rd = s.rd!, top = (list: string[]) => list.map(r => ({ r, n: Object.keys(rd.votes).filter(v => rd.votes[v] === r).length, on: here(s.players[r]) ? 1 : 0, u: s.players[r].ups, x: Math.random() })).sort((a, b) => b.on - a.on || b.n - a.n || a.u - b.u || a.x - b.x).map(x => x.r);
  rd.champs = solo(s) ? top(rd.up.all).slice(0, 2) : [top(rd.up.A)[0], top(rd.up.B)[0]];
  rd.champs.forEach(r => { s.players[r].ups++; }); s.last = rd.champs.slice();
}
const bettors = (s: State) => table(s).filter(p => !s.rd!.champs.includes(p.rid));
const other = (s: State, r: string) => s.rd!.champs[s.rd!.champs[0] === r ? 1 : 0];

function reveal(s: State, i: number, by: string) { const rd = s.rd!; rd.shown[i] = by; rd.pot += board(s).answers[i].p; }
/** every point a side has belongs to somebody on it. On loan, what you win is banked by the player you swapped with, who does the same for you */
function earn(s: State, rid: string, n: number) {
  const p = s.players[rid], to = p.side === p.home ? rid : s.rd!.swap.find(r => r !== rid)!, g = s.rd!.got;
  s.players[to].pts += n; g[to] = (g[to] || 0) + n; if (!solo(s)) s.scores[p.side] += n;
}
/** the final and the purses are worth more a head on the smaller side, so a bigger side has no head start */
function each(s: State, side: string, n: number) { if (solo(s)) return n; const mine = members(s, side).length; return perHead(n, mine, s.order.length - mine); }

/** someone gives an answer in the head to head or on the board. False if it doesn't count as a go */
function say(s: State, p: Player, text: string, now: number): boolean {
  const rd = s.rd!, duel = s.phase.k === 'answer', hit = match(s, text);
  if (hit >= 0 && hit in rd.shown) { tell(p, `"${text}" is already up there. Try another.`); s.v++; return false; }
  if (hit < 0 && rd.missed.includes(norm(text))) { tell(p, `"${text}" has been tried. Try another.`); s.v++; return false; }
  if (hit >= 0) reveal(s, hit, p.rid); else if (text) rd.missed.push(norm(text));
  to(s, { k: 'said', at: now, by: p.rid, text, hit, duel }); return true;
}
function afterSaid(s: State, ph: Extract<Phase, { k: 'said' }>, now: number) {
  const rd = s.rd!;
  if (!ph.duel) {
    if (ph.hit < 0) rd.strikes++;
    if (!hidden(s).length) { finish(s, rd.control, [], now); return; }
    if (rd.strikes >= 3) { to(s, { k: 'steal', at: now }); return; }
    nextOnBoard(s, ph.by, now); return;
  }
  rd.tries++;
  const second = rd.tries % 2 === 0;
  if (ph.hit >= 0 && (rd.best < 0 || ph.hit < rd.best)) { rd.best = ph.hit; rd.bestBy = ph.by; }
  if (rd.best === 0 || (rd.best >= 0 && second)) { won(s, rd.bestBy, false, now); return; }
  if (rd.tries >= 4) { won(s, rd.champs[Math.floor(Math.random() * 2)], true, now); return; }
  to(s, { k: 'answer', at: now, by: other(s, ph.by) });
}
/** the head to head is settled: pay the bets. A toss-up (nobody got anything) pays nobody */
function won(s: State, by: string, toss: boolean, now: number) {
  const rd = s.rd!; rd.duelBy = by; rd.control = s.players[by].side;
  if (!toss) {
    earn(s, by, DUEL); let turncoats = 0;
    for (const p of bettors(s)) {
      const b = rd.bets[p.rid]; if (!b) continue;
      p.purse = Math.max(0, p.purse + (b.on === by ? b.stake : -b.stake));
      if (!solo(s) && s.players[b.on].side !== p.side) turncoats++;
    }
    // told without names, and only when it could have been more than one person
    if (turncoats && Object.keys(rd.bets).length > 1) rd.gossip = turncoats > 1 ? `${turncoats} people bet against their own champion!` : 'Somebody bet against their own champion!';
  }
  else rd.bets = {};
  to(s, { k: 'won', at: now, by, toss });
}
function nextOnBoard(s: State, after: string, now: number) {
  const all = members(s, s.rd!.control), i = all.findIndex(p => p.rid === after);
  for (let k = 1; k <= all.length; k++) { const p = all[(i + k) % all.length]; if (here(p) || k === all.length) { to(s, { k: 'board', at: now, by: p.rid }); return; } }
}
const stealers = (s: State) => table(s).filter(p => p.side !== s.rd!.control);
/** on a team, the champion gives the steal and teammates whisper ideas to their phone; solo, everyone steals for themselves */
const lead = (s: State) => { const c = s.rd!.champs.find(r => s.players[r].side !== s.rd!.control)!; return here(s.players[c]) ? c : (stealers(s).find(here) || s.players[c]).rid; };
function steal(s: State, now: number) {
  const rd = s.rd!, list: { rid: string; text: string; hit: number }[] = [], judge = (r: string, t: string) => { let h = match(s, t); if (h in rd.shown) h = -1; list.push({ rid: r, text: t, hit: h }); };
  if (solo(s)) stealers(s).forEach(p => { if (rd.ideas[p.rid]) judge(p.rid, rd.ideas[p.rid]); });
  else { const l = lead(s), t = rd.ideas[l] || stealers(s).map(p => rd.ideas[p.rid]).find(Boolean); if (t) judge(l, t); }
  const right = list.filter(x => x.hit >= 0);
  right.forEach(x => { if (!(x.hit in rd.shown)) reveal(s, x.hit, x.rid); });
  rd.stole = right.map(x => x.rid); to(s, { k: 'steals', at: now, list });
}
function finish(s: State, side: string, thieves: string[], now: number) {
  const rd = s.rd!;
  if (solo(s)) { const to = thieves.length ? thieves : [side], each = Math.round((rd.pot * rd.mult) / to.length); to.forEach(r => earn(s, r, each)); rd.winner = to[0]; }
  else {
    // the answers a side found belong to whoever found them; everything else in the pot is shared out between them all
    rd.winner = side; const us = members(s, side), pay: Record<string, number> = {}; let rest = rd.pot * rd.mult; us.forEach(p => { pay[p.rid] = 0; });
    Object.keys(rd.shown).forEach(i => { const r = rd.shown[+i]; if (r in pay) { const n = board(s).answers[+i].p * rd.mult; pay[r] += n; rest -= n; } });
    us.forEach((p, i) => earn(s, p.rid, pay[p.rid] + Math.floor(rest / us.length) + (i < rest % us.length ? 1 : 0)));
  }
  to(s, { k: 'reveal', at: now, list: hidden(s).reverse() });
}

// ---------- the final: everyone for themselves ----------
const finalHits = (s: State, rid: string) => { const out: number[] = []; (s.finals[rid] || []).forEach(t => { const i = match(s, t); if (i >= 0 && !out.includes(i)) out.push(i); }); return out; };
function scoreFinal(s: State, now: number) {
  const b = board(s), sum: Record<string, number> = {};
  table(s).forEach(p => { sum[p.rid] = finalHits(s, p.rid).reduce((n, i) => n + b.answers[i].p, 0) * (solo(s) ? 2 : 1); earn(s, p.rid, each(s, p.side, sum[p.rid])); });
  to(s, { k: 'finalshow', at: now });
}

// ---------- what phones send ----------
const clean = (t: unknown) => String(t ?? '').replace(/[\u0000-\u001f\s]+/g, ' ').trim().slice(0, 40);
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase, rd = s.rd;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!rd || !s.order.includes(rid)) return;
  const text = clean(a.t), real = /[a-z0-9\u00c0-\u024f]/i.test(text);
  switch (a.k) {
    case 'vote': if (ph.k === 'vote' && ballot(s, p).includes(a.r)) { rd.votes[rid] = a.r; s.v++; } return;
    case 'bet': {
      if (ph.k !== 'bet' || rd.champs.includes(rid) || !rd.champs.includes(a.on)) return;
      const stake = Number(a.stake); if (!STAKES.includes(stake) || stake > Math.max(p.purse, STAKES[0])) return; // an empty purse still gets the smallest bet
      rd.bets[rid] = { on: a.on, stake }; s.v++; return;
    }
    case 'nobet': if (ph.k === 'bet' && !rd.champs.includes(rid)) { delete rd.bets[rid]; rd.locked[rid] = true; s.v++; } return;
    case 'buzz': if (ph.k === 'buzz' && rd.champs.includes(rid)) to(s, { k: 'answer', at: now, by: rid }); return;
    case 'answer': if ((ph.k === 'answer' || ph.k === 'board') && ph.by === rid && real) say(s, p, text, now); return;
    case 'idea': case 'steal': {
      const early = ph.k === 'board' || (ph.k === 'said' && !ph.duel); if ((!early && ph.k !== 'steal') || p.side === rd.control || !real) return;
      const h = match(s, text); if (h >= 0 && h in rd.shown) { tell(p, `"${text}" is already up there. Try another.`); s.v++; return; }
      rd.ideas[rid] = text; p.note = ''; if (ph.k === 'steal') rd.locked[rid] = true; s.v++; return;
    }
    case 'final': {
      const l = (s.finals[rid] = s.finals[rid] || []); if (ph.k !== 'final' || !real || l.length >= FINAL_N || s.done[rid]) return;
      const h = match(s, text); if (l.some(t => norm(t) === norm(text) || (h >= 0 && match(s, t) === h))) { tell(p, "You've said that one."); s.v++; return; }
      l.push(text); p.note = ''; s.v++; return;
    }
    case 'unfinal': if (ph.k === 'final' && !s.done[rid] && own(s.finals, rid)) { s.finals[rid] = s.finals[rid].filter((_, i) => i !== Number(a.i)); s.v++; } return;
    case 'done': if (ph.k === 'final') { s.done[rid] = true; s.v++; } return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  switch (ph.k) {
    case 'answer': case 'board': { const p = s.players[ph.by]; return p.bot || p.online ? ph.at + Number(s.settings.time) * T.sec : Math.max(ph.at, p.offAt) + T.away; }
    case 'steal': return ph.at + Number(s.settings.time) * T.sec;
    case 'reveal': return ph.at + ph.list.length * T.reveal + T.after;
    default: return ph.at + T[ph.k];
  }
}
/** nobody who is here still has something to send */
function allIn(s: State): boolean {
  const rd = s.rd, on = table(s).filter(here); if (!rd) return false;
  switch (s.phase.k) {
    case 'vote': return on.every(p => !ballot(s, p).length || own(rd.votes, p.rid));
    case 'bet': return bettors(s).filter(here).every(p => own(rd.bets, p.rid) || rd.locked[p.rid]);
    case 'steal': return solo(s) ? stealers(s).filter(here).every(p => rd.locked[p.rid]) : !!rd.locked[lead(s)];
    case 'final': return on.every(p => s.done[p.rid]);
  }
  return false;
}
/** computer players. They don't peek: how good they are decides how often they think of something on the board */
function think(s: State, p: Player, salt: string | number): string {
  const b = board(s), left = hidden(s), skill = [0.45, 0.65, 0.85][p.level] * (0.6 + (0.4 * left.length) / b.answers.length);
  if (left.length && Math.random() < skill) { let x = Math.random() * left.reduce((n, i) => n + b.answers[i].p, 0); for (const i of left) { x -= b.answers[i].p; if (x <= 0) return b.answers[i].says[0]; } return b.answers[left[0]].says[0]; }
  const wrong = b.wrong.filter(w => !s.rd!.missed.includes(norm(w))); return wrong.length ? wrong[Math.floor(dice(p.rid, salt) * wrong.length)] : 'Er, pass';
}
function bots(s: State, now: number) {
  const ph = s.phase, rd = s.rd; if (!rd || !('at' in ph)) return;
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue;
    const r = dice(p.rid, ph.at), slow = 2 - p.level, late = (n: number) => now >= ph.at + n * (T.bot / 1400);
    if (ph.k === 'vote' && late(1500 + r * 5000) && !rd.votes[p.rid]) { const l = ballot(s, p); if (l.length) act(s, p.rid, { k: 'vote', r: l[Math.floor(r * l.length)] }, now); }
    else if (ph.k === 'bet' && late(1500 + r * 5000) && !rd.bets[p.rid] && !rd.champs.includes(p.rid)) { const mine = rd.champs.find(c => s.players[c].side === p.side), on = mine && r < 0.75 ? mine : rd.champs[r * 100 % 1 < 0.5 ? 0 : 1], can = STAKES.filter(x => x <= p.purse); act(s, p.rid, { k: 'bet', on, stake: can.length ? can[Math.floor(r * 17 % can.length)] : STAKES[0] }, now); }
    else if (ph.k === 'buzz' && rd.champs.includes(p.rid) && late(2600 + slow * 2000 + r * 3500)) act(s, p.rid, { k: 'buzz' }, now);
    else if ((ph.k === 'answer' || ph.k === 'board') && ph.by === p.rid && late(1800 + r * 3200)) say(s, p, think(s, p, ph.at), now);
    else if (ph.k === 'steal' && p.side !== rd.control && late(2500 + r * 3500) && !rd.locked[p.rid]) {
      // a computer champion listens to a teammate, if one has an idea
      const said = !solo(s) && lead(s) === p.rid ? stealers(s).filter(q => !q.bot).map(q => rd.ideas[q.rid]).find(Boolean) : '';
      const people = !solo(s) && lead(s) === p.rid && stealers(s).some(q => !q.bot && q.online); if (people && !said && !late(14000)) continue;
      rd.ideas[p.rid] = said || think(s, p, ph.at); rd.locked[p.rid] = true; s.v++;
    }
    else if (ph.k === 'final' && !s.done[p.rid] && late(5000 + r * 12000)) {
      const b = board(s); for (let i = 0; i < FINAL_N; i++) { const t = think(s, p, i); if (b.answers.some(x => x.says[0] === t) || b.wrong.includes(t)) act(s, p.rid, { k: 'final', t }, now); }
      act(s, p.rid, { k: 'done' }, now);
    }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s)) return false;
  const ph = s.phase, rd = s.rd!;
  switch (ph.k) {
    case 'intro': openRound(s, 0, now); break;
    case 'round': if (table(s).some(p => ballot(s, p).length)) to(s, { k: 'vote', at: now }); else { count(s); to(s, { k: 'picked', at: now }); } break;
    case 'vote': count(s); to(s, { k: 'picked', at: now }); break;
    case 'picked': to(s, { k: bettors(s).length ? 'bet' : 'ready', at: now }); break;
    case 'bet': to(s, { k: 'ready', at: now }); break;
    case 'ready': to(s, { k: 'buzz', at: now }); break;
    case 'buzz': to(s, { k: 'answer', at: now, by: rd.champs[Math.floor(Math.random() * 2)] }); break; // nobody dared: one of them is asked
    case 'answer': to(s, { k: 'said', at: now, by: ph.by, text: '', hit: -1, duel: true }); break;
    case 'board': {
      const p = s.players[ph.by];
      if (!here(p) && members(s, rd.control).some(here)) nextOnBoard(s, ph.by, now); // gone to get a drink: a teammate goes instead
      else to(s, { k: 'said', at: now, by: ph.by, text: '', hit: -1, duel: false });
      break;
    }
    case 'said': afterSaid(s, ph, now); break;
    case 'won': if (hidden(s).length) nextOnBoard(s, ph.by, now); else finish(s, rd.control, [], now); break;
    case 'steal': steal(s, now); break;
    case 'steals': finish(s, rd.stole.length && !solo(s) ? s.players[rd.stole[0]].side : rd.control, rd.stole, now); break;
    case 'reveal': to(s, { k: 'score', at: now }); break;
    case 'score': openRound(s, rd.n + 1, now); break;
    case 'finalintro': to(s, { k: 'final', at: now }); break;
    case 'final': scoreFinal(s, now); break;
    case 'finalshow': if (!solo(s)) table(s).forEach(p => { s.scores[p.side] += p.purse; }); to(s, { k: 'over', at: now }); break; // the purses open, and count for the side too
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
/** "Give me choices": some that are on the board and as many that aren't, in a steady order */
function choices(s: State, p: Player): string[] {
  const b = board(s), n = isFinal(s) ? 5 : 3, seed = Object.keys(s.rd!.shown).length + '/' + s.rd!.missed.length, by = (t: string) => dice(p.rid, s.rd!.q, seed, t);
  const good = hidden(s).map(i => b.answers[i].says[0]), bad = b.wrong.filter(w => !s.rd!.missed.includes(norm(w))), take = (l: string[]) => l.sort((x, y) => by(x) - by(y)).slice(0, n);
  return [...take(good), ...take(bad)].sort((x, y) => by(x + '.') - by(y + '.'));
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, rd = s.rd, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, end = ph.k === 'over', alone = solo(s);
  const names = TEAMS[String(s.settings.teams)];
  const out: View = {
    game: 'champions', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: s.scores[id] || 0 })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, loan: !lob && p.side !== p.home, pts: p.pts, help: p.help, ...(end ? { purse: p.purse, total: p.pts + p.purse } : {}) })),
    round: null,
  };
  if (rd && !lob) {
    const b = board(s), fin = isFinal(s), all = ['reveal', 'score', 'finalshow', 'over'].includes(ph.k), asked = !['round', 'vote', 'picked', 'bet', 'ready', 'finalintro'].includes(ph.k);
    const hits: Record<string, number[]> = {}; if (fin && all) s.order.forEach(r => { hits[r] = finalHits(s, r); });
    const done = ph.k === 'vote' ? Object.keys(rd.votes) : ph.k === 'bet' ? s.order.filter(r => rd.bets[r] || rd.locked[r]) : ph.k === 'steal' ? Object.keys(rd.locked) : ph.k === 'final' ? Object.keys(s.done) : [];
    out.round = {
      n: rd.n, of: Number(s.settings.rounds), mult: rd.mult, final: fin, cat: b.cat, q: asked ? b.q : '', strikes: rd.strikes, champs: rd.champs, control: rd.control, pot: rd.pot, swap: rd.swap, done, duelBy: rd.duelBy, gossip: rd.gossip, winner: rd.winner, stole: rd.stole, got: all ? rd.got : {},
      slots: !asked ? b.answers.map(() => null) : b.answers.map((x, i) => (i in rd.shown || all ? { t: x.says[0], p: x.p, by: rd.shown[i] || '', ...(fin ? { who: s.order.filter(r => hits[r] && hits[r].includes(i)) } : {}) } : null)),
    };
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && rd) {
    const theirs = me.side !== rd.control, stealing = ph.k === 'steal' && theirs, early = theirs && !!rd.control && (ph.k === 'board' || (ph.k === 'said' && !ph.duel));
    const myGo = (ph.k === 'answer' || ph.k === 'board') && ph.by === rid, bet = rd.bets[me.rid] || null, first = !alone && !!rd.control && lead(s) === rid;
    out.you = {
      rid: me.rid, side: me.side, purse: me.purse, vote: ph.k === 'vote' ? ballot(s, me) : [], voted: rd.votes[me.rid] || '', betting: ph.k === 'bet' && !rd.champs.includes(me.rid), bet,
      betWon: bet && rd.duelBy ? (bet.on === rd.duelBy ? bet.stake : -bet.stake) : 0,
      choices: me.help && (myGo || stealing || early || ph.k === 'final') ? choices(s, me) : [], idea: theirs ? rd.ideas[me.rid] || '' : '', locked: !!rd.locked[me.rid],
      stealer: stealing || early ? (alone ? 'own' : first ? 'lead' : 'help') : '',
      ideas: stealing && first ? stealers(s).filter(p => p !== me && rd.ideas[p.rid]).map(p => ({ name: p.name, t: rd.ideas[p.rid] })) : [],
      finals: s.finals[me.rid] || [], done: !!s.done[me.rid], note: me.note, noteN: me.noteN,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'champions', dir: 'champions/', title: 'Champions', tagline: 'Pick your champion. Win the board. Trust no teammate.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Quizzy Rascal', 'Buzz Killington', 'Brainy Blinder', 'Ada Clue', 'Mince Spy', 'Noel Idea', 'Holly Wood', 'Ivor Answer'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }, { name: 'Solo', v: 'solo' }] },
    { key: 'rounds', label: 'Rounds, plus the final', opts: [{ name: '3', v: 3 }, { name: '5', v: 5 }, { name: '7', v: 7 }] },
    { key: 'pack', label: 'Questions', opts: [{ name: 'Mixed', v: 'mix' }, { name: 'Christmas', v: 'xmas' }, { name: 'Everyday', v: 'any' }] },
    { key: 'time', label: 'Time to answer', opts: [{ name: '20s', v: 20 }, { name: '30s', v: 30 }, { name: '45s', v: 45 }] },
    { key: 'twist', label: 'Swap twist halfway', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
