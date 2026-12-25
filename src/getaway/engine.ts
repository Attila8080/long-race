// Gingerbread Getaway: the rules. A quiz chase for up to 8: everyone is a gingerbread runner, and one player (or the computer)
// is the chaser. No DOM.
//   The rush   everybody at once, on their own phone: a minute of quick questions, a thousand coins for each right answer.
//   The run    the chaser sets two offers. Each runner picks a start: safe and cheap, as earned, or close to the chaser and rich.
//              The same question for everyone; a right answer is a step, for runners and chaser alike. Caught = into the biscuit tin.
//   The final  whoever got home passes a baton, answering in turn for two minutes. Then the chaser has the same time to catch up.
//              When the chaser slips, everyone, the tin included, can push the chaser back.
// Secrets: right answers, other people's picks and the chaser's "sniffs" never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { QUESTIONS, type Q } from './content';

export interface Runner { rid: string; base: number; high: number; low: number; pick: '' | 'low' | 'mid' | 'high'; coins: number; pos: number; st: 'wait' | 'run' | 'home' | 'caught' }
export interface Player extends Seat { icon: number; keen: boolean; face: number; easy: boolean; chased: number; right: number; asked: number; coins: number }
export interface Chaser { rid: string; face: number; level: number; sniffs: number; pos: number } // rid '' = the computer
export interface Ask { q: number; opts: string[]; ok: number; at: number; until: number; picks: Record<string, number>; sniffed: number; cut: Record<string, number>; help: string[] }
export interface Final { goal: number; start: number; pos: number; left: number; qAt: number; res: null | { ok: boolean; pick: number; at: number; by: string }; holder: string; n: number; push: number; passed: number; votes: Record<string, number>; pushed: boolean; crumbs: boolean; pot: number; hits: number }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'rush' | 'rushed' | 'deal' | 'offer' | 'ready' | 'ask' | 'show' | 'ran' | 'finalintro' | 'relay' | 'swap' | 'hunt' | 'push' | 'pushed'; at: number }
  | { k: 'over'; at: number; won: boolean };
export interface State extends PartyState {
  game: 'getaway'; players: Record<string, Player>; phase: Phase; order: string[]; chaser: Chaser; runners: Record<string, Runner>;
  used: string[]; pool: number[]; rush: Record<string, { n: number; hits: number; ask: Ask; res: null | { ok: boolean; pick: number; at: number } }>; rushQs: number[];
  group: string[]; groups: string[][]; ask: Ask | null; deal: number; shoutUsed: Record<string, boolean>; fin: Final | null; botAt: Record<string, number>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; keen: boolean; easy: boolean; right: number; asked: number; coins: number }
export interface PubAsk { q: string; opts: string[]; cat: string; at: number; until: number; locked: string[]; ok: number; picks: Record<string, number> }
export interface View {
  game: 'getaway'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; players: PubPlayer[]; order: string[];
  chaser: { rid: string; name: string; face: number; pos: number }; runners: Runner[]; group: string[]; runNo: number; runs: number;
  rush: Record<string, number>; ask: PubAsk | null; fin: (Omit<Final, 'votes'> & { voted: number; ends: number }) | null;
  /** only on that player's own phone */
  you?: { rid: string; chasing: boolean; rush: null | { q: string; opts: string[]; n: number; res: null | { ok: boolean; pick: number; right: number } }; picked: number; cut: number; sniffs: number; canShout: boolean; help: number[] | null; vote: number; deals: { high: number; low: number }[][] };
}

export const T = { sec: 1000, intro: 9000, rush: 60000, hit: 450, miss: 2300, rushed: 7000, deal: 15000, offer: 25000, ready: 3200, ask: 25000, show: 5200, ran: 5500, finalintro: 8000, final: 120000, baton: 9000, slip: 2600, swap: 7000, push: 9000, pushed: 2600, away: 4000 };
export const HOME = 8, STARTS = { low: 4, mid: 3, high: 2 } as const, PRIZE = 1000;
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const ICONS = ['🎩', '🧣', '👑', '🎀', '🦺', '🥽', '🌸', '🎧'];
export const FACES = [
  { name: 'Baroness Brush', what: 'the fox who came to tea', colour: '#ff9147', hi: 'Run along, little biscuits. I do love a warm-up.', yes: ['Too easy, darlings.', 'I can smell the icing.', 'One step closer.'], no: ['A mere slip of the paw.', 'Hmph. Beginner’s luck.', 'My monocle was foggy.'], got: 'Delicious.' },
  { name: 'Count Crumbula', what: 'he only wants a nibble', colour: '#b79bff', hi: 'Good evening. I have brought my own napkin.', yes: ['Ha! A tasty one.', 'The night is young.', 'I count another step.'], no: ['Curses! Crumbs in my cape.', 'I was hanging upside down.', 'Bah. Garlic biscuits.'], got: 'One biscuit. Ah ah ah.' },
  { name: 'Granny Nutcracker', what: 'nobody leaves without pudding', colour: '#ff7f92', hi: 'Come back here and finish your sprouts!', yes: ['I knew that before the war, dear.', 'Crack! Next.', 'Nice and brisk now.'], no: ['Where did I put my glasses?', 'I dropped a stitch.', 'Speak up, dear!'], got: 'Into the tin with you.' },
  { name: 'Professor Frostbite', what: 'a very well-read yeti', colour: '#7fd6ff', hi: 'I have prepared a short lecture on losing.', yes: ['Elementary. And chilly.', 'As I wrote in my thesis.', 'Quite correct, as usual.'], no: ['The book must be wrong.', 'A slip on the ice.', 'I demand a recount.'], got: 'Case closed. Tin closed.' },
  { name: 'Big Burnt Barry', what: 'nobody took him out of the oven', colour: '#ff6a4d', hi: 'BARRY SMASH BISCUIT. Barry also quite good at quizzes.', yes: ['BARRY KNOW THAT ONE.', 'STOMP.', 'Barry read a book once.'], no: ['Barry sad.', 'Too many words.', 'Barry not have pockets.'], got: 'CRUNCH.' },
];
/** the one on the start screen turns up a little more often than the rest */
const BARRY = 4;
/** the offers a chaser can choose between: how many times the rush money for a close start, and how much of it for a safe one */
export const DEALS = [{ name: 'Mean', high: 2, low: 0.5 }, { name: 'Tempting', high: 3, low: 0.2 }, { name: 'Outrageous', high: 6, low: -0.5 }];
/** where the questions already asked are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const here = (p?: Player) => !!p && (p.bot || p.online);
const to = (s: State, p: Phase) => { s.phase = p; s.botAt = {}; s.v++; };
const oneByOne = (s: State) => s.settings.pace === 'one';
const running = (s: State) => s.group.filter(r => s.runners[r].st === 'run');
export const team = (s: State) => s.order.filter(r => r !== s.chaser.rid);
/** who carries the baton in the final: those who got home, or everybody when nobody did */
const carriers = (s: State) => { const h = team(s).filter(r => s.runners[r].st === 'home'); return h.length ? h : team(s); };

// ---------- questions ----------
const fits = (s: State, max: number, q: Q) => q.level <= max && (s.settings.level !== 'easy' || q.level === 1) && (s.settings.level !== 'hard' || q.level > 1);
/** the next question no harder than max, unused for as long as possible */
function draw(s: State, max: number): number {
  const m = s.settings.level === 'hard' ? 3 : max;
  let i = s.pool.findIndex(n => fits(s, m, QUESTIONS[n]) && !s.used.includes(QUESTIONS[n].q));
  if (i < 0) { s.used = s.used.slice(-60); i = s.pool.findIndex(n => fits(s, m, QUESTIONS[n]) && !s.used.includes(QUESTIONS[n].q)); }
  const n = s.pool.splice(i, 1)[0]; s.pool.push(n); s.used.push(QUESTIONS[n].q); return n;
}
function ask(n: number, now: number, len: number): Ask {
  const q = QUESTIONS[n], opts = shuffle([q.a, ...q.no]); return { q: n, opts, ok: opts.indexOf(q.a), at: now, until: now + len, picks: {}, sniffed: -1, cut: {}, help: [] };
}
/** one of the two wrong answers */
const wrongOne = (a: Ask) => { const l = [0, 1, 2].filter(i => i !== a.ok); return l[Math.floor(Math.random() * 2)]; };
/** Little helpers get one wrong answer taken away, every time */
function cuts(s: State, a: Ask) { for (const r of s.order) if (s.players[r].easy) a.cut[r] = wrongOne(a); return a; }

// ---------- the lobby ----------
const fresh = () => ({ right: 0, asked: 0, coins: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'getaway', v: 1, players: {}, settings: { chaser: 'player', power: 1, pace: 'all', level: 'mix' }, phase: { k: 'lobby' }, order: [], chaser: { rid: '', face: 0, level: 1, sniffs: 0, pos: 0 }, runners: {}, used: prev ? prev.used : memory.load(), pool: [], rush: {}, rushQs: [], group: [], groups: [], ask: null, deal: 1, shoutUsed: {}, fin: null, botAt: {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh(), keen: false }; }); }
  return s;
}
function seated(s: State, rid: string) {
  const used = everyone(s).filter(p => p.rid !== rid).map(p => p.icon); let i = 0; while (used.includes(i) && i < 7) i++;
  Object.assign(s.players[rid], { icon: i, keen: false, face: -1, easy: false, chased: 0, ...fresh() });
}
function canStart(s: State) {
  const n = everyone(s).length; if (s.settings.chaser === 'player') return n < 2 ? 'Two or more players needed' : '';
  return n < 1 ? 'Somebody has to run' : '';
}
function start(s: State, now: number) {
  const all = everyone(s); all.forEach(p => Object.assign(p, fresh())); s.order = shuffle(all.map(p => p.rid));
  const power = Number(s.settings.power); let c: Player | undefined;
  if (s.settings.chaser === 'player') {
    // a volunteer if there is one, else somebody who hasn't had the job; people before computers
    const keen = all.filter(p => p.keen), people = all.filter(p => !p.bot), from = keen.length ? keen : people.length ? people : all, least = Math.min(...from.map(p => p.chased));
    c = shuffle(from.filter(p => p.chased === least))[0]; c.chased++;
  }
  s.chaser = { rid: c ? c.rid : '', face: c && c.face >= 0 ? c.face : (Math.random() < 0.25 ? BARRY : Math.floor(Math.random() * FACES.length)), level: c && c.bot ? c.level : power, sniffs: 0, pos: 0 };
  s.runners = {}; team(s).forEach(r => { s.runners[r] = { rid: r, base: 0, high: 0, low: 0, pick: '', coins: 0, pos: 0, st: 'wait' }; });
  s.pool = shuffle(QUESTIONS.map((_, i) => i)); s.ask = null; s.fin = null; s.shoutUsed = {}; s.group = []; s.groups = []; s.rush = {}; s.rushQs = [];
  to(s, { k: 'intro', at: now });
}

// ---------- the rush ----------
function startRush(s: State, now: number) {
  // everyone gets the same questions, each in an order of their own, so there is no copying
  s.rushQs = Array.from({ length: 26 }, () => draw(s, 2));
  s.order.forEach(r => { s.rush[r] = { n: 0, hits: 0, ask: null as any, res: null }; nextRush(s, r, now); });
  to(s, { k: 'rush', at: now });
}
function nextRush(s: State, r: string, now: number) {
  const u = s.rush[r], me = s.order.indexOf(r), L = s.rushQs.length, i = u.n % L, step = [1, 3, 5, 7, 9, 11, 15, 17][me % 8]; // steps with no factor in common with 26
  u.ask = cuts(s, ask(s.rushQs[(me * 3 + i * step) % L], now, 0)); u.res = null; u.n++; s.v++;
}
function rushPick(s: State, r: string, i: number, now: number) {
  const u = s.rush[r]; if (!u || u.res || s.phase.k !== 'rush') return; const ok = i === u.ask.ok;
  u.res = { ok, pick: i, at: now }; if (ok) u.hits++; tally(s, r, ok); s.v++;
}
function tally(s: State, r: string, ok: boolean) { const p = s.players[r]; if (p) { p.asked++; if (ok) p.right++; } }
function endRush(s: State, now: number) {
  team(s).forEach(r => { s.runners[r].base = s.rush[r].hits * PRIZE; });
  // the chaser's own rush buys sniffs: each one takes a wrong answer away
  const c = s.chaser; if (c.rid) c.sniffs = Math.min(6, Math.floor(s.rush[c.rid].hits / 2)) + Number(s.settings.power) * 3;
  const t = shuffle(team(s)).sort((a, b) => s.runners[a].base - s.runners[b].base); s.groups = oneByOne(s) ? t.map(r => [r]) : [t];
  to(s, { k: 'rushed', at: now });
}

// ---------- the run ----------
const round = (n: number) => Math.round(n / 500) * 500;
/** what each kind of deal would offer this runner. An empty-handed runner is offered something all the same */
export const offers = (base: number) => DEALS.map(d => ({ high: round(Math.max(base, PRIZE) * d.high), low: round(base * d.low) || (d.low < 0 ? -500 : 0) }));
function nextGroup(s: State, now: number) {
  s.group = s.groups.shift() || []; if (!s.group.length) { startFinal(s, now); return; }
  s.chaser.pos = 0; s.ask = null; s.deal = 1; to(s, { k: 'deal', at: now });
}
function dealt(s: State, i: number, now: number) {
  s.deal = i; for (const r of s.group) { const x = s.runners[r], o = offers(x.base)[i]; x.high = o.high; x.low = o.low; } to(s, { k: 'offer', at: now });
}
function choose(s: State, r: string, p: 'low' | 'mid' | 'high') { const x = s.runners[r]; x.pick = p; x.coins = p === 'mid' ? x.base : x[p]; x.pos = STARTS[p]; s.v++; }
function offered(s: State, now: number) { s.group.forEach(r => { if (!s.runners[r].pick) choose(s, r, 'mid'); s.runners[r].st = 'run'; }); to(s, { k: 'ready', at: now }); }
function nextAsk(s: State, now: number) {
  s.ask = cuts(s, ask(draw(s, s.chaser.pos >= 3 ? 3 : 2), now, T.ask)); to(s, { k: 'ask', at: now });
}
/** the computer keeps an eye on things for a chaser whose phone has gone */
const autoChaser = (s: State, now: number) => { const p = s.players[s.chaser.rid]; return !p || p.bot || (!p.online && now - p.offAt > T.away); };
const CH = '*'; // the chaser's own place among the picks
function lock(s: State, who: string, i: number, now: number) {
  const a = s.ask!; if (who in a.picks || ![0, 1, 2].includes(i)) return; a.picks[who] = i; s.v++;
  // once the chaser is in, or everyone who is running, the rest had better hurry
  const waiting = running(s).filter(r => !(r in a.picks) && here(s.players[r])), hurry = 8 * T.sec;
  if (CH in a.picks && !waiting.length) { settle(s, now); return; }
  if (CH in a.picks || !waiting.length) a.until = Math.min(a.until, now + hurry);
}
function settle(s: State, now: number) {
  const a = s.ask!;
  for (const r of running(s)) { const x = s.runners[r], ok = a.picks[r] === a.ok; tally(s, r, ok); if (ok) x.pos++; }
  const got = a.picks[CH] === a.ok; if (s.chaser.rid && !autoChaser(s, now)) tally(s, s.chaser.rid, got); if (got) s.chaser.pos++;
  for (const r of running(s)) { const x = s.runners[r]; if (x.pos >= HOME) { x.pos = HOME; x.st = 'home'; } else if (x.pos <= s.chaser.pos) { x.pos = s.chaser.pos; x.st = 'caught'; } }
  to(s, { k: 'show', at: now });
}

// ---------- the final ----------
function startFinal(s: State, now: number) {
  const home = team(s).filter(r => s.runners[r].st === 'home'), n = team(s).length, crumbs = !home.length;
  // the head start: a step for each runner home, at most four, whatever the size of the team
  const start = crumbs ? 0 : Math.max(1, Math.min(4, Math.round((home.length * 4) / Math.max(4, n))));
  const pot = crumbs ? n * PRIZE : Math.max(PRIZE, home.reduce((m, r) => m + s.runners[r].coins, 0));
  s.ask = null; s.fin = { goal: start, start, pos: 0, left: T.final, qAt: now, res: null, holder: '', n: 0, push: 0, passed: 0, votes: {}, pushed: false, crumbs, pot, hits: 0 }; to(s, { k: 'finalintro', at: now });
}
function pass(s: State) { const l = carriers(s), on = l.filter(r => here(s.players[r])), from = on.length ? on : l, i = l.indexOf(s.fin!.holder); for (let k = 1; k <= l.length; k++) { const r = l[(i + k + l.length) % l.length]; if (from.includes(r)) { s.fin!.holder = r; return; } } }
function nextFinal(s: State, now: number) {
  const f = s.fin!; f.res = null; f.n++; f.qAt = now; if (s.phase.k === 'relay') pass(s);
  s.ask = cuts(s, ask(draw(s, 2), now, T.baton)); s.botAt = {}; s.v++;
}
function finalPick(s: State, i: number, now: number) {
  const f = s.fin!, relay = s.phase.k === 'relay', ok = i === s.ask!.ok, by = relay ? f.holder : s.chaser.rid;
  if (relay || !autoChaser(s, now)) tally(s, by, ok);
  if (!relay && !ok) { // the clock stops, and the team can push the chaser back
    f.left -= now - (s.phase as { at: number }).at; f.passed = i; f.votes = {}; f.pushed = false; s.ask!.picks = {}; to(s, { k: 'push', at: now }); return;
  }
  f.res = { ok, pick: i, at: now, by }; if (ok) { if (relay) f.goal++; else f.pos++; } s.v++;
}
function pushBack(s: State, now: number) {
  const f = s.fin!, l = Object.keys(f.votes), n = (i: number) => l.filter(r => f.votes[r] === i).length; let best = -1; l.forEach(r => { if (best < 0 || n(f.votes[r]) > n(best)) best = f.votes[r]; });
  f.pushed = best === s.ask!.ok; f.push = best; l.forEach(r => tally(s, r, f.votes[r] === s.ask!.ok));
  if (f.pushed) { if (f.pos > 0) f.pos--; else f.goal++; f.hits++; } to(s, { k: 'pushed', at: now });
}
function finish(s: State, won: boolean, now: number) {
  const f = s.fin!, l = carriers(s); if (won) { const each = Math.floor(f.pot / l.length / 10) * 10; l.forEach(r => { s.players[r].coins = each; }); } else if (s.chaser.rid) s.players[s.chaser.rid].coins = f.pot;
  memory.save(s.used.slice(-260)); s.ask = null; to(s, { k: 'over', at: now, won });
}

// ---------- what a phone may do ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid) || !a || typeof a.k !== 'string') return; const p = s.players[rid], ph = s.phase, chasing = rid === s.chaser.rid, i = a.i, num = i === 0 || i === 1 || i === 2, x = own(s.runners, rid) ? s.runners[rid] : null;
  if (ph.k === 'lobby') {
    if (a.k === 'icon') { const used = everyone(s).map(q => q.icon); let n = p.icon; do n = (n + 1) % ICONS.length; while (used.includes(n) && n !== p.icon); p.icon = n; s.v++; }
    if (a.k === 'easy') { p.easy = a.on === true; s.v++; }
    if (a.k === 'keen') { p.keen = a.on === true; s.v++; }
    if (a.k === 'face' && Number.isInteger(a.f) && a.f >= 0 && a.f < FACES.length) { p.face = a.f; p.keen = true; s.v++; }
    return;
  }
  if (!s.order.includes(rid)) return;
  if (ph.k === 'rush' && a.k === 'pick' && num && a.n === s.rush[rid].n) rushPick(s, rid, i, now);
  else if (ph.k === 'deal' && chasing && a.k === 'deal' && num) dealt(s, i, now);
  else if (ph.k === 'offer' && a.k === 'offer' && x && s.group.includes(rid) && ['low', 'mid', 'high'].includes(a.o)) choose(s, rid, a.o);
  else if (a.k === 'sniff' && chasing && s.ask && (ph.k === 'ask' || (ph.k === 'hunt' && !s.fin!.res)) && s.chaser.sniffs > 0 && s.ask.sniffed < 0 && !(CH in s.ask.picks) && !p.easy) { s.chaser.sniffs--; s.ask.sniffed = wrongOne(s.ask); s.v++; }
  else if (ph.k === 'ask' && s.ask && a.q === s.ask.q) {
    if (a.k === 'pick' && num) { if (chasing) lock(s, CH, i, now); else if (x && x.st === 'run' && s.group.includes(rid)) lock(s, rid, i, now); else if (x && !(rid in s.ask.picks)) { s.ask.picks[rid] = i; s.v++; } }
    if (a.k === 'shout' && x && x.st === 'run' && canShout(s, rid)) { s.shoutUsed[rid] = true; s.ask.help.push(rid); s.v++; }
  }
  else if (ph.k === 'relay' && s.ask && !s.fin!.res && s.fin!.holder === rid && a.q === s.ask.q) { if (a.k === 'pass') { nextFinal(s, now); } else if (a.k === 'pick' && num) finalPick(s, i, now); }
  else if (ph.k === 'hunt' && s.ask && !s.fin!.res && chasing && a.q === s.ask.q) { if (a.k === 'pass') finalPick(s, -1, now); else if (a.k === 'pick' && num) finalPick(s, i, now); }
  else if (ph.k === 'push' && x && a.k === 'pick' && num && i !== s.fin!.passed && a.q === s.ask!.q) { s.fin!.votes[rid] = i; s.v++; }
}
/** one shout for help per run, when there are teammates watching who can answer it */
const canShout = (s: State, r: string) => !s.shoutUsed[r] && s.group.length === 1 && !(r in s.ask!.picks) && team(s).some(q => q !== r && here(s.players[q]));

// ---------- the computer players ----------
/** when this one will have made up its mind (chosen once per question), and true once that time has come */
function ready(s: State, key: string, now: number, from: number, to: number) { if (!(key in s.botAt)) s.botAt[key] = now + (from + Math.random() * (to - from)) * T.sec; if (now < s.botAt[key]) return false; delete s.botAt[key]; return true; }
/** how often they know it: by skill, less for hard ones. 3 levels, then the computer chaser's three strengths */
const KNOWS = [0.5, 0.7, 0.87], CHASES = [0.6, 0.76, 0.86];
function guess(s: State, skill: number, not = -1) { const a = s.ask!; return think(a, skill, not); }
function think(a: Ask, skill: number, not = -1) {
  const p = skill + (QUESTIONS[a.q].level === 1 ? 0.07 : QUESTIONS[a.q].level === 3 ? -0.12 : 0); if (Math.random() < p) return a.ok;
  const l = [0, 1, 2].filter(i => i !== not && i !== a.ok); return l[Math.floor(Math.random() * l.length)];
}
function bots(s: State, now: number) {
  const ph = s.phase, B = s.order.map(r => s.players[r]).filter(p => p.bot), auto = autoChaser(s, now), skill = CHASES[s.players[s.chaser.rid] && !s.players[s.chaser.rid].bot ? 1 : s.chaser.level];
  switch (ph.k) {
    case 'rush': for (const p of B) if (!s.rush[p.rid].res && ready(s, p.rid, now, 3.2, 6.4 - p.level)) rushPick(s, p.rid, think(s.rush[p.rid].ask, p.rid === s.chaser.rid ? skill : KNOWS[p.level]), now); break;
    case 'deal': if (auto && ready(s, 'c', now, 2.5, 4)) dealt(s, Math.floor(Math.random() * 3), now); break;
    case 'offer': for (const p of B) if (s.group.includes(p.rid) && !s.runners[p.rid].pick && ready(s, p.rid, now, 1.5, 6)) { const d = Math.random() + p.level * 0.12; choose(s, p.rid, d < 0.25 ? 'low' : d < 0.85 ? 'mid' : 'high'); } break;
    case 'ask': {
      const a = s.ask!; for (const p of B) if (p.rid !== s.chaser.rid && !(p.rid in a.picks) && s.phase === ph && ready(s, p.rid, now, 3, 9 - p.level)) { const i = think(a, KNOWS[p.level]); if (running(s).includes(p.rid)) lock(s, p.rid, i, now); else { a.picks[p.rid] = i; s.v++; } }
      if (s.phase === ph && auto && !(CH in a.picks) && ready(s, 'c', now, 4, 9)) lock(s, CH, guess(s, skill), now); break;
    }
    case 'relay': { const p = s.players[s.fin!.holder]; if (p && p.bot && !s.fin!.res && ready(s, p.rid, now, 2.6, 4.8 - p.level * 0.4)) finalPick(s, guess(s, KNOWS[p.level]), now); break; }
    case 'hunt': if (auto && !s.fin!.res && ready(s, 'c', now, 2.4, 4.2)) finalPick(s, guess(s, skill), now); break;
    case 'push': for (const p of B) if (p.rid !== s.chaser.rid && !(p.rid in s.fin!.votes) && ready(s, p.rid, now, 2, 5.5)) { s.fin!.votes[p.rid] = think(s.ask!, KNOWS[p.level], s.fin!.passed); s.v++; } break;
  }
}

// ---------- time ----------
export function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  if (ph.k === 'ask') return s.ask!.until; if (ph.k === 'relay' || ph.k === 'hunt') return ph.at + s.fin!.left; return ph.at + T[ph.k];
}
function advance(s: State, now: number): boolean {
  const before = s.v; if (s.phase.k === 'lobby' || s.phase.k === 'over') return false;
  bots(s, now); const ph = s.phase, end = deadline(s);
  if (ph.k === 'rush') { for (const r of s.order) { const u = s.rush[r]; if (u.res && now - u.res.at >= (u.res.ok ? T.hit : T.miss) && now < end) nextRush(s, r, now); } }
  if (ph.k === 'offer' && s.group.every(r => s.runners[r].pick || !here(s.players[r])) && now - ph.at > 1500) { offered(s, now); return true; }
  if (ph.k === 'relay' || ph.k === 'hunt') {
    const f = s.fin!;
    if (ph.k === 'hunt' && f.pos >= f.goal) { if (!f.res || now - f.res.at >= T.hit) finish(s, false, now); return s.v !== before; }
    if (now >= end) { if (ph.k === 'relay') { f.left = T.final; f.res = null; s.ask = null; to(s, { k: 'swap', at: now }); } else finish(s, true, now); return true; }
    if (f.res) { if (now - f.res.at >= (f.res.ok ? T.hit : T.slip)) nextFinal(s, now); }
    else if (ph.k === 'relay' && (now >= s.ask!.until || (!here(s.players[f.holder]) && carriers(s).some(r => here(s.players[r]))))) nextFinal(s, now);
    else if (ph.k === 'hunt' && now >= s.ask!.until) finalPick(s, -1, now);
    return s.v !== before;
  }
  if (ph.k === 'push' && team(s).every(r => r in s.fin!.votes || !here(s.players[r])) && now - ph.at > 1200) { pushBack(s, now); return true; }
  if (now < end) return s.v !== before;
  switch (ph.k) {
    case 'intro': startRush(s, now); break;
    case 'rush': endRush(s, now); break;
    case 'rushed': case 'ran': nextGroup(s, now); break;
    case 'deal': dealt(s, 1, now); break;
    case 'offer': offered(s, now); break;
    case 'ready': nextAsk(s, now); break;
    case 'ask': settle(s, now); break;
    case 'show': if (running(s).length) nextAsk(s, now); else { s.ask = null; to(s, { k: 'ran', at: now }); } break;
    case 'finalintro': to(s, { k: 'relay', at: now }); nextFinal(s, now); break;
    case 'swap': to(s, { k: 'hunt', at: now }); nextFinal(s, now); break;
    case 'push': pushBack(s, now); break;
    case 'pushed': to(s, { k: 'hunt', at: now }); nextFinal(s, now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', a = s.ask, f = s.fin, all = lob ? everyone(s) : s.order.map(r => s.players[r]), c = s.players[s.chaser.rid];
  const open = !!a && (ph.k === 'show' || ph.k === 'pushed' || ((ph.k === 'relay' || ph.k === 'hunt') && !!f && !!f.res)), show = ph.k === 'show';
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null, chasing = !lob && !!me && rid === s.chaser.rid;
  const out: View = {
    game: 'getaway', v: s.v, settings: s.settings, phase: ph, until: deadline(s), order: s.order, group: s.group, runNo: Math.max(0, (oneByOne(s) ? team(s).length : 1) - s.groups.length), runs: oneByOne(s) ? team(s).length : 1,
    players: all.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, keen: p.keen, easy: p.easy, right: p.right, asked: p.asked, coins: p.coins })),
    chaser: { rid: s.chaser.rid, name: c ? c.name : 'the computer', face: s.chaser.face, pos: s.chaser.pos }, runners: lob ? [] : team(s).map(r => ({ ...s.runners[r] })),
    rush: {}, ask: null, fin: null,
  };
  if (!lob) for (const r of s.order) if (s.rush[r]) out.rush[r] = s.rush[r].hits;
  if (a) out.ask = { q: QUESTIONS[a.q].q, opts: a.opts, cat: QUESTIONS[a.q].cat, at: a.at, until: a.until, locked: ph.k === 'push' ? Object.keys(f!.votes) : Object.keys(a.picks), ok: open ? a.ok : -1, picks: show ? a.picks : ph.k === 'pushed' ? f!.votes : {} };
  if (f) { const { votes, ...rest } = f; out.fin = { ...rest, voted: Object.keys(votes).length, ends: ph.k === 'relay' || ph.k === 'hunt' ? ph.at + f.left : 0 }; }
  if (me && !lob && s.order.includes(rid!)) {
    const u = ph.k === 'rush' ? s.rush[rid!] : null, live = !!a && (ph.k === 'ask' || ph.k === 'relay' || ph.k === 'hunt' || ph.k === 'push'), src = u ? u.ask : a;
    const helped = ph.k === 'ask' && a!.help.includes(rid!);
    out.you = {
      rid: rid!, chasing, picked: u ? (u.res ? u.res.pick : -1) : a ? (chasing ? a.picks[CH] : a.picks[rid!]) ?? -1 : -1,
      rush: u ? { q: QUESTIONS[u.ask.q].q, opts: u.ask.opts, n: u.n, res: u.res ? { ok: u.res.ok, pick: u.res.pick, right: u.ask.ok } : null } : null,
      cut: src && (u || live) ? (chasing && a && a.sniffed >= 0 && !u ? a.sniffed : src.cut[rid!] ?? -1) : -1, sniffs: chasing ? s.chaser.sniffs : 0,
      canShout: ph.k === 'ask' && !chasing && s.runners[rid!].st === 'run' && s.group.includes(rid!) && canShout(s, rid!),
      help: helped ? [0, 1, 2].map(i => team(s).filter(r => r !== rid && a!.picks[r] === i).length) : null, vote: f && own(f.votes, rid!) ? f.votes[rid!] : -1,
      deals: chasing && ph.k === 'deal' ? s.group.map(r => offers(s.runners[r].base)) : [],
    };
    // in a push, a helper's missing answer could be the only wrong one left, which would give it away
    if (ph.k === 'push') out.you.cut = -1;
  }
  return out;
}
export const ASK_ID = (v: View) => (v.ask ? QUESTIONS.findIndex(q => q.q === v.ask!.q) : -1);

export const RULES: GameRules<State, View> = {
  id: 'getaway', dir: 'getaway/', title: 'Gingerbread Getaway', tagline: 'Run, run, as fast as you can. The chaser knows a lot of things.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Ginger Snap', 'Crumbs', 'Icing Izzy', 'Dunk', 'Sir Bakesalot', 'Nutmeg', 'Bicky', 'Sugar Plum'],
  settings: [
    { key: 'chaser', label: 'The chaser is', opts: [{ name: 'One of you', v: 'player' }, { name: 'The computer', v: 'cpu' }] },
    { key: 'power', label: 'Chaser strength', opts: [{ name: 'Gentle', v: 0 }, { name: 'Fair', v: 1 }, { name: 'Fierce', v: 2 }] },
    { key: 'pace', label: 'Runners go', opts: [{ name: 'All together', v: 'all' }, { name: 'One at a time', v: 'one' }] },
    { key: 'level', label: 'Questions', opts: [{ name: 'Easy', v: 'easy' }, { name: 'Family mix', v: 'mix' }, { name: 'Harder', v: 'hard' }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  // a saved game: every clock starts again from now
  wake: (s, now) => {
    if (!('at' in s.phase)) return; const gone = now - (s.phase as { at: number }).at; (s.phase as { at: number }).at = now; s.botAt = {};
    if (s.ask) { s.ask.until = now + (s.phase.k === 'ask' ? T.ask : T.baton); s.ask.at = now; } if (s.fin) { s.fin.qAt = now; if (s.fin.res) s.fin.res.at = now; } if (gone < 0) s.v++;
    for (const r in s.rush) if (s.rush[r].res) s.rush[r].res!.at = now;
  },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
