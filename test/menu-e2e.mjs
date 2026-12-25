// Going back after a game: "Back to setup" keeps the TV and the players; "Main menu" shows all three games,
// and a locked TV opens each game straight on its TV setup. A phone-hosted game has a Main menu button too.
// Run: npm run menue2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { readGames } from '../games.mjs';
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
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8787', BASE = 'http://localhost:8788/';
try {
  const tvCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const tv = await tvCtx.newPage(); tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`${BASE}?tv&${R}`);
  await tv.waitForFunction(() => window.__lr && window.__lr.code, null, { timeout: 15000 });
  const code = await tv.evaluate(() => window.__lr.code);
  const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  ph.on('pageerror', e => errors.push('phone: ' + e.message));
  await ph.goto(`${BASE}?join=${code}&${R}`); await ph.fill('#name', 'Ann'); await ph.click('[data-a=join]'); await ph.waitForSelector('[data-a=pace]');
  await tv.click('[data-a=opts]'); await tv.click('[data-a=bot][data-n="1"]'); await tv.click('[data-a=optsdone]');
  // finish a race quickly by jumping the TV's game to the end
  await tv.evaluate(() => { const s = window.__lr.s; s.phase = { k: 'over' }; s.cur = null; s.v += 10; });
  await tv.click('.corner [data-a=music]'); await tv.click('.corner [data-a=music]'); // any click redraws the TV's buttons
  await tv.waitForSelector('[data-a=again]', { timeout: 10000 });
  check((await tv.textContent('.lobbyctl')).includes('Back to setup') && (await tv.textContent('.lobbyctl')).includes('Main menu'), 'TV after a game: Back to setup and Main menu');
  await tv.click('.lobbyctl [data-a=again]');
  await tv.waitForSelector('[data-a=start]');
  const st = await tv.evaluate(() => ({ k: window.__lr.s.phase.k, n: Object.keys(window.__lr.s.players).length, code: window.__lr.code }));
  check(st.k === 'lobby' && st.n === 2 && st.code === code, 'Back to setup: same TV room, same players and computer');
  // ending a race part way asks first
  await tv.click('.lobbyctl [data-a=start]');
  await tv.waitForFunction(() => ['title', 'ask'].includes(window.__lr.s.phase.k), null, { timeout: 15000 });
  await tv.click('.corner [data-a=new]'); await tv.waitForSelector('[data-a=endyes]');
  check(/End this race/.test(await tv.textContent('#resume')), 'End race asks "are you sure?"');
  await tv.click('[data-a=endno]'); await tv.waitForTimeout(300);
  check(await tv.evaluate(() => window.__lr.s.phase.k !== 'lobby') && !(await tv.$('[data-a=endyes]')), 'Keep playing carries on');
  await tv.click('.corner [data-a=new]'); await tv.click('[data-a=endyes]');
  await tv.waitForFunction(() => window.__lr.s.phase.k === 'lobby', null, { timeout: 5000 });
  check(true, 'Yes, end it goes back to setup');
  // lock the TV, then go to the main menu
  await tv.click('[data-a=lock]');
  check(await tv.evaluate(() => localStorage.getItem('xmas.tvlock') === '1'), 'TV locked');
  await tv.click('.corner [data-a=menu]');
  await tv.waitForSelector('.tile', { timeout: 10000 });
  await tv.screenshot({ path: SHOTS + '/menu-locked.png' });
  const links = await tv.$$eval('.tile', as => as.map(a => a.getAttribute('href')));
  check(links.length === readGames().length && links.every(h => h.includes('?tv')), 'TV menu: a tile for every game, each opens as the TV ' + links.join(' '));
const inView = sel => tv.evaluate(q => [...document.querySelectorAll(q)].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), sel);
  check(await inView('.hubleft h1,.hubname,.hubfoot,.tile:focus'), 'the title, the picked game and the buttons fit on the screen');
  const wide = tv.viewportSize();
  for (const [width, height] of [[1280, 720], [1920, 1080], [1280, 620], [960, 540]]) {
    await tv.setViewportSize({ width, height }); await tv.waitForTimeout(250);
    check(await inView('.tile') && await tv.evaluate(() => { const b = document.querySelector('.tiles'); return b.scrollHeight <= b.clientHeight + 1; }), `every game fits with no scrolling at ${width} by ${height}`);
  }
  await tv.setViewportSize(wide);
  check(await tv.evaluate(() => document.activeElement && document.activeElement.classList.contains('tile')), 'first tile is highlighted for the remote');
  await tv.keyboard.press('ArrowRight');
  check(await tv.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-i') === '1'), 'arrow keys move between tiles');
  for (let i = 0; i < readGames().length; i++) await tv.keyboard.press('ArrowDown');
  await tv.waitForTimeout(900);
  const last = await tv.evaluate(() => { const t = document.activeElement; return { i: +t.getAttribute('data-i'), name: t.querySelector('b').textContent, big: document.querySelector('.hubname h2').textContent }; });
  check(last.i >= readGames().length - 3 && await inView('.tile:focus') && last.name === last.big, 'pressing down reaches the last row, with its name written large: ' + last.name);
  for (let i = 0; i < 4 && await tv.evaluate(() => document.activeElement.className === 'tile'); i++) await tv.keyboard.press('ArrowLeft');
  check(await tv.evaluate(() => !!document.activeElement.closest('.hubfoot')), 'left goes from the tiles to the buttons');
  for (let i = 0; i < 3 && await tv.evaluate(() => document.activeElement.className !== 'tile'); i++) await tv.keyboard.press('ArrowRight'); // along the buttons first
  check(await tv.evaluate(() => document.activeElement.className === 'tile'), 'and right goes back to the tiles');
  await ph.waitForFunction(() => /choosing the next game/.test(document.body.innerText), null, { timeout: 10000 });
  check(true, 'the phone is told the TV is choosing the next game');
  // pick Xmas Quiz: straight back to its TV setup
  await tv.click('.tile >> nth=0');
  await tv.waitForFunction(() => window.__lr && window.__lr.code && window.__lr.s.phase.k === 'lobby', null, { timeout: 15000 });
  check(true, 'Xmas Quiz opens on the locked TV, ready to set up');
  // the plain address on a TV or laptop shows the three games
  await tv.goto(`${BASE}?${R}`); await tv.waitForSelector('.tile');
  check((await tv.$$('.tile')).length === readGames().length, 'plain address on a TV: the games menu');
  // unlock from the menu
  await tv.goto(`${BASE}?menu&${R}`); await tv.click('#c-lock');
  check(await tv.evaluate(() => localStorage.getItem('xmas.tvlock') === null), 'TV unlocked from the menu');

  // a phone hosting on its own has Main menu in its setup
  const hp = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  hp.on('pageerror', e => errors.push('host phone: ' + e.message));
  // one "Show a phone's game here" button that works out which game the code belongs to
  const sp = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  sp.on('pageerror', e => errors.push('snakes phone: ' + e.message));
  await sp.goto(`${BASE}snakes/?host&${R}`); await sp.fill('#name', 'Mo'); await sp.click('[data-a=join]'); await sp.waitForSelector('.hcode', { timeout: 10000 });
  const scode = (await sp.textContent('.hcode')).trim();
  await tv.goto(`${BASE}?menu&${R}`); await tv.waitForSelector('.tile');
  const wl = await tv.$$('.hubfoot a[href*="watch"]');
  check(wl.length === 1, 'TV menu has one Show a phone\'s game here button');
  await wl[0].click(); await tv.waitForSelector('#wcode'); await tv.fill('#wcode', scode); await tv.click('[data-a=watch]');
  await tv.waitForURL(u => String(u).includes('/snakes/?watch=' + scode), { timeout: 10000 }).catch(() => {});
  check(tv.url().includes('/snakes/?watch=' + scode), 'a Snakes code goes to the Snakes TV screen ' + tv.url());
  await sp.context().close();
  await hp.goto(`${BASE}?${R}`);
  await hp.screenshot({ path: SHOTS + '/menu-phone.png' });
  check(/Join a game/.test(await hp.textContent('.big')), 'a phone sees Join a game first');
  await hp.click('a.hosttile >> nth=0'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hostcard');
  check(!!(await hp.$('[data-a=h-menu]')), 'host phone setup has Main menu');
  await hp.click('[data-a=h-bot][data-n="0"]').catch(async () => { await hp.click('[data-a=h-opts]'); await hp.click('[data-a=h-bot][data-n="0"]'); });
  await hp.waitForTimeout(400); await hp.click('[data-a=start]');
  await hp.waitForSelector('[data-a=h-end]', { timeout: 15000 });
  await hp.click('[data-a=h-end]'); await hp.click('[data-a=h-endyes]');
  await hp.waitForSelector('[data-a=h-menu]', { timeout: 8000 });
  check(await hp.evaluate(() => window.__lr.s.phase.k === 'lobby'), 'host phone can end a race part way, after asking');
  await hp.click('[data-a=h-menu]'); await hp.waitForSelector('a.hosttile', { timeout: 10000 });
  check(true, 'host phone goes to the main menu');
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'menu ok');
process.exit(fails ? 1 : 0);
