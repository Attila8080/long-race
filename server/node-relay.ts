// Local relay for development and automated tests: same room logic as the Cloudflare Worker.
// Run: npm run relay  (listens on ws://localhost:8787)
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { DatabaseSync } from 'node:sqlite';
import { Room, ConnLimiter, randomCode, validCode } from './room';
import { Hub, HubConn, Att, initSchema, Sql } from './friends';

export function startRelay(port = 8787) {
  const rooms = new Map<string, Room>();
  const limiter = new ConnLimiter(1000);
  const http = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('The Long Race relay is running.\n'); });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  http.on('upgrade', (req, sock, head) => {
    const path = new URL(req.url || '/', 'http://x').pathname;
    const to = path === '/ws' ? wss : path === '/friends' ? fws : null;
    if (!to) { sock.destroy(); return; }
    to.handleUpgrade(req, sock, head, ws => to.emit('connection', ws, req));
  });
  // friends hub: the same logic as the Durable Object, on an in-memory SQLite database
  const fws = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  const db = new DatabaseSync(':memory:');
  const sql: Sql = (q, ...a) => (/^\s*select/i.test(q) ? db.prepare(q).all(...a) : (db.prepare(q).run(...a), []));
  initSchema(sql);
  const hubConns = new Map<any, HubConn>();
  const hub = new Hub(sql, () => [...hubConns.values()]);
  fws.on('connection', ws => {
    let att: Att | null = null;
    const c: HubConn = { raw: ws, send: s => ws.send(s), close: (code, r) => ws.close(code, r), att: () => att, setAtt: a => { att = a; } };
    hubConns.set(ws, c);
    let q = Promise.resolve();
    ws.on('message', (data, bin) => { q = q.then(() => hub.message(c, bin ? new ArrayBuffer(0) : data.toString())); });
    ws.on('close', () => { hub.closed(c); hubConns.delete(ws); });
  });
  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/', 'http://x');
    const sock = { send: (s: string) => ws.send(s), close: (c?: number, r?: string) => ws.close(c, r) };
    if (!limiter.allow(req.socket.remoteAddress || '?')) { Room.refuse(sock, 'Slow down'); return; }
    let room: Room | undefined;
    let creating = url.searchParams.get('create') === '1';
    if (creating) {
      let code = randomCode(); while (rooms.get(code) && !rooms.get(code)!.closed) code = randomCode();
      room = new Room(code); rooms.set(code, room);
    } else {
      const code = (url.searchParams.get('code') || '').toUpperCase();
      if (!validCode(code)) { Room.refuse(sock, 'That code is not valid'); return; }
      room = rooms.get(code);
      if ((!room || room.closed) && Room.canRevive(url.searchParams)) { room = new Room(code); rooms.set(code, room); creating = true; }
      if (!room || room.closed) { Room.refuse(sock, 'No room with that code'); return; }
    }
    const r = room;
    const id = r.join(sock, url.searchParams.get('name'), creating, url.searchParams.get('rid'));
    if (id < 0) return;
    ws.on('message', (data, isBinary) => r.message(id, isBinary ? new ArrayBuffer(0) : data.toString()));
    ws.on('close', () => { r.leave(id); });
  });
  const timer = setInterval(() => { for (const [c, r] of rooms) if (r.expired()) rooms.delete(c); }, 5000);
  return new Promise<{ close: () => void; rooms: Map<string, Room> }>(res => http.listen(port, () => res({ rooms, close: () => { clearInterval(timer); for (const c of [...wss.clients, ...fws.clients]) c.terminate(); wss.close(); fws.close(); http.close(); } })));
}

if (process.argv[1] && /relay\.(m?js|ts)$/.test(process.argv[1])) startRelay(+(process.env.PORT || 8787)).then(() => console.log('relay on ws://localhost:' + (process.env.PORT || 8787)));
