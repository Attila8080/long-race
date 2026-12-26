// 1000 to 1: the rules. No DOM here, so it runs on the TV and in Node tests alike.
// 27 rungs, each labelled with how many people in 1,000 we expect to get it right: 900 down to 100 in
// hundreds, 90 down to 10 in tens, then 9 down to 1.
// Scoring: each puzzle has an estimate (est). Tonight's real figure is drawn around it at random (see
// tonight()), and a rung is worth its odds (1 / how many got it right), scaled so that getting every rung
// right scores exactly 1,000. So the points change a little from game to game.
// A wrong answer costs a life; losing your last one ends your game and halves your score. From rung 100
// on, before every rung you choose: save your score and stop, or play on. From rung 10 (the last ten)
// everyone is down to one life. One pass per game, from rung 100.

import type { Puzzle } from './check';
import { isRight, inputFor } from './check';
import { PUZZLES, BY_ID, wording, inPack, ownPuzzle } from './packs';
import { LOCAL_SHARE, type Pack } from '../pack';
export { PUZZLES };

export const LADDER = [900, 800, 700, 600, 500, 400, 300, 200, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
export const QUICK = [900, 700, 500, 300, 100, 80, 60, 40, 20, 10, 7, 5, 3, 1];
export const MAX_PLAYERS = 8;
export const SEATS = 1000;
export const COLORS = ['#E8453C', '#2F9BFF', '#3FD06B', '#FFB020', '#B566FF', '#FF6FB5', '#2FE0D0', '#F4F1EA'];
export const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Amber', 'Violet', 'Pink', 'Teal', 'White'];
/** time to answer above rung 10: Rising (more time as the puzzles get harder, 20 s to 45 s) or a fixed number of seconds */
export const TIMINGS = [{ name: 'Rising', s: 0 }, { name: '10s', s: 10 }, { name: '15s', s: 15 }, { name: '20s', s: 20 }, { name: '30s', s: 30 }];
/** time to answer in the last ten rungs, whatever was chosen above */
export const LAST_TEN = [30, 60];
/** computer players: c = the "1 in 1,000" level where they get half right. Easy usually goes in the Hundreds,
 *  Normal in the Tens, Hard usually reaches the last ten, Insane almost always reaches the last five */
export const SKILLS = [{ name: 'Easy', c: 400 }, { name: 'Normal', c: 45 }, { name: 'Hard', c: 9 }, { name: 'Insane', c: 1 }];
const BOT_NAMES = ['Ada', 'Turing', 'Hypatia', 'Newton', 'Curie', 'Darwin', 'Tesla', 'Austen'];
export const T = { intro: 6000, decide: 12000, reveal: 9000, grace: 700 };

// ---------- how many got it right tonight, and what each rung is worth ----------
/** a perfect game (every rung right) scores exactly this */
export const PERFECT = 1000;
/** how far tonight's figure strays from the estimate, in log-odds. 0.3 keeps it narrow: a 900 puzzle is
 *  usually 86-93% and only rarely drops to about 80% */
export const SPREAD = 0.3;
/** negative skew: a bad night (far fewer get it right) is likelier than a freakishly good one */
export const SKEW = -4;
const logit = (p: number) => Math.log(p / (1 - p)), expit = (x: number) => 1 / (1 + Math.exp(-x));
/** a skew-normal draw with mean 0 and spread 1, from two uniform numbers in (0, 1) */
export function skewZ(u1: number, u2: number, alpha = SKEW) {
  const r = Math.sqrt(-2 * Math.log(Math.max(1e-12, u1))), z0 = r * Math.cos(2 * Math.PI * u2), z1 = r * Math.sin(2 * Math.PI * u2);
  const d = alpha / Math.sqrt(1 + alpha * alpha), x = d * Math.abs(z0) + Math.sqrt(1 - d * d) * z1;
  const mean = d * Math.sqrt(2 / Math.PI), sd = Math.sqrt(1 - 2 * d * d / Math.PI);
  return Math.max(-3.5, Math.min(3, (x - mean) / sd));
}
/** how many in 1,000 got it right tonight: the estimate moved by z spreads in log-odds (1 to 999) */
export function tonight(est: number, z: number) {
  const p = Math.min(0.999, Math.max(0.0005, est / 1000));
  return Math.max(1, Math.min(999, Math.round(1000 * expit(logit(p) + SPREAD * z))));
}
/** split PERFECT points across rungs in proportion to their odds (1/k), at least 1 each, summing exactly */
export function shareOut(ks: number[]): number[] {
  const w = ks.map(k => 1 / Math.max(1, k)), sum = w.reduce((a, b) => a + b, 0);
  const raw = w.map(x => (PERFECT * x) / sum), pts = raw.map(x => Math.max(1, Math.floor(x)));
  let left = PERFECT - pts.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => i).sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])) || raw[b] - raw[a]);
  for (let j = 0; left > 0; j = (j + 1) % order.length) { pts[order[j]]++; left--; }
  for (let i = pts.length - 1; left < 0; i = (i - 1 + pts.length) % pts.length) if (pts[i] > 1 && raw[i] > 1) { pts[i]--; left++; }
  // rounding can leave a harder rung a point behind an easier one: hand the same points out in order of odds
  const byOdds = w.map((x, i) => i).sort((a, b) => w[a] - w[b] || a - b), sorted = pts.slice().sort((a, b) => a - b), out = pts.slice();
  byOdds.forEach((i, j) => { out[i] = sorted[j]; });
  return out;
}
/** what each rung of a ladder is worth if tonight goes exactly to the labels (shown before a rung is played) */
export const nominal = (ladder: number[]) => shareOut(ladder);
/** seconds to answer, before the host's timing setting */
export const baseTime = (rung: number) => (rung >= 600 ? 20 : rung >= 300 ? 25 : rung >= 100 ? 30 : rung >= 40 ? 40 : rung >= 10 ? 45 : 60);
/** from this rung on, players choose to save or play on, and a wrong answer ends their game */
export const SAVE_FROM = 100;
/** lives protect you down to here; from this rung on everyone has one life left (sudden death) */
export const SUDDEN_FROM = 10;
export const stageOf = (rung: number) => (rung >= 100 ? 0 : rung >= 10 ? 1 : 2);
export const STAGES = ['The Hundreds', 'The Tens', 'The Ones'];

export type Status = 'in' | 'saved' | 'out';
export interface Player {
  rid: string; name: string; color: number; seat: number; bot: boolean; skill: number; online: boolean; joined: number;
  status: Status; lives: number; score: number; passUsed: boolean; right: number; best: number; // best = lowest rung got right
  crowd: number; // right answers while watching (bragging only)
  endedAt: number; // the rung where they saved or went out
}
export interface Answer { v: unknown; ok: boolean; at: number; pass?: boolean }
export interface Round {
  n: number; rung: number; pid: string; puzzle: Puzzle;
  k: number; pts: number; // how many in 1,000 got it right tonight, and what it is worth (hidden from phones until the reveal)
  opened: number; ends: number;
  answers: Record<string, Answer>;
  results: Record<string, 'right' | 'wrong' | 'pass' | 'none' | 'crowd-right' | 'crowd-wrong'>;
  lit: number[]; // seats lit at the reveal
}
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'decide'; until: number; choice: Record<string, 'save' | 'go'> }
  | { k: 'ask'; until: number }
  | { k: 'reveal'; until: number }
  | { k: 'over' };
export interface Settings { quick: boolean; timing: number; lives: number; skill: number; last: number; pack?: Pack } // pack: regional question pack (UK if missing)
export interface State {
  v: number; game: '1000to1'; phase: Phase; players: Record<string, Player>;
  settings: Settings; ladder: number[]; step: number; cur: Round | null; used: string[]; history: Round[];
  seed: number;
  plan: Plan[]; // tonight's puzzle, figure and points for every rung, drawn when the show starts (never sent to phones)
  worth: number[]; // what each rung is worth on paper (from the labels), shown before it is played
}
export interface Plan { pid: string; k: number; pts: number }

export function newGame(seed = Date.now() % 2147483647): State {
  return { v: 1, game: '1000to1', phase: { k: 'lobby' }, players: {}, settings: { quick: false, timing: 0, lives: 3, skill: 1, last: 60 },
    ladder: LADDER, step: -1, cur: null, used: [], history: [], seed: seed || 1, plan: [], worth: nominal(LADDER) };
}

function rnd(s: State) { s.seed = (s.seed * 16807) % 2147483647; return (s.seed - 1) / 2147483646; }
export const list = (s: State) => Object.values(s.players).sort((a, b) => a.joined - b.joined);
export const humans = (s: State) => list(s).filter(p => !p.bot);
export const inPlay = (s: State) => list(s).filter(p => p.status === 'in');

/** seats a player can be given: in the middle of each row, where the TV's side panels never cover them */
export const GOOD_SEAT = (i: number) => { const col = i < 200 ? i % 25 : i < 500 ? (i - 200) % 30 : (i - 500) % 25, cols = i < 200 ? 25 : i < 500 ? 30 : 25; return col >= cols * 0.22 && col <= cols * 0.78; };
function freeSeat(s: State) {
  const taken = new Set(list(s).map(p => p.seat));
  for (let i = 0; i < 400; i++) { const seat = Math.floor(rnd(s) * SEATS); if (!taken.has(seat) && GOOD_SEAT(seat)) return seat; }
  return [...Array(SEATS).keys()].find(i => !taken.has(i)) || 0;
}
function freeColor(s: State) { const used = new Set(list(s).map(p => p.color)); return COLORS.findIndex((_, i) => !used.has(i)); }

export function addPlayer(s: State, rid: string, name: string, now = Date.now()): boolean {
  const p = s.players[rid];
  if (p) { p.online = true; if (name) p.name = name; s.v++; return true; }
  if (s.phase.k === 'lobby' && list(s).length >= MAX_PLAYERS) removeBot(s); // a computer player gives up its seat for a person
  if (s.phase.k !== 'lobby' || list(s).length >= MAX_PLAYERS) return false;
  s.players[rid] = { rid, name: name || 'Player', color: freeColor(s), seat: freeSeat(s), bot: false, skill: 1, online: true, joined: now,
    status: 'in', lives: s.settings.lives, score: 0, passUsed: false, right: 0, best: 0, crowd: 0, endedAt: 0 };
  s.v++; return true;
}
export function setOnline(s: State, rid: string, on: boolean) { const p = s.players[rid]; if (p && p.online !== on) { p.online = on; s.v++; } }
export function addBot(s: State, now = Date.now()) {
  if (s.phase.k !== 'lobby' || list(s).length >= MAX_PLAYERS) return;
  const used = new Set(list(s).map(p => p.name));
  const name = BOT_NAMES.find(n => !used.has(n)) || 'Bot';
  const rid = 'bot-' + name.toLowerCase() + '-' + Math.floor(rnd(s) * 1e6);
  s.players[rid] = { rid, name, color: freeColor(s), seat: freeSeat(s), bot: true, skill: s.settings.skill, online: true, joined: now,
    status: 'in', lives: s.settings.lives, score: 0, passUsed: false, right: 0, best: 0, crowd: 0, endedAt: 0 };
  s.v++;
}
export function removeBot(s: State) { const b = list(s).filter(p => p.bot).pop(); if (b && s.phase.k === 'lobby') { delete s.players[b.rid]; s.v++; } }
export function removePlayer(s: State, rid: string) { if (s.phase.k === 'lobby' && s.players[rid]) { delete s.players[rid]; s.v++; } }
export function nextColor(s: State, rid: string) {
  const p = s.players[rid]; if (!p || s.phase.k !== 'lobby') return;
  const used = new Set(list(s).filter(x => x !== p).map(x => x.color));
  for (let i = 1; i <= COLORS.length; i++) { const c = (p.color + i) % COLORS.length; if (!used.has(c)) { p.color = c; break; } }
  s.v++;
}
export function setSetting(s: State, k: keyof Settings, v: number | boolean | string) {
  if (s.phase.k !== 'lobby') return;
  (s.settings as any)[k] = v;
  if (k === 'lives') for (const p of list(s)) p.lives = +v;
  if (k === 'skill') for (const p of list(s)) if (p.bot) p.skill = +v;
  s.ladder = s.settings.quick ? QUICK : LADDER; s.worth = nominal(s.ladder); s.v++;
}
export function canStart(s: State): string { return list(s).length ? '' : 'Waiting for players to join'; }

export function start(s: State, now: number) {
  if (s.phase.k !== 'lobby' || !list(s).length) return;
  s.ladder = s.settings.quick ? QUICK : LADDER;
  for (const p of list(s)) Object.assign(p, { status: 'in', lives: s.settings.lives, score: 0, passUsed: false, right: 0, best: 0, crowd: 0, endedAt: 0 });
  s.step = -1; s.cur = null; s.history = [];
  s.worth = nominal(s.ladder); s.plan = makePlan(s);
  s.phase = { k: 'intro', until: now + T.intro }; s.v++;
}

/** another game with the same people, back in the lobby, with fresh seats */
export function rematch(s: State): State {
  const n = newGame(s.seed + 7);
  n.settings = { ...s.settings }; n.used = s.used.slice(-300); n.v = s.v + 1;
  for (const p of list(s)) { if (!p.bot && !p.online) continue; n.players[p.rid] = { ...p, seat: 0 }; }
  for (const p of list(n)) p.seat = -1;
  for (const p of list(n)) p.seat = freeSeat(n);
  return n;
}

// ---------- choosing puzzles ----------
export function pickPuzzle(s: State, rung: number, pool = inPack(s.settings.pack)): Puzzle {
  const fresh = (r: number) => pool.filter(p => p.rung === r && !s.used.includes(p.id));
  let cands = fresh(rung);
  // about half from the pack's own puzzles while it has new ones, half from the ones that work anywhere
  const own = rnd(s) < LOCAL_SHARE, half = cands.filter(p => ownPuzzle(p, s.settings.pack) === own); if (half.length) cands = half;
  if (!cands.length) { // borrow from the nearest rungs, then allow repeats
    const near = [...LADDER].sort((a, b) => Math.abs(Math.log(a / rung)) - Math.abs(Math.log(b / rung)));
    for (const r of near) { cands = fresh(r); if (cands.length) break; }
  }
  if (!cands.length) cands = pool.filter(p => p.rung === rung);
  if (!cands.length) cands = pool;
  const p = cands[Math.floor(rnd(s) * cands.length)];
  s.used.push(p.id); if (s.used.length > 400) s.used.shift();
  return p;
}

/** pick every rung's puzzle and draw tonight's figures. Figures never rise down the ladder, so a lower
 *  rung is never worth less than the one above it */
export function makePlan(s: State): Plan[] {
  const picks = s.ladder.map(r => pickPuzzle(s, r));
  const ks: number[] = [];
  picks.forEach((p, i) => { const k = tonight(p.est ?? s.ladder[i], skewZ(rnd(s), rnd(s))); ks.push(i ? Math.min(k, ks[i - 1]) : k); });
  const pts = shareOut(ks);
  return picks.map((p, i) => ({ pid: p.id, k: ks[i], pts: pts[i] }));
}

// ---------- the game loop ----------
const rungNow = (s: State) => s.ladder[s.step];
export const timeFor = (s: State, rung: number) =>
  (rung <= SUDDEN_FROM ? s.settings.last || 60 : TIMINGS[s.settings.timing]?.s || baseTime(rung)) * 1000;

function openRung(s: State, now: number) {
  const rung = rungNow(s), plan = s.plan?.[s.step];
  const puzzle = wording((plan && BY_ID.get(plan.pid)) || pickPuzzle(s, rung), s.settings.pack);
  const k = plan ? plan.k : rung, pts = plan ? plan.pts : s.worth?.[s.step] ?? 1;
  s.cur = { n: s.step, rung, pid: puzzle.id, puzzle, k, pts, opened: now, ends: now + timeFor(s, rung), answers: {}, results: {}, lit: [] };
  s.phase = { k: 'ask', until: s.cur.ends + T.grace };
  s.v++;
}

function nextStep(s: State, now: number) {
  if (s.cur) s.history.push(s.cur);
  s.step++;
  if (s.step >= s.ladder.length || !inPlay(s).length) { finish(s); return; }
  const rung = rungNow(s);
  if (rung <= SUDDEN_FROM) for (const p of inPlay(s)) p.lives = Math.min(p.lives, 1); // the last ten: one life each
  if (rung <= SAVE_FROM && inPlay(s).length) { s.phase = { k: 'decide', until: now + T.decide, choice: {} }; s.cur = null; s.v++; return; }
  openRung(s, now);
}

function finish(s: State) {
  for (const p of inPlay(s)) { p.status = 'saved'; p.endedAt = s.ladder[s.ladder.length - 1]; }
  s.phase = { k: 'over' }; s.cur = null; s.v++;
}

/** a phone's answer to the current rung (v = choice index or text), or a pass */
export function answer(s: State, rid: string, step: number, v: unknown, now: number, pass = false) {
  const r = s.cur, p = s.players[rid];
  if (!r || !p || s.phase.k !== 'ask' || r.n !== step || r.answers[rid] || now > r.ends + T.grace) return;
  if (pass) {
    if (p.status !== 'in' || p.passUsed || r.rung > SAVE_FROM || r.rung === s.ladder[s.ladder.length - 1]) return;
    r.answers[rid] = { v: null, ok: false, at: now, pass: true };
  } else r.answers[rid] = { v, ok: isRight(r.puzzle, v), at: now };
  s.v++;
  // everyone has answered: don't wait for the clock
  // everyone who matters has answered (players still in, and people watching who play along): don't wait for the clock
  const waitFor = list(s).filter(x => x.status === 'in' ? x.online || x.bot : x.online && !x.bot);
  if (waitFor.every(x => r.answers[x.rid])) { r.ends = Math.min(r.ends, now); s.phase = { k: 'ask', until: now + 400 }; }
}

export function decide(s: State, rid: string, c: 'save' | 'go') {
  const ph = s.phase, p = s.players[rid];
  if (ph.k !== 'decide' || !p || p.status !== 'in' || ph.choice[rid]) return;
  ph.choice[rid] = c; s.v++;
}

function reveal(s: State, now: number) {
  const r = s.cur!; const last = s.ladder[s.ladder.length - 1];
  for (const p of list(s)) {
    const a = r.answers[p.rid];
    if (p.status !== 'in') { if (a) { r.results[p.rid] = a.ok ? 'crowd-right' : 'crowd-wrong'; if (a.ok) p.crowd++; } continue; }
    if (a?.pass) { p.passUsed = true; r.results[p.rid] = 'pass'; continue; }
    if (a?.ok) { p.score += r.pts; p.right++; p.best = r.rung; r.results[p.rid] = 'right'; if (r.rung === last) { p.status = 'saved'; p.endedAt = r.rung; } continue; }
    r.results[p.rid] = a ? 'wrong' : 'none';
    p.lives--; if (p.lives <= 0 || r.rung <= SUDDEN_FROM) knockOut(p, r.rung);
  }
  // the 1,000 seats: exactly tonight's figure light up
  const n = Math.min(SEATS, r.k), lit = new Set<number>();
  while (lit.size < n) lit.add(Math.floor(rnd(s) * SEATS));
  r.lit = [...lit];
  s.phase = { k: 'reveal', until: now + T.reveal }; s.v++;
}
function knockOut(p: Player, rung: number) { p.status = 'out'; p.score = Math.floor(p.score / 2); p.endedAt = rung; }

/** stop the clock for ms (the host lost the phones for a moment): every deadline moves on by that much */
export function hold(s: State, ms: number) {
  const ph = s.phase;
  if (ms <= 0 || ph.k === 'lobby' || ph.k === 'over') return;
  ph.until += ms;
  if (ph.k === 'ask' && s.cur) { s.cur.opened += ms; s.cur.ends += ms; }
}

/** move the game on in time; returns true if anything changed */
export function advance(s: State, now: number): boolean {
  const ph = s.phase, before = s.v;
  if (ph.k === 'intro' && now >= ph.until) nextStep(s, now);
  else if (ph.k === 'decide') {
    botsDecide(s);
    if (inPlay(s).every(x => ph.choice[x.rid] || (!x.online && !x.bot))) ph.until = Math.min(ph.until, now + 1500);
    if (now >= ph.until) {
      for (const p of inPlay(s)) if (ph.choice[p.rid] === 'save') { p.status = 'saved'; p.endedAt = rungNow(s); }
      if (!inPlay(s).length) { s.step = s.ladder.length; finish(s); }
      else openRung(s, now);
    }
  } else if (ph.k === 'ask') {
    botsAnswer(s, now);
    if (now >= ph.until) reveal(s, now);
  } else if (ph.k === 'reveal' && now >= ph.until) nextStep(s, now);
  return s.v !== before;
}

// ---------- computer players ----------
/** chance a bot gets a puzzle right: the share who get it right (k in 1,000), scaled by skill, kept sensible */
export function botChance(k: number, skill: number) {
  // a logistic curve in log-odds of the figure: near-certain well above c, 50% at c, falling away below it
  const x = 3 * Math.log(Math.max(0.5, k) / SKILLS[skill].c);
  return Math.max(0.002, Math.min(0.995, 1 / (1 + Math.exp(-x))));
}
function botsAnswer(s: State, now: number) {
  const r = s.cur!; if (!r) return;
  for (const p of list(s)) {
    if (!p.bot || r.answers[p.rid] || p.status !== 'in') continue;
    // each bot answers at its own moment, between 20% and 80% of the clock
    const h = [...(p.rid + r.n)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5);
    const at = r.opened + (r.ends - r.opened) * (0.2 + (h % 600) / 1000);
    if (now < at) continue;
    const chance = botChance(r.k, p.skill);
    if (p.status === 'in' && !p.passUsed && r.rung <= SAVE_FROM && r.rung !== s.ladder[s.ladder.length - 1] && chance < 0.25 && (h % 3 === 0)) { answer(s, p.rid, r.n, null, now, true); continue; }
    const right = rnd(s) < chance;
    answer(s, p.rid, r.n, right ? rightValue(r.puzzle) : wrongValue(r.puzzle, h), now);
  }
}
function rightValue(p: Puzzle): unknown { return inputFor(p) === 'choice' ? p.choices!.indexOf(p.a) : p.a; }
function wrongValue(p: Puzzle, h: number): unknown {
  if (inputFor(p) === 'choice') { const wrong = p.choices!.map((c, i) => i).filter(i => p.choices![i] !== p.a); return wrong[h % wrong.length]; }
  return inputFor(p) === 'number' ? String((+p.a || 7) + 1 + (h % 5)) : 'no idea';
}
function botsDecide(s: State) {
  const ph = s.phase; if (ph.k !== 'decide') return;
  const rung = rungNow(s);
  for (const p of inPlay(s)) {
    if (!p.bot || ph.choice[p.rid]) continue;
    const c = botChance(rung, p.skill), gain = s.worth[s.step] ?? 1, risk = p.score / 2; // bots only know the label, like everyone
    const lastLife = p.lives <= 1 || rung <= SUDDEN_FROM;
    ph.choice[p.rid] = (p.passUsed && lastLife ? c * gain - (1 - c) * risk : 1) >= 0 || p.score === 0 ? 'go' : 'save';
    s.v++;
  }
}

// ---------- results ----------
export function standings(s: State): Player[] {
  return list(s).slice().sort((a, b) => b.score - a.score || a.best - b.best || a.joined - b.joined);
}
/** the puzzle's answer as people would say it */
export const answerText = (p: Puzzle) => p.a;
export { inputFor };
