// Phones only: one phone hosts (and plays), three join, no TV. Halfway through, a TV starts watching,
// and the host phone reloads (as if Safari was closed and reopened) and the race carries on.
// Run: npm run phonehoste2e   (screenshots go to test/shots/host-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8788);
const relay = await startRelay(8787);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0;
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const errors = [];
const R = 'relay=ws://localhost:8787', BASE = 'http://localhost:8788/';
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
try {
  // the host opens the short link on a phone and picks "Host a race"
  const hctx = await phoneCtx(); const host = await hctx.newPage();
  await host.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('longrace.name', 'Old Name'); } });
  host.on('pageerror', e => errors.push('host: ' + e.message));
  await host.goto(`${BASE}?${R}`);
  await host.screenshot({ path: SHOTS + '/host-0-chooser.png' });
  await host.click('a.hosttile >> nth=0');
  await host.fill('#name', 'Attila');
  await host.click('[data-a=join]');
  await host.waitForSelector('.hostcard', { timeout: 10000 });
  const code = await host.evaluate(() => window.__lr.code);
  check((await host.textContent('.bar b')) === 'Attila', 'the name typed on the host phone is used, not an old saved one');
  check(await host.evaluate(() => { const r = document.querySelector('.hostcard').getBoundingClientRect(); return r.top < innerHeight; }), 'host controls are on the first screen');
  check(/^[A-Z]{4}$/.test(code), 'host phone opened room ' + code);
  await host.click('[data-a=h-opts]');
  await host.click('[data-a=h-len][data-n="10"]');
  await host.click('[data-a=h-bot][data-n="2"]');
  check(await host.evaluate(() => Object.values(window.__lr.s.players).some(p => p.bot && p.skill === 2)), 'a Hard computer was added');
  // family pack, if one is sealed in
  await host.fill('#fampass', process.env.FAMILY_PASS || '');
  await host.click('[data-a=h-fam]');
  await host.waitForTimeout(2500);
  const fam = await host.evaluate(() => window.__lr.s.family);
  console.log('     family pack:', fam ? 'on' : 'not available');

  const names = ['Ann', 'Bob', 'Cat'];
  const phones = [host];
  for (const n of names) {
    const p = await (await phoneCtx()).newPage(); p.on('pageerror', e => errors.push(n + ': ' + e.message));
    await p.goto(`${BASE}?join=${code}&${R}`); await p.fill('#name', n); await p.click('[data-a=join]');
    await p.waitForSelector('[data-a=pace]'); phones.push(p);
  }
  await phones[2].click('[data-a=pace][data-n="2"]'); // Bob takes plenty of time
  await host.waitForTimeout(800);
  const st = await host.evaluate(() => window.__lr.s);
  check(Object.keys(st.players).length === 5 && st.rounds === 10, 'host lobby: 4 people, 1 computer, Short race');
  await host.screenshot({ path: SHOTS + '/host-1-lobby.png', fullPage: true });
  await host.click('[data-a=start]');
  await host.waitForFunction(() => window.__lr.s.phase.k !== 'lobby', null, { timeout: 5000 });
  check(true, 'race started from the host phone');

  let tv = null, reloaded = false, shot = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 400000) {
    let s;
    try { s = await host.evaluate(() => window.__lr && window.__lr.s && { k: window.__lr.s.phase.k, n: window.__lr.s.cur ? window.__lr.s.cur.n : -1 }); } catch { s = null; }
    if (!s) { await host.waitForTimeout(300); continue; }
    if (s.k === 'over') break;
    if (s.n === 2 && !tv) {
      tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', e => errors.push('tv: ' + e.message));
      await tv.goto(`${BASE}?${R}`); await tv.click('.hubfoot a[href*="?watch"] >> nth=0'); await tv.fill('#wcode', code); await tv.click('[data-a=watch]');
      await tv.waitForFunction(() => window.__lr.s.phase.k !== 'lobby', null, { timeout: 10000 });
      check(true, 'a TV joined part way and shows the race');
    }
    if (s.n === 4 && !reloaded && s.k === 'title') {
      reloaded = true;
      await host.reload();
      await host.waitForFunction(() => window.__lr && window.__lr.s && window.__lr.s.round >= 4 && window.__lr.code, null, { timeout: 15000 });
      check(true, 'host phone reloaded and the race carried on');
      continue;
    }
    if (s.k === 'ask') {
      for (let i = 0; i < phones.length; i++) {
        const p = phones[i];
        try {
          if (await p.$('.keypad')) { for (const d of String(1950 + i)) await p.click(`.keypad [data-n="${d}"]`); await p.click('[data-a=sendguess]'); }
          else if (await p.$('[data-a=orderpick]')) { for (let k = 0; k < 4; k++) await p.click('[data-a=orderpick]:not([disabled]) >> nth=0'); await p.click('[data-a=ordersend]'); }
          else if (await p.$('[data-a=ans]')) await p.click(`[data-a=ans] >> nth=${i % 4}`);
        } catch { /* moved on */ }
      }
      await host.waitForFunction(n => !window.__lr.s.cur || window.__lr.s.cur.n !== n || window.__lr.s.phase.k !== 'ask', s.n, { timeout: 120000 }).catch(() => {});
    } else if (s.k === 'move' && !shot.has('move' + (tv ? 'tv' : ''))) {
      shot.add('move' + (tv ? 'tv' : '')); await host.waitForTimeout(2000);
      await phones[1].screenshot({ path: SHOTS + `/host-2-strip${tv ? '-tv' : ''}.png` });
      if (tv) await tv.screenshot({ path: SHOTS + '/host-3-watch-tv.png' });
    } else await host.waitForTimeout(300);
  }
  const end = await host.evaluate(() => window.__lr.s);
  check(end.phase.k === 'over', 'phones-only race finished (' + end.phase.k + ')');
  check(reloaded, 'host reload was tested');
  await host.waitForTimeout(1500);
  await phones[1].screenshot({ path: SHOTS + '/host-4-over.png', fullPage: true });
  if (tv) { await tv.waitForTimeout(1000); check(await tv.evaluate(() => window.__lr.s.phase.k) === 'over', 'the watching TV saw the finish'); }
  check(!(await phones[1].$('[data-a=again]')), 'players\' phones have no Back to setup');
  await host.click('[data-a=again]');
  await host.waitForFunction(() => window.__lr.s.phase.k === 'lobby', null, { timeout: 5000 });
  check(true, 'back to setup from the host phone');
} catch (e) { fails++; console.log('FAIL', e); }
check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
await browser.close(); relay.close(); web.close();
console.log(fails ? fails + ' failures' : 'phone host ok');
process.exit(fails ? 1 : 0);
