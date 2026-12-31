// Ticked Off! end to end: the real /ticked/ page in headless Chromium. A TV, four phones (one on a slow line) and two computer players play on two
// sides by pressing the real buttons, a reloaded TV and phone carry on, and a phone hosts a solo game with a TV watching. Every message a phone or a
// watching TV receives is checked for answers.
// Run: npm run gamee2e -- ticked   (screenshots: test/shots/ticked-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(9052);
const relay = await startRelay(9051), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:9051', URL0 = 'http://localhost:9052/ticked/', SPEED = +(process.env.SPEED || 4);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/ticked-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true, slow = 0) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  if (slow) await p.addInitScript(ms => { // every message takes this much longer, both ways
    const W = window.WebSocket; window.WebSocket = class extends W { send(d) { setTimeout(() => { if (this.readyState === 1) super.send(d); }, ms); } set onmessage(f) { super.onmessage = e => setTimeout(() => f.call(this, e), ms); } get onmessage() { return super.onmessage; } addEventListener(t, f, o) { super.addEventListener(t, t === 'message' ? e => setTimeout(() => f(e), ms) : f, o); } };
  }, slow);
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, q = s.ask; return { k: s.phase.k, at: s.phase.at, round: s.round, n: q ? q.n : -1, q: q && q.q.q, right: q ? q.q.right : 0, clock: Math.round(s.clock), dead: s.dead && s.dead.target, press: s.dead && Object.fromEntries(Object.values(s.players).map(p => [p.name, s.dead.press[p.rid]])), ans: q && Object.fromEntries(Object.values(s.players).map(p => [p.name, q.ans[p.rid]])), wind: s.wind, gained: s.gained, buys: s.buys.length, pts: Object.fromEntries(Object.values(s.players).map(p => [p.name, p.pts])) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.tap({ timeout: 500 }).then(() => true, () => false); };
/** every button of a question has to be on a small phone's screen without scrolling */
const seen = new Set(); async function fits(p, what, sel) { if (seen.has(what)) return; const r = await p.evaluate(s => Math.max(0, ...[...document.querySelectorAll(s)].map(b => Math.round(b.getBoundingClientRect().bottom))), sel); if (!r) return; seen.add(what); check(r <= 664, `${what}: on a small phone's screen (${r} of 664)`); }
async function play(p, st, i) {
  const tag = st.k + st.at; if (st.k !== 'wind' && p.did === tag) return; const did = () => { p.did = tag; };
  if (st.k === 'dead') { if (await p.$('.kstop:not([disabled])')) { const wait = await p.evaluate(() => { const l = document.querySelector('.kdead'); return l ? l.textContent : ''; }); await shot(p, 'phone-dead'); await fits(p, 'the stop button', '.kstop'); if (wait === '?' && Math.random() < 0.12) { if (await tap(p, '.kstop')) { did(); await p.waitForTimeout(80); await shot(p, 'phone-stopped'); } } } else await shot(p, 'phone-dead-wait'); }
  else if (st.k === 'ask') { const l = await p.$$('.kan:not([disabled])'); if (!l.length) return; await fits(p, l.length > 2 ? 'four answers' : 'two answers', '.kan'); if (await p.$('.kbuy')) { await shot(p, 'phone-buy'); await fits(p, 'answers and the buy button', '.kan,.kbuy'); } await shot(p, `phone-ask${l.length}`); const w = (i + st.n) % 4 === 3 ? (st.right + 1) % 4 : st.right; const ok = await tap(p, `.kan:not([disabled])[data-v="${w}"]`) || await tap(p, '.kan:not([disabled])'); if (ok) { did(); await p.waitForTimeout(60); await shot(p, 'phone-in'); } }
  else if (st.k === 'wind') { if (await tap(p, '.kwind:not([disabled])')) { await tap(p, '.kwind:not([disabled])'); await shot(p, 'phone-wind'); } }
  else if (st.k === 'gasp' && i === 1) { if (await p.$('.kbuy')) { await shot(p, 'phone-gasp'); if (await tap(p, '.kbuy')) did(); } }
  else if (['intro', 'card', 'deadshow', 'wound', 'saved', 'done', 'over'].includes(st.k)) { did(); await p.waitForTimeout(120); await shot(p, 'phone-' + st.k); }
  else if (st.k === 'show' && await p.$('.kpay')) { did(); await shot(p, 'phone-show' + (await p.$('.kpay.bad') ? '-wrong' : '')); }
}
const clean = p => p.heard.every(v => !v.ask || v.phase.k === 'show' || !['right', 'why', 'ans', 'got', 'first'].some(k => k in v.ask)) && p.heard.every(v => !v.dead || v.phase.k !== 'dead' || !v.dead.press);
const MOMENTS = { intro: [1700], card: [800], dead: [900, 2600, 4200], deadshow: [1500], ask: [250, 1100], show: [350, 800], wind: [500, 1900], wound: [700], gasp: [900], saved: [700], done: [1900], over: [1700, 3900] };
const run = async (host, ps, until, pre = '', limit = 200000, look = pre ? host : host.nick === 'tv' ? host : null) => {
  const t0 = Date.now(); let st; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const age = Date.now() - st.at, red = ['ask', 'show'].includes(st.k) && st.clock < 10000 / SPEED; for (const [i, m] of (MOMENTS[st.k] || [700]).entries()) if (look && age >= m && age < m + 700) await shot(look, `${pre}tv-${st.k}${i || ''}${st.k === 'ask' || st.k === 'show' ? '-r' + st.round : ''}${red ? '-red' : ''}`);
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(30);
  } return st;
};
async function sides() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Bertie', 'Mo'], phones = [];
  for (const [i, n] of names.entries()) { const p = await open(`${URL0}?join=${code}&${R}`, n, true, i === 2 ? 300 : 0); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await press(tv, 'set:teams', 1); await press(tv, 'set:clock', 0); await press(tv, 'set:rounds', 0); await phones[0].waitForSelector('[data-a=g-side]'); check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) { await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`); await phones[i].waitForSelector('.kside.on'); }
  await phones[1].click('[data-a=g-easy][data-h="1"]'); await press(tv, 'bot'); await press(tv, 'bot'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.k === 'show' && s.n === 1); check(st.n === 1, 'dead on and the first questions are played from the phones ' + JSON.stringify(st.press));
  // the slow line: its answer is timed by the phone, so 600 ms of travelling doesn't count
  const slow = phones[2]; const took = await slow.evaluate(() => new Promise(done => { // the page itself times it, from its buttons lighting up to the press
    const lit = () => !!document.querySelector('.kan:not([disabled])'); let dark = false, t0 = 0; const go = setInterval(() => { if (!lit()) { dark = true; return; } if (!dark) return; clearInterval(go); t0 = performance.now(); setTimeout(() => { document.querySelector('.kan:not([disabled])').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); done((performance.now() - t0) / 1000); }, 150); }, 4);
  })) * SPEED; await tv.waitForFunction(() => { const s = window.__k.s; return Object.values(s.players).some(p => p.name === 'Bertie' && s.ask.ans[p.rid]); }, null, { timeout: 4000 }); const bertie = (await kst(tv)).ans.Bertie; check(bertie.s > 0 && bertie.s <= took + 0.35, `a phone with 600 ms of delay is timed by its own thumb: ${bertie.s} s, ${took.toFixed(2)} at most`);
  st = await run(tv, phones, s => s.k === 'show'); await tv.reload(); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); const back = await kst(tv); check(back.round === 0 && back.clock > 0 && back.clock <= 30000 / SPEED, 'a reloaded TV picks the round up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.kbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'wound'); check(Object.values(st.wind).some(n => n > 2), 'everybody winds it up ' + Object.values(st.wind)); st = await run(tv, phones, s => s.k === 'done' && s.round === 0); check(st.gained > 0, `time was won back: ${st.gained} seconds, ${st.buys} bought`);
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over' && st.round === 1, 'the game ends after two rounds ' + JSON.stringify(st.pts)); await tv.waitForTimeout(3900); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p), `${names[i]}'s phone was never sent an answer early (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); check(true, 'play again: same people');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await press(hp, 'h:set:rounds', 0); await press(hp, 'h:set:clock', 0); for (let i = 0; i < 6; i++) await press(hp, 'h:bot');
  const hc = (await hp.textContent('.hcode')).trim(), mo = await open(`http://localhost:9052/?join=${hc}&${R}`, 'Kit'); await mo.fill('#name', 'Kit'); await mo.click('[data-a=join]'); await mo.waitForURL(u => String(u).includes('/ticked/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await mo.waitForSelector('[data-a=g-icon]'); await hp.click('[data-a="h:start"]'); await run(hp, [hp, mo], s => s.k === 'show' && s.n === 1); await mo.waitForTimeout(150); await shot(mo, 'alone-show'); await run(hp, [hp, mo], s => s.k === 'ask' && s.n === 3); await tap(mo, '.kan:not([disabled])'); await mo.waitForTimeout(250); await shot(mo, 'alone-in'); check(await mo.evaluate(() => !document.querySelector('#pboard').hidden || !document.querySelector('.kan.on')), 'with no TV, the stopwatch is on the phone once you have answered');
  const wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const st = await run(hp, [hp, mo], s => s.k === 'over', 'solo-', 200000, wt); check(st.k === 'over', 'a phone hosts and plays a whole solo game, and the watching TV follows ' + JSON.stringify(st.pts));
  check(wt.heard.length > 10 && clean(wt) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(mo), "nor is the other player's phone"); await wt.waitForTimeout(3600); await shot(wt, 'solo-tv-end');
}
await Promise.all([sides, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of [...new Set(errors)]) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
