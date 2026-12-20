// Dad's Snakes and Ladders end to end: the real /snakes/ page in headless Chromium. A TV, three phones and one
// computer player play a whole game through the local relay, using jokers and answering questions.
// Run: npm run snakese2e   (screenshots: test/shots/s-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.png': 'image/png', '.m4a': 'audio/mp4' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8796);
const relay = await startRelay(8795);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8795';
const SPEED = +(process.env.SPEED || 3);
try {
  const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8796/snakes/?tv&speed=${SPEED}&${R}`);
  await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__k.code);
  check(/^[A-Z]{4}$/.test(code), 'TV opened room ' + code);
  const names = ['Grandma', 'Leo', 'Attila'], phones = [];
  for (let i = 0; i < names.length; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(names[i] + ': ' + e.message));
    if (i < 2) await p.goto(`http://localhost:8796/snakes/?join=${code}&${R}`);
    else { await p.goto(`http://localhost:8796/snakes/?play&${R}`); for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`); }
    await p.fill('#name', names[i]); await p.click('[data-a=join]');
    await p.waitForSelector('.hint.center'); phones.push(p);
  }
  await tv.click('[data-a=bot]');
  await tv.click('[data-a=jokers][data-v="2"]');
  await tv.click('[data-a=time][data-v="0"]');
  await tv.waitForTimeout(600);
  await tv.screenshot({ path: SHOTS + '/s-1-lobby.png' }); await phones[0].screenshot({ path: SHOTS + '/s-1-phone-lobby.png' });
  check((await tv.evaluate(() => Object.keys(window.__k.s.players).length)) === 4, 'four players in');
  await tv.click('[data-a=dad]'); await tv.waitForFunction(() => window.__k.s.settings.dad === false, null, { timeout: 4000 });
  check(true, 'the TV can switch Dad off');
  await tv.click('[data-a=dad]'); await tv.waitForFunction(() => window.__k.s.settings.dad !== false, null, { timeout: 4000 });
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 5000 });
  await tv.waitForTimeout(500); await tv.screenshot({ path: SHOTS + '/s-2-intro.png' });
  const seen = new Set(), used = new Set(); let guard = 0;
  const shot = async (k, fn) => { if (seen.has(k)) return; seen.add(k); await fn(); };
  while (guard++ < 3000) {
    const st = await tv.evaluate(() => { const s = window.__k.s, p = s.players[s.turn.pid]; return { k: s.phase.k, pid: s.turn.pid, name: p && p.name, can: s.phase.canChange, n: s.phase.n, dadAt: s.dad && s.dad.at, now: Date.now(), slide: s.phase.slide && s.phase.slide.kind }; });
    if (st.k === 'over') break;
    const i = names.indexOf(st.name), ph = i >= 0 ? phones[i] : null;
    if (st.k === 'turn' && ph) {
      // Grandma plays her jokers when she has them; the others just throw
      const jb = i === 0 ? (await ph.$('[data-a=j-pick]')) || (await ph.$('[data-a=j-double]')) || (await ph.$('[data-a=j-swap]')) : null;
      const roll = await ph.$('[data-a=roll]');
      if (jb) {
        const a = await jb.getAttribute('data-a'); used.add(a);
        await shot('turn-joker', () => ph.screenshot({ path: SHOTS + '/s-3-phone-myturn.png' }));
        await jb.click();
        if (a === 'j-pick') { await ph.waitForSelector('[data-a=picked]'); await shot('pick', () => ph.screenshot({ path: SHOTS + '/s-3-phone-pick.png' })); await ph.click('[data-a=picked][data-n="5"]'); }
        if (a === 'j-swap') { await ph.waitForSelector('[data-a=swapto]'); await ph.click('[data-a=swapto]'); }
      } else if (roll) { await roll.click(); }
    }
    if (st.k === 'rolled' && st.can && ph) {
      const over = await ph.$('[data-a=stay]');
      if (over) await shot('over', async () => { used.add('over'); await ph.screenshot({ path: SHOTS + '/s-4-phone-overshoot.png' }); await tv.screenshot({ path: SHOTS + '/s-4-tv-overshoot.png' }); });
      const btn = over ? await ph.$(i === 1 ? '[data-a=bounce]' : '[data-a=stay]') : i === 0 ? (await ph.$('[data-a=up]')) || (await ph.$('[data-a=reroll]')) || (await ph.$('[data-a=keep]')) : await ph.$('[data-a=keep]');
      if (btn) { const a = await btn.getAttribute('data-a'); if (a === 'up' || a === 'down' || a === 'reroll') { used.add(a); await shot('change', () => ph.screenshot({ path: SHOTS + '/s-4-phone-change.png' })); await shot('tv-change', () => tv.screenshot({ path: SHOTS + '/s-4-tv-rolled.png' })); } await btn.click().catch(() => {}); }
    }
    if (st.k === 'move' && st.slide) await shot('slide-' + st.slide, async () => { await tv.waitForTimeout(Math.round(1500 / SPEED)); await tv.screenshot({ path: SHOTS + `/s-5-tv-${st.slide}.png` }); });
    if (st.k === 'quiz' && !seen.has('q' + st.n)) {
      seen.add('q' + st.n);
      await phones[0].waitForTimeout(150);
      await shot('quiz', async () => { await phones[2].screenshot({ path: SHOTS + '/s-6-phone-quiz.png' }); });
      for (let k = 0; k < phones.length; k++) { const b = await phones[k].$(`[data-a=ans][data-n="${k % 4}"]`); if (b) await b.click().catch(() => {}); }
      await shot('tv-quiz', () => tv.screenshot({ path: SHOTS + '/s-6-tv-quiz.png' }));
    }
    if (st.k === 'reveal') await shot('reveal', async () => { await tv.screenshot({ path: SHOTS + '/s-7-tv-reveal.png' }); await phones[0].screenshot({ path: SHOTS + '/s-7-phone-reveal.png' }); });
    if (st.dadAt && st.now - st.dadAt > 700 && st.now - st.dadAt < 1600) await shot('dad', async () => { await tv.screenshot({ path: SHOTS + '/s-8-tv-dad.png' }); for (let k = 0; k < 3; k++) await phones[k].screenshot({ path: SHOTS + `/s-8-phone-dad-${k}.png` }); });
    await tv.waitForTimeout(60);
  }
  const fin = await tv.evaluate(() => window.__k.s);
  check(fin.phase.k === 'over', 'the game reached square 100');
  const ps = Object.values(fin.players);
  check(ps.some(p => p.pos === 100), 'someone is on 100: ' + ps.map(p => `${p.name} ${p.pos}`).join(', '));
  check(seen.has('quiz') && seen.has('reveal'), 'questions were asked and revealed');
  check(used.size > 0, 'jokers played from a phone: ' + [...used].join(', '));
  check(seen.has('dad'), "Dad's head came up");
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: SHOTS + '/s-9-over.png' }); await phones[0].screenshot({ path: SHOTS + '/s-9-phone-over.png' });
  check(!!(await tv.$('[data-a=game][data-v="../"]')) && !!(await phones[0].$('a.othergame[href^="../"]')), 'Main menu offered on the TV and phones after the game');
  await tv.click('[data-a=again]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'play again goes back to the lobby');
  // end a game part way through, from the TV, after an "are you sure?"
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 4000 });
  await tv.click('[data-a=end]'); await tv.waitForSelector('[data-a=endyes]');
  await tv.screenshot({ path: SHOTS + '/s-12-tv-end.png' });
  await tv.click('[data-a=endno]'); await tv.waitForTimeout(300);
  check((await tv.evaluate(() => window.__k.s.phase.k)) !== 'lobby', 'Keep playing carries on');
  await tv.click('[data-a=end]'); await tv.click('[data-a=endyes]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'Yes, end it goes back to the lobby');
  check(!!(await tv.$('[data-a=game][data-v="../"]')), 'the TV lobby has a Main menu button');
  // a phone hosts with no TV, and a TV shows that phone's game
  const hctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const hp = await hctx.newPage(); hp.on('pageerror', e => errors.push('host phone: ' + e.message));
  await hp.goto(`http://localhost:8796/snakes/?host&speed=${SPEED}&${R}`);
  await hp.fill('#name', 'Mo'); await hp.click('[data-a=join]');
  await hp.waitForSelector('.hcode');
  const hcode = (await hp.textContent('.hcode')).trim();
  check(/^[A-Z]{4}$/.test(hcode), 'phone host opened room ' + hcode);
  await hp.click('[data-a=h-bot]'); await hp.waitForTimeout(300);
  await hp.screenshot({ path: SHOTS + '/s-10-phonehost-lobby.png' });
  const w = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); w.on('pageerror', e => errors.push('watch: ' + e.message));
  await w.goto(`http://localhost:8796/snakes/?watch=${hcode}&${R}`);
  await w.waitForFunction(() => window.__k && Object.keys(window.__k.s.players).length === 2, null, { timeout: 6000 });
  check(true, 'watching TV sees the phone-hosted lobby');
  await hp.click('[data-a=start]');
  let rolls = 0;
  for (let k = 0; k < 400 && rolls < 3; k++) { const b = await hp.$('[data-a=roll]'); if (b) { await b.click().catch(() => {}); rolls++; } const kp = await hp.$('[data-a=keep]'); if (kp) await kp.click().catch(() => {}); const a = await hp.$('[data-a=ans]'); if (a) await a.click().catch(() => {}); await hp.waitForTimeout(80); }
  check(rolls === 3, 'the host phone threw the die three times');
  const wp = await w.evaluate(() => Object.values(window.__k.s.players).map(p => p.pos));
  check(wp.some(x => x > 0), 'the watching TV follows the counters: ' + wp.join(', '));
  await hp.click('[data-a=end]'); await hp.waitForSelector('[data-a=endyes]');
  await hp.screenshot({ path: SHOTS + '/s-12-phone-end.png' });
  await hp.click('[data-a=endyes]');
  await w.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'the host phone ended its game after asking');
  await w.screenshot({ path: SHOTS + '/s-11-watch.png' }); await hp.screenshot({ path: SHOTS + '/s-11-phonehost-game.png' });
} catch (e) { console.log('FAIL', e.message); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good');
process.exit(fails ? 1 : 0);
