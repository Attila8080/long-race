// Xbox controllers, pretended: navigator.getGamepads is replaced, and everything after it is the real site. Two on a TV play each game with no phone at all, work the menu and
// the panels, go away and come back; one paired to a phone plays through that phone.
// Run: npm run xboxe2e   (screenshots: test/shots/x-*.png; ONLY=menu, arcade, machines, others, phone or cup for one part)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
const SHOTS = 'test/shots', PORT = 9050 + Math.floor(Math.random() * 60) * 2; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => { const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(PORT);
const relay = await startRelay(PORT + 1), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], check = (ok, m) => { console.log(ok ? 'ok  ' : 'FAIL', m); if (!ok) fails++; }, R = `relay=ws://localhost:${PORT + 1}`, S = `http://localhost:${PORT}/`;
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/x-${n}.png` }).catch(() => {});
async function open(url, name, view) {
  const c = await browser.newContext(view ? { viewport: view, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: +(process.env.DSF || 1) }), p = await c.newPage(); p.sent = 0;
  p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('websocket', ws => ws.on('framesent', () => { p.sent++; })); p.setDefaultTimeout(10000);
  await p.addInitScript(() => { window.__gp = [null, null, null, null]; navigator.getGamepads = () => window.__gp.map((g, i) => g && { id: 'Xbox Wireless Controller', index: i, connected: true, mapping: 'standard', axes: g.axes.slice(), buttons: g.b.map(v => ({ pressed: !!v, value: v })) }); window.__pad = i => window.__gp[i] || (window.__gp[i] = { axes: [0, 0, 0, 0], b: Array(17).fill(0) }); });
  await p.goto(url); await p.waitForTimeout(1100); return p;
}
const BT = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, View: 8, Menu: 9, Up: 12, Down: 13, Left: 14, Right: 15 };
const hold = (p, i, b, on = 1) => p.evaluate(([i, b, on]) => { window.__pad(i).b[b] = on; }, [i, BT[b], on]);
const tap = async (p, i, b) => { await hold(p, i, b); await p.waitForTimeout(70); await hold(p, i, b, 0); await p.waitForTimeout(70); };
const wake = async (p, i) => { await p.evaluate(i => { window.__pad(i); }, i); await p.waitForTimeout(600); };
const stick = (p, i, x, y) => p.evaluate(([i, x, y]) => { const g = window.__pad(i); g.axes[0] = x; g.axes[1] = -y; }, [i, x, y]);
const st = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, players: Object.values(s.players).map(q => ({ rid: q.rid, name: q.name, online: q.online, bot: q.bot, who: q.who })), pts: s.w && s.w.pts, set: s.settings }; });
const till = async (p, f, ms = 15000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(p); if (f(s)) return s; await p.waitForTimeout(80); } return s; };
const lobby = async (game, tag = game) => { const tv = await open(`${S}${game}/?tv&${R}`, tag); await wake(tv, 0); await tap(tv, 0, 'A'); await tv.waitForTimeout(400); await wake(tv, 1); await tap(tv, 0, 'A'); await tap(tv, 1, 'A'); return tv; };
/** hammering: the stick goes round and every button gets a turn */
async function mash(p, pads, secs) { const t0 = Date.now(); let n = 0; while (Date.now() - t0 < secs * 1000) { for (const i of pads) { const w = [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(Math.random() * 4)]; await stick(p, i, ...w); await tap(p, i, ['A', 'X', 'RT', 'B', 'RB'][n % 5]); } n++; await p.waitForTimeout(60); } for (const i of pads) await stick(p, i, 0, 0); }
const parts = {
  async menu() {
    const tv = await open(`${S}?menu&${R}`, 'menu'); await wake(tv, 0); const at = () => tv.evaluate(() => document.activeElement.dataset.i); const a = await at(); await stick(tv, 0, 0, -1); await tv.waitForTimeout(150); await stick(tv, 0, 0, 0); await tv.waitForTimeout(80); check(await at() !== a, 'the stick moves about the menu'); await tap(tv, 0, 'A'); await tv.waitForTimeout(300); check(/group=/.test(tv.url()), 'A opens a group'); await tap(tv, 0, 'B'); await tv.waitForTimeout(300); check(!/group=/.test(tv.url()), 'B goes back');
  },
  async arcade() {
    const tv = await lobby('arcade'); let s = await st(tv); check(s.players.length === 2 && s.players.every(q => /^xbox/.test(q.rid)), 'A leaves the start screen, then two join with A'); await tap(tv, 0, 'A'); check((await st(tv)).k === 'lobby' && !(await tv.$('.pnl')), 'A again does nothing by accident');
    await tap(tv, 1, 'View'); check((await st(tv)).players.length === 1, 'View leaves'); await tap(tv, 1, 'A'); await tv.evaluate(() => localStorage.setItem('xbox.names', '["Ann"]')); await tap(tv, 1, 'Y'); check((await st(tv)).players.some(q => q.name === 'Ann'), 'Y changes the name'); await tv.waitForTimeout(300); await shot(tv, 'lobby');
    await tap(tv, 0, 'Right'); await tv.waitForTimeout(100); await tv.evaluate(() => { document.querySelector('.lobbyctl .bx').focus(); }); await tap(tv, 0, 'A'); check(!!(await tv.$('.pnl')), 'the cross and A open the set-up'); await tap(tv, 0, 'B'); check(!(await tv.$('.pnl')), 'and B closes it');
    await tv.evaluate(() => { window.__k.s.settings.machine = 'crumbs'; window.__k.s.settings.rounds = 1; }); await tap(tv, 0, 'Menu'); s = await till(tv, q => q.k === 'intro'); check(s.k === 'intro', 'Menu starts the game'); await tv.waitForTimeout(600); await shot(tv, 'intro'); check(/Dash/.test(await tv.textContent('#couch')), 'the TV says which button does what'); await till(tv, q => q.k === 'play'); await tv.waitForFunction(() => window.__k.s.w.stage === 'go');
    const want = () => tv.evaluate(() => { const w = window.__k.s.w, me = w.who.find(q => q.rid === 'xbox0'); return w.m.find(m => m.i === me.i).want; }); await stick(tv, 0, 0, -1); await tv.waitForTimeout(80); const a = await want(); await stick(tv, 0, -1, 0); await tv.waitForTimeout(80); const b = await want(); check(a !== b, `the stick steers (${a}, then ${b})`); await mash(tv, [0, 1], 4); await shot(tv, 'play');
    await tap(tv, 0, 'Menu'); await tv.waitForTimeout(150); check(!!(await tv.$('[data-panel=end]')), 'Menu asks about ending'); await tap(tv, 1, 'A'); check(!!(await tv.$('[data-panel=end]')), "somebody else's A leaves it alone"); await tap(tv, 0, 'B'); await tv.waitForTimeout(100); check(!(await tv.$('.pnl')), 'B carries on');
    await tv.evaluate(() => { window.__gp[1] = null; }); s = await till(tv, q => !q.players.find(x => x.rid === 'xbox1').online, 2000); check(!s.players.find(x => x.rid === 'xbox1').online, 'a controller that goes is away'); await wake(tv, 2); await tap(tv, 2, 'A'); s = await st(tv); check(s.players.length === 2 && s.players.some(x => x.rid === 'xbox2' && x.online && x.name === 'Ann'), 'and has its seat back, under another number too');
    await tv.reload(); await tv.waitForTimeout(1500); await wake(tv, 0); await tap(tv, 0, 'A'); s = await till(tv, q => q.players.some(x => x.rid === 'xbox0' && x.online), 3000); check(s.k === 'play' && s.players.some(x => x.rid === 'xbox0' && x.online), 'a reloaded TV carries on with them');
    const phone = await open(`${S}arcade/?join=${await tv.evaluate(() => window.__k.code)}&${R}`, 'phone', { width: 390, height: 760 }); await phone.fill('#name', 'Leo'); await phone.click('[data-a=join]'); await phone.waitForTimeout(600); check(/already started/.test(await phone.textContent('body')), 'phones and controllers share the room'); await tv.click('.corner [data-a=settings]'); await tv.waitForTimeout(700); check(/Controllers: P1/.test(await tv.textContent('#tvstat')), 'Settings says what it sees');
  },
  /** each machine: somebody with a controller gets somewhere, and nothing falls over */
  async machines() {
    const all = (process.env.MACHINE || 'crumbs,prickle,swarm,lark,pearl,wings,lettuce,hop,moles,coast,sheep,cellar,froth,sports,goose,stomp,milk,marbles,bricks,burst').split(','), one = async id => {
      const tv = await lobby('arcade', id); await tv.evaluate(m => { window.__k.s.settings.machine = m; }, id); await tap(tv, 0, 'Menu'); await till(tv, q => q.k === 'intro'); await tv.waitForTimeout(500); await shot(tv, id + '-intro'); await till(tv, q => q.k === 'play'); const heard = await tv.evaluate(() => { const s = window.__k.s; return !!s.pads.xbox0 && !!s.pads.xbox1; }); let pts = [];
      if (id === 'sports') { await tv.waitForFunction(() => window.__k.s.w.part === 'play' && window.__k.s.w.stage === 'go' && window.__k.s.w.clock > 0, null, { timeout: 25000 }); const x = () => tv.evaluate(() => window.__k.s.w.e[0].x), x0 = await x(); let most = 0; for (let i = 0; i < 40; i++) { await tap(tv, 0, i % 2 ? 'RB' : 'LB'); most = Math.max(most, await x()); } check(most > x0 + 100, `${id}: bumpers by turns run (${Math.round(x0)} to ${Math.round(most)})`); await shot(tv, id + '-play'); await tv.context().close(); return; }
      for (let i = 0; i < 7 && !(pts[0] > 0 || pts[1] > 0); i++) { await mash(tv, [0, 1], 4); pts = (await st(tv)).pts; } const n = await tv.evaluate(() => window.__k.s.pads.xbox0); check(heard && n.every(x => x > 0), `${id}: every button arrives (${n})`); check(pts[0] > 0 || pts[1] > 0, `${id}: and scores (${pts})`); await shot(tv, id + '-play'); await tv.context().close(); };
    const q = all.slice(); await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const id = q.shift(); await one(id).catch(e => { check(false, id + ': ' + e.message.split('\n')[0]); }); } }));
  },
  async others() {
    await Promise.all([['knock', 'fight', s => s.w.f.find(f => f.rid === 'xbox0').x], ['woolly', 'play', s => s.players.xbox0.b.x], ['pelt', 'run', s => s.players.xbox0.r.x]].map(async ([g, play, f]) => {
      const tv = await lobby(g), who = () => tv.evaluate(() => { const p = window.__k.s.players.xbox0; return p.who === undefined ? p.icon : p.who; }), a = await who(); await tap(tv, 0, 'RB'); check(await who() !== a, g + ': the bumper picks another character'); await tv.waitForTimeout(300); await shot(tv, g + '-lobby'); await tap(tv, 0, 'Menu'); await till(tv, s => s.k === 'intro'); await tv.waitForTimeout(700); await shot(tv, g + '-intro'); await till(tv, s => s.k === play, 20000); await tv.waitForTimeout(1500);
      const at = () => tv.evaluate(`(${f})(window.__k.s)`), x = await at(); await stick(tv, 0, 1, 0); await tv.waitForTimeout(500); await stick(tv, 0, 0, 0); check(await at() > x + (g === "woolly" ? 1 : 15), `${g}: the stick moves it (${Math.round(x)} to ${Math.round(await at())})`); await mash(tv, [0, 1], 4); await shot(tv, g + '-play');
    }));
  },
  async phone() {
    const tv = await open(`${S}arcade/?tv&${R}`, 'tv'); await tv.click('[data-s=play]'); await tv.waitForFunction(() => window.__k.code); const ph = await open(`${S}arcade/?join=${await tv.evaluate(() => window.__k.code)}&${R}`, 'phone', { width: 390, height: 760 }); await ph.fill('#name', 'Ann'); await ph.click('[data-a=join]'); await ph.waitForSelector('.acol'); await tv.evaluate(() => { window.__k.s.settings.machine = 'cellar'; }); await tv.click('[data-a=start]'); await till(tv, s => s.k === 'play'); await wake(ph, 0); await ph.waitForTimeout(300); await shot(ph, 'phone');
    check(await ph.evaluate(() => document.querySelector('#pad.on').classList.contains('xb')), 'the phone shows that it has a controller'); const n0 = ph.sent; await stick(ph, 0, 0.03, -0.05); await ph.waitForTimeout(500); check(ph.sent === n0, 'a stick at rest sends nothing'); const t0 = Date.now(); await mash(ph, [0], 6); const rate = (ph.sent - n0) / ((Date.now() - t0) / 1000); check(rate < 24, `well under the relay's limit (${rate.toFixed(1)} a second)`); const n = await tv.evaluate(() => Object.values(window.__k.s.pads)[0]); check(n.every(x => x > 0), `its presses reach the TV (${n})`);
    await tap(ph, 0, 'Menu'); await ph.waitForTimeout(300); check(!(await ph.$('#pad.on')), 'Menu opens the phone\'s own page'); await tap(ph, 0, 'B'); await ph.waitForTimeout(300); check(!!(await ph.$('#pad.on')), 'B goes back to the game'); await ph.evaluate(() => { window.__gp[0] = null; }); await ph.waitForTimeout(200); check(!(await ph.$('#pad.xb')), 'and without it the glass is as before');
  },
  async cup() { const tv = await open(`${S}cup/?tv&${R}`, 'cup'); await wake(tv, 0); await tap(tv, 0, 'A'); await tv.waitForTimeout(300); await tap(tv, 0, 'A'); check(!(await st(tv)).players.some(q => /^xbox/.test(q.rid)), 'a tournament is for phones'); },
};
const only = process.env.ONLY, todo = Object.keys(parts).filter(k => !only || only.split(',').includes(k));
await Promise.all(todo.map(k => parts[k]().catch(e => { console.log('FAIL', k, e.stack); fails++; })));
for (const e of new Set(errors)) { console.log('page error:', e); fails++; } await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
