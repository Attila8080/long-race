// Relay checks against the local Node relay (same room logic as the Cloudflare Worker).
// Run: npm run relaytest
import WebSocket from 'ws';
import { startRelay } from '../server/node-relay';
import { MAX_PEERS } from '../server/room';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const PORT = 8799, URL0 = `ws://localhost:${PORT}/ws`;

function conn(q: string) {
  const ws = new WebSocket(`${URL0}?${q}`);
  const msgs: any[] = [];
  ws.on('message', d => msgs.push(JSON.parse(d.toString())));
  const wait = (pred: (m: any) => boolean, ms = 2000) => new Promise<any>((res, rej) => {
    const t0 = Date.now();
    const iv = setInterval(() => { const m = msgs.find(pred); if (m) { clearInterval(iv); res(m); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('timeout')); } }, 10);
  });
  return { ws, msgs, wait, send: (d: any) => ws.send(JSON.stringify(d)), close: () => new Promise<void>(r => { ws.once('close', () => r()); ws.close(); }) };
}

const relay = await startRelay(PORT);
try {
  const host = conn('create=1&name=TV&rid=hostkey');
  const w = await host.wait(m => m.k === 'welcome');
  const code = w.code;
  check(/^[A-Z]{4}$/.test(code), 'room created with a 4-letter code');

  const phones = [] as ReturnType<typeof conn>[];
  for (let i = 0; i < MAX_PEERS - 1; i++) { const p = conn(`code=${code}&name=P${i}&rid=phone${i}`); await p.wait(m => m.k === 'welcome'); phones.push(p); }
  check(phones.length === 15, '15 phones joined one room (16 with the TV)');
  const extra = conn(`code=${code}&name=X&rid=extra`);
  const e = await extra.wait(m => m.k === 'error');
  check(/full/.test(e.msg), 'the 17th connection is refused');

  // targeted message
  const p0w = phones[0].msgs.find(m => m.k === 'welcome');
  host.send({ t: 'secret', to: p0w.you });
  await phones[0].wait(m => m.k === 'm' && m.d.t === 'secret');
  await new Promise(r => setTimeout(r, 100));
  check(!phones[1].msgs.some(m => m.k === 'm' && m.d.t === 'secret'), 'a message with "to" reaches only that phone');

  // phones only ever reach the host: a phone can't pretend to be the TV to the other phones
  phones[1].send({ t: 'state', fake: true });
  phones[1].send({ t: 'goto', to: phones[2].msgs.find(m => m.k === 'welcome').you });
  await host.wait(m => m.k === 'm' && m.d.fake === true);
  await new Promise(r => setTimeout(r, 100));
  check(!phones[2].msgs.some(m => m.k === 'm' && (m.d.fake || m.d.t === 'goto')), "a phone's messages reach only the host, never other phones");

  // the host can remove a player
  const p5w = phones[5].msgs.find(m => m.k === 'welcome');
  phones[6].send({ k: 'kick', id: p5w.you });
  await new Promise(r => setTimeout(r, 100));
  check(phones[5].ws.readyState === WebSocket.OPEN, 'a phone cannot remove another phone');
  host.send({ k: 'kick', id: p5w.you });
  const ke = await phones[5].wait(m => m.k === 'error');
  check(/Removed/.test(ke.msg), 'the host can remove a player');

  // a phone drops (screen lock) and comes back with the same key, while the game is running
  await phones[3].close();
  const back = conn(`code=${code}&name=P3&rid=phone3`);
  const bw = await back.wait(m => m.k === 'welcome');
  check(bw.you > 0 && bw.host === w.you, 'a dropped phone rejoins a running room');

  // the same device reconnecting replaces its old connection
  const dup = conn(`code=${code}&name=P4&rid=phone4`);
  await dup.wait(m => m.k === 'welcome');
  await new Promise(r => setTimeout(r, 100));
  check(phones[4].ws.readyState !== WebSocket.OPEN, 'a second connection with the same key replaces the old one');

  // the TV reloads: the room waits for it and hands host back to the same key
  await host.close();
  await phones[0].wait(m => m.k === 'gone' && m.id === w.you);
  const host2 = conn(`code=${code}&name=TV&rid=hostkey`);
  const h2 = await host2.wait(m => m.k === 'welcome');
  check(h2.host === h2.you, 'the TV comes back as host after a reload');
  await phones[0].wait(m => m.k === 'host' && m.id === h2.you);
  check(true, 'phones are told the TV is back');

  // the relay restarts and forgets every room: the TV opens the same one again, and nobody else can
  relay.rooms.clear();
  const early = conn(`code=${code}&name=P5&rid=phone5`); check(/No room/.test((await early.wait(m => m.k === 'error')).msg), 'a phone alone cannot open a lost room');
  const host3 = conn(`code=${code}&name=TV&rid=hostkey&host=1`), h3 = await host3.wait(m => m.k === 'welcome'); check(h3.code === code && h3.host === h3.you, 'the TV opens a lost room again under the same code');
  const again = conn(`code=${code}&name=P5&rid=phone5`); check((await again.wait(m => m.k === 'welcome')).host === h3.you, 'and the phones get back in');
  const thief = conn(`code=${code}&name=TV&rid=other&host=1`), th = await thief.wait(m => m.k === 'welcome'); check(th.host === h3.you, 'somebody else saying they are the TV is just another phone');

  const bad = conn('code=ZZZZ&name=Y');
  const be = await bad.wait(m => m.k === 'error');
  check(/No room|not valid/.test(be.msg), 'a wrong code is refused');
} catch (e) { fails++; console.log('FAIL', e); }
relay.close();
console.log(fails ? `${fails} failures` : 'relay ok');
process.exit(fails ? 1 : 0);
