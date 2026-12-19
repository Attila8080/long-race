// Quiz Race end to end: the real page in headless Chromium. A TV, four phones (iPhone-sized) and two
// computer players race a Short game through the local relay. Grandma picks "Plenty of time".
// Run: npm run quize2e   (screenshots go to test/shots/quiz-*.png)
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
const R = 'relay=ws://localhost:8787';
let hasPack = false;
try {
  const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8788/?tv&${R}`);
  await tv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__lr.code);
  check(/^[A-Z]{4}$/.test(code), 'TV opened room ' + code);
  check(await tv.evaluate(() => window.__lr.s.quiz === true), 'Quiz Race is the default game');

  const names = ['Grandma', 'Leo', 'Dad', 'Auntie Jo'];
  const phones = [];
  for (let i = 0; i < names.length; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(names[i] + ': ' + e.message));
    if (i !== 2) await p.goto(`http://localhost:8788/?join=${code}&${R}`);
    else {
      await p.goto(`http://localhost:8788/?${R}`);
      await p.click('#c-join');
      for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`);
    }
    await p.fill('#name', names[i]);
    await p.click('[data-a=join]');
    await p.waitForSelector('[data-a=pace]');
    phones.push(p);
  }
  await phones[0].click('[data-a=pace][data-n="2"]');
  await phones[1].click('[data-a=color]');
  // only the TV sets up and starts the race: players' phones get no Start or Options
  check(!(await phones[0].$('[data-a=h-opts]')) && !(await phones[0].$('[data-a=start]')) && !(await phones[1].$('[data-a=start]')), 'players\' phones have no Start or Options with a TV');
  await tv.click('[data-a=opts]');
  await tv.click('[data-a=len][data-n="10"]'); await tv.click('[data-a=bot][data-n="0"]'); await tv.click('[data-a=bot][data-n="3"]');
  await tv.waitForFunction(() => window.__lr.s.rounds === 10 && Object.values(window.__lr.s.players).filter(p => p.bot).length === 2, null, { timeout: 8000 });
  check(true, 'the TV set the race length and added two computers');
  await tv.screenshot({ path: SHOTS + '/quiz-0-tv-options.png' });
  // the family pack: a wrong password is refused, the right one unlocks it
  await tv.click('[data-a=family]');
  await tv.fill('#fampass', 'sunderland');
  await tv.click('[data-a=famok]');
  await tv.waitForSelector('.fammsg', { timeout: 15000 });
  hasPack = !!process.env.FAMILY_PASS && !/No family pack/.test(await tv.textContent('.fammsg'));
  if (hasPack) {
    await tv.fill('#fampass', process.env.FAMILY_PASS || '');
    await tv.screenshot({ path: SHOTS + '/quiz-1-family-password.png' });
    await tv.click('[data-a=famok]');
    await tv.waitForFunction(() => window.__lr.s.family === true, null, { timeout: 15000 });
    check(true, 'family pack unlocked with the password');
  } else { console.log('(no family pack sealed in yet)'); await tv.click('[data-a=famcancel]'); }
  await tv.waitForTimeout(600);
  const st = await tv.evaluate(() => window.__lr.s);
  check(Object.keys(st.players).length === 6, 'six racers in the lobby');
  check(st.players[Object.keys(st.players).find(k => st.players[k].name === 'Grandma')].pace === 2, 'Grandma chose plenty of time');
  await tv.screenshot({ path: SHOTS + '/quiz-1-lobby.png' });
  await phones[0].screenshot({ path: SHOTS + '/quiz-1-phone-lobby.png' });
  await phones[3].evaluate(() => { const b = document.querySelector('[data-a=start]'); if (b) b.click(); });
  await tv.waitForTimeout(600);
  check(await tv.evaluate(() => window.__lr.s.phase.k === 'lobby'), 'a player\'s phone cannot start the race');
  if (await tv.$('[data-a=optsdone]')) await tv.click('[data-a=optsdone]');
  await tv.click('.lobbyctl [data-a=start]');
  await tv.waitForFunction(() => window.__lr.s.phase.k !== 'lobby', null, { timeout: 5000 });
  check(true, 'race started from the TV');

  const shot = new Set();
  const kinds = new Set(), styleShot = {};
  let famSeen = 0, famRound = -1;
  const t0 = Date.now();
  while (Date.now() - t0 < 400000) {
    const s = await tv.evaluate(() => ({ k: window.__lr.s.phase.k, r: window.__lr.s.cur && { n: window.__lr.s.cur.n, kind: window.__lr.s.cur.kind, style: window.__lr.s.cur.style, fam: window.__lr.s.cur.idx < 0 } }));
    if (s.k === 'over') break;
    const tag = s.r ? `${s.k}-${s.r.kind}` : s.k;
    if (s.r) kinds.add(s.r.style || s.r.kind);
    if (s.r && s.r.style && s.k === 'ask' && !styleShot[s.r.style]) { styleShot[s.r.style] = 1; await tv.waitForTimeout(400); await tv.screenshot({ path: SHOTS + '/quiz-style-' + s.r.style + '.png' }); await phones[0].screenshot({ path: SHOTS + '/quiz-style-' + s.r.style + '-phone.png' }); }
    if (s.r && s.r.fam && famRound !== s.r.n) { famRound = s.r.n; famSeen++; if (famSeen === 1 && s.k === 'ask') { await tv.waitForTimeout(400); await tv.screenshot({ path: SHOTS + '/quiz-2-family.png' }); await phones[2].screenshot({ path: SHOTS + '/quiz-2-phone-family.png' }); } }
    if (s.k === 'ask') {
      await tv.waitForTimeout(400);
      if (!shot.has(tag)) { shot.add(tag); await tv.screenshot({ path: `${SHOTS}/quiz-2-${tag}.png` }); await phones[0].screenshot({ path: `${SHOTS}/quiz-2-phone-${tag}.png` }); }
      for (let i = 0; i < phones.length; i++) {
        const p = phones[i];
        if (i === 3 && s.r.n === 2) continue; // Auntie Jo misses one: the round waits for her time, then moves on
        try {
          if (await p.$('.keypad')) { for (const d of String(1000 + i * 37)) await p.click(`.keypad [data-n="${d}"]`); await p.click('[data-a=sendguess]'); }
          else if (await p.$('[data-a=orderpick]')) { for (let k = 0; k < 4; k++) await p.click('[data-a=orderpick]:not([disabled]) >> nth=0'); if (i === 0) await p.screenshot({ path: `${SHOTS}/quiz-2-phone-order-picked.png` }); await p.click('[data-a=ordersend]'); }
          else if (await p.$('[data-a=ans]')) await p.click(`[data-a=ans] >> nth=${i % 4}`);
        } catch { /* the screen moved on */ }
      }
      await tv.waitForFunction(n => window.__lr.s.phase.k !== 'ask' || !window.__lr.s.cur || window.__lr.s.cur.n !== n, s.r.n, { timeout: 120000 });
    } else if (s.k === 'reveal') {
      if (!shot.has(tag)) { shot.add(tag); await tv.waitForTimeout(700); await tv.screenshot({ path: `${SHOTS}/quiz-3-${tag}.png` }); await phones[1].screenshot({ path: `${SHOTS}/quiz-3-phone-${tag}.png` }); }
      await tv.waitForTimeout(500);
    } else if (s.k === 'move' && !shot.has('move')) { shot.add('move'); await tv.waitForTimeout(1500); await tv.screenshot({ path: SHOTS + '/quiz-4-move.png' }); }
    else if (s.k === 'title' && !shot.has('title')) { shot.add('title'); await tv.screenshot({ path: SHOTS + '/quiz-1-title.png' }); await phones[0].screenshot({ path: SHOTS + '/quiz-1-phone-title.png' }); }
    else await tv.waitForTimeout(300);
  }
  const end = await tv.evaluate(() => window.__lr.s);
  check(end.phase.k === 'over', 'race finished (' + end.phase.k + ') in ' + Math.round((Date.now() - t0) / 1000) + 's');
  if (hasPack) check(famSeen > 0, 'family questions came up (' + famSeen + ')');
  check(kinds.size === 7, 'all seven round types in a Short race played: ' + [...kinds].join(', '));
  check(Object.values(end.players).some(p => p.score > 0), 'sleighs moved');
  await tv.waitForTimeout(1500);
  await tv.screenshot({ path: SHOTS + '/quiz-5-over.png' });
  await phones[0].screenshot({ path: SHOTS + '/quiz-5-phone-over.png' });
  // back to setup from the TV keeps everyone; players' phones don't get the button
  check(!(await phones[1].$('[data-a=again]')), 'players\' phones have no Back to setup');
  await tv.click('.lobbyctl [data-a=again]');
  await tv.waitForFunction(() => window.__lr.s.phase.k === 'lobby', null, { timeout: 5000 });
  check(await tv.evaluate(() => Object.keys(window.__lr.s.players).length) === 6, 'race again keeps all six racers');
  // the board game still works at ?game=board, and a phone that scans its code gets the board controller
  const btv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  btv.on('pageerror', e => errors.push('board tv: ' + e.message));
  await btv.goto(`http://localhost:8788/?game=board&${R}`);
  await btv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 8000 });
  const bcode = await btv.evaluate(() => window.__lr.code);
  const bctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const bp = await bctx.newPage(); bp.on('pageerror', e => errors.push('board phone: ' + e.message));
  await bp.goto(`http://localhost:8788/?join=${bcode}&${R}`);
  await bp.fill('#name', 'Pops'); await bp.click('[data-a=join]');
  await bp.waitForSelector('[data-a=team]', { timeout: 8000 });
  check(true, 'board game phone still joins its TV');
} catch (e) { fails++; console.log('FAIL', e); }
check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
await browser.close(); relay.close(); web.close();
console.log(fails ? fails + ' failures' : 'quiz race ok');
process.exit(fails ? 1 : 0);
