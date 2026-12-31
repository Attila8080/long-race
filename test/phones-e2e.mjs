// Every game with phones alone, in headless Chromium: one phone hosts and plays, another joins, computers fill the other seats, and
// there is no TV. Each phone has to show the live board, only the hosting phone makes the sounds, the picture fills the screen on a tap,
// and it all goes away while a TV is watching and comes back when that TV leaves. Then the game is played on, with the phones' own buttons.
// Run: npm run phonese2e            every game      (screenshots: test/shots/phones-*.png)
//      npm run phonese2e -- robin   just that one
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const ALL = ['mystery', 'champions', 'mince', 'snap', 'thinice', 'tree', 'shoppers', 'stocking', 'getaway', 'paper', 'robin', 'tinsel', 'hush', 'wrap', 'moon', 'cold', 'quiz', 'race', 'snakes', 'thousand'];
/** the games from before the party layer: their addresses, and the buttons their phones answer with */
const OLD = { quiz: '', race: 'race/', snakes: 'snakes/', thousand: '1000/' };
const only = process.argv.slice(2), games = only.length ? only : ALL, WEB = 8920, RELAY = 8921;
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(WEB);
const relay = await startRelay(RELAY);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0;

async function game(g) {
  const errors = [], check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', g + ':', msg); if (!ok) fails++; }, R = `relay=ws://localhost:${RELAY}`, old = g in OLD, URL0 = `http://localhost:${WEB}/${old ? OLD[g] : g + '/'}`, START = old ? '[data-a=start]:not([disabled])' : '[data-a="h:start"]:not([disabled])';
  const ctxs = [], open = async (url, name, opts) => { const c = await browser.newContext(opts); ctxs.push(c); if (name === 'host') await c.addInitScript(() => { if (!sessionStorage.length) { localStorage.setItem('party.speaker', '0'); localStorage.setItem('tv.sound', '{"on":false}'); } }); // switched off on another day
    const p = await c.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.goto(url); return p; };
  const PHONE = { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
  /** the board as this phone has it: is it the phone's turn to use the whole screen, or is the picture up? */
  const board = p => p.evaluate(() => { const b = document.querySelector('#pboard'), c = b.querySelector('canvas'), r = c.getBoundingClientRect(); let ink = 0;
    if (!b.hidden) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4 * 997) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); ink = seen.size; }
    return { up: !b.hidden, full: b.className === 'full', w: r.width, h: r.height, ink, foot: (document.querySelector('.gearfoot button') || { dataset: {} }).dataset.sound || '', tv: /\bthe TV\b/.test(document.querySelector('#app').innerText) }; });
  /** the sound on or off in Settings, all in one go: the panel closes by itself when the game moves on */
  const turn = (p, v) => p.evaluate(v => { const tap = q => { const b = document.querySelector(q); if (b) b.click(); }; if (!document.querySelector('[data-panel=settings]')) tap('.gearfoot [data-a=settings]'); tap(`[data-a=loud][data-v=${v}]`); tap('[data-a=panelno]'); }, v);
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  const phase = () => host.evaluate(() => (window.__k || window.__lr).s.phase.k);
  const host = await open(`${URL0}?host&bots=3&speed=2&${R}`, 'host', PHONE);
  try {
    await host.fill('#name', 'Ann'); await host.click('[data-a=join]'); await host.waitForSelector('.hostcard'); const code = await host.evaluate(() => (window.__k || window.__lr).code);
    const two = await open(`${URL0}?join=${code}&${R}`, 'Bob', PHONE); await two.fill('#name', 'Bob'); await two.click('[data-a=join]');
    // where there are sides, take one each
    const ready = () => host.$(START); check(await until(async () => { for (const [i, p] of [host, two].entries()) { const l = await p.$$('[data-a=g-side]'); if (l.length) await l[i % l.length].click({ timeout: 800 }); } await host.waitForTimeout(300); return !!await ready(); }, 10000), 'the hosting phone can start the game');
    check(!(await board(host)).up, 'no board in the lobby'); await host.click(START, { timeout: 5000 });
    for (const [p, who] of [[host, 'the hosting phone'], [two, 'the other phone']]) {
      // 1000 to 1 has a little theatre of its own on the phones, in the middle of the page
      if (g === 'thousand') check(await until(async () => !!await p.$('.minihouse'), 10000) && await until(async () => !!(await board(p)).foot, 5000), 'the little theatre is on ' + who);
      else check(await until(async () => { if (await p.evaluate(() => { const c = document.querySelector('#pad.on.alone .kview'); if (!c || c.width < 380) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = new Set(); for (let i = 0; i < d.length; i += 4 * 997) n.add(d[i] + ',' + d[i + 1]); return n.size > 12; })) return true; /* a real-time game has the board behind its gamepad */ const b = await board(p); return b.up && b.ink > 12 && b.w > 380 && b.h < 760 * 0.47; }, 30000), 'the live board is at the top of ' + who);
    }
    await host.screenshot({ path: `${SHOTS}/phones-${g}.png` });
    check((await board(host)).foot.includes('on'), 'the hosting phone makes the sounds'); check((await board(two)).foot.includes('off'), 'the other phone is quiet');
    const says = () => host.evaluate(() => { const b = document.querySelector('.gearfoot button'); return !!b && /Sound off/.test(b.innerText); }); check(!await says(), 'even if it was switched off another day');
    await turn(host, 'off'); check(await until(async () => (await board(host)).foot.includes('off') && await says(), 3000), 'switched off, the Settings button says so'); await turn(host, 'on'); check(await until(async () => (await board(host)).foot.includes('on') && !await says(), 3000), 'and on again');
    await turn(two, 'on'); check(await until(async () => (await board(two)).foot.includes('on'), 2000), 'until its player says otherwise');
    // the phone's own turn may take the screen back at any moment, so try more than once
    // (a real-time game keeps its board behind the gamepad: there is nothing to tap)
    const pad = p => p.evaluate(() => !!document.querySelector('#pad.on.alone .kview')), live = await pad(host);
    if (g !== 'thousand' && !live) check(await until(async () => { await host.evaluate(() => { const b = document.querySelector('#pboard'); if (!b.hidden && b.className !== 'full') b.click(); }); await host.waitForTimeout(120); const b = await board(host); return b.full && b.h === 760; }, 30000), 'a tap fills the phone with the board');
    await host.evaluate(() => { const b = document.querySelector('#pboard'); if (b.className === 'full') b.click(); });
    // a TV starts to watch, then leaves
    const tv = await open(`${URL0}?watch=${code}&${R}`, 'tv', { viewport: { width: 1920, height: 1080 } }); await tv.waitForFunction(old => old || window.__k && window.__k.v, old, { timeout: 10000 });
    const gone = async () => { for (const p of [host, two]) { const b = await board(p); if (b.up || b.foot || await pad(p)) return false; } return true; };
    check(await until(gone, 5000), 'the board leaves the phones when a TV is watching'); await host.waitForTimeout(700); check(await gone(), 'and stays away');
    await tv.context().close(); check(await until(async () => (await board(host)).foot && (await board(two)).foot, 20000), 'it is back when the TV has gone');
    // play on. The phones press whatever they are offered
    if (g === 'woolly') await host.evaluate(() => { window.__k.s.end = 1; }); // a world outlasts this test too: time's up
    const seen = new Set(), t0 = Date.now(); let wrong = '', ups = 0;
    while (Date.now() - t0 < 20000 && await phase() !== 'over') {
      seen.add(await phase());
      // a fight outlasts this test, so its clock is hurried along
      if (live) await host.evaluate(() => { const w = window.__k.s.w; if (w && w.heats) { w.heat = w.heats - 1; w.clock = Math.min(w.clock, 0.5); } else if (w && w.ev5 !== undefined) { if (w.stage === 'go') { w.ev5 = 4; w.part = 'tally'; w.clock = Math.min(w.clock, 0.5); } } else if (w && w.beads) { if (w.stage === 'go') { w.hill = 3; w.rest = 0; w.clock = Math.min(w.clock, 0.5); } } else if (w && w.left > 1) w.left = 1; else if (w && (w.homes || w.shots || w.lamps || w.foes || w.rocks || w.cones || w.flock || w.burrows || w.treats || w.eggs || w.town || w.pints || w.dogs || w.drips) && w.stage === 'go') w.clock = Math.min(w.clock, 0.5); });
      for (const p of [host, two]) {
        const b = await board(p); if (b.up || live && await pad(p)) ups++; if (b.tv) wrong = await p.evaluate(() => document.querySelector('#app').innerText);
        await p.evaluate(() => { const i = document.querySelector('#app input'); if (i) { i.value = 'robin'; i.dispatchEvent(new Event('input', { bubbles: true })); }
          const l = [...document.querySelectorAll('#app [data-a]:not([disabled])')].filter(x => (/^g-/.test(x.dataset.a) && !/g-(tab|big|edit|accuse|side|icon)$/.test(x.dataset.a)) || /^(ans|roll|go|push|way|tap|mq|digit|send|orderpick|ordersend|keep|pick|tile|decide|stay)$/.test(x.dataset.a)); if (l.length) l[Math.random() * l.length | 0].click(); });
      }
      await host.waitForTimeout(250);
    }
    check(seen.size > 1 && (ups > 5 || g === 'thousand'), `it plays on: ${[...seen].join(', ')}`); check(!wrong, 'nobody is told to look at a TV' + (wrong ? ': ' + wrong : ''));
  } catch (e) { fails++; console.log('FAIL', g, e); }
  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : '')); for (const c of ctxs) await c.close().catch(() => {});
}
const queue = games.slice(); await Promise.all([0, 1].map(async () => { while (queue.length) await game(queue.shift()); }));
await browser.close(); relay.close(); web.close();
console.log(fails ? fails + ' failures' : 'phones only ok');
process.exit(fails ? 1 : 0);
