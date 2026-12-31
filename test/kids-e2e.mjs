// "Kids playing", on the games menu and in every game: the gentle and easy choices go on with it, come off with it, and can still be changed.
//   npm run kidse2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { readGames, GROUPS } from '../games.mjs';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';
const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  let p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8886);
const relay = await startRelay(8885), R = 'relay=ws://localhost:8885', BASE = 'http://localhost:8886/';
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
let fails = 0; const errors = [], check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const TV = { viewport: { width: 1280, height: 720 } }, PHONE = { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true };
const page = async (ctx, url, who) => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(who + ': ' + e.message)); await p.goto(url); return p; };
const games = readGames(), noted = games.filter(g => g.kids && g.kids.note).length;
/** the settings as the game itself holds them */
const bag = p => p.evaluate(() => { const s = (window.__k || window.__lr).s; return s.settings || { level: s.level || 0, ramp: s.ramp !== false, dad: s.dad !== false }; });
const openTv = async (ctx, g) => { const p = await page(ctx, `${BASE}${g.dir}?tv&${R}`, g.id); await p.waitForSelector('[data-a=settings]', { state: 'attached' }); const play = await p.$('[data-s=play]'); if (play) await play.click(); await p.waitForFunction(() => (window.__k || window.__lr).code); await p.waitForTimeout(250); return p; };

try {
  // ---- the menu ----
  const ctx = await browser.newContext(TV), menu = await page(ctx, `${BASE}?menu&${R}`, 'menu'); await menu.waitForSelector('.tile');
  const notes = p => p.$$eval('.gnote', l => l.filter(x => x.offsetWidth).length), fits = () => menu.evaluate(() => { const b = document.querySelector('.hubfoot').getBoundingClientRect(); return b.bottom <= innerHeight && b.right <= document.querySelector('.tiles').getBoundingClientRect().left + 1; });
  check(await notes(menu) === 0 && /Off/.test(await menu.textContent('#c-kids')), 'off to begin with, and nothing is marked');
  await menu.focus('#c-kids'); await menu.keyboard.press('Enter');
  check(/On/.test(await menu.textContent('#c-kids')) && await menu.evaluate(() => document.activeElement.id) === 'c-kids', 'one press switches it on, and the remote stays on the switch');
  let seen = 0;
  for (const group of ['', ...GROUPS.map(g => g.id)]) {
    if (group) { await menu.goto(`${BASE}?menu&group=${group}&${R}`); await menu.waitForSelector('#c-groups'); seen += await notes(menu); } const bad = [];
    for (const [width, height] of [[1280, 720], [1920, 1080], [960, 540], [1280, 620]]) {
      await menu.setViewportSize({ width, height }); await menu.waitForTimeout(80); if (!await fits()) bad.push(`buttons at ${width} by ${height}`);
      const r = await menu.evaluate(() => [...document.querySelectorAll('.tile .gnote')].filter(n => { // one line, inside its tile, and clear of the name and the badges
        const a = n.getBoundingClientRect(), hits = e => { const b = e.getBoundingClientRect(); return b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
        return n.offsetLeft < 0 || n.offsetHeight >= parseFloat(getComputedStyle(n).fontSize) * 2 || [...n.parentElement.querySelectorAll('.badge')].some(hits); }).map(n => n.parentElement.querySelector('b').textContent));
      if (r.length) bad.push(`notes on ${r} at ${width} by ${height}`);
    }
    await menu.setViewportSize({ width: 1280, height: 720 }); await menu.waitForTimeout(500); await menu.screenshot({ path: `${SHOTS}/kids-menu${group && '-' + group}.png` });
    check(!bad.length, `${group || 'the groups'}: the buttons and notes fit ${bad.join(' | ')}`);
  }
  check(seen === noted, `${noted} games are marked, in their groups: ${seen}`); await menu.close();

  // ---- every game's TV ----
  const queue = games.slice();
  const one = async g => {
    const plain = await browser.newContext(TV), kid = await browser.newContext(TV); await kid.addInitScript(() => { if (!sessionStorage.kid) { sessionStorage.kid = 1; localStorage.setItem('tv.kids', '1'); } });
    const a = await openTv(plain, g), usual = await bag(a); await plain.close();
    const t = await openTv(kid, g), got = await bag(t), set = (g.kids || {}).set || {}, keys = Object.keys(set), bad = [];
    for (const k of keys) { if (!(k in usual)) bad.push(`there is no "${k}"`); if (got[k] !== set[k]) bad.push(`${k} is ${got[k]}, not ${set[k]}`); }
    for (const k of Object.keys(usual)) if (!(k in set) && JSON.stringify(got[k]) !== JSON.stringify(usual[k])) bad.push(`${k} should be left alone`);
    if (g.kids) {
      await t.click('[data-a=setup]'); const lit = await t.$$eval('.bxrow', l => l.filter(r => r.querySelector('[data-a^="set:"]')).map(r => r.querySelectorAll('.on').length));
      if (lit.some(n => n !== 1)) bad.push('a row has no lit box: ' + lit); if (g.id === 'champions') await t.screenshot({ path: SHOTS + '/kids-setup.png' });
      await t.click('[data-a="set:kids"][data-v="1"]'); await t.waitForTimeout(150); const off = await bag(t);
      for (const k of Object.keys(usual)) if (JSON.stringify(off[k]) !== JSON.stringify(usual[k])) bad.push(`off leaves ${k} at ${off[k]}`);
    }
    await kid.close(); check(!bad.length, `${g.id}: ${keys.length} choices ${bad.join(' | ')}`);
  };
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const g = queue.shift(); await one(g).catch(e => check(false, `${g.id}: ${e.message.split('\n')[0]}`)); } }));

  // ---- players, and changing your mind ----
  const mince = games.find(g => g.id === 'mince'), tv = await openTv(ctx, mince), room = await tv.evaluate(() => window.__k.code);
  const ann = await page(await browser.newContext(PHONE), `${BASE}mince/?join=${room}&${R}`, 'ann'); await ann.fill('#name', 'Ann'); await ann.click('[data-a=join]');
  const help = () => tv.evaluate(() => Object.values(window.__k.s.players).filter(p => !p.bot).map(p => p.help).join());
  await ann.waitForSelector('.gearfoot'); await tv.waitForTimeout(300); check(await help() === 'true', 'somebody joining is given choices to pick from');
  await tv.evaluate(() => { const s = window.__k.s; Object.values(s.players)[0].help = false; s.v++; }); await tv.waitForTimeout(300); check(await help() === 'false', 'and can turn that off');
  await press(tv, 'set:time', 0); const mine = (await bag(tv)).time; check(mine !== 45, 'a choice can still be changed with the switch on');
  await press(tv, 'set:teams', 4); await press(tv, 'bot'); await tv.click('[data-a=start]'); await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby');
  await tv.click('[data-a=settings]'); await tv.click('[data-a=endask]'); await tv.click('[data-a=end]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby'); await tv.waitForTimeout(300);
  check((await bag(tv)).time === mine && await help() === 'false', 'both changes last into the next game');
  await press(tv, 'set:kids', 1); check((await bag(tv)).time === mine, 'and switching it off leaves them alone'); await tv.close();

  // ---- a phone that hosts ----
  const pc = await browser.newContext(PHONE), ph = await page(pc, `${BASE}?${R}`, "phone menu"); await ph.waitForSelector('#c-kids'); await ph.click('#c-kids');
  await ph.waitForTimeout(300); await ph.screenshot({ path: SHOTS + '/kids-phone.png', fullPage: true });
  let marked = 0; for (const g of GROUPS) { await ph.click(`.gstrip[data-g=${g.id}]`); await ph.waitForSelector('#group .gcard'); marked += await notes(ph); if (g.id === 'board') await ph.screenshot({ path: SHOTS + '/kids-phone-board.png' }); await ph.click('#c-groups'); await ph.waitForSelector('#group', { state: 'detached' }); }
  check(marked === noted, `the phone menu marks the same games: ${marked}`);
  await ph.goto(`${BASE}mince/?host&${R}`); await ph.fill('#name', 'Bea'); await ph.click('[data-a=join]'); await ph.waitForSelector('.hostcard'); await ph.waitForTimeout(300);
  check(await ph.evaluate(() => { const s = window.__k.s; return s.settings.time === 45 && Object.values(s.players)[0].help; }), 'a game hosted on that phone starts gentle');
  await press(ph, 'h:set:kids', 1); await ph.waitForTimeout(200); check(await ph.evaluate(() => { const s = window.__k.s; return s.settings.time === 30 && !Object.values(s.players)[0].help; }), 'and can be put back from there');
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { check(false, e.stack); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
