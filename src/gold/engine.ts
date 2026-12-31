// Fool's Gold: the rules. Everybody hangs two golden baubles, one in the open and one they only describe. One person picks a partner, the four baubles
// become a pot (a quick test decides who, see race.ts), the two of them talk, and each secretly shares or snatches while everybody else bets on it. It ends with one bauble for everybody at once.
// No DOM. Secrets: hidden baubles, plans, choices, calls and whispers. viewFor never sends them to the wrong screen before they are shown.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { addBot } from '../party/seats';
import * as brain from './brain';
import { SAY, type SayKind } from './lines';
import { KINDS, LEAD, botGo, fits, good, lasts, make, opens, type Full, type Kind, type Test } from './race';

export type Move = 'share' | 'snatch';
/** what somebody is remembered for. lies: said something untrue about a bauble that was then opened */
export interface Tally { shared: number; snatched: number; robbed: number; lies: number; plain: number; kept: number; vague: number; vagueTrue: number; calls: number; right: number; peeks: number; poison: number; coal: number; picked: number; quick: number }
export interface Player extends Seat { icon: number; pts: number; got: number; /** has a lump of coal hanging, in the open, until it is used */ coal: boolean; peek: boolean; /** a computer that only filled an empty chair */ fill?: boolean; nature: brain.Nature; sum: Tally }
/** a: who picked. b: who was picked */
export interface Deal { a: number; b: number; ma: Move; mb: Move; pot: number; said: [SayKind | '', SayKind | ''] }
export interface Chat { id: number; by: number; k: SayKind; t: string }
export interface Tip { to: number; m: Move; by: number }
export interface Round {
  chair: number; mate: number; /** the bauble in the open, and the hidden one: 0 is coal */ open: number[]; hid: number[]; /** what they say it is; -1 not yet, -2 not saying */ claim: number[];
  pot: number; /** gold nobody took last time */ over: number; move: (Move | '')[]; calls: [Move | '', Move | ''][]; tips: Tip[]; chat: Chat[]; /** what each of them said about sharing. A promise stays a promise */ said: (SayKind | '')[]; /** what was seen in a peek, and when */ peeked: (Move | '')[]; warned: number[];
  gain: number[]; think: number[]; plan: brain.Plan[]; touched: number; /** a look late on gives them both a few more seconds */ extra: number;
}
/** the test before a pot. free: who can win the pick; anybody else plays for a little gold. ms: how long each took, -1 for wrong and 0 for not yet */
export interface Race { full: Full; free: boolean[]; ms: number[]; bot: { right: boolean; secs: number }[]; /** who picks, and who was quickest of all, or -1 */ won: number; best: number; prize: number; /** nobody who could win it got it right */ lucky: boolean }
export interface PubRace { test: Test; free: boolean[]; done: boolean[]; /** only once it is over */ ms: number[]; right: number[]; won: number; best: number; prize: number; lucky: boolean }
type Timed = 'intro' | 'race' | 'raced' | 'claim' | 'pick' | 'open' | 'talk' | 'choose' | 'reveal' | 'settle' | 'lastintro' | 'lasttalk' | 'lastchoose' | 'lastreveal' | 'over';
export type Phase = { k: 'lobby' } | { k: Timed; at: number };
export interface State extends PartyState { game: 'gold'; players: Record<string, Player>; phase: Phase; order: string[]; n: number; total: number; round: Round | null; deals: Deal[]; ready: string[]; seen: number; chatId: number; race: Race | null; /** who picked for each pot so far, the kinds of test still to come, and the questions asked */ chairs: number[]; bag: Kind[]; asked: string[] }

export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; pts: number; got: number; coal: boolean; shared: number; snatched: number; lies: number; award: number }
export interface PubRound {
  chair: number; mate: number; open: number[]; /** -1 while it is still hidden */ hid: number[]; claim: number[]; claimed: boolean[]; pot: number; over: number; chat: Chat[]; /** has chosen */ in: boolean[]; /** has called both */ called: boolean[]; /** has looked at the other's choice */ looked: boolean[];
  move: (Move | '')[]; calls: [Move | '', Move | ''][]; gain: number[]; /** the last bauble's reveal, in this order */ line: number[]; whispers: number;
}
export interface You { rid: string; me: number; hid: number; claim: number; move: Move | ''; call: [Move | '', Move | '']; tip: Tip | null; /** what somebody whispered to you about the other */ heard: Move[]; peek: boolean; saw: Move | ''; /** they have just looked at yours */ seen: boolean; said: SayKind | '' }
export interface Facts { plain: number; kept: number; vague: number; vagueTrue: number; shares: number; moves: number }
export interface View { game: 'gold'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; sec: number; players: PubPlayer[]; n: number; total: number; round: PubRound | null; deals: Deal[]; ready: number[]; facts: Facts | null; race: PubRace | null; you?: You }

export const T = { sec: 1000, intro: 40000, claim: 20000, pick: 20000, open: 12600, talk: 30000, choose: 15000, reveal: 11500, settle: 9000, lastintro: 9000, lasttalk: 40000, lastchoose: 16000, lastgap: 1700, raced: 5000 };
export const LEVELS = ['Trusting', 'Wary', 'Cunning'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const FEWEST = 4;
/** what a hidden bauble can be said to hold. 0 is coal */
export const WORTH = [0, 100, 300, 500, 1000];
export const CALL = 50;
/** seconds into the opening at which each bauble breaks: the two in the open, then the two hidden ones */
export const CRACK = [1.4, 2.8, 5, 7.8];
/** seconds into the reveal at which each choice is shown: the picked one's, then the picker's */
export const SHOWN = [3, 6.4];
/** when the last reveal starts on its line of players */
export const LASTFROM = 2.2;

export const AWARDS: { name: string; of: string; score: (t: Tally) => number }[] = [
  { name: 'Heart of Gold', of: 'shared the most', score: t => t.shared }, { name: 'Sticky Fingers', of: 'snatched the most', score: t => t.snatched * 1.2 }, { name: 'Bitten Twice', of: 'robbed the most', score: t => t.robbed * 1.3 },
  { name: 'Mind Reader', of: 'best at calling it', score: t => t.right * 0.35 }, { name: 'Silver Tongue', of: 'most lies found out', score: t => t.lies * 1.2 }, { name: 'True to Their Word', of: 'promises kept', score: t => t.kept },
  { name: 'Nosy Parker', of: 'took a look', score: t => t.peeks * 0.9 }, { name: 'Poison Whisper', of: 'whispered what wasn\'t so', score: t => t.poison * 1.1 }, { name: 'Coal Merchant', of: 'brought the most coal', score: t => t.coal * 0.8 }, { name: 'Most Wanted', of: 'picked the most', score: t => t.picked * 0.9 }, { name: 'Smooth Talker', of: '"Trust me", they said', score: t => t.vague * 0.7 }, { name: 'Quick Fingers', of: 'won the most tests', score: t => t.quick * 0.8 },
];

const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const cast = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const all = <X>(s: State, f: (i: number) => X): X[] => s.order.map((_, i) => f(i));
/** a computer looks after anybody whose phone has gone */
const auto = (p: Player) => p.bot || !p.online;
const isMove = (m: unknown): m is Move => m === 'share' || m === 'snatch';
const secs = (s: State, now: number) => ('at' in s.phase ? (now - s.phase.at) / T.sec : 0);
/** the two at the table */
export const pair = (r: Round) => [r.chair, r.mate];
const LAST = ['lastintro', 'lasttalk', 'lastchoose', 'lastreveal'];
export const isLast = (k: string) => LAST.indexOf(k) >= 0;

// ---------- the lobby ----------
const blank = (): Tally => ({ shared: 0, snatched: 0, robbed: 0, lies: 0, plain: 0, kept: 0, vague: 0, vagueTrue: 0, calls: 0, right: 0, peeks: 0, poison: 0, coal: 0, picked: 0, quick: 0 });
const fresh = () => ({ pts: 0, got: 0, coal: false, peek: true, nature: brain.nature(1), sum: blank() });
function newGame(prev?: State): State {
  const s: State = { game: 'gold', v: 1, players: {}, settings: { pots: 8, talk: 30, fill: 1, voice: 1, earn: 1, level: 1 }, phase: { k: 'lobby' }, order: [], n: 0, total: 0, round: null, deals: [], ready: [], seen: 0, chatId: 0, race: null, chairs: [], bag: [], asked: [] };
  if (prev) { s.settings = { ...s.settings, ...prev.settings }; everyone(prev).filter(p => (p.bot ? !p.fill : p.online)).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { const p = s.players[rid], bots = everyone(s).filter(q => q.bot && q.rid !== rid).length; Object.assign(p, { icon: freeIcon(s, 0, rid), ...fresh() }); if (p.bot) p.level = (bots + 1) % LEVELS.length; }
function canStart(s: State) { const n = everyone(s).length; return !n ? 'Join in with your phone first' : n < 2 && !s.settings.fill ? 'It takes two' : ''; }
/** enough pots for everybody to pick equally often when they take turns, and at least once when they earn it */
export const rounds = (n: number, want: number) => n * Math.max(1, Math.round(want / n));
function start(s: State, now: number) {
  while (s.settings.fill && everyone(s).length < FEWEST) { const had = new Set(Object.keys(s.players)); addBot(RULES, s); const k = Object.keys(s.players).find(r => !had.has(r)); if (!k) break; s.players[k].fill = true; }
  const ps = everyone(s); s.order = shuffle(ps).map(p => p.rid); ps.forEach(p => { Object.assign(p, fresh()); p.nature = brain.nature(p.level); });
  s.n = 0; s.total = rounds(ps.length, Number(s.settings.pots)); s.deals = []; s.round = null; s.race = null; s.chairs = []; s.bag = []; s.asked = []; to(s, 'intro', now);
}
function to(s: State, k: Timed, now: number) { s.phase = { k, at: now }; s.ready = []; s.seen = now; if (s.round) s.round.touched = now; s.v++; }

// ---------- a pot ----------
/** who can win the pick: not whoever had the last one, and only those still without one when there are just enough pots left for them */
export function freeFor(s: State): boolean[] { const n = s.order.length, none = all(s, i => !s.chairs.includes(i)), left = s.total - s.n; if (n === 2) return [false, false]; if (left <= none.filter(Boolean).length) return none; return all(s, i => i !== s.chairs[s.chairs.length - 1]); }
/** the next pot: a test first, unless they take turns or only one of them can win it */
function next(s: State, now: number) {
  const n = s.order.length; if (!s.settings.earn) { hang(s, now, s.n % n); return; } const free = freeFor(s); if (n > 2 && free.filter(Boolean).length === 1) { hang(s, now, free.indexOf(true)); return; }
  if (!s.bag.length) { const was = s.race ? s.race.full.test.kind : ''; s.bag = shuffle(KINDS.slice()); if (s.bag[0] === was) s.bag.push(s.bag.shift()!); } const full = make(s.bag.shift()!, !s.settings.level, s.asked);
  s.race = { full, free, ms: all(s, () => 0), bot: all(s, i => botGo(full.test, Math.max(0, cast(s)[i].level))), won: -1, best: -1, prize: CALL, lucky: false }; to(s, 'race', now);
}
/** the test is over: the quickest right answer picks. If that is nobody, whoever has picked least does, and of those whoever has least gold */
function judge(s: State, now: number) {
  const x = s.race!, ps = cast(s), n = s.order.length, had = (i: number) => s.chairs.filter(c => c === i).length, l = shuffle(all(s, i => i)).filter(i => x.ms[i] > 0).sort((a, b) => x.ms[a] - x.ms[b]); x.best = l.length ? l[0] : -1; if (x.best >= 0) ps[x.best].sum.quick++;
  if (n === 2) x.won = s.n % 2; else { const w = l.find(i => x.free[i]); x.lucky = w === undefined; x.won = w !== undefined ? w : shuffle(all(s, i => i)).filter(i => x.free[i]).sort((a, b) => had(a) - had(b) || ps[a].pts - ps[b].pts)[0]; }
  if (x.best >= 0 && !x.free[x.best]) ps[x.best].pts += x.prize; to(s, 'raced', now);
}
function answer(s: State, i: number, a: unknown, ms: unknown, now: number) {
  const x = s.race!, f = x.full, t = now - (s.phase as { at: number }).at - LEAD * T.sec; if (x.ms[i] || t < -0.3 * T.sec || !fits(f, a)) return; const gone = t - opens(f.test) * T.sec;
  // each phone times itself from the moment its own screen showed the thing, so a slow connection costs nothing; but it is only believed within reason
  const own = typeof ms === 'number' && isFinite(ms) ? ms : gone, took = Math.max(Math.min(own, gone + 0.25 * T.sec), gone - 1.5 * T.sec, 0.1 * T.sec); x.ms[i] = gone > -0.25 * T.sec && good(f, a) ? Math.round(took / T.sec * 1000) : -1; s.v++;
}
function hang(s: State, now: number, chair: number) {
  if (chair >= 0) s.chairs.push(chair);
  const ps = cast(s), was = s.round, over = was ? was.over : 0;
  s.round = {
    chair, mate: -1, open: all(s, () => any([100, 200, 200, 300, 400])), hid: all(s, i => (ps[i].coal || Math.random() < 0.27 ? 0 : any([100, 100, 300, 300, 500, 500, 1000]))), claim: all(s, i => (ps[i].coal ? 0 : -1)), pot: 0, over, move: all(s, () => ''), calls: all(s, () => ['', '']), tips: [], chat: [], said: all(s, () => ''),
    peeked: all(s, () => ''), warned: [], gain: all(s, () => 0), think: all(s, () => 2 + Math.random() * 6), plan: all(s, () => brain.noPlan()), touched: now, extra: 0,
  };
  // the picker only has to say something about theirs if somebody else could pick them, and nobody can
  if (chair >= 0) s.round.claim[chair] = -2; to(s, 'claim', now);
}
function claims(s: State, now: number) { const r = s.round!; all(s, i => { if (r.claim[i] === -1) r.claim[i] = auto(cast(s)[i]) ? brain.claim(s, i) : -2; }); if (s.order.length === 2) { choosePartner(s, 1 - r.chair, now); return; } r.think[r.chair] = 3 + Math.random() * 3; to(s, 'pick', now); }
function choosePartner(s: State, i: number, now: number) {
  const r = s.round!, ps = cast(s); r.mate = i; ps[i].sum.picked++;
  pair(r).forEach(p => { if (r.claim[p] > 0 && r.claim[p] !== r.hid[p] || (r.claim[p] === 0 && r.hid[p] !== 0)) ps[p].sum.lies++; if (!r.hid[p]) ps[p].sum.coal++; ps[p].coal = false; });
  let pot = r.over + r.open[r.chair] + r.open[i] + r.hid[r.chair] + r.hid[i]; pair(r).forEach(p => { if (!r.hid[p]) pot /= 2; }); r.pot = Math.max(20, Math.round(pot / 20) * 20); r.over = 0; to(s, 'open', now);
}
function talking(s: State, now: number, last = false) { const r = s.round!; all(s, i => { r.plan[i] = brain.plan(s, i, last); r.think[i] = 2 + Math.random() * 5; }); to(s, last ? 'lasttalk' : 'talk', now); }
function speak(s: State, i: number, k: SayKind, t: string) { const r = s.round!; r.chat.push({ id: ++s.chatId, by: i, k, t }); if (r.chat.length > 12) r.chat.shift(); if (k === 'promise' || (k === 'trust' && !r.said[i])) r.said[i] = k; s.v++; }
/** what was promised, and what was done */
function remember(s: State, i: number) { const r = s.round!, t = cast(s)[i].sum, m = r.move[i]; if (m === 'share') t.shared++; else t.snatched++; if (r.said[i] === 'promise') { t.plain++; if (m === 'share') t.kept++; } if (r.said[i] === 'trust') { t.vague++; if (m === 'share') t.vagueTrue++; } }
function show(s: State, now: number) {
  const r = s.round!, [a, b] = pair(r), ps = cast(s); pair(r).forEach(i => { if (!r.move[i]) r.move[i] = auto(ps[i]) ? brain.decide(s, i) : 'share'; });
  const A = r.move[a] as Move, B = r.move[b] as Move; if (A === 'share' && B === 'share') r.gain[a] = r.gain[b] = r.pot / 2; else if (A !== B) { r.gain[A === 'snatch' ? a : b] = r.pot; ps[A === 'snatch' ? b : a].sum.robbed++; } else r.over = r.pot;
  all(s, i => { if (i === a || i === b) return; const c = r.calls[i]; [A, B].forEach((m, k) => { if (!c[k]) return; ps[i].sum.calls++; if (c[k] === m) { r.gain[i] += CALL; ps[i].sum.right++; } }); });
  r.tips.forEach(x => { const about = x.to === a ? B : A; if (x.m !== about) ps[x.by].sum.poison++; }); pair(r).forEach(i => remember(s, i)); to(s, 'reveal', now);
}
function settle(s: State, now: number) { const r = s.round!, [a, b] = pair(r), ps = cast(s); ps.forEach((p, i) => { p.got = r.gain[i]; p.pts += r.gain[i]; }); pair(r).forEach(i => { if (r.move[i] === 'snatch') ps[i].coal = true; }); s.deals.push({ a, b, ma: r.move[a] as Move, mb: r.move[b] as Move, pot: r.pot, said: [r.said[a], r.said[b]] }); to(s, 'settle', now); }

// ---------- the last bauble: everybody at once ----------
function lastOne(s: State, now: number) {
  const ps = cast(s), mean = ps.reduce((n, p) => n + p.pts, 0) / ps.length, over = s.round ? s.round.over : 0; hang(s, now, -1); const r = s.round!; r.over = 0; r.claim = all(s, () => -2); r.pot = Math.max(800, Math.round((mean * 1.3 + over) / 100) * 100); to(s, 'lastintro', now);
}
/** the one who snatches alone takes it. Two or more get nothing, and whoever shared splits it. With nobody left to split it, it is smashed */
export function shareOut(pot: number, m: Move[]): number[] { const bad = m.filter(x => x === 'snatch').length, good = m.length - bad; return m.map(x => (bad === 1 ? (x === 'snatch' ? pot : 0) : x === 'share' ? Math.floor(pot / good / 10) * 10 : 0)); }
/** the order they are shown in: whoever has least first */
export const lineUp = (s: State) => all(s, i => i).sort((a, b) => cast(s)[a].pts - cast(s)[b].pts || a - b);
function lastShow(s: State, now: number) { const r = s.round!, ps = cast(s); all(s, i => { if (!r.move[i]) r.move[i] = auto(ps[i]) ? brain.decideLast(s, i) : 'share'; }); r.gain = shareOut(r.pot, r.move as Move[]); all(s, i => { remember(s, i); if (r.gain[i] === 0 && r.move[i] === 'share') ps[i].sum.robbed++; }); to(s, 'lastreveal', now); }
function finish(s: State, now: number) { const r = s.round!; cast(s).forEach((p, i) => { p.got = r.gain[i]; p.pts += r.gain[i]; }); to(s, 'over', now); }

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid) || !a) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return; }
  const i = s.order.indexOf(rid), r = s.round; if (i < 0 || a.at !== ph.at) return;
  if (a.k === 'ready') { if ((ph.k === 'intro' || ph.k === 'settle' || ph.k === 'talk' && r && pair(r).includes(i) || ph.k === 'lasttalk') && !s.ready.includes(rid)) { s.ready.push(rid); s.v++; } return; }
  if (ph.k === 'race') { if (a.k === 'race') answer(s, i, a.a, a.ms, now); return; }
  if (!r) return; const two = pair(r).includes(i), said = () => r.chat.filter(c => c.by === i).length;
  switch (ph.k) {
    case 'claim': if (a.k === 'claim' && (a.n === -2 || WORTH.includes(a.n)) && !p.coal && i !== r.chair) { r.claim[i] = a.n; r.touched = now; s.v++; } return;
    case 'pick': if (a.k === 'pick' && i === r.chair && Number.isInteger(a.p) && a.p !== i && a.p >= 0 && a.p < s.order.length) choosePartner(s, a.p, now); return;
    case 'talk': case 'choose':
      if (a.k === 'call' && !two && (a.w === 0 || a.w === 1) && isMove(a.m)) { r.calls[i][a.w as 0 | 1] = a.m; r.touched = now; s.v++; return; }
      if (a.k === 'tip' && !two && ph.k === 'talk' && pair(r).includes(a.to) && isMove(a.m) && !r.tips.some(x => x.by === i)) { r.tips.push({ to: a.to, m: a.m, by: i }); s.v++; return; }
      if (a.k === 'say' && ph.k === 'talk' && two && own(SAY, a.s) && said() < 5) { speak(s, i, a.s as SayKind, SAY[a.s as keyof typeof SAY][0]); return; }
      if (ph.k !== 'choose' || !two) return;
      if (a.k === 'move' && isMove(a.m)) { r.move[i] = a.m; r.touched = now; s.v++; return; }
      if (a.k === 'peek') look(s, i, now); return;
    case 'lasttalk': if (a.k === 'say' && own(SAY, a.s) && said() < 3) speak(s, i, a.s as SayKind, SAY[a.s as keyof typeof SAY][0]); return;
    case 'lastchoose': if (a.k === 'move' && isMove(a.m)) { r.move[i] = a.m; r.touched = now; s.v++; } return;
  }
}
/** once a game, see what the other has chosen so far. They are told, and can still change it */
export function look(s: State, i: number, now: number) { const r = s.round!, o = r.chair === i ? r.mate : r.chair, p = cast(s)[i]; if (!p.peek || !r.move[o]) return; p.peek = false; p.sum.peeks++; r.peeked[i] = r.move[o]; r.warned.push(o); r.touched = now; if (s.phase.k === 'choose') { const left = T.choose + r.extra - (now - s.phase.at), least = 5 * T.sec; if (left < least) r.extra += least - left; } s.v++; }

// ---------- the clock ----------
export const lastFor = (n: number) => LASTFROM * T.sec + n * T.lastgap + 4.5 * T.sec;
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const people = cast(s).some(p => !auto(p)), r = s.round, talk = (Number(s.settings.talk) / 30);
  switch (ph.k) {
    case 'intro': return ph.at + (people ? T.intro : 4 * T.sec); case 'race': return ph.at + (LEAD + lasts(s.race!.full.test) + 0.6) * T.sec; case 'claim': return ph.at + T.claim + (s.n ? 0 : 0.4 * T.claim); case 'talk': return ph.at + (r && pair(r).every(i => auto(cast(s)[i])) ? Math.min(T.talk * talk, 16 * T.sec) : T.talk * talk);
    case 'choose': return ph.at + T.choose + (r ? r.extra : 0); case 'lasttalk': return ph.at + (people ? T.lasttalk * talk : 10 * T.sec); case 'lastreveal': return ph.at + lastFor(s.order.length); default: return ph.at + T[ph.k];
  }
}
function advance(s: State, now: number): boolean {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return false; const v = s.v, ps = cast(s), r = s.round, t = secs(s, now), late = now >= deadline(s), people = ps.filter(p => !auto(p)), quiet = r ? (now - r.touched) / T.sec : 0; s.seen = now;
  const isReady = (l: Player[]) => l.length > 0 && l.every(p => s.ready.includes(p.rid));
  const bots = (l: number[], f: (i: number) => void) => l.forEach(i => { if (auto(ps[i]) && t > r!.think[i]) f(i); });
  switch (ph.k) {
    case 'intro': if (late || (isReady(people) && t > 1)) next(s, now); break;
    case 'race': { const x = s.race!, go = LEAD + opens(x.full.test); ps.forEach((p, i) => { if (p.bot && !x.ms[i] && t > go + x.bot[i].secs) { x.ms[i] = x.bot[i].right ? Math.round(x.bot[i].secs * 1000) : -1; r && (r.touched = now); s.v++; } }); if (late || (t > go && ps.every((p, i) => x.ms[i] || auto(p) && !p.bot))) judge(s, now); break; }
    case 'raced': if (late) hang(s, now, s.race!.won); break;
    case 'claim': bots(all(s, i => i), i => { if (r!.claim[i] === -1) { r!.claim[i] = brain.claim(s, i); r!.touched = now; s.v++; } }); if (late || (r!.claim.every(c => c !== -1) && t > 3 && quiet > 1.6)) claims(s, now); break;
    case 'pick': if (late || (auto(ps[r!.chair]) && t > r!.think[r!.chair])) choosePartner(s, brain.pick(s, r!.chair), now); break;
    case 'open': if (late) talking(s, now); break;
    case 'talk': {
      const two = pair(r!), rest = all(s, i => i).filter(i => !two.includes(i)); talkBots(s, two, t);
      bots(rest, i => { if (!r!.calls[i][0]) { r!.calls[i] = brain.call(s, i); const x = brain.tip(s, i); if (x) r!.tips.push(x); r!.touched = now; s.v++; } });
      const live = two.map(i => ps[i]).filter(p => !auto(p)); if (late || (live.length > 0 && isReady(live) && t > 4 && rest.every(i => auto(ps[i]) || (r!.calls[i][0] && r!.calls[i][1])))) { two.forEach(i => { r!.think[i] = 2.5 + Math.random() * 4; }); to(s, 'choose', now); } break;
    }
    case 'choose': {
      const two = pair(r!); bots(two, i => { if (!r!.move[i]) { r!.move[i] = brain.decide(s, i); r!.think[i] = t + 1.5 + Math.random() * 2; r!.touched = now; s.v++; } else if (!r!.plan[i].done) { if (brain.nosy(s, i) && r!.move[two[0] === i ? two[1] : two[0]]) look(s, i, now); const m = brain.second(s, i); if (m !== r!.move[i]) { r!.move[i] = m; r!.touched = now; } r!.plan[i].done = true; s.v++; } });
      // somebody who has been looked at has a moment to think again
      two.forEach(i => { if (auto(ps[i]) && r!.warned.includes(i) && !r!.plan[i].spooked) { r!.plan[i].spooked = true; r!.plan[i].done = false; r!.think[i] = t + 1.2 + Math.random() * 1.5; } });
      if (now >= deadline(s) || (two.every(i => r!.move[i] && (!auto(ps[i]) || r!.plan[i].done)) && t > 6 && (now - r!.touched) / T.sec > 3.5)) show(s, now); break;
    }
    case 'reveal': if (late) settle(s, now); break;
    case 'settle': if (late || (isReady(people) && t > 1.5)) { s.n++; if (s.n >= s.total) lastOne(s, now); else next(s, now); } break;
    case 'lastintro': if (late) talking(s, now, true); break;
    case 'lasttalk': talkBots(s, all(s, i => i), t, true); if (late || (isReady(people) && t > 5)) { all(s, i => { r!.think[i] = 2 + Math.random() * 6; }); to(s, 'lastchoose', now); } break;
    case 'lastchoose': bots(all(s, i => i), i => { if (!r!.move[i]) { r!.move[i] = brain.decideLast(s, i); r!.touched = now; s.v++; } }); if (late || (r!.move.every(Boolean) && t > 5 && quiet > 3)) lastShow(s, now); break;
    case 'lastreveal': if (late) finish(s, now); break;
  }
  return s.v !== v;
}
/** the computers at the table speak up once by themselves, and answer when they are spoken to */
function talkBots(s: State, l: number[], t: number, last = false) {
  const r = s.round!, ps = cast(s); l.forEach(i => {
    if (!auto(ps[i]) || !ps[i].bot || t < r.think[i]) return; const mine = r.chat.filter(c => c.by === i), heard = r.chat.filter(c => c.by !== i && l.includes(c.by)), new1 = heard.length ? heard[heard.length - 1] : null, p = r.plan[i];
    if (!mine.length || (!last && new1 && new1.id > mine[mine.length - 1].id && mine.length < 2 + (i % 2))) { const x = brain.say(s, i, new1, last, mine.length); if (x) speak(s, i, x.k, x.t); r.think[i] = t + 3 + Math.random() * 3; } else if (!last && !p.nudged && t > r.think[i] + 5 && mine.length < 2) { p.nudged = true; const x = brain.say(s, i, null, last, mine.length); if (x) speak(s, i, x.k, x.t); r.think[i] = t + 4; }
  });
}

// ---------- what each screen may see ----------
export function awards(s: State): number[] {
  const ps = cast(s), out = ps.map(() => -1), l: [number, number, number][] = []; ps.forEach((p, i) => AWARDS.forEach((a, k) => { const x = a.score(p.sum), m = Math.max(...ps.map(q => a.score(q.sum))); l.push([m > 0 ? x / m + (x === m ? 0.5 : 0) + Math.min(1, m) * 0.2 : 0, i, k]); }));
  l.sort((a, b) => b[0] - a[0]).forEach(([, i, k]) => { if (out[i] < 0 && !out.includes(k)) out[i] = k; }); return out;
}
export function facts(s: State): Facts { const sum = (f: (t: Tally) => number) => cast(s).reduce((n, p) => n + f(p.sum), 0); return { plain: sum(t => t.plain), kept: sum(t => t.kept), vague: sum(t => t.vague), vagueTrue: sum(t => t.vagueTrue), shares: sum(t => t.shared), moves: sum(t => t.shared + t.snatched) }; }
export function viewFor(s: State, rid: string | null): View {
  const ps = cast(s), ph = s.phase, k = ph.k, racing = k === 'race' || k === 'raced', r = racing ? null : s.round, x = racing ? s.race : null, over = k === 'raced', end = k === 'over', aw = end ? awards(s) : [], me = rid && k !== 'lobby' ? s.order.indexOf(rid) : -1, last = isLast(k) || end, broken = !last && r && r.mate >= 0, told = k === 'reveal' || k === 'settle', bare = k === 'lastreveal' || end;
  // what the reveal has yet to show must not be given away by the numbers beside the names
  const early = k === 'reveal' || k === 'lastreveal';
  const v: View = {
    game: 'gold', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, n: s.n, total: s.total,
    players: ps.map((p, i) => { const d = s.deals; return { rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, pts: p.pts, got: k === 'settle' || end ? p.got : 0, coal: p.coal, shared: d.filter(x => (x.a === i && x.ma === 'share') || (x.b === i && x.mb === 'share')).length, snatched: d.filter(x => (x.a === i && x.ma === 'snatch') || (x.b === i && x.mb === 'snatch')).length, lies: broken && k === 'open' && r.mate >= 0 && pair(r).includes(i) && lied(r, i) ? p.sum.lies - 1 : p.sum.lies, award: aw.length ? aw[i] : -1 }; }),
    round: r ? {
      chair: r.chair, mate: r.mate, open: last ? [] : r.open, hid: last ? [] : r.hid.map((h, i) => (ps[i].coal && !told || (broken && pair(r).includes(i)) ? h : -1)), claim: last ? [] : r.claim.map(c => (k === 'claim' ? -1 : c)), claimed: k === 'claim' ? r.claim.map(c => c !== -1) : [], pot: broken || last ? r.pot : 0, over: r.over && !early ? r.over : 0, chat: r.chat,
      in: k === 'choose' || k === 'lastchoose' ? r.move.map(Boolean) : [], called: k === 'talk' || k === 'choose' ? r.calls.map(c => !!c[0] && !!c[1]) : [], looked: r.peeked.map(Boolean), move: told || bare ? r.move : [], calls: told ? r.calls : [], gain: k === 'settle' || bare ? r.gain : [], line: last ? (end ? [] : lineUp(s)) : [], whispers: r.tips.length,
    } : null,
    deals: s.deals, ready: s.ready.map(x => s.order.indexOf(x)), facts: end ? facts(s) : null,
    race: x ? { test: x.full.test, free: x.free, done: x.ms.map(Boolean), ms: over ? x.ms : [], right: over ? x.full.right : [], won: over ? x.won : -1, best: over ? x.best : -1, prize: x.prize, lucky: over && x.lucky } : null,
  };
  if (me >= 0 && rid) v.you = { rid, me, hid: r && !last ? r.hid[me] : -1, claim: r && !last ? r.claim[me] : -1, move: r ? r.move[me] : '', call: r ? r.calls[me] : ['', ''], tip: r ? r.tips.find(x => x.by === me) || null : null, heard: r ? r.tips.filter(x => x.to === me).map(x => x.m) : [], peek: ps[me].peek, saw: r ? r.peeked[me] : '', seen: !!r && r.warned.includes(me), said: r ? r.said[me] : '' };
  return v;
}
/** what they said about their hidden bauble was not so */
export const lied = (r: { claim: number[]; hid: number[] }, i: number) => r.claim[i] >= 0 && r.hid[i] >= 0 && r.claim[i] !== r.hid[i];

export const RULES: GameRules<State, View> = {
  id: 'gold', dir: 'gold/', title: "Fool's Gold", tagline: 'Share the gold, or snatch it all.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Goldie', 'Nick', 'Penny', 'Jasper', 'Ruby', 'Midas', 'Pearl', 'Sterling'],
  settings: [
    { key: 'pots', label: 'Length', opts: [{ name: 'Short', small: 'About 11 minutes', v: 5 }, { name: 'Normal', small: 'About 19 minutes', v: 8 }, { name: 'Long', small: 'About 28 minutes', v: 12 }] },
    { key: 'talk', label: 'Talking time', opts: [{ name: 'Quick', small: '20 seconds', v: 20 }, { name: 'Normal', small: '30 seconds', v: 30 }, { name: 'Long', small: '50 seconds', v: 50 }] },
    { key: 'earn', label: 'Who picks', opts: [{ name: 'Earn it', small: 'A quick test each time', v: 1 }, { name: 'Take turns', small: 'Round the table', v: 0 }] },
    { key: 'level', label: 'Tests', opts: [{ name: 'Easy', small: 'Good for children', v: 0 }, { name: 'Normal', v: 1 }] },
    { key: 'fill', label: 'Computers', opts: [{ name: 'Fill in', small: 'Up to four players', v: 1 }, { name: 'None', small: 'Only who you add', v: 0 }] },
    { key: 'voice', label: 'Magpie', opts: [{ name: 'Talks', v: 1 }, { name: 'Quiet', v: 0 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { s.chairs = s.chairs || []; s.bag = s.bag || []; s.asked = s.asked || []; s.race = s.race || null; /* a game saved before there were tests */ if ('at' in s.phase && s.phase.k !== 'over') { const gone = Math.max(0, now - s.seen); s.phase.at += gone; if (s.round) s.round.touched += gone; s.seen = now; } },
  speedUp(by) { for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] /= by; },
};
