// Thin Ice end to end: the real /thinice/ page in headless Chromium. A TV, four phones and two computer players play a whole team game on
// the local relay by pressing the real buttons, a reloaded TV and phone carry on, and a phone hosts a solo game with a TV watching.
// Every message a phone or watching TV receives is checked for secrets. Run: npm run gamee2e -- thinice   (screenshots: test/shots/i-*.png)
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
}).listen(8776);
const relay = await startRelay(8775);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8775', URL0 = 'http://localhost:8776/thinice/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/i-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
/** everything, from the host's own page: the test plays with the answers in hand */
const kst = p => p.evaluate(() => { const s = window.__k.s, c = s.trip, f = s.last, nm = r => s.players[r] && s.players[r].name;
  return { k: s.phase.k, held: s.phase.held, n: c ? c.n : 99, who: c && nm(c.who), at: c ? c.at : -9, pick: c ? c.pick : -1, asked: c && c.asked, lies: c && c.floes.map(x => x.lie), st: c && c.floes.map(x => x.st), pot: c && c.pot, lives: c && c.lives, cols: c && c.cols, why: c && c.why, row: f ? f.row : -1, good: f ? f.sets[f.row].good : -1, scores: s.scores, added: Object.values(s.players).reduce((t, q) => ({ ...t, [q.side]: (t[q.side] || 0) + q.pts }), {}), sides: Object.fromEntries(Object.values(s.players).map(q => [q.name, q.side])), sleighs: s.sleighs }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
async function play(p, st, i) {
  const n = p.nick;
  if (st.k === 'vote') { if (await p.$('.ivote') && !await p.$('.ivote.on')) { await shot(p, 'phone-vote'); await tap(p, '.ivote'); } return; }
  if (st.k === 'choose') {
    if (st.who !== n) {
      if (await p.$('.ifloe')) await shot(p, 'phone-watch');
      // one side sends its sleigh, once there is something to save
      if (st.pot >= 200 && n === 'Zsofia' && st.sides[n] === st.sides[st.who] && await p.$('[data-a=g-sure]')) { await tap(p, '[data-a=g-sure]'); await shot(p, 'phone-sleigh'); await tap(p, '[data-a=g-sleigh]'); } return;
    }
    if (st.at >= 0) await shot(p, 'phone-choose2'); else await shot(p, 'phone-choose');
    if (await p.$('[data-a=g-shore]')) { await shot(p, 'phone-shore'); await tap(p, '[data-a=g-shore]'); return; }
    const on = await p.$$eval('[data-a=g-sel]', l => l.map(b => +b.dataset.i)); if (!on.length) { await tap(p, '[data-a=g-walk]'); return; }
    // Leo is reckless, the rest know what they are doing, but everybody puts a foot wrong once
    const wrong = n === 'Leo' || (st.lives === 3 && st.pot >= 100), want = on.find(x => st.lies[x] === wrong) ?? on.find(x => !st.lies[x]) ?? on[0];
    if (!await p.$('[data-a=g-go]')) await tap(p, `[data-a=g-sel][data-i="${want}"]`); await shot(p, 'phone-picked'); if (!(n !== 'Leo' && await tap(p, '[data-a=g-ask]'))) await tap(p, '[data-a=g-go]'); return;
  }
  if (st.k === 'call') { if (await p.$('.icall:not(.set)')) { await shot(p, 'phone-call'); const right = (i + st.pick) % 3 > 0; await tap(p, `.icall .${(!st.lies[st.pick]) === right ? 'yes' : 'no'}`); } return; }
  if (st.k === 'advice') { if (st.who === n) { await shot(p, 'phone-advice'); await tap(p, '[data-a=g-step][data-on]'); } return; }
  if (st.k === 'final') { if (await p.$('[data-a=g-pick]') && !await p.$('.ifloe.on')) { await shot(p, 'phone-final'); await tap(p, `[data-a=g-pick][data-i="${i === 0 || st.row < i ? st.good : (st.good + 1) % 3}"]`); } return; }
  if (['picked', 'ashore', 'finalintro', 'over'].includes(st.k)) { await p.waitForTimeout(60); await shot(p, 'phone-' + st.k); }
}
/** nothing about thin ice, unread floes, unfinished calls or the last crossing's answers may reach anyone early */
const clean = p => p.heard.every(v => { const k = v.phase.k, c = v.trip, f = v.last; return !/"votes"|"sets"/.test(JSON.stringify(v)) && (!c || k === 'ashore' || (c.floes.every(x => !('lie' in x) && !!x.t === x.st > 0) && (['advice', 'step'].includes(k) || !Object.keys(c.calls).length))) && (!f || ['finalshow', 'over'].includes(k) || (f.good === -1 && !Object.keys(f.picks).length)); });
const run = async (host, ps, until, look, limit = 200000) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at + st.pick + st.row;
    if (id !== was) { was = id; const n = (look === host ? 'tv-' : 'tv-solo-') + st.k + (st.k === 'step' ? (st.held ? '-held' : '-lie') : st.k === 'ashore' ? '-' + st.why : st.k === 'choose' && st.pot > 100 ? '-far' : ''); if (!shots.has(n) && (look === host || ['call', 'final', 'subject'].includes(st.k))) { if (st.k === 'step') { await shot(look, 'tv-creak'); await look.waitForTimeout(1500 / SPEED + 150); } else await look.waitForTimeout(450); await shot(look, n); } }
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(40);
  } return st;
};
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`);
  await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.n === 2 && s.k === 'choose', tv); check(st.n === 2, 'two crossings are played from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.n === before.n && JSON.stringify(after.lies) === JSON.stringify(before.lies), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.ibar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over', tv); check(st.k === 'over' && st.row > 0, 'the game ends ' + JSON.stringify(st.scores)); check(['A', 'B'].every(x => st.scores[x] === st.added[x]), 'the scores on the screen add up ' + JSON.stringify(st.added)); await tv.waitForTimeout(1500); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p), `${names[i]}'s phone was never sent a secret (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.iside.on'); check(true, 'play again: same people, same sides');
}
async function alone() {
  // a phone hosts a solo game on the long lake, a TV watches, and a code typed on the main page finds it
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:teams"][data-v="4"]'); await hp.click('[data-a="h:set:lake"][data-v="1"]'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/i-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8776/?join=${hc}&${R}`, 'Mo'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/thinice/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(300); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  const st = await run(hp, [hp, lost], s => s.n === 2, wt, 120000); check(st.n === 2, 'a phone hosts and plays solo, and the watching TV follows'); check(wt.heard.length > 10 && clean(wt) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(lost), "nor is the other player's phone");
}
// the two games run side by side
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
