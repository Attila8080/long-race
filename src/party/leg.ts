// One game of a tournament (src/cup/). The tournament's page writes down who plays what, hands everybody over to that game's own page, and that page,
// through this file, seats them, starts by itself, sends whoever sits out something to do, and takes the result back. Games know nothing about it:
// a line in game.json ("cup", see games.mjs) says which settings make a quick game for it and which number ranks the players at the end.
import type { GameRules, PartyState } from './types';
import { rekey } from '../seat';

export interface LegSeat { id: string; name: string; bot: boolean; level: number; side: string }
/** one line of the result. from: the computer player whose seat, and place in the tournament, this newcomer took over */
export interface LegScore { id: string; name: string; score: number; from?: string }
export interface Leg {
  n: number; at: number; st: 'out' | 'on' | 'back'; dir: string; name: string; set: Record<string, string | number | boolean>; score: string;
  /** what the screens call it: "Game 2 of 5" */ title: string; seats: LegSeat[]; bench: LegSeat[];
  /** whose phone is whose: this game's key to the tournament's */ who: Record<string, string>; from: Record<string, string>;
  /** sides that have used their swap. the warm-up points earned on the bench. who swapped with whom */ used: string[]; warm: Record<string, number>; swaps: { on: string; off: string }[]; out: LegScore[] | null;
}
export interface BenchView { title: string; game: string; seats: { rid: string; name: string; bot: boolean }[]; live: { name: string; pts: number }[]; used: boolean; /** has a place in the tournament already */ known: boolean; warm: number; note: string }

const KEY = 'xmas.leg', ME = 'cup.rid';
export function readLeg(): Leg | null { try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); return l && Array.isArray(l.seats) ? l : null; } catch { return null; } }
export function writeLeg(l: Leg | null) { try { if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch { /* no DOM, or private mode */ } }
/** this phone's own key in every tournament, whatever game it is in */
export function myCupKey(make: () => string) { try { let k = localStorage.getItem(ME); if (!k) localStorage.setItem(ME, (k = make())); return k; } catch { return ''; } }
/** "all.right" is player.all.right */
const dig = (o: any, path: string) => { for (const k of path.split('.')) o = o && typeof o === 'object' ? o[k] : undefined; return typeof o === 'number' && isFinite(o) ? o : null; };
/** what everybody has so far. The public view first, because some games only add things up there */
export function scores(G: GameRules, s: PartyState, path: string): Record<string, number> {
  const v: any = G.viewFor(s, null), o: Record<string, number> = {};
  for (const r of Object.keys(s.players)) { const p = v.players.filter((x: any) => x.rid === r)[0]; o[r] = (dig(p, path) ?? dig(s.players[r], path) ?? 0) + (v.phase.k === 'over' && v.winner === r ? 1e6 : 0); } return o;
}
export const LEG = { wait: 16000, over: 11000 };
export const CHEERS = ['👏', '🎉', '🔥', '😱', '😂', '👻', '🥕', '❤️'];

/** what host.ts asks of it */
export class LegHost {
  private opened = Date.now(); private overAt = 0; private lastBench = new Map<number, string>(); private benchAt = 0;
  /** connections of whoever is on the bench: their key here, and in the tournament */
  bench = new Map<number, { rid: string; id: string; name: string }>();
  private el: HTMLElement | null = null; private cheered = new Map<number, number>();
  constructor(private G: GameRules, public leg: Leg, private o: { headless: boolean; send(to: number, m: any): void; leave(): void }) {}

  /** a lobby with everybody already in their seats, each waiting for its phone */
  fill(): PartyState {
    const G = this.G, l = this.leg, s = G.newGame();
    for (const k of Object.keys(l.set)) { const o = G.settings.filter(x => x.key === k)[0]; if (o && o.opts.some(x => x.v === l.set[k])) s.settings[k] = l.set[k]; }
    l.seats.forEach((p, i) => { s.players[p.id] = { rid: p.id, name: p.name, bot: p.bot, level: Math.min(p.level, G.levels.length - 1), online: p.bot, joined: i + 1, offAt: p.bot ? 0 : Date.now() }; G.seated(s, p.id); });
    l.st = 'on'; this.keep(); return s;
  }
  keep() { this.leg.at = Date.now(); writeLeg(this.leg); }
  /** a phone says hello. The game to go on with; 'bench' if it sits this one out; null when it has a seat here already */
  hello(from: number, rid: string, me: string, name: string, s: PartyState): PartyState | 'bench' | null {
    const l = this.leg; if (s.players[rid]) { this.bench.delete(from); return null; }
    const norm = (t: string) => t.trim().toLowerCase(), free = (p: LegSeat) => !p.bot && !!s.players[p.id];
    const seat = l.seats.filter(p => p.id === me && free(p))[0] || (l.bench.some(p => p.id === me) ? undefined : l.seats.filter(p => free(p) && norm(p.name) === norm(name))[0]);
    if (seat) { const n = rekey(s, seat.id, rid); n.v++; l.who[rid] = seat.id; this.keep(); this.bench.delete(from); return n; }
    this.bench.set(from, { rid, id: me || rid, name }); this.lastBench.delete(from); this.tell(s, true); return 'bench';
  }
  /** a lost phone was let back in under a new key */
  moved(was: string, now: string) { this.leg.who[now] = this.leg.who[was] || was; this.keep(); }
  private idOf(rid: string) { return this.leg.who[rid] || rid; }
  private side(id: string) { const p = this.leg.seats.concat(this.leg.bench).filter(x => x.id === id)[0]; return p ? p.side : ''; }
  /** whose seat somebody on the bench may take: once a game a team-mate's, or a computer player's on the same side */
  private swapsFor(id: string, s: PartyState) {
    if (s.phase.k === 'lobby' || s.phase.k === 'over') return []; const side = this.side(id), known = this.leg.bench.some(p => p.id === id);
    const mine = this.o.headless ? myCupKey(() => '') : ''; // the phone that runs the game has to stay in it
    return Object.keys(s.players).filter(r => { if (mine && this.idOf(r) === mine) return false; const p = s.players[r], q = this.side(this.idOf(r)); return known ? (side ? q === side && this.leg.used.indexOf(side) < 0 : p.bot) : p.bot; }).map(r => ({ rid: r, name: s.players[r].name, bot: s.players[r].bot }));
  }
  /** somebody on the bench goes in for somebody playing, whose phone goes to the bench instead */
  swap(from: number, seat: unknown, s: PartyState, peers: Map<number, string>): PartyState | null {
    const b = this.bench.get(from), l = this.leg; if (!b || typeof seat !== 'string' || !this.swapsFor(b.id, s).some(x => x.rid === seat)) return null;
    const off = this.idOf(seat), was = s.players[seat], wasBot = was.bot, offName = was.name, n = rekey(s, seat, b.rid), p = n.players[b.rid]; p.name = b.name; p.bot = false; p.online = true; n.v = s.v + 1;
    l.who[b.rid] = b.id; const known = l.bench.filter(x => x.id === b.id)[0];
    if (wasBot && !known) { l.from[b.id] = off; l.seats.push({ id: b.id, name: b.name, bot: false, level: 1, side: this.side(off) }); }
    else { l.swaps.push({ on: b.id, off }); if (known && known.side) l.used.push(known.side); l.seats.push({ ...(known || { id: b.id, name: b.name, bot: false, level: 1, side: '' }) }); l.bench = l.bench.filter(x => x.id !== b.id); const o = l.seats.filter(x => x.id === off)[0]; if (o) l.bench.push(o); }
    l.seats = l.seats.filter(x => x.id !== off); this.bench.delete(from); peers.forEach((r, i) => { if (r === seat) { peers.delete(i); this.bench.set(i, { rid: seat, id: off, name: offName }); } });
    peers.set(from, b.rid); this.keep(); this.say(`${b.name} is in for ${offName}!`); this.tell(n, true); return n;
  }
  /** what else the bench sends */
  extra(from: number, m: any, s: PartyState) {
    const b = this.bench.get(from); if (!b) return;
    if (m.t === 'warm' && typeof m.n === 'number') { const n = Math.max(0, Math.min(3, Math.floor(m.n))); if (n > (this.leg.warm[b.id] || 0)) { this.leg.warm[b.id] = n; this.keep(); this.tell(s, true); } }
    if (m.t === 'cheer' && CHEERS.indexOf(m.e) >= 0) { const t = Date.now(); if (t - (this.cheered.get(from) || 0) > 700) { this.cheered.set(from, t); this.cheer(m.e, b.name); } }
  }
  private note(id: string) { const w = this.leg.swaps.filter(x => x.off === id).pop(), p = w && this.leg.seats.filter(x => x.id === w.on)[0]; return p ? `${p.name} has gone in for you. You both get the points` : ''; }
  left(from: number) { this.bench.delete(from); this.lastBench.delete(from); }
  /** the bench hears how the game is going, every few seconds and only when something is new */
  tell(s: PartyState, now = false) {
    if (!this.bench.size || (!now && Date.now() - this.benchAt < 3000)) return; this.benchAt = Date.now(); const l = this.leg, sc = s.phase.k === 'lobby' || s.phase.k === 'over' ? {} : scores(this.G, s, l.score);
    const live = Object.keys(sc).map(r => ({ name: s.players[r].name, pts: sc[r] })).sort((a, b) => b.pts - a.pts);
    this.bench.forEach((b, to) => { const v: BenchView = { title: l.title, game: l.name, seats: this.swapsFor(b.id, s), live, used: l.used.indexOf(this.side(b.id)) >= 0, known: l.bench.some(p => p.id === b.id), warm: l.warm[b.id] || 0, note: this.note(b.id) }, k = JSON.stringify(v); if (this.lastBench.get(to) === k) return; this.lastBench.set(to, k); this.o.send(to, { t: 'bench', d: v }); });
  }
  /** called all the time. 'start' when everybody is here, or has had long enough */
  tick(s: PartyState): 'start' | '' {
    const t = Date.now(), ph = s.phase.k, people = Object.keys(s.players).map(k => s.players[k]).filter(p => !p.bot), here = people.filter(p => p.online).length; this.tell(s);
    if (ph === 'lobby') { this.rib(`${this.leg.title}: ${this.leg.name}`, here < people.length ? `Waiting for phones: ${here} of ${people.length}` : 'Here we go'); return (here === people.length && t - this.opened > 2500) || (here && t - this.opened > LEG.wait) ? 'start' : ''; }
    if (ph === 'over') {
      if (!this.leg.out) this.done(s); if (!this.overAt) this.overAt = t; const n = Math.ceil((LEG.over - (t - this.overAt)) / 1000);
      this.rib(this.leg.title + ' is over', '', `On to the table <span>(${Math.max(0, n)})</span>`); if (n <= 0) this.go(); return '';
    }
    this.rib('', ''); return '';
  }
  /** the result, written down as soon as the game is over */
  private done(s: PartyState) {
    const sc = scores(this.G, s, this.leg.score); this.leg.out = Object.keys(s.players).map(r => { const id = this.idOf(r); return { id, name: s.players[r].name, score: sc[r], ...(this.leg.from[id] ? { from: this.leg.from[id] } : {}) }; }); this.keep();
  }
  private gone = false;
  /** back to the tournament. Without a result the game doesn't count */
  go() { if (this.gone) return; this.gone = true; this.leg.st = 'back'; this.keep(); this.o.leave(); }
  /** one line for the phones */
  line(s: PartyState) { return s.phase.k === 'lobby' ? `${this.leg.title}. It starts by itself when everyone is here.` : s.phase.k === 'over' ? 'Next: the tournament table.' : ''; }

  // ---------- on a TV: a ribbon, news and cheers over the game's own picture ----------
  private was = '';
  private box() { if (this.o.headless || typeof document === 'undefined') return null; if (!this.el) { this.el = document.createElement('div'); this.el.id = 'cuprib'; this.el.innerHTML = '<div class="crib" hidden></div><div class="cnews" hidden></div>'; document.body.appendChild(this.el); this.el.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) this.go(); }); } return this.el; }
  private rib(a: string, b: string, button = '') {
    const el = this.box(), k = [a, b, button].join('|'); if (!el || k === this.was) return; const same = !!button && this.was.split('|')[0] === a; this.was = k; const r = el.firstElementChild as HTMLElement; r.hidden = !a; if (!a) return;
    if (same) { r.querySelector('button')!.innerHTML = button; return; }
    r.innerHTML = `<b></b><span></span>${button ? `<button class="tvbtn go">${button}</button>` : ''}`; r.querySelector('b')!.textContent = a; r.querySelector('span')!.textContent = b; const x = r.querySelector('button'); if (x) x.focus();
  }
  private newsT: any = 0;
  private say(t: string) { const el = this.box(); if (!el) return; const n = el.children[1] as HTMLElement; n.textContent = t; n.hidden = false; clearTimeout(this.newsT); this.newsT = setTimeout(() => { n.hidden = true; }, 4500); }
  private cheer(e: string, who: string) { const el = this.box(); if (!el || el.children.length > 9) return; const c = document.createElement('div'); c.className = 'cheer'; c.style.left = (Math.random() < 0.5 ? 1 + Math.random() * 5 : 90 + Math.random() * 5) + '%'; c.innerHTML = `<i>${e}</i><small></small>`; c.lastElementChild!.textContent = who; el.appendChild(c); setTimeout(() => c.remove(), 3200); }
}
