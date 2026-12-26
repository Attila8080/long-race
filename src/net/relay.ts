// Relay client (adapted from Brinkline's RelayClient). Talks to the small WebSocket relay that forwards
// messages between the TV and the phones. Players never connect to each other directly.
// Adds automatic reconnect: iPhones drop the connection when the screen locks, so the client quietly
// reconnects with the same rejoin key (rid) and the TV seats it again.

export const CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY';
export const CODE_LEN = 4;
// Some TV and phone browsers (an LG webOS TV, a phone waking up) leave a new socket stuck in "connecting"
// for ever, or keep a dead one that still claims to be open. Nothing fires, so we watch for both ourselves.
export const LINK_TIMING = {
  connect: 8000,  // a socket still not open after this is thrown away and tried again
  ping: 10000,    // how often we ping the relay
  lost: 12 * 3600e3, // a room we were in is missing (the TV is off, or the relay restarted): keep knocking this long, so the phone is there when the TV is back
  answer: 3000,   // back from a locked screen or another app: a link that doesn't answer a ping this soon is dead
  silent: 30000,  // heard nothing at all (not even a pong) for this long: the link is dead
};

export function cleanCode(s: string) { return s.toUpperCase().split('').filter(ch => CODE_ALPHABET.includes(ch)).join('').slice(0, CODE_LEN); }
export function cleanName(s: string) { return s.replace(/[^\p{L}\p{N} _.\-']/gu, '').trim().slice(0, 16); }

export function newRid() {
  const b = new Uint8Array(12); crypto.getRandomValues(b);
  return [...b].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
}

export type NetEvent =
  | { k: 'welcome'; code: string; you: number; host: number; peers: { id: number; name: string }[] }
  | { k: 'peer'; id: number; name: string }
  | { k: 'gone'; id: number }
  | { k: 'host'; id: number }
  | { k: 'error'; msg: string }
  /** connection lost; reconnecting. host: the room is not there just now, so it is the TV we wait for.
   *  tab: this device opened the game somewhere else too, which has the seat now; wake() takes it back */
  | { k: 'down'; why?: 'host' | 'tab' }
  | { k: 'msg'; from: number; d: any };

export class RelayClient {
  ws: WebSocket | null = null;
  code = ''; you = -1; host = -1;
  onEvent: (e: NetEvent) => void = () => {};
  private closedByMe = false;
  private fatal = false;
  private params: { create?: boolean; code?: string; name: string; rid: string } | null = null;
  /** has been in the room, and since when it has been missing */
  private been = false; private lostAt = 0;
  private retry = 0;
  /** this device has the game open in another tab, which took over: two tabs must not keep throwing each other out */
  private other = false;
  private retryTimer: any = null;
  private pingTimer: any = null;
  private connectTimer: any = null;
  private lastHeard = 0; private askedAt = 0;

  constructor(public url: string) {}
  /** page: which game's page this is. lost: was that hello from a phone on another game's page? (it has been told where to go)
   *  The rest is this device's own room, kept from game to game (handoff.ts): its code, or '' for a new one. forget: that code is no use any more */
  static home: { code(rid: string): string; forget(): void; opened(c: RelayClient, code: string, rid: string): void; page(): string; lost(c: RelayClient, from: number, d: any): boolean } | null = null;
  /** a phone unlocked, back from another app, or back on the Wi-Fi: look at the link at once instead of waiting to find out */
  private back = () => { if (typeof document === 'undefined' || document.visibilityState !== 'hidden') this.wake(); };
  private listen(on: boolean) {
    if (typeof document === 'undefined' || typeof addEventListener === 'undefined') return;
    const f = on ? 'addEventListener' : 'removeEventListener'; document[f]('visibilitychange', this.back); for (const e of ['online', 'pageshow', 'focus']) window[f](e, this.back);
  }

  open(params: { create?: boolean; code?: string; name: string; rid: string }) {
    this.params = params; this.closedByMe = false; this.fatal = false; this.been = false; this.lostAt = 0;
    this.connect(); this.listen(true);
    if (!this.pingTimer) this.pingTimer = setInterval(() => this.heartbeat(), LINK_TIMING.ping);
  }

  private connect() {
    const p = this.params!; clearTimeout(this.retryTimer); this.other = false;
    if (p.create && !this.code && RelayClient.home) this.code = RelayClient.home.code(p.rid);
    const u = new URL(this.url.replace(/\/+$/, '') + '/ws');
    // a host that has a code already comes back into its room instead of making a new one
    if (p.create && !this.code) u.searchParams.set('create', '1');
    else u.searchParams.set('code', this.code || p.code || '');
    if (p.create && this.code) u.searchParams.set('host', '1'); // so a relay that restarted opens the room again under the same code
    u.searchParams.set('name', cleanName(p.name) || 'Player');
    u.searchParams.set('rid', p.rid);
    let ws: WebSocket;
    try { ws = new WebSocket(u.toString()); } catch { this.scheduleRetry(); return; }
    this.ws = ws;
    clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(() => { if (this.ws === ws && ws.readyState === 0) this.drop(ws); }, LINK_TIMING.connect);
    ws.onopen = () => { clearTimeout(this.connectTimer); this.lastHeard = Date.now(); };
    ws.onmessage = ev => {
      this.lastHeard = Date.now();
      let m: any; try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (!m || typeof m !== 'object') return;
      switch (m.k) {
        case 'welcome':
          if (this.params!.create && m.host !== m.you) { this.anew(ws); return; } // somebody else's room has this code now
          this.code = m.code; this.you = m.you; this.host = m.host; this.retry = 0; this.been = true; this.lostAt = 0;
          if (this.params!.create && RelayClient.home) RelayClient.home.opened(this, m.code, this.params!.rid); // before the game says anything of its own
          this.onEvent(m); break;
        case 'peer': case 'gone': this.onEvent(m); break;
        case 'host': this.host = m.id; this.onEvent(m); break;
        case 'error':
          if (/No room|closed|left the game/.test(m.msg) && this.been && !this.params!.create) { if (!this.lostAt) this.lostAt = Date.now(); if (Date.now() - this.lostAt < LINK_TIMING.lost) break; } // the socket closes next, which tries again
          if (/No room/.test(m.msg) && this.params!.create) RelayClient.home?.forget();
          // a room that is gone or full will not come back by retrying
          if (/No room|closed|not valid|full|Removed|left the game/.test(m.msg)) this.fatal = true;
          this.onEvent(m); break;
        case 'm':
          // a phone or watching TV listens to the host only (the relay already enforces this; belt and braces)
          if (this.you !== this.host && m.f !== this.host) break;
          if (this.params!.create && RelayClient.home && RelayClient.home.lost(this, m.f, m.d)) break;
          this.onEvent({ k: 'msg', from: m.f, d: m.d }); break;
      }
    };
    ws.onclose = ev => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.closedByMe || this.fatal) return;
      if (ev && ev.code === 4001) { this.other = true; this.onEvent({ k: 'down', why: 'tab' }); return; }
      this.onEvent(this.lostAt ? { k: 'down', why: 'host' } : { k: 'down' });
      this.scheduleRetry();
    };
    ws.onerror = () => { /* onclose follows */ };
  }

  /** leave this room and open a new one */
  private anew(ws: WebSocket) {
    RelayClient.home?.forget(); this.code = ''; this.ws = null; clearTimeout(this.connectTimer);
    try { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; ws.close(); } catch { /* */ } this.connect();
  }

  /** throw away a socket that hangs or has gone silent, and reconnect as if it had closed */
  private drop(ws: WebSocket) {
    if (this.ws !== ws) return;
    this.ws = null; clearTimeout(this.connectTimer);
    try { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; ws.close(); } catch { /* ignore */ }
    if (this.closedByMe || this.fatal) return;
    this.onEvent({ k: 'down' });
    this.scheduleRetry();
  }
  private heartbeat() {
    const ws = this.ws; if (!ws || ws.readyState !== 1) return;
    if (this.lastHeard && Date.now() - this.lastHeard > LINK_TIMING.silent) { this.drop(ws); return; }
    this.send({ k: 'ping', t: Date.now() });
  }

  private scheduleRetry() {
    const wait = Math.min(this.lostAt && Date.now() - this.lostAt > 120000 ? 12000 : 5000, 500 * 2 ** this.retry++) * (0.8 + Math.random() * 0.4); // not all the phones at the same moment
    this.retryTimer = setTimeout(() => this.connect(), wait);
  }

  // call when the page becomes visible again: reconnect right away instead of waiting for the backoff
  wake() {
    if (this.closedByMe || this.fatal || !this.params) return;
    if (this.ws && this.ws.readyState === 1 && Date.now() - this.lastHeard < LINK_TIMING.silent) {
      // it says it is open, but a phone that slept often finds it isn't: ask, and don't wait long
      const ws = this.ws, asked = Date.now(); if (asked - this.askedAt < 1000) return; this.askedAt = asked; this.send({ k: 'ping', t: asked });
      setTimeout(() => { if (this.ws === ws && this.lastHeard < asked) this.drop(ws); }, LINK_TIMING.answer); return;
    }
    if (this.ws && this.ws.readyState === 0) return; // still trying; the connect timeout looks after a hang
    if (this.ws) { const old = this.ws; this.ws = null; try { old.onclose = null; old.close(); } catch { /* */ } }
    this.retry = 0; this.connect();
  }

  /** how long since anything at all was heard on a link that says it is open */
  get quietFor() { return this.connected && this.lastHeard ? Date.now() - this.lastHeard : 0; }
  /** ask the relay for a sign of life */
  ask() { this.send({ k: 'ping', t: Date.now() }); }
  /** false while another tab of this device has the game: then nothing should reconnect by itself */
  get wanted() { return !this.other; }
  get connected() { return !!this.ws && this.ws.readyState === 1; }
  send(d: any) {
    if (d && (d.t === 'hello' || d.t === 'watch') && RelayClient.home) d = { ...d, page: RelayClient.home.page() };
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(d));
  }
  sendTo(id: number, d: any) { this.send({ ...d, to: id }); }
  close() { this.closedByMe = true; this.listen(false); clearInterval(this.pingTimer); this.pingTimer = null; clearTimeout(this.retryTimer); clearTimeout(this.connectTimer); try { this.ws?.close(); } catch { /* ignore */ } this.ws = null; }
}

// Where the relay lives: ?relay=... on the page URL wins (for testing), then the address baked in at build time.
declare const __RELAY_URL__: string;
export function relayUrl(search = ''): string {
  const q = new URLSearchParams(search).get('relay');
  const built = typeof __RELAY_URL__ === 'string' ? __RELAY_URL__ : '';
  return (q || built || '').trim().replace(/^http/, 'ws');
}
