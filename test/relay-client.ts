// The relay client on flaky browsers: a socket stuck in "connecting", and a socket that stays "open" but goes silent.
// Uses a fake WebSocket and short timings. Run: npm run relayclienttest
import { RelayClient, LINK_TIMING } from '../src/net/relay';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// fake sockets: the test decides which ones open, answer, or hang
const made: Fake[] = [];
let plan: ('hang' | 'open' | 'mute' | 'lost' | 'mine')[] = [];
class Fake {
  readyState = 0; sent: any[] = []; closed = false; url: string; mode: string;
  onopen: any = null; onmessage: any = null; onclose: any = null; onerror: any = null;
  constructor(url: string) {
    this.url = url; this.mode = plan.shift() || 'open'; made.push(this);
    if (this.mode !== 'hang') setTimeout(() => { this.readyState = 1; this.onopen?.(); if (this.mode === 'lost') { this.reply({ k: 'error', msg: 'No room with that code' }); this.readyState = 3; this.onclose?.(); return; } this.reply({ k: 'welcome', code: 'ABCD', you: made.length, host: this.mode === 'mine' || /create=1|host=1/.test(this.url) && !RelayClient.home ? made.length : 0, peers: [] }); }, 5);
  }
  reply(m: any) { this.onmessage?.({ data: JSON.stringify(m) }); }
  send(s: string) { const m = JSON.parse(s); this.sent.push(m); if (m.k === 'ping' && this.mode === 'open') setTimeout(() => this.reply({ k: 'pong', t: m.t }), 1); }
  close() { this.closed = true; this.readyState = 3; }
}
(globalThis as any).WebSocket = Fake;
Object.assign(LINK_TIMING, { connect: 150, ping: 60, silent: 250 });

// 1. the first socket hangs in "connecting": the client gives up on it and connects again
{
  made.length = 0; plan = ['hang', 'open'];
  const c = new RelayClient('ws://x'); const ev: string[] = []; c.onEvent = e => ev.push(e.k);
  c.open({ create: true, name: 'TV', rid: 'r1' });
  await sleep(900);
  check(made.length >= 2 && made[0].closed, 'a socket stuck connecting is thrown away');
  check(c.connected && ev.includes('down') && ev.filter(k => k === 'welcome').length === 1, 'and the client reconnects and is welcomed ' + ev.join(','));
  c.close();
}
// 2. an open socket that goes silent (no pongs): dropped, reconnected, welcomed again so the game resends its state
{
  made.length = 0; plan = ['mute', 'open'];
  const c = new RelayClient('ws://x'); const ev: string[] = []; c.onEvent = e => ev.push(e.k);
  c.open({ code: 'ABCD', name: 'Ann', rid: 'r2' });
  await sleep(1300);
  check(made[0].closed, 'a silent socket is dropped');
  check(c.connected && ev.filter(k => k === 'welcome').length === 2, 'and the client rejoins the same room ' + ev.join(','));
  check(made[1].url.includes('code=ABCD'), 'with the same code');
  c.close();
}
// 3. a healthy socket keeps going
{
  made.length = 0; plan = ['open'];
  const c = new RelayClient('ws://x'); c.open({ code: 'ABCD', name: 'Bob', rid: 'r3' });
  await sleep(800);
  check(made.length === 1 && !made[0].closed && made[0].sent.some(m => m.k === 'ping'), 'a healthy link is left alone and pinged');
  c.close();
}
// 4. the relay restarted and lost the room: a phone that was in it keeps trying, and the TV says it is the host
{
  made.length = 0; plan = ['open', 'lost', 'open'];
  const c = new RelayClient('ws://x'); const ev: string[] = []; c.onEvent = e => ev.push(e.k); c.open({ code: 'ABCD', name: 'Cat', rid: 'r4' }); await sleep(40);
  made[0].readyState = 3; made[0].onclose?.(); await sleep(2200);
  check(made.length === 3 && c.connected && !ev.includes('error') && ev.filter(k => k === 'welcome').length === 2, 'a phone waits for a lost room to come back ' + ev.join(','));
  c.close(); made.length = 0; plan = ['lost'];
  const d = new RelayClient('ws://x'); const ev2: string[] = []; d.onEvent = e => ev2.push(e.k); d.open({ code: 'QQQQ', name: 'Dan', rid: 'r5' }); await sleep(900);
  check(ev2.join() === 'error' && made.length === 1, 'a code that never worked is refused at once'); d.close();
  made.length = 0; plan = ['open', 'open']; const h = new RelayClient('ws://x'); h.open({ create: true, name: 'TV', rid: 'r6' }); await sleep(40); made[0].readyState = 3; made[0].onclose?.(); await sleep(800);
  check(!made[0].url.includes('host=1') && made[1].url.includes('code=ABCD') && made[1].url.includes('host=1'), 'a TV coming back says it is the host'); h.close();
}
// 5. a phone that slept: its link says open and is dead. Waking finds out quickly, and a live link is left alone
{
  LINK_TIMING.silent = 60000; LINK_TIMING.ping = 60000; LINK_TIMING.answer = 120;
  made.length = 0; plan = ['mute', 'open']; const c = new RelayClient('ws://x'); c.open({ code: 'ABCD', name: 'Eve', rid: 'r7' }); await sleep(60); c.wake(); await sleep(1100);
  check(made.length === 2 && made[0].closed && c.connected, 'waking finds a dead link and replaces it');
  c.wake(); await sleep(300); check(made.length === 2 && c.connected, 'and leaves a live one alone'); c.close();
}
// 6. this device's own room: the next game opens the one it had, unless somebody else has that code by now
{
  let home = 'ABCD'; const opened: string[] = [];
  RelayClient.home = { code: () => home, forget: () => { home = ''; }, opened: (_c, code) => { opened.push(code); }, page: () => 'race/', lost: (_c, _f, d) => d.page === 'snakes/' };
  made.length = 0; plan = ['mine', 'mine']; const c = new RelayClient('ws://x'); const ev: any[] = []; c.onEvent = e => ev.push(e); c.open({ create: true, name: 'TV', rid: 'r8' }); await sleep(40);
  check(made.length === 1 && /code=ABCD/.test(made[0].url) && /host=1/.test(made[0].url) && opened.join() === 'ABCD', 'a TV opens the room it had');
  made[0].reply({ k: 'm', f: 9, d: { t: 'hello', page: 'snakes/' } }); made[0].reply({ k: 'm', f: 9, d: { t: 'hello', page: 'race/' } });
  check(ev.filter(e => e.k === 'msg').length === 1, 'a hello from another game\'s page is not taken for a new player'); c.close();
  made.length = 0; plan = ['open', 'mine']; const d = new RelayClient('ws://x'); const ev2: string[] = []; d.onEvent = e => ev2.push(e.k); d.open({ create: true, name: 'TV', rid: 'r9' }); await sleep(60);
  check(made.length === 2 && made[0].closed && /create=1/.test(made[1].url) && ev2.join() === 'welcome' && home === '', 'and a new one when that code is somebody else\'s ' + ev2.join()); d.close(); RelayClient.home = null;
}
console.log(fails ? fails + ' failures' : 'relay client ok');
process.exit(fails ? 1 : 0);
