// Stocking Fillers end to end: the real /stocking/ page in headless Chromium. A TV, four phones and two computer players go through a whole
// team game on the local relay by pressing the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo game with a TV
// watching. Every message a phone or watching TV receives is checked for answers and votes it should not have.
// Run: npm run gamee2e -- stocking   (screenshots: test/shots/k-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8792);
const relay = await startRelay(8791);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8791', URL0 = 'http://localhost:8792/stocking/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/k-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, r = s.round, who = x => s.players[x] && s.players[x].name; return { k: s.phase.k, at: s.phase.at, n: s.at, of: s.plan.length, kind: r && r.kind, by: r && who(r.by), shown: r && r.shown, order: r && r.order.length, plan: JSON.stringify(s.plan), pts: Object.values(s.players).map(q => [q.name, q.pts, q.laughs]) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
const SAY = ['a very small trombone', 'Grandad', 'custard', 'the vicar’s bicycle clips'];
async function play(p, st, i) {
  if (st.k === 'choose' && st.by === p.nick) { await shot(p, 'phone-choose'); await tap(p, '.spick .green'); }
  else if (st.k === 'write') {
    if (st.kind === 'pair' && await p.$('[data-a=g-who][data-r^="r"],.schoices.two')) { await shot(p, 'phone-pair'); await tap(p, `.schoices.two button:nth-child(${i % 3 + 1})`); }
    if (st.kind === 'board' && i === 1) { await shot(p, 'phone-board'); await tap(p, '.schoices .schoice'); return; }
    if (await p.$('#sanswer')) {
      const daft = st.kind === 'daft', t = st.kind === 'pair' ? 'night' : daft ? SAY[i] + ' ' + st.n : i < 2 ? 'sausage ' + st.n : SAY[(i + st.n) % 4];
      if (!p.rude) { p.rude = true; await p.fill('#sanswer', 'oh shit'); await tap(p, '[data-a=g-say]'); await p.waitForSelector('.snote', { timeout: 3000 }).then(() => check(true, 'a rude answer is handed back'), () => check(false, 'a rude answer is handed back')); }
      await p.fill('#sanswer', t).catch(() => {}); await shot(p, 'phone-write-' + st.kind); await p.press('#sanswer', 'Enter').catch(() => {}); await p.waitForTimeout(120); await shot(p, 'phone-sent');
    } else if (await p.$('.schoice')) { await shot(p, 'phone-choices'); await tap(p, '.schoice'); }
  } else if (st.k === 'laugh' && await p.$('[data-a=g-laugh]')) { await shot(p, 'phone-laugh'); await tap(p, '[data-a=g-laugh]'); } else if (st.k === 'vote' && await p.$('[data-a=g-vote]')) { await shot(p, 'phone-vote'); await tap(p, '[data-a=g-vote]'); }
  else if (st.k === 'show' ? st.shown > 3 : ['tally', 'votes', 'score', 'boardshow', 'pairshow', 'over'].includes(st.k) && (st.k !== 'boardshow' || st.shown === 3) && (st.k !== 'pairshow' || st.shown > 0)) await shot(p, 'phone-' + st.k);
}
/** nobody hears an answer before it is turned over, nor a vote, nor who picked whom */
const clean = p => p.heard.every(v => { const r = v.round, k = v.phase.k; if (!r) return true; const pairs = k === 'pairshow' ? r.answers.filter(a => a.open).map(a => a.pick) : []; return r.answers.every(a => a.open || pairs.includes(a.rid) || (!a.t && !a.pick && !a.hit)) && (k === 'votes' || r.groups.every(g => !g.who.length && !g.votes)) && !('votes' in r) && (k !== 'write' || r.answers.every(a => !a.t)); });
const run = async (host, ps, until, look, limit = 280000) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const name = ['write', 'show'].includes(st.k) ? st.k + '-' + st.kind : st.k, now = st.k + st.at + st.shown;
    if (look && now !== was) { was = now; const last = ['show', 'boardshow', 'pairshow'].includes(st.k); if (!last || (st.k === 'pairshow' ? st.shown === 2 : st.shown === (st.k === 'boardshow' ? 3 : st.order))) { if (!shots.has('tv-' + name)) { await look.waitForTimeout(st.k === 'votes' || st.k === 'vote' ? 1500 : 420); await shot(look, 'tv-' + name); } } }
    await Promise.all(ps.map((p, i) => play(p, st, i))); if (look && st.k === 'write') { await shot(look, 'tv-in-' + st.kind); } await host.waitForTimeout(60);
  } return st;
};
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(1200); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  await tv.click('[data-a="set:teams"][data-v="1"]'); await tv.click('[data-a="set:size"][data-v="0"]');
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[3].click('[data-a=g-help][data-h="1"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.n === 2 && s.k === 'write', tv); check(st.n === 2, 'the first lines are played from the phones');
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.n >= before.n && after.plan === before.plan, 'a reloaded TV picks the game up, and the phones come back'); await phones[0].reload(); await phones[0].waitForSelector('.sbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over', tv); check(st.k === 'over' && st.pts.some(p => p[1] > 0), 'the game ends ' + JSON.stringify(st.pts)); await tv.waitForTimeout(1500); await shot(tv, 'tv-over'); await play(phones[2], st, 2);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p), `${names[i]}'s phone was sent nothing early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.sside.on'); check(true, 'play again: same people, same sides');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await hp.click('[data-a="h:set:size"][data-v="0"]'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/k-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8792/?join=${hc}&${R}`, 'Mo'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/stocking/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(400); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  let st = await run(hp, [hp, lost], s => s.k === 'show' && s.shown === 8, null, 120000); await wt.waitForTimeout(450); await shot(wt, 'tv-solo-show8'); check(st.shown === 8, 'a phone hosts and plays solo, and the watching TV follows');
  st = await run(hp, [hp, lost], s => s.k === 'votes', null, 280000); await wt.waitForTimeout(1600); await shot(wt, 'tv-solo-votes8'); st = await run(hp, [hp, lost], s => s.k === 'over', null, 200000); await wt.waitForTimeout(800); await shot(wt, 'tv-solo-over');
  check(st.k === 'over' && wt.heard.length > 10 && clean(wt) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(lost), "nor is the other player's phone");
}
// the two games run side by side
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
