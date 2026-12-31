// Every link and redirect stays inside the site. The site lives at /long-race/ on GitHub Pages, so this serves it there
// (not at /) and checks that no link, button target or menu redirect loses part of the path, as "/long-?tv" once did.
// Also checks the 404 page sends stray addresses back to the games. Run: npm run linkse2e
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join } from 'path';
import { GROUPS, picksIn, readGames } from '../games.mjs';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const BASE_PATH = '/long-race/';
const web = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(BASE_PATH)) { res.writeHead(404); res.end('There isn\'t a GitHub Pages site here.'); return; }
  let p = join('dist', path.slice(BASE_PATH.length - 1));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404, { 'content-type': 'text/html' }); res.end(readFileSync('dist/404.html')); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8790);
const relay = await startRelay(8789);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0, links = 0; const errors = [];
const check = (ok, msg) => { if (!ok) { console.log('FAIL', msg); fails++; } };
const R = 'relay=ws://localhost:8789', ORIGIN = 'http://localhost:8790', SITE = ORIGIN + BASE_PATH;
const GAMES = readGames().map(g => g.dir), GROUPED = GROUPS.flatMap(x => picksIn(x.id)).map(g => g.dir);
const inside = u => { const x = new URL(u); return x.origin === ORIGIN && x.pathname.startsWith(BASE_PATH); };

// every link and every button that names a place to go, resolved the way the browser would
async function sweep(page, where) {
  const found = await page.evaluate(() => [
    ...[...document.querySelectorAll('a[href]')].map(a => a.href),
    ...[...document.querySelectorAll('[data-v]')].map(b => b.getAttribute('data-v')).filter(v => /\/|^\.\.?$/.test(v)).map(v => new URL(v, location.href).href),
  ]);
  for (const u of found) { links++; check(inside(u), `${where}: link leaves the site: ${u}`); }
  return found;
}
async function visit(ctx, url, where, wait = 900) {
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(where + ': ' + e.message));
  await p.goto(url); await p.waitForTimeout(wait);
  check(inside(p.url()), `${where}: page moved out of the site to ${p.url()}`);
  await sweep(p, where); return p;
}
try {
  const tv = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  // the TV menu, unlocked and locked
  let p = await visit(tv, `${SITE}?menu&${R}`, 'TV menu');
  const tiles = [];
  for (const g of GROUPS) { await p.goto(`${SITE}?menu&group=${g.id}&${R}`); await sweep(p, 'TV menu, ' + g.name); tiles.push(...await p.$$eval('.tile', as => as.map(a => a.href))); }
  check(tiles.length === GROUPED.length && GAMES.every(g => GROUPED.includes(g)), 'TV menu shows every game');
  GROUPED.forEach((g, i) => check(tiles[i] && new URL(tiles[i]).pathname === BASE_PATH + g, `tile ${i} opens ${BASE_PATH + g}, not ${tiles[i]}`));
  await press(p, 'lock'); await p.waitForTimeout(200); await sweep(p, 'TV menu (locked)');
  await press(p, 'lock'); await p.close();

  // each game's TV screen and watch screen, then its Main menu button
  for (const g of GAMES) {
    p = await visit(tv, `${SITE}${g}?tv&${R}`, `TV ${g || 'quiz'}`, 2000);
    const gear = await p.$('[data-a=settings]'); if (gear && await gear.isVisible()) { await gear.click(); await p.waitForTimeout(150); await sweep(p, `TV ${g || 'quiz'} Settings`); }
    const menu = await p.$('button:has-text("Main menu"), a:has-text("Main menu")');
    if (menu) {
      await Promise.all([p.waitForNavigation({ timeout: 8000 }).catch(() => {}), menu.click()]);
      await p.waitForTimeout(400);
      check(new URL(p.url()).pathname === BASE_PATH, `TV ${g || 'quiz'}: Main menu goes to ${BASE_PATH}, not ${p.url()}`);
    } else check(false, `TV ${g || 'quiz'}: no Main menu button`);
    await p.close();
    (await visit(tv, `${SITE}${g}?watch&${R}`, `TV watch ${g || 'quiz'}`)).close();
  }

  // phones: the start screen of each game, and hosting from a phone
  for (const g of GAMES) {
    (await visit(phone, `${SITE}${g}?${R}`, `phone ${g || 'menu'}`)).close();
    p = await visit(phone, `${SITE}${g}?host&${R}`, `phone host ${g || 'quiz'}`);
    const name = await p.$('#name');
    if (name) { await name.fill('Dad'); await p.click('[data-a=join]'); await p.waitForTimeout(1500); await sweep(p, `phone host lobby ${g || 'quiz'}`); }
    check(inside(p.url()), `phone host ${g || 'quiz'}: address is ${p.url()}`);
    await p.close();
  }
  // the phone menu's host links
  p = await visit(phone, `${SITE}?${R}`, 'phone menu');
  const hosts = [];
  for (const g of GROUPS) { await p.goto(`${SITE}?group=${g.id}&${R}`); await sweep(p, 'phone menu, ' + g.name); hosts.push(...await p.$$eval('a.hosttile', as => as.map(a => a.href))); }
  GROUPED.forEach((g, i) => check(hosts[i] && new URL(hosts[i]).pathname === BASE_PATH + g, `phone host link ${i} is ${hosts[i]}`));
  await p.close();

  // stray addresses inside the site come back to the games, keeping what was asked for
  for (const [from, want] of [['nope?tv', BASE_PATH + '?tv'], ['snakes/old?join=ABCD', BASE_PATH + 'snakes/?join=ABCD'], ['race/x/y', BASE_PATH + 'race/']]) {
    p = await tv.newPage(); await p.goto(SITE + from); await p.waitForTimeout(800);
    const u = new URL(p.url()); check(u.pathname + u.search === want, `404 ${from} goes to ${want}, got ${u.pathname + u.search}`); await p.close();
  }
  check(links > 20, `checked ${links} links`);
  check(!errors.length, 'no page errors ' + errors.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : `links ok (${links} links)`);
process.exit(fails ? 1 : 0);
