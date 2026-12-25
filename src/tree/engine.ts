// Top of the Tree: the rules. Top ten lists for 2 to 8, in two teams or everyone for themselves. No DOM.
// A side sees a category and secretly votes for its climber (alone, you pick one of two categories). Everyone else secretly
// predicts how high the climber will get. The climber fills in the list: five right scores, more right scores more, stop any
// time from five. One slip is forgiven, a second loses the lot. Up to the fifth answer the climber can ask teammates and a
// teammate can overrule; alone, there is a clue instead. Then everyone on the other side poaches an answer that was missed.
// The final is one list, everyone in turn, and a miss puts you out.
// Secrets: votes, predictions, poach ideas, hidden answers, and whether an answer is right, never leave the host early.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { LISTS, type List } from './content';
import { places, norm } from './match';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pts: number; ups: number; best: number; note: string; noteN: number }
export interface Climb {
  n: number; side: string; offer: number[]; q: number; votes: Record<string, string>; up: string[]; by: string;
  guesses: Record<string, number>;
  shown: Record<number, string>; lost: number[]; missed: string[]; spare: boolean;
  clue: string; clued: boolean; bossed: boolean; idea: { from: string; t: string } | null;
  ideas: Record<string, string>; locked: Record<string, boolean>; end: '' | 'stop' | 'fall' | 'full'; height: number; got: Record<string, number>;
}
export interface Final { q: number; lives: Record<string, number>; out: string[]; shown: Record<number, string>; missed: string[]; last: Record<string, string>; lastSide: string; got: Record<string, number>; kept: string[] }
interface Asked { k: 'ask' | 'boss'; at: number; by: string; who: string; text: string }
interface Judged { k: 'judge' | 'tried'; at: number; by: string; text: string; hit: number; boss: string; helper: string; fatal: boolean }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'round' | 'vote' | 'choose' | 'picked' | 'guess' | 'ended' | 'poach' | 'score' | 'finalintro' | 'over'; at: number }
  | { k: 'climb' | 'turn'; at: number; by: string }
  | Asked
  | { k: 'said'; at: number; by: string; text: string; risk: boolean }
  | { k: 'thrown'; at: number; by: string; who: string; text: string; hit: number; next: string }
  | Judged
  | { k: 'poached'; at: number; list: { rid: string; text: string; hit: number }[] }
  | { k: 'reveal' | 'finalshow'; at: number; list: number[] };
export interface State extends PartyState {
  game: 'tree'; players: Record<string, Player>; phase: Phase; order: string[]; scores: Record<string, number>; used: number[];
  of: number; first: number; asks: Record<string, number>; cl: Climb | null; fin: Final | null;
}
export interface Slot { t: string; f: string; by: string; lost?: boolean }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; pts: number; help: boolean; lives: number; out: boolean }
/** what these are worth to each person on a side */
export interface Pays { spot: number; close: number; poach: number; stand: number }
export interface View {
  game: 'tree'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number; asks: number; pays: Pays }[]; players: PubPlayer[];
  round: null | {
    n: number; of: number; final: boolean; side: string; cats: string[]; cat: string; q: string; src: string; slots: (Slot | null)[]; right: number; spare: boolean; by: string;
    done: string[]; clue: string; canBoss: boolean; end: string; won: number; got: Record<string, number>; guesses: Record<string, number>; kept: string[];
  };
  /** only on that player's own phone */
  you?: { rid: string; side: string; vote: string[]; voted: string; guess: number; choices: string[]; mates: string[]; canClue: boolean; canStop: boolean; canBoss: boolean; idea: { name: string; t: string } | null; poacher: boolean; poach: string; locked: boolean; note: string; noteN: number };
}

export const T = { sec: 1000, intro: 7000, round: 5500, vote: 25000, choose: 25000, picked: 4500, guess: 22000, ask: 25000, boss: 25000, risk: 6000, said: 1300, step: 150, after: 2300, ended: 5200, poach: 30000, poached: 4600, reveal: 800, score: 7000, finalintro: 8000, away: 5000 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const LADDER = [0, 0, 0, 0, 0, 30, 40, 55, 75, 100, 150];
export const SAFE = 5, HELPER = 10, POACH = 10, SPOT_ON = 20, CLOSE = 10, FINAL = 20, STANDING = 30, ASKS = 3;
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Robins', 'Reindeer'], random: ['Robins', 'Reindeer'] };
/** how long the light takes to run up the tree: to the answer's place, or past the star when it isn't there */
export const land = (hit: number) => (hit >= 0 ? 10 - hit : 11) * T.step + 250;
/** where the lists already played are remembered between visits; main.ts plugs in the device's storage */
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
const list = (s: State): List => LISTS[s.fin ? s.fin.q : s.cl!.q];
const right = (c: Climb) => Object.keys(c.shown).length;
const open = (s: State) => { const x = s.fin || s.cl!, lost = s.fin ? [] : s.cl!.lost; return list(s).items.map((_, i) => i).filter(i => !(i in x.shown) && !lost.includes(i)); };
/** where on the list an answer goes: a place still open if there is one. -1 = not on it, -2 = already up */
function judge(s: State, t: string): number { const l = places(t, list(s).items.map(a => a.says), list(s).wrong), o = open(s), i = l.find(x => o.includes(x)); return i !== undefined ? i : l.length ? -2 : -1; }
const mates = (s: State) => members(s, s.cl!.side).filter(p => p.rid !== s.cl!.by && here(p));
const poachers = (s: State) => table(s).filter(p => p.side !== s.cl!.side);
const bossable = (s: State) => !s.cl!.bossed && right(s.cl!) < SAFE && mates(s).length > 0;
function to(s: State, p: Phase) { s.phase = p; s.v++; for (const r of s.order) s.players[r].note = ''; }
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }
function earn(s: State, rid: string, n: number) { const p = s.players[rid], g = (s.fin || s.cl!).got; p.pts += n; g[rid] = (g[rid] || 0) + n; if (!solo(s)) s.scores[p.side] += n; }
/** predicting, poaching and staying in pay more a head on the smaller side, so a bigger side has no head start */
function each(s: State, side: string, n: number) { if (solo(s) || !side) return n; const mine = members(s, side).length; return perHead(n, mine, table(s).length - mine, 5); }

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0, ups: 0, best: 0, note: '', noteN: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'tree', v: 1, players: {}, settings: { teams: 'pick', length: 2, pack: 'mix', time: 45 }, phase: { k: 'lobby' }, order: [], scores: {}, used: prev ? prev.used : memory.load(), of: 0, first: 0, asks: {}, cl: null, fin: null };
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
function canStart(s: State): string {
  const all = everyone(s); if (all.length < 2) return 'Two or more players needed';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
/** how many climbs: the same number for each side, or for each player when solo */
export function climbs(players: number, length: number, alone: boolean) { return alone ? players * (length === 1 || (length === 2 && players > 4) ? 1 : 2) : length * 2; }
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  s.order = all.map(p => p.rid); s.cl = null; s.fin = null; s.first = Math.floor(Math.random() * 2); s.of = climbs(all.length, Number(s.settings.length), solo(s));
  s.scores = {}; s.asks = {}; if (!solo(s)) { s.scores.A = s.scores.B = 0; s.asks.A = s.asks.B = ASKS; }
  to(s, { k: 'intro', at: now });
}
/** lists nobody here has played yet; when they run out, start again */
function draw(s: State, n: number): number[] {
  const fits = LISTS.map((_, i) => i).filter(i => s.settings.pack === 'mix' || LISTS[i].pack === s.settings.pack), now = s.cl ? [s.cl.q] : [];
  let left = fits.filter(i => !s.used.includes(i)); if (left.length < n) { s.used = s.used.filter(i => !fits.includes(i) || now.includes(i)); left = fits.filter(i => !s.used.includes(i)); }
  // evenly mixed: an even chance of a Christmas one
  if (s.settings.pack === 'mix') { const xmas = left.filter(i => LISTS[i].pack === 'xmas'), any = left.filter(i => LISTS[i].pack === 'any'), out: number[] = []; shuffle(xmas); shuffle(any); while (out.length < n) { const a = Math.random() < 0.4 ? xmas : any, i = (a.length ? a : a === xmas ? any : xmas).pop(); out.push(i!); } return out; }
  return shuffle(left).slice(0, n);
}
function use(s: State, q: number) { s.used.push(q); memory.save(s.used); }

// ---------- a climb ----------
function openClimb(s: State, n: number, now: number) {
  if (n >= s.of) { openFinal(s, now); return; }
  const alone = solo(s), least = (l: Player[]) => { const on = l.filter(here), who = on.length ? on : l, m = Math.min(...who.map(p => p.ups)); return who.filter(p => p.ups === m); };
  const up = alone ? [least(table(s))[0]] : least(members(s, (n + s.first) % 2 ? 'B' : 'A')), side = up[0].side, single = up.length === 1, offer = draw(s, single ? 2 : 1);
  s.cl = { n, side, offer, q: offer[0], votes: {}, up: up.map(p => p.rid), by: single ? up[0].rid : '', guesses: {}, shown: {}, lost: [], missed: [], spare: true, clue: '', clued: false, bossed: false, idea: null, ideas: {}, locked: {}, end: '', height: 0, got: {} };
  to(s, { k: 'round', at: now });
}
function picked(s: State, now: number) {
  const c = s.cl!;
  if (!c.by) { const n = (r: string) => Object.keys(c.votes).filter(v => c.votes[v] === r).length; c.by = c.up.map(r => ({ r, on: here(s.players[r]) ? 1 : 0, n: n(r), x: Math.random() })).sort((a, b) => b.on - a.on || b.n - a.n || a.x - b.x)[0].r; }
  use(s, c.q); s.players[c.by].ups++; to(s, { k: 'picked', at: now });
}
/** give an answer: it hangs on the TV for a moment, longer while a teammate could still overrule it */
function say(s: State, text: string, now: number): boolean {
  const c = s.cl!, p = s.players[c.by], n = norm(text);
  if (text) { if (judge(s, text) === -2) { tell(s, p, `"${text}" is already up there. Try another.`); return false; } if (c.missed.includes(n)) { tell(s, p, `"${text}" has been tried. Try another.`); return false; } }
  if (!text) decide(s, '', '', now); else to(s, { k: 'said', at: now, by: c.by, text, risk: bossable(s) });
  return true;
}
/** is it on the list? The TV gets the verdict and runs the light up the tree; the points wait for afterJudge */
function decide(s: State, text: string, boss: string, now: number) {
  const c = s.cl!, hit = text ? Math.max(-1, judge(s, text)) : -1, fatal = hit < 0 && !c.spare;
  to(s, { k: 'judge', at: now, by: c.by, text, hit, boss, helper: boss || (c.idea && text && c.idea.t === text ? c.idea.from : ''), fatal });
  if (hit >= 0) {
    c.shown[hit] = boss || c.by;
    for (const r of Object.keys(c.ideas)) if (places(c.ideas[r], list(s).items.map(a => a.says), list(s).wrong).length && judge(s, c.ideas[r]) === -2) { delete c.ideas[r]; }
  } else if (text) c.missed.push(norm(text));
  c.idea = null;
}
function afterJudge(s: State, ph: Judged, now: number) {
  const c = s.cl!; if (ph.hit >= 0 && ph.helper) earn(s, ph.helper, HELPER); if (ph.hit < 0) { if (!c.spare) { finish(s, 'fall', now); return; } c.spare = false; }
  if (!open(s).length) { finish(s, 'full', now); return; }
  to(s, { k: 'climb', at: now, by: c.by });
}
function finish(s: State, end: 'stop' | 'fall' | 'full', now: number) {
  const c = s.cl!, n = right(c); c.end = end; c.height = n; if (end !== 'fall') { earn(s, c.by, LADDER[n]); s.players[c.by].best = Math.max(s.players[c.by].best, n); }
  for (const r of Object.keys(c.guesses)) { const d = Math.abs(c.guesses[r] - n); if (d < 2) earn(s, r, each(s, s.players[r].side, d ? CLOSE : SPOT_ON)); }
  to(s, { k: 'ended', at: now });
}
function poach(s: State, now: number) {
  const c = s.cl!, tries = poachers(s).filter(p => c.ideas[p.rid]).map(p => ({ rid: p.rid, text: c.ideas[p.rid], hit: Math.max(-1, judge(s, c.ideas[p.rid])) }));
  tries.forEach(x => { if (x.hit >= 0) earn(s, x.rid, each(s, s.players[x.rid].side, POACH)); });
  tries.forEach(x => { if (x.hit >= 0 && !(x.hit in c.shown)) c.shown[x.hit] = x.rid; });
  to(s, { k: 'poached', at: now, list: tries });
}

// ---------- the final ----------
function openFinal(s: State, now: number) {
  const q = draw(s, 1)[0]; use(s, q);
  s.fin = { q, lives: {}, out: [], shown: {}, missed: [], last: {}, lastSide: '', got: {}, kept: [] }; s.order.forEach(r => { s.fin!.lives[r] = s.players[r].best >= SAFE ? 2 : 1; });
  to(s, { k: 'finalintro', at: now });
}
const standing = (s: State, side?: string) => table(s).filter(p => !s.fin!.out.includes(p.rid) && (side === undefined || p.side === side));
function nextTurn(s: State, now: number) {
  const f = s.fin!, left = standing(s), alone = solo(s);
  const over = !open(s).length || left.length < (alone ? 2 : 1) || (!alone && (!standing(s, 'A').length || !standing(s, 'B').length));
  if (over) {
    f.kept = left.map(p => p.rid); left.forEach(p => earn(s, p.rid, each(s, p.side, STANDING)));
    to(s, { k: 'finalshow', at: now, list: open(s).reverse() }); return;
  }
  // solo: whoever is behind goes first, then round the room. Teams: the sides take turns, whoever is behind first
  const side = alone ? '' : f.lastSide ? (f.lastSide === 'A' ? 'B' : 'A') : s.scores.B < s.scores.A ? 'B' : 'A';
  const ring = (alone ? table(s) : members(s, side)).slice(); if (alone && !f.last['']) ring.sort((a, b) => a.pts - b.pts), s.order = ring.map(p => p.rid);
  const i = ring.findIndex(p => p.rid === f.last[side]); let by = '';
  for (let k = 1; k <= ring.length; k++) { const p = ring[(i + k) % ring.length]; if (!f.out.includes(p.rid)) { by = p.rid; break; } }
  f.last[side] = by; f.lastSide = side; to(s, { k: 'turn', at: now, by });
}
function sayFinal(s: State, text: string, now: number): boolean {
  const f = s.fin!, ph = s.phase as { k: 'turn'; at: number; by: string }, p = s.players[ph.by];
  if (text) { if (judge(s, text) === -2) { tell(s, p, `"${text}" is already up there. Try another.`); return false; } if (f.missed.includes(norm(text))) { tell(s, p, `"${text}" has been tried. Try another.`); return false; } }
  const hit = text ? Math.max(-1, judge(s, text)) : -1; to(s, { k: 'tried', at: now, by: ph.by, text, hit, boss: '', helper: '', fatal: hit < 0 && f.lives[ph.by] < 2 });
  if (hit >= 0) f.shown[hit] = ph.by; else if (text) f.missed.push(norm(text));
  return true;
}

/** points and lives change only once the light has stopped, so no screen gives the verdict away */
function afterTry(s: State, ph: Judged, now: number) { const f = s.fin!; if (ph.hit >= 0) earn(s, ph.by, FINAL); else if (--f.lives[ph.by] < 1) f.out.push(ph.by); nextTurn(s, now); }

// ---------- what phones send ----------
const clean = (t: unknown) => String(t ?? '').replace(/[\u0000-\u001f\s]+/g, ' ').trim().slice(0, 40);
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid)) return;
  const text = clean(a.t), real = !!norm(text);
  if (s.fin) { if (a.k === 'answer' && ph.k === 'turn' && ph.by === rid && real) sayFinal(s, text, now); return; }
  const c = s.cl; if (!c) return;
  switch (a.k) {
    case 'vote': if (ph.k === 'vote' && p.side === c.side && c.up.includes(a.r)) { c.votes[rid] = a.r; s.v++; } return;
    case 'choose': if (ph.k === 'choose' && c.by === rid && (a.i === 0 || a.i === 1) && c.offer.length > 1) { c.q = c.offer[a.i]; picked(s, now); } return;
    case 'guess': if (ph.k === 'guess' && rid !== c.by && Number.isInteger(a.n) && a.n >= 0 && a.n <= 10) { c.guesses[rid] = a.n; s.v++; } return;
    case 'answer':
      if (!real) return;
      if (ph.k === 'climb' && ph.by === rid) say(s, text, now);
      else if (ph.k === 'ask' && ph.who === rid) { if (judge(s, text) === -2) { tell(s, p, `"${text}" is already up there. Try another.`); return; } c.idea = { from: rid, t: text }; to(s, { k: 'climb', at: now, by: c.by }); }
      else if (ph.k === 'boss' && ph.who === rid) { if (judge(s, text) === -2 || c.missed.includes(norm(text)) || norm(text) === norm(ph.text)) { tell(s, p, `"${text}" has been said. Try another.`); return; } overrule(s, ph, text, now); }
      return;
    case 'stop': if (ph.k === 'climb' && ph.by === rid && right(c) >= SAFE) finish(s, 'stop', now); return;
    case 'ask': if (ph.k === 'climb' && ph.by === rid && right(c) < SAFE && s.asks[c.side] > 0 && mates(s).some(m => m.rid === a.r)) { s.asks[c.side]--; c.idea = null; to(s, { k: 'ask', at: now, by: rid, who: a.r, text: '' }); } return;
    case 'clue': if (ph.k === 'climb' && ph.by === rid && clueable(s)) { const o = open(s), i = o[0], t = list(s).items[i].t; c.clued = true; c.clue = `Number ${i + 1} starts with "${t.replace(/^(The|A) /, '').slice(0, 2)}"`; s.v++; } return;
    case 'boss': if (ph.k === 'said' && ph.risk && !c.bossed && mates(s).some(m => m.rid === rid)) { c.bossed = true; to(s, { k: 'boss', at: now, by: c.by, who: rid, text: ph.text }); } return;
    case 'poach': {
      const early = ['climb', 'ask', 'said', 'boss', 'thrown', 'judge', 'ended'].includes(ph.k); if ((!early && ph.k !== 'poach') || p.side === c.side || !real || c.locked[rid]) return;
      if (judge(s, text) === -2) { tell(s, p, `"${text}" is already up there. Try another.`); return; }
      c.ideas[rid] = text; p.note = ''; if (ph.k === 'poach') c.locked[rid] = true; s.v++; return;
    }
    case 'pass': if (ph.k === 'poach' && p.side !== c.side) { delete c.ideas[rid]; c.locked[rid] = true; s.v++; } return;
  }
}
const clueable = (s: State) => { const c = s.cl!; return !c.clued && right(c) < SAFE && (solo(s) || members(s, c.side).filter(here).length < 2); };
/** the climber's own answer is checked first. If it was right it is thrown away for good; then the new one is judged */
function overrule(s: State, ph: Asked, next: string, now: number) {
  const c = s.cl!, hit = Math.max(-1, judge(s, ph.text)); if (hit >= 0) c.lost.push(hit); else c.missed.push(norm(ph.text));
  to(s, { k: 'thrown', at: now, by: ph.by, who: ph.who, text: ph.text, hit, next: '' }); c.idea = next ? { from: ph.who, t: next } : null;
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  const away = (r: string, ms: number) => { const p = s.players[r]; return here(p) ? ph.at + ms : Math.min(ph.at + ms, Math.max(ph.at, p.offAt) + T.away); };
  switch (ph.k) {
    case 'climb': return away(ph.by, Number(s.settings.time) * T.sec);
    case 'turn': return away(ph.by, 30 * T.sec);
    case 'ask': case 'boss': return away(ph.who, T[ph.k]);
    case 'choose': return away(s.cl!.by, T.choose);
    case 'said': return ph.at + (ph.risk ? T.risk : T.said);
    case 'thrown': case 'judge': case 'tried': return ph.at + land(ph.hit) + T.after;
    case 'reveal': case 'finalshow': return ph.at + ph.list.length * T.reveal + T.after + (ph.k === 'finalshow' ? T.score : 0);
    default: return ph.at + T[ph.k];
  }
}
/** nobody who is here still has something to send */
function allIn(s: State): boolean {
  const c = s.cl; if (!c || s.fin) return false;
  switch (s.phase.k) {
    case 'vote': return members(s, c.side).filter(here).every(p => own(c.votes, p.rid));
    case 'guess': return table(s).filter(p => here(p) && p.rid !== c.by).every(p => own(c.guesses, p.rid));
    case 'poach': return poachers(s).filter(here).every(p => c.locked[p.rid]);
  }
  return false;
}
/** computer players. They don't peek: how good they are decides how often they think of something on the list */
function think(s: State, p: Player, salt: string | number): string {
  const l = list(s), left = open(s), tried = (s.fin || s.cl!).missed, skill = [0.6, 0.75, 0.88][p.level] * (0.75 + 0.025 * left.length);
  if (left.length && Math.random() < skill) return l.items[left[Math.floor(Math.random() * left.length)]].t;
  const wrong = l.wrong.filter(w => !tried.includes(norm(w))); return wrong.length ? wrong[Math.floor(dice(p.rid, salt) * wrong.length)] : l.items[left[0]].t;
}
function bots(s: State, now: number) {
  const ph = s.phase, c = s.cl; if (!('at' in ph)) return;
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue;
    const r = dice(p.rid, ph.at), late = (n: number) => now >= ph.at + n * (T.sec / 1000), send = (a: any) => act(s, p.rid, a, now);
    if (ph.k === 'turn') { if (ph.by === p.rid && late(2500 + r * 4500)) sayFinal(s, think(s, p, ph.at), now); continue; }
    if (!c || s.fin) continue; const mine = c.by === p.rid, rival = p.side !== c.side;
    switch (ph.k) {
      case 'vote': if (!rival && !c.votes[p.rid] && late(1500 + r * 4000)) send({ k: 'vote', r: c.up[Math.floor(r * c.up.length)] }); break;
      case 'choose': if (mine && late(2500 + r * 2500)) send({ k: 'choose', i: r < 0.5 ? 0 : 1 }); break;
      case 'guess': if (!mine && !own(c.guesses, p.rid) && late(1200 + r * 4500)) send({ k: 'guess', n: 3 + Math.floor(r * 97 % 1 * 6) }); break;
      case 'climb': {
        if (!mine || !late(2600 + r * 4200)) break; const n = right(c), folk = mates(s).filter(m => !m.bot);
        if (n >= SAFE && (!c.spare || n >= 8) && r > (c.spare ? 0.5 : 0.12 + p.level * 0.12)) { send({ k: 'stop' }); break; }
        if (c.idea) { say(s, c.idea.t, now) || (c.idea = null); break; }
        if (folk.length && n < SAFE && s.asks[c.side] > 0 && r < 0.3) { send({ k: 'ask', r: folk[Math.floor(r * 31 % folk.length)].rid }); break; }
        say(s, think(s, p, ph.at), now); break;
      }
      case 'ask': if (ph.who === p.rid && late(2200 + r * 3000)) send({ k: 'answer', t: think(s, p, ph.at) }); break;
      case 'poach': if (rival && !c.locked[p.rid] && late(2000 + r * 5000)) send({ k: 'poach', t: think(s, p, ph.at) }); break;
    }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s)) return false;
  const ph = s.phase, c = s.cl!;
  switch (ph.k) {
    case 'intro': openClimb(s, 0, now); break;
    case 'round': to(s, { k: c.by ? 'choose' : 'vote', at: now }); break;
    case 'vote': case 'choose': picked(s, now); break;
    case 'picked': to(s, { k: 'guess', at: now }); break;
    case 'guess': to(s, { k: 'climb', at: now, by: c.by }); break;
    case 'climb': if (!here(s.players[c.by]) && right(c) >= SAFE) finish(s, 'stop', now); else say(s, '', now); break;
    case 'ask': to(s, { k: 'climb', at: now, by: c.by }); break;
    case 'said': decide(s, ph.text, '', now); break;
    case 'boss': overrule(s, ph, '', now); break;
    case 'thrown': decide(s, c.idea ? c.idea.t : '', ph.who, now); break;
    case 'judge': afterJudge(s, ph, now); break;
    case 'ended': if (open(s).length) to(s, { k: 'poach', at: now }); else to(s, { k: 'score', at: now }); break;
    case 'poach': poach(s, now); break;
    case 'poached': to(s, { k: 'reveal', at: now, list: open(s).reverse() }); break;
    case 'reveal': to(s, { k: 'score', at: now }); break;
    case 'score': openClimb(s, c.n + 1, now); break;
    case 'finalintro': nextTurn(s, now); break;
    case 'tried': afterTry(s, ph, now); break;
    case 'turn': sayFinal(s, '', now); break;
    case 'finalshow': to(s, { k: 'over', at: now }); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
/** "Give me choices": three that are on the list and three that aren't, in a steady order */
function choices(s: State, p: Player): string[] {
  const l = list(s), x = s.fin || s.cl!, seed = Object.keys(x.shown).length + '/' + x.missed.length, by = (t: string) => dice(p.rid, s.fin ? s.fin.q : s.cl!.q, seed, t), take = (a: string[]) => a.sort((m, n) => by(m) - by(n)).slice(0, 3);
  return [...take(open(s).map(i => l.items[i].t)), ...take(l.wrong.filter(w => !x.missed.includes(norm(w))))].sort((m, n) => by(m + '.') - by(n + '.'));
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, c = s.cl, f = s.fin, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)];
  const out: View = {
    game: 'tree', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: s.scores[id] || 0, asks: s.asks[id] || 0, pays: { spot: each(s, lob ? '' : id, SPOT_ON), close: each(s, lob ? '' : id, CLOSE), poach: each(s, lob ? '' : id, POACH), stand: each(s, lob ? '' : id, STANDING) } })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, pts: p.pts, help: p.help, lives: f ? f.lives[p.rid] || 0 : 0, out: !!f && f.out.includes(p.rid) })),
    round: null,
  };
  if (!lob && (c || f)) {
    const x = (f || c)!, l = list(s), hid = !f && (ph.k === 'round' || ph.k === 'choose'), asked = !hid && !['vote', 'picked', 'guess', 'finalintro'].includes(ph.k), all = ['reveal', 'score', 'finalshow', 'over'].includes(ph.k), ended = !!f || !!c!.end;
    const done = f ? [] : ph.k === 'vote' ? Object.keys(c!.votes) : ph.k === 'guess' ? Object.keys(c!.guesses) : ph.k === 'poach' ? Object.keys(c!.locked) : [];
    out.round = {
      n: f ? s.of : c!.n, of: s.of, final: !!f, side: f ? '' : c!.side, cats: hid ? c!.offer.map(i => LISTS[i].cat) : [], cat: hid ? '' : l.cat, q: asked ? l.q : '', src: asked ? l.src : '', right: f ? Object.keys(f.shown).length : climbed(c!), spare: !!c && !f && c.spare,
      by: f ? '' : c!.by, done, clue: f ? '' : c!.clue, canBoss: !f && ph.k === 'said' && ph.risk, end: f ? '' : c!.end, won: f || !c!.end || c!.end === 'fall' ? 0 : LADDER[climbed(c!)], got: ended ? x.got : {}, guesses: !f && c!.end ? c!.guesses : {}, kept: f ? f.kept : [],
      slots: l.items.map((a, i) => (!asked ? null : i in x.shown ? { t: a.t, f: a.fact, by: x.shown[i] } : !f && c!.lost.includes(i) ? { t: a.t, f: a.fact, by: '', lost: true } : all ? { t: a.t, f: a.fact, by: '' } : null)),
    };
  }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && (c || f)) {
    const mine = !f && ph.k === 'climb' && ph.by === rid, rival = !f && !!c && !!c.by && me.side !== c.side, stealing = rival && ['climb', 'ask', 'said', 'boss', 'thrown', 'judge', 'ended', 'poach'].includes(ph.k) && !(c!.end === 'full');
    const go = mine || (ph.k === 'turn' && ph.by === rid) || ((ph.k === 'ask' || ph.k === 'boss') && ph.who === rid) || (stealing && ph.k !== 'thrown' && ph.k !== 'judge');
    out.you = {
      rid: me.rid, side: me.side, vote: !f && ph.k === 'vote' && me.side === c!.side ? c!.up : [], voted: (!f && c!.votes[me.rid]) || '', guess: !f && own(c!.guesses, me.rid) ? c!.guesses[me.rid] : -1,
      choices: me.help && go ? choices(s, me) : [], mates: mine && right(c!) < SAFE && s.asks[c!.side] > 0 ? mates(s).map(p => p.rid) : [], canClue: mine && clueable(s), canStop: mine && right(c!) >= SAFE,
      canBoss: !f && ph.k === 'said' && ph.risk && me.side === c!.side && me.rid !== c!.by, idea: mine && c!.idea ? { name: s.players[c!.idea.from].name, t: c!.idea.t } : null,
      poacher: stealing, poach: rival ? c!.ideas[me.rid] || '' : '', locked: !f && !!c!.locked[me.rid], note: me.note, noteN: me.noteN,
    };
  }
  return out;
}
/** how many the climber got: poached answers don't count */
const climbed = (c: Climb) => c.end ? c.height : right(c);

export const RULES: GameRules<State, View> = {
  id: 'tree', dir: 'tree/', title: 'Top of the Tree', tagline: 'Ten answers. One star. How high dare you climb?', maxPlayers: 8, levels: LEVELS,
  botNames: ['Fir Real', 'Pine Tina', 'Sir Baubles', 'Tinsel Tim', 'Spruce Lee', 'Conny Fer', 'Barky Mark', 'Twiggy'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Pick teams', v: 'pick' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Random', v: 'random' }, { name: 'Solo', v: 'solo' }] },
    { key: 'length', label: 'Game', opts: [{ name: 'Quick', v: 1 }, { name: 'Normal', v: 2 }, { name: 'Long', v: 3 }] },
    { key: 'pack', label: 'Lists', opts: [{ name: 'Mixed', v: 'mix' }, { name: 'Christmas', v: 'xmas' }, { name: 'Everything else', v: 'any' }] },
    { key: 'time', label: 'Time to answer', opts: [{ name: '30s', v: 30 }, { name: '45s', v: 45 }, { name: '60s', v: 60 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) s.phase.at = now; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
