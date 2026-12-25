// Pudding Bowl end to end: the real /pudding/ page in headless Chromium. A TV, three phones and a computer player bowl a whole team game on the
// local relay by really dragging and holding; tricks are laid, the bar is opened with its password, a reloaded TV and phone carry on, and a phone
// hosts a free for all with no TV. Every message is checked for secrets. Run: npm run gamee2e -- pudding   (screenshots: test/shots/b-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8796);
const relay = await startRelay(8795);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8795', URL0 = 'http://localhost:8796/pudding/', SPEED = +(process.env.SPEED || 2);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/b-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, c = s.go, nm = r => s.players[r] && s.players[r].name; return { k: s.phase.k, at: s.phase.at, turn: s.turn, ball: c ? c.ball : -1, who: c && nm(c.who), th: c && c.th, down: c ? c.down.length : 0, pins: c ? c.pins.length : 0, trick: c && c.trick, tipsy: c && s.players[c.who].tipsy, aim: c && c.aim, laid: s.laid.length }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
const slideX = async (p, box, y, dx) => { const x = box.x + box.width / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y); await p.mouse.move(x + dx, y); await p.mouse.up(); };
/** a whole go, as fingers do it */
async function bowl(p, hold, tv) {
  const box = async sel => { const e = await p.$(sel); return e && e.boundingBox(); }, lane = await box('#blane'), spin = await box('#bspin'); if (!lane || !spin) return; // time was up
  await slideX(p, lane, lane.y + lane.height - 40, 34); await slideX(p, lane, lane.y + 60, 22); await slideX(p, spin, spin.y + 26, -70); await p.waitForTimeout(250); await shot(p, 'phone-aim'); if (tv) await shot(tv, 'tv-aim');
  const st = tv && await kst(tv); if (st && st.k === 'aim' && st.who === p.nick) p.nudged = st.aim;
  const b = await box('#bgo'); if (!b) return; await p.mouse.move(b.x + b.width / 2, b.y + 30); await p.mouse.down(); await p.waitForTimeout(hold); if (hold > 300) await p.mouse.up(); else { await p.mouse.up(); await p.waitForTimeout(500); await shot(p, 'phone-latched'); await p.mouse.down(); await p.mouse.up(); }
}
const bowled = new Map(); let laidOne = 0, drank = 0;
async function play(p, st, i, tv) {
  if (st.k === 'aim' && st.who === p.nick) { const id = st.at + p.nick; if (bowled.has(id) || !await p.$('#bgo')) return; bowled.set(id, 1); await bowl(p, [820, 1150, 100][i % 3], tv); return; }
  if (st.k === 'over') return;
  if (st.who !== p.nick) {
    if (st.turn > 1 && await p.$('[data-a=g-drink]')) { await shot(p, 'phone-wait'); if (await tap(p, i === 0 ? '[data-a=g-drink][data-d=punch]' : '[data-a=g-drink]')) drank++; }
    if (laidOne < 3 && await p.$('[data-a=g-trick]')) { await tap(p, `.btricks button:nth-child(${1 + laidOne % 3})`); await p.waitForTimeout(80); if (await p.$('[data-a=g-lay]')) { await shot(p, 'phone-lay'); if (await tap(p, '[data-a=g-lay]')) laidOne++; } }
  }
  if (['ready', 'roll', 'show', 'board'].includes(st.k)) await shot(p, 'phone-' + st.k + (st.who === p.nick ? '-me' : ''));
}
const run = async (host, ps, until, look, tag, limit = 240000) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at;
    if (id !== was) { was = id; const n = tag + st.k + (st.k === 'ready' && st.trick ? '-' + st.trick : st.k === 'show' ? (st.down === st.pins ? '-all' : st.down ? '' : '-miss') : (st.k === 'aim' || st.k === 'roll') && st.tipsy ? '-tipsy' : ''); if (look && !shots.has(n)) { await look.waitForTimeout(st.k === 'roll' ? 300 : 500); if (st.k === 'roll') { for (let k = 0; k < 6; k++) { await look.screenshot({ path: `${SHOTS}/b-${n}-${k}.png` }); await look.waitForTimeout(120); } shots.add(n); } else await shot(look, n); } }
    await Promise.all(ps.map((p, i) => play(p, st, i, look))); await host.waitForTimeout(40);
  } return st;
};
const clean = p => p.heard.every(v => (!v.go || (!v.go.aim && (v.phase.k !== 'roll' || !v.go.down.length))) && !JSON.stringify(v.you ? v.you.laid : []).includes('"by"') && !('laid' in v));
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  check(!/bar/i.test(await tv.textContent('.lobbyctl')), 'nothing about a bar on the TV'); await tv.click('[data-a="set:teams"][data-v="3"]'); await tv.click('[data-a="set:frames"][data-v="0"]');
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side'); for (let i = 0; i < 3; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-rails][data-on]'); await phones[0].click('[data-a=g-barask]'); await phones[0].fill('#barpw', 'beer'); await phones[0].click('[data-a=g-barok]'); check(await phones[0].$('.err') && !await tv.evaluate(() => window.__k.s.settings.bar), 'the wrong password leaves the bar shut'); await shot(phones[0], 'phone-bar');
  await phones[0].fill('#barpw', 'booze'); await phones[0].click('[data-a=g-barok]'); await tv.waitForFunction(() => window.__k.s.settings.bar); check(true, 'the right one opens it');
  await tv.click('[data-a=bot]'); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await phones[1].screenshot({ path: SHOTS + '/b-phone-lobby.png', fullPage: true }); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.turn >= 5 && s.k === 'ready', tv, 'tv-'); check(st.turn >= 5, 'five goes are bowled from the phones'); check(phones.some(p => p.nudged && p.nudged.x > 0.02 && p.nudged.s < -0.2), 'the TV follows the aiming ' + JSON.stringify(phones.map(p => p.nudged)));
  await tv.reload(); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 }); check((await kst(tv)).turn >= st.turn, 'a reloaded TV picks the game up, and the phones come back'); await phones[0].reload(); await phones[0].waitForSelector('.ibar, #bgo'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over', tv, 'tv-'); check(st.k === 'over', 'the game ends'); await tv.waitForTimeout(1200); await shot(tv, 'tv-end'); await shot(phones[0], 'phone-over'); check(laidOne > 0 && drank > 0, `tricks were laid (${laidOne}) and drinks served (${drank})`);
  const sum = await tv.evaluate(() => Object.values(window.__k.s.players).map(p => [p.name, p.side, JSON.stringify(p.frames)].join(' '))); console.log(sum.join('\n')); phones.forEach((p, i) => check(p.heard.length > 20 && clean(p), `${names[i]}'s phone was never sent a secret (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 4); check(true, 'play again: same people');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); await hp.click('[data-a="h:set:frames"][data-v="0"]'); await hp.click('[data-a="h:set:rails"][data-v="1"]'); await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/b-phone-host.png', fullPage: true });
  const code = (await hp.textContent('.hcode')).trim(), mo = await open(`${URL0}?join=${code}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForSelector('[data-a=g-icon]'); await hp.click('[data-a="h:start"]');
  await mo.waitForFunction(() => { const b = document.getElementById('pboard'); return b && !b.hidden; }, null, { timeout: 15000 }); check(true, 'with no TV the lane is on the phones'); let n = 0; const cam = setInterval(() => { if (n < 14) mo.screenshot({ path: `${SHOTS}/b-alone-${n++}.png` }).catch(() => {}); }, 900);
  const st = await run(hp, [hp, mo], s => s.k === 'over', null, ''); clearInterval(cam); check(st.k === 'over', 'a phone hosts a whole free for all'); check(clean(mo), 'and gives no secrets away');
}
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
