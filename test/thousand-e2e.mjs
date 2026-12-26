// 1000 to 1 end to end: the real /1000/ page in headless Chromium. A TV, three phones and one computer
// player play a Quick game through the local relay. Run: npm run thousande2e (screenshots: test/shots/k-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press, leave, done, open } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.png': 'image/png' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8798);
const relay = await startRelay(8797);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8797';
try {
  const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8798/1000/?tv&speed=4&${R}`);
  await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__k.code);
  check(/^[A-Z]{4}$/.test(code), 'TV opened room ' + code);
  const names = ['Grandma', 'Leo', 'Attila'], phones = [];
  for (let i = 0; i < names.length; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(names[i] + ': ' + e.message));
    if (i < 2) await p.goto(`http://localhost:8798/1000/?join=${code}&${R}`);
    else { await p.goto(`http://localhost:8798/1000/?play&${R}`); for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`); }
    await p.fill('#name', names[i]); await p.click('[data-a=join]');
    await p.waitForSelector('.hint.center'); phones.push(p);
  }
  await press(tv, 'set:quick', 1);
  await press(tv, 'bot');
  await tv.waitForTimeout(500);
  await tv.screenshot({ path: SHOTS + '/k-1-lobby.png' }); await phones[0].screenshot({ path: SHOTS + '/k-1-phone-lobby.png' });
  check((await tv.evaluate(() => Object.keys(window.__k.s.players).length)) === 4, 'four players seated');
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 5000 });
  await tv.waitForTimeout(400); await tv.screenshot({ path: SHOTS + '/k-2-intro.png' });
  const shot = new Set(); let guard = 0, inputs = new Set(); const t0 = Date.now();
  await tv.evaluate(() => { window.__frames = 0; const f = () => { window.__frames++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  while (guard++ < 3000 && Date.now() - t0 < 420000) {
    const st = await tv.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, step: s.step, rung: s.ladder[s.step], how: s.cur && s.cur.puzzle.type, low: s.cur && s.cur.puzzle.lowRungInput, a: s.cur && s.cur.puzzle.a, choices: s.cur && s.cur.puzzle.choices, players: Object.values(s.players).map(p => ({ n: p.name, st: p.status, sc: p.score })) }; });
    if (st.k === 'over') break;
    if (st.k === 'decide' && !shot.has('d' + st.step)) {
      shot.add('d' + st.step);
      for (let i = 0; i < phones.length; i++) {
        const btn = await phones[i].$(i === 0 && st.rung <= 20 ? '[data-a=save]' : '[data-a=go]');
        if (btn) await btn.click();
      }
      if (!shot.has('decide')) { shot.add('decide'); await phones[0].waitForTimeout(150); await tv.screenshot({ path: SHOTS + '/k-4-decide.png' }); }
    }
    if (st.k === 'ask' && !shot.has('a' + st.step)) {
      shot.add('a' + st.step);
      await phones[0].waitForTimeout(300);
      for (let i = 0; i < phones.length; i++) {
        const p = phones[i]; const right = i !== 1 || st.step < 3; // Leo starts getting things wrong
        if (await p.$('[data-a=pick]')) { inputs.add('choice'); const idx = st.choices.indexOf(st.a); await p.click(`[data-a=pick][data-i="${right ? idx : (idx + 1) % st.choices.length}"]`); }
        else if (await p.$('[data-a=key]')) { inputs.add('keypad'); for (const ch of (right ? st.a : '999').replace(/[^0-9.]/g, '')) await p.click(`[data-a=key][data-k="${ch}"]`); await p.click('[data-a=send]'); }
        else if (await p.$('[data-a=tile]')) { inputs.add('tiles'); const letters = await p.$$eval('[data-a=tile]', b => b.map(x => x.textContent)); const used = new Set();
          for (const ch of st.a.toUpperCase().replace(/[^A-Z]/g, '')) { const j = letters.findIndex((l, k) => l === ch && !used.has(k)); used.add(j); await p.click(`[data-a=tile][data-i="${j}"]`); } await p.click('[data-a=send]'); }
        else if (await p.$('#typed')) { inputs.add('typed'); await p.fill('#typed', right ? st.a.toLowerCase() : 'no idea'); await p.click('[data-a=send]'); }
        if (!shot.has('ph-' + i) && i === 0) { shot.add('ph-' + i); }
      }
      if (!shot.has('ask')) { shot.add('ask'); await tv.screenshot({ path: SHOTS + '/k-3-ask.png' }); }
      if (st.low && !shot.has('typedlow')) { shot.add('typedlow'); await phones[2].screenshot({ path: SHOTS + '/k-3-phone-typed.png' }); }
    }
    if (st.k === 'ask' && !shot.has('rebus')) {
      const hasRebus = await tv.evaluate(() => !!window.__k.s.cur?.puzzle.rebus);
      if (hasRebus) { shot.add('rebus'); await tv.screenshot({ path: SHOTS + '/k-3-rebus.png' }); }
    }
    if (st.k === 'reveal' && !shot.has('r' + st.step)) {
      shot.add('r' + st.step);
      if (!shot.has('reveal')) { shot.add('reveal'); await tv.waitForTimeout(1200); await tv.screenshot({ path: SHOTS + '/k-5-reveal.png' }); await phones[0].screenshot({ path: SHOTS + '/k-5-phone-reveal.png' }); await phones[1].screenshot({ path: SHOTS + '/k-5-phone-reveal-leo.png' }); }
    }
    await tv.waitForTimeout(200);
  }
  const fin = await tv.evaluate(() => window.__k.s); const fps = await tv.evaluate(() => window.__frames) / ((Date.now() - t0) / 1000); console.log('     ended at', fin.phase.k, 'step', fin.step, 'loops', guard, 'secs', Math.round((Date.now() - t0) / 1000), 'TV fps', fps.toFixed(1));
  check(fin.phase.k === 'over', 'the show reached the end');
  const ps = Object.values(fin.players), g = ps.find(p => p.name === 'Grandma'), l = ps.find(p => p.name === 'Leo'), a = ps.find(p => p.name === 'Attila');
  check(g.status === 'saved' && g.endedAt <= 20 && g.endedAt > 1, `Grandma saved (${g.status} at ${g.endedAt}, ${g.score})`);
  check(l.status === 'out' && l.endedAt <= 100, `Leo knocked out (${l.status} at ${l.endedAt}, ${l.score})`);
  check(a.status === 'saved' && a.best === 1 && a.score > g.score, `Attila cleared the 1 rung (${a.score})`);
  console.log('inputs seen:', [...inputs].join(', '));
  await tv.waitForTimeout(800);
  await tv.screenshot({ path: SHOTS + '/k-6-over.png' }); await phones[2].screenshot({ path: SHOTS + '/k-6-phone-over.png' });
  const board = await tv.evaluate(() => window.__k.board.top(5));
  check(board.length === 3 && board[0].name === 'Attila', 'Hall of Fame recorded the three humans');
  // cancelling half way: the TV asks first; a phone can leave (asked first too)
  await tv.click('[data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby');
  check(await open(tv, 'settings').then(() => tv.isVisible('[data-a=menu]')), 'TV lobby has a Main menu button'); await done(tv);
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 5000 });
  await leave(tv, 'endask'); await tv.waitForSelector('[data-panel=end]');
  await tv.screenshot({ path: SHOTS + '/k-7-end-confirm.png' });
  await done(tv);
  check((await tv.evaluate(() => window.__k.s.phase.k)) !== 'lobby' && !(await tv.$('[data-panel=end]')), '"Keep playing" carries on');
  await phones[1].click('[data-a=settings]'); await phones[1].waitForSelector('[data-a=mainmenu]');
  await phones[1].screenshot({ path: SHOTS + '/k-7-phone-leave.png' });
  await phones[1].click('[data-a=panelno]'); await phones[1].waitForSelector('[data-a=settings]');
  check(true, 'a phone finds the way out in Settings, and can change its mind');
  await leave(tv, 'endask'); await tv.click('[data-a=end]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 3000 });
  check(true, 'ending the show part way takes everyone back to the lobby');
} catch (e) { console.log('FAIL', e.message); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good');
process.exit(fails ? 1 : 0);
