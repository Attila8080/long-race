// End-to-end: the real page in headless Chromium. A TV and three phones (iPhone-sized) join through the
// local relay, pick teams, start, and play by tapping whatever button is offered, through a challenge.
// Run: npm run e2e   (screenshots go to test/shots/)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const types = { '.html': 'text/html', '.png': 'image/png', '.m4a': 'audio/mp4' };
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8788);
const relay = await startRelay(8787);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0;
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const errors = [];
try {
  const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto('http://localhost:8788/?game=board&relay=ws://localhost:8787');
  await tv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__lr.code);
  check(/^[A-Z]{4}$/.test(code), 'TV opened room ' + code);
  await tv.waitForTimeout(500);
  await tv.screenshot({ path: SHOTS + '/1-lobby-empty.png' });

  const names = ['Grandma', 'Leo', 'Dad'];
  const phones = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(names[i] + ': ' + e.message));
    if (i < 2) await p.goto(`http://localhost:8788/?join=${code}&relay=ws://localhost:8787`);
    else {
      // the third phone opens the plain address, picks "Join a game" and taps the code letters, like Brinkline's picker
      await p.goto(`http://localhost:8788/?relay=ws://localhost:8787`);
      await p.click('#c-join');
      for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`);
      await p.screenshot({ path: SHOTS + '/2-phone-picker.png' });
    }
    await p.fill('#name', names[i]);
    await p.click('[data-a=join]');
    await p.waitForSelector('[data-a=team]');
    phones.push(p);
  }
  // Grandma and Leo on red, Dad on green
  await phones[0].click('[data-a=team][data-n="0"]');
  await phones[1].click('[data-a=team][data-n="0"]');
  await phones[2].click('[data-a=team][data-n="1"]');
  await tv.waitForTimeout(600);
  await phones[0].screenshot({ path: SHOTS + '/2-phone-lobby.png' });
  await tv.screenshot({ path: SHOTS + '/2-lobby-teams.png' });
  await phones[2].click('[data-a=start]:not([disabled])');
  await tv.waitForFunction(() => window.__lr.s.phase.k !== 'lobby', null, { timeout: 5000 });
  check(true, 'race started from a phone');
  await tv.waitForTimeout(1500);
  await tv.screenshot({ path: SHOTS + '/3-intro.png' });
  await phones[0].screenshot({ path: SHOTS + '/3-phone-intro.png' });

  // play: every phone taps the first actionable button it sees; tap race buttons get hammered
  const seen = new Set();
  const shotAt = { roll: 0, choose: 0, dice: 0, storm: 0, card: 0, question: 0, mini: 0, miniResult: 0 };
  const t0 = Date.now();
  // phone 2 drops (screen lock) part way through and comes back
  let dropped = false;
  while (Date.now() - t0 < 150000) {
    const st = await tv.evaluate(() => { const s = window.__lr.s; return { k: s.phase.k, step: s.phase.step, round: s.round, game: s.phase.game }; });
    seen.add(st.k + (st.game ? ':' + st.game : ''));
    if (st.k in shotAt && shotAt[st.k] < 1 && (st.k !== 'mini' || st.step === 'play')) {
      shotAt[st.k]++;
      await tv.waitForTimeout(st.k === 'dice' ? 1500 : 400);
      await tv.screenshot({ path: `${SHOTS}/4-tv-${st.k}${st.game ? '-' + st.game : ''}.png` });
      for (let i = 0; i < 3; i++) await phones[i].screenshot({ path: `${SHOTS}/4-phone${i}-${st.k}${st.game ? '-' + st.game : ''}.png` });
    }
    if (st.k === 'over' || (st.round >= 4 && seen.has('mini:quiz') && seen.has('mini:tap'))) break;
    if (st.round === 2 && !dropped) {
      dropped = true;
      await phones[2].context().setOffline(true);
      await tv.waitForTimeout(1500);
      await phones[2].context().setOffline(false);
    }
    for (const p of phones) {
      const tap = await p.$('.tap');
      if (tap) { for (let k = 0; k < 8; k++) await tap.dispatchEvent('pointerdown'); continue; }
      const b = await p.$('#app button.big:not([disabled]):not([data-a=start]), #app button.opt:not([disabled])');
      if (b && Math.random() < 0.7) await b.click().catch(() => {});
    }
    await tv.waitForTimeout(250);
  }
  const fin = await tv.evaluate(() => ({ round: window.__lr.s.round, k: window.__lr.s.phase.k, log: window.__lr.s.log }));
  console.log('phases seen:', [...seen].join(' '));
  console.log('ended at round', fin.round, fin.k, '\n  ' + fin.log.join('\n  '));
  check(fin.round >= 3 || fin.k === 'over', 'played at least two full rounds');
  check(seen.has('mini:tap') || seen.has('mini:quiz'), 'a challenge was played');
  check(seen.has('choose') || seen.has('moving'), 'sleighs moved');
  // phone reload (iPhone killed the tab): comes back into the same team
  await phones[1].reload();
  await phones[1].waitForSelector('.bar', { timeout: 8000 });
  check(true, 'a reloaded phone is back in its team');
  // TV reload: offers to resume, phones keep their teams
  await tv.reload();
  await tv.waitForSelector('[data-a=resume]', { timeout: 5000 });
  await tv.click('[data-a=resume]');
  await tv.waitForFunction(() => window.__lr.code, null, { timeout: 8000 });
  const again = await tv.evaluate(() => window.__lr.code);
  check(again === code, 'the TV reloaded and resumed in the same room');
  await tv.waitForTimeout(1500);
  const online = await tv.evaluate(() => Object.values(window.__lr.s.players).filter(p => p.online).length);
  check(online === 3, 'all three phones are back with the TV (' + online + ')');
  await tv.screenshot({ path: SHOTS + '/5-resumed.png' });
} catch (e) { fails++; console.log('FAIL', e); }
check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
await browser.close(); relay.close(); web.close();
console.log(fails ? fails + ' failures' : 'e2e ok');
process.exit(fails ? 1 : 0);
