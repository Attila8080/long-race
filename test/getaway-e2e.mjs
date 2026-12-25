// Gingerbread Getaway end to end: the real /getaway/ page in headless Chromium. A TV, four phones (one of them the chaser) and two
// computer players go through a whole game on the local relay by pressing the real buttons, with a TV and a phone reloaded on the
// way. Alongside it a phone hosts a one-at-a-time game with a TV watching. Every message a phone or watching TV gets is checked for answers.
// Run: npm run gamee2e -- getaway   (screenshots: test/shots/g-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8762);
const relay = await startRelay(8761);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8761', URL0 = 'http://localhost:8762/getaway/', SPEED = +(process.env.SPEED || 4);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/g-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, who = r => (s.players[r] ? s.players[r].name : r); return { k: s.phase.k, won: s.phase.won, chaser: who(s.chaser.rid), ok: s.ask ? s.ask.ok : -1, rush: Object.fromEntries(Object.keys(s.rush).map(r => [who(r), s.rush[r].ask.ok])), st: Object.fromEntries(Object.keys(s.runners).map(r => [who(r), s.runners[r].st])), goal: s.fin && s.fin.goal, pos: s.fin && s.fin.pos, res: !!(s.fin && s.fin.res), runNo: s.groups.length }; });
/** press the first of these that is there and can be pressed */
const tap = (p, sel) => p.evaluate(s => { const b = document.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }, sel).catch(() => false);
const SKILL = { Leo: 0.9, Grandma: 0.75, Zsofia: 0.6, Attila: 0.8 };
async function play(p, st) {
  const n = p.nick, right = i => (Math.random() < (SKILL[n] || 0.7) ? i : (i + 1) % 3), chase = st.chaser === n;
  if (st.k === 'deal' && chase) { await shot(p, 'phone-deal'); await tap(p, '[data-a=g-deal][data-i="1"]'); }
  else if (st.k === 'offer') { if (await p.$('.goffer') && !await p.$('.goffer.on')) { await shot(p, 'phone-offer'); await tap(p, `.goffer.${n === 'Zsofia' ? 'high' : 'mid'}`); } }
  else if (st.k === 'rush') { if (await p.$('.gopt.good')) await shot(p, 'phone-right'); if (await tap(p, `.gopt[data-i="${right(st.rush[n])}"]`)) await shot(p, 'phone-rush'); }
  else if (st.k === 'ask' && st.ok >= 0) { if (await p.$('.gopt:not([disabled])')) { await shot(p, chase ? 'phone-chaser' : 'phone-ask'); if (chase && !p.sniffed) { p.sniffed = await tap(p, '[data-a=g-sniff]'); await p.waitForTimeout(250); await shot(p, 'phone-sniffed'); } if (!p.shouted && await p.$('[data-a=g-shout]')) { p.shouted = await tap(p, '[data-a=g-shout]'); await p.waitForTimeout(300); await shot(p, 'phone-shout'); } await tap(p, `.gopt[data-i="${right(st.ok)}"]`); } }
  else if (['relay', 'hunt', 'push'].includes(st.k) && !st.res) { if (await p.$('.gopt:not([disabled])')) { await shot(p, 'phone-' + st.k); await tap(p, `.gopt[data-i="${right(st.ok)}"]`); } }
  else if (['intro', 'show', 'ran', 'pushed', 'over', 'swap'].includes(st.k)) await shot(p, 'phone-' + st.k);
}
const clean = (p, rid) => p.heard.every(v => { const k = v.phase.k, open = ['show', 'pushed'].includes(k) || (v.fin && v.fin.res); return (!v.ask || ((open || v.ask.ok === -1) && (open || !Object.keys(v.ask.picks).length))) && !/"votes"|"botAt"|"pool"/.test(JSON.stringify(v)) && (rid === null ? !v.you : !v.you || v.you.rid === rid); });
async function run(host, tv, ps, until, tag, limit = 300000) {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st;
    if (st.k !== was) { was = st.k; const n = tag + st.k; if (!shots.has(n)) { await tv.waitForTimeout({ intro: 1300, show: 900, rush: 2500 }[st.k] || 350); if ((await kst(host)).k === st.k) await shot(tv, n); } }
    await Promise.all(ps.map(p => play(p, st))); await host.waitForTimeout(90);
  }
  return st;
}
async function tvGame() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await phones[1].click('[data-a=g-keen][data-on="1"]'); await phones[1].click('[data-a=g-face][data-f="4"]'); await phones[3].click('[data-a=g-easy][data-on="1"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby');
  await tv.click('[data-a=start]'); const rids = await tv.evaluate(ns => ns.map(n => Object.values(window.__k.s.players).find(p => p.name === n).rid), names); await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby');
  let st = await kst(tv); check(st.chaser === 'Leo' && Object.keys(st.st).length === 5, 'Leo offered to chase, so Leo is the chaser');
  st = await run(tv, tv, phones, s => s.k === 'ran', 'tv-'); check(st.k === 'ran' && !Object.values(st.st).includes('run'), 'the run is played from the phones ' + JSON.stringify(st.st));
  await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const back = await kst(tv); check(JSON.stringify(back.st) === JSON.stringify(st.st), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.gbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, tv, phones, s => s.k === 'over', 'tv-'); check(st.k === 'over' && st.won === st.pos < st.goal, `the game ends: ${st.goal} steps, caught up ${st.pos}`); await tv.waitForTimeout(1500); await shot(tv, 'tv-over'); for (const p of phones) await play(p, st);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p, rids[i]), `${names[i]}'s phone was never sent an answer early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); check(true, 'play again: the same people');
}
async function phoneGame() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:chaser"][data-v="1"]'); await hp.click('[data-a="h:set:pace"][data-v="1"]'); await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/g-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8762/?join=${hc}&${R}`, 'Mo'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/getaway/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await hp.waitForTimeout(300); await hp.click('[data-a="h:start"]');
  const t0 = Date.now(), st = await run(hp, wt, [hp, lost], s => s.k === 'over', 'tv-one-'); check(st.k === 'over', `a phone hosts a one-at-a-time game against the computer (${JSON.stringify(st.st)}, ${st.goal} steps, caught up ${st.pos}, in ${st.k} after ${Math.round((Date.now() - t0) / 1000)} s)`);
  check(hp.shouted || lost.shouted, 'a runner on their own can shout for help'); check(wt.heard.length > 10 && clean(wt, null) && clean(lost, await lost.evaluate(() => localStorage.getItem('getaway.rid'))), 'the watching TV and the other phone are sent no answers early');
}
await Promise.all([tvGame, phoneGame].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
