// Relay room logic, shared by the Cloudflare Worker (production) and the Node server (local tests).
// Adapted from Brinkline's relay. It is deliberately dumb: it knows room codes, nicknames and
// connection ids, and forwards JSON messages between the people in one room. It stores nothing
// and logs nothing. The TV (the host) holds the game; phones only send choices.
//
// Changes from Brinkline for The Long Race:
//  - up to 16 connections per room (the TV plus a phone for everyone at the table)
//  - rooms never lock: a phone that dropped (an iPhone locks its screen) joins again at any time,
//    and the host recognises it by its rejoin key (rid)
//  - the host can drop and come back too: a connection that brings the host's rid becomes host again,
//    and the room waits HOST_GRACE_MS for it before closing
//  - a message with a numeric "to" goes only to that connection (secret cards, per-phone views)
//  - only the host talks to everyone: anything another connection sends goes to the host alone

export const CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY'; // keep in sync with src/net/relay.ts
export const CODE_LEN = 4;
export const MAX_PEERS = 16;
export const MAX_MSG_BYTES = 32 * 1024;
export const MSG_RATE = 30;        // messages per second allowed per connection
export const MSG_BURST = 120;
export const IDLE_MS = 30 * 60 * 1000;        // a room nobody talks in for 30 minutes closes
export const MAX_AGE_MS = 8 * 60 * 60 * 1000; // no room lives longer than 8 hours
export const HOST_GRACE_MS = 10 * 60 * 1000;  // a room without its host waits this long for it

export interface Sock { send(s: string): void; close(code?: number, reason?: string): void }

export function randomCode() {
  const b = new Uint8Array(CODE_LEN);
  crypto.getRandomValues(b);
  return [...b].map(x => CODE_ALPHABET[x % CODE_ALPHABET.length]).join('');
}
export function validCode(c: string | null) { return !!c && c.length === CODE_LEN && [...c].every(ch => CODE_ALPHABET.includes(ch)); }
export function cleanName(s: string | null) {
  const n = (s || '').replace(/[^\p{L}\p{N} _.\-']/gu, '').trim().slice(0, 16);
  return n || 'Player';
}
export function cleanRid(s: string | null) { return (s || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 32); }

interface PeerConn { id: number; name: string; rid: string; sock: Sock; tokens: number; last: number }

export class Room {
  peers = new Map<number, PeerConn>();
  nextId = 1;
  host = -1;
  hostRid = '';
  hostLeftAt = 0;
  created = Date.now();
  lastActive = Date.now();
  closed = false;

  constructor(public code: string, public rate = MSG_RATE, public burst = MSG_BURST) {}

  get empty() { return this.peers.size === 0; }

  private sendTo(p: PeerConn, m: unknown) { try { p.sock.send(JSON.stringify(m)); } catch { /* gone */ } }
  private broadcast(m: unknown, except = -1) { const s = JSON.stringify(m); for (const p of this.peers.values()) if (p.id !== except) { try { p.sock.send(s); } catch { /* gone */ } } }

  static refuse(sock: Sock, msg: string) {
    try { sock.send(JSON.stringify({ k: 'error', msg })); } catch { /* ignore */ }
    try { sock.close(4000, msg.slice(0, 100)); } catch { /* ignore */ }
  }

  /** a TV back after the relay restarted: its room is gone, so it opens again under the code everyone already has */
  static canRevive(q: URLSearchParams) { return q.get('host') === '1' && !!cleanRid(q.get('rid')) && validCode(q.get('code')); }

  // returns the new peer id, or -1 if refused
  join(sock: Sock, rawName: string | null, creating: boolean, rawRid: string | null = ''): number {
    if (this.closed) { Room.refuse(sock, 'That room has closed'); return -1; }
    if (!creating && this.host < 0 && !this.hostRid) { Room.refuse(sock, 'No room with that code'); return -1; }
    const rid = cleanRid(rawRid);
    // the same device coming back: drop its old, half-dead connection first
    if (rid) for (const q of [...this.peers.values()]) if (q.rid === rid) { try { q.sock.close(4001, 'Replaced'); } catch { /* */ } this.leave(q.id); }
    if (this.peers.size >= MAX_PEERS) { Room.refuse(sock, 'That room is full'); return -1; }
    const p: PeerConn = { id: this.nextId++, name: cleanName(rawName), rid, sock, tokens: this.burst, last: Date.now() };
    const becomesHost = creating || (!!rid && rid === this.hostRid);
    if (creating) this.hostRid = rid;
    this.peers.set(p.id, p);
    if (becomesHost) { this.host = p.id; this.hostLeftAt = 0; }
    this.lastActive = Date.now();
    this.sendTo(p, { k: 'welcome', code: this.code, you: p.id, host: this.host, peers: [...this.peers.values()].map(q => ({ id: q.id, name: q.name })) });
    this.broadcast({ k: 'peer', id: p.id, name: p.name }, p.id);
    if (becomesHost && !creating) this.broadcast({ k: 'host', id: p.id }, p.id);
    return p.id;
  }

  message(id: number, raw: string | ArrayBuffer) {
    const p = this.peers.get(id); if (!p) return;
    const now = Date.now();
    p.tokens = Math.min(this.burst, p.tokens + ((now - p.last) / 1000) * this.rate); p.last = now;
    if (--p.tokens < 0) { this.kick(id, 'Too many messages'); return; }
    if (typeof raw !== 'string' || raw.length > MAX_MSG_BYTES) { this.kick(id, 'Message too large'); return; }
    let d: any; try { d = JSON.parse(raw); } catch { return; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    this.lastActive = now;
    if (d.k === 'kick') { if (id === this.host && d.id !== id && this.peers.has(d.id)) this.kick(d.id, 'Removed by the host'); return; }
    if (d.k === 'ping') { this.sendTo(p, { k: 'pong', t: d.t }); return; }
    // players' phones and watching TVs only ever talk to the host: whatever they send goes to the host alone,
    // so nobody in the room can fake the host's screens, send phones away, or message another phone
    if (id !== this.host) {
      const h = this.peers.get(this.host);
      if (h) this.sendTo(h, { k: 'm', f: id, d });
      return;
    }
    if (typeof d.to === 'number') {
      const q = this.peers.get(d.to);
      if (q && q.id !== id) this.sendTo(q, { k: 'm', f: id, d });
      return;
    }
    this.broadcast({ k: 'm', f: id, d }, id);
  }

  kick(id: number, why: string) {
    const p = this.peers.get(id); if (!p) return;
    Room.refuse(p.sock, why);
    this.leave(id);
  }

  leave(id: number) {
    if (!this.peers.delete(id)) return;
    this.broadcast({ k: 'gone', id });
    if (id === this.host) { this.host = -1; this.hostLeftAt = Date.now(); }
  }

  close(why: string) {
    this.closed = true;
    for (const p of [...this.peers.values()]) Room.refuse(p.sock, why);
    this.peers.clear();
  }

  // call now and then; true when the room should go away
  expired(now = Date.now()) {
    if (this.closed) return true;
    if (this.host < 0 && this.hostLeftAt && now - this.hostLeftAt > HOST_GRACE_MS) { this.close('The TV left the game'); return true; }
    if (now - this.lastActive > IDLE_MS) { this.close('Room closed after 30 idle minutes'); return true; }
    if (now - this.created > MAX_AGE_MS) { this.close('Room closed after 8 hours'); return true; }
    return false;
  }
}

// Best-effort per-address limit on opening connections (stops code guessing and floods).
// Addresses are kept in memory for one minute only, never stored or logged.
// A whole family shares one home address, and phones reconnect often, so the limit is generous.
export class ConnLimiter {
  hits = new Map<string, { n: number; t: number }>();
  constructor(public perMinute = 60) {}
  allow(addr: string, now = Date.now()) {
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (now - v.t > 60000) this.hits.delete(k);
    const h = this.hits.get(addr);
    if (!h || now - h.t > 60000) { this.hits.set(addr, { n: 1, t: now }); return true; }
    return ++h.n <= this.perMinute;
  }
}
