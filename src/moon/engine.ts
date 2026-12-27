// Over the Moon: the rules. Every answer is a number, and your guess is how many rungs you climb. For 2 to 8, solo or on two sides. No DOM.
// A climb: thirty seconds of quick questions win lives. Then one question after another. Guess low and each rung you are short costs a life.
// Guess high and you fall. Every tenth rung is a lamp worth more than the last, and the ladder has no top. Step off at any time with the last
// lamp you passed. A spot-on guess makes that lamp safe, whatever happens next, and wins five lives.
// Solo, everybody has a ladder and answers at once. On sides, each side shares one: everyone sends in a number and the caller, who changes
// every question, decides. Whoever is off the ladder keeps guessing for points of their own, so nobody ever sits out.
// Secrets: answers, guesses and what the presenters whisper never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { grade } from '../party/grade';
import { ASK, DASH } from './questions';
import { HOSTS, LINES, NAME, clue, type Host, type When } from './hosts';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pts: number }
/** a ladder, and whoever is on it. In solo its id is the player's */
export interface Ladder { id: string; pos: number; lives: number; safe: number; st: 'on' | 'off' | 'fell'; bonus: Host[]; /** an extra life in hand: the next fall is caught. used: already had it this climb */ extra: boolean; used: boolean; /** what it was worth in the end */ won: number }
export interface Help { who: Host; /** Cass: higher than this? */ at?: number; yes?: boolean; /** Panda: this and the nine above it */ lo?: number; /** Logi's own guess */ n?: number }
export interface Row { how: 'climb' | 'exact' | 'over' | 'spent' | 'off' | 'idle'; guess: number; /** Logi's guess was the better one */ logi: boolean; /** rungs short */ short: number; from: number; to: number; lives: number; after: number; safe: number; found: Host | ''; /** a bonus they already had: lives instead */ spare: boolean; /** fell, but on an extra life, so they are back where they were */ saved: boolean }
export interface Ask { i: number; n: number; guess: Record<string, number>; lock: Record<string, boolean>; off: Record<string, boolean>; help: Record<string, Help>; order: string[]; clue: string; by: Host; rows: Record<string, Row>; got: Record<string, number>; late: boolean }
export interface Dash { list: number[]; flip: boolean[]; at: Record<string, number>; right: Record<string, number>; stun: Record<string, number>; last: Record<string, boolean> }
/** Panda in the panda suit: everybody counts one of the three things being thrown about */
export interface Pandas { seed: number; guess: Record<string, number>; got: Record<string, number>; /** lives, by ladder */ lives: Record<string, number> }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'ready' | 'dash' | 'dashed' | 'ask' | 'show' | 'suit' | 'throw' | 'tally' | 'paws' | 'down' | 'over'; at: number };
export interface State extends PartyState {
  game: 'moon'; players: Record<string, Player>; phase: Phase; order: string[]; used: string[]; climb: number; lad: Record<string, Ladder>; boxes: Host[]; dash: Dash | null; ask: Ask | null; pandas: Pandas | null;
  say: { i: number; after: number; n: number } | null; said: number[];
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; help: boolean; pts: number; grade: string }
export interface View {
  game: 'moon'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; /** ms to a second: less in automated tests */ sec: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[]; done: string[]; climb: number; climbs: number; double: boolean; ladders: Ladder[]; boxes: Host[];
  dash: null | { right: Record<string, number> };
  ask: null | { n: number; text: string; clue: string; by: Host; calls: Record<string, string>; whisper: Record<string, Host>; answer?: number; why?: string; rows?: Record<string, Row>; got?: Record<string, number>; guess?: Record<string, number> };
  /** what to count is there from the start; how many there were only once everyone has answered */
  pandas: null | { seed: number; what: number; n?: number; guess?: Record<string, number>; got?: Record<string, number>; lives?: Record<string, number> };
  say: { i: number; after: number; n: number } | null;
  /** only on that player's own phone */
  you?: { rid: string; ladder: string; /** climbing: their number decides. mate: their side's caller decides. watch: off the ladder */ role: 'climb' | 'mate' | 'watch'; guess: number; locked: boolean; off: boolean; help: Help | null; mates: { name: string; n: number; off: boolean; caller: boolean }[]; choices: number[];
    dash: null | { i: number; q: string; a: [string, string]; right: number; stun: number; last: boolean | null } };
}

/** all in ms, and all divided by ?speed= */
export const T = { sec: 1000, intro: 8000, ready: 5000, dash: 30000, dashed: 7000, ask: 45000, show: 5200, suit: 7500, throw: 12000, tally: 14000, paws: 8000, down: 10000, stun: 1300, bot: 1000 };
/** on the TV, in seconds: the count starts, each rung of it, and how long it lasts at most */
export const COUNT = { from: 1.6, rung: 0.16, most: 5.6 };
/** when the count gets to this rung */
export const countAt = (rung: number, answer: number) => COUNT.from + Math.min(COUNT.rung, COUNT.most / Math.max(1, answer)) * rung;
/** when everybody knows, in seconds from the start of the reveal */
export const landsAt = (answer: number) => countAt(answer, answer) + 0.9;
export const LEVELS = ['Afraid of heights', 'Steady climber', 'Steeplejack'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Comets', 'Stars'], random: ['Comets', 'Stars'] };
const LAMPS = [0, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000];
/** what the lamp on this tenth rung is worth: 1 is rung 10. There is always another */
export const lamp = (n: number) => (n < LAMPS.length ? LAMPS[Math.max(0, n)] : 10000 + (n - 12) * 2500);
/** the grade at the end goes by points, so that more points can never get a worse letter. Points for each climb (the last of several counts as
 *  two, being double): about 100 is an E+, 1,000 a C+, 3,000 a B+, 10,000 an S- and 17,500 an S+ */
export const mark = (pts: number, climbs: number) => grade((100 * Math.log10(1 + pts / (climbs > 1 ? climbs + 1 : 1) / 50)) / 2.6);
/** the best lamp passed by someone on this rung */
export const worth = (pos: number) => lamp(Math.floor(pos / 10));
/** the rungs with a presenter's bonus on, on every ladder, for ever */
export const boxAt = (n: number) => (n < 3 ? [14, 38, 66][n] : 66 + (n - 2) * 35);
export const EXACT = 5, IDLE = 5, SHY = 5, PRIZE = { near: 50, exact: 150 }, LIVES = { least: 10, each: 2, most: 40 }, /** an extra life for whoever has fewer points than this, and the least hearts it brings them back with */ EXTRA = { under: 1000, lives: 5 }, MOST = 60, LAST = 14, /** after which question, counted from 0, Panda puts the suit on */ PANDA_AT = 1;
/** what gets thrown, and how many of the counted sort there can be */
export const THINGS = ['bamboo', 'snowballs', 'stotties'], FEW = 5, MANY = 16;
/** the whole routine from one number, so that every screen shows the same: what flies when (0 to 1), from which side, and how high */
export function flung(seed: number) {
  const what = Math.floor(dice(seed, 'what') * 3), n = 6 + Math.floor(dice(seed, 'n') * 9), l: { k: number; at: number; left: boolean; x: number; up: number }[] = [], put = (k: number, c: number) => { for (let i = 0; i < c; i++) l.push({ k, at: 0, left: dice(seed, k, i, 'l') < 0.5, x: dice(seed, k, i, 'x'), up: dice(seed, k, i, 'u') }); };
  put(what, n); [1, 2].forEach(d => put((what + d) % 3, 4 + Math.floor(dice(seed, d, 'other') * 5))); l.map((f, i) => ({ f, o: dice(seed, i, 'order') })).sort((a, b) => a.o - b.o).forEach(({ f }, i, a) => { f.at = i / a.length; }); return { what, n, l: l.sort((a, b) => a.at - b.at) };
}
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const pickOne = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
/** a steady "random" number from 0 to 1, the same every time it is asked for */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const solo = (s: State) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const ladders = (s: State) => Object.keys(s.lad).map(k => s.lad[k]);
const crew = (s: State, id: string) => table(s).filter(p => p.side === id);
const mult = (s: State) => (s.climb + 1 === Number(s.settings.climbs) && s.climb > 0 ? 2 : 1);
const answer = (s: State) => ASK[s.ask!.i][2];
function to(s: State, k: Exclude<Phase['k'], 'lobby'>, now: number) { s.phase = { k, at: now }; s.v++; }
/** one of the presenters pipes up, after so many seconds. by: it has to be this one */
function say(s: State, on: When, after = 0.4, by?: Host) {
  let l = LINES.map((x, i) => i).filter(i => LINES[i].on === on && (!by || LINES[i].who === by)); if (!l.length) l = LINES.map((x, i) => i).filter(i => LINES[i].on === on);
  const last = s.say ? LINES[s.say.i].who : '', new1 = l.filter(i => !s.said.includes(i)); if (!new1.length) s.said = s.said.filter(i => !l.includes(i)); let from = new1.length ? new1 : l; const other = from.filter(i => LINES[i].who !== last); if (other.length && !by) from = other;
  const i = pickOne(from); s.said.push(i); s.say = { i, after, n: (s.say ? s.say.n : 0) + 1 }; s.v++; return LINES[i].who;
}
/** who decides for a side: they take turns, and somebody whose phone has gone is passed over */
export function caller(s: State, id: string): string {
  if (solo(s)) return id; const l = crew(s, id), from = (s.ask ? s.ask.n : 0) + s.climb; for (let i = 0; i < l.length; i++) { const p = l[(from + i) % l.length]; if (here(p)) return p.rid; } return l.length ? l[from % l.length].rid : '';
}

// ---------- the lobby ----------
const fresh = () => ({ side: '', pts: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'moon', v: 1, players: {}, settings: { teams: 'solo', climbs: 2, hard: 'mix', time: 1 }, phase: { k: 'lobby' }, order: [], used: prev ? prev.used : memory.load(), climb: 0, lad: {}, boxes: [], dash: null, ask: null, pandas: null, say: null, said: prev ? prev.said : [] };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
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
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  s.order = all.map(p => p.rid); s.climb = 0; s.lad = {}; s.ask = null; s.pandas = null; s.dash = null; to(s, 'intro', now); say(s, 'hello', 0.8);
}

// ---------- the dash ----------
function openClimb(s: State, n: number, now: number) {
  s.climb = n; s.ask = null; s.pandas = null; s.boxes = shuffle(HOSTS.slice()); s.lad = {}; (solo(s) ? s.order : ['A', 'B']).forEach(id => { s.lad[id] = { id, pos: 0, lives: 0, safe: 0, st: 'on', bonus: [], extra: false, used: false, won: 0 }; });
  const list = shuffle(DASH.map((_, i) => i)); s.dash = { list, flip: list.map(() => Math.random() < 0.5), at: {}, right: {}, stun: {}, last: {} }; s.order.forEach(r => { s.dash!.at[r] = 0; s.dash!.right[r] = 0; });
  to(s, 'ready', now); say(s, mult(s) > 1 ? 'double' : 'dash', 0.3);
}
function settleDash(s: State, now: number) {
  // a side's lives are the average of its people's, so numbers are no advantage
  ladders(s).forEach(l => { const c = crew(s, l.id), n = c.reduce((m, p) => m + s.dash!.right[p.rid], 0) / Math.max(1, c.length); l.lives = Math.min(LIVES.most, LIVES.least + Math.round(LIVES.each * n)); });
  to(s, 'dashed', now); say(s, 'dashed', 1.2);
}

// ---------- the questions ----------
const STEEP: Record<string, number[]> = { easy: [1, 1, 1, 1, 1, 2, 2, 2], mix: [1, 1, 2, 1, 2, 2, 3, 3], hard: [1, 2, 2, 3, 2, 3, 3, 3] };
function nextAsk(s: State, now: number) {
  const n = s.ask ? s.ask.n + 1 : 0, st = STEEP[String(s.settings.hard)] || STEEP.mix, lvl = st[Math.min(n, st.length - 1)], pool = ASK.map((_, i) => i).filter(i => ASK[i][0] === lvl); let left = pool.filter(i => !s.used.includes(ASK[i][1]));
  if (!left.length) { s.used = s.used.filter(u => !pool.some(i => ASK[i][1] === u)); left = pool; }
  ladders(s).forEach(l => { l.extra = l.st === 'on' && !l.used && crew(s, l.id).reduce((m, p) => m + p.pts, 0) + Math.max(l.safe, worth(l.pos)) < EXTRA.under; });
  const i = pickOne(left); s.used.push(ASK[i][1]); memory.save(s.used);
  s.ask = { i, n, guess: {}, lock: {}, off: {}, help: {}, order: [], clue: '', by: 'cass', rows: {}, got: {}, late: false }; to(s, 'ask', now); say(s, 'ask', 0.8);
}
/** off they come, unless they have an extra life: then it is back to the rung they were on */
function tumble(l: Ladder, row: Row) {
  if (!l.extra) { l.st = 'fell'; l.won = l.safe; row.after = l.lives; return; }
  l.extra = false; l.used = true; row.saved = true; row.to = l.pos; row.after = l.lives = Math.max(EXTRA.lives, l.lives);
}
/** is this player's number the one that counts, a suggestion, or for points of their own? */
export function role(s: State, r: string): 'climb' | 'mate' | 'watch' { const l = s.lad[s.players[r].side]; return !l || l.st !== 'on' ? 'watch' : caller(s, l.id) === r ? 'climb' : 'mate'; }
/** what a side goes with if its caller never touched the dial: the most careful of the others' numbers */
function stand(s: State, id: string) { const a = s.ask!, l = crew(s, id).map(p => a.guess[p.rid] || 0).filter(n => n > 0); return l.length ? Math.min(...l) : 0; }
function settle(s: State, now: number) {
  const a = s.ask!, ans = answer(s); a.rows = {}; a.got = {};
  for (const l of ladders(s)) {
    if (l.st !== 'on') continue; const c = caller(s, l.id), h = a.help[l.id], mine = a.guess[c] || (solo(s) ? 0 : stand(s, l.id)), all = [mine, h && h.who === 'logi' ? h.n! : 0].filter(n => n > 0), ok = all.filter(n => n <= ans);
    const row: Row = { how: 'climb', guess: mine, logi: false, short: 0, from: l.pos, to: l.pos, lives: l.lives, after: l.lives, safe: l.safe, found: '', spare: false, saved: false }; a.rows[l.id] = row;
    if (a.off[c]) { row.how = 'off'; l.st = 'off'; l.won = Math.max(l.safe, worth(l.pos)); continue; }
    if (!all.length) { // nobody dialled anything: hold on tight. It can't knock anyone off, but it can't go on for ever either
      row.how = 'idle'; if (!l.lives) { row.how = 'off'; l.st = 'off'; l.won = Math.max(l.safe, worth(l.pos)); } row.after = l.lives = Math.max(0, l.lives - IDLE); continue;
    }
    if (!ok.length) { row.how = 'over'; row.guess = Math.min(...all); row.to = l.pos + row.guess; tumble(l, row); continue; }
    const g = Math.max(...ok); row.logi = g !== mine; row.guess = g; row.short = ans - g; row.to = l.pos + g;
    if (row.short > l.lives) { row.how = 'spent'; l.lives = 0; tumble(l, row); continue; }
    const was = l.pos; l.pos = row.to; l.lives -= row.short;
    if (!row.short) { row.how = 'exact'; l.lives += EXACT; l.safe = Math.max(l.safe, worth(l.pos)); }
    for (let n = 0; boxAt(n) <= l.pos; n++) if (boxAt(n) > was) { const b = s.boxes[n % 3]; if (l.bonus.includes(b)) { row.spare = true; l.lives += 3; } else { l.bonus.push(b); row.found = b; } }
    row.after = l.lives; row.safe = l.safe;
  }
  // the nearest number on each side, or among those off their ladders, earns a little for whoever sent it first
  const pools = solo(s) ? [s.order.filter(r => !a.rows[r])] : ['A', 'B'].map(id => crew(s, id).map(p => p.rid));
  for (const p of pools) { const ok = a.order.filter(r => p.includes(r) && a.guess[r] > 0 && a.guess[r] <= ans && !a.off[r]), best = Math.max(0, ...ok.map(r => a.guess[r])), r = ok.find(x => a.guess[x] === best); if (r && ans - best <= SHY) a.got[r] = best === ans ? PRIZE.exact : PRIZE.near; }
  to(s, 'show', now); comment(s, ans);
}
function comment(s: State, ans: number) {
  const rows = Object.keys(s.ask!.rows).map(k => s.ask!.rows[k]), any = (h: Row['how']) => rows.some(r => r.how === h), at = landsAt(ans) + 0.3, found = rows.find(r => r.found);
  const down = rows.filter(r => r.how === 'over' || r.how === 'spent'); if (down.length && down.every(r => r.saved)) { say(s, 'saved', at + 1.7); return; }
  if (rows.some(r => r.from < 100 && r.to >= 100 && (r.how === 'climb' || r.how === 'exact'))) say(s, 'moon', at); else if (any('exact')) say(s, 'exact', at); else if (any('over')) say(s, 'fell', at); else if (any('spent')) say(s, 'spent', at);
  else if (found) say(s, 'found', at, found.found as Host); else if (any('off')) say(s, 'off', at); else if (rows.some(r => r.how === 'climb' && r.short <= 3)) say(s, 'near', at); else if (rows.some(r => r.how === 'climb')) say(s, 'far', at); else s.say = null;
}
/** what a ladder earned, shared between the people on it to the last point */
function share(s: State, id: string, n: number) { const c = crew(s, id), each = Math.floor(n / c.length / 10) * 10; c.forEach((p, i) => { p.pts += each + (i === (s.climb % c.length) ? n - each * c.length : 0); }); }

// ---------- Panda's special activity ----------
function openPandas(s: State, now: number) { s.pandas = { seed: Math.floor(Math.random() * 1e9), guess: {}, got: {}, lives: {} }; to(s, 'suit', now); say(s, 'suit', 0.6); }
function settlePandas(s: State, now: number) {
  const z = s.pandas!, n = flung(z.seed).n, worthIt = (r: string) => { const d = z.guess[r] ? Math.abs(z.guess[r] - n) : 9; return d > 2 ? 0 : [5, 3, 1][d]; };
  s.order.forEach(r => { const w = worthIt(r); z.got[r] = w === 5 ? PRIZE.exact : w === 3 ? PRIZE.near : 0; });
  // as in the dash, a side gets its people's average
  ladders(s).filter(l => l.st === 'on').forEach(l => { const c = crew(s, l.id); z.lives[l.id] = Math.round(c.reduce((m, p) => m + worthIt(p.rid), 0) / Math.max(1, c.length)); });
  to(s, 'paws', now); say(s, 'paws', 2.6);
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], k = s.phase.k, q = s.ask;
  switch (a.k) {
    case 'icon': if (k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid)) return;
  if (a.k === 'dash') { // i: which question this is the answer to, so that a double tap doesn't answer the next one as well
    const d = s.dash; if (k !== 'dash' || !d || a.i !== d.at[rid] || (a.a !== 0 && a.a !== 1) || now < (d.stun[rid] || 0)) return;
    const good = (a.a === 1) === d.flip[a.i % d.list.length]; d.last[rid] = good; d.at[rid]++; if (good) d.right[rid]++; else d.stun[rid] = now + T.stun; s.v++; return;
  }
  if (a.k === 'count') { const n = Math.round(Number(a.n)); if (k === 'tally' && s.pandas && n >= FEW && n <= MANY && s.pandas.guess[rid] !== n) { s.pandas.guess[rid] = n; s.v++; } return; }
  if (k !== 'ask' || !q) return; const me = role(s, rid), l = s.lad[p.side];
  const first = () => { if (q.guess[rid] && !q.order.includes(rid)) q.order.push(rid); };
  if (a.k === 'dial') { const n = Math.round(Number(a.n)); if (q.lock[rid] || !(n >= 0 && n <= 99)) return; if (q.guess[rid] !== n) { q.guess[rid] = n; q.order = q.order.filter(r => r !== rid); s.v++; } return; }
  if (a.k === 'lock') { const n = Math.round(Number(a.n)); if (q.lock[rid]) return; if (n >= 1 && n <= 99) { if (q.guess[rid] !== n) q.order = q.order.filter(r => r !== rid); q.guess[rid] = n; } if (!q.guess[rid]) return; delete q.off[rid]; q.lock[rid] = true; first(); s.v++; return; }
  if (a.k === 'open') { if (q.lock[rid]) { delete q.lock[rid]; delete q.off[rid]; s.v++; } return; }
  if (a.k === 'off') { if (me === 'watch' || !Math.max(l.safe, worth(l.pos))) return; q.off[rid] = true; q.lock[rid] = true; s.v++; return; }
  if (a.k === 'bonus') {
    if (me !== 'climb' || q.help[l.id] || q.lock[rid] || !l.bonus.includes(a.w)) return; const ans = answer(s), h: Help = { who: a.w };
    if (a.w === 'cass') { const n = q.guess[rid] || 0; if (!n) return; h.at = n; h.yes = ans > n; }
    if (a.w === 'panda') h.lo = Math.max(1, ans - Math.floor(dice(ans, q.i, 'panda', now) * 10));
    if (a.w === 'logi') h.n = Math.max(1, ans - Math.floor(dice(ans, q.i, 'logi', now) * Math.max(2, ans * 0.35)));
    q.help[l.id] = h; l.bonus = l.bonus.filter(b => b !== a.w); s.v++; if (left(s, now) > 0.3) say(s, 'used', 0.1, a.w);
  }
}

// ---------- the clock ----------
const askTime = (s: State) => T.ask * (Number(s.settings.time) || 1);
/** the share of the thinking time still to go */
const left = (s: State, now: number) => 1 - (now - (s.phase as any).at) / askTime(s);
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  return ph.at + (ph.k === 'ask' ? askTime(s) : ph.k === 'show' ? landsAt(answer(s)) * T.sec + T.show : T[ph.k]);
}
/** a computer player's idea of the answer: the true one, blurred, and then rounded down for safety */
function hunch(p: Player, ans: number, salt: string | number) { const r = (dice(p.rid, salt, 1) + dice(p.rid, salt, 2) + dice(p.rid, salt, 3) - 1.5) / 0.5, w = [0.36, 0.26, 0.17][p.level]; return Math.max(1, Math.round(ans * Math.exp(r * w - w * 1.15))); }
function bots(s: State, now: number) {
  const ph = s.phase; if (!('at' in ph)) return; const t = (now - ph.at) / T.bot;
  for (const p of table(s)) {
    if (!p.bot) continue; const id = p.rid;
    if (ph.k === 'dash') { const d = s.dash!, n = d.at[id], r = dice(id, n, ph.at); if (t > 1.6 + n * (3.1 - p.level * 0.6) + r) act(s, id, { k: 'dash', i: n, a: (r * 7) % 1 < [0.62, 0.78, 0.92][p.level] === d.flip[n % d.list.length] ? 1 : 0 }, now); }
    if (ph.k === 'tally' && !s.pandas!.guess[id] && t > 2 + dice(id, ph.at) * 4) { const n = flung(s.pandas!.seed).n, d = dice(id, ph.at, 'c'); act(s, id, { k: 'count', n: Math.max(FEW, Math.min(MANY, n + (d < [0.25, 0.45, 0.7][p.level] ? 0 : d > 0.9 ? 2 : dice(id, ph.at, 'w') < 0.5 ? -1 : 1))) }, now); }
    if (ph.k === 'ask') {
      const q = s.ask!, r = dice(id, ph.at); if (q.lock[id] || t < 5 + r * 9) continue; const ans = answer(s), me = role(s, id), l = s.lad[p.side]; let g = hunch(p, ans, q.i);
      if (me === 'climb') {
        const v = worth(l.pos), scared = l.lives < 7 + (p.level * 2); if (!q.help[l.id] && l.bonus.length && (scared || r < 0.45)) { act(s, id, { k: 'dial', n: g }, now); act(s, id, { k: 'bonus', w: l.bonus[0] }, now); }
        const h = q.help[l.id]; if (h && h.who === 'cass') g = h.yes ? Math.max(g, h.at! + 1) : Math.min(g, h.at! - 1); if (h && h.who === 'panda') g = Math.max(h.lo!, Math.min(h.lo! + 5, g)); if (h && h.who === 'logi') g += 2;
        if (v > l.safe && !h && (scared ? r < 0.7 : r < 0.16 && v >= 1000)) { act(s, id, { k: 'off' }, now); continue; }
      }
      act(s, id, { k: 'lock', n: Math.max(1, Math.min(MOST, g)) }, now);
    }
  }
}
/** everybody who is here has made up their mind */
const ready = (s: State) => { const l = table(s).filter(here); return l.length > 0 && l.every(p => s.ask!.lock[p.rid]); };
function advance(s: State, now: number): boolean {
  const v = s.v, due = deadline(s); if (!due) return false; bots(s, now); const ph = s.phase, q = s.ask;
  if (ph.k === 'ask' && q) {
    const f = left(s, now); if (f < 0.6 && !q.clue) { q.by = say(s, 'clue', 0); q.clue = clue(answer(s), dice(q.i, ph.at)); s.v++; }
    if (f < 0.2 && !q.late) { q.late = true; say(s, 'last', 0); }
    if (now < due && !ready(s)) return s.v !== v;
  } else if (ph.k === 'tally') { const l = table(s).filter(here); if (now < due && !(l.length && l.every(p => s.pandas!.guess[p.rid]))) return s.v !== v; } else if (now < due) return s.v !== v;
  switch (ph.k) {
    case 'intro': openClimb(s, 0, now); break;
    case 'ready': to(s, 'dash', now); s.say = null; break;
    case 'dash': settleDash(s, now); break;
    case 'dashed': nextAsk(s, now); break;
    case 'ask': settle(s, now); break;
    case 'show': {
      s.order.forEach(r => { s.players[r].pts += q!.got[r] || 0; }); const on = ladders(s).filter(l => l.st === 'on');
      if (on.length && q!.n === PANDA_AT && !s.pandas) { openPandas(s, now); break; }
      if (on.length && q!.n + 1 < LAST) { nextAsk(s, now); break; }
      on.forEach(l => { l.st = 'off'; l.won = Math.max(l.safe, worth(l.pos)); }); // the sun is coming up: whoever is still climbing has done it
      ladders(s).forEach(l => { l.won *= mult(s); share(s, l.id, l.won); }); to(s, 'down', now); say(s, 'end', 0.4); break;
    }
    case 'suit': to(s, 'throw', now); s.say = null; break;
    case 'throw': to(s, 'tally', now); break;
    case 'tally': settlePandas(s, now); break;
    case 'paws': { const z = s.pandas!; s.order.forEach(r => { s.players[r].pts += z.got[r] || 0; }); ladders(s).forEach(l => { l.lives += z.lives[l.id] || 0; }); nextAsk(s, now); break; }
    case 'down': if (s.climb + 1 < Number(s.settings.climbs)) openClimb(s, s.climb + 1, now); else { to(s, 'over', now); say(s, 'over', 1.5); } break;
  }
  return s.v !== v;
}

// ---------- what each screen may see ----------
/** "Give me choices": four numbers in order, one of them right or just under */
export function choices(rid: string, ans: number): number[] {
  const good = Math.max(1, ans - Math.floor(dice(rid, ans, 'g') * 3)), step = Math.min(13, Math.max(good < 6 ? 1 : 2, Math.round(good * 0.24))), low = Math.min(Math.floor(dice(rid, ans, 'at') * 4), Math.floor((good - 1) / step));
  return [0, 1, 2, 3].map(i => good + (i - low) * step);
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, k = ph.k, lob = k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), q = s.ask, names = TEAMS[String(s.settings.teams)], open = k === 'show';
  const out: View = {
    game: 'moon', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: lob ? 0 : table(s).reduce((n, p) => n + (p.side === id ? p.pts : 0), 0) })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, help: p.help, pts: p.pts, grade: k === 'over' ? mark(p.pts, Number(s.settings.climbs)) : '' })),
    done: k === 'ask' ? s.order.filter(r => q!.lock[r]) : k === 'tally' ? s.order.filter(r => s.pandas!.guess[r]) : [], climb: s.climb, climbs: Number(s.settings.climbs), double: mult(s) > 1, ladders: lob ? [] : ladders(s), boxes: s.boxes, dash: null, ask: null, pandas: null, say: s.say,
  };
  if (s.dash && ['ready', 'dash', 'dashed'].includes(k)) out.dash = { right: s.dash.right };
  if (q && (k === 'ask' || open)) {
    const x = ASK[q.i]; out.ask = { n: q.n, text: x[1], clue: q.clue, by: q.by, calls: Object.fromEntries(ladders(s).filter(l => l.st === 'on' || q.rows[l.id]).map(l => [l.id, caller(s, l.id)])), whisper: Object.fromEntries(Object.keys(q.help).map(id => [id, q.help[id].who])) };
    if (open) Object.assign(out.ask, { answer: x[2], why: x[3] || '', rows: q.rows, got: q.got, guess: q.guess });
  }
  if (s.pandas && ['suit', 'throw', 'tally', 'paws'].includes(k)) { const z = s.pandas, f = flung(z.seed); out.pandas = { seed: k === 'suit' ? 0 : k === 'tally' ? 0 : z.seed, what: f.what }; if (k === 'paws') Object.assign(out.pandas, { n: f.n, guess: z.guess, got: z.got, lives: z.lives }); }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob) {
    const r = me.rid, d = s.dash, asking = k === 'ask' && q, rl = role(s, r), h = asking && rl !== 'watch' ? q.help[me.side] || null : null, n = d ? d.at[r] || 0 : 0, qq = d && k === 'dash' ? DASH[d.list[n % d.list.length]] : null;
    out.you = {
      rid: r, ladder: me.side, role: rl, guess: s.pandas && (k === 'tally' || k === 'paws') ? s.pandas.guess[r] || 0 : q && (asking || open) ? q.guess[r] || 0 : 0, locked: !!(asking && q.lock[r]), off: !!(asking && q.off[r]),
      // Logi's number stays with Logi until the reveal
      help: h && h.who === 'logi' ? { who: 'logi' } : h,
      mates: !asking || alone || rl === 'watch' ? [] : crew(s, me.side).filter(p => p !== me && (q.lock[p.rid] || (caller(s, me.side) === p.rid && q.guess[p.rid]))).map(p => ({ name: p.name, n: q.guess[p.rid] || 0, off: !!q.off[p.rid], caller: caller(s, me.side) === p.rid })),
      choices: asking && me.help && !q.lock[r] ? choices(r, answer(s)) : [],
      dash: qq ? { i: n, q: qq[0], a: d!.flip[n % d!.list.length] ? [qq[2], qq[1]] : [qq[1], qq[2]], right: d!.right[r] || 0, stun: d!.stun[r] || 0, last: r in d!.last ? d!.last[r] : null } : null,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'moon', dir: 'moon/', title: 'Over the Moon', tagline: 'The ladder with no top. Just don\'t go over.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Rung Fu', 'Neil Climbstrong', 'Buzz Lightbulb', 'Cliff Hanger', 'Sky Larkin', 'Luna Tick', 'Al T. Tude', 'Stella Nova'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'climbs', label: 'Climbs', opts: [{ name: '1', v: 1 }, { name: '2', v: 2 }, { name: '3', v: 3 }] },
    { key: 'hard', label: 'Questions', opts: [{ name: 'Gentle', v: 'easy' }, { name: 'Mixed', v: 'mix' }, { name: 'Tough', v: 'hard' }] },
    { key: 'time', label: 'Time to think', opts: [{ name: 'Brisk', v: 0.7 }, { name: 'Normal', v: 1 }, { name: 'Unhurried', v: 1.6 }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) { s.phase.at = now; if (s.dash) s.dash.stun = {}; } },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
export { NAME };
