// Controllers paired to the TV itself (or to the computer that is the TV). Each is a player with no phone: press A in the lobby and you are in. What it does
// goes straight into the game on this screen, so there is no link for it to be late on. A game joins in by saying which buttons it has just now
// (GameRules.pad); everything else here is the same for all of them.
import { B, addTaker, canRead, pads, rumble, type Xpad } from '../xbox';
import { rekey } from '../seat';
import { esc } from '../panel';
import { face, keysFor, shape, type PadMsg } from './pad';
import { setOnline, sit } from './seats';
import type { GameRules, PadNow, PartyState } from './types';

/** a seat that belongs to a controller on this TV */
export const isCouch = (rid: string) => /^xbox\d/.test(rid);
const NAMES = 'xbox.names', NAME = 'xbox.name.';
const read = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const names = (): string[] => { try { const l = JSON.parse(read(NAMES) || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string') : []; } catch { return []; } };
/** somebody joined with a phone: a name a controller can have another day */
export function metName(n: string) { if (!n) return; const l = names(); if (l[0] !== n) write(NAMES, JSON.stringify([n, ...l.filter(x => x !== n)].slice(0, 14))); }

export interface CouchHost { get(): PartyState; put(s: PartyState): void; now(): number; /** one game of a tournament: those are for phones */ leg(): boolean; act(a: string): void; leave(rid: string): void; changed(): void }

export class Couch {
  private el = document.createElement('div'); private html = ''; private driver = -1; private phase = ''; private playAt = 0;
  private in = new Map<number, { key: string; n: number[]; said: string }>();
  constructor(private G: GameRules, private h: CouchHost) {
    this.el.id = 'couch'; this.el.hidden = true; document.body.appendChild(this.el); addTaker(p => this.take(p)); setInterval(() => this.tick(), 200);
  }
  private last = { i: 0, at: 0 };
  /** whoever just chose to play alone with a controller is the one who plays */
  sitLast() { const { i, at } = this.last; if (Date.now() - at < 1000 && sit(this.G, this.h.get(), 'xbox' + i, this.nameFor(i)) === 'in') this.h.changed(); }
  /** how it is going, for Settings */
  report() { const l = pads(), s = this.h.get(); return !canRead() ? "This TV's browser can't read controllers" : !l.length ? 'No controller seen: pair one, then press its A button' : 'Controllers: ' + l.map(p => { const q = s.players['xbox' + p.i], on = p.held.map((h, k) => (h ? k : -1)).filter(k => k >= 0); return (q ? q.name : 'number ' + (p.i + 1)) + (on.length ? ` (button ${on.join(', ')})` : ''); }).join(', '); }

  private take(p: Xpad): boolean {
    const G = this.G, h = this.h, s = h.get(), rid = 'xbox' + p.i, me = s.players[rid], ph = s.phase.k, cover = !!document.querySelector('#start,.pnl,#resume'); if (h.leg()) return false; if (p.hit[B.a]) this.last = { i: p.i, at: Date.now() };
    if (ph !== this.phase) { this.phase = ph; this.playAt = h.now(); pads().forEach(q => { q.moved = false; }); p.moved = false; }
    if (!cover && this.driver >= 0) this.driver = -1;
    if (me && !me.online) { setOnline(s, rid, true, h.now()); h.changed(); }
    const live = ph !== 'lobby' && ph !== 'over', now = live && me && G.pad ? G.pad(s) : null;
    if (live) {
      if (!me) { if (cover || !p.hit[B.a]) return false; return this.step(p, rid); }
      if (cover && this.driver === p.i) return false;
      if (now) this.play(p, rid, now); else this.in.delete(p.i);
      if (p.hit[B.menu] && !cover) { if (now) this.play(p, rid, now, true); this.driver = p.i; p.moved = false; (document.querySelector('.corner [data-a=quit]') as HTMLElement | null)?.click(); return true; }
      if (!now && !cover) this.pick(p, rid); return true;
    }
    this.in.delete(p.i); if (cover) return false;
    if (ph === 'over') { if (p.hit[B.menu]) { h.act('again'); return true; } return !p.moved && p.hit[B.a]; } // whoever is still hammering A hasn't asked for anything
    if (!me) { if (!p.hit[B.a]) return false; if (sit(G, s, rid, this.nameFor(p.i)) === 'in') { rumble(p); h.changed(); } return true; }
    if (p.hit[B.menu]) { if (!G.canStart(s)) h.act('start'); return true; }
    if (p.hit[B.view]) { h.leave(rid); h.changed(); return true; }
    if (p.hit[B.y]) { this.rename(p.i, rid); return true; }
    if (this.pick(p, rid)) return true;
    return !p.moved && p.hit[B.a];
  }
  /** in the middle of a game: the seat of a controller that went away, or a computer player's */
  private step(p: Xpad, rid: string) {
    const s = this.h.get(), l = Object.values(s.players), q = l.filter(x => isCouch(x.rid) && !x.online)[0] || l.filter(x => x.bot)[0]; if (!q) return false;
    const mine = !q.bot, n = rekey(s, q.rid, rid), me = n.players[rid]; me.bot = false; me.online = true; if (!mine) me.name = this.nameFor(p.i); n.v = s.v + 1; this.h.put(n); rumble(p); this.h.changed(); return true;
  }
  private pick(p: Xpad, rid: string) { const k = p.hit[B.lb] ? 'left' : p.hit[B.rb] ? 'right' : p.hit[B.x] ? 'x' : '', s = this.h.get(), a = k && this.G.padPick ? this.G.padPick(s, rid, k) : null; if (a) { this.G.act(s, rid, a, this.h.now()); this.h.changed(); } return !!a; }
  private free(n: string, rid: string) { return !Object.values(this.h.get().players).some(q => q.rid !== rid && q.name === n); }
  private nameFor(i: number) { const n = read(NAME + i); return n && this.free(n, 'xbox' + i) ? n : 'P' + (i + 1); }
  /** there is nothing to type on, so Y goes round the names of everybody who has played here with a phone */
  private rename(i: number, rid: string) { const p = this.h.get().players[rid], l = ['P' + (i + 1), ...names()].filter(n => n === p.name || this.free(n, rid)); p.name = l[(l.indexOf(p.name) + 1) % l.length]; write(NAME + i, p.name); this.h.get().v++; this.h.changed(); }

  private play(p: Xpad, rid: string, now: PadNow, still = false) {
    const s = this.h.get(); let c = this.in.get(p.i);
    const put = (m: PadMsg) => this.G.act(s, rid, { ...m, ...now.extra }, this.h.now());
    if (!c || c.key !== now.key) { c = { key: now.key, n: now.buttons.map(() => 0), said: '' }; this.in.set(p.i, c); put({ k: 'pad', x: 0, y: 0, b: 0, n: c.n.slice() }); } // where the counting starts from
    const keys = keysFor(now.buttons, now.taps); let b = 0; keys.forEach((l, k) => { if (l.some(q => p.hit[q])) c!.n[k] = (c!.n[k] + 1) % 100; if (l.some(q => p.held[q])) b |= 1 << k; });
    const [x, y] = still || now.taps ? [0, 0] : shape(p.x, p.y, now.notches || 4, !!now.four), m: PadMsg = { k: 'pad', x, y, b: still || now.taps ? 0 : b, n: c.n.slice() }, k = s.phase.k + JSON.stringify(m);
    if (k !== c.said) { c.said = k; put(m); }
  }

  // ---------- what the TV says about it ----------
  private tick() {
    const s = this.h.get(), G = this.G, l = pads(), ph = s.phase.k; for (const q of Object.values(s.players)) if (isCouch(q.rid) && q.online && !l.some(p => 'xbox' + p.i === q.rid)) { setOnline(s, q.rid, false, this.h.now()); this.h.changed(); }
    const mine = Object.values(s.players).filter(q => isCouch(q.rid)), live = ph !== 'lobby' && ph !== 'over', now = live && G.pad ? G.pad(s) : null, age = this.h.now() - this.playAt; let t = '';
    const b = (k: string, w: string) => `<span>${k.split(' ').map(x => `<i class="x${x.toLowerCase()}">${x}</i>`).join('')}${esc(w)}</span>`;
    if (!canRead() || this.h.leg() || document.getElementById('start')) t = '';
    else if (ph === 'lobby') t = mine.length ? `<b>🎮 ${mine.map(q => esc(q.name)).join(', ')}</b>${b('☰', 'Start the game')}${b('Y', 'Change name')}${(G.padWords ? G.padWords(s) : []).map(w => b(w[0], w[1])).join('')}${b('A', 'One more joins')}` : l.length ? `<b>🎮 Controller ready</b>${b('A', 'Join the game')}` : `<b>🎮 Xbox controller?</b><span>Pair it with this screen, then press</span>${b('A', 'to join')}`;
    else if (ph === 'over') t = mine.length ? b('☰', 'Play again') : '';
    else if (mine.length && now && (now.soon || age < 5000)) { const who = now.role ? mine.map(q => [q.name, now.role!(q.rid)]) : []; t = `<b>🎮</b>${now.buttons.map((q, i) => b(face(keysFor(now.buttons, now.taps)[i][0]), q.label.replace(/[◀▶]/g, '').trim())).join('')}${!now.soon && new Set(who.map(w => w[1])).size ? who.map(w => `<span><em>${esc(w[0])}</em>&nbsp;is the ${esc(w[1])}</span>`).join('') : ''}`; }
    else if (mine.length && ph === 'result' && G.padWords) t = G.padWords(s).map(w => b(w[0], w[1])).join('');
    const h = (ph === 'lobby' ? 'lob|' : '|') + t; if (h === this.html) return; this.html = h; this.el.className = ph === 'lobby' ? 'lob' : ''; this.el.innerHTML = t; this.el.hidden = !t;
  }
}
