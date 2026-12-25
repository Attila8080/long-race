// Tinsel Town end to end: the real /tinsel/ page in headless Chromium. A TV, four phones and two computer players go through a whole short
// team game on the local relay by pressing the real buttons, with a reloaded TV and phone on the way; then a phone hosts a solo game with a
// TV watching. Every message a phone or watching TV receives is checked for other people's secrets.
// Run: npm run gamee2e -- tinsel   (screenshots: test/shots/t-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8952);
const relay = await startRelay(8951), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8951', URL0 = 'http://localhost:8952/tinsel/', SPEED = +(process.env.SPEED || 8);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/t-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } })); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, ph = s.phase, who = r => s.players[r] && s.players[r].name; return { k: ph.k, what: ph.what, pat: ph.at, by: who(ph.by), sq: ph.sq, round: s.round, last: s.last, deeds: s.deeds, news: s.newsN, offers: s.offers.map(o => ({ from: who(o.from), to: who(o.to) })), names: Object.fromEntries(s.order.map(r => [who(r), { rid: r, cash: s.players[r].cash, stuck: s.players[r].stuck, wish: s.players[r].wish, side: s.players[r].side }])), bids: Object.keys(s.bids).map(who) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 700 }).then(() => true, () => false); };
const did = { plant: 0, offer: 0, bid: 0, sell: 0, yes: 0 };
async function play(p, st, i) {
  const n = p.nick, mine = st.by === n;
  if (await p.$('.tnag[data-t=trade]')) { await tap(p, '.tnag[data-t=trade]'); return; }
  if (await p.$('[data-a=g-yes]:not([disabled])')) { await shot(p, 'phone-offer'); if (await tap(p, '[data-a=g-yes]')) did.yes++; return; }
  if (st.k === 'turn' && mine) { await tap(p, '.tnag[data-t=play]'); await p.waitForTimeout(50); await shot(p, st.names[n].stuck ? 'phone-stuck' : 'phone-turn'); await tap(p, '[data-a=g-roll]'); }
  else if (st.k === 'buy' && mine) { await p.waitForTimeout(50); await shot(p, 'phone-buy'); await tap(p, (!did.bid || st.pat % 4 === 0) ? '[data-a=g-pass]' : '[data-a=g-buy]'); }
  else if (st.k === 'auction' && !st.bids.includes(n)) { await p.waitForTimeout(40); await tap(p, '[data-a=g-bid][data-n="10"]'); await shot(p, 'phone-bid'); if (await tap(p, '[data-a=g-sendbid]')) did.bid++; }
  else if (st.k === 'card' && mine) { await shot(p, 'phone-card'); await p.waitForTimeout(140); await tap(p, '[data-a=g-ok]'); }
  else if (st.k === 'debt' && mine) { await shot(p, 'phone-debt'); await tap(p, '[data-a=g-asksell]'); if (await tap(p, '[data-a=g-sell]')) did.sell++; }
  else if (st.k === 'turn' && !mine && p.tried !== st.pat) {
    p.tried = st.pat;
    if (st.pat % 2 || i === 3) { if (await tap(p, '[data-a=g-tab][data-t=deeds]')) { await p.waitForTimeout(40); await shot(p, 'phone-deeds'); if (await tap(p, '[data-a=g-plant]:not([disabled])')) did.plant++; await tap(p, '[data-a=g-tab][data-t=play]'); } }
    else if (!st.offers.some(o => o.from === n) && await tap(p, '[data-a=g-tab][data-t=trade]')) {
      await p.waitForTimeout(40); await shot(p, 'phone-trade'); await tap(p, `.tpeople button:nth-child(${1 + st.pat % 3})`); if (await tap(p, '[data-a=g-get]')) { await tap(p, '[data-a=g-give]'); await tap(p, '[data-a=g-coin][data-n="100"]'); await tap(p, '[data-a=g-coin][data-n="100"]'); await shot(p, 'phone-deal'); if (await tap(p, '[data-a=g-send]:not([disabled])')) { did.offer++; await p.waitForTimeout(80); await shot(p, 'phone-sent'); } } await tap(p, '[data-a=g-tab][data-t=play]');
    }
  } else if (['intro', 'note', 'over', 'broke'].includes(st.k)) await shot(p, 'phone-' + st.k);
}
/** a phone hears about its own purse, wish and offers and nobody else's */
const clean = (p, rid) => p.heard.every(v => { const { you, ...pub } = v; return (v.phase.k === 'count' || v.phase.k === 'over' || !/"(cash|wish|shovels|offers|deck)":/.test(JSON.stringify(pub))) && (!you || (you.rid === rid && you.offers.every(o => o.from === rid || o.to === rid))); });
const run = async (host, ps, until, limit = 240000, look = host) => {
  const t0 = Date.now(); let st, was = 0; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const nm = st.k + (st.what ? '-' + st.what : ''); if (look && st.pat !== was) { was = st.pat; if (!shots.has('tv-' + nm)) { await look.waitForTimeout({ move: 330, card: 220, count: 700 }[st.k] || 90); await shot(look, 'tv-' + nm); } if (Object.values(st.deeds).some(d => d.t > 1)) await shot(look, 'tv-trees'); }
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(30);
  } return st;
};
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = []; await tv.click('[data-a="set:teams"][data-v="3"]');
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:size"][data-v="0"]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'intro');
  // one deal made with nothing but taps: Grandma asks Leo for his deed
  const [gr, leo] = phones, G0 = await kst(tv), gid = G0.names.Grandma.rid; await gr.click('[data-a=g-tab][data-t=trade]'); await gr.click('.tpeople button:has-text("Leo")'); await gr.click('.tpick [data-a=g-get]'); const got = +await gr.getAttribute('.tpick [data-a=g-get]', 'data-i'); await gr.click('[data-a=g-coin][data-n="100"]'); await gr.click('[data-a=g-send]');
  await leo.click('.tnag[data-t=trade]', { timeout: 4000 }); await leo.waitForSelector('[data-a=g-yes]:not([disabled])'); await shot(leo, 'phone-offer'); await leo.click('[data-a=g-yes]:not([disabled])'); await tv.waitForFunction(([i, r]) => window.__k.s.deeds[i] && window.__k.s.deeds[i].o === r, [got, gid], { timeout: 4000 }); check(true, 'a deal between two phones'); did.yes++; for (const p of [gr, leo]) await p.click('[data-a=g-tab][data-t=play]');
  let st = await run(tv, phones, s => s.round === 4); check(st.round === 4, 'three rounds from the phones'); const before = await kst(tv);
  await tv.reload(); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const after = await kst(tv); check(after.round >= before.round && Object.keys(after.deeds).length >= Object.keys(before.deeds).length - 1, 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.tbar'); check(true, 'a reloaded phone is back in its seat'); await tv.evaluate(() => { window.__k.s.played = 1e9; }); // a long way through
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the last round, and the end'); await tv.waitForTimeout(2200); await shot(tv, 'tv-end'); await shot(phones[1], 'phone-end'); check(did.bid > 0 && did.offer > 0 && did.yes > 0, 'bids, offers and deals all came from phones: ' + JSON.stringify(did));
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p, st.names[names[i]].rid), `${names[i]}'s phone was sent no one else's secrets (${p.heard.length} messages)`)); await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.tside.on'); check(true, 'play again: same people, same sides');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/t-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), mo = await open(`http://localhost:8952/?join=${hc}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForURL(u => String(u).includes('/tinsel/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game'); await mo.waitForSelector('[data-a=g-icon]'); await hp.click('[data-a="h:start"]');
  let st = await run(hp, [hp, mo], s => { if (s.k === 'move') setTimeout(() => { shot(mo, 'alone-move'); }, 330); if (s.k === 'note') shot(mo, 'alone-note'); if (s.k === 'turn') shot(mo, 'alone-turn'); return s.round === 3; }, 120000, null); check(st.round === 3, 'phones play on their own');
  const wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v); st = await run(hp, [hp, mo], s => s.round === 8, 120000, null); await shot(wt, 'tv-solo'); check(wt.heard.length > 5 && clean(wt, '') && wt.heard.every(v => !v.you), 'a watching TV is sent no secrets'); check(clean(mo, st.names.Mo.rid), "nor is the other player's phone");
}
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; }))); for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
