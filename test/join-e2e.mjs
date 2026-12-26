// Getting in and staying in, in every game: one scan and one tap, a name typed once for all the games, a lost seat, a latecomer,
// the same phone in two tabs, a TV that reloads, a TV that is off for a while, and an old code.
// Run: npm run joine2e           (add game folders for just those: node test/join-e2e.mjs mystery snakes)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join } from 'path';
import { readGames } from '../games.mjs';
import { startRelay } from './.relay.mjs';

const DIST = process.env.DIST || 'dist', PORT = +(process.env.PORT || 8874), only = process.argv.slice(2);
const web = createServer((req, res) => {
  let p = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': extname(p) === '.html' ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(PORT + 1);
const relay = await startRelay(PORT);
const exe = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const R = `relay=ws://localhost:${PORT}`, BASE = `http://localhost:${PORT + 1}/`;
const hook = p => p.evaluate(() => { const h = window.__lr || window.__k; return h ? { code: h.code, k: h.s.phase.k, all: Object.values(h.s.players).map(x => ({ rid: x.rid, name: x.name, bot: !!x.bot, online: x.online })) } : null; }).catch(() => null);
async function until(fn, ms = 12000) { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn().catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 200)); } return null; }
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
async function page(ctx, who, url) { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(who + ': ' + e.message)); if (url) await p.goto(url); return p; }
const on = (h, n) => !!h && h.all.some(p => p.name === n && p.online && !p.bot);

async function game(g) {
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', (g.folder + ': ').padEnd(11) + msg); if (!ok) fails++; return ok; };
  const at = BASE + g.dir, tvCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), ctxs = [tvCtx];
  try {
    let tv = await page(tvCtx, g.folder + ' tv', `${at}?tv&${R}`);
    const code = (await until(async () => (await hook(tv))?.code)), link = `${at}?join=${code}&${R}`;
    // one scan, one name, one tap
    const annCtx = await phoneCtx(), bobCtx = await phoneCtx(); ctxs.push(annCtx, bobCtx);
    const ann = await page(annCtx, g.folder + ' Ann', link), bob = await page(bobCtx, g.folder + ' Bob', link);
    for (const [p, n] of [[ann, 'Ann'], [bob, 'Bob']]) { await p.fill('#name', n); await p.click('[data-a=join]'); }
    check(!!(await until(async () => { const h = await hook(tv); return on(h, 'Ann') && on(h, 'Bob'); })), 'two phones in with one scan, a name and one tap');
    // sides, where there are any, computer players, then off
    for (const [i, p] of [ann, bob].entries()) { const b = p.locator('[data-a=g-side]'), n = await b.count(); if (n) await b.nth(i % n).click(); }
    await tv.evaluate(() => { const b = document.querySelector('[data-s=play]'); if (b) b.click(); });
    const ready = () => tv.evaluate(() => [...document.querySelectorAll('[data-a=start]')].some(x => !x.disabled)); // team games need more of them
    for (let i = 0; i < 6 && (i < 2 || !(await ready())); i++) { await tv.evaluate(() => { const people = document.querySelector('[data-a=people]'); if (people) people.click(); const b = document.querySelector('[data-a=bot]'); if (b) b.click(); const x = document.querySelector('.pnl [data-a=optsdone],.pnl [data-a=panelno]'); if (x) x.click(); }); await tv.waitForTimeout(250); }
    await until(async () => { await tv.evaluate(() => { const b = [...document.querySelectorAll('[data-a=start]')].find(x => !x.disabled); if (b) b.click(); }); const h = await hook(tv); return h && h.k !== 'lobby'; });
    const h0 = await hook(tv); check(h0 && h0.k !== 'lobby', 'the game starts ' + (h0 && h0.k));

    // the same phone in two tabs: the newer one has the seat, and they leave each other alone
    const ann2 = await page(annCtx, g.folder + ' Ann tab 2', link); await until(async () => on(await hook(tv), 'Ann'));
    await ann.evaluate(() => { const W = window.WebSocket; window.__n = 0; window.WebSocket = class extends W { constructor(...a) { super(...a); window.__n++; } }; }); await ann.waitForTimeout(3500);
    check((await ann.evaluate(() => window.__n)) === 0 && on(await hook(tv), 'Ann'), 'a second tab takes the seat over quietly');
    await ann2.close(); await ann.evaluate(() => { const s = document.querySelector('.status'); if (s) s.click(); });
    check(!!(await until(async () => on(await hook(tv), 'Ann') && (await ann.evaluate(() => document.querySelector('.status').hidden)))), 'and one tap takes it back');

    // Bob's phone forgets everything (another browser): the same name is enough to have the seat back
    const seat = (await hook(tv)).all.length; await bobCtx.close(); await until(async () => !on(await hook(tv), 'Bob'));
    const bob2Ctx = await phoneCtx(); ctxs.push(bob2Ctx); const bob2 = await page(bob2Ctx, g.folder + ' Bob again', link); await bob2.fill('#name', 'bob'); await bob2.click('[data-a=join]');
    const back = await until(async () => { const h = await hook(tv); return h && h.all.length === seat && h.all.some(p => p.name.toLowerCase() === 'bob' && p.online) ? h : null; }, 6000);
    check(!!back, 'a phone that lost its place has its seat back by name');

    // somebody new, in the middle of the game
    const catCtx = await phoneCtx(); ctxs.push(catCtx); const cat = await page(catCtx, g.folder + ' Cat', link); await cat.fill('#name', 'Cat'); await cat.click('[data-a=join]');
    const door = await until(async () => (await cat.$('[data-a=take]')) || on(await hook(tv), 'Cat'), 6000); if (door && door !== true) await cat.click('[data-a=take]');
    check(!!(await until(async () => on(await hook(tv), 'Cat'), 5000)), `a latecomer gets in${door === true ? '' : ', in place of a computer player'}`);
    await until(async () => !(await cat.$('[data-a=take]')), 5000); await cat.waitForTimeout(500); check(!(await cat.$('[data-a=take],[data-a=join]')) && (await cat.evaluate(() => document.getElementById('app').innerText.length > 10 || !!document.querySelector('#app canvas, #app button'))), 'and has a screen of their own');

    // the TV's page falls over, then the TV is off for longer than the relay keeps the room
    const all = async () => { const h = await hook(tv); return on(h, 'Ann') && on(h, 'Cat'); };
    if ((await hook(tv)).k !== 'over') {
      await tv.reload(); check(!!(await until(async () => (await all()) && (await hook(tv)).code === code && (await hook(tv)).k !== 'lobby')), 'everyone is back by themselves after the TV reloads');
      await tv.goto('about:blank'); await ann.waitForTimeout(300); relay.rooms.get(code).close('The TV left the game'); await ann.waitForTimeout(3000);
      check(await ann.evaluate(() => /Waiting for the TV/.test(document.querySelector('.status').textContent) && !document.querySelector('[data-a=join]')), 'with the TV off, a phone keeps its page and says it is waiting');
      await tv.goto(`${at}?tv&${R}`); check(!!(await until(async () => (await all()) && (await hook(tv)).code === code, 15000)), 'and everyone is back when it comes on again');
    }
  } catch (e) { check(false, e.message.split('\n')[0]); }
  for (const c of ctxs) await c.close().catch(() => {});
}

const games = readGames().filter(g => !only.length || only.includes(g.folder)), queue = games.slice();
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await game(queue.shift()); }));

if (!only.length) {
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
  try {
    // the name is typed once for all the games, and the front page offers the way back
    const a = await phoneCtx(), tvs = await browser.newContext(), open = async dir => { const t = await page(tvs, 'tv ' + dir, `${BASE}${dir}?tv&${R}`); return { t, code: await until(async () => (await hook(t))?.code) }; };
    const one = await open('mystery/'); const p = await page(a, 'Eve', `${BASE}mystery/?join=${one.code}&${R}`); await p.fill('#name', 'Eve'); await p.click('[data-a=join]'); await until(async () => on(await hook(one.t), 'Eve')); await one.t.close();
    const tvs2 = await browser.newContext(), t2 = await page(tvs2, 'tv 2', `${BASE}race/?tv&${R}`), c2 = await until(async () => (await hook(t2))?.code);
    await p.goto(`${BASE}race/?join=${c2}&${R}`); check(!!(await until(async () => on(await hook(t2), 'Eve'))), 'in another game, on another TV, the scan alone is enough');
    await p.goto(`${BASE}?${R}`); check(/Eve.*room/.test(await p.textContent('#c-back').catch(() => '') || ''), 'the front page offers the way back'); await p.click('#c-back').catch(() => {});
    check(!!(await until(async () => new URL(p.url()).pathname === '/race/' && on(await hook(t2), 'Eve'))), 'and it leads there');
    // the TV moves on while this phone's connection is bad: it keeps its page until the next one can be had
    let bad = 2; await p.route('**/snakes/**', r => (bad-- > 0 ? r.abort() : r.continue())); await t2.goto(`${BASE}snakes/?tv&${R}`);
    check(!!(await until(async () => bad < 0 && new URL(p.url()).pathname === '/snakes/' && on(await hook(t2), 'Eve'), 15000)), 'a phone on a bad connection still follows to the next game');
    // an old code: a page from yesterday can be put right without scanning
    for (const dir of ['', 'snakes/', 'mystery/']) { await p.goto(`${BASE}${dir}?join=ACDE&${R}`); check(!!(await until(async () => (await p.$('[data-a=letter]')) && /isn't open now/.test(await p.innerText('.err'))), 6000), `an old code on /${dir} leads to the letters for a new one`); }
    await p.goto(`${BASE}?${R}`); check(!(await p.$('#c-back')), 'and the front page has forgotten it');
  } catch (e) { check(false, e.message.split('\n')[0]); }
}
if (errors.length) { fails++; console.log('FAIL page errors ' + errors.join(' | ')); }
await browser.close(); web.close(); relay.close?.();
console.log(fails ? fails + ' failures' : 'joining ok'); process.exit(fails ? 1 : 0);
