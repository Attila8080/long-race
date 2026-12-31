// Quitting, in every game: a player leaves on their own and comes back, a player ends the game for everyone from their phone, the TV ends it,
// and a phone that hosts without a TV ends it. Always with real presses, so a button that a gamepad covers fails.
// Run: npm run quite2e           (add game folders for just those: node test/quit-e2e.mjs knock snakes)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { readGames } from '../games.mjs';
import { startRelay } from './.relay.mjs';

const PORT = +(process.env.PORT || 8894), only = process.argv.slice(2), SHOTS = 'test/shots/quit'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  let p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(PORT + 1);
const relay = await startRelay(PORT), R = `relay=ws://localhost:${PORT}`, BASE = `http://localhost:${PORT + 1}/`;
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
let fails = 0; const errors = [];
const hook = p => p.evaluate(() => { const h = window.__lr || window.__k; return h ? { code: h.code, k: h.s.phase.k, all: Object.values(h.s.players).map(x => ({ name: x.name, bot: !!x.bot, online: x.online })) } : null; }).catch(() => null);
async function until(fn, ms = 12000) { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn().catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 150)); } return null; }
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const has = (h, n) => !!h && h.all.some(p => p.name === n && p.online && !p.bot), live = h => !!h && h.k !== 'lobby' && h.k !== 'over', menu = p => /[?&]menu/.test(p.url()) || /^\/$/.test(new URL(p.url()).pathname) && !/[?&](tv|join|host)\b/.test(p.url());

/** press Quit on a phone, past a gamepad if one is up. The drone race draws its room in 3D, which without a graphics chip can hold a page up for seconds */
async function quit(p) {
  const pad = p.locator('.pmenu:visible,.gmenu:visible').first(); if (await pad.isVisible().catch(() => false)) await pad.click({ timeout: 25000 });
  try { await p.click('.gearfoot [data-a=quit]', { timeout: 4000 }); } catch { await p.locator('.pmenu:visible,.gmenu:visible').first().click({ timeout: 3000 }); await p.click('.gearfoot [data-a=quit]', { timeout: 4000 }); }
  await p.waitForSelector('[data-panel=quit]', { timeout: 3000 });
}
async function begin(host) { // team games need more of them
  const ready = () => host.evaluate(() => [...document.querySelectorAll('[data-a=start],[data-a="h:start"]')].some(x => !x.disabled));
  await host.evaluate(() => document.querySelector('[data-s=play]')?.click());
  for (let i = 0; i < 6 && (i < 2 || !(await ready())); i++) { await host.evaluate(() => { document.querySelector('[data-a=people]')?.click(); document.querySelector('[data-a=bot],[data-a="h:bot"]')?.click(); document.querySelector('[data-a=panelno]')?.click(); }); await host.waitForTimeout(250); }
  await until(async () => { await host.evaluate(() => [...document.querySelectorAll('[data-a=start],[data-a="h:start"]')].find(x => !x.disabled)?.click()); return live(await hook(host)); });
  return live(await hook(host));
}

/** one on each side, where there are sides */
async function sides(...l) { for (const [i, p] of l.entries()) { const b = p.locator('[data-a=g-side]'), n = await b.count(); if (n) await b.nth(i % n).click(); } }

async function game(g) {
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', (g.folder + ': ').padEnd(11) + msg); if (!ok) fails++; return ok; };
  const ctxs = [], open = async (ctx, who, url) => { ctxs.push(ctx); const p = await ctx.newPage(); p.on('pageerror', e => errors.push(`${g.folder} ${who}: ${e.message}`)); await p.goto(url); return p; }, shot = (p, n) => p.screenshot({ path: `${SHOTS}/${g.folder}-${n}.png` });
  try {
    const at = BASE + g.dir, tv = await open(await browser.newContext({ viewport: { width: 1280, height: 720 } }), 'tv', `${at}?tv&${R}`), code = await until(async () => (await hook(tv))?.code);
    const ann = await open(await phoneCtx(), 'Ann', `${at}?join=${code}&${R}`), bob = await open(await phoneCtx(), 'Bob', `${at}?join=${code}&${R}`);
    check(await ann.isVisible('.outfoot [data-a=out]'), 'the page for joining has a way out');
    for (const [p, n] of [[ann, 'Ann'], [bob, 'Bob']]) { await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.gearfoot'); }
    // out of the lobby, and in again
    await quit(bob); await bob.click('[data-a=mainmenu]'); check(!!(await until(async () => menu(bob) && !(await hook(tv)).all.some(p => p.name === 'Bob'))), 'leaving the lobby gives the seat up');
    await bob.goto(`${at}?join=${code}&${R}`); await until(async () => has(await hook(tv), 'Bob'));
    await sides(ann, bob);
    if (!check(await begin(tv), 'the game starts')) return;
    await tv.waitForTimeout(700); await shot(tv, 'tv');
    // changing one's mind, then leaving alone, then coming back
    await quit(ann); check((await hook(tv)).k !== 'lobby' && await ann.isVisible('[data-panel=quit] [data-a=panelno]'), 'Quit asks first'); await shot(ann, 'phone'); await ann.click('[data-a=panelno]');
    await quit(bob); await bob.click('[data-a=mainmenu]'); check(!!(await until(async () => menu(bob) && !has(await hook(tv), 'Bob'))) && live(await hook(tv)), 'one player leaves, and the game goes on');
    await bob.click('#c-back'); check(!!(await until(async () => has(await hook(tv), 'Bob'))), 'and comes back to the same seat');
    // for everyone, from a player's phone
    await quit(ann); await ann.click('[data-a=endask]'); await ann.waitForSelector('[data-panel=end]'); check(live(await hook(tv)), 'ending it for everyone asks again'); await shot(ann, 'phone-all');
    await ann.waitForTimeout(1500); check(await ann.isVisible('[data-panel=end]'), 'and the question stays while the game goes on'); await ann.click('[data-a=quitall][data-v=""]');
    check(!!(await until(async () => { const h = await hook(tv); return h.k === 'lobby' && has(h, 'Ann'); })) && await tv.isVisible('.quitnote') && /Ann ended/.test(await tv.textContent('.quitnote')), 'the TV is back in the lobby, and says who ended it');
    // for everyone, from the TV
    if (!check(await begin(tv), 'another one starts')) return;
    await tv.click('[data-a=quit]'); check(await tv.evaluate(() => document.activeElement.dataset.a === 'panelno') && live(await hook(tv)), 'the TV asks first, starting on Keep playing'); await shot(tv, 'tv-ask');
    await tv.click('[data-panel=end] [data-a=menu]'); check(!!(await until(async () => menu(tv))), 'the TV goes to the main menu'); await ann.waitForSelector('[data-a=noteout]', { timeout: 8000 }); check(true, 'and the phones say so, with a way out');
    await tv.goto(`${at}?tv&${R}`); check(!!(await until(async () => { const h = await hook(tv); return h.k === 'lobby' && h.code === code && has(h, 'Ann'); })) && !(await tv.$('[data-panel=resume]')), 'nothing is left of the old game, and the phones are still here');
    // to the main menu, from a player's phone
    await until(async () => has(await hook(tv), 'Bob')); await ann.waitForSelector('[data-a=noteout]', { state: 'detached' }); await sides(ann, bob);
    if (check(await begin(tv), 'a third one starts')) { await quit(ann); await ann.click('[data-a=endask]'); await ann.click('[data-a=quitall][data-v=menu]'); check(!!(await until(async () => menu(tv))), 'a phone sends the TV to the main menu'); }
    // no TV: the hosting phone
    const host = await open(await phoneCtx(), 'host', `${at}?host&${R}`); await host.fill('#name', 'Cat'); await host.click('[data-a=join]'); await host.waitForSelector('.hostcard'); const room = (await hook(host)).code;
    const dan = await open(await phoneCtx(), 'Dan', `${at}?join=${room}&${R}`); await dan.fill('#name', 'Dan'); await dan.click('[data-a=join]'); await dan.waitForSelector('.gearfoot'); await sides(host, dan);
    if (!check(await begin(host), 'a phone hosts one with no TV')) return;
    await host.waitForTimeout(600); await quit(host); await shot(host, 'host'); check(live(await hook(host)) && !(await host.$('[data-a=mainmenu]')), 'its Quit says it ends for everyone');
    await host.click('[data-a="h:end"]'); check(!!(await until(async () => (await hook(host)).k === 'lobby')), 'and goes back to its lobby');
    if (check(await begin(host), 'one more')) { await quit(dan); await dan.click('[data-a=endask]'); check(!(await dan.$('[data-a=quitall][data-v=menu]')), 'with no TV there is no TV to send away'); await dan.click('[data-a=panelno]'); await quit(host); await host.click('[data-a="h:menu"]'); check(!!(await until(async () => menu(host))), 'the hosting phone goes to the main menu'); check(await dan.waitForSelector('[data-a=noteout]', { timeout: 6000 }).then(() => true, () => false), 'and the others are told'); }
  } catch (e) { check(false, e.message.split('\n').slice(0, 3).join(' ')); }
  for (const c of ctxs) await c.close().catch(() => {});
}
/** a tournament: ending one of its games goes back to it, and only ending the tournament leaves it */
async function tournament() {
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', 'tournament: ' + msg); if (!ok) fails++; return ok; }, ctxs = [], open = async (ctx, url) => { ctxs.push(ctx); const p = await ctx.newPage(); p.on('pageerror', e => errors.push('tournament: ' + e.message)); await p.goto(url); return p; };
  const where = async p => { const h = await hook(p); return h && new URL(p.url()).pathname + h.k; }, all = async (l, sel) => { for (const p of l) await p.locator(sel).first().click({ timeout: 15000 }); };
  /** vote for the brawler, say ready, and wait for it to start */
  const leg = async (tv, l) => { await until(async () => (await hook(tv)).k === 'vote', 25000); await tv.evaluate(() => { const s = window.__k.s; s.offer = ['knock:0', 'moon:0', 'mercy:0']; s.votes = {}; s.v++; }); await tv.waitForTimeout(400); await all(l, '[data-a=g-vote][data-v="0"]'); await all(l, '[data-a=g-ready]'); return until(async () => (await where(tv)) === '/knock/fight', 40000); };
  try {
    const tv = await open(await browser.newContext({ viewport: { width: 1280, height: 720 } }), `${BASE}cup/?tv&${R}`), code = await until(async () => (await hook(tv))?.code), l = [];
    for (const n of ['Ann', 'Bob']) { const p = await open(await phoneCtx(), `${BASE}cup/?join=${code}&${R}`); await p.fill('#name', n); await p.click('[data-a=join]'); l.push(p); } const [ann, bob] = l;
    await until(async () => has(await hook(tv), 'Ann') && has(await hook(tv), 'Bob')); if (!check(await begin(tv) && await leg(tv, l), 'one of its games starts')) return;
    await quit(bob); await bob.click('[data-a=mainmenu]'); await until(async () => menu(bob)); await bob.click('#c-back'); check(!!(await until(async () => has(await hook(tv), 'Bob'))), 'a player leaves and comes back');
    await quit(ann); await ann.click('[data-a=endask]'); await ann.click('[data-a=quitall][data-v=""]'); check(!!(await until(async () => /^\/cup\/(vote|table|result|lost)/.test(await where(tv)))), 'a phone ends the game, and the tournament goes on');
    await until(async () => (await ann.evaluate(() => location.pathname)) === '/cup/' && (await bob.evaluate(() => location.pathname)) === '/cup/' && has(await hook(tv), 'Bob'));
    if (!check(await leg(tv, l), 'the next one starts')) return; await tv.click('[data-a=quit]'); await tv.screenshot({ path: SHOTS + '/leg-tv-ask.png' }); await tv.click('[data-panel=end] [data-a=menu]'); check(!!(await until(async () => menu(tv))), 'the TV ends the tournament');
    await tv.goto(`${BASE}cup/?tv&${R}`); check(!!(await until(async () => (await hook(tv)).k === 'lobby')) && !(await tv.$('[data-panel=resume]')), 'and nothing of it is left');
  } catch (e) { check(false, e.message.split('\n').slice(0, 3).join(' ')); }
  for (const c of ctxs) await c.close().catch(() => {});
}
const queue = readGames().filter(g => !only.length || only.includes(g.folder));
if (!only.length || only.includes('tournament')) queue.push(null);
const heavy = queue.filter(g => g && g.folder === 'buzz'); if (heavy.length) queue.splice(queue.indexOf(heavy[0]), 1); // its 3D room needs the machine to itself
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const g = queue.shift(); await (g ? game(g) : tournament()); } }));
for (const g of heavy) await game(g);
if (errors.length) { fails++; console.log('FAIL page errors ' + errors.join(' | ')); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'quitting ok'); process.exit(fails ? 1 : 0);
