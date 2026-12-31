// Going back after a game: "Back to setup" keeps the TV and the players; "Main menu" shows all three games,
// and a locked TV opens each game straight on its TV setup. A phone-hosted game has a Main menu button too.
// Run: npm run menue2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { GROUPS, picksIn, readGames } from '../games.mjs';
import { startRelay } from './.relay.mjs';
import { press, leave, done, open } from './panels.mjs';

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
  await press(tv, 'bot');
  // finish a race quickly by jumping the TV's game to the end
  await tv.evaluate(() => { const s = window.__lr.s; s.phase = { k: 'over' }; s.cur = null; s.v += 10; });
  await press(tv, 'music', 'off'); await press(tv, 'music', 'on'); // any click redraws the TV's buttons
  await tv.waitForSelector('[data-a=again]', { timeout: 10000 });
  check((await tv.textContent('.lobbyctl')).includes('Back to setup') && (await tv.textContent('.lobbyctl')).includes('Main menu'), 'TV after a game: Back to setup and Main menu');
  await tv.click('.lobbyctl [data-a=again]');
  await tv.waitForSelector('[data-a=start]');
  const st = await tv.evaluate(() => ({ k: window.__lr.s.phase.k, n: Object.keys(window.__lr.s.players).length, code: window.__lr.code }));
  check(st.k === 'lobby' && st.n === 2 && st.code === code, 'Back to setup: same TV room, same players and computer');
  // ending a race part way asks first
  await tv.click('.lobbyctl [data-a=start]');
  await tv.waitForFunction(() => ['title', 'ask'].includes(window.__lr.s.phase.k), null, { timeout: 15000 });
  await leave(tv, 'endask'); await tv.waitForSelector('[data-panel=end]');
  check(/End this race/.test(await tv.textContent('.pnl')), 'End race asks "are you sure?"');
  await done(tv); await tv.waitForTimeout(300);
  check(await tv.evaluate(() => window.__lr.s.phase.k !== 'lobby') && !(await tv.$('[data-panel=end]')), 'Keep playing carries on');
  await leave(tv, 'endask'); await tv.click('[data-a=end]');
  await tv.waitForFunction(() => window.__lr.s.phase.k === 'lobby', null, { timeout: 5000 });
  check(true, 'Yes, end it goes back to setup');
  // lock the TV, then go to the main menu
  await tv.evaluate(() => localStorage.setItem('xmas.tvlock', '1')); // Settings on the games menu does this
  check(await tv.evaluate(() => localStorage.getItem('xmas.tvlock') === '1'), 'TV locked');
  await leave(tv, 'menu');
  await tv.waitForSelector('.tile', { timeout: 10000 });
  await tv.screenshot({ path: SHOTS + '/menu-locked.png' });
  // the groups come first, and each one's games fit on the screen, with no scrolling, however many there are
  const inView = sel => tv.evaluate(q => [...document.querySelectorAll(q)].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), sel);
  const now = () => tv.evaluate(() => { const t = document.activeElement; return { cls: t.className, i: t.getAttribute('data-i'), id: t.id, name: t.querySelector('b') ? t.querySelector('b').firstChild.textContent : '', big: document.querySelector('.hubname h2').textContent }; });
  const wide = tv.viewportSize(), games = readGames(), links = [];
  const fits = async what => { for (const [width, height] of [[1280, 720], [1920, 1080], [1280, 620], [960, 540]]) {
    await tv.setViewportSize({ width, height }); await tv.waitForTimeout(250);
    check(await inView('.tile,.hubleft h1,.hubname,.hubfoot') && await tv.evaluate(() => { const b = document.querySelector('.tiles'); return b.scrollHeight <= b.clientHeight + 1; }), `${what} with no scrolling at ${width} by ${height}`);
  } await tv.setViewportSize(wide); };
  check((await tv.$$eval('.strip b', l => l.map(b => b.firstChild.textContent))).join() === GROUPS.map(g => g.name).join(), 'TV menu: the groups come first');
  check((await now()).i === '0', 'the first group is highlighted for the remote');
  await fits('the groups fit');
  for (let i = 0; i < GROUPS.length; i++) {
    const g = GROUPS[i], mine = picksIn(g.id);
    if (i) await tv.keyboard.press('ArrowDown');
    check((await now()).big === g.name, `down moves to ${g.name}, written large`);
    await tv.keyboard.press('Enter'); await tv.waitForSelector('#c-groups');
    links.push(...await tv.$$eval('.tile', as => as.map(a => a.getAttribute('href'))));
    check((await tv.$$eval('.tile b', l => l.map(b => b.textContent))).join() === mine.map(x => x.name).join(), `OK opens ${g.name}: ${mine.length} games`);
    check((await tv.$$eval('.tile', l => l.map(t => t.querySelectorAll('.badge').length))).join() === mine.map(x => x.badges.length).join(), 'each wears its badges');
    await fits(g.name + ' fits');
    for (let k = 0; k < mine.length; k++) await tv.keyboard.press('ArrowDown');
    const last = await now(); check(+last.i >= mine.length - 4 && last.name === last.big, 'pressing down reaches the last row, with its name written large: ' + last.name);
    await tv.keyboard.press('Escape'); await tv.waitForSelector('.strip');
    check((await now()).i === String(i), 'Back on the remote returns to the same group');
  }
  check(new Set(links).size === GROUPS.flatMap(g => picksIn(g.id)).length && games.every(g => links.some(h => h.includes(`/${g.dir}?tv`))) && links.every(h => h.includes('?tv')), 'every game is in one group, and each opens as the TV');
  await tv.keyboard.press('ArrowUp'); await tv.keyboard.press('ArrowUp'); check((await now()).big === GROUPS[GROUPS.length - 3].name, 'up goes back up');
  await tv.keyboard.press('Enter'); await tv.waitForSelector('#c-groups'); await tv.keyboard.press('ArrowRight'); check((await now()).i === '1', 'arrow keys move between tiles');
  for (let i = 0; i < 4 && (await now()).cls === 'tile'; i++) await tv.keyboard.press('ArrowLeft');
  check(await tv.evaluate(() => !!document.activeElement.closest('.hubfoot')), 'left goes from the tiles to the buttons');
  await tv.focus('#c-groups'); await tv.keyboard.press('Enter'); await tv.waitForSelector('.strip'); check(true, 'and the All groups button goes back too');
  await tv.goBack().catch(() => {}); await tv.goto(`${BASE}?menu&group=quiz&${R}`); await tv.waitForSelector('#c-groups');
  await tv.keyboard.press('Escape'); await tv.waitForSelector('.strip'); check(!/group=/.test(tv.url()), 'Back works from an address that opened straight on a group');
  await tv.click('.strip[href*="group=quiz"]'); await tv.waitForSelector('#c-groups');
  await ph.waitForFunction(() => /choosing the next game/.test(document.body.innerText), null, { timeout: 10000 });
  check(true, 'the phone is told the TV is choosing the next game');
  // pick Xmas Quiz: straight back to its TV setup
  await tv.click('.tile >> nth=0');
  await tv.waitForFunction(() => window.__lr && window.__lr.code && window.__lr.s.phase.k === 'lobby', null, { timeout: 15000 });
  check(true, 'Xmas Quiz opens on the locked TV, ready to set up');
  // the plain address on a TV or laptop shows the three games
  await tv.goto(`${BASE}?${R}`); await tv.waitForSelector('.tile');
  check((await tv.$$('.strip')).length === GROUPS.length, 'plain address on a TV: the games menu');
  // unlock from the menu
  await tv.goto(`${BASE}?menu&${R}`); await press(tv, 'lock');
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
  await open(tv, 'settings'); check((await tv.$$('[data-a=watch]')).length === 1, 'TV menu has one Show a phone\'s game button, in Settings');
  await tv.click('[data-a=watch]'); await tv.waitForSelector('#wcode'); await tv.fill('#wcode', scode); await tv.click('[data-a=show]');
  await tv.waitForURL(u => String(u).includes('/snakes/?watch=' + scode), { timeout: 10000 }).catch(() => {});
  check(tv.url().includes('/snakes/?watch=' + scode), 'a Snakes code goes to the Snakes TV screen ' + tv.url());
  await sp.context().close();
  await hp.goto(`${BASE}?${R}`);
  await hp.screenshot({ path: SHOTS + '/menu-phone.png' });
  check(/Join a game/.test(await hp.textContent('.big')), 'a phone sees Join a game first');
  await hp.click('.gstrip[data-g=board]'); check((await hp.$$('a.hosttile')).length === picksIn('board').length && !(await hp.isVisible('#c-join')), 'a group on the phone opens its games');
  await hp.goBack(); check(await hp.isVisible('#c-join') && !(await hp.$('a.hosttile')), "and the phone's Back returns to the front page");
  await hp.click('.gstrip[data-g=quiz]'); await hp.click('a.hosttile >> nth=0'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hostcard');
  await open(hp, 'settings'); check(!!(await hp.$('[data-a=mainmenu]')), 'host phone setup has Main menu');
  await done(hp); await press(hp, 'h:bot');
  await hp.waitForTimeout(400); await hp.click('[data-a=start]');
  await hp.waitForFunction(() => window.__lr.s.phase.k !== 'lobby', null, { timeout: 15000 }); await hp.waitForTimeout(500); await leave(hp, 'endask'); await hp.click('[data-a="h:end"]');
  await hp.waitForSelector('.hostcard', { timeout: 8000 });
  check(await hp.evaluate(() => window.__lr.s.phase.k === 'lobby'), 'host phone can end a race part way, after asking');
  await leave(hp, 'mainmenu'); await hp.waitForSelector('.gstrip', { timeout: 10000 });
  check(true, 'host phone goes to the main menu');
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'menu ok');
process.exit(fails ? 1 : 0);
