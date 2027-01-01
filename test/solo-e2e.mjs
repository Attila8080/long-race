// Quick start, for one person: a phone by itself from the menu (nothing leaves the phone), then a TV with one phone, and a TV with one pretended Xbox controller.
// Run: npm run soloe2e   (screenshots: test/shots/s-*.png; ONLY=phone, machines, others, tv, pad or kept for one part)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { picksIn } from '../games.mjs';
import { startRelay } from './.relay.mjs';
const SHOTS = 'test/shots', PORT = 9250 + Math.floor(Math.random() * 60) * 2; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => { const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); }).listen(PORT);
const relay = await startRelay(PORT + 1), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], check = (ok, m) => { console.log(ok ? 'ok  ' : 'FAIL', m); if (!ok) fails++; }, R = `relay=ws://localhost:${PORT + 1}`, S = `http://localhost:${PORT}/`, TALL = { width: 390, height: 760 };
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/s-${n}.png` }).catch(() => {});
async function open(url, name, view, before) {
  const p = await (await browser.newContext(view ? { viewport: view, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: +(process.env.DSF || 1) })).newPage(); p.links = 0;
  p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('websocket', () => { p.links++; }); p.setDefaultTimeout(12000); if (before) await p.addInitScript(before); await p.goto(url); return p;
}
const st = p => p.evaluate(() => { const k = window.__k; if (!k) return { k: '' }; const s = k.s; return { k: s.phase.k, solo: s.solo, tour: s.tour, code: k.code, set: s.settings, t: s.w ? s.w.t : 0, pts: s.w && s.w.pts, who: Object.values(s.players).map(q => ({ rid: q.rid, name: q.name, bot: q.bot, online: q.online })) }; }).catch(() => ({ k: '' }));
const till = async (p, f, ms = 15000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(p); if (f(s)) return s; await p.waitForTimeout(60); } return s; };
const padOn = p => p.waitForFunction(() => document.getElementById('pad')?.className.includes('on'), null, { timeout: 12000 }).then(() => true, () => false);
const end = p => p.evaluate(() => { const w = window.__k.s.w; w.pts[0] = 4321; w.done = true; });
const parts = {
  async phone() {
    const p = await open(`${S}?${R}`, 'phone', TALL); await p.click('.gstrip[data-g=arcade]'); await p.waitForSelector('.gsolo'); await shot(p, 'menu'); check((await p.$$('.gsolo')).length === picksIn('arcade').length, 'every machine on the menu has Play solo'); p.links = 0;
    const t0 = Date.now(); await p.click('.gsolo[href*="machine:crumbs"]'); let s = await till(p, q => q.k === 'intro'); check(s.k === 'intro' && s.tour.join() === 'crumbs', `one tap opens the machine: ${Date.now() - t0} ms, no name asked`); await p.waitForTimeout(400); await shot(p, 'intro');
    s = await till(p, q => q.k === 'play'); check(s.k === 'play' && Date.now() - t0 < 9000, `and it is on ${((Date.now() - t0) / 1000).toFixed(1)} seconds after the tap`); check(await padOn(p), 'with the joystick'); await p.waitForFunction(() => window.__k.s.w.stage === 'go');
    const want = () => p.evaluate(() => window.__k.s.w.m.find(m => m.i === 0).want), go = (x, y) => p.evaluate(([x, y]) => { const z = document.querySelector('#pad.on .pzone'), at = (dx, dy) => ({ clientX: 100 + dx * 54, clientY: innerHeight - 130 - dy * 54, pointerId: 7, bubbles: true }); z.dispatchEvent(new PointerEvent('pointerdown', at(0, 0))); z.dispatchEvent(new PointerEvent('pointermove', at(x, y))); }, [x, y]);
    const up = () => p.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true }))); await go(0, 1); await p.waitForTimeout(90); const a = await want(); await up(); await go(-1, 0); await p.waitForTimeout(90); const b = await want(); await up(); check(a !== b, `the stick steers (${a}, then ${b})`); await p.waitForTimeout(700); await shot(p, 'play');
    const t = (await st(p)).t; await p.reload(); s = await till(p, q => q.k === 'play' && q.who.some(x => x.online)); check(s.t >= t - 2 && await padOn(p), 'a reloaded page carries on');
    await end(p); s = await till(p, q => q.k === 'over'); check(s.k === 'over', 'then straight to the score'); await p.waitForSelector('[data-a="h:again"]'); await p.waitForTimeout(600); await shot(p, 'score'); check(/New high score/.test(await p.textContent('body')) && !/ticket/i.test(await p.textContent('#app')), 'with no tickets to count');
    await p.click('[data-a="h:again"]'); const t1 = Date.now(); await till(p, q => q.k === 'play'); check(Date.now() - t1 < 4500, `Play again: on in ${((Date.now() - t1) / 1000).toFixed(1)} seconds`); check(await padOn(p), 'and the joystick is back'); check(p.links === 0, 'nothing left the phone');
    await p.click('#pad .pmenu').catch(() => {}); await p.waitForSelector('[data-a=quit]'); await p.click('[data-a=quit]'); await p.waitForTimeout(200); await shot(p, 'quit'); check(/Start again/.test(await p.textContent('#app')) && !/everyone/.test(await p.textContent('#app')), 'Quit has nobody else to ask about'); await p.click('[data-a="h:menu"]'); await p.waitForSelector('.gsolo'); check(/group=arcade/.test(p.url()), 'Pick another game goes to the machines');
    await p.click('.gsolo[href*="machine:prickle"]'); s = await till(p, q => q.k === 'intro' || q.k === 'play'); check(s.tour.join() === 'prickle', 'and the next one starts'); await till(p, q => q.k === 'play'); await end(p); await till(p, q => q.k === 'over'); await p.click('[data-a=friends]'); await p.waitForSelector('[data-a=join]'); await p.fill('#name', 'Ann'); await p.click('[data-a=join]'); await p.waitForSelector('.hcode'); check((await st(p)).set.machine === 'prickle', 'Play it with friends opens a room for the same machine');
    await p.goto(`${S}arcade/?${R}`); await p.click('[data-go="host&solo"]'); s = await till(p, q => q.k === 'intro'); check(s.k === 'intro' && s.who[0].name === 'Ann', "the game's own page has it too, and knows the name by now");
  },
  /** the address tried on every machine: it starts, draws, and ends at the score */
  async machines() {
    const q = picksIn('arcade').map(x => x.id).filter(x => !process.env.MACHINE || process.env.MACHINE.split(',').includes(x)); await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) { const id = q.shift(), p = await open(`${S}arcade/?host&solo&with=machine:${id}&${R}`, id, TALL); let s = await till(p, x => x.k === 'play'); await p.waitForTimeout(2500); const drawn = await p.evaluate(() => { const c = document.querySelector('.aview'); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = new Set(); for (let i = 0; i < d.length; i += 4004) n.add(d[i] + ',' + d[i + 1]); return n.size; }); await shot(p, 'm-' + id); await p.evaluate(() => { window.__k.s.w.done = true; }); const o = await till(p, x => x.k === 'over', 3000); check(s.k === 'play' && s.who.length === 1 && drawn > 5 && o.k === 'over' && !p.links, `${id}: alone on a phone`); await p.context().close(); } }));
  },
  async others() {
    await Promise.all([['knock', 'fight', 4], ['woolly', 'play', 1], ['pelt', 'run', 4]].map(async ([g, play, n]) => {
      const p = await open(`${S}?menu&group=action&${R}`, g, TALL); p.links = 0; const t0 = Date.now(); await p.click(`.gsolo[href*="/${g}/"]`); const s = await till(p, x => x.k === play, 25000); check(s.k === play && s.who.length === n && !p.links, `${g}: on ${((Date.now() - t0) / 1000).toFixed(1)} seconds after one tap, ${n - 1} computers`); check(await padOn(p), g + ': with the joystick'); await p.waitForTimeout(1500); await shot(p, g);
      await p.evaluate(() => { const s = window.__k.s; s.phase = { k: 'over', at: Date.now() }; s.v++; }); await p.click('[data-a="h:again"]'); const a = await till(p, x => x.k === 'intro'); check(a.k === 'intro' && a.who.length === n, g + ': Play again starts by itself'); await p.context().close();
    }));
  },
  async tv() {
    const tv = await open(`${S}arcade/?tv&with=machine:crumbs&${R}`, 'tv'); await tv.waitForSelector('[data-s=solo]'); await shot(tv, 'tv-start'); await tv.click('[data-s=solo]'); let s = await till(tv, q => q.code); await tv.waitForTimeout(500); await shot(tv, 'tv-wait'); check(s.k === 'lobby', 'the TV waits for its one player');
    const p = await open(`${S}arcade/?join=${s.code}&${R}`, 'phone', TALL); await p.fill('#name', 'Ann'); await p.click('[data-a=join]'); s = await till(tv, q => q.k === 'intro', 4000); check(s.k === 'intro', 'joining starts it: nobody presses Start'); await tv.waitForTimeout(700); await shot(tv, 'tv-intro'); await till(tv, q => q.k === 'play'); check(await padOn(p), 'the phone is a joystick');
    await tv.reload(); s = await till(tv, q => q.k === 'play' && q.who.some(x => x.online)); check(s.k === 'play' && s.solo, 'a reloaded TV carries on');
    await end(tv); await till(tv, q => q.k === 'over'); await tv.waitForTimeout(1600); await shot(tv, 'tv-score'); await p.waitForSelector('[data-a=again]'); await shot(p, 'tv-phone-score'); await p.click('[data-a=again]'); s = await till(tv, q => q.k === 'intro' || q.k === 'play'); check(s.solo && s.who.length === 1, 'Play again on the phone');
    await till(tv, q => q.k === 'play'); await end(tv); await till(tv, q => q.k === 'over'); await p.click('[data-a=quitall]'); await tv.waitForSelector('#c-solo'); await tv.waitForTimeout(500); await shot(tv, 'tv-menu'); check(/On/.test(await tv.textContent('#c-solo')), 'Pick another game: the TV shows the machines, still for one'); await tv.click('.tile[href*="machine:hop"]'); s = await till(tv, q => q.k === 'intro' || q.k === 'play', 20000); check(s.tour && s.tour.join() === 'hop' && s.who[0].name === 'Ann', 'the phone comes along and the next machine starts by itself');
    await tv.goto(`${S}?menu&group=arcade&${R}`); await tv.waitForSelector('#c-solo'); check(!/solo/.test(await tv.getAttribute('.tile', 'href')), 'the menu is for everybody to begin with'); await tv.click('#c-solo'); check(/&solo/.test(await tv.getAttribute('.tile', 'href')), 'and can be set to one');
  },
  async pad() {
    const tv = await open(`${S}arcade/?tv&with=machine:crumbs&${R}`, 'pad', undefined, () => { window.__gp = [null]; navigator.getGamepads = () => window.__gp.map((g, i) => g && { id: 'Xbox Wireless Controller', index: i, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: g.map(v => ({ pressed: !!v, value: v })) }); });
    const tap = async b => { for (const on of [1, 0]) { await tv.evaluate(([b, on]) => { window.__gp[0][b] = on; }, [b, on]); await tv.waitForTimeout(80); } };
    await tv.waitForTimeout(900); await tv.evaluate(() => { window.__gp[0] = Array(17).fill(0); }); await tv.waitForTimeout(600); await tap(13); check(await tv.evaluate(() => document.activeElement.dataset.s) === 'solo', 'one down from Play'); await tap(0); let s = await till(tv, q => q.k === 'intro', 4000); check(s.k === 'intro' && s.who[0].rid === 'xbox0', 'A on Play solo starts it, with that controller playing'); await till(tv, q => q.k === 'play'); await tv.waitForTimeout(3000); await end(tv); await till(tv, q => q.k === 'over'); await tv.waitForTimeout(1500); await shot(tv, 'pad-score'); await tap(9); s = await till(tv, q => q.k === 'intro', 3000); check(s.k === 'intro' && s.who.length === 1, 'Menu plays again');
  },
  /** a family's game on the same phone is left alone */
  async kept() {
    const p = await open(`${S}arcade/?host&${R}`, 'kept', TALL); await p.fill('#name', 'Ann'); await p.click('[data-a=join]'); await p.waitForSelector('.hcode'); await p.click('[data-a="h:start"]'); let s = await till(p, q => q.k === 'intro'); check(!s.solo && s.tour.length === 3, 'hosting for friends is as it was'); await p.waitForTimeout(1200);
    await p.goto(`${S}arcade/?host&solo&with=machine:hop&${R}`); s = await till(p, q => q.k === 'intro'); check(s.tour.join() === 'hop', 'a quick go alone in between'); await p.goto(`${S}arcade/?host&${R}`); s = await till(p, q => q.tour && q.tour.length === 3); check(s.tour.length === 3 && !s.solo, 'and the other game is still there');
  },
};
const only = process.env.ONLY; for (const n of Object.keys(parts)) if (!only || only.split(',').includes(n)) await parts[n]().catch(e => { console.log('FAIL', n, e.stack); fails++; });
for (const e of new Set(errors)) { console.log('page error:', e); fails++; } await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
