// The Settings, Set-up and Players panels, worked the way people do: with a TV remote's arrows, OK and Back, and with a thumb on a phone.
// The same panels are in every game, so one party game, one older game and the games menu stand for the rest, and every game is measured.
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { readGames } from '../games.mjs';
import { startRelay } from './.relay.mjs';
import { open, press, done } from './panels.mjs';
const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  let p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8866);
const relay = await startRelay(8865), R = 'relay=ws://localhost:8865', BASE = 'http://localhost:8866/';
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
let fails = 0; const errors = [], check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const PHONE = { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true };
const page = async (opts, url, who) => { const p = await (await browser.newContext(opts)).newPage(); p.on('pageerror', e => errors.push(who + ': ' + e.message)); await p.goto(url); return p; };
const at = p => p.evaluate(() => { const e = document.activeElement; return e && e.dataset ? [e.dataset.a || '', e.dataset.v || ''].join(' ').trim() : ''; });
const key = async (p, ...ks) => { for (const k of ks) { await p.keyboard.press(k); await p.waitForTimeout(60); } };
const panel = p => p.evaluate(() => { const e = document.querySelector('.pnl'); return e ? e.dataset.panel : ''; });

try {
  // ---- a remote, on a party game's TV ----
  const tv = await page({ viewport: { width: 1280, height: 720 } }, `${BASE}champions/?tv&${R}`, 'tv'); await tv.waitForSelector('[data-s=play]'); await key(tv, 'Enter'); await tv.waitForTimeout(400);
  check(await at(tv) === 'setup teams', 'after Play the remote is on the first box: ' + await at(tv));
  await key(tv, 'Enter'); check(await panel(tv) === 'setup' && await at(tv) === 'set:teams 0', 'OK opens the set-up on that row, at what is chosen: ' + await at(tv));
  await key(tv, 'ArrowRight', 'ArrowRight', 'Enter'); check(await at(tv) === 'set:teams 2' && !!(await tv.$('[data-a="set:teams"][data-v="2"].on')), 'OK chooses, and the remote stays where it was: ' + await at(tv));
  await key(tv, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'); check(await tv.evaluate(() => !!document.activeElement.closest('.pnl')), 'the arrows stay inside an open panel');
  await key(tv, 'Escape'); check(await panel(tv) === '' && await at(tv) === 'setup teams', 'Back closes it and returns to the same box: ' + await at(tv));
  await open(tv, 'people'); await tv.focus('.pnl [data-a=bot]'); await key(tv, 'Enter', 'Enter', 'Enter');
  check(await tv.evaluate(() => window.__k.s && Object.keys(window.__k.s.players).length === 3) && await at(tv) === 'bot', 'three computers in three presses'); await done(tv);
  for (const code of [10009, 461]) { // Samsung's Back, and LG's
    await open(tv, 'settings'); await tv.evaluate(c => { const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'keyCode', { value: c }); document.activeElement.dispatchEvent(e); }, code); check(await panel(tv) === '', `a TV's own Back key closes a panel (${code})`);
  }
  await tv.click('[data-a=start]'); await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby'); await tv.waitForTimeout(300);
  check((await tv.$$('#hostui button:not([hidden])')).length === 2 && await tv.isVisible('[data-a=quit]'), 'during a game the only buttons are Settings and Quit'); await tv.focus('[data-a=settings]'); await key(tv, 'Enter');
  const code = await tv.evaluate(() => window.__k.code); check((await tv.textContent('.pnl .hcode')) === code && await tv.isVisible('.pnl .bxjoin img'), 'Settings shows the room code and its QR during a game');
  await tv.screenshot({ path: SHOTS + '/settings-tv.png' }); await tv.click('[data-a=endask]'); check(await at(tv) === 'panelno', 'ending a game starts on Keep playing'); await done(tv);
  await press(tv, 'music', 'off'); check(await tv.evaluate(() => JSON.parse(localStorage.getItem('tv.sound')).music === false), 'music can be switched off');

  // ---- the choice goes along to the menu and to an older game ----
  await tv.goto(`${BASE}?menu&${R}`); await tv.waitForSelector('.tile'); await open(tv, 'settings'); check(!!(await tv.$('[data-a=music][data-v=off].on')), 'the games menu keeps the music off');
  await tv.screenshot({ path: SHOTS + '/settings-menu.png' }); await key(tv, 'Escape'); check(await at(tv) === 'settings', 'Back returns to the Settings button on the menu');
  await tv.goto(`${BASE}?tv&${R}`); await tv.waitForSelector('[data-a=settings]'); await open(tv, 'settings'); check(!!(await tv.$('[data-a=music][data-v=off].on')), 'and so does Xmas Quiz'); await done(tv);
  await open(tv, 'people'); await tv.click('.pnl [data-a=bot]'); await tv.click('.pnl [data-a=bot]'); await done(tv); await tv.focus('[data-a=setup]'); await key(tv, 'Enter');
  check(await panel(tv) === 'setup' && await tv.evaluate(() => window.__lr.s.phase.k === 'lobby'), 'OK on a button in the lobby presses that button, and does not start the game');
  await tv.context().close();

  // ---- a thumb, on a hosting phone and on a player's ----
  const host = await page(PHONE, `${BASE}mince/?host&${R}`, 'host'); await host.fill('#name', 'Ann'); await host.click('[data-a=join]'); await host.waitForSelector('.hostcard');
  await press(host, 'h:set:teams', 4); await press(host, 'h:set:size', 0); for (let i = 0; i < 3; i++) await press(host, 'h:bot');
  check(await host.evaluate(() => window.__k.s.settings.teams === 'solo' && window.__k.s.settings.size === 'short' && Object.keys(window.__k.s.players).length === 4), 'a hosting phone sets the game up');
  const room = await host.evaluate(() => window.__k.code), two = await page(PHONE, `${BASE}mince/?join=${room}&${R}`, 'two'); await two.fill('#name', 'Bob'); await two.click('[data-a=join]'); await two.waitForSelector('.gearfoot');
  await open(two, 'settings'); check((await two.textContent('.hcode')) === room && !(await two.$('[data-a=switchask]')), "a player's Settings has the room code, and nothing that belongs to the host");
  await two.screenshot({ path: SHOTS + '/settings-phone.png' }); await host.click('[data-a="h:start"]');
  check(await two.waitForSelector('.bxcard', { state: 'detached', timeout: 5000 }).then(() => true, () => false), 'Settings gets out of the way when the game starts');
  await host.context().close(); await two.context().close();

  // ---- every game: nothing scrolls on a TV, and every box is big enough for a thumb ----
  const games = readGames(), one = async g => {
    const t = await page({ viewport: { width: 1280, height: 720 } }, `${BASE}${g.dir}?tv&${R}`, g.id); await t.waitForSelector('[data-a=settings]', { state: 'attached' }); const play = await t.$('[data-s=play]'); if (play) await play.click(); const bad = [];
    for (const name of ['setup', 'people', 'settings']) for (const [width, height] of [[1280, 720], [1920, 1080], [960, 540], [1280, 620]]) {
      await t.setViewportSize({ width, height }); await open(t, name);
      const r = await t.evaluate(() => { const e = document.querySelector('.pnl'), b = e.getBoundingClientRect(); return { over: e.scrollHeight - e.clientHeight, out: b.top < 0 || b.bottom > innerHeight, cut: [...e.querySelectorAll('.bx b')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }; });
      if (r.over > 1 || r.out || r.cut.length) bad.push([name, width, height, JSON.stringify(r)].join(' ')); await done(t);
    }
    await t.context().close();
    const p = await page(PHONE, `${BASE}${g.dir}?host&${R}`, g.id + ' phone'); await p.fill('#name', 'Ann'); await p.click('[data-a=join]'); await p.waitForSelector('.hostcard');
    for (const name of ['', 'setup', 'people', 'settings']) {
      if (name) await open(p, name);
      const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.bx,.gearfoot button')].filter(b => { const x = b.getBoundingClientRect(); return x.height < 44 || x.width < 60; }).length, cut: [...document.querySelectorAll('.bx b')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }));
      if (r.wide > 0 || r.small || r.cut.length) bad.push(['phone', name || 'lobby', JSON.stringify(r)].join(' ')); if (name) await done(p);
    }
    await p.context().close(); check(!bad.length, `${g.id}: every panel fits ${bad.join(' | ')}`);
  };
  const queue = games.slice(); await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const g = queue.shift(); await one(g).catch(e => check(false, `${g.id}: ${e.message.split('\n')[0]}`)); } }));
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'settings ok');
process.exit(fails ? 1 : 0);
