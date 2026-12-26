// Getting back into a seat, and getting into a game that is already going. For every game, on its host.
//   Someone whose phone lost its place (another browser, a private tab, a borrowed phone) types the same name and has their own seat back.
//   Anyone else who turns up in the middle can take over a computer player, or a player whose phone has gone, or wait for the next game.
type P = { rid: string; name: string; bot?: any; online: boolean; offAt?: number };
type S = { phase: { k: string }; players: Record<string, any>; v: number };
export type OpenSeat = { rid: string; name: string; bot: boolean; /** it has this newcomer's name, though its phone still seems to be here */ same?: boolean };

const norm = (n: string) => String(n || '').trim().toLowerCase();
const started = (s: S) => s.phase.k !== 'lobby' && s.phase.k !== 'over';

/** the same game, with one player's key changed wherever it stands: as a key, as a value, or inside a longer one */
export function rekey<T>(x: T, from: string, to: string): T {
  const re = new RegExp('(^|[^A-Za-z0-9-])' + from.replace(/[^A-Za-z0-9-]/g, '\\$&') + '(?![A-Za-z0-9-])', 'g'), str = (t: string) => (t.indexOf(from) < 0 ? t : t.replace(re, (_, a) => a + to));
  const walk = (v: any): any => {
    if (typeof v === 'string') return str(v); if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(walk);
    const o: any = {}; for (const k of Object.keys(v)) o[str(k)] = walk(v[k]); return o;
  };
  return walk(x);
}

/** the seat whose player has dropped out and has this name, or '' */
export function lostSeat(s: S, rid: string, name: string) {
  if (s.players[rid] || !norm(name)) return ''; const l = (Object.values(s.players) as P[]).filter(p => !p.bot && !p.online && norm(p.name) === norm(name)); return l.length === 1 ? l[0].rid : '';
}

/** the people at the door of a game that has started */
export class Door {
  private at = new Map<number, { rid: string; name: string; told: string }>();
  constructor(private send: (to: number, m: any) => void) {}
  get size() { return this.at.size; }
  add(id: number, rid: string, name: string, s: S) { this.at.set(id, { rid, name, told: '' }); this.tell(s); }
  leave(id: number) { this.at.delete(id); }
  clear() { this.at.clear(); }
  /** the next lobby is open: everyone who was waiting */
  empty() { const l = Array.from(this.at); this.at.clear(); return l; }
  private seats(s: S, name: string): OpenSeat[] {
    if (!started(s)) return [];
    return (Object.values(s.players) as P[]).filter(p => p.bot || !p.online || norm(p.name) === norm(name)).map(p => ({ rid: p.rid, name: p.name, bot: !!p.bot, ...(!p.bot && p.online ? { same: true } : {}) }));
  }
  /** what can be had just now, to whoever hasn't heard it yet */
  tell(s: S) {
    this.at.forEach((w, id) => { const seats = this.seats(s, w.name), k = JSON.stringify(seats) + s.phase.k; if (k !== w.told) { w.told = k; this.send(id, { t: 'wait', seats }); } });
  }
  /** a newcomer picked a seat. The game to go on with, or null if that seat can't be had. Whoever's phone was still in it goes to the door */
  take<T extends S>(id: number, seat: unknown, s: T, peers: Map<number, string>): T | null {
    const w = this.at.get(id); if (!w || typeof seat !== 'string' || s.players[w.rid] || !this.seats(s, w.name).some(x => x.rid === seat)) return null;
    const n = rekey(s, seat, w.rid), p = n.players[w.rid]; p.bot = false; p.online = true; p.name = w.name || p.name; n.v = s.v + 1;
    peers.forEach((r, i) => { if (r === seat) { peers.delete(i); this.at.set(i, { rid: seat, name: p.name, told: '' }); } });
    this.at.delete(id); peers.set(id, w.rid); this.tell(n); return n;
  }
}

const esc = (t: string) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** the newcomer's phone (data-a="take", data-r = the seat) */
export function doorHtml(seats: OpenSeat[]) {
  const row = (l: OpenSeat[], what: (x: OpenSeat) => string) => l.map(x => `<button class="big alt" data-a="take" data-r="${esc(x.rid)}">${what(x)}</button>`).join('');
  const people = seats.filter(x => !x.bot), bots = seats.filter(x => x.bot);
  return `<div class="card center door"><p class="prompt">This game has already started</p>
    ${people.length ? `<p>Were you playing? Carry on where you left off.</p>${row(people, x => `I'm ${esc(x.name)}<small>${x.same ? 'From another phone or tab' : 'Take this seat back'}</small>`)}` : ''}
    ${bots.length ? `<p>${people.length ? 'Or join' : 'Join'} in now. Whose place will you take?</p><div class="bots">${row(bots, x => esc(x.name))}</div>` : ''}
    <p class="hint">${seats.length ? 'Or keep' : 'Keep'} this page open: you'll get a seat of your own when the next game starts.</p></div>`;
}
