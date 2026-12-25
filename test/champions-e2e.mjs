// Champions end to end: the real /champions/ page in headless Chromium. A TV, four phones and two computer players go through a whole
// game on the local relay by pressing the real buttons; every message a phone or watching TV receives is checked for secrets.
// Then a reloaded TV carries on, and a phone hosts a solo game with a TV watching.
// Run: npm run championse2e   (screenshots: test/shots/c-*.png)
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
}).listen(8784);
const relay = await startRelay(8783);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8783', URL0 = 'http://localhost:8784/champions/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/c-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, rd = s.rd; return { k: s.phase.k, n: rd ? rd.n : -1, champs: rd ? rd.champs.map(r => s.players[r].name) : [], by: s.phase.by && s.players[s.phase.by].name, strikes: rd ? rd.strikes : 0, scores: s.scores }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
const WORDS = ['milk', 'turkey', 'keys', 'dog', 'music', 'money', 'chocolate', 'snow', 'the tree', 'shoes', 'cheese', 'socks', 'lights', 'sleep', 'a hat', 'car', 'red', 'food', 'spiders', 'books']; let w = 0;
/** whatever this phone is being asked to do, do it */
async function play(p, st) {
  const n = p.nick;
  if (st.k === 'vote' && await p.$('[data-a=g-vote]:not(.on)') && !await p.$('[data-a=g-vote].on')) { await shot(p, 'phone-vote'); await tap(p, '[data-a=g-vote]'); return; }
  if (st.k === 'bet' && !st.champs.includes(n) && await p.$('[data-a=g-beton]') && !await p.$('.cstake.on')) { await tap(p, `[data-a=g-beton]:nth-child(${1 + (w++ % 2)})`); await tap(p, '.cstake:not([disabled])'); await p.waitForTimeout(60); await shot(p, 'phone-bet'); return; }
  if (st.k === 'buzz' && st.champs.includes(n)) { if (await p.$('[data-a=g-buzz]')) { await shot(p, 'phone-buzz'); await tap(p, '[data-a=g-buzz]'); if (!p.help) { p.focused = p.focused || await p.evaluate(() => document.activeElement && document.activeElement.id === 'canswer'); } } return; }
  if (['answer', 'board'].includes(st.k) && st.by === n) {
    if (await p.$('[data-a=g-choose]')) { await shot(p, 'phone-choices'); await tap(p, '[data-a=g-choose]'); return; }
    if (await p.$('#canswer')) { const t = WORDS[w++ % WORDS.length]; await p.fill('#canswer', t, { timeout: 500 }).catch(() => {}); await shot(p, 'phone-answer'); await p.press('#canswer', 'Enter', { timeout: 500 }).catch(() => {}); }
    return;
  }
  if (st.k === 'steal') {
    if (await p.$('#cideas button')) await shot(p, 'phone-ideas');
    if (await p.$('[data-a=g-choose]')) { await tap(p, '[data-a=g-choose]'); return; }
    if (await p.$('#canswer')) { await p.fill('#canswer', WORDS[w++ % WORDS.length], { timeout: 500 }).catch(() => {}); await shot(p, 'phone-steal'); await tap(p, '[data-a=g-say]'); } return;
  }
  if (st.k === 'board' && await p.$('#canswer')) { await shot(p, 'phone-early'); return; }
  if (st.k === 'final') {
    if (await p.$('[data-a=g-choose]')) { await tap(p, '[data-a=g-choose]'); return; }
    if (await p.$$eval('.cfin', l => l.length) >= 3) { await shot(p, 'phone-final'); await tap(p, '[data-a=g-done]'); return; }
    if (await p.$('#canswer')) { await p.fill('#canswer', WORDS[w++ % WORDS.length], { timeout: 500 }).catch(() => {}); await tap(p, '[data-a=g-say]'); } else await tap(p, '[data-a=g-done]');
  }
  if (['won', 'score', 'over', 'round'].includes(st.k)) await shot(p, 'phone-' + st.k);
}
function secrets(p, rid) {
  return p.heard.every(v => { const flat = JSON.stringify({ ...v, you: 0 }), mid = v.round && !['reveal', 'score', 'finalshow', 'over'].includes(v.phase.k);
    return !/"votes"|"bets"|"ideas"|"wrong"|"says"/.test(flat) && (v.phase.k === 'over' || !/"purse"|"total"/.test(flat)) && (!mid || v.round.slots.every(s => !s || s.by)) && (rid === null ? !v.you : !v.you || v.you.rid === rid); });
}
try {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side'); await tv.waitForTimeout(300); await shot(tv, 'tv-choosing');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); phones[1].help = true; await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:rounds"][data-v="0"]'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  const rids = await tv.evaluate(ns => ns.map(n => Object.values(window.__k.s.players).find(p => p.name === n).rid), names);
  const run = async (host, ps, until, limit = 200000) => {
    const t0 = Date.now(); let st, was = '';
    while (Date.now() - t0 < limit) {
      st = await kst(host); if (until(st)) return st;
      if (st.k !== was) { was = st.k; if (host === tv && !shots.has('tv-' + st.k)) { await tv.waitForTimeout(st.k === 'said' ? 560 : st.k === 'steal' ? 900 : st.k === 'reveal' ? 900 : 350); if ((await kst(tv)).k === st.k) await shot(tv, 'tv-' + st.k); } }
      if (host === tv && st.k === 'board' && st.strikes === 1) await shot(tv, 'tv-strike1');
      await Promise.all(ps.map(p => play(p, st))); await host.waitForTimeout(60);
    }
    return st;
  };
  let st = await run(tv, phones, s => s.n === 1 && s.k === 'vote'); check(st.n === 1, 'round one is played from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.n === before.n && JSON.stringify(after.scores) === JSON.stringify(before.scores), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.cbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.scores)); await tv.waitForTimeout(6000); await shot(tv, 'tv-end'); await shot(phones[2], 'phone-end');
  check(phones.some(p => p.focused), 'buzzing opens the answer box straight away');
  phones.forEach((p, i) => check(p.heard.length > 30 && secrets(p, rids[i]), `${names[i]}'s phone was never sent anyone else's secrets (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.cside.on'); check(true, 'play again: same people, same sides');

  // a phone hosts a solo game, a TV watches, and a code typed on the main page finds it
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:teams"][data-v="4"]'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/c-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8784/?join=${hc}&${R}`, 'Mo'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/champions/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(400); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  st = await run(hp, [hp, lost], s => s.n === 0 && s.k === 'board', 60000); await wt.waitForTimeout(500); await shot(wt, 'tv-solo-board'); st = await run(hp, [hp, lost], s => s.n === 1 && s.k === 'round', 90000);
  check(st.n === 1 && await wt.evaluate(() => window.__k.v.round.n) >= 0, 'a phone hosts and plays solo, and the watching TV follows'); await shot(wt, 'tv-solo-round'); check(wt.heard.length > 10 && secrets(wt, null), 'the watching TV is sent no secrets');
} catch (e) { console.log('FAIL', e.stack); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
