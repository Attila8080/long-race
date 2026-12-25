// Window Shoppers end to end: the real /shoppers/ page in headless Chromium. A TV, four phones and two computer players go through a whole
// game on two sides by pressing the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo game with a TV watching.
// Every message a phone or watching TV receives is checked for prices it should not know yet. Every one of the five games is played.
// Run: npm run gamee2e -- shoppers   (screenshots: test/shots/ws-*.png)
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
const R = 'relay=ws://localhost:8791', URL0 = 'http://localhost:8792/shoppers/', SPEED = +(process.env.SPEED || 2);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/ws-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, rd = s.rd, who = r => s.players[r] && s.players[r].name; return { k: s.phase.k, at: s.phase.at, n: rd && rd.n, game: rd && rd.game, step: rd && rd.step, picker: rd && who(rd.picker), price: rd && rd.item.p, items: rd ? rd.items.map(x => x.p) : [], tags: rd && rd.tags, limit: rd && rd.limit, cap: rd && rd.cap, pts: Object.fromEntries(Object.values(s.players).map(p => [p.name, p.pts])), done: s.phase.k === 'play' ? Object.keys(rd.done).map(who) : [] }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
/** type a price on the till (or take a choice) */
async function key(p, n, name) { if (await p.$('.wchoice')) { await shot(p, 'phone-choices'); return tap(p, '.wchoice'); } for (const c of String(Math.max(1, Math.round(n)))) if (!await tap(p, `[data-a=g-key][data-n="${c}"]`)) return false; if (name) await shot(p, name); return tap(p, '[data-a=g-ok]'); }
async function play(p, st, i) {
  const n = p.nick, tag = st.k + st.at; if (p.did === tag && !(st.k === 'play' && st.game === 'hilo')) { return; }
  const did = () => { p.did = tag; };
  if (st.k === 'bid') { const cap = st.cap ? st.cap / 100 - 5 : 1e9; if (await key(p, Math.min(cap, st.price / 100 * [0.9, 0.7, 1.2, 0.5][i]), 'phone-bid')) { did(); await p.waitForTimeout(120); await shot(p, 'phone-bid-in'); } }
  else if (st.k === 'doors' && st.picker === n) { await shot(p, 'phone-doors'); if (await tap(p, '[data-a=g-door]')) did(); }
  else if (st.k === 'play') {
    if (st.game === 'ladder') { if (await p.$('.wtill,.wchoice')) { if (await key(p, st.items[st.step] + [0, 40, -90, 130][i], 'phone-ladder')) did(); } else did(); }
    else if (st.game === 'hilo' && !st.done.includes(n)) { p.tries = p.did === tag ? p.tries + 1 : 0; did(); const t = Math.round(st.items[0] / 100); await key(p, p.tries > 1 + i ? t : p.tries % 2 ? Math.min(999, t + 60) : Math.max(101, t - 50)); await p.waitForTimeout(100); if (p.tries === 1) await shot(p, 'phone-hilo'); }
    else if (st.game === 'line') { const o = st.items.map((_, x) => x).sort((a, b) => st.items[a] - st.items[b]); if (i % 2) o.reverse(); for (const x of o) await tap(p, `[data-a=g-tap][data-i="${x}"]`); await shot(p, 'phone-line'); if (await tap(p, '[data-a=g-lock]')) did(); }
    else if (st.game === 'snow') { for (let x = 0; x < 4; x++) await tap(p, `[data-a=g-call][data-i="${x}"][data-w=${(st.items[x] > st.tags[x]) === (x <= i) ? 'up' : 'down'}]`); await shot(p, 'phone-snow'); did(); }
    else if (st.game === 'stock') { let left = st.limit; for (let x = i; x < 8; x++) if (st.items[x] <= left + (i === 3 ? 400 : 0)) { left -= st.items[x]; await tap(p, `[data-a=g-tap][data-i="${x}"]`); } await shot(p, 'phone-stock'); if (await tap(p, '[data-a=g-lock]')) did(); }
  } else if (st.k === 'aim') { if (await tap(p, `[data-a=g-aim][data-c="${2 + i * 2}"]`)) { did(); await p.waitForTimeout(80); await shot(p, 'phone-aim'); } }
  else if (st.k === 'stick') { await shot(p, 'phone-stick'); await tap(p, i % 2 ? '[data-a=g-stick][data-on="1"]' : '[data-a=g-stick][data-on=""]'); did(); }
  else if (st.k === 'win1') { await shot(p, 'phone-win1'); if (await tap(p, `[data-a=g-pick][data-w=${i % 2 ? 'pass' : 'bid'}]`)) did(); }
  else if (st.k === 'fbid') { if (await p.$('.wtwice')) await shot(p, 'phone-tip'); if (await key(p, [900, 3000, 12000, 14000][i], 'phone-fbid')) did(); }
  else if (['score', 'over', 'wheelshow'].includes(st.k)) { did(); await p.waitForTimeout(80); await shot(p, 'phone-' + st.k); }
  else if (['bids', 'show', 'fshow'].includes(st.k) && Date.now() - st.at > (st.k === 'fshow' ? 10200 : 5400) && Date.now() - st.at < 14000) { did(); await shot(p, 'phone-' + st.k + (st.k === 'show' ? '-' + st.game : '')); }
}
/** no message may hold a price before its time */
const clean = p => p.heard.every(v => { const k = v.phase.k, r = v.round, f = v.fin; return !(k === 'bid' && 'p' in r.item) && !(k === 'play' && r.items.some((x, i) => 'p' in x && !(r.game === 'ladder' && i < r.step))) && !(f && ['win1', 'win2', 'fbid'].includes(k) && JSON.stringify(f.windows).includes('"p":')); });
/** the TV is photographed early and late in every phase */
const MOMENTS = { bids: [3000, 5200], show: [2600, 5600, 8700], drop: [2500, 7900], wheelshow: [900], fshow: [2500, 5500, 11500], spin: [1500], respin: [2000], over: [2600] };
const run = async (host, ps, until, limit = 420000, look = host) => {
  const t0 = Date.now(); let st;
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const age = Date.now() - st.at, name = 'tv-' + st.k + (['play', 'show', 'gintro'].includes(st.k) ? '-' + st.game : '');
    if (look) for (const [i, m] of (MOMENTS[st.k] || [700]).entries()) if (age >= m && age < m + 2200) await shot(look, name + (i ? i + 1 : ''));
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(60);
  } return st;
};
/** make sure every game gets its turn: put these first in the queue */
const queue = (p, l) => p.evaluate(x => { window.__k.s.games = x; }, l);
async function sides() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await tv.click('[data-a="set:teams"][data-v="1"]'); await phones[0].waitForSelector('[data-a=g-side]'); check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby');
  await queue(tv, ['ladder', 'ladder', 'snow', 'snow', 'line']); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.n === 1 && s.k === 'bid'); check(st.n === 1 && Object.values(st.pts).some(x => x > 0), 'round one is played from the phones ' + JSON.stringify(st.pts));
  await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const back = await kst(tv); check(back.n === 1 && back.price === st.price && JSON.stringify(back.pts) === JSON.stringify(st.pts), 'a reloaded TV picks the game up, and the phones come back');
  await queue(tv, ['snow', 'snow', 'line', 'line', 'stock']); await phones[0].reload(); await phones[0].waitForSelector('.wbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.n === 2 && s.k === 'bid'); await queue(tv, ['line', 'line', 'stock']); st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.pts)); await tv.waitForTimeout(2600); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p), `${names[i]}'s phone was never sent a price early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); check(true, 'play again: same people');
}
async function alone() {
  // a phone hosts a solo game for eight, a TV watches, and a code typed on the main page finds it
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await hp.click('[data-a="h:set:rounds"][data-v="0"]'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]');
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const mo = await open(`http://localhost:8792/?join=${hc}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForURL(u => String(u).includes('/shoppers/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await mo.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(300); await shot(wt, 'tv-solo-lobby'); await queue(hp, ['hilo', 'hilo', 'stock']); await hp.click('[data-a="h:start"]');
  let st = await run(hp, [hp, mo], s => s.n === 1 && s.k === 'bid', 200000, wt); await queue(hp, ['stock', 'stock', 'line']); st = await run(hp, [hp, mo], s => s.k === 'over', 300000, wt); check(st.k === 'over', 'a phone hosts and plays a whole solo game, and the watching TV follows ' + JSON.stringify(st.pts));
  check(wt.heard.length > 10 && clean(wt) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(mo), "nor is the other player's phone"); await wt.waitForTimeout(2500); await shot(wt, 'tv-solo-end');
}
// the two games run side by side
await Promise.all([sides, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
