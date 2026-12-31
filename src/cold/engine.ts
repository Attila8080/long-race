// Cold Hearts: the rules. A game of hidden traitors for 2 to 10 people, in the spirit of the TV show The Traitors. No DOM.
// A castle is snowed in. A few guests have a heart of ice, and only they know who. By day everybody earns gold for the pot. At night the TV shows
// who is sleeping in which room; one Cold Heart creeps out and freezes somebody. Only the people who share a room know if a bed was empty,
// and they can lie about it. Then the round table: talk, vote, and one guest goes out into the snow and shows their heart.
// Nobody is ever out of it: the frozen and the banished are snowmen, who listen at doors at night and share one vote.
// With four left it ends at the fire, where hearts are no longer shown. If a Cold Heart is still there at the end, the cold take all the gold.
// Secrets: hearts, what happened at night, who has the lantern or the hot water bottle, votes until they are turned over.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { addBot } from '../party/seats';
import * as brain from './brain';
import { leadOf, lasts } from './lines';
import { fakes, holds, puzzle, type Clue } from './jobs';

export type Out = '' | 'frozen' | 'banished';
export type Job = 'hunt' | 'vault' | 'ice';
export interface Player extends Seat { icon: number; cold: boolean; /** the night they were tempted over, or 0 */ turned: number; out: Out; pocket: number; hunches: number; purse: number; last: number }
export type Kind = 'intro' | 'heart' | 'jobintro' | 'job' | 'share' | 'crack' | 'carry' | 'jobshow' | 'bed' | 'night' | 'whisper' | 'dawn' | 'say' | 'told' | 'fireintro' | 'talk' | 'vote' | 'votes' | 'tie' | 'out' | 'fire' | 'fireshow' | 'over';
export type Phase = { k: 'lobby' } | { k: Kind; at: number };
export interface Say { by: string; about: string; empty: boolean }
/** something said later than the morning's stories: what a lantern saw, or an offer in the night */
export interface Claim { by: string; about: string; kind: 'lantern' | 'offer'; out: boolean }
export interface Night {
  n: number; rooms: { room: number; who: string[] }[]; says: Say[]; claims: Claim[];
  /** no candles, because a job was spoiled: nobody saw whose bed was empty */ dark: boolean; frozen: string; /** where the snowmen listened, and whether that door creaked */ heard: { room: number; creak: boolean } | null;
}
/** what really happened: never in a view */
export interface Truth { n: number; by: string; to: string; left: boolean; offer: boolean; yes: boolean; saved: boolean }
/** something nobody noticed, told at the end */
export interface Fact { h: string; t: string }
export interface Card { by: string; to: string }
export interface Ban { who: string; day: number; votes: Card[]; /** at the fire nobody is told */ heart: '' | 'warm' | 'cold' }
export type ChatKind = 'accuse' | 'trust' | 'ask' | 'answer' | 'claim' | 'say';
export interface Chat { id: number; by: string; k: ChatKind; about: string; t: string; night: number }
interface Plan { r: string; by: string; offer: boolean; ok: string[] }
export interface Try { code: number[]; right: number }
/** what everybody saw of a day's job, kept as evidence. wrong: whose clues were false, known only if the vault opened */
export interface Trial { day: number; k: 'vault' | 'ice'; posts: { by: string; c: Clue }[]; key: string; tried: Try[]; open: boolean; code: number[]; wrong: string[]; crew: string[]; lost: number; noms: Record<string, string[]> }
export interface JobState {
  k: Job; got: Record<string, number>; made: number; pot: number; last: boolean; spoiled: boolean;
  /** the hunt */ boxes: string[]; opened: { by: string; at: number }[]; found: Record<string, number>; share: Record<string, number>;
  /** the vault: what each phone was given first and what it could say instead, who has said what, and who turns the dials */
  code: number[]; clues: Record<string, Clue[]>; sent: Record<string, number>; key: string; dials: number[]; tried: Try[]; doubts: Record<string, string>; open: boolean;
  /** the ice */ size: number; noms: Record<string, string[]>; crew: string[]; carry: Record<string, boolean>; bets: Record<string, boolean>; lost: number;
}
export interface State extends PartyState {
  game: 'cold'; players: Record<string, Player>; phase: Phase; order: string[]; colds: number; day: number; pot: number; jobs: Job[]; job: JobState | null;
  nights: Night[]; truth: Truth[]; plan: Plan | null; picks: Record<string, string>; bottle: string; lantern: string; beams: { by: string; n: number; r: string; out: boolean }[]; offers: { to: string; by: string; n: number; yes: boolean }[]; reply: string; tempted: boolean;
  bans: Ban[]; votes: Record<string, string>; cards: Card[]; shown: number; tied: string[]; spin: boolean; final: boolean; fire: Record<string, boolean>; rounds: number;
  chat: Chat[]; said: number; ready: string[]; spoke: Record<string, number>; winner: '' | 'warm' | 'cold'; why: '' | 'caught' | 'outnumbered' | 'fire'; gains: Record<string, { share: number; pocket: number; hunch: number }>; /** every hunch, in secret until the end */ hunted: { n: number; by: string; r: string }[]; facts: Fact[]; trials: Trial[]; /** who has held the key */ keys: string[]; dark: boolean; /** false clues and dropped sacks, in secret until the end */ sly: { day: number; by: string; k: 'vault' | 'ice' }[];
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; hue: number; out: Out; /** shown to everybody, or '' */ heart: '' | 'warm' | 'cold'; purse: number }
export interface View {
  game: 'cold'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; players: PubPlayer[]; colds: number; /** cold hearts that everybody knows are still about, not counting anyone tempted since */ left: number; day: number; pot: number; final: boolean; rounds: number;
  job: null | { k: Job; last: boolean; opened: string[]; got: Record<string, number>; of: number; pot: number; kept: number; bottle: boolean; lantern: boolean; spoiled: boolean;
    posts: { by: string; c: Clue }[]; key: string; dials: number[]; tried: Try[]; tries: number; doubts: Record<string, string>; open: boolean; wrong: string[]; size: number; noms: Record<string, string[]>; crew: string[]; lost: number };
  trials: Trial[];
  nights: Night[]; bans: Ban[]; waiting: number; cards: Card[]; of: number; tied: string[]; spin: boolean; chat: Chat[]; temptable: boolean; ready: string[]; fires: { end: number; again: number } | null;
  winner: '' | 'warm' | 'cold'; why: State['why']; truth: Truth[]; gains: State['gains']; hearts: Record<string, 'warm' | 'cold'>; facts: Fact[];
  /** only on that player's own phone */
  you?: {
    rid: string; cold: boolean; turned: number; mates: string[]; saw: { n: number; r: string; empty: boolean }[]; beams: { n: number; r: string; out: boolean }[]; offers: { n: number; by: string; yes: boolean }[]; bottle: boolean; lantern: boolean; saved: number[];
    pick: string; can: string[]; plan: Plan | null; tempt: boolean; asked: string; reply: string; says: Say[]; vote: string; /** who they suspected last night, when nobody was looking */ hunch: string; fire: '' | 'end' | 'again'; ok: boolean; hunches: number; pocket: number;
    job: null | { opens: number; found: number; box: Record<number, string>; share: number; /** the first is the one they were given */ clues: Clue[]; sent: number; carry: '' | 'yes' | 'no'; bet: '' | 'yes' | 'no' }; /** the days on which I dropped a sack */ drops: number[];
  };
}

export const T = { sec: 1000, intro: 9000, heart: 30000, jobintro: 7000, job: 40000, noms: 60000, crack: 90000, carry: 22000, share: 16000, jobshow: 8500, bed: 8000, night: 38000, nightmin: 9000, whisper: 16000, whispermin: 7000, dawn: 9500, say: 30000, told: 3200, tell: 1300, fireintro: 8500, talk: 90000, talklate: 45000, talkmin: 6000, vote: 30000, card: 1500, held: 2400, tie: 5500, out: 10500, fire: 25000, fireshow: 6500, away: 4000, bot: 1000 };
export const ROOMS = ['Library', 'Tower', 'Blue Room', 'Attic', 'Rose Room', 'Cellar'], LEVELS = ['Trusting', 'Shrewd', 'Ruthless'], ICONS = 12, FULL = 10, LEAST = 6, FIRE = 4, OPENS = 4, BOXES = 24, TRIES = 2, SACK = 50;
/** beds, by how many are left. Somebody always sleeps alone */
export const BEDS: Record<number, number[]> = { 10: [3, 2, 2, 2, 1], 9: [2, 2, 2, 1, 1, 1], 8: [2, 2, 1, 1, 1, 1], 7: [2, 2, 2, 1], 6: [2, 2, 1, 1], 5: [2, 2, 1] };
export const coldsFor = (n: number) => (n >= 10 ? 3 : 2);

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1 */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const here = (p: Player) => p.bot || p.online;
export const alive = (s: State) => table(s).filter(p => !p.out);
const ghosts = (s: State) => table(s).filter(p => p.out);
const coldOnes = (s: State) => alive(s).filter(p => p.cold);
const night = (s: State) => s.nights[s.nights.length - 1];
const roomOf = (n: Night, r: string) => n.rooms.find(x => x.who.includes(r));
function to(s: State, k: Kind, now: number) { s.phase = { k, at: now }; s.v++; }
const name = (s: State, r: string) => s.players[r].name;

// ---------- the lobby ----------
const fresh = () => ({ cold: false, turned: 0, out: '' as Out, pocket: 0, hunches: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'cold', v: 1, players: {}, settings: { guests: 8, talk: 'normal', tempt: true, voice: true }, phase: { k: 'lobby' }, order: [], colds: 0, day: 0, pot: 0, jobs: [], job: null, nights: [], truth: [], plan: null, picks: {}, bottle: '', lantern: '', beams: [], offers: [], reply: '', tempted: false, bans: [], votes: {}, cards: [], shown: 0, tied: [], spin: false, final: false, fire: {}, rounds: 0, chat: [], said: 0, ready: [], spoke: {}, winner: '', why: '', gains: {}, hunted: [], facts: [], trials: [], keys: [], dark: false, sly: [] };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS; i++) if (!used.includes((from + i) % ICONS)) return (from + i) % ICONS; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, Math.floor(dice(rid) * ICONS), rid), purse: 0, last: 0, ...fresh() }); }
/** how many will sit down: the people, and as many computers as the setting asks for */
export const guests = (s: State) => Math.max(everyone(s).length, +s.settings.guests);
function canStart(s: State): string { const n = guests(s); return n < LEAST ? `${LEAST - n} more ${LEAST - n > 1 ? 'guests' : 'guest'} needed, or let computers fill up` : ''; }
function start(s: State, now: number) {
  while (everyone(s).length < Math.min(FULL, +s.settings.guests)) addBot(RULES, s);
  const all = everyone(s); all.forEach(p => Object.assign(p, fresh())); s.order = shuffle(all.map(p => p.rid)); s.colds = coldsFor(all.length);
  // drawn from a hat, in which each person's name goes in more often when most of the guests are computers. So with two people it may be either, both or neither
  const folk = all.filter(p => !p.bot).length, w = folk && folk < all.length ? 1 + 0.9 * (1 - folk / all.length) : 1; const hat = all.map(p => ({ p, w: p.bot ? 1 : w }));
  for (let i = 0; i < s.colds; i++) { let x = Math.random() * hat.reduce((n, h) => n + h.w, 0), j = 0; while (j < hat.length - 1 && (x -= hat[j].w) > 0) j++; hat.splice(j, 1)[0].p.cold = true; }
  s.day = 0; s.pot = 0; s.nights = []; s.truth = []; s.bans = []; s.chat = []; s.beams = []; s.offers = []; s.tempted = false; s.final = false; s.rounds = 0; s.winner = ''; s.why = ''; s.gains = {}; s.hunted = []; s.facts = []; s.trials = []; s.keys = []; s.dark = false; s.sly = []; s.bottle = s.lantern = ''; s.ready = [];
  { const [a, b] = shuffle(['vault', 'ice'] as Job[]); s.jobs = [a, b, 'hunt']; } to(s, 'intro', now);
}

// ---------- the day's job ----------
function openJob(s: State, now: number) {
  const k = s.jobs[s.day % s.jobs.length], last = alive(s).length <= FIRE; s.day++; s.bottle = s.lantern = '';
  const up = alive(s), j: JobState = { k, got: {}, made: 0, pot: 0, last, spoiled: false, boxes: [], opened: [], found: {}, share: {}, code: [], clues: {}, sent: {}, key: '', dials: [], tried: [], doubts: {}, open: false, size: up.length > 5 ? 3 : 2, noms: {}, crew: [], carry: {}, bets: {}, lost: 0 };
  if (k === 'hunt') { const b = ['60', '40', '40', '40', '20', '20', '20', '20', '20', '20']; if (!last) b.push('bottle', 'lantern'); while (b.length < BOXES) b.push(b.length % 3 ? 'coal' : ''); j.boxes = shuffle(b); j.opened = j.boxes.map(() => ({ by: '', at: 0 })); }
  if (k === 'vault') {
    const z = puzzle(up.length); j.code = z.code; up.forEach((p, i) => { j.clues[p.rid] = [z.clues[i], ...fakes(z.clues[i], z.code)]; }); do j.dials = shuffle([0, 1, 2, 3]); while (z.code.every((x, i) => j.dials[i] === x)); handKey(s, j);
  }
  s.job = j; to(s, 'jobintro', now);
}
/** a person if there is one, and somebody who hasn't had it before if possible */
function handKey(s: State, j: JobState) { const had = (r: string) => s.keys.filter(x => x === r).length, l = shuffle(alive(s).filter(p => here(p) && p.rid !== j.key)).sort((a, b) => +a.bot - +b.bot || had(a.rid) - had(b.rid)); if (l.length) { j.key = l[0].rid; s.keys.push(j.key); } }
/** the clues are read out: anybody who chose nothing passes on what they were given */
function readOut(s: State, now: number) { const j = s.job!; Object.keys(j.clues).forEach(r => { if (!own(j.sent, r)) j.sent[r] = 0; else if (j.sent[r]) s.sly.push({ day: s.day, by: r, k: 'vault' }); }); to(s, 'crack', now); }
const posts = (j: JobState) => Object.keys(j.clues).filter(by => own(j.sent, by)).map(by => ({ by, c: j.clues[by][j.sent[by]] }));
/** the ones with most behind them cross the ice */
function setOff(s: State, now: number) { const j = s.job!, count: Record<string, number> = {}; Object.keys(j.noms).forEach(r => j.noms[r].forEach(x => { count[x] = (count[x] || 0) + 1; })); j.crew = shuffle(alive(s).map(p => p.rid)).sort((a, b) => (count[b] || 0) - (count[a] || 0)).slice(0, j.size); to(s, 'carry', now); }
const same = (a: number[], b: number[]) => a.every((x, i) => x === b[i]);
function turnKey(s: State, now: number, last = false) { const j = s.job!, right = j.dials.filter((x, i) => x === j.code[i]).length; j.tried.push({ code: j.dials.slice(), right }); s.v++; if (right === 4 || last || j.tried.length >= TRIES) { j.open = right === 4; closeJob(s, now); } }
/** gold for a job. The hunt pays what is found */
const PAY = 300;
function closeJob(s: State, now: number) {
  const j = s.job!, on = alive(s);
  if (j.k === 'hunt') { if (s.phase.k === 'job') { j.made = on.reduce((n, p) => n + (j.found[p.rid] || 0), 0); on.filter(p => !own(j.found, p.rid)).forEach(p => { j.share[p.rid] = 0; }); if (j.made) { to(s, 'share', now); return; } }
    on.forEach(p => { const f = j.found[p.rid] || 0, keep = [0, 0.5, 1][j.share[p.rid] || 0] * f; p.pocket += keep; j.pot += f - keep; }); }
  else {
    const t: Trial = { day: s.day, k: j.k, posts: [], key: '', tried: [], open: false, code: [], wrong: [], crew: [], lost: 0, noms: {} };
    if (j.k === 'vault') { t.posts = posts(j); t.key = j.key; t.tried = j.tried; t.open = j.open; if (j.open) { t.code = j.code; t.wrong = t.posts.filter(x => !holds(x.c, j.code)).map(x => x.by); } j.spoiled = !j.open; j.pot = j.open ? (j.tried.length > 1 ? PAY - 100 : PAY) : 0; }
    else { j.crew.forEach(r => { if (j.carry[r] === false) { j.lost++; s.players[r].pocket += SACK; s.sly.push({ day: s.day, by: r, k: 'ice' }); } }); t.crew = j.crew; t.lost = j.lost; t.noms = j.noms; j.spoiled = j.lost > 0; j.pot = Math.round((PAY * (j.size - j.lost)) / j.size); Object.keys(j.bets).forEach(r => { if (j.bets[r] === !j.lost) s.players[r].pocket += 10; }); }
    s.trials.push(t); s.dark = j.spoiled && !j.last;
    // a job well done turns up something useful. Everybody knows that it was found, and nobody knows by whom
    if (!j.last && !j.spoiled) { const l = shuffle(on)[0]; if (Math.random() < 0.5) s.lantern = l.rid; else s.bottle = l.rid; }
  }
  s.pot += j.pot; to(s, 'jobshow', now);
}

// ---------- the night ----------
function openBeds(s: State, now: number) {
  const l = shuffle(alive(s).map(p => p.rid)), sizes = BEDS[l.length] || [l.length], rooms = shuffle(ROOMS.map((_, i) => i)).slice(0, sizes.length); let i = 0;
  s.nights.push({ n: s.nights.length + 1, rooms: sizes.map((n, k) => ({ room: rooms[k], who: l.slice(i, (i += n)) })).sort((a, b) => a.room - b.room), says: [], claims: [], dark: s.dark, frozen: '', heard: null });
  s.dark = false; s.plan = null; s.picks = {}; s.reply = ''; to(s, 'bed', now);
}
/** the last Cold Heart may ask somebody to join them instead, once a game */
const mayTempt = (s: State) => !!s.settings.tempt && !s.tempted && s.colds > 1 && coldOnes(s).length === 1 && alive(s).length > FIRE;
function closeNight(s: State, now: number) {
  const n = night(s), p = s.plan, w = p && s.players[p.by], v = p && s.players[p.r];
  if (p && w && v && !w.out && w.cold && !v.out && !v.cold) {
    const left = roomOf(n, p.by) !== roomOf(n, p.r), offer = p.offer && mayTempt(s); s.truth.push({ n: n.n, by: p.by, to: p.r, left, offer, yes: false, saved: !offer && s.bottle === p.r });
    if (offer) { s.tempted = true; s.offers.push({ to: p.r, by: p.by, n: n.n, yes: false }); settle(s); s.reply = ''; to(s, 'whisper', now); return; }
    if (s.bottle !== p.r) { v.out = 'frozen'; n.frozen = p.r; }
  } else s.truth.push({ n: n.n, by: '', to: '', left: false, offer: false, yes: false, saved: false });
  settle(s); dawn(s, now);
}
/** what the lantern showed, what the snowmen heard, and whose hunch was right */
function settle(s: State) {
  const n = night(s), t = s.truth[s.truth.length - 1], g = ghosts(s).filter(p => p.rid !== n.frozen);
  alive(s).concat(n.frozen ? [s.players[n.frozen]] : []).forEach(p => { const r = s.picks[p.rid]; if (p.cold || !own(s.players, r)) return; s.hunted.push({ n: n.n, by: p.rid, r }); if (s.lantern === p.rid) s.beams.push({ by: p.rid, n: n.n, r, out: t.by === r && t.left }); else if (s.players[r].cold) p.hunches++; });
  if (g.length) { const count: Record<string, number> = {}; g.forEach(p => { const x = s.picks[p.rid]; if (x) count[x] = (count[x] || 0) + 1; }); const l = Object.keys(count).sort((a, b) => count[b] - count[a]); if (l.length) { const room = +l[0].slice(4), doors = t.left ? [roomOf(n, t.by)!.room, roomOf(n, t.to)!.room] : []; n.heard = { room, creak: doors.includes(room) }; } }
}
function closeWhisper(s: State, now: number) {
  const o = s.offers[s.offers.length - 1], p = s.players[o.to]; o.yes = s.reply === 'yes'; if (o.yes) { p.cold = true; p.turned = o.n; s.truth[s.truth.length - 1].yes = true; } dawn(s, now);
}
function dawn(s: State, now: number) { s.bottle = s.lantern = ''; to(s, 'dawn', now); }
/** who somebody shared a room with last night, and can be asked about this morning */
export function mates(n: Night, r: string) { const x = roomOf(n, r); return x ? x.who.filter(q => q !== r && q !== n.frozen) : []; }
const outnumbered = (s: State) => { const c = coldOnes(s).length, w = alive(s).length - c; return c > 0 && c >= w; };
function afterDawn(s: State, now: number) {
  if (outnumbered(s)) { finish(s, 'cold', 'outnumbered', now); return; }
  if (!night(s).dark && alive(s).some(p => mates(night(s), p.rid).length)) to(s, 'say', now); else openTalk(s, now);
}
function closeSay(s: State, now: number) {
  // nobody gets away with saying nothing: silence counts as "they were in bed"
  const n = night(s); alive(s).forEach(p => mates(n, p.rid).forEach(r => { if (!n.says.some(x => x.by === p.rid && x.about === r)) n.says.push({ by: p.rid, about: r, empty: false }); }));
  n.says.sort((a, b) => s.order.indexOf(a.by) - s.order.indexOf(b.by)); to(s, 'told', now);
}

// ---------- the round table ----------
function openTalk(s: State, now: number) { if (!s.final && alive(s).length <= FIRE) { s.final = true; to(s, 'fireintro', now); return; } s.ready = []; s.spoke = { heard: s.said, from: s.said }; s.votes = {}; s.tied = []; s.spin = false; to(s, 'talk', now); }
function openVote(s: State, now: number) { s.votes = {}; to(s, 'vote', now); }
const mayVoteFor = (s: State, by: Player) => alive(s).filter(p => p.rid !== by.rid && (!s.tied.length || s.tied.includes(p.rid))).map(p => p.rid);
function closeVote(s: State, now: number) {
  const cards: Card[] = shuffle(alive(s).filter(p => own(s.votes, p.rid)).map(p => ({ by: p.rid, to: s.votes[p.rid] })));
  // the snowmen have one vote between them, and none at the fire
  if (!s.final) { const count: Record<string, number> = {}; ghosts(s).forEach(p => { const x = s.votes[p.rid]; if (x) count[x] = (count[x] || 0) + 1; }); const l = Object.keys(count).sort((a, b) => count[b] - count[a]); if (l.length) cards.push({ by: 'snow', to: l[0] }); }
  s.cards = cards; s.shown = 0; to(s, 'votes', now);
}
function countVotes(s: State, now: number) {
  const count: Record<string, number> = {}; s.cards.forEach(c => { count[c.to] = (count[c.to] || 0) + 1; }); const top = Math.max(0, ...Object.keys(count).map(k => count[k])); let l = Object.keys(count).filter(k => count[k] === top);
  if (!l.length) l = alive(s).map(p => p.rid);
  if (l.length === 1) { banish(s, l[0], now); return; }
  // a tie: once more between those. If that ties as well, the snow globe decides
  if (!s.tied.length && l.length < alive(s).length) { s.tied = l; s.spin = false; } else { s.tied = l; s.spin = true; } to(s, 'tie', now);
}
function banish(s: State, r: string, now: number) {
  const p = s.players[r]; p.out = 'banished'; s.bans.push({ who: r, day: s.day, votes: s.cards.slice(), heart: s.final ? '' : p.cold ? 'cold' : 'warm' }); s.tied = []; if (s.final) s.rounds++; to(s, 'out', now);
}
function afterOut(s: State, now: number) {
  if (s.final) { if (alive(s).length <= 2) finish(s, coldOnes(s).length ? 'cold' : 'warm', 'fire', now); else { s.fire = {}; to(s, 'fire', now); } return; }
  if (!coldOnes(s).length) finish(s, 'warm', 'caught', now); else if (outnumbered(s)) finish(s, 'cold', 'outnumbered', now); else openJob(s, now);
}
function finish(s: State, winner: 'warm' | 'cold', why: State['why'], now: number) {
  s.winner = winner; s.why = why; const won = table(s).filter(p => p.cold === (winner === 'cold')), parts = won.reduce((n, p) => n + (p.out ? 1 : 2), 0);
  // whoever is still in the castle gets a whole share, and their fallen friends half of one
  s.gains = {}; table(s).forEach(p => { const share = won.includes(p) ? Math.round((s.pot * (p.out ? 1 : 2)) / parts / 5) * 5 : 0, g = { share, pocket: p.pocket, hunch: p.hunches * 10 }; s.gains[p.rid] = g; p.last = g.share + g.pocket + g.hunch; p.purse += p.last; }); s.facts = facts(s); to(s, 'over', now);
}
/** What the psychology of the table came to. A hunch is made alone and a vote in front of everybody, so the two together show who went along with the crowd */
function facts(s: State): Fact[] {
  const out: Fact[] = [], N = (r: string) => name(s, r), people = (r: string) => (s.players[r].bot ? 0 : 1), coldAt = (r: string, n: number) => s.players[r].cold && (!s.players[r].turned || s.players[r].turned < n);
  const swayed = s.hunted.map(h => ({ h, b: s.bans.find(b => b.day === h.n && b.heart === 'warm' && b.votes.some(x => x.by === h.by && x.to === b.who)) })).filter(x => x.b && coldAt(x.h.r, x.h.n) && x.b.who !== x.h.r && x.b.votes.some(c => c.to === x.b!.who && c.by !== x.h.by)).sort((a, b) => people(b.h.by) - people(a.h.by))[0];
  if (swayed) out.push({ h: 'Followed the crowd', t: `${N(swayed.h.by)} suspected ${N(swayed.h.r)} in secret, then voted for ${N(swayed.b!.who)} with everybody else.` });
  const eye = table(s).filter(p => p.hunches).sort((a, b) => b.hunches - a.hunches || people(b.rid) - people(a.rid))[0]; if (eye) out.push({ h: 'Sharpest eye', t: `${N(eye.rid)} was right about a Cold Heart on ${eye.hunches} ${eye.hunches > 1 ? 'nights' : 'night'}.` });
  const wet = s.sly.filter(x => x.k === 'ice').sort((a, b) => people(b.by) - people(a.by))[0]; if (wet) out.push({ h: 'Butterfingers', t: `${N(wet.by)} dropped a sack on the ice and kept ${SACK} gold.` });
  const lies: Record<string, number> = {}; s.sly.forEach(x => { if (x.k === 'vault') lies[x.by] = (lies[x.by] || 0) + 1; }); s.nights.forEach((n, i) => n.says.forEach(x => { if (x.empty !== (s.truth[i].by === x.about && s.truth[i].left)) lies[x.by] = (lies[x.by] || 0) + 1; })); const liar = Object.keys(lies).sort((a, b) => lies[b] - lies[a] || people(b) - people(a))[0]; if (liar) out.push({ h: 'Told a tale', t: `${N(liar)} told ${lies[liar] > 1 ? lies[liar] + ' lies' : 'a lie'} about a bed or a clue.` });
  const votes = s.bans.reduce((a, b) => a.concat(b.votes.filter(x => x.by !== 'snow' && !s.players[x.by].cold)), [] as Card[]), hit = votes.filter(x => s.players[x.to].cold).length; if (votes.length > 3) out.push({ h: hit * 2 > votes.length ? 'Good judges' : 'Hard to spot', t: `${hit} of the ${votes.length} votes by warm guests were for a Cold Heart.` });
  return out.slice(0, 3);
}

// ---------- what phones send ----------
export function speak(s: State, by: string, k: ChatKind, about: string, t: string) { s.chat.push({ id: ++s.said, by, k, about, t: t.slice(0, 160), night: s.nights.length }); if (s.chat.length > 60) s.chat.shift(); s.v++; }
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase, k = ph.k;
  if (a.k === 'icon') { if (k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return; }
  if (!s.order.includes(rid) || k === 'lobby') return; const j = s.job, n = night(s), int = (x: unknown, m: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < m, live = !p.out, living = (r: unknown): r is string => own(s.players, r) && !s.players[r].out;
  switch (a.k) {
    case 'ok': if ((k === 'heart' || k === 'talk') && !s.ready.includes(rid)) { s.ready.push(rid); s.v++; } return;
    case 'open': {
      if (k !== 'job' || !j || j.k !== 'hunt' || !live || !int(a.n, j.boxes.length) || j.opened[a.n].by) return; if ((j.got[rid] || 0) >= OPENS) return;
      j.got[rid] = (j.got[rid] || 0) + 1; j.opened[a.n] = { by: rid, at: now }; const x = j.boxes[a.n]; if (x === 'bottle') s.bottle = rid; else if (x === 'lantern') s.lantern = rid; else if (+x) j.found[rid] = (j.found[rid] || 0) + +x; s.v++; return;
    }
    case 'share': if (k === 'share' && j && own(j.found, rid) && int(a.n, 3)) { j.share[rid] = a.n; s.v++; } return;
    case 'post': if (k === 'job' && j && j.k === 'vault' && live && own(j.clues, rid) && int(a.n, 3)) { j.sent[rid] = a.n; j.got[rid] = 1; s.v++; } return;
    case 'swap': if (k === 'crack' && j && j.key === rid && int(a.a, 4) && int(a.b, 4) && a.a !== a.b) { const d = j.dials; [d[a.a], d[a.b]] = [d[a.b], d[a.a]]; s.v++; } return;
    // n is how many times the key has been turned already, so a double tap can't use up both goes, nor the same order twice
    case 'turn': if (k === 'crack' && j && j.key === rid && a.n === j.tried.length && !j.tried.some(t => same(t.code, j.dials))) turnKey(s, now); return;
    case 'doubt': if (k === 'crack' && j && own(j.sent, a.r) && a.r !== rid) { if (j.doubts[rid] === a.r) delete j.doubts[rid]; else j.doubts[rid] = a.r; s.v++; } return;
    case 'nom': if (k === 'job' && j && j.k === 'ice' && live && living(a.r)) { const l = j.noms[rid] || [], had = l.includes(a.r); j.noms[rid] = had ? l.filter(x => x !== a.r) : [...l, a.r].slice(-j.size); j.got[rid] = j.noms[rid].length; s.v++; } return;
    case 'carry': if (k === 'carry' && j && (a.y === 'yes' || a.y === 'no')) { if (j.crew.includes(rid)) j.carry[rid] = a.y === 'yes'; else j.bets[rid] = a.y === 'yes'; s.v++; } return;
    case 'pick': if (k === 'night' && live && !p.cold && living(a.r) && a.r !== rid) { s.picks[rid] = a.r; s.v++; } return;
    case 'listen': if (k === 'night' && p.out && int(a.n, ROOMS.length) && n.rooms.some(x => x.room === a.n)) { s.picks[rid] = 'room' + a.n; s.v++; } return;
    // the Cold Hearts make one plan between them. Whoever changes it has agreed to it, and the others have to again
    case 'plan': if (k === 'night' && live && p.cold && living(a.r) && !s.players[a.r].cold && living(a.by) && s.players[a.by].cold) { s.plan = { r: a.r, by: a.by, offer: !!a.offer && mayTempt(s), ok: [] }; s.v++; } return;
    case 'agree': if (k === 'night' && live && p.cold && s.plan && !s.plan.ok.includes(rid)) { s.plan.ok.push(rid); s.v++; } return;
    case 'reply': if (k === 'whisper' && (a.y === 'yes' || a.y === 'no')) { if (s.offers[s.offers.length - 1].to === rid) s.reply = a.y; else s.picks['w' + rid] = a.y; s.v++; } return;
    case 'say': if (k === 'say' && live && mates(n, rid).includes(a.r)) { n.says = n.says.filter(x => !(x.by === rid && x.about === a.r)); n.says.push({ by: rid, about: a.r, empty: !!a.empty }); s.v++; } return;
    case 'accuse': case 'trust': if (k === 'talk' && living(a.r) && a.r !== rid && !busy(s, rid, now)) { const why = a.k === 'accuse' && int(a.why, 5) ? brain.reasons(viewFor(s, rid), rid, a.r)[a.why] : ''; speak(s, rid, a.k, a.r, why || (a.k === 'accuse' ? `I think ${name(s, a.r)} has a cold heart.` : `I'd trust ${name(s, a.r)}.`)); s.spoke[rid] = now; } return;
    case 'ask': if (k === 'talk' && living(a.r) && a.r !== rid && !busy(s, rid, now)) { speak(s, rid, 'ask', a.r, `${name(s, a.r)}, who do you think it is?`); s.spoke[rid] = now; } return;
    case 'claim': if (k === 'talk' && n && living(a.r) && a.r !== rid && (a.kind === 'lantern' || a.kind === 'offer') && !n.claims.some(x => x.by === rid) && (live || s.nights.length)) claim(s, rid, a.r, a.kind, a.kind === 'offer' || !!a.out); return;
    case 'vote': if ((k === 'vote') && (live || !s.final) && mayVoteFor(s, p).includes(a.r)) { s.votes[rid] = a.r; s.v++; } return;
    case 'fire': if (k === 'fire' && live) { s.fire[rid] = !!a.end; s.v++; } return;
  }
}
/** one thing at a time, so that nobody fills the screen */
const busy = (s: State, rid: string, now: number) => now - (s.spoke[rid] || 0) < 2.5 * T.bot;
function claim(s: State, by: string, about: string, kind: 'lantern' | 'offer', out: boolean) {
  night(s).claims.push({ by, about, kind, out }); const N = name(s, about); speak(s, by, 'claim', about, kind === 'offer' ? `${N} came to my room last night and asked me to turn cold!` : out ? `I had the lantern last night, and I saw ${N} out of bed!` : `I had the lantern last night. ${N} never left the room.`);
}

// ---------- the clock ----------
const pace = (s: State) => (s.settings.talk === 'short' ? 0.6 : s.settings.talk === 'long' ? 1.8 : 1);
export const talkTime = (s: State) => (s.final && s.rounds ? T.talklate : T.talk) * pace(s);
/** how long a moment has to last for Sir Antlers to finish what he says in it */
const speech = (s: State, late = false) => { if (!s.settings.voice) return 0; const x = { ...s, fires: { again: alive(s).filter(p => !s.fire[p.rid]).length } }, n = lasts(x, late); return n ? ((late ? 0 : leadOf(x)) + n + 700) * (T.sec / 1000) : 0; };
/** how far into 'out' the heart is shown: when he has asked to see it */
export const showAt = (v: { phase: Phase; settings: Record<string, SettingValue> } & Parameters<typeof lasts>[0]) => Math.max(T.out * 0.48, v.settings.voice ? (lasts(v) + 300) * (T.sec / 1000) : 0);
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  switch (ph.k) {
    case 'told': return ph.at + Math.max(T.told + T.tell * night(s).says.length, speech(s));
    case 'talk': return ph.at + talkTime(s);
    case 'crack': return ph.at + T.crack * pace(s);
    case 'job': return ph.at + (s.job && s.job.k === 'ice' ? T.noms * pace(s) : T.job);
    case 'votes': return ph.at + (s.shown >= s.cards.length ? T.held : T.card);
    case 'out': return ph.at + showAt({ ...s, fires: null }) + Math.max(T.out * 0.52, speech(s, true) + 0.7 * T.sec);
    default: return ph.at + Math.max(T[ph.k], speech(s));
  }
}
/** how many presses a job wants from everybody */
const need = (j: JobState) => (j.k === 'hunt' ? OPENS : j.k === 'ice' ? j.size : 1);
/** who we are waiting for. People whose phone has gone don't hold anybody up for long */
export function owing(s: State): Player[] {
  const now = s.phase, all = table(s).filter(here), live = all.filter(p => !p.out), n = night(s), j = s.job;
  switch (now.k) {
    case 'heart': return all.filter(p => !p.bot && !s.ready.includes(p.rid));
    case 'job': return !j ? [] : live.filter(p => (j.got[p.rid] || 0) < need(j) && (j.k !== 'hunt' || j.opened.some(o => !o.by)));
    case 'crack': return live.filter(p => p.rid === j!.key);
    case 'carry': return all.filter(p => (j!.crew.includes(p.rid) ? !own(j!.carry, p.rid) : !p.bot && !own(j!.bets, p.rid)));
    case 'share': return all.filter(p => own(j!.found, p.rid) && !own(j!.share, p.rid));
    case 'night': return all.filter(p => (!p.out && p.cold ? !s.plan || !s.plan.ok.includes(p.rid) : !own(s.picks, p.rid)));
    case 'whisper': return all.filter(p => (s.offers[s.offers.length - 1].to === p.rid ? !s.reply : !p.bot && !s.picks['w' + p.rid]));
    case 'say': return live.filter(p => mates(n, p.rid).some(r => !n.says.some(x => x.by === p.rid && x.about === r)));
    case 'talk': return all.filter(p => !p.bot && !s.ready.includes(p.rid));
    case 'vote': return all.filter(p => (!p.out || !s.final) && !own(s.votes, p.rid) && mayVoteFor(s, p).length > 0);
    case 'fire': return live.filter(p => !own(s.fire, p.rid));
  } return [];
}
const WAITS: Kind[] = ['heart', 'job', 'share', 'crack', 'carry', 'night', 'whisper', 'say', 'talk', 'vote', 'fire'];
function allIn(s: State, now: number): boolean {
  const ph = s.phase as { k: Kind; at: number }; if (!WAITS.includes(ph.k) || owing(s).length) return false;
  // the night lasts a while whatever happens, so that nobody can tell anything from how long it took
  const least = ph.k === 'night' ? T.nightmin : ph.k === 'whisper' ? T.whispermin : ph.k === 'talk' ? (table(s).some(p => !p.bot && here(p)) ? T.talkmin : T.talk * 0.4) : ph.k === 'heart' ? 3 * T.sec : ph.k === 'carry' ? 6 * T.sec : 0; return now >= ph.at + Math.max(least, speech(s));
}

// ---------- the computer players. Each one decides from the view its own phone would get, and nothing else ----------
function bots(s: State, now: number) {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over' || !WAITS.includes(ph.k)) return; const list = table(s).filter(p => p.bot), late = (sec: number) => now >= ph.at + sec * T.bot, j = s.job;
  if (ph.k === 'talk') { chatter(s, now, ph.at); return; }
  for (const p of list) {
    if (s.phase !== ph) return; const d = dice(p.rid, ph.at), live = !p.out, view = () => viewFor(s, p.rid), g = j ? j.got[p.rid] || 0 : 0, folk = table(s).some(x => !x.bot && here(x));
    switch (ph.k) {
      case 'job': if (!live || !j) break;
        if (j.k === 'hunt') { if (g < OPENS && late((g + 1) * (2.2 + d * 2.4))) { const l = j.opened.map((o, i) => (o.by ? -1 : i)).filter(i => i >= 0); if (l.length) act(s, p.rid, { k: 'open', n: l[Math.floor(Math.random() * l.length)] }, now); } }
        else if (j.k === 'vault') { if (!g && late(4 + d * 6)) act(s, p.rid, { k: 'post', n: brain.post(view(), p.rid, p.level) }, now); }
        else if (g < j.size && late((folk ? 5 : 3) + d * 9 + g * 1.5)) { const r = brain.nominate(view(), p.rid, p.level); if (r) act(s, p.rid, { k: 'nom', r }, now); } break;
      case 'crack': {
        if (!own(j!.doubts, p.rid) && late(6 + d * 14)) { const r = brain.doubt(view(), p.rid, p.level); if (r) act(s, p.rid, { k: 'doubt', r }, now); else j!.doubts[p.rid] = ''; }
        if (s.phase !== ph || j!.key !== p.rid || !late((folk ? 26 : 21) + j!.tried.length * 12)) break; const want = brain.crack(view(), p.rid, p.level), i = j!.dials.findIndex((x, z) => x !== want[z]); if (i >= 0) act(s, p.rid, { k: 'swap', a: i, b: j!.dials.indexOf(want[i]) }, now); else act(s, p.rid, { k: 'turn', n: j!.tried.length }, now); break;
      }
      case 'carry': if (j!.crew.includes(p.rid) && !own(j!.carry, p.rid) && late(3 + d * 5)) act(s, p.rid, { k: 'carry', y: brain.carry(view(), p.rid, p.level) ? 'yes' : 'no' }, now); break;
      case 'share': if (own(j!.found, p.rid) && !own(j!.share, p.rid) && late(2 + d * 5)) act(s, p.rid, { k: 'share', n: Math.random() < 0.62 ? 0 : Math.random() < 0.7 ? 1 : 2 }, now); break;
      case 'night':
        if (p.out) { if (!own(s.picks, p.rid) && late(3 + d * 5)) act(s, p.rid, { k: 'listen', n: brain.listen(view(), p.rid) }, now); }
        else if (!p.cold) { if (!own(s.picks, p.rid) && late(3 + d * 6)) act(s, p.rid, { k: 'pick', r: brain.suspect(view(), p.rid, p.level) }, now); }
        else { const people = coldOnes(s).some(x => !x.bot && here(x)); if (!s.plan) { if (late(people ? 7 : 3 + d * 3)) act(s, p.rid, { k: 'plan', ...brain.plan(view(), p.rid, p.level) }, now); } else if (!s.plan.ok.includes(p.rid) && late(4 + d * 3)) act(s, p.rid, { k: 'agree' }, now); } break;
      case 'whisper': if (s.offers[s.offers.length - 1].to === p.rid && !s.reply && late(5 + d * 3)) act(s, p.rid, { k: 'reply', y: Math.random() < 0.6 ? 'yes' : 'no' }, now); break;
      case 'say': if (live && late(3 + d * 7)) { const n = night(s); for (const r of mates(n, p.rid)) if (!n.says.some(x => x.by === p.rid && x.about === r)) act(s, p.rid, { k: 'say', r, empty: brain.story(view(), p.rid, r) }, now); } break;
      case 'vote': if ((live || !s.final) && !own(s.votes, p.rid) && late(4 + d * 9)) act(s, p.rid, { k: 'vote', r: brain.vote(view(), p.rid, p.level, mayVoteFor(s, p)) }, now); break;
      case 'fire': if (live && !own(s.fire, p.rid) && late(4 + d * 6)) act(s, p.rid, { k: 'fire', end: brain.endIt(view(), p.rid, p.level) }, now); break;
    }
  }
}
/** what the computers say at the table: news first, answers when asked, and otherwise somebody who has something to say every few seconds */
function chatter(s: State, now: number, at: number) {
  const list = alive(s).filter(p => p.bot), n = night(s); if (!list.length) return; const gap = now - (s.spoke.any || at - 1.5 * T.bot); if (gap < 2.2 * T.bot) return;
  const talk = (p: Player, l: { k: ChatKind; about: string; t: string } | null) => { s.spoke.any = now; s.spoke[p.rid] = (s.spoke[p.rid] || 0) + 1; if (l) speak(s, p.rid, l.k, l.about, l.t); };
  const mine = s.chat.filter(c => c.night === s.nights.length && c.id > (s.spoke.heard || 0)); // asked or accused by a person: answer them
  for (const c of mine) { const p = s.players[c.about]; if (p && p.bot && !p.out && c.by !== p.rid && !s.players[c.by].bot && (c.k === 'ask' || c.k === 'accuse')) { s.spoke.heard = c.id; talk(p, brain.answer(viewFor(s, p.rid), p.rid, c, p.level)); return; } }
  for (const p of list) if (n && !n.claims.some(c => c.by === p.rid)) { const c = brain.news(viewFor(s, p.rid), p.rid); if (c) { s.spoke.any = now; claim(s, p.rid, c.about, c.kind, c.out); return; } }
  const folk = alive(s).length - list.length, most = Math.max(5, 9 - folk); if (gap < (folk > 3 ? 7 : 4.6) * T.bot || s.chat.filter(c => c.night === s.nights.length && s.players[c.by].bot && c.id > (s.spoke.from || 0)).length >= most + s.rounds * 3) return;
  const quiet = list.slice().sort((a, b) => (s.spoke[a.rid] || 0) - (s.spoke[b.rid] || 0) || dice(a.rid, now) - dice(b.rid, now))[0]; talk(quiet, brain.remark(viewFor(s, quiet.rid), quiet.rid, quiet.level));
}

function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false; if (s.phase.k === 'crack' && !here(s.players[s.job!.key]) && alive(s).some(here)) { handKey(s, s.job!); s.v++; } bots(s, now); if (s.v !== before) return true; if (now < due && !allIn(s, now)) return false;
  switch (s.phase.k) {
    case 'intro': s.ready = []; to(s, 'heart', now); break;
    case 'heart': openJob(s, now); break;
    case 'jobintro': to(s, 'job', now); break;
    case 'job': if (s.job!.k === 'vault') readOut(s, now); else if (s.job!.k === 'ice') setOff(s, now); else closeJob(s, now); break;
    case 'share': case 'carry': closeJob(s, now); break;
    // out of time: whatever is on the dials is tried, unless it has been
    case 'crack': { const j = s.job!; if (j.tried.some(t => same(t.code, j.dials))) closeJob(s, now); else turnKey(s, now, true); break; }
    case 'jobshow': if (s.job!.last) openTalk(s, now); else openBeds(s, now); break;
    case 'bed': to(s, 'night', now); break;
    case 'night': closeNight(s, now); break;
    case 'whisper': closeWhisper(s, now); break;
    case 'dawn': afterDawn(s, now); break;
    case 'say': closeSay(s, now); break;
    case 'told': openTalk(s, now); break;
    case 'fireintro': openTalk(s, now); break;
    case 'talk': openVote(s, now); break;
    case 'vote': closeVote(s, now); break;
    case 'votes': if (s.shown < s.cards.length) { s.shown++; to(s, 'votes', now); } else countVotes(s, now); break;
    case 'tie': if (s.spin) banish(s, s.tied[Math.floor(Math.random() * s.tied.length)], now); else openVote(s, now); break;
    case 'out': afterOut(s, now); break;
    case 'fire': to(s, 'fireshow', now); break;
    case 'fireshow': { const l = alive(s); if (l.every(p => s.fire[p.rid])) finish(s, coldOnes(s).length ? 'cold' : 'warm', 'fire', now); else openTalk(s, now); break; }
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, k = ph.k, lob = k === 'lobby', over = k === 'over', seat = everyone(s), j = s.job, l = table(s), n = night(s), at = lob ? [] : l;
  const heart = (p: Player) => { const b = s.bans.find(x => x.who === p.rid); return over ? (p.cold ? 'cold' : 'warm') : p.out === 'frozen' ? 'warm' : b ? b.heart : ''; };
  const votes = k === 'votes' ? s.cards.slice(0, s.shown) : k === 'tie' || k === 'out' ? s.cards : [];
  const out: View = {
    game: 'cold', v: s.v, settings: s.settings, phase: ph, until: deadline(s), players: l.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, hue: seat.indexOf(p), out: p.out, heart: heart(p), purse: p.purse })), colds: lob ? coldsFor(guests(s)) : s.colds,
    left: Math.max(0, s.colds - s.bans.filter(b => b.heart === 'cold').length), day: s.day, pot: s.pot, final: s.final, rounds: s.rounds,
    job: j && ['jobintro', 'job', 'share', 'crack', 'carry', 'jobshow'].includes(k) ? {
      k: j.k, last: j.last, opened: j.opened.map(o => o.by), got: j.got, of: need(j), pot: k === 'jobshow' ? j.pot : 0, kept: k === 'jobshow' && j.k === 'hunt' ? j.made - j.pot : 0, bottle: k === 'jobshow' && !!s.bottle, lantern: k === 'jobshow' && !!s.lantern, spoiled: k === 'jobshow' && j.spoiled,
      posts: j.k === 'vault' && (k === 'crack' || k === 'jobshow') ? posts(j) : [], key: j.key, dials: k === 'crack' || k === 'jobshow' ? j.dials : [], tried: j.tried, tries: TRIES - j.tried.length, doubts: j.doubts, open: k === 'jobshow' && j.open, wrong: k === 'jobshow' && j.k === 'vault' ? s.trials[s.trials.length - 1].wrong : [], size: j.size, noms: j.noms, crew: j.crew, lost: k === 'jobshow' ? j.lost : 0,
    } : null,
    trials: s.trials,
    // this morning's stories come out together, once everybody has told theirs
    nights: s.nights.map(x => (x === n && (k === 'night' || k === 'bed' || k === 'whisper') ? { ...x, frozen: '', heard: null, says: [] } : x === n && (k === 'dawn' || k === 'say') ? { ...x, says: [] } : x)), bans: s.bans, waiting: owing(s).filter(p => !p.bot).length,
    cards: votes, of: s.cards.length, tied: s.tied, spin: s.spin, chat: s.chat.slice(-30), temptable: mayTemptSeen(s), ready: k === 'heart' || k === 'talk' ? s.ready : [], fires: k === 'fireshow' ? { end: alive(s).filter(p => s.fire[p.rid]).length, again: alive(s).filter(p => !s.fire[p.rid]).length } : null,
    winner: over ? s.winner : '', why: over ? s.why : '', truth: over ? s.truth : [], gains: over ? s.gains : {}, hearts: over ? at.reduce((o, p) => { o[p.rid] = p.cold ? 'cold' : 'warm'; return o; }, {} as View['hearts']) : {}, facts: over ? s.facts : [],
  };
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && k !== 'intro' && s.order.includes(me.rid)) {
    const o = s.offers[s.offers.length - 1], dark = k === 'night' || k === 'bed' || k === 'whisper', box: Record<number, string> = {}; if (j && j.k === 'hunt') j.opened.forEach((x, i) => { if (x.by === me.rid) box[i] = j.boxes[i]; });
    // what this player saw with their own eyes, from the nights they were alive and asleep in a room with somebody
    const saw: { n: number; r: string; empty: boolean }[] = []; s.nights.forEach((x, i) => { const t = s.truth[i]; if (t && !x.dark && !(x === n && dark) && x.frozen !== me.rid) mates(x, me.rid).forEach(r => saw.push({ n: x.n, r, empty: t.by === r && t.left })); });
    out.you = {
      rid: me.rid, cold: me.cold, turned: me.turned, mates: me.cold ? l.filter(p => p.cold && p !== me).map(p => p.rid) : [], saw, beams: s.beams.filter(b => b.by === me.rid && !(dark && b.n === s.nights.length)).map(b => ({ n: b.n, r: b.r, out: b.out })),
      offers: s.offers.filter(x => x.to === me.rid && !(k === 'whisper' && x === o)).map(x => ({ n: x.n, by: x.by, yes: x.yes })), bottle: s.bottle === me.rid, lantern: s.lantern === me.rid, saved: s.truth.filter(t => t.saved && t.to === me.rid && !(dark && t.n === s.nights.length)).map(t => t.n),
      pick: k === 'night' ? s.picks[me.rid] || '' : '', can: k === 'vote' && (!me.out || !s.final) ? mayVoteFor(s, me) : k === 'night' && !me.out ? alive(s).filter(p => p !== me && !(me.cold && p.cold)).map(p => p.rid) : k === 'say' && !me.out ? mates(n, me.rid) : [],
      plan: k === 'night' && me.cold && !me.out ? s.plan : null, tempt: k === 'night' && me.cold && !me.out && mayTempt(s), asked: k === 'whisper' && o && o.to === me.rid ? o.by : '', reply: k === 'whisper' ? (o && o.to === me.rid ? s.reply : s.picks['w' + me.rid] || '') : '',
      says: k === 'say' ? n.says.filter(x => x.by === me.rid) : [], vote: k === 'vote' ? s.votes[me.rid] || '' : '', hunch: k === 'vote' ? (s.hunted.find(h => h.n === s.nights.length && h.by === me.rid) || { r: '' }).r : '', fire: k === 'fire' && own(s.fire, me.rid) ? (s.fire[me.rid] ? 'end' : 'again') : '', ok: s.ready.includes(me.rid), hunches: over ? me.hunches : 0, pocket: me.pocket,
      drops: s.sly.filter(x => x.k === 'ice' && x.by === me.rid).map(x => x.day),
      job: j && out.job ? { opens: OPENS - (j.k === 'hunt' ? j.got[me.rid] || 0 : 0), found: j.found[me.rid] || 0, box, share: own(j.share, me.rid) ? j.share[me.rid] : -1, clues: own(j.clues, me.rid) ? j.clues[me.rid] : [], sent: own(j.sent, me.rid) ? j.sent[me.rid] : -1, carry: own(j.carry, me.rid) ? (j.carry[me.rid] ? 'yes' : 'no') : '', bet: own(j.bets, me.rid) ? (j.bets[me.rid] ? 'yes' : 'no') : '' } : null,
    };
  }
  return out;
}
/** whether everybody knows that somebody could be tempted: one Cold Heart is out, and one is left */
const mayTemptSeen = (s: State) => !!s.settings.tempt && s.colds > 1 && s.colds - s.bans.filter(b => b.heart === 'cold').length === 1;

export const RULES: GameRules<State, View> = {
  id: 'cold', dir: 'cold/', title: 'Cold Hearts', tagline: 'Trust nobody. Lock your door.', maxPlayers: FULL, levels: LEVELS,
  botNames: ['Hamish', 'Agatha', 'Monty', 'Winifred', 'Barnaby', 'Dotty', 'Percival', 'Morag', 'Rufus', 'Clementine'],
  settings: [
    { key: 'guests', label: 'Guests', opts: [{ name: '6', small: 'Quick', v: 6 }, { name: '8', small: 'Classic', v: 8 }, { name: '10', small: 'Grand', v: 10 }, { name: 'Just us', small: 'No computers', v: 0 }] },
    { key: 'talk', label: 'Talking time', opts: [{ name: 'Short', v: 'short' }, { name: 'Normal', v: 'normal' }, { name: 'Long', v: 'long' }] },
    { key: 'tempt', label: 'The last Cold Heart can tempt somebody', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
    { key: 'voice', label: 'The host speaks', opts: [{ name: 'On', v: true }, { name: 'Off', v: false }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.spoke = { heard: s.said, from: s.spoke.from || 0 }; s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
