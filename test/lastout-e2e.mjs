// Last One Out end to end: the real /lastout/ page in headless Chromium. A TV, two phones and two computer guests go through all five rooms and the vault
// on the local relay, with the phones' own torch, buttons and frights. A reloaded TV and phone carry on, and a phone hosts a night with no TV at all.
// Every message is checked for secrets. Run: npm run gamee2e -- lastout   (screenshots: test/shots/l-*.png)
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const house = (await build({ entryPoints: ['src/lastout/house.ts'], bundle: true, write: false, format: 'iife', globalName: 'HOUSE' })).outputFiles[0].text;
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8856);
const relay = await startRelay(8855), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8855', URL0 = 'http://localhost:8856/lastout/', SPEED = +(process.env.SPEED || 2.5);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/l-${n}.png` }).catch(() => {}); } };

/** runs in the phone's page: one thumb, seeing what the player can see and using only the page's own controls. stay: when it runs for the door */
function hands(stay) {
  const H = window.__lastout, N = window.HOUSE, tap = e => e && !e.disabled && e.click(), did = k => { window.__did[k] = (window.__did[k] || 0) + 1; }; let last = 0, down = false, goal = -1, since = 0; window.__did = {}; window.__stay = stay;
  const at = (x, y, k) => { const e = document.getElementById('lcv'); if (!e) return; const b = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(k, { clientX: b.left + x * b.width, clientY: b.top + 12 + y * (b.height - 40) + 52, pointerId: 1, bubbles: true, cancelable: true })); }, up = () => { if (down) { at(0.5, 0.5, 'pointerup'); down = false; } };
  setInterval(() => {
    const v = H.v, c = H.c; if (!v || !c || !v.you) return; const ph = v.phase, t = 'at' in ph ? (c.now() - ph.at) / v.sec : 0, me = v.you.me, r = v.r, n = Date.now();
    if (ph.k !== 'play') { down = false; if (n - last < 500) return; const b = document.querySelector('[data-a=g-ready],[data-a=g-stake][data-x="0.5"],[data-a=g-box]:not([disabled]),[data-a=g-dare][data-n="1"]'); if (b && t > (ph.k === 'card' || ph.k === 'count' ? 4 : 2)) { last = n; did(b.dataset.a); tap(b); } return; }
    if (r.out[me]) { down = false; if (n - last > 900 && t > window.__stay + 5) { const b = document.querySelectorAll('[data-a=g-fright]:not([disabled])'); if (b.length) { last = n; did('fright'); tap(b[(n >> 4) % b.length]); } } return; }
    if (t > window.__stay) { up(); const b = document.getElementById('lout'); if (b) { did('out'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } return; }
    if (v.room === 'nursery' && N.look(r.seed, t + 0.1)) { if (down) did('froze'); up(); return; } if (v.room === 'cellar' && H.flat) { up(); return; }
    const prize = window.__prize && r.prizes[0] < 0 && !r.reach.some((w, i) => i !== me && w === 100); if (goal < 0 || n - since > 2600) { goal = Math.floor(Math.random() * 9); since = n; } const q = prize ? N.prize(r.seed, 0) : N.item(r.seed, me, goal, H.gens[goal] || 0);
    if (!down) { down = true; at(q.x, q.y, 'pointerdown'); } else at(q.x, q.y, 'pointermove'); if (v.room === 'pantry' && !prize && H.held > 1.4) { did('jar'); up(); goal = -1; } else if (H.gens[goal] !== window.__g) { window.__g = H.gens[goal]; did('take'); goal = -1; }
  }, 30);
}
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.addInitScript({ content: house + ';window.HOUSE=HOUSE;' }); p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } })); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, at: s.phase.at, n: s.n, room: s.plan[s.n], t: 'at' in s.phase ? window.__k.now() - s.phase.at : 0, inn: s.r ? s.r.out.filter(x => !x).length : 0 }; });
async function run(host, look, until, tag = '', limit = 280000) {
  const t0 = Date.now(); let st, was = ''; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at; if (id !== was) { was = id; if (process.env.LOG) console.log(tag || 'tv', Math.round((Date.now() - t0) / 1000), st.n, st.k, st.inn); await host.waitForTimeout(st.k === 'play' ? 3400 : st.k === 'open' ? 3600 / SPEED : 900); const what = ['card', 'play', 'slam', 'count'].includes(st.k) ? st.room + '-' + st.k : st.k; await Promise.all(look.map(async ([p, n]) => { await shot(p, `${tag}${n}-${what}`); if (n !== 'tv') await fits(p, `${tag}${n}-${what}`); })); } await host.waitForTimeout(100);
  } return st;
}
/** on a phone every button has to be on the screen, without scrolling */
async function fits(p, name) { const low = await p.evaluate(() => { const l = [...document.querySelectorAll('#app [data-a^="g-"],#lout')].map(b => b.getBoundingClientRect()).filter(b => b.height); return l.length ? Math.round(Math.max(...l.map(b => b.bottom)) - innerHeight) : 0; }).catch(() => 0); if (low > 0) check(false, `${name}: a button is ${low} below the bottom`); }
/** what a phone was sent about others: no hauls, no slam, no traps, and no word of who made a noise until the room is over */
const clean = p => p.heard.every(v => { const s = JSON.stringify({ ...v, you: 0 }); if (/"(slam|c|shut|haulOf|gens|bots|frights)":/.test(s)) return false; if (v.phase.k === 'play') return !v.res.length && v.r.signs.every(x => x.by < 0) && !/"haul"/.test(s); return !v.vault || v.phase.k === 'over' || !v.vault.traps.length; });

async function family() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), phones = []; for (const n of ['Grandma', 'Leo']) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await phones[0].click('[data-a=g-icon]'); await press(tv, 'bot'); await press(tv, 'bot'); await tv.evaluate(() => { window.__k.s.settings.rooms = 5; }); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby'); await tv.click('[data-a=start]');
  await phones[0].evaluate(hands, 22); await phones[1].evaluate(hands, 12); await phones[0].evaluate(() => { window.__prize = true; }); const look = [[tv, 'tv'], [phones[0], 'phone'], [phones[1], 'phone2']];
  let st = await run(tv, look, s => s.n === 1 && s.k === 'play' && s.t > 5000 / SPEED); const pts = () => tv.evaluate(() => window.__k.s.order.map(r => [window.__k.s.players[r].name, window.__k.s.players[r].pts])); console.log('after the cellar', JSON.stringify(await pts()));
  await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.code && Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 15000 }); check((await kst(tv)).n === 1, 'a reloaded TV picks the room up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForFunction(() => window.__lastout && window.__lastout.v && window.__lastout.v.you); await phones[0].evaluate(hands, 24); check(true, 'a reloaded phone is back in its place'); await phones[1].evaluate(() => { window.__prize = true; });
  await run(tv, look, s => s.n === 3 && (s.k === 'card' || s.k === 'play')); await phones[1].evaluate(() => { window.__stay = 999; }); // Leo gets greedy, and is trapped in the lift
  await run(tv, look, s => s.n === 3 && (s.k === 'slam' || s.k === 'count')); const caught = await tv.evaluate(() => { const s = window.__k.s, i = s.order.findIndex(r => s.players[r].name === 'Leo'); return s.res[i]; }); check(caught.trapped && caught.haul > 0 && caught.got <= 120, 'staying for ever ends with the door shut and nothing kept ' + JSON.stringify(caught)); await phones[1].evaluate(() => { window.__stay = 14; });
  st = await run(tv, look, s => s.k === 'over'); check(st.k === 'over' && st.n === 4, 'five rooms and the vault are done'); await tv.waitForTimeout(3000 / SPEED + 900); await shot(tv, 'tv-over'); await shot(phones[1], 'phone-over');
  const did = await phones[1].evaluate(() => window.__did); console.log(JSON.stringify(did), JSON.stringify(await pts())); check(['take', 'jar', 'out', 'fright', 'g-ready', 'g-stake'].every(k => did[k]), 'with every kind of control'); check((await pts()).some(p => p[1] > 300), 'and somebody has made some money');
  phones.forEach(p => check(p.heard.length > 40 && clean(p), `${p.nick}'s phone was never sent a secret (${p.heard.length} messages, longest ${Math.max(...p.heard.map(v => JSON.stringify(v).length))})`)); await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 4); check(true, 'play again: same people');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); const code = (await hp.textContent('.hcode')).trim(), mo = await open(`${URL0}?join=${code}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForSelector('[data-a=g-icon]');
  await hp.evaluate(() => { window.__k.s.settings.rooms = 3; window.__k.s.settings.scares = 2; }); await hp.click('[data-a="h:start"]'); await hp.evaluate(hands, 20); await mo.evaluate(hands, 11); const board = new Set(), eye = setInterval(() => mo.evaluate(() => { const b = document.getElementById('pboard'), v = window.__lastout.v; return v && v.phase.k === 'play' ? (v.r.out[v.you.me] ? 'out' : 'in') + (b && !b.hidden ? '+' : '-') : ''; }).then(x => x && board.add(x), () => {}), 300);
  const st = await run(hp, [[mo, 'phone'], [hp, 'host']], s => s.k === 'over', 'alone-'); clearInterval(eye); check(st.k === 'over', 'a phone hosts a whole night with no TV, for two people'); check(board.has('in-') && board.has('out+'), 'the picture makes way for the torch, and comes back for whoever is out ' + [...board]); await mo.waitForTimeout(900); await shot(mo, 'alone-phone-over'); check(clean(mo), "nothing secret on the guest's phone");
}
await Promise.all([family().catch(e => check(false, 'family: ' + e.message)), alone().catch(e => check(false, 'alone: ' + e.message))]);
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
