// Paper Chain: the rules. A quiz for 3 to 8 in the spirit of the TV show The Weakest Link. No DOM.
// The players are a chain of paper dolls. Each right answer in a row makes the paper chain longer, a wrong one tears it, and only what has been
// banked is safe. After each round the chain votes on who gets snipped. Snipped players are the scraps: they answer along on their own phones,
// share one vote, back a finalist, and race for a strip of sticky tape that puts one of them back in the chain.
// Solo: one chain, last two go head to head, and the winner keeps all of it. In sides: two chains, a turn each on the clock, and the side that
// banks less loses one of its own. A side that is waiting answers along too, and can pinch a chain the other side tears.
// Secrets: the right answer until it is marked, what people answered along, votes until they are turned over, and who backed whom.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { BANK, SPARE, type Level, type Q } from './questions';
import { LINES, type Moment } from './lines';

export interface Stat { asked: number; right: number; ms: number; banked: number; lost: number }
export interface Player extends Seat { doll: number; picks: Record<string, string>; help: boolean; side: string; out: boolean; glue: number; round: Stat; all: Stat }
export type Kind = 'intro' | 'roundintro' | 'ready' | 'ask' | 'mark' | 'time' | 'vote' | 'votes' | 'tie' | 'snip' | 'tapeintro' | 'tape' | 'tapeshow' | 'finalintro' | 'back' | 'over';
export type Phase = { k: 'lobby' } | { k: Kind; at: number };
interface Asked { t: string; opts: string[]; ok: number; who: string; pick: number; along: Record<string, number>; level: Level }
interface Run { side: string; who: string; from: string; chain: number; banked: number; left: number; secs: number; double: boolean; why: '' | 'time' | 'full' }
export interface Final { ends: [string, string]; marks: [boolean[], boolean[]]; turn: 0 | 1; worth: number; base: [number, number]; n: [number, number] }
/** what just happened, for the TV to show */
export interface Last { k: 'bank' | 'right' | 'wrong' | ''; who: string; n: number; pinch: number }
export interface State extends PartyState {
  game: 'paper'; players: Record<string, Player>; phase: Phase; order: string[]; began: number; round: number; rounds: number; pot: Record<string, number>; run: Run | null; q: Asked | null; last: Last;
  got: Record<string, number>; voting: string; votes: Record<string, string>; cards: { by: string; to: string }[]; shown: number; going: string[]; tied: string[]; judge: string; strong: string; weak: string; said: { m: Moment; i: number; n: string };
  taped: boolean; tape: null | { qs: Asked[]; easy: Asked[]; got: Record<string, { n: number; right: number; ms: number }>; back: string[] };
  fin: Final | null; backs: Record<string, string>; winner: string; used: string[]; best: number; record: boolean;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; doll: number; /** their place in the lobby, which gives them their colour */ hue: number; side: string; out: boolean; help: boolean }
export interface View {
  game: 'paper'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean; sides: { id: string; name: string; total: number }[]; players: PubPlayer[]; round: number; rounds: number; total: number; line: string;
  run: null | { side: string; who: string; chain: number; banked: number; secs: number; double: boolean; why: string; left: number; from: number; ticking: boolean };
  q: null | { t: string; opts: string[]; who: string; ok: number; pick: number; along: number; alongRight: number }; last: Last; got: Record<string, number>;
  vote: null | { side: string; left: number; cards: { by: string; to: string }[]; of: number; going: string; weak: string; tied: string[]; judge: string };
  tape: null | { racers: { rid: string; n: number; right: number }[]; of: number; back: string[] }; fin: Final | null; waiting: number; winner: string; best: number; record: boolean; awards: { t: string; who: string; n: string }[];
  /** only on that player's own phone */
  you?: { rid: string; along: boolean; hit: boolean | null; glue: number; vote: string; can: string[]; back: string; tape: null | { t: string; opts: string[]; n: number }; stat: Stat };
}

export const T = { sec: 1000, intro: 8500, roundintro: 5000, ready: 4000, ask: 14000, right: 1200, wrong: 2700, time: 8500, vote: 30000, card: 1500, held: 2600, tie: 15000, snip: 8500, tapeintro: 6500, tape: 45000, tapeshow: 7500, finalintro: 8000, back: 15000, fask: 18000, fmark: 2600, away: 4000, bot: 1000 };
/** what a chain of 1, 2, 3 ... links in a row is worth, in metres. The top one is the most a round can bank */
export const LADDER = [1, 2, 5, 9, 15, 24, 36, 50], FULL = 50, SHOTS = 5, RACE = 5, /** sudden death stops after this many each, and the whole game's numbers settle it */ ENOUGH = 12, LEAST = 3, DOLLS = 12;
export const LEVELS = ['Flimsy', 'Sturdy', 'Laminated'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Reds', 'Teals'], random: ['Reds', 'Teals'] };
/** what this screen has asked before, and its longest chain; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {}, best: (): number => 0, keep: (_: number) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1 */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
/** everyone still in this chain. In solo there is one chain, side '' */
export const links = (s: State, side: string) => table(s).filter(p => !p.out && (!side || p.side === side));
const scraps = (s: State, side: string) => table(s).filter(p => p.out && (!side || p.side === side));
const sidesOf = (s: State) => (solo(s) ? [''] : ['A', 'B']);
const none = (): Stat => ({ asked: 0, right: 0, ms: 0, banked: 0, lost: 0 });
function to(s: State, k: Kind, now: number) { s.phase = { k, at: now }; s.v++; }
function say(s: State, m: Moment, n = '') { s.said = { m, i: Math.floor(Math.random() * LINES[m].length), n }; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', out: false, glue: 0, round: none(), all: none() });
function newGame(prev?: State): State {
  const s: State = { game: 'paper', v: 1, players: {}, settings: { teams: 'solo', size: 'normal', hard: 'mixed', voice: true }, phase: { k: 'lobby' }, order: [], began: 0, round: 0, rounds: 0, pot: {}, run: null, q: null, last: { k: '', who: '', n: 0, pinch: 0 }, got: {}, voting: '', votes: {}, cards: [], shown: 0, going: [], tied: [], judge: '', strong: '', weak: '', said: { m: 'intro', i: 0, n: '' }, taped: false, tape: null, fin: null, backs: {}, winner: '', used: prev ? prev.used : memory.load(), best: memory.best(), record: false };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeDoll(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.doll); for (let i = 0; i < DOLLS; i++) if (!used.includes((from + i) % DOLLS)) return (from + i) % DOLLS; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { doll: freeDoll(s, 0, rid), picks: {}, help: false, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = ''; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (all.length < LEAST) return 'Three or more needed. Computers count';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x)); return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s); if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] })); s.order = all.map(p => p.rid); if (!solo(s)) s.order.sort((a, b) => (side[a] < side[b] ? -1 : side[a] > side[b] ? 1 : 0));
  s.began = all.length; s.round = 0; s.pot = {}; sidesOf(s).forEach(x => { s.pot[x] = 0; }); s.rounds = solo(s) ? soloRounds(s) : s.settings.size === 'short' ? 3 : s.settings.size === 'long' ? 5 : 4;
  s.run = null; s.q = null; s.taped = false; s.tape = null; s.fin = null; s.backs = {}; s.winner = ''; s.record = false; s.best = memory.best(); s.going = []; say(s, 'intro'); to(s, 'intro', now);
}
/** how many get snipped after a round with this many in the chain. A short game takes two at a time while there are plenty */
const cuts = (s: State, n: number) => (s.settings.size === 'short' && n > 4 ? 2 : 1);
const TAPEAT = 3;
function soloRounds(s: State) { let n = s.began, r = 0, t = false; while (n > 2) { r++; n -= cuts(s, n); if (!t && s.began >= 5 && n <= TAPEAT) { t = true; n++; } } return r + 1; }

// ---------- questions ----------
const at = (s: State, i: number, of: number): Level => { const f = of > 1 ? i / (of - 1) : 1, r = Math.random(); switch (s.settings.hard) { case 'family': return r < 0.75 - f * 0.4 ? 'easy' : 'middle'; case 'tough': return r < 0.7 - f * 0.6 ? 'middle' : 'hard'; default: return r < 0.4 - f * 0.35 ? 'easy' : r < 1 - f * 0.45 ? 'middle' : 'hard'; } };
/** a question this screen hasn't asked lately: ours first, then the spares, then round again */
function draw(s: State, who: Player | null, i: number, of: number, easy = false): Asked {
  const level = easy || (who && who.help) ? 'easy' : at(s, i, of), left = (l: Q[]) => l.filter(q => !s.used.includes(q.q)); let l = left(BANK[level]); if (!l.length) l = left(SPARE[level]);
  if (!l.length) { const gone = new Set(BANK[level].concat(SPARE[level]).map(q => q.q)); s.used = s.used.filter(u => !gone.has(u)); l = BANK[level]; }
  const q = l[Math.floor(Math.random() * l.length)], opts = shuffle([q.right].concat(shuffle(q.wrong.slice()).slice(0, 2))); s.used.push(q.q);
  return { t: q.q, opts, ok: opts.indexOf(q.right), who: who ? who.rid : '', pick: -1, along: {}, level };
}
/** may this player answer along? Anyone who isn't in the chain on the clock */
function mayAlong(s: State, p: Player): boolean { return !!s.q && p.rid !== s.q.who && (p.out || (s.fin ? solo(s) ? !s.fin.ends.includes(p.rid) : p.side !== s.players[s.q.who].side : !!s.run && !!s.run.side && p.side !== s.run.side)); }

// ---------- a round ----------
function openRound(s: State, now: number) { memory.save(s.used); s.round++; s.got = {}; table(s).forEach(p => { p.round = none(); }); openRun(s, turns(s)[0], now); }
/** the side that is behind goes first, so it knows less but the other side has something to beat */
const turns = (s: State) => (solo(s) ? [''] : s.round % 2 ? ['A', 'B'] : ['B', 'A']);
function openRun(s: State, side: string, now: number) {
  const l = links(s, side), first = own(s.players, s.strong) && l.some(p => p.rid === s.strong && here(p)) && solo(s) ? s.strong : (l.filter(here)[Math.floor(Math.random() * Math.max(1, l.filter(here).length))] || l[0]).rid;
  const f = s.settings.size === 'short' ? 0.75 : s.settings.size === 'long' ? 1.3 : 1, secs = Math.round(((solo(s) ? 30 + 8 * l.length : 60) * f) / 5) * 5;
  s.run = { side, who: '', from: first, chain: 0, banked: 0, left: secs * T.sec, secs, double: s.round === s.rounds, why: '' }; s.q = null; s.last = { k: '', who: first, n: 0, pinch: 0 }; to(s, 'roundintro', now);
}
function nextLink(s: State): string { const r = s.run!; if (!r.who) return r.from; const l = links(s, r.side), i = l.findIndex(p => p.rid === r.who); for (let k = 1; k <= l.length; k++) { const p = l[(i + k) % l.length]; if (here(p)) return p.rid; } return l[(i + 1) % l.length].rid; }
function turn(s: State, now: number) { const r = s.run!; r.who = nextLink(s); s.q = null; if (r.chain > 0) to(s, 'ready', now); else ask(s, now); }
function ask(s: State, now: number) { const r = s.run!; s.q = draw(s, s.players[r.who], s.round - 1, s.rounds); to(s, 'ask', now); }
/** take what has gone by off the clock. Answers are marked with the clock stopped */
function spend(s: State, now: number) { const p = s.phase as { at: number }; s.run!.left = Math.max(0, s.run!.left - (now - p.at)); }
function bank(s: State, rid: string) { const r = s.run!, n = Math.min(LADDER[r.chain - 1] || 0, FULL - r.banked); r.banked += n; r.chain = 0; s.players[rid].round.banked += n; s.players[rid].all.banked += n; s.last = { k: 'bank', who: rid, n, pinch: 0 }; }
function mark(s: State, pick: number, now: number) {
  const q = s.q!, p = s.players[q.who], hit = pick === q.ok, ms = now - (s.phase as { at: number }).at; q.pick = pick;
  for (const x of [p.round, p.all]) { x.asked++; x.ms += ms; if (hit) x.right++; } table(s).forEach(x => { if (own(q.along, x.rid) && mayAlong(s, x) && q.along[x.rid] === q.ok) x.glue++; });
  if (s.fin) { const f = s.fin; f.marks[f.turn].push(hit); s.last = { k: hit ? 'right' : 'wrong', who: p.rid, n: hit && !solo(s) ? f.worth : 0, pinch: 0 }; if (hit && !solo(s)) s.pot[p.side] += f.worth; to(s, 'mark', now); return; }
  spend(s, now); const r = s.run!;
  if (hit) { r.chain++; s.last = { k: 'right', who: p.rid, n: LADDER[r.chain - 1], pinch: 0 }; if (r.chain === LADDER.length) { bank(s, p.rid); r.banked = FULL; } }
  else {
    const n = r.chain ? LADDER[r.chain - 1] : 0; r.chain = 0; p.round.lost += n; p.all.lost += n; let pinch = 0;
    // the other side picks the torn chain up if more of them knew it than didn't
    if (r.side && n) { const l = Object.keys(q.along).filter(x => s.players[x].side !== r.side), k = l.filter(x => q.along[x] === q.ok).length; if (k * 2 > l.length) { pinch = n; s.pot[r.side === 'A' ? 'B' : 'A'] += n; } }
    s.last = { k: 'wrong', who: p.rid, n, pinch };
  }
  to(s, 'mark', now);
}
function endRun(s: State, why: 'time' | 'full', now: number) {
  const r = s.run!; r.why = why; r.left = why === 'time' ? 0 : r.left; const n = r.banked * (r.double ? 2 : 1); if (r.chain) { const w = s.players[r.who]; w.round.lost += LADDER[r.chain - 1]; w.all.lost += LADDER[r.chain - 1]; } r.chain = 0; s.q = null; s.pot[r.side] += n; s.got[r.side] = n;
  say(s, r.banked >= FULL ? 'full' : !r.banked ? 'nothing' : r.banked < 10 ? 'poor' : r.banked < 25 ? 'fair' : 'good'); to(s, 'time', now);
}

// ---------- the vote ----------
/** best first: share of right answers, then metres banked, then speed. Anyone who had no question is left out */
function rank(l: Player[], key: 'round' | 'all' = 'round') { return l.filter(p => p[key].asked).sort((a, b) => { const x = a[key], y = b[key]; return y.right / y.asked - x.right / x.asked || y.banked - x.banked || x.lost - y.lost || x.ms / x.asked - y.ms / y.asked; }); }
function afterTime(s: State, now: number) {
  const r = s.run!; if (r.side && r.side === turns(s)[0]) { openRun(s, turns(s)[1], now); return; }
  if (s.round >= s.rounds) { openFinal(s, now); return; }
  let side = ''; if (!solo(s)) { if (s.got.A === s.got.B) { afterCuts(s, now); return; } side = s.got.A < s.got.B ? 'A' : 'B'; if (links(s, side).length < 2) { afterCuts(s, now); return; } }
  openVote(s, side, now);
}
function openVote(s: State, side: string, now: number) { const l = rank(links(s, side)); s.voting = side; s.votes = {}; s.cards = []; s.shown = 0; s.going = []; s.tied = []; s.judge = ''; s.strong = l.length ? l[0].rid : ''; s.weak = l.length > 1 ? l[l.length - 1].rid : ''; to(s, 'vote', now); }
const mayVote = (s: State, p: Player) => !s.voting || p.side === s.voting;
function closeVote(s: State, now: number) {
  const inn = links(s, s.voting), off = scraps(s, s.voting).filter(p => own(s.votes, p.rid)).sort((a, b) => b.glue - a.glue); s.cards = shuffle(inn.filter(p => own(s.votes, p.rid)).map(p => ({ by: p.rid, to: s.votes[p.rid] })));
  // the scraps share one vote: their favourite, and if they can't agree, the one with most glue settles it
  if (off.length) { const n = (x: string) => off.filter(p => s.votes[p.rid] === x).length, top = Math.max(...off.map(p => n(s.votes[p.rid]))); s.cards.push({ by: 'scraps', to: s.votes[off.find(p => n(s.votes[p.rid]) === top)!.rid] }); }
  s.shown = 0; if (s.cards.length) to(s, 'votes', now); else { s.going = [flimsiest(s, inn.map(p => p.rid))]; openSnip(s, now); }
}
/** when nobody can settle it, the numbers do */
function flimsiest(s: State, l: string[]) { const r = rank(l.map(x => s.players[x])); return r.length ? r[r.length - 1].rid : l[Math.floor(Math.random() * l.length)]; }
function countVotes(s: State, now: number) {
  const inn = links(s, s.voting).map(p => p.rid), n = (x: string) => s.cards.filter(c => c.to === x).length, many = Math.min(solo(s) ? cuts(s, inn.length) : 1, inn.length - 1);
  if (many > 1) { const order = rank(inn.map(x => s.players[x])).map(p => p.rid); s.going = inn.slice().sort((a, b) => n(b) - n(a) || order.indexOf(b) - order.indexOf(a)).slice(0, many); openSnip(s, now); return; }
  const top = Math.max(...inn.map(n)); s.tied = inn.filter(x => n(x) === top); if (s.tied.length === 1) { s.going = s.tied.slice(); openSnip(s, now); return; }
  const j = rank(links(s, s.voting).filter(here))[0]; if (!j) { s.going = [flimsiest(s, s.tied)]; openSnip(s, now); return; } s.judge = j.rid; to(s, 'tie', now);
}
function openSnip(s: State, now: number) { s.shown = 0; say(s, 'snip', s.players[s.going[0]].name); to(s, 'snip', now); s.players[s.going[0]].out = true; }
function afterSnip(s: State, now: number) { s.shown++; if (s.shown < s.going.length) { const p = s.players[s.going[s.shown]]; p.out = true; say(s, 'snip', p.name); to(s, 'snip', now); return; } afterCuts(s, now); }
/** the strip of sticky tape: once a game, when the chain is down to three, or before the last round in sides */
function afterCuts(s: State, now: number) {
  const due = !s.taped && (solo(s) ? s.began >= 5 && links(s, '').length <= TAPEAT : s.round === s.rounds - 1) && scraps(s, '').length > 0;
  if (due) { s.taped = true; s.tape = { qs: Array.from({ length: RACE }, () => draw(s, null, 1, 3)), easy: Array.from({ length: RACE }, () => draw(s, null, 0, 1, true)), got: {}, back: [] }; to(s, 'tapeintro', now); return; } openRound(s, now);
}
function closeTape(s: State, now: number) {
  const t = s.tape!; for (const side of sidesOf(s)) { const l = scraps(s, side).filter(p => t.got[p.rid] && t.got[p.rid].right).sort((a, b) => t.got[b.rid].right - t.got[a.rid].right || b.glue - a.glue || t.got[a.rid].ms - t.got[b.rid].ms); if (l.length) t.back.push(l[0].rid); }
  if (solo(s) && !t.back.length) s.rounds--; // one fewer to snip
  t.back.forEach(r => { s.players[r].out = false; }); say(s, t.back.length ? 'back' : 'noback', t.back.map(r => s.players[r].name).join(' and ')); to(s, 'tapeshow', now);
}

// ---------- the final ----------
function openFinal(s: State, now: number) {
  const f: Final = { ends: ['A', 'B'], marks: [[], []], turn: 0, worth: 1, base: [0, 0], n: [0, 0] }; s.run = null; s.q = null;
  if (solo(s)) { const l = links(s, '').map(p => p.rid), r = rank(links(s, '')).map(p => p.rid); if (r[0] && r[0] !== l[0]) l.reverse(); f.ends = [l[0], l[1]]; }
  else { f.base = [s.pot.A, s.pot.B]; f.turn = s.pot.A <= s.pot.B ? 0 : 1; f.worth = Math.max(10, Math.ceil(Math.abs(s.pot.A - s.pot.B) / 3)); }
  s.fin = f; say(s, solo(s) ? 'final' : 'finalteams'); to(s, 'finalintro', now);
}
function finalAsk(s: State, now: number) {
  const f = s.fin!; let who = f.ends[f.turn]; if (!solo(s)) { const l = links(s, who), on = l.filter(here), use = on.length ? on : l; who = use[f.n[f.turn] % use.length].rid; } f.n[f.turn]++; s.q = draw(s, s.players[who], 1, 2); to(s, 'ask', now);
}
export const finalScore = (f: Final, i: 0 | 1) => f.base[i] + f.marks[i].filter(Boolean).length * f.worth;
/** which end has won, or -1 while it can still go either way */
export function decided(f: Final): -1 | 0 | 1 {
  const [a, b] = f.marks, x = finalScore(f, 0), y = finalScore(f, 1); if (a.length >= SHOTS && b.length >= SHOTS) return a.length !== b.length || x === y ? -1 : x > y ? 0 : 1;
  if (x > y + (SHOTS - b.length) * f.worth) return 0; if (y > x + (SHOTS - a.length) * f.worth) return 1; return -1;
}
function finalNext(s: State, now: number) {
  const f = s.fin!; let d = decided(f); if (d === -1 && f.marks[0].length === f.marks[1].length && f.marks[0].length >= ENOUGH) { const l = rank(table(s).filter(p => !p.out), 'all')[0]; d = l && (solo(s) ? l.rid === f.ends[1] : l.side === 'B') ? 1 : 0; }
  if (d === -1) { f.turn = f.turn ? 0 : 1; finalAsk(s, now); return; }
  s.winner = f.ends[d]; s.q = null; const len = s.pot[solo(s) ? '' : s.winner]; if (len > s.best) { s.record = s.best > 0; s.best = len; memory.keep(len); } memory.save(s.used); say(s, 'win', solo(s) ? s.players[s.winner].name : TEAMS[String(s.settings.teams)][d]); to(s, 'over', now);
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  switch (a.k) {
    case 'doll': if (ph.k === 'lobby') { p.doll = freeDoll(s, p.doll + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid)) return; const r = s.run, q = s.q, pick = Number.isInteger(a.n) && a.n >= 0 && a.n < 3 ? (a.n as number) : -1;
  switch (a.k) {
    case 'bank': if (ph.k === 'ready' && r && r.who === rid && r.chain > 0) { spend(s, now); bank(s, rid); if (r.banked >= FULL) endRun(s, 'full', now); else if (r.left <= 0) endRun(s, 'time', now); else ask(s, now); } return;
    case 'go': if (ph.k === 'ready' && r && r.who === rid) { spend(s, now); if (r.left <= 0) endRun(s, 'time', now); else ask(s, now); } return;
    // t is the question the phone was showing, so a late tap can't answer the next one
    case 'answer': if (ph.k !== 'ask' || !q || pick < 0 || a.t !== q.t) return; if (q.who === rid) mark(s, pick, now); else if (mayAlong(s, p) && !own(q.along, rid)) q.along[rid] = pick; return; // nobody else needs telling yet
    case 'vote': if (ph.k === 'vote' && mayVote(s, p) && own(s.players, a.r) && a.r !== rid && links(s, s.voting).some(x => x.rid === a.r)) { s.votes[rid] = a.r; s.v++; } return;
    case 'judge': if (ph.k === 'tie' && s.judge === rid && a.r !== rid && s.tied.includes(a.r)) { s.going = [a.r]; openSnip(s, now); } return;
    case 'tape': {
      const t = s.tape; if (ph.k !== 'tape' || !t || !p.out || pick < 0) return; const g = t.got[rid] || (t.got[rid] = { n: 0, right: 0, ms: 0 }), l = p.help ? t.easy : t.qs; if (g.n >= l.length || a.t !== l[g.n].t) return;
      if (l[g.n].ok === pick) g.right++; g.n++; g.ms = now - ph.at; s.v++; return;
    }
    case 'back': if (ph.k === 'back' && s.fin && p.out && s.fin.ends.includes(a.r)) { s.backs[rid] = a.r; s.v++; } return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const wait = (n: number, who: string) => { const p = s.players[who]; return !p || here(p) ? ph.at + n : Math.min(ph.at + n, Math.max(ph.at, p.offAt) + T.away); };
  switch (ph.k) {
    case 'ready': return Math.min(wait(T.ready, s.run!.who), ph.at + s.run!.left);
    case 'ask': return s.fin ? wait(T.fask, s.q!.who) : Math.min(wait(T.ask, s.q!.who), ph.at + s.run!.left);
    case 'mark': return ph.at + (s.fin ? T.fmark : s.last.k === 'wrong' ? T.wrong : T.right);
    case 'votes': return ph.at + (s.shown >= s.cards.length ? T.held : T.card);
    case 'tie': return wait(T.tie, s.judge);
    default: return ph.at + T[ph.k];
  }
}
function allIn(s: State): boolean {
  const on = table(s).filter(here);
  switch (s.phase.k) { case 'vote': { const l = on.filter(p => mayVote(s, p)); return l.length > 0 && l.every(p => own(s.votes, p.rid)); } case 'tape': { const l = on.filter(p => p.out); return l.every(p => (s.tape!.got[p.rid] || { n: 0 }).n >= RACE); } case 'back': { const l = on.filter(p => p.out); return l.every(p => own(s.backs, p.rid)); } } return false;
}
const KNOWS: Record<Level, number[]> = { easy: [0.74, 0.88, 0.97], middle: [0.48, 0.7, 0.9], hard: [0.32, 0.52, 0.78] };
/** what a computer player answers: right as often as its skill allows */
const guess = (p: Player, q: Asked) => (Math.random() < KNOWS[q.level][p.level] ? q.ok : (q.ok + 1 + Math.floor(Math.random() * 2)) % 3);
function bots(s: State, now: number) {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return; const list = table(s).filter(p => p.bot), late = (sec: number) => now >= ph.at + sec * T.bot;
  for (const p of list) {
    if (s.phase !== ph) return; const d = dice(p.rid, ph.at, s.round);
    switch (ph.k) {
      case 'ready': if (s.run!.who === p.rid && late(0.9 + d * 0.9)) { const c = s.run!.chain, left = (s.run!.left - (now - ph.at)) / T.bot; act(s, p.rid, { k: left < 9 || Math.random() < [0, 0.02, 0.12, 0.35, 0.5, 0.65, 0.7, 0.6][c] ? 'bank' : 'go' }, now); } break;
      case 'ask': { const q = s.q!; if (q.who === p.rid) { if (late(2.4 + d * 3.4)) act(s, p.rid, { k: 'answer', n: guess(p, q), t: q.t }, now); } else if (!own(q.along, p.rid) && mayAlong(s, p) && late(1.6 + d * 4)) act(s, p.rid, { k: 'answer', n: guess(p, q), t: q.t }, now); break; }
      case 'vote': if (mayVote(s, p) && !own(s.votes, p.rid) && late(3 + d * 8)) {
        // it goes by the wrong answers it saw, give or take; near the end it starts to fear the clever ones
        const l = links(s, s.voting).filter(x => x.rid !== p.rid), few = solo(s) && l.length < 3, score = l.map(x => (few ? x.all.right * 0.5 : (x.round.asked - x.round.right) * 1.2 + x.round.lost * 0.06 - x.round.banked * 0.03) + Math.random() * 1.8); act(s, p.rid, { k: 'vote', r: l[score.indexOf(Math.max(...score))].rid }, now);
      } break;
      case 'tie': if (s.judge === p.rid && late(3 + d * 2)) { const l = s.tied.filter(x => x !== p.rid); act(s, p.rid, { k: 'judge', r: flimsiest(s, l) }, now); } break;
      case 'tape': if (p.out) { const g = s.tape!.got[p.rid] || { n: 0 }, l = s.tape!.qs; if (g.n < l.length && late((g.n + 1) * (3 + dice(p.rid, ph.at) * 2.5))) act(s, p.rid, { k: 'tape', n: guess(p, l[g.n]), t: l[g.n].t }, now); } break;
      case 'back': if (p.out && !own(s.backs, p.rid) && late(2 + d * 5)) act(s, p.rid, { k: 'back', r: s.fin!.ends[d < 0.5 ? 0 : 1] }, now); break;
    }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false; bots(s, now); if (s.v !== before) return true; if (now < due && !allIn(s)) return false;
  switch (s.phase.k) {
    case 'intro': openRound(s, now); break;
    case 'roundintro': turn(s, now); break;
    case 'ready': spend(s, now); if (s.run!.left <= 0) endRun(s, 'time', now); else ask(s, now); break;
    case 'ask': if (!s.fin && now - (s.phase as { at: number }).at >= s.run!.left) endRun(s, 'time', now); else mark(s, -1, now); break;
    case 'mark': if (s.fin) finalNext(s, now); else if (s.run!.banked >= FULL) endRun(s, 'full', now); else if (s.run!.left <= 0) endRun(s, 'time', now); else turn(s, now); break;
    case 'time': afterTime(s, now); break;
    case 'vote': closeVote(s, now); break;
    case 'votes': if (s.shown < s.cards.length) { s.shown++; to(s, 'votes', now); } else countVotes(s, now); break;
    case 'tie': s.going = [flimsiest(s, s.tied.filter(x => x !== s.judge))]; openSnip(s, now); break;
    case 'snip': afterSnip(s, now); break;
    case 'tapeintro': to(s, 'tape', now); break;
    case 'tape': closeTape(s, now); break;
    case 'tapeshow': openRound(s, now); break;
    case 'finalintro': if (solo(s) && scraps(s, '').length) to(s, 'back', now); else finalAsk(s, now); break;
    case 'back': finalAsk(s, now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
function awards(s: State): View['awards'] {
  const out: View['awards'] = [], l = table(s), best = (t: string, f: (p: Player) => number, say: (n: number, p: Player) => string, least = 1) => { const m = Math.max(...l.map(f)); if (m >= least) { const p = l.find(x => f(x) === m)!; out.push({ t, who: p.rid, n: say(m, p) }); } };
  const r = rank(l.filter(p => p.all.asked >= 3), 'all')[0]; if (r) out.push({ t: 'Strongest link', who: r.rid, n: `${r.all.right} right out of ${r.all.asked}` });
  best('Safest hands', p => p.all.banked, n => `${n} m banked`); best('Biggest rip', p => p.all.lost, n => `${n} m torn up`, 2); best('Stickiest scrap', p => p.glue, n => `${n} right from the side`, 2); return out;
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)], k = ph.k, r = s.run, q = s.q, told = k === 'mark', f = s.fin, at0 = 'at' in ph ? ph.at : 0;
  const voting = k === 'vote' || k === 'votes' || k === 'tie' || k === 'snip', going = k === 'snip' ? s.going[s.shown] : '', due = deadline(s), seat = everyone(s);
  const out: View = {
    game: 'paper', v: s.v, settings: s.settings, phase: ph, until: due, solo: alone, sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], total: s.pot[id] || 0 })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, doll: p.doll, hue: seat.indexOf(p), side: now ? now[p.rid] : p.side, out: p.out, help: p.help })),
    round: s.round, rounds: s.rounds, total: alone ? s.pot[''] || 0 : 0, line: LINES[s.said.m][s.said.i].replace('{n}', s.said.n),
    run: r && !f && ['roundintro', 'ready', 'ask', 'mark', 'time'].includes(k) ? { side: r.side, who: r.who || r.from, chain: r.chain, banked: r.banked, secs: r.secs, double: r.double, why: r.why, left: r.left, from: at0, ticking: k === 'ready' || k === 'ask' } : null,
    q: q && (k === 'ask' || told) ? { t: q.t, opts: q.opts, who: q.who, ok: told ? q.ok : -1, pick: told ? q.pick : -1, along: told ? Object.keys(q.along).length : 0, alongRight: told ? Object.keys(q.along).filter(x => q.along[x] === q.ok).length : 0 } : null,
    last: s.last, got: s.got,
    vote: voting ? { side: s.voting, left: k === 'vote' ? table(s).filter(p => here(p) && mayVote(s, p) && !own(s.votes, p.rid)).length : 0, cards: k === 'vote' ? [] : k === 'votes' ? s.cards.slice(0, s.shown) : s.cards, of: k === 'vote' ? 0 : s.cards.length, going, weak: k === 'snip' ? s.weak : '', tied: k === 'tie' ? s.tied : [], judge: k === 'tie' ? s.judge : '' } : null,
    tape: s.tape && (k === 'tape' || k === 'tapeshow') ? { racers: table(s).filter(p => p.out || s.tape!.back.includes(p.rid)).map(p => { const g = s.tape!.got[p.rid] || { n: 0, right: 0 }; return { rid: p.rid, n: g.n, right: k === 'tapeshow' ? g.right : 0 }; }), of: RACE, back: s.tape.back } : null,
    fin: f, waiting: k === 'back' ? table(s).filter(p => here(p) && p.out && !own(s.backs, p.rid)).length : 0, winner: k === 'over' ? s.winner : '', best: s.best, record: s.record, awards: k === 'over' ? awards(s) : [],
  };
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && s.order.includes(me.rid)) {
    const t = s.tape, g = t && (t.got[me.rid] || { n: 0 }), l = t && (me.help ? t.easy : t.qs), n = k === 'tape' && me.out && g && l && g.n < l.length ? l[g.n] : null;
    out.you = {
      rid: me.rid, along: (k === 'ask' || told) && mayAlong(s, me), hit: told && q && own(q.along, me.rid) ? q.along[me.rid] === q.ok : null, glue: me.glue, vote: k === 'vote' || k === 'votes' ? s.votes[me.rid] || '' : '',
      can: k === 'vote' && mayVote(s, me) ? links(s, s.voting).filter(p => p.rid !== me.rid).map(p => p.rid) : k === 'tie' && s.judge === me.rid ? s.tied.filter(x => x !== me.rid) : k === 'back' && me.out && f ? f.ends.slice() : [], back: s.backs[me.rid] || '', tape: n ? { t: n.t, opts: n.opts, n: g!.n } : null, stat: k === 'over' ? me.all : me.round,
    };
  }
  return out;
}
/** what is left on the round's clock, in milliseconds */
export const clockLeft = (r: NonNullable<View['run']>, now: number) => Math.max(0, r.ticking ? r.left - (now - r.from) : r.left);

export const RULES: GameRules<State, View> = {
  id: 'paper', dir: 'paper/', title: 'Paper Chain', tagline: 'Hold it together, or get snipped.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Tracey Paper', 'Bill Fold', 'Art Card', 'Penny Post', 'Doyley Carte', 'Rick Rack', 'Crease Lightning', 'Woody Pulp'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'size', label: 'Game', opts: [{ name: 'Short', v: 'short' }, { name: 'Normal', v: 'normal' }, { name: 'Long', v: 'long' }] },
    { key: 'hard', label: 'Questions', opts: [{ name: 'Family', v: 'family' }, { name: 'Mixed', v: 'mixed' }, { name: 'Tough', v: 'tough' }] },
    { key: 'voice', label: 'Madam Snip reads aloud', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
