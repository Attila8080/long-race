// Fool's Gold end to end: the real /gold/ page in headless Chromium. A TV, two phones and two computers play a short game on the local relay with the phones'
// own buttons. A reloaded TV and phone carry on, and a phone hosts a game for two with no TV at all.
// Every message is checked for secrets. Run: npm run gamee2e -- gold   (screenshots: test/shots/g-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8876);
const relay = await startRelay(8875), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set(), check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8875', URL0 = 'http://localhost:8876/gold/', SPEED = +(process.env.SPEED || 2);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/g-${n}.png` }).catch(() => {}); } };

/** runs in the phone's page: a person who only presses what is on their screen */
function hands() {
  window.__did = {}; let last = 0, id = '', n = 0; setInterval(() => {
    const now = Date.now(); if (now - last < 500) return; const l = [...document.querySelectorAll('#app [data-a^="g-"]')].filter(b => !b.disabled && b.dataset.a !== 'g-icon'), h = document.querySelector('#app .dhead b,#app .prompt'), k = h ? h.textContent : ''; if (k !== id) { id = k; n = 0; last = now; return; } if (!l.length) return;
    const ready = l.find(b => b.dataset.a === 'g-ready'), rest = l.filter(b => b !== ready), any = a => a[Math.floor(Math.random() * a.length)]; let b; if (n < 3 && rest.length) { const fresh = rest.filter(x => !x.classList.contains('on')); b = rest.find(x => x.dataset.a === 'g-tip') || (Math.random() < 0.3 && rest.find(x => x.dataset.a === 'g-tell' || x.dataset.a === 'g-peek')) || any(fresh.length ? fresh : rest); } else if (n < 12 && ready) b = ready; if (b) { last = now; n++; const a = b.dataset.a + (b.dataset.m ? ':' + b.dataset.m : ''); window.__did[a] = (window.__did[a] || 0) + 1; b.click(); }
  }, 100);
}
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message + (e.stack || '').split('\n')[1])); p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } })); await p.goto(url); return p;
}
const kst = p => p.evaluate(() => { const s = window.__k.s, r = s.round; return { kind: s.phase.k === 'race' ? s.race.full.test.kind : '', k: s.phase.k, at: s.phase.at, n: s.n, t: 'at' in s.phase ? window.__k.now() - s.phase.at : 0, bad: r ? r.move.filter(m => m === 'snatch').length : 0, lie: r && r.mate >= 0 ? [r.chair, r.mate].some(i => r.claim[i] >= 0 && r.claim[i] !== r.hid[i]) : false }; });
/** how far into each part its picture is worth taking, in seconds of the game's own time */
const WAIT = { race: 4.7, raced: 1.2, claim: 3, open: 9.6, reveal: 8.6, settle: 1.6, talk: 7, lastintro: 2, lasttalk: 8, choose: 4, lastchoose: 5, lastreveal: 12, intro: 2.4, pick: 1.2 };
async function run(host, look, until, tag = '', limit = 420000) {
  const t0 = Date.now(); let st, was = ''; while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const id = st.k + st.at; if (id !== was) { was = id; if (process.env.LOG) console.log(tag || 'tv', Math.round((Date.now() - t0) / 1000), st.n, st.k); await host.waitForTimeout(Math.max(0, (WAIT[st.k] || 1) * 1000 - st.t) / SPEED); st = await kst(host); const what = st.k + (st.k === 'reveal' ? '-' + st.bad : st.k === 'open' && st.lie ? '-lie' : st.kind ? '-' + st.kind : '');
      await Promise.all(look.map(async ([p, n]) => { const role = n === 'tv' ? '' : await p.evaluate(() => { const a = document.querySelector('#app .gmove.tall,#app .gsay,#app .gwho'); return a ? '-mine' : ''; }).catch(() => ''); await shot(p, `${tag}${n}-${what}${role}`); if (n !== 'tv') await fits(p, `${tag}${n}-${what}${role}`); })); } await host.waitForTimeout(120);
  } return st;
}
/** on a phone every button has to be on the screen, without scrolling */
async function fits(p, name) { const low = await p.evaluate(() => { const l = [...document.querySelectorAll('#app [data-a^="g-"]')].map(b => b.getBoundingClientRect()).filter(b => b.height); return l.length ? Math.round(Math.max(...l.map(b => b.bottom)) - innerHeight) : 0; }).catch(() => 0); if (low > 0 && !/pick/.test(name)) check(false, `${name}: a button is ${low} below the bottom`); }
/** what a phone was sent: no hidden bauble, choice, call or whisper of anybody else's before its time */
const clean = p => p.heard.every(v => { const r = v.round, k = v.phase.k; if (!r || k === 'over') return true; const told = k === 'reveal' || k === 'settle', me = v.you ? v.you.me : -1; void me; return (told || k === 'lastreveal' || !r.move.length) && (told || !r.calls.length) && (r.mate >= 0 || r.hid.every((h, i) => h === -1 || (h === 0 && v.players[i].coal))) && (k !== 'claim' || r.claim.every(c => c === -1)) && !/"(nature|plan|tips|peeked)":/.test(JSON.stringify(v)); });

async function family() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 }); await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), phones = []; for (const n of ['Grandma', 'Leo']) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-icon]'); phones.push(p); }
  await phones[0].click('[data-a=g-icon]'); await press(tv, 'bot'); if (process.env.BOTS) for (let i = 0; i < 4; i++) await press(tv, 'bot'); await tv.evaluate(() => { window.__k.s.settings.pots = 5; }); await tv.waitForTimeout(500); await shot(tv, 'tv-lobby'); await shot(phones[1], 'phone-lobby'); await tv.click('[data-a=start]'); for (const p of phones) await p.evaluate(hands); const look = [[tv, 'tv'], [phones[0], 'phone'], [phones[1], 'phone2']];
  check((await tv.evaluate(() => window.__k.s.order.length)) >= 4, 'computers fill the chairs'); await run(tv, look, s => s.n === 1 && s.k === 'talk');
  await tv.reload(); await tv.waitForFunction(() => window.__k && window.__k.code && Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 15000 }); check((await kst(tv)).n === 1, 'a reloaded TV picks the pot up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.dtop', { timeout: 15000 }); await phones[0].evaluate(hands); check(true, 'a reloaded phone is back in its place');
  const st = await run(tv, look, s => s.k === 'over'); check(st.k === 'over', 'the last bauble is done'); await tv.waitForTimeout(1800); await shot(tv, 'tv-over'); await shot(phones[1], 'phone-over'); const did = await Promise.all(phones.map(p => p.evaluate(() => window.__did))), all = Object.assign({}, ...did); console.log(JSON.stringify(did)); check(['g-claim', 'g-say', 'g-ready', 'g-run'].every(k => all[k]) && Object.keys(all).some(k => /g-move/.test(k)) && Object.keys(all).some(k => /g-call/.test(k)), 'with every kind of control');
  phones.forEach(p => check(p.heard.length > 40 && clean(p), `${p.nick}'s phone was never sent a secret (${p.heard.length} messages, longest ${Math.max(...p.heard.map(v => JSON.stringify(v).length))})`)); await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby'); check(true, 'play again');
}
async function alone() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode'); const code = (await hp.textContent('.hcode')).trim(), mo = await open(`${URL0}?join=${code}&${R}`, 'Mo'); await mo.fill('#name', 'Mo'); await mo.click('[data-a=join]'); await mo.waitForSelector('[data-a=g-icon]');
  await hp.evaluate(() => { const s = window.__k.s.settings; s.pots = 5; s.fill = 0; }); await hp.click('[data-a="h:start"]'); await hp.evaluate(hands); await mo.evaluate(hands); const board = new Set(), eye = setInterval(() => mo.evaluate(() => { const b = document.getElementById('pboard'); return (b && !b.hidden ? '+' : '-') + (document.querySelector('#app .gmove') ? 'choose' : ''); }).then(x => board.add(x), () => {}), 300);
  const st = await run(hp, [[mo, 'phone'], [hp, 'host']], s => s.k === 'over', 'alone-'); clearInterval(eye); check(st.k === 'over', 'a phone hosts a whole game with no TV, for just two people'); check(board.has('+') && board.has('-choose'), 'the picture makes way for the choice, and comes back ' + [...board]); await mo.waitForTimeout(900); await shot(mo, 'alone-phone-over'); check(clean(mo), "nothing secret on the guest's phone");
}
const which = process.env.ONLY; await Promise.all([which === 'alone' ? 0 : family().catch(e => check(false, 'family: ' + e.message)), which === 'tv' ? 0 : alone().catch(e => check(false, 'alone: ' + e.message))]);
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close(); console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
