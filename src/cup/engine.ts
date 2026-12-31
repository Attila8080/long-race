// Tournament Night: who plays what next, and what it is worth. No DOM.
// The games themselves are the site's real ones, each on its own page. This page votes for one, draws the matches, writes it all down for that page
// (src/party/leg.ts) and hands everybody over; when they come back it reads the result, scores it, and goes on. The whole tournament is in the state,
// which the party layer saves, so nothing is lost while another page has the screen.
import { GAME_LIST } from '../menu/list';
import { kidsOn } from '../kids';
import { rekey } from '../seat';
import { readLeg, writeLeg, type LegScore, type LegSeat } from '../party/leg';
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';

/** what one game brought one person. duel: 2 for everybody beaten, 1 for a draw. giant: beating people above them. crown: for beating the leader, or for
 *  staying on top as the leader. x: what those three are multiplied by. Then a right call, the warm-up, and half of what whoever they backed got */
export interface Gain { place: number; score: number; beat: number; duel: number; giant: number; crown: number; x: number; call: number; warm: number; back: number; total: number; sat: boolean }
export interface Player extends Seat {
  icon: number; side: number; pts: number; /** before the last game */ was: number; lives: number; /** knocked out: still plays, but only luck brings them back */ ghost: boolean;
  sat: number; star: boolean; last: Gain | null; wins: number; giants: number; calls: number;
}
export type Kind = 'intro' | 'vote' | 'ready' | 'away' | 'result' | 'table' | 'swap' | 'swapped' | 'over';
export type Phase = { k: 'lobby' } | { k: Kind; at: number };
export interface Team { id: number; pts: number; was: number; lives: number; got: number; rate: number; out: boolean; star: boolean }
/** one line of news for the table: lost a life, knocked out, back in, saved */
export interface News { rid: string; team: number; k: 'life' | 'out' | 'back' | 'saved' }
export interface State extends PartyState {
  game: 'cup'; players: Record<string, Player>; phase: Phase; n: number; teams: Team[];
  offer: string[]; votes: Record<string, number>; boss: string; pick: string; used: string[]; line: string[]; bench: string[]; duels: [string, string][];
  stars: string[]; calls: Record<string, string>; ready: string[]; leader: string; news: News[]; lost: boolean; champ: string; champTeam: number;
  /** the swap between games: who wants whom, whom they keep, and what came of it */ grab: Record<string, string>; keep: Record<string, string>; from: number; to: number; deal: { take: string; give: string; saved: boolean } | null;
  leg: number;
}
export interface Play { key: string; dir: string; name: string; game: string; icon: string; sub: string; pic: string; big: string; group: string; mins: number; min: number; max: number; set: Record<string, SettingValue>; score: string; /** not one for children: left out while "Kids playing" is on */ grown: boolean }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: number; pts: number; was: number; lives: number; ghost: boolean; star: boolean; last: Gain | null; ready: boolean }
export interface View {
  game: 'cup'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; until: number; n: number; total: number; knock: boolean; sides: number; shuffle: boolean; teams: Team[]; gold: boolean;
  offer: string[]; votes: Record<string, number>; boss: string; pick: string; line: string[]; bench: string[]; duels: [string, string][]; leader: string; news: News[]; lost: boolean; champ: string; champTeam: number; awards: { t: string; rid: string; n: number }[];
  from: number; to: number; deal: State['deal']; acted: string[]; you: { star: boolean; canStar: boolean; call: string; grab: string; keep: string } | null;
}

export const T = { intro: 7000, vote: 16000, ready: 22000, result: 13000, table: 9500, swap: 18000, swapped: 6500, least: 2500 };
export const LEVELS = ['Beginner', 'Regular', 'Champion'];
export const TEAMS = ['Reindeer', 'Robins', 'Snowballs', 'Puddings'];
export const SEATS = 8, MOST = 12;
export const PLAYS: Play[] = [];
for (const g of GAME_LIST) (g.cup || []).forEach((c, i) => PLAYS.push({ key: g.id + ':' + i, dir: g.dir, name: c.name || g.name, game: g.name, icon: g.icon, sub: g.sub, pic: g.pic, big: g.big, group: g.group === 'quiz' ? 'quiz' : 'arcade', mins: c.mins, min: c.min || 1, max: c.max || SEATS, set: c.set || {}, score: c.score, grown: !!(g.kids && g.kids.note) }));
export const playOf = (k: string) => PLAYS.filter(p => p.key === k)[0];
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const shuffled = <X>(a: X[]) => { const l = a.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
export const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const knock = (s: { settings: Record<string, SettingValue> }) => s.settings.mode === 'knock';
export const sides = (s: { settings: Record<string, SettingValue> }) => Number(s.settings.teams) || 0;
/** new teams every game: the table is then each for themselves, with a bonus for being on the winning side */
export const shuffle = (s: { settings: Record<string, SettingValue> }) => sides(s) > 0 && !knock(s) && s.settings.mix === 'shuffle';
const swaps = (s: State) => sides(s) > 0 && s.settings.mix !== 'stay' && !shuffle(s);
const total = (s: State) => Number(s.settings.length);
const lives = (s: State) => (Number(s.settings.length) - 1) / 2; // 3, 5 or 7 games; 1, 2 or 3 lives
const gold = (s: State) => !knock(s) && s.n === total(s) - 1;
const inTeam = (s: State, t: number) => everyone(s).filter(p => p.side === t);
const here = (p: Player) => p.bot || p.online;
const people = (s: State) => everyone(s).filter(p => !p.bot && p.online);
function to(s: State, k: Kind, now: number) { s.phase = { k, at: now }; s.v++; }

// ---------- the lobby ----------
const FRESH = () => ({ pts: 0, was: 0, lives: 0, ghost: false, sat: 0, star: false, last: null, wins: 0, giants: 0, calls: 0 });
const blank = () => ({ n: 0, teams: [] as Team[], offer: [] as string[], votes: {}, boss: '', pick: '', used: [] as string[], line: [] as string[], bench: [] as string[], duels: [] as [string, string][], stars: [] as string[], calls: {}, ready: [] as string[], leader: '', news: [] as News[], lost: false, champ: '', champTeam: -1, grab: {}, keep: {}, from: -1, to: -1, deal: null, leg: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'cup', v: 1, players: {}, settings: { mode: 'score', teams: 0, games: 'mix', length: 5, mix: 'swap' }, phase: { k: 'lobby' }, ...blank() };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...FRESH() }; }); } return s;
}
/** the smallest team, for somebody new */
const smallest = (s: State, not = '') => { const open = s.teams.length ? s.teams.filter(t => !t.out).map(t => t.id) : TEAMS.map((_, i) => i).slice(0, Math.max(2, sides(s))), n = (t: number) => inTeam(s, t).filter(p => p.rid !== not).length; return open.sort((a, b) => n(a) - n(b) || a - b)[0]; };
function seated(s: State, rid: string) {
  const p = s.players[rid], used = everyone(s).filter(q => q.rid !== rid).map(q => q.icon); let i = 0; while (used.indexOf(i) >= 0 && i < 11) i++;
  Object.assign(p, FRESH(), { icon: i, side: smallest(s, rid) });
  if (s.phase.k === 'lobby') return; // somebody new half way: level with the last, and in the knockout one of those waiting for a way back
  const l = everyone(s).filter(q => q.rid !== rid).map(q => q.pts); p.pts = p.was = l.length ? Math.min(...l) : 0; if (knock(s) && !sides(s)) p.ghost = true;
}
/** in the lobby the number of teams can change under somebody */
const sideOf = (s: State, p: Player) => (s.phase.k === 'lobby' && sides(s) ? p.side % sides(s) : p.side);
function canStart(s: State) {
  const l = everyone(s), t = sides(s); if (l.length < 2) return l.length ? 'Add another player or a computer' : 'Waiting for players';
  if (t) { const e = TEAMS.slice(0, t).filter((_, i) => !l.some(p => sideOf(s, p) === i))[0]; if (e) return `Nobody is in the ${e} yet`; }
  return candidates(s, Math.min(SEATS, l.length)).length ? '' : 'No game fits this many players';
}
function start(s: State, now: number) {
  everyone(s).forEach(p => { p.side = sideOf(s, p); Object.assign(p, FRESH(), { lives: lives(s) }); }); Object.assign(s, blank());
  s.teams = TEAMS.slice(0, sides(s)).map((_, id) => ({ id, pts: 0, was: 0, lives: lives(s), got: 0, rate: 0, out: false, star: false })); if (shuffle(s)) mixUp(s); to(s, 'intro', now);
}
/** new teams, the strongest shared out: first, fourth and fifth against second, third and sixth */
function mixUp(s: State) { const t = sides(s), l = shuffled(everyone(s)).sort((a, b) => b.pts - a.pts); l.forEach((p, i) => { const r = Math.floor(i / t), k = i % t; p.side = r % 2 ? t - 1 - k : k; }); }

// ---------- choosing the next game ----------
function candidates(s: State, n: number) { const w = s.settings.games; return PLAYS.filter(p => !(p.grown && kidsOn()) && (w === 'mix' || p.group === w) && n >= p.min && n <= p.max); }
/** who plays: everybody up to eight, then whoever has sat out most, evenly from each team */
function lineUp(s: State, now: number) {
  // a phone that has been gone a while can't hold up the knockout: its player counts as out until they are back
  if (knock(s) && !sides(s)) everyone(s).forEach(p => { if (!p.ghost && !here(p) && now - p.offAt >= 60000 && everyone(s).some(q => q !== p && !q.ghost && here(q))) p.ghost = true; });
  const l = shuffled(everyone(s).filter(p => here(p) || now - p.offAt < 60000)).sort((a, b) => (a.bot ? 1 : 0) - (b.bot ? 1 : 0) || (knock(s) && !sides(s) ? (a.ghost ? 1 : 0) - (b.ghost ? 1 : 0) : 0) || b.sat - a.sat);
  if (l.length > SEATS && sides(s)) { const by = new Map<number, Player[]>(); l.forEach(p => by.set(p.side, (by.get(p.side) || []).concat(p))); const out: Player[] = [], q = Array.from(by.values()); for (let i = 0; out.length < SEATS; i++) { q.forEach(x => { if (x[i] && out.length < SEATS) out.push(x[i]); }); } s.line = out.map(p => p.rid); }
  else s.line = l.slice(0, SEATS).map(p => p.rid);
  s.bench = l.map(p => p.rid).filter(r => s.line.indexOf(r) < 0);
}
function openVote(s: State, now: number) {
  s.news = []; s.lost = false; s.votes = {}; s.stars = []; s.calls = {}; s.ready = []; s.pick = ''; s.deal = null; lineUp(s, now);
  let l = candidates(s, s.line.length).filter(p => s.used.indexOf(p.key) < 0); if (l.length < 3) { const lately = s.used.slice(-2); l = candidates(s, s.line.length).filter(p => lately.indexOf(p.key) < 0); } if (!l.length) l = candidates(s, s.line.length); if (!l.length) l = PLAYS.slice();
  // one from each kind where there is a choice, and never two of the same game
  const bag = shuffled(l), out: Play[] = []; for (const g of ['arcade', 'quiz']) { const p = bag.filter(x => x.group === g)[0]; if (p) out.push(p); } for (const p of bag) if (out.length < 3 && !out.some(x => x.dir === p.dir)) out.push(p);
  s.offer = shuffled(out).slice(0, 3).map(p => p.key);
  // whoever is last has three votes, once there is a last
  const t = everyone(s).filter(here), low = t.filter(p => p.pts === Math.min(...t.map(q => q.pts))); s.boss = s.n && low.length < t.length ? any(low).rid : '';
  t.filter(p => p.bot).forEach(p => { s.votes[p.rid] = Math.floor(Math.random() * s.offer.length); }); to(s, 'vote', now);
}
function closeVote(s: State, now: number) {
  const n = s.offer.map((_, i) => Object.keys(s.votes).filter(r => s.votes[r] === i).reduce((a, r) => a + (r === s.boss ? 3 : 1), 0)), top = Math.max(...n); s.pick = any(s.offer.filter((_, i) => n[i] === top)); s.used.push(s.pick);
  s.duels = []; const l = everyone(s);
  if (knock(s) && !sides(s)) { // whoever is still in meets somebody: the top of the table against the bottom. Those already out meet too, for places
    for (const g of [false, true]) { const q = shuffled(l.filter(p => p.ghost === g && s.line.indexOf(p.rid) >= 0)).sort((a, b) => b.pts - a.pts); while (q.length > 1) s.duels.push([q.shift()!.rid, q.pop()!.rid]); }
  }
  const best = Math.max(...l.map(p => p.pts)), first = l.filter(p => p.pts === best); s.leader = best > 0 && first.length === 1 ? first[0].rid : '';
  l.filter(p => p.bot).forEach(p => { const o = s.line.filter(r => r !== p.rid); if (o.length) s.calls[p.rid] = any(o); if (!knock(s) && !p.star && Math.random() < (gold(s) ? 0.8 : 0.2)) s.stars.push(p.rid); }); to(s, 'ready', now);
}
const canStar = (s: State, p: Player) => s.line.indexOf(p.rid) >= 0 && (knock(s) ? (sides(s) ? !!s.teams[p.side] && !s.teams[p.side].star : !p.ghost && !p.star) : !p.star);

// ---------- away to play it ----------
function send(s: State, now: number) {
  s.leg = now; const g = playOf(s.pick), seat = (r: string): LegSeat => { const p = s.players[r]; return { id: r, name: p.name, bot: p.bot, level: p.level, side: sides(s) ? String(p.side) : '' }; };
  // dir is told to host.ts by next() below, once this is written down
  writeLeg({ n: now, at: Date.now(), st: 'out', dir: g.dir, name: g.name, set: g.set, score: g.score, title: heading(s.n, total(s), knock(s), gold(s)), seats: s.line.filter(r => own(s.players, r)).map(seat), bench: s.bench.filter(r => own(s.players, r)).map(seat), who: {}, from: {}, used: [], warm: {}, swaps: [], out: null });
  to(s, 'away', now);
}
export const heading = (n: number, of: number, ko: boolean, last: boolean) => (ko ? `Knockout, game ${n + 1}` : last ? 'The golden game' : `Game ${n + 1} of ${of}`);
/** back again: read the result, or carry on without one */
function wake(s: State, now: number) {
  if (s.phase.k === 'lobby') return; if (s.phase.k !== 'away') { s.phase.at = now; return; }
  const l = readLeg(); writeLeg(null);
  if (!l || l.n !== s.leg || !l.out || !l.out.length) { s.lost = true; s.used.pop(); openVote(s, now); s.lost = true; return; }
  settle(s, l.out, l.swaps, l.warm, now);
}

// ---------- what it was worth ----------
export function settle(s: State, out: LegScore[], swapped: { on: string; off: string }[], warm: Record<string, number>, now: number) {
  for (const o of out) if (!own(s.players, o.id)) {
    if (o.from && own(s.players, o.from)) { const n = rekey({ p: s.players, line: s.line, stars: s.stars, calls: s.calls, duels: s.duels, leader: s.leader }, o.from, o.id); s.players = n.p; Object.assign(s, { line: n.line, stars: n.stars, calls: n.calls, duels: n.duels, leader: n.leader }); Object.assign(s.players[o.id], { bot: false, name: o.name, online: false, offAt: now }); }
    else { s.players[o.id] = { rid: o.id, name: o.name, bot: false, level: 1, online: false, joined: everyone(s).length + 1, offAt: now } as unknown as Player; seated(s, o.id); }
  }
  const all = everyone(s), team = sides(s) > 0, ko = knock(s), x = out.map(o => ({ p: s.players[o.id], score: o.score })).sort((a, b) => b.score - a.score), top = x[0].score, stand: Record<string, number> = {}; all.forEach(p => { p.was = p.pts; p.last = null; stand[p.rid] = p.pts; });
  const lead = own(s.players, s.leader) ? s.leader : '', lx = x.filter(q => q.p.rid === lead)[0], rivals = (a: Player, b: Player) => a !== b && !(team && a.side === b.side);
  const toppler = lx ? x.filter(q => rivals(q.p, lx.p) && q.score > lx.score)[0] : null, G = gold(s) ? 2 : 1;
  for (const q of x) {
    const r = x.filter(o => rivals(q.p, o.p)), won = r.filter(o => o.score < q.score), star = !ko && s.stars.indexOf(q.p.rid) >= 0;
    const duel = won.length * 2 + r.filter(o => o.score === q.score).length, giant = won.filter(o => stand[o.p.rid] > stand[q.p.rid]).length, crown = (toppler && q.score === toppler.score && rivals(q.p, lx!.p)) || (lx && q === lx && !toppler && won.length) ? 3 : 0, m = (star ? 2 : 1) * G;
    q.p.last = { place: x.filter(o => o.score > q.score).length + 1, score: q.score, beat: won.length, duel, giant, crown, x: m, call: 0, warm: 0, back: 0, total: (duel + giant + crown) * m, sat: false }; q.p.giants += giant; if (q.score === top) q.p.wins++; if (star) q.p.star = true;
  }
  // somebody who came off half way gets what whoever went on for them got
  for (const w of swapped) { const on = s.players[w.on], off = s.players[w.off]; if (on && off && on.last && !off.last) off.last = { ...on.last }; }
  const base: Record<string, number> = {}; all.forEach(p => { base[p.rid] = p.last ? p.last.total : 0; });
  const winners = x.filter(q => q.score === top).map(q => q.p.rid); swapped.forEach(w => { if (winners.indexOf(w.on) >= 0) winners.push(w.off); });
  for (const p of all) {
    const c = s.calls[p.rid], w = Math.max(0, Math.min(3, Math.floor(warm[p.rid] || 0)));
    if (!p.last) { if (s.bench.indexOf(p.rid) < 0) continue; p.last = { place: 0, score: 0, beat: 0, duel: 0, giant: 0, crown: 0, x: 1, call: 0, warm: 0, back: own(base, c) ? Math.ceil(base[c] / 2) : 0, total: 0, sat: true }; p.sat++; p.last.total = p.last.back; }
    if (own(s.players, c) && winners.indexOf(c) >= 0) { p.last.call = 2; p.calls++; } p.last.warm = w; p.last.total += p.last.call + w;
  }
  all.forEach(p => { p.pts += p.last ? p.last.total : 0; });
  s.news = []; if (team) teamScore(s); else if (ko) soloLives(s);
  to(s, 'result', now);
}
function teamScore(s: State) {
  const ko = knock(s), T0 = s.teams.filter(t => !t.out); for (const t of T0) { const l = inTeam(s, t.id), pl = l.filter(p => p.last && !p.last.sat); t.was = t.pts; t.got = l.reduce((a, p) => a + (p.last ? p.last.total : 0), 0); t.pts += t.got; t.rate = pl.length ? pl.reduce((a, p) => a + p.last!.duel, 0) / pl.length / (pl.length ? Math.max(1, s.line.length - pl.length) : 1) : -1; }
  if (shuffle(s)) { const best = Math.max(...T0.map(t => t.got)); T0.filter(t => t.got === best).forEach(t => inTeam(s, t.id).forEach(p => { if (p.last) { p.last.total += 3; p.pts += 3; } })); return; }
  if (!ko) return;
  // the knockout goes by what each side's players managed on average, so numbers are no help
  const low = Math.min(...T0.map(t => t.rate)), bad = T0.filter(t => t.rate <= low + 1e-9); if (bad.length > 1) return; const t = bad[0];
  const shield = s.stars.some(r => own(s.players, r) && s.players[r].side === t.id); s.stars.forEach(r => { if (own(s.players, r)) s.teams[s.players[r].side].star = true; }); if (shield) { s.news.push({ rid: '', team: t.id, k: 'saved' }); return; }
  t.lives--; s.news.push({ rid: '', team: t.id, k: t.lives > 0 ? 'life' : 'out' }); if (t.lives > 0) return;
  t.out = true; const left = s.teams.filter(q => !q.out); if (left.length === 1) { s.champTeam = left[0].id; return; }
  shuffled(inTeam(s, t.id)).sort((a, b) => b.pts - a.pts).forEach(p => { p.side = smallest(s, p.rid); }); // nobody goes home: they are shared out among the others
}
function soloLives(s: State) {
  const sc = (r: string) => { const p = s.players[r]; return p && p.last && !p.last.sat ? p.last.score : -Infinity; };
  for (const [a, b] of s.duels) {
    if (!own(s.players, a) || !own(s.players, b) || s.players[a].ghost || sc(a) === sc(b)) continue; const p = s.players[sc(a) < sc(b) ? a : b];
    if (s.stars.indexOf(p.rid) >= 0) { s.news.push({ rid: p.rid, team: -1, k: 'saved' }); continue; }
    p.lives--; if (p.lives <= 0) p.ghost = true; s.news.push({ rid: p.rid, team: -1, k: p.ghost ? 'out' : 'life' });
  }
  s.stars.forEach(r => { if (own(s.players, r)) s.players[r].star = true; });
  const alive = () => everyone(s).filter(p => !p.ghost); if (alive().length === 1) { s.champ = alive()[0].rid; return; }
  // an odd number can't pair off, so the best of those who are out comes back in
  if (alive().length % 2) { const g = everyone(s).filter(p => p.ghost && p.last && !p.last.sat).sort((a, b) => b.last!.score - a.last!.score || b.pts - a.pts)[0]; if (g) { g.ghost = false; g.lives = 1; s.news = s.news.filter(q => q.rid !== g.rid); s.news.push({ rid: g.rid, team: -1, k: 'back' }); } }
}
/** where the tournament stands: people, best first */
export const table = <P extends { pts: number; ghost: boolean; lives: number }>(l: P[], ko: boolean) => l.slice().sort((a, b) => (ko ? (a.ghost ? 1 : 0) - (b.ghost ? 1 : 0) || b.lives - a.lives : 0) || b.pts - a.pts);

// ---------- between games: the losers grab somebody, the winners guard somebody ----------
function openSwap(s: State, now: number): boolean {
  if (!swaps(s)) return false; const by = (t: Team) => (knock(s) ? t.rate : t.got), l = s.teams.filter(t => !t.out).sort((a, b) => by(b) - by(a)), a = l[0], b = l[l.length - 1];
  if (!a || a === b || by(a) === by(b) || inTeam(s, a.id).length < 2 || inTeam(s, b.id).length < 2) return false;
  s.to = b.id; s.from = a.id; s.grab = {}; s.keep = {}; s.deal = null; const m = inTeam(s, a.id);
  everyone(s).filter(p => p.bot).forEach(p => { if (p.side === b.id) s.grab[p.rid] = any(m).rid; if (p.side === a.id) s.keep[p.rid] = any(m).rid; }); to(s, 'swap', now); return true;
}
const most = (o: Record<string, string>) => { const n: Record<string, number> = {}; Object.keys(o).forEach(k => { n[o[k]] = (n[o[k]] || 0) + 1; }); const l = shuffled(Object.keys(n)).sort((a, b) => n[b] - n[a]); return l[0] || ''; };
function closeSwap(s: State, now: number) {
  const m = inTeam(s, s.from), mine = inTeam(s, s.to), take = most(s.grab), keep = most(s.keep) || (m.length ? any(m).rid : ''); if (!own(s.players, take)) { openVote(s, now); return; }
  const give = mine.slice().sort((a, b) => (a.last ? a.last.total : -1) - (b.last ? b.last.total : -1) || (b.last ? b.last.place : 99) - (a.last ? a.last.place : 99))[0].rid, saved = take === keep; s.deal = { take, give, saved };
  if (!saved) { s.players[take].side = s.to; s.players[give].side = s.from; } to(s, 'swapped', now);
}
function onward(s: State, now: number) {
  if (s.champ || s.champTeam >= 0 || (!knock(s) && s.n + 1 >= total(s)) || (knock(s) && s.n >= 24)) { crownThem(s); to(s, 'over', now); return; }
  s.n++; if (openSwap(s, now)) return; if (shuffle(s)) mixUp(s); openVote(s, now);
}
function crownThem(s: State) {
  if (sides(s) && !shuffle(s)) { if (s.champTeam < 0) { const l = s.teams.filter(t => !t.out).sort((a, b) => (knock(s) ? b.lives - a.lives : 0) || b.pts - a.pts); s.champTeam = l[1] && l[1].pts === l[0].pts && !knock(s) ? -1 : l[0].id; } return; }
  if (!s.champ) { const l = table(everyone(s), knock(s)); s.champ = l[1] && l[1].pts === l[0].pts && !knock(s) ? '' : l[0].rid; }
}

// ---------- time, and what phones send ----------
function deadline(s: State) { const p = s.phase; return p.k === 'lobby' || p.k === 'over' || p.k === 'away' ? 0 : p.at + T[p.k as 'vote']; }
/** who has something to do just now, and who has done it */
function toDo(s: State): [Player[], (p: Player) => boolean] | null {
  const l = people(s); switch (s.phase.k) {
    case 'vote': return [l, p => own(s.votes, p.rid)];
    case 'ready': return [l, p => s.ready.indexOf(p.rid) >= 0];
    case 'swap': return [l.filter(p => p.side === s.to || p.side === s.from), p => own(p.side === s.to ? s.grab : s.keep, p.rid)];
  } return null;
}
function advance(s: State, now: number) {
  const ph = s.phase, v = s.v, due = deadline(s); if (!due || ph.k === 'lobby') return false; const d = toDo(s), done = !!d && d[0].length > 0 && d[0].every(d[1]) && now - ph.at > T.least;
  if (now < due && !done) return false;
  switch (ph.k) {
    case 'intro': openVote(s, now); break; case 'vote': closeVote(s, now); break; case 'ready': send(s, now); break;
    case 'result': to(s, 'table', now); break; case 'table': onward(s, now); break; case 'swap': closeSwap(s, now); break; case 'swapped': openVote(s, now); break;
  }
  return s.v !== v;
}
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], k = s.phase.k;
  switch (a.k) {
    case 'icon': if (k === 'lobby') { const used = everyone(s).filter(q => q !== p).map(q => q.icon), d = a.d === -1 ? 11 : 1; let i = p.icon; do { i = (i + d) % 12; } while (used.indexOf(i) >= 0 && i !== p.icon); p.icon = i; s.v++; } return;
    case 'side': if (k === 'lobby' && typeof a.to === 'number' && a.to >= 0 && a.to < sides(s) && a.to % 1 === 0) { p.side = a.to; s.v++; } return;
    case 'vote': if (k === 'vote' && typeof a.i === 'number' && own(s.offer, String(a.i))) { s.votes[rid] = a.i; s.v++; } return;
    case 'star': if (k === 'ready' && canStar(s, p)) { s.stars = s.stars.filter(r => r !== rid); if (a.on === true) s.stars.push(rid); s.v++; } return;
    case 'call': if (k === 'ready' && s.line.indexOf(a.id) >= 0 && a.id !== rid) { s.calls[rid] = a.id; s.v++; } return;
    case 'ready': if (k === 'ready' && s.ready.indexOf(rid) < 0) { s.ready.push(rid); s.v++; } return;
    case 'grab': if (k === 'swap' && own(s.players, a.id) && s.players[a.id].side === s.from) { if (p.side === s.to) s.grab[rid] = a.id; else if (p.side === s.from) s.keep[rid] = a.id; else return; s.v++; } return;
  }
}

export function viewFor(s: State, rid: string | null): View {
  const l = everyone(s), k = s.phase.k, me = rid && own(s.players, rid) ? s.players[rid] : null, best = (t: string, f: (p: Player) => number) => { const n = Math.max(0, ...l.map(f)), w = l.filter(p => f(p) === n); return n > 0 && w.length === 1 ? [{ t, rid: w[0].rid, n }] : []; }, d = toDo(s), acts = k === 'swap' ? { ...s.grab, ...s.keep } : {};
  return { game: 'cup', v: s.v, settings: s.settings, phase: s.phase, until: deadline(s), n: s.n, total: total(s), knock: knock(s), sides: sides(s), shuffle: shuffle(s), teams: s.teams, gold: gold(s),
    players: l.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: sideOf(s, p), pts: p.pts, was: p.was, lives: p.lives, ghost: p.ghost, star: p.star, last: p.last, ready: d ? d[1](p) : false })),
    offer: s.offer, votes: s.votes, boss: s.boss, pick: s.pick, line: s.line, bench: s.bench, duels: s.duels, leader: s.leader, news: s.news, lost: s.lost, champ: s.champ, champTeam: s.champTeam,
    awards: k === 'over' ? [...best('Most games won', p => p.wins), ...best('Giant killer', p => p.giants), ...best('Best at calling it', p => p.calls)] : [], from: s.from, to: s.to, deal: s.deal, acted: Object.keys(acts),
    you: me ? { star: s.stars.indexOf(me.rid) >= 0, canStar: canStar(s, me), call: s.calls[me.rid] || '', grab: s.grab[me.rid] || '', keep: s.keep[me.rid] || '' } : null };
}

export const RULES: GameRules<State, View> = {
  id: 'cup', dir: 'cup/', title: 'Tournament Night', tagline: 'Every game counts. Nobody sits still.', maxPlayers: MOST, levels: LEVELS, open: true,
  botNames: ['Tinsel', 'Pickle', 'Nutmeg', 'Clementine', 'Figgy', 'Biscuit', 'Jingle', 'Marzipan', 'Sprout', 'Truffle', 'Cranberry', 'Humbug'],
  settings: [
    { key: 'mode', label: 'Tournament', opts: [{ name: 'Points', small: 'Everyone plays everyone', v: 'score' }, { name: 'Knockout', small: 'Lose your match, lose a life', v: 'knock' }] },
    { key: 'teams', label: 'Play', opts: [{ name: 'Alone', small: 'Each for themselves', v: 0 }, { name: '2 teams', v: 2 }, { name: '3 teams', v: 3 }, { name: '4 teams', v: 4 }] },
    { key: 'games', label: 'Games', opts: [{ name: 'Mix', small: 'Arcade and quiz', v: 'mix' }, { name: 'Arcade', v: 'arcade' }, { name: 'Quiz', v: 'quiz' }] },
    { key: 'length', label: 'Length', opts: [{ name: 'Short', small: '3 games, or 1 life', v: 3 }, { name: 'Medium', small: '5 games, or 2 lives', v: 5 }, { name: 'Long', small: '7 games, or 3 lives', v: 7 }] },
    { key: 'mix', label: 'Teams between games', opts: [{ name: 'Swaps', small: 'Losers grab a winner', v: 'swap' }, { name: 'New teams', small: 'Every game', v: 'shuffle' }, { name: 'No change', v: 'stay' }] },
  ],
  locked: (s, key, v) => (key === 'mix' && !sides(s) ? 'For teams' : key === 'mix' && v === 'shuffle' && knock(s) ? 'Points only' : ''),
  newGame, seated, canStart, start, act, advance, wake, viewFor, next: s => (s.phase.k === 'away' ? playOf(s.pick).dir : ''),
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
