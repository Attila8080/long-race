// Relay client (adapted from Brinkline's RelayClient). Talks to the small WebSocket relay that forwards
// messages between the TV and the phones. Players never connect to each other directly.
// Adds automatic reconnect: iPhones drop the connection when the screen locks, so the client quietly
// reconnects with the same rejoin key (rid) and the TV seats it again.

export const CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY';
export const CODE_LEN = 4;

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
  | { k: 'down' }          // connection lost; reconnecting
  | { k: 'msg'; from: number; d: any };

export class RelayClient {
  ws: WebSocket | null = null;
  code = ''; you = -1; host = -1;
  onEvent: (e: NetEvent) => void = () => {};
  private closedByMe = false;
  private fatal = false;
  private params: { create?: boolean; code?: string; name: string; rid: string } | null = null;
  private retry = 0;
  private retryTimer: any = null;
  private pingTimer: any = null;

  constructor(public url: string) {}

  open(params: { create?: boolean; code?: string; name: string; rid: string }) {
    this.params = params; this.closedByMe = false; this.fatal = false;
    this.connect();
    if (!this.pingTimer) this.pingTimer = setInterval(() => this.send({ k: 'ping', t: Date.now() }), 20000);
  }

  private connect() {
    const p = this.params!; clearTimeout(this.retryTimer);
    const u = new URL(this.url.replace(/\/+$/, '') + '/ws');
    // a host that has a code already comes back into its room instead of making a new one
    if (p.create && !this.code) u.searchParams.set('create', '1');
    else u.searchParams.set('code', this.code || p.code || '');
    u.searchParams.set('name', cleanName(p.name) || 'Player');
    u.searchParams.set('rid', p.rid);
    let ws: WebSocket;
    try { ws = new WebSocket(u.toString()); } catch { this.scheduleRetry(); return; }
    this.ws = ws;
    ws.onmessage = ev => {
      let m: any; try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (!m || typeof m !== 'object') return;
      switch (m.k) {
        case 'welcome': this.code = m.code; this.you = m.you; this.host = m.host; this.retry = 0; this.onEvent(m); break;
        case 'peer': case 'gone': this.onEvent(m); break;
        case 'host': this.host = m.id; this.onEvent(m); break;
        case 'error':
          // a room that is gone or full will not come back by retrying
          if (/No room|closed|not valid|full|Removed|left the game/.test(m.msg)) this.fatal = true;
          this.onEvent(m); break;
        case 'm': this.onEvent({ k: 'msg', from: m.f, d: m.d }); break;
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.closedByMe || this.fatal) return;
      this.onEvent({ k: 'down' });
      this.scheduleRetry();
    };
    ws.onerror = () => { /* onclose follows */ };
  }

  private scheduleRetry() {
    const wait = Math.min(8000, 500 * 2 ** this.retry++);
    this.retryTimer = setTimeout(() => this.connect(), wait);
  }

  // call when the page becomes visible again: reconnect right away instead of waiting for the backoff
  wake() {
    if (this.closedByMe || this.fatal || !this.params) return;
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    this.retry = 0; this.connect();
  }

  get connected() { return !!this.ws && this.ws.readyState === 1; }
  send(d: any) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(d)); }
  sendTo(id: number, d: any) { this.send({ ...d, to: id }); }
  close() { this.closedByMe = true; clearInterval(this.pingTimer); this.pingTimer = null; clearTimeout(this.retryTimer); try { this.ws?.close(); } catch { /* ignore */ } this.ws = null; }
}

// Where the relay lives: ?relay=... on the page URL wins (for testing), then the address baked in at build time.
declare const __RELAY_URL__: string;
export function relayUrl(search = ''): string {
  const q = new URLSearchParams(search).get('relay');
  const built = typeof __RELAY_URL__ === 'string' ? __RELAY_URL__ : '';
  return (q || built || '').trim().replace(/^http/, 'ws');
}
