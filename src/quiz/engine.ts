// Quiz Race: the rules. No DOM here, so it runs on the TV and in Node tests alike.
// Everyone answers every round on their own phone at the same time. Points move your sleigh.
// Fair for ages 17 to 80: speed never scores, each player picks their own answer time (pace),
// questions take turns between "then", "now" and timeless, and whoever is last gets a tailwind.

import { QUIZ, GUESS, ORDER, CROWD, RACERS, JOKES, Era, Quiz, Guess, Order, Crowd } from './content';
/** a round's question: one of the four shapes, read according to the round's kind */
export type Item = Quiz & Guess & Order & Crowd;

// The family pack: in-joke questions, kept locked in the public repo and unlocked on the TV with a password.
// Once unlocked they join the pools, and the race leans towards them.
export interface FamilyPack { quiz: typeof QUIZ; guess: typeof GUESS; order: typeof ORDER; crowd: typeof CROWD }
let family: FamilyPack | null = null;
export function setFamilyPack(p: FamilyPack | null) { family = p; }
export const familyLoaded = () => !!family;

export type Kind = 'quiz' | 'guess' | 'order' | 'crowd' | 'lucky';
export const MAX_PLAYERS = 8;
export const PACES = [{ name: 'Standard', s: 20 }, { name: 'Relaxed', s: 30 }, { name: 'Plenty of time', s: 45 }];
const KIND_TIME: Record<Kind, number> = { quiz: 1, guess: 1.2, order: 1.5, crowd: 0.75, lucky: 0.5 };
export const KIND_INFO: Record<Kind, { title: string; how: string }> = {
  quiz: { title: 'Quiz', how: 'Pick the right answer. Right = 3 steps.' },
  guess: { title: 'Closest Guess', how: 'Type a number. The closest guesses go furthest.' },
  order: { title: 'In Order', how: 'Tap the four in the right order. 1 step for each one in the right place.' },
  crowd: { title: 'Crowd Pleaser', how: 'No right answer! Pick what you think most people will pick.' },
  lucky: { title: 'Lucky Presents', how: 'Pick a present. Some hide more steps than others!' },
};
export const T = { intro: 5000, title: 4500, reveal: 8000, move: 3500, grace: 600, botMin: 2500, botMax: 9000 };
const SCHEDULE: Record<number, Kind[]> = {
  8: ['quiz', 'guess', 'quiz', 'order', 'crowd', 'quiz', 'lucky', 'quiz'],
  12: ['quiz', 'quiz', 'guess', 'quiz', 'order', 'crowd', 'quiz', 'lucky', 'quiz', 'guess', 'order', 'quiz'],
  16: ['quiz', 'quiz', 'guess', 'quiz', 'order', 'crowd', 'quiz', 'lucky', 'quiz', 'guess', 'quiz', 'crowd', 'order', 'lucky', 'quiz', 'quiz'],
};
export const JOKE_CHANCE = 0.35;
export const LENGTHS = [{ n: 8, name: 'Short' }, { n: 12, name: 'Normal' }, { n: 16, name: 'Long' }];
const BOT_NAMES = ['Robo Rudolph', 'Tinsel-Tron', 'Sprocket Elf', 'Jingle Bot', 'Unit Noël', 'Holly-9', 'Gizmo Claus', 'Byte Frost'];

export interface Racer {
  rid: string; name: string; color: number; pace: number; online: boolean; bot: boolean;
  score: number; prev: number; right: number; joined: number;
}
export interface Round {
  n: number; kind: Kind; idx: number; double: boolean;
  item: Item;        // the question itself, so phones never need the family pack
  opened: number; ends: Record<string, number>;
  answers: Record<string, any>;
  gains: Record<string, number>; tail: string[]; exact: string[];
  shown: number[];   // order round: items in the order the phones show them
  lucky: number[];   // lucky round: what is in each of the six presents
  counts: number[];  // crowd round: how many picked each answer
  joke?: number;     // quiz round: which answer is a joke (picking it scores nothing), if any
}
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'title'; until: number }
  | { k: 'ask'; until: number }
  | { k: 'reveal'; until: number }
  | { k: 'move'; until: number }
  | { k: 'over' };

export interface State {
  quiz: true; v: number; rnd: number;
  rounds: number; schedule: Kind[]; round: number; cur: Round | null;
  phase: Phase; players: Record<string, Racer>; joinCount: number;
  used: { quiz: number[]; guess: number[]; order: number[]; crowd: number[] };
  famUsed: { quiz: number[]; guess: number[]; order: number[]; crowd: number[] };
  family: boolean; famTurn: number;
  eraTurn: number;
}

export function newGame(seed = (Date.now() ^ (Math.random() * 1e9)) | 0): State {
  return { quiz: true, v: 1, rnd: (Math.abs(seed) % 2147483646) + 1, rounds: 12, schedule: [], round: 0, cur: null,
    phase: { k: 'lobby' }, players: {}, joinCount: 0, used: { quiz: [], guess: [], order: [], crowd: [] }, famUsed: { quiz: [], guess: [], order: [], crowd: [] }, family: false, famTurn: 0, eraTurn: 0 };
}
const bump = (s: State) => { s.v++; };
function rand(s: State) { s.rnd = (s.rnd * 16807) % 2147483647; return (s.rnd - 1) / 2147483646; }
const ri = (s: State, n: number) => Math.floor(rand(s) * n);
function shuffle<T>(s: State, a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const racers = (s: State) => Object.values(s.players).sort((a, b) => a.joined - b.joined);
/** who is racing right now: online people and computer players */
export const active = (s: State) => racers(s).filter(p => p.online || p.bot);
export function standings(s: State) { return racers(s).slice().sort((a, b) => b.score - a.score || b.right - a.right || a.joined - b.joined); }
/** places with ties: equal score and equal right answers share a place */
export function places(s: State): Record<string, number> {
  const st = standings(s), out: Record<string, number> = {};
  st.forEach((p, i) => { const q = st[i - 1]; out[p.rid] = q && q.score === p.score && q.right === p.right ? out[q.rid] : i + 1; });
  return out;
}
export const courseLength = (s: State) => Math.max(Math.round(s.rounds * 3.2), ...racers(s).map(p => p.score));

// ---------- lobby ----------
/** returns false if the race is full */
export function addPlayer(s: State, rid: string, name: string): boolean {
  const p = s.players[rid];
  if (p) { p.name = name || p.name; p.online = true; bump(s); return true; }
  if (Object.keys(s.players).length >= MAX_PLAYERS) {
    // a computer player gives up its seat for a person
    const bot = racers(s).reverse().find(r => r.bot); if (!bot) return false;
    delete s.players[bot.rid];
  }
  const taken = new Set(Object.values(s.players).map(r => r.color));
  const color = RACERS.findIndex((_, i) => !taken.has(i));
  // someone joining a race already under way starts level with the last racer
  const others = active(s);
  const start = s.phase.k === 'lobby' || !others.length ? 0 : Math.min(...others.map(r => r.score));
  s.players[rid] = { rid, name: name || 'Player', color, pace: 0, online: true, bot: false, score: start, prev: start, right: 0, joined: ++s.joinCount };
  // let a latecomer answer the open question
  if (s.cur && s.phase.k === 'ask') s.cur.ends[rid] = Date.now() + deadline(s, s.players[rid], s.cur.kind);
  bump(s); return true;
}
export function setOnline(s: State, rid: string, online: boolean) { const p = s.players[rid]; if (p && p.online !== online) { p.online = online; bump(s); } }
export function setPace(s: State, rid: string, pace: number) { const p = s.players[rid]; if (p && pace >= 0 && pace < PACES.length && p.pace !== pace) { p.pace = pace | 0; bump(s); } }
export function nextColor(s: State, rid: string) {
  const p = s.players[rid]; if (!p) return;
  const taken = new Set(Object.values(s.players).filter(r => r !== p).map(r => r.color));
  for (let k = 1; k <= RACERS.length; k++) { const c = (p.color + k) % RACERS.length; if (!taken.has(c)) { p.color = c; bump(s); return; } }
}
export function addBot(s: State) {
  if (s.phase.k !== 'lobby' || Object.keys(s.players).length >= MAX_PLAYERS) return;
  const n = racers(s).filter(r => r.bot).length;
  const rid = 'bot' + (s.joinCount + 1);
  addPlayer(s, rid, BOT_NAMES[n % BOT_NAMES.length]);
  const p = s.players[rid]; p.bot = true; p.online = false;
}
export function removeBot(s: State) {
  if (s.phase.k !== 'lobby') return;
  const b = racers(s).reverse().find(r => r.bot); if (b) { delete s.players[b.rid]; bump(s); }
}
export function setRounds(s: State, n: number) { if (s.phase.k === 'lobby' && SCHEDULE[n]) { s.rounds = n; bump(s); } }
export function canStart(s: State) {
  const a = active(s);
  if (!a.length) return 'Join on a phone first';
  if (!a.some(p => !p.bot) && a.length < 2) return 'Add another player';
  return '';
}
/** back to the lobby with the same people, scores cleared */
export function rematch(s: State): State {
  const n = newGame(); n.rounds = s.rounds; n.joinCount = s.joinCount; n.family = s.family;
  for (const p of racers(s)) if (p.online || p.bot) n.players[p.rid] = { ...p, score: 0, prev: 0, right: 0 };
  n.v = s.v + 1; return n;
}

// ---------- the race ----------
export function start(s: State, now: number) {
  if (canStart(s)) return;
  s.schedule = SCHEDULE[s.rounds] || SCHEDULE[12];
  s.round = 0; s.cur = null;
  for (const p of racers(s)) { if (!p.online && !p.bot) delete s.players[p.rid]; else { p.score = 0; p.prev = 0; p.right = 0; } }
  s.phase = { k: 'intro', until: now + T.intro }; bump(s);
}

function pick(s: State, kind: 'quiz' | 'guess' | 'order' | 'crowd'): { idx: number; item: Item } {
  // family questions: every other quiz, most crowd polls, and now and then a guess or an order
  if (s.family && family) {
    const fp = family[kind] as any[];
    const want = kind === 'quiz' ? s.famTurn++ % 2 === 0 : kind === 'crowd' ? true : rand(s) < 0.5;
    const free = fp.map((_, i) => i).filter(i => !s.famUsed[kind].includes(i));
    if (want && free.length) { const i = free[ri(s, free.length)]; s.famUsed[kind].push(i); return { idx: -1 - i, item: fp[i] as Item }; }
  }
  const pool: { era?: Era; q: string }[] = kind === 'quiz' ? QUIZ : kind === 'guess' ? GUESS : kind === 'order' ? ORDER : CROWD;
  if (s.used[kind].length >= pool.length) s.used[kind] = [];
  let free = pool.map((_, i) => i).filter(i => !s.used[kind].includes(i));
  if (kind === 'quiz' || kind === 'guess') {
    const era = (['then', 'now', 'any'] as Era[])[s.eraTurn++ % 3];
    const fit = free.filter(i => pool[i].era === era);
    if (fit.length) free = fit;
  }
  const i = free[ri(s, free.length)]; s.used[kind].push(i); return { idx: i, item: pool[i] as Item };
}

export function deadline(s: State, p: Racer, kind: Kind) { return Math.round(PACES[p.pace].s * KIND_TIME[kind] * 1000); }

function openRound(s: State, now: number) {
  const kind = s.schedule[s.round];
  const got = kind === 'lucky' ? { idx: 0, item: null as unknown as Item } : pick(s, kind);
  const a = active(s), low = Math.min(...a.map(p => p.score));
  const tail = a.every(p => p.score === low) ? [] : a.filter(p => p.score === low).map(p => p.rid);
  const r: Round = { n: s.round, kind, idx: got.idx, item: got.item, double: s.round === s.schedule.length - 1, opened: now, ends: {}, answers: {}, gains: {}, tail, exact: [],
    shown: kind === 'order' ? shuffle(s, [0, 1, 2, 3]) : [], lucky: kind === 'lucky' ? shuffle(s, [0, 1, 2, 2, 3, 4]) : [], counts: [] };
  // never show an order round already in the right order
  if (kind === 'order' && r.shown.every((v, i) => v === i)) r.shown.reverse();
  // now and then a wrong answer becomes a joke answer
  if (kind === 'quiz' && rand(s) < JOKE_CHANCE) {
    const q = r.item, wrong = [0, 1, 2, 3].filter(i => i !== q.ok), w = wrong[ri(s, wrong.length)];
    const a = q.a.slice(); a[w] = JOKES[ri(s, JOKES.length)];
    r.item = { ...q, a }; r.joke = w;
  }
  for (const p of a) r.ends[p.rid] = now + T.title + deadline(s, p, kind);
  s.cur = r;
}

function botAnswer(s: State, r: Round): any {
  switch (r.kind) {
    case 'quiz': { const q = r.item; return rand(s) < 0.6 ? q.ok : ri(s, 4); }
    case 'crowd': return ri(s, 4);
    case 'lucky': return ri(s, 6);
    case 'guess': { const g = r.item; return Math.max(0, Math.round(g.ans * (0.7 + rand(s) * 0.6))); }
    case 'order': { const o = [0, 1, 2, 3]; if (rand(s) < 0.5) { const i = ri(s, 3); [o[i], o[i + 1]] = [o[i + 1], o[i]]; } return o; }
  }
}

/** the clock: move the game on. Returns true if anything changed. */
export function advance(s: State, now: number): boolean {
  const ph = s.phase;
  switch (ph.k) {
    case 'lobby': case 'over': return false;
    case 'intro':
      if (now < ph.until) return false;
      openRound(s, now); s.phase = { k: 'title', until: now + T.title }; bump(s); return true;
    case 'title': {
      if (now < ph.until) return false;
      const r = s.cur!;
      // answer windows count from when the question opens on the phones
      for (const rid in r.ends) r.ends[rid] = now + deadline(s, s.players[rid], r.kind);
      s.phase = { k: 'ask', until: Math.max(now, ...Object.values(r.ends)) }; bump(s); return true;
    }
    case 'ask': {
      const r = s.cur!;
      let changed = false;
      // computer players answer at a relaxed pace
      for (const p of active(s)) if (p.bot && !(p.rid in r.answers)) {
        const at = (r.ends[p.rid] || now) - deadline(s, p, r.kind) + T.botMin + ((p.joined * 7919 + r.n * 104729) % (T.botMax - T.botMin));
        if (now >= at) { r.answers[p.rid] = botAnswer(s, r); changed = true; }
      }
      const waiting = active(s).filter(p => !(p.rid in r.answers) && now < (r.ends[p.rid] || 0) + T.grace);
      const until = Math.max(now, ...waiting.map(p => r.ends[p.rid] || 0));
      if (until !== ph.until) { ph.until = until; changed = true; }
      if (!waiting.length) { score(s, r); s.phase = { k: 'reveal', until: now + T.reveal + (r.kind === 'order' || r.kind === 'guess' ? 1500 : 0) }; changed = true; }
      if (changed) bump(s);
      return changed;
    }
    case 'reveal':
      if (now < ph.until) return false;
      s.phase = { k: 'move', until: now + T.move }; bump(s); return true;
    case 'move':
      if (now < ph.until) return false;
      for (const p of racers(s)) p.prev = p.score;
      s.round++;
      if (s.round >= s.schedule.length) { s.phase = { k: 'over' }; s.cur = null; }
      else { openRound(s, now); s.phase = { k: 'title', until: now + T.title }; }
      bump(s); return true;
  }
}

export function validAnswer(r: Round, v: any): boolean {
  switch (r.kind) {
    case 'quiz': case 'crowd': return Number.isInteger(v) && v >= 0 && v < 4;
    case 'lucky': return Number.isInteger(v) && v >= 0 && v < 6;
    case 'guess': return Number.isInteger(v) && v >= 0 && v <= 99999999;
    case 'order': return Array.isArray(v) && v.length === 4 && [0, 1, 2, 3].every(i => v.includes(i));
  }
}

/** a phone's answer. One answer each, locked in. */
export function answer(s: State, rid: string, round: number, v: any, now: number): boolean {
  const r = s.cur, p = s.players[rid];
  if (!r || !p || s.phase.k !== 'ask' || r.n !== round || rid in r.answers) return false;
  if (!(rid in r.ends) || now > r.ends[rid] + T.grace) return false;
  if (!validAnswer(r, v)) return false;
  r.answers[rid] = v; bump(s); return true;
}

export function correctAnswerText(r: Round): string {
  switch (r.kind) {
    case 'quiz': { const q = r.item; return q.a[q.ok]; }
    case 'guess': { const g = r.item; return g.ans + (g.unit ? ' ' + g.unit : ''); }
    case 'order': return r.item.items.join(', ');
    default: return '';
  }
}

function score(s: State, r: Round) {
  const a = active(s);
  const base: Record<string, number> = {};
  switch (r.kind) {
    case 'quiz': { const ok = r.item.ok; for (const p of a) { const right = r.answers[p.rid] === ok; base[p.rid] = right ? 3 : 0; if (right) p.right++; } break; }
    case 'crowd': {
      const counts = [0, 0, 0, 0]; for (const p of a) if (p.rid in r.answers) counts[r.answers[p.rid]]++;
      const top = Math.max(...counts); r.counts = counts;
      for (const p of a) base[p.rid] = !(p.rid in r.answers) ? 0 : counts[r.answers[p.rid]] === top ? 3 : 1;
      break;
    }
    case 'lucky': for (const p of a) base[p.rid] = p.rid in r.answers ? r.lucky[r.answers[p.rid]] : 0; break;
    case 'guess': {
      const ans = r.item.ans;
      const ds = [...new Set(a.filter(p => p.rid in r.answers).map(p => Math.abs(r.answers[p.rid] - ans)))].sort((x, y) => x - y);
      for (const p of a) {
        if (!(p.rid in r.answers)) { base[p.rid] = 0; continue; }
        const d = Math.abs(r.answers[p.rid] - ans), rank = ds.indexOf(d);
        base[p.rid] = [4, 3, 2][rank] ?? 1;
        if (d === 0) { base[p.rid]++; r.exact.push(p.rid); }
        if (rank === 0) p.right++;
      }
      break;
    }
    case 'order': for (const p of a) {
      const v: number[] | undefined = r.answers[p.rid];
      const c = v ? v.filter((x, i) => x === i).length : 0;
      base[p.rid] = c; if (c === 4) p.right++;
    } break;
  }
  for (const p of a) {
    let g = base[p.rid] || 0;
    if (g > 0 && r.tail.includes(p.rid)) g += 1;
    if (r.double) g *= 2;
    r.gains[p.rid] = g; p.prev = p.score; p.score += g;
  }
}
