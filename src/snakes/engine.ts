// Dad's Snakes and Ladders: the rules. No DOM here, so it runs on the TV, on a hosting phone and in Node tests.
// A classic 100-square board for up to 8 players, taking turns. On top of the classic game:
//   ? squares  a quick question for everyone. The player who landed there goes forward 3 if right, back 3 if wrong.
//              Everyone else who gets it right earns a brain; 3 brains buy a joker.
//   ★ squares  a free joker.         ! squares  one of Dad's surprises (roll again, forward 4, back 4 ...).
//   Jokers change a throw: choose your number, roll two dice, nudge +1/-1, throw again, a snake shield, or swap places.
// Rolling a 6 gives another go (up to three in a row). First to square 100 wins, and you need the exact number
// (or a ladder) to get there. Throw too many and you choose: stay where you are, or count forward to 100 and back.

import '../quiz/bank';
import { QUIZ, QUIZ_HARD, type Quiz } from '../quiz/content';
import { fits, isLocal, local, packOf, LOCAL_SHARE, type Pack } from '../pack';

export const Q: Quiz[] = [...QUIZ, ...QUIZ_HARD];
const HARD_FROM = QUIZ.length; // questions from here on are the hard ones, used high up the board

export const SIZE = 100;
export const LADDERS: Record<number, number> = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
export const SNAKES: Record<number, number> = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
export const QUESTION = [7, 18, 25, 33, 40, 46, 55, 59, 66, 70, 77, 83, 89, 96];
export const JOKER_SQ = [3, 12, 30, 52, 69, 86];
export const EVENT_SQ = [23, 35, 58, 76, 90, 97];
export type Square = 'question' | 'joker' | 'event' | 'ladder' | 'snake' | 'plain';
export function squareKind(n: number): Square {
  return LADDERS[n] ? 'ladder' : SNAKES[n] ? 'snake' : QUESTION.includes(n) ? 'question' : JOKER_SQ.includes(n) ? 'joker' : EVENT_SQ.includes(n) ? 'event' : 'plain';
}

export type Joker = 'pick' | 'double' | 'nudge' | 'reroll' | 'shield' | 'swap';
export const JOKERS: Record<Joker, { name: string; icon: string; when: 'before' | 'after' | 'auto'; how: string; weight: number }> = {
  nudge: { name: 'Nudge', icon: '±', when: 'after', how: 'After you throw: move one more or one less', weight: 3 },
  reroll: { name: 'Throw again', icon: '🔁', when: 'after', how: 'After you throw: throw again (you must take the new one)', weight: 3 },
  double: { name: 'Two dice', icon: '🎲', when: 'before', how: 'Throw two dice and add them up', weight: 2 },
  shield: { name: 'Snake shield', icon: '🛡️', when: 'auto', how: 'Works by itself: the next snake you land on, you stay put', weight: 2 },
  pick: { name: 'Choose your number', icon: '🎯', when: 'before', how: 'Pick any number from 1 to 6 instead of throwing', weight: 1 },
  swap: { name: 'Swap places', icon: '🔀', when: 'before', how: 'Swap squares with anyone, instead of throwing', weight: 1 },
};
export const MAX_HAND = 3;
export const MAX_PLAYERS = 8;
export const COLORS = ['#E8453C', '#2F9BFF', '#3FD06B', '#FFB020', '#B566FF', '#FF6FB5', '#2FE0D0', '#F4F1EA'];
export const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Amber', 'Violet', 'Pink', 'Teal', 'White'];
export const TIMES = [{ name: 'Quick', s: 10 }, { name: 'Normal', s: 15 }, { name: 'Leisurely', s: 20 }];
export const SKILLS = [{ name: 'Easy', p: 0.45 }, { name: 'Normal', p: 0.65 }, { name: 'Hard', p: 0.82 }, { name: 'Insane', p: 0.97 }];
const BOT_NAMES = ['Rudolph', 'Holly', 'Jingles', 'Tinsel', 'Sprout', 'Noel', 'Ivy', 'Blitzen'];
/** how long things take, in ms. Tests divide these down with ?speed= */
export const T = { intro: 5500, turn: 30000, away: 2500, bot: 1500, rolled: 1700, decide: 10000, hop: 280, slide: 1300, note: 2800, reveal: 4500, grace: 600 };

export const EVENTS = [
  { k: 'again', icon: '🎲', text: 'Dad says: roll again!' },
  { k: 'fwd', icon: '🦌', text: 'A reindeer gives you a lift: forward 4' },
  { k: 'back', icon: '🧦', text: 'You slipped on a sock: back 4' },
  { k: 'joker', icon: '🎁', text: 'An early present: a free joker' },
  { k: 'brains', icon: '🧠', text: "Dad's in a good mood: a brain for everyone" },
] as const;

export type Mood = 'hello' | 'surprise' | 'elation' | 'sarcasm' | 'despair' | 'meltdown' | 'winner' | 'rest';
export interface Player {
  rid: string; name: string; color: number; bot: boolean; skill: number; online: boolean; joined: number;
  pos: number; jokers: Joker[]; brains: number; ladders: number; snakes: number; right: number;
}
export type Then = { k: 'next' } | { k: 'again' } | { k: 'move'; d: number };
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'turn'; until: number }
  | { k: 'rolled'; until: number; at: number; dice: number[]; total: number; how: 'die' | 'double' | 'pick'; canChange: boolean; changed: string; over: boolean }
  | { k: 'move'; until: number; started: number; from: number; path: number[]; slide: { to: number; kind: 'ladder' | 'snake' } | null; shielded: boolean; cause: 'roll' | 'bonus' }
  | { k: 'quiz'; until: number; n: number; q: number; answers: Record<string, { v: number; at: number }>; bots: Record<string, { at: number; v: number }> }
  | { k: 'reveal'; until: number; n: number; q: number; answers: Record<string, { v: number; at: number }>; ok: boolean; right: string[]; earned: string[] }
  | { k: 'note'; until: number; icon: string; text: string; then: Then }
  | { k: 'over'; winner: string };
export interface Settings { time: number; jokers: number; skill: number; dad?: boolean; pack?: Pack } // dad: Dad's head and commentary (new games start with it off)
export interface State {
  v: number; game: 'snakes'; phase: Phase; players: Record<string, Player>; settings: Settings;
  order: string[]; turn: { pid: string; again: number; six: boolean }; qn: number; used: number[];
  dad: { n: number; pid: string; mood: Mood; at: number } | null;
  log: string[]; seed: number;
  /** the throw just made, kept on screen while the counter moves */
  last?: { pid: string; dice: number[]; total: number };
}

export function newGame(seed = Date.now() % 2147483647): State {
  return { v: 1, game: 'snakes', phase: { k: 'lobby' }, players: {}, settings: { time: 1, jokers: 1, skill: 1, dad: false },
    order: [], turn: { pid: '', again: 0, six: false }, qn: 0, used: [], dad: null, log: [], seed: seed || 1 };
}
function rnd(s: State) { s.seed = (s.seed * 16807) % 2147483647; return (s.seed - 1) / 2147483646; }
export const list = (s: State) => Object.values(s.players).sort((a, b) => a.joined - b.joined);
export const current = (s: State): Player | undefined => s.players[s.turn.pid];
/** who is ahead: furthest along first */
export const standings = (s: State) => list(s).slice().sort((a, b) => b.pos - a.pos || a.joined - b.joined);

function freeColor(s: State) { const used = new Set(list(s).map(p => p.color)); return COLORS.findIndex((_, i) => !used.has(i)); }
function fresh(rid: string, name: string, color: number, bot: boolean, skill: number, now: number): Player {
  return { rid, name, color, bot, skill, online: true, joined: now, pos: 0, jokers: [], brains: 0, ladders: 0, snakes: 0, right: 0 };
}
export function addPlayer(s: State, rid: string, name: string, now = Date.now()): boolean {
  const p = s.players[rid];
  if (p) { p.online = true; if (name) p.name = name; s.v++; return true; }
  if (s.phase.k === 'lobby' && list(s).length >= MAX_PLAYERS) removeBot(s); // a computer player gives up its seat for a person
  if (s.phase.k !== 'lobby' || list(s).length >= MAX_PLAYERS) return false;
  s.players[rid] = fresh(rid, name || 'Player', freeColor(s), false, 1, now); s.v++; return true;
}
export function setOnline(s: State, rid: string, on: boolean) { const p = s.players[rid]; if (p && p.online !== on) { p.online = on; s.v++; } }
export function addBot(s: State, now = Date.now()) {
  if (s.phase.k !== 'lobby' || list(s).length >= MAX_PLAYERS) return;
  const used = new Set(list(s).map(p => p.name));
  const name = BOT_NAMES.find(n => !used.has(n)) || 'Elf';
  const rid = 'bot-' + name.toLowerCase() + '-' + Math.floor(rnd(s) * 1e6);
  s.players[rid] = fresh(rid, name, freeColor(s), true, s.settings.skill, now + list(s).length);
  s.v++;
}
export function removeBot(s: State) { const b = list(s).filter(p => p.bot).pop(); if (b && s.phase.k === 'lobby') { delete s.players[b.rid]; s.v++; } }
export function nextColor(s: State, rid: string) {
  const p = s.players[rid]; if (!p || s.phase.k !== 'lobby') return;
  const used = new Set(list(s).filter(x => x !== p).map(x => x.color));
  for (let i = 1; i <= COLORS.length; i++) { const c = (p.color + i) % COLORS.length; if (!used.has(c)) { p.color = c; break; } }
  s.v++;
}
export function setSetting(s: State, k: keyof Settings, v: number | boolean | Pack) {
  if (s.phase.k !== 'lobby') return;
  (s.settings as any)[k] = v;
  if (k === 'dad' && v === false) s.dad = null;
  if (k === 'skill') for (const p of list(s)) if (p.bot) p.skill = +v;
  s.v++;
}
/** a computer player's level, one at a time (Easy, Normal, Hard, Insane, round again) */
export function cycleSkill(s: State, rid: string) { const p = s.players[rid]; if (p?.bot && s.phase.k === 'lobby') { p.skill = (p.skill + 1) % SKILLS.length; s.v++; } }
export function canStart(s: State): string { return list(s).length ? '' : 'Waiting for players to join'; }

function dealJoker(s: State): Joker {
  const all = Object.keys(JOKERS) as Joker[], total = all.reduce((t, j) => t + JOKERS[j].weight, 0);
  let r = rnd(s) * total;
  for (const j of all) { r -= JOKERS[j].weight; if (r < 0) return j; }
  return 'nudge';
}
function giveJoker(s: State, p: Player): Joker | null { if (p.jokers.length >= MAX_HAND) return null; const j = dealJoker(s); p.jokers.push(j); return j; }
function useJoker(p: Player, j: Joker) { const i = p.jokers.indexOf(j); if (i < 0) return false; p.jokers.splice(i, 1); return true; }
function log(s: State, t: string) { s.log.push(t); if (s.log.length > 6) s.log.shift(); }
function dad(s: State, pid: string, mood: Mood, now: number) { if (s.settings.dad === false) return; s.dad = { n: (s.dad?.n || 0) + 1, pid, mood, at: now }; }

export function start(s: State, now: number) {
  if (s.phase.k !== 'lobby' || !list(s).length) return;
  s.order = list(s).map(p => p.rid);
  for (const p of list(s)) { Object.assign(p, { pos: 0, jokers: [], brains: 0, ladders: 0, snakes: 0, right: 0 }); for (let i = 0; i < s.settings.jokers; i++) giveJoker(s, p); }
  s.log = []; s.qn = 0;
  s.phase = { k: 'intro', until: now + T.intro };
  dad(s, '*', 'hello', now);
  s.v++;
}
/** another game with the same people, back in the lobby */
export function rematch(s: State): State {
  const n = newGame(s.seed + 7);
  n.settings = { ...s.settings }; n.used = s.used.slice(-200); n.v = s.v + 1; n.dad = s.dad;
  for (const p of list(s)) { if (!p.bot && !p.online) continue; n.players[p.rid] = { ...p, pos: 0, jokers: [] }; }
  return n;
}

// ---------- turns ----------
function beginTurn(s: State, pid: string, now: number, again = 0) {
  const p = s.players[pid];
  s.turn = { pid, again, six: false }; s.last = undefined;
  s.phase = { k: 'turn', until: now + (p.bot ? T.bot : p.online ? T.turn : T.away) };
  s.v++;
}
function nextPlayer(s: State, now: number) {
  const i = s.order.indexOf(s.turn.pid);
  for (let k = 1; k <= s.order.length; k++) { const pid = s.order[(i + k) % s.order.length]; if (s.players[pid]) { beginTurn(s, pid, now); return; } }
}
function endTurn(s: State, now: number) {
  if (s.turn.six && s.turn.again < 2) { const p = current(s)!; log(s, `${p.name} threw a 6: another go!`); beginTurn(s, s.turn.pid, now, s.turn.again + 1); return; }
  nextPlayer(s, now);
}
const die = (s: State) => 1 + Math.floor(rnd(s) * 6);

/** the player whose turn it is throws. j: a joker played first (two dice, or choose your number n) */
export function roll(s: State, rid: string, now: number, j?: 'double' | 'pick', n = 0) {
  const p = s.players[rid];
  if (s.phase.k !== 'turn' || s.turn.pid !== rid || !p) return;
  if (j === 'pick' && !(n >= 1 && n <= 6)) return;
  if (j && !useJoker(p, j)) return;
  const dice = j === 'double' ? [die(s), die(s)] : j === 'pick' ? [n] : [die(s)];
  const total = dice.reduce((a, b) => a + b, 0);
  const over = p.pos + total > SIZE, canChange = over || p.jokers.includes('nudge') || p.jokers.includes('reroll');
  s.phase = { k: 'rolled', until: now + (canChange ? (p.bot ? T.bot : T.decide) : T.rolled), at: now, dice, total, how: j || 'die', canChange, changed: '', over };
  if (j) log(s, `${p.name} played ${JOKERS[j].name}${j === 'pick' ? ': ' + n : ''}`);
  s.v++;
}
/** swap squares with another player instead of throwing */
export function swap(s: State, rid: string, to: string, now: number) {
  const p = s.players[rid], o = s.players[to];
  if (s.phase.k !== 'turn' || s.turn.pid !== rid || !p || !o || o === p || !useJoker(p, 'swap')) return;
  [p.pos, o.pos] = [o.pos, p.pos];
  log(s, `${p.name} swapped places with ${o.name}`);
  dad(s, p.rid, o.pos > p.pos ? 'sarcasm' : 'surprise', now);
  s.phase = { k: 'note', until: now + T.note, icon: '🔀', text: `${p.name} swapped places with ${o.name}!`, then: { k: 'next' } };
  s.v++;
}
export type Change = 'keep' | 'up' | 'down' | 'reroll' | 'stay' | 'bounce';
export const CHANGES: Change[] = ['keep', 'up', 'down', 'reroll', 'stay', 'bounce'];
/** after the throw: keep it, nudge it up or down one, or throw again.
 *  A throw past 100: 'bounce' counts forward to 100 and back, 'stay' stays put ('keep' means bounce too). */
export function change(s: State, rid: string, c: Change, now: number) {
  const ph = s.phase, p = s.players[rid];
  if (ph.k !== 'rolled' || s.turn.pid !== rid || !p) return;
  if (c === 'keep' || c === 'bounce') { go(s, now); return; }
  if (c === 'stay') {
    if (!ph.over) return;
    s.turn.six = ph.dice.length === 1 && ph.total === 6 && ph.how === 'die';
    s.last = { pid: s.turn.pid, dice: ph.dice, total: ph.total };
    log(s, `${p.name} needed ${SIZE - p.pos} and stayed put`);
    s.phase = { k: 'note', until: now + T.note, icon: '✋', text: `${p.name} needs exactly ${SIZE - p.pos}: staying on ${p.pos}`, then: { k: 'next' } };
    s.v++; return;
  }
  if (!ph.canChange) return;
  if (c === 'reroll') {
    if (!useJoker(p, 'reroll')) return;
    ph.dice = ph.dice.map(() => die(s)); ph.total = ph.dice.reduce((a, b) => a + b, 0); ph.changed = 'reroll'; ph.at = now; ph.how = ph.how === 'pick' ? 'die' : ph.how;
    log(s, `${p.name} threw again: ${ph.total}`);
  } else {
    if (c === 'down' && ph.total <= 1) return;
    if (!useJoker(p, 'nudge')) return;
    ph.total += c === 'up' ? 1 : -1; ph.changed = c;
    log(s, `${p.name} nudged it to ${ph.total}`);
  }
  ph.over = p.pos + ph.total > SIZE;
  ph.canChange = ph.over || p.jokers.includes('nudge') || p.jokers.includes('reroll');
  ph.until = now + (ph.canChange ? (p.bot ? T.bot : T.decide) : T.rolled);
  s.v++;
}
function go(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'rolled') return;
  s.turn.six = ph.dice.length === 1 && ph.total === 6 && ph.how === 'die';
  s.last = { pid: s.turn.pid, dice: ph.dice, total: ph.total };
  startMove(s, s.turn.pid, ph.total, now, 'roll');
}

/** where a move of d squares from pos ends, square by square, counting back from 100 when the throw is too big */
export function walk(pos: number, d: number): number[] {
  const path: number[] = []; let dir = Math.sign(d), at = pos;
  for (let i = 0; i < Math.abs(d); i++) {
    if (dir > 0 && at >= SIZE) dir = -1;
    if (dir < 0 && at <= 1) break;
    at += dir; path.push(at);
  }
  return path;
}
function startMove(s: State, pid: string, d: number, now: number, cause: 'roll' | 'bonus') {
  const p = s.players[pid], from = p.pos;
  if (cause === 'bonus' && from + d > SIZE) d = 0; // a bonus that would overshoot 100: stay put
  const path = walk(from, d);
  const end = path.length ? path[path.length - 1] : from;
  let slide: { to: number; kind: 'ladder' | 'snake' } | null = null, shielded = false;
  if (LADDERS[end]) slide = { to: LADDERS[end], kind: 'ladder' };
  else if (SNAKES[end]) { if (useJoker(p, 'shield')) shielded = true; else slide = { to: SNAKES[end], kind: 'snake' }; }
  p.pos = slide ? slide.to : end;
  s.phase = { k: 'move', until: now + path.length * T.hop + (slide || shielded ? T.slide : 0) + 350, started: now, from, path, slide, shielded, cause };
  s.v++;
}
/** the token has arrived: ladders and snakes are done, now the square itself */
function land(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'move') return;
  const p = current(s)!;
  if (ph.slide?.kind === 'ladder') { p.ladders++; const up = ph.slide.to - ph.path[ph.path.length - 1]; log(s, `${p.name} climbed a ladder to ${ph.slide.to}`); dad(s, p.rid, up >= 30 ? 'elation' : 'surprise', now); }
  if (ph.slide?.kind === 'snake') { p.snakes++; const down = ph.path[ph.path.length - 1] - ph.slide.to; log(s, `${p.name} slid down a snake to ${ph.slide.to}`); dad(s, p.rid, down >= 30 ? 'meltdown' : 'despair', now); }
  if (ph.shielded) { log(s, `${p.name}'s shield beat a snake`); s.phase = { k: 'note', until: now + T.note, icon: '🛡️', text: `${p.name}'s snake shield worked!`, then: { k: 'next' } }; dad(s, p.rid, 'surprise', now); s.v++; return; }
  if (p.pos >= SIZE) { finish(s, p, now); return; }
  if (ph.cause === 'roll' && !ph.slide) {
    const k = squareKind(p.pos);
    if (k === 'question') { ask(s, now); return; }
    if (k === 'joker') {
      const j = giveJoker(s, p);
      s.phase = { k: 'note', until: now + T.note, icon: j ? JOKERS[j].icon : '✋', text: j ? `${p.name} found a joker: ${JOKERS[j].name}` : `${p.name}'s hands are full: no more jokers`, then: { k: 'next' } };
      if (j) log(s, `${p.name} found ${JOKERS[j].name}`);
      s.v++; return;
    }
    if (k === 'event') { surprise(s, p, now); return; }
  }
  endTurn(s, now);
}
function surprise(s: State, p: Player, now: number) {
  const e = EVENTS[Math.floor(rnd(s) * EVENTS.length)];
  let then: Then = { k: 'next' }, text: string = e.text;
  if (e.k === 'again') then = { k: 'again' };
  if (e.k === 'fwd') then = { k: 'move', d: 4 };
  if (e.k === 'back') then = { k: 'move', d: -4 };
  if (e.k === 'joker') { const j = giveJoker(s, p); text = j ? `An early present: ${JOKERS[j].name}` : 'An early present... but your hands are full'; }
  if (e.k === 'brains') for (const x of list(s)) earnBrain(s, x);
  if (e.k === 'back') dad(s, p.rid, 'sarcasm', now);
  log(s, `${p.name}: ${text}`);
  s.phase = { k: 'note', until: now + T.note, icon: e.icon, text, then }; s.v++;
}
function earnBrain(s: State, p: Player): boolean { p.brains++; if (p.brains >= 3 && p.jokers.length < MAX_HAND) { p.brains -= 3; giveJoker(s, p); return true; } return false; }
function finish(s: State, p: Player, now: number) {
  p.pos = SIZE;
  log(s, `${p.name} reached 100!`);
  dad(s, p.rid, 'winner', now);
  s.phase = { k: 'over', winner: p.rid }; s.v++;
}

// ---------- questions ----------
export const timeFor = (s: State) => TIMES[s.settings.time].s * 1000;
/** a question as this game's pack words it */
export const wording = (s: State, q: number): Quiz => local(Q[q], s.settings.pack);
function pickQ(s: State, hard: boolean): number {
  const pack = packOf(s.settings.pack), lo = hard ? HARD_FROM : 0, hi = hard ? Q.length : HARD_FROM, all: number[] = [];
  for (let i = lo; i < hi; i++) if (fits(Q[i], pack)) all.push(i);
  let free = all.filter(i => !s.used.includes(i)); if (!free.length) free = all;
  // about half from the pack's own questions, half from the ones that work anywhere
  const own = rnd(s) < LOCAL_SHARE, half = free.filter(i => isLocal(Q[i], pack) === own); if (half.length) free = half;
  const q = free[Math.floor(rnd(s) * free.length)];
  s.used.push(q); if (s.used.length > 200) s.used.shift();
  return q;
}
function ask(s: State, now: number) {
  const p = current(s)!, q = pickQ(s, p.pos >= 60 && rnd(s) < 0.6), until = now + timeFor(s);
  const bots: Record<string, { at: number; v: number }> = {};
  for (const b of list(s).filter(x => x.bot)) {
    const right = rnd(s) < SKILLS[b.skill].p, ok = Q[q].ok;
    bots[b.rid] = { at: now + 1500 + rnd(s) * (timeFor(s) * 0.6), v: right ? ok : (ok + 1 + Math.floor(rnd(s) * 3)) % 4 };
  }
  s.qn++;
  s.phase = { k: 'quiz', until, n: s.qn, q, answers: {}, bots };
  s.v++;
}
/** anyone's answer to the question on screen (v = 0-3) */
export function answer(s: State, rid: string, n: number, v: number, now: number) {
  const ph = s.phase, p = s.players[rid];
  if (ph.k !== 'quiz' || ph.n !== n || !p || ph.answers[rid] || !(v >= 0 && v < Q[ph.q].a.length) || now > ph.until + T.grace) return;
  ph.answers[rid] = { v, at: now }; s.v++;
  if (list(s).filter(x => x.online || x.bot).every(x => ph.answers[x.rid])) ph.until = Math.min(ph.until, now + 500);
}
function reveal(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'quiz') return;
  const p = current(s)!, okv = Q[ph.q].ok;
  const right = list(s).filter(x => ph.answers[x.rid]?.v === okv).map(x => x.rid), earned: string[] = [];
  for (const rid of right) { const x = s.players[rid]; x.right++; if (earnBrain(s, x)) earned.push(rid); }
  const ok = right.includes(p.rid);
  dad(s, p.rid, ok ? (p.pos < 40 ? 'surprise' : 'elation') : !ph.answers[p.rid] ? 'despair' : 'sarcasm', now);
  log(s, `${p.name} was ${ok ? 'right: forward 3' : 'wrong: back 3'}`);
  s.phase = { k: 'reveal', until: now + T.reveal, n: ph.n, q: ph.q, answers: ph.answers, ok, right, earned };
  s.v++;
}

// ---------- computer players ----------
function botTurn(s: State, p: Player, now: number) {
  const me = p.pos, best = Math.max(...list(s).map(x => x.pos));
  if (p.jokers.includes('swap') && best - me >= 30 && best < SIZE) { const lead = standings(s)[0]; if (lead.rid !== p.rid) { swap(s, p.rid, lead.rid, now); return; } }
  if (p.jokers.includes('pick')) {
    for (let n = 6; n >= 1; n--) if (LADDERS[me + n] && LADDERS[me + n] - (me + n) >= 10) { roll(s, p.rid, now, 'pick', n); return; }
    if (me + 6 >= SIZE) { roll(s, p.rid, now, 'pick', SIZE - me); return; }
  }
  if (p.jokers.includes('double') && me < 85 && rnd(s) < 0.5) { roll(s, p.rid, now, 'double'); return; }
  roll(s, p.rid, now);
}
/** how good a landing square is for a computer: ladders good, snakes bad */
function worth(s: State, from: number, d: number) {
  const path = walk(from, d), end = path.length ? path[path.length - 1] : from;
  if (end >= SIZE) return 1000;
  return LADDERS[end] ? LADDERS[end] + 5 : SNAKES[end] ? SNAKES[end] - 5 : end;
}
function botChange(s: State, p: Player, now: number) {
  const ph = s.phase; if (ph.k !== 'rolled') return;
  const here = worth(s, p.pos, ph.total);
  if (p.jokers.includes('nudge')) {
    const up = worth(s, p.pos, ph.total + 1), down = ph.total > 1 ? worth(s, p.pos, ph.total - 1) : -1;
    if (Math.max(up, down) >= here + 8) { change(s, p.rid, up >= down ? 'up' : 'down', now); return; }
  }
  if (p.jokers.includes('reroll') && SNAKES[walk(p.pos, ph.total).slice(-1)[0]] && !p.jokers.includes('shield')) { change(s, p.rid, 'reroll', now); return; }
  change(s, p.rid, bestOver(s, p), now);
}
/** a throw past 100: bounce back if that lands somewhere no worse than here (say, a ladder), else stay */
function bestOver(s: State, p: Player): Change {
  const ph = s.phase; if (ph.k !== 'rolled' || !ph.over) return 'keep';
  return worth(s, p.pos, ph.total) > p.pos ? 'bounce' : 'stay';
}

/** move the game on with the clock. Returns true when something changed. */
export function advance(s: State, now: number): boolean {
  const v = s.v, ph = s.phase;
  switch (ph.k) {
    case 'intro': if (now >= ph.until) beginTurn(s, s.order.find(r => s.players[r])!, now); break;
    case 'turn': {
      const p = current(s); if (!p) { nextPlayer(s, now); break; }
      if (!p.bot && !p.online && ph.until > now + T.away) ph.until = now + T.away; // gone quiet: don't hold everyone up
      if (now >= ph.until) { if (p.bot) botTurn(s, p, now); else roll(s, p.rid, now); }
      break;
    }
    case 'rolled': {
      const p = current(s)!;
      if (now >= ph.until) { if (p.bot && ph.canChange) botChange(s, p, now); else if (ph.over) change(s, p.rid, bestOver(s, p), now); else go(s, now); }
      break;
    }
    case 'move': if (now >= ph.until) land(s, now); break;
    case 'quiz':
      for (const [rid, b] of Object.entries(ph.bots)) if (!ph.answers[rid] && now >= b.at && s.players[rid]) answer(s, rid, ph.n, b.v, now);
      if (s.phase.k === 'quiz' && now >= s.phase.until) reveal(s, now);
      break;
    case 'reveal': if (now >= ph.until) startMove(s, s.turn.pid, ph.ok ? 3 : -3, now, 'bonus'); break;
    case 'note':
      if (now >= ph.until) {
        const t = ph.then;
        if (t.k === 'move') startMove(s, s.turn.pid, t.d, now, 'bonus');
        else if (t.k === 'again') beginTurn(s, s.turn.pid, now, s.turn.again);
        else endTurn(s, now);
      }
      break;
  }
  return s.v !== v;
}

/** where a token is drawn: during a move, part way along its path (in squares, fractional), else its square */
export function tokenAt(s: State, rid: string, now: number): { sq: number; slide?: { from: number; to: number; kind: 'ladder' | 'snake'; t: number }; hop: number } {
  const p = s.players[rid], ph = s.phase;
  if (ph.k !== 'move' || s.turn.pid !== rid) return { sq: p.pos, hop: 0 };
  const t = (now - ph.started) / T.hop, n = ph.path.length;
  if (t < n) { const i = Math.floor(t), f = t - i; const a = i === 0 ? ph.from : ph.path[i - 1], b = ph.path[i]; return { sq: a + (b - a) * easeInOut(f), hop: Math.sin(f * Math.PI) }; }
  const end = n ? ph.path[n - 1] : ph.from;
  if (!ph.slide) return { sq: end, hop: 0 };
  const st = Math.min(1, Math.max(0, (now - ph.started - n * T.hop) / T.slide));
  return { sq: end, slide: { from: end, to: ph.slide.to, kind: ph.slide.kind, t: st }, hop: 0 };
}
const easeInOut = (x: number) => x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
