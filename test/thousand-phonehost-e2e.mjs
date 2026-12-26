// 1000 to 1 hosted on a phone: no TV host. One phone hosts (and plays), two join, a computer plays too.
// Part way, a TV starts watching, and the host phone reloads (as if Safari was closed) and the show carries on.
// Run: npm run thousandhoste2e   (screenshots: test/shots/kh-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press, leave, open } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.png': 'image/png' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8796);
const relay = await startRelay(8795);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8795', BASE = 'http://localhost:8796/1000/';
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
try {
  const hctx = await phoneCtx(); let host = await hctx.newPage();
  host.on('pageerror', e => errors.push('host: ' + e.message));
  await host.goto(`${BASE}?speed=4&${R}`);
  await host.screenshot({ path: SHOTS + '/kh-0-chooser.png' });
  await host.click('#c-host');
  await host.fill('#name', 'Attila'); await host.click('[data-a=join]');
  await host.waitForSelector('.hostcard', { timeout: 10000 });
  const code = await host.evaluate(() => window.__k.code);
  check(/^[A-Z]{4}$/.test(code), 'host phone opened room ' + code);
  check(await host.evaluate(() => document.querySelector('.hostcard').getBoundingClientRect().top < innerHeight), 'host controls are on the first screen');
  await press(host, 'h:set:quick', 1);
  await press(host, 'h:bot');
  await open(host, 'setup'); await host.fill('#hgroup', 'Hills'); await host.click('[data-a=h-group]'); await host.evaluate(() => document.activeElement.blur()); await host.waitForTimeout(400);
  // a redraw in the middle of a tap must not swallow it
  const lives = await host.locator('[data-a="h:set:lives"][data-v="1"]').first(); await lives.evaluate(b => b.scrollIntoView({ block: 'center' })); const box = await lives.boundingBox();
  await host.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await host.mouse.down();
  await host.evaluate(() => { window.__k.s.settings.last = 30; window.__k.push(); }); await host.waitForTimeout(250); await host.mouse.up();
  check(await host.waitForFunction(() => window.__k.s.settings.lives === 2, null, { timeout: 3000 }).then(() => true, () => false), 'a tap counts even if the screen changes under it');
  await press(host, 'h:set:lives', 2); await press(host, 'h:set:last', 1);
  const phones = [host];
  for (const n of ['Ann', 'Bob']) {
    const p = await (await phoneCtx()).newPage(); p.on('pageerror', e => errors.push(n + ': ' + e.message));
    await p.goto(`${BASE}?join=${code}&${R}`); await p.fill('#name', n); await p.click('[data-a=join]');
    await p.waitForSelector('.hint.center'); phones.push(p);
  }
  await host.waitForTimeout(500);
  const st0 = await host.evaluate(() => ({ n: Object.keys(window.__k.s.players).length, quick: window.__k.s.settings.quick, g: window.__k.board.group }));
  check(st0.n === 4 && st0.quick && st0.g === 'Hills', `host lobby: 3 people + 1 computer, Quick, group Hills (${JSON.stringify(st0)})`);
  await host.screenshot({ path: SHOTS + '/kh-1-lobby.png', fullPage: true });
  await host.click('[data-a=start]');
  await host.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 5000 });
  check(true, 'show started from the host phone');

  let tv = null, reloaded = false; const done = new Set(); const t0 = Date.now();
  while (Date.now() - t0 < 520000) {
    let st;
    try { st = await host.evaluate(() => { const s = window.__k && window.__k.s; return s && window.__k.code && { k: s.phase.k, step: s.step, rung: s.ladder[s.step], a: s.cur && s.cur.puzzle.a, choices: s.cur && s.cur.puzzle.choices }; }); } catch { st = null; }
    if (!st) { await new Promise(r => setTimeout(r, 300)); continue; }
    if (st.k === 'over') break;
    if (st.step === 1 && !done.has('mini')) {
      done.add('mini'); await phones[1].waitForTimeout(400);
      check(!!(await phones[1].$('.minihouse')), 'no TV: phones show the little theatre');
    }
    if (st.step === 2 && !tv) {
      tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', e => errors.push('tv: ' + e.message));
      await tv.goto(`${BASE}?tv&${R}`); await tv.waitForSelector('[data-a=settings]'); await leave(tv, 'watch');
      await tv.waitForSelector('#wcode'); await tv.fill('#wcode', code); await tv.click('[data-a=show]');
      await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 10000 });
      check(true, 'a TV joined part way and shows the show');
      await phones[1].waitForFunction(() => !document.querySelector('.minihouse'), null, { timeout: 8000 }).catch(() => {});
      check(!(await phones[1].$('.minihouse')), 'a TV is watching: the little theatre goes away');
    }
    if (st.step === 4 && st.k === 'ask' && !reloaded) {
      reloaded = true;
      await host.goto(`${BASE}?host&speed=4&${R}`); // Safari closed and reopened on the same page
      await host.waitForFunction(() => window.__k && window.__k.code && window.__k.s.step >= 4, null, { timeout: 15000 });
      await host.waitForSelector('.kbar', { timeout: 15000 });
      check(true, 'host phone reloaded and the show carried on');
      phones[0] = host;
      continue;
    }
    if (st.k === 'decide' && !done.has('d' + st.step)) {
      done.add('d' + st.step);
      for (const p of phones) { const b = await p.$('[data-a=go]'); if (b) await b.click().catch(() => {}); }
    }
    if (st.k === 'ask' && !done.has('a' + st.step)) {
      done.add('a' + st.step);
      await host.waitForTimeout(250);
      for (let i = 0; i < phones.length; i++) {
        const p = phones[i], right = i === 0; // the host knows everything; the others guess
        try {
          if (await p.$('[data-a=pick]')) { const idx = st.choices.indexOf(st.a); await p.click(`[data-a=pick][data-i="${right ? idx : (idx + 1) % st.choices.length}"]`); }
          else if (await p.$('[data-a=key]')) { for (const ch of (right ? st.a : '999').replace(/[^0-9.]/g, '') || '9') await p.click(`[data-a=key][data-k="${ch}"]`); await p.click('[data-a=send]'); }
          else if (await p.$('[data-a=tile]')) { const letters = await p.$$eval('[data-a=tile]', b => b.map(x => x.textContent)); const used = new Set();
            for (const ch of (right ? st.a.toUpperCase().replace(/[^A-Z]/g, '') : letters[0])) { const j = letters.findIndex((l, k) => l === ch && !used.has(k)); used.add(j); await p.click(`[data-a=tile][data-i="${j}"]`); } await p.click('[data-a=send]'); }
          else if (await p.$('#typed')) { await p.fill('#typed', right ? st.a.toLowerCase() : 'no idea'); await p.click('[data-a=send]'); }
        } catch { /* the screen moved on */ }
      }
      if (!done.has('shot')) { done.add('shot'); await host.screenshot({ path: SHOTS + '/kh-2-host-ask.png' }); }
      if (tv && !done.has('tvshot')) { done.add('tvshot'); await tv.waitForTimeout(400); await tv.screenshot({ path: SHOTS + '/kh-3-tv-ask.png' }); }
    }
    await new Promise(r => setTimeout(r, 200));
  }
  const fin = await host.evaluate(() => window.__k.s);
  check(fin.phase.k === 'over', 'the show reached the end');
  check(reloaded && !!tv, 'the reload and the TV both happened');
  const att = Object.values(fin.players).find(p => p.name === 'Attila');
  check(att && att.score > 0, `the host scored (${att && att.score}, ${att && att.status})`);
  await host.waitForTimeout(800);
  if (tv) {
    const tvk = await tv.evaluate(() => window.__k.s.phase.k);
    check(tvk === 'over', 'the watching TV shows the end too');
    await tv.screenshot({ path: SHOTS + '/kh-4-tv-over.png' });
  }
  await host.screenshot({ path: SHOTS + '/kh-4-host-over.png' });
  const board = await host.evaluate(() => window.__k.board.top(5));
  check(board.length === 3, 'Hall of Fame on the host phone recorded the three humans');
} catch (e) { console.log('FAIL', e.message); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good');
process.exit(fails ? 1 : 0);
