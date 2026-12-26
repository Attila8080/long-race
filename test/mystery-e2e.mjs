// Mistletoe Manor end to end: the real /mystery/ page in headless Chromium. A TV, three phones and computer detectives play
// through the local relay by pressing the real buttons; every message a phone or watching TV receives is checked for secrets.
// Then a reloaded TV carries on, and a phone hosts a game with a TV watching.
// Run: npm run mysterye2e   (screenshots: test/shots/m-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';
import { press, leave, done } from './panels.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8786);
const relay = await startRelay(8785);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8785', URL0 = 'http://localhost:8786/mystery/', SPEED = +(process.env.SPEED || 4);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/m-${n}.png` }); } };

/** a page that remembers every game state it was sent */
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
const until = async (f, ms) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) throw new Error('waited too long for ' + f); await new Promise(r => setTimeout(r, 100)); } };
const kst = p => p.evaluate(() => { const s = window.__k.s; return { k: s.phase.k, turn: s.turn, by: s.phase.by, name: s.players[s.turn] && s.players[s.turn].name, byName: s.phase.by && s.players[s.phase.by].name, env: s.envelope, turns: s.turns, theories: s.theories.length, out: Object.values(s.players).filter(p => p.out).map(p => p.name) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 1500 }).then(() => true, () => false); };
let rolled = false;
/** one press on a phone whose move it is */
async function play(p, st, name, accuse) {
  if (st.k === 'show' && st.byName === name) { if (await p.$('[data-a=g-show]')) { await shot(p, 'phone-show'); return tap(p, '[data-a=g-show]'); } return; }
  if (st.name !== name) return;
  if ((st.k === 'turn' || st.k === 'end') && accuse) {
    if (!await tap(p, '[data-a=g-accuse]')) return;
    for (const [k, c] of [['s', accuse[0]], ['w', accuse[1]], ['r', accuse[2]]]) await tap(p, `[data-a=g-pick][data-k=${k}][data-c="${c}"]`);
    await shot(p, 'phone-accuse'); await tap(p, '[data-a=g-accuse-sure]'); await shot(p, 'phone-certain'); await tap(p, '[data-a=g-accuse-yes]'); return;
  }
  if (st.k === 'turn' && await p.$('[data-k=roll]')) { await shot(p, 'phone-turn'); return await tap(p, '[data-k=stay]') || await tap(p, '[data-k=tunnel]') || tap(p, '[data-k=roll]'); }
  if (st.k === 'rolled' && await p.$('[data-a=g-go]')) { if (!rolled) { rolled = true; check(await p.$$eval('.mdie', d => d.length) === 2 && await p.$$eval('.mways g', g => g.length) > 0, 'the phone\'s map shows the dice and the ways to go'); await p.waitForTimeout(400); } await shot(p, 'phone-rolled'); return tap(p, '[data-a=g-go]'); }
  if (st.k === 'theory' && await p.$('[data-a=g-pick]')) {
    const free = async k => { const all = await p.$$(`[data-a=g-pick][data-k=${k}]`), open = []; for (const b of all) if (!await b.$('em')) open.push(b); return (open[0] || all[0]); };
    await (await free('s')).click(); await (await free('w')).click(); await shot(p, 'phone-theory'); return tap(p, '[data-a=g-theory]');
  }
  if (st.k === 'end' && await p.$('[data-k=end]')) { await shot(p, 'phone-end'); return tap(p, '[data-k=end]'); }
}
/** nothing a phone was sent may hold another player's secret */
function secrets(p, rid) {
  return p.heard.filter(v => v.phase.k !== 'lobby').every(v => {
    const flat = JSON.stringify({ ...v, you: 0 });
    return (v.phase.k === 'over' || !v.envelope) && !/"hand"|"card":|"seen"/.test(flat) && (rid === null ? !v.you : v.you && v.players[v.you.i].rid === rid);
  });
}
try {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false);
  await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForSelector('#start [data-s=play]'); await tv.waitForTimeout(700); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  check(!await tv.$('#start') && await tv.isVisible('.lobbyctl'), 'Play goes from the start screen to the lobby');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila'], phones = [];
  for (const n of names) {
    const p = await open(n === 'Attila' ? `${URL0}?play&${R}` : `${URL0}?join=${code}&${R}`, n);
    if (n === 'Attila') for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`);
    if (n === 'Leo') await p.waitForTimeout(500), await shot(p, 'phone-join');
    await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-suspect]'); phones.push(p);
  }
  const was = await phones[0].textContent('.ptitle'); await phones[0].click('[data-a=g-suspect]'); await phones[0].waitForFunction(w => document.querySelector('.ptitle').textContent !== w, was);
  check(true, 'a phone can choose another character');
  await press(tv, 'bot'); await press(tv, 'bot'); await tv.waitForTimeout(400);
  const lv = () => tv.evaluate(() => window.__k.s.players.bot1.level), l0 = await lv(); await tv.click('[data-a=people]'); await tv.click('.pnl [data-a=level]'); check(await lv() !== l0, 'computer players can be made cleverer'); await shot(tv, 'tv-people'); await tv.click('[data-a=panelno]');
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby');
  await tv.click('[data-a=start]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'intro'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-intro'); await shot(phones[0], 'phone-intro');
  const rids = await tv.evaluate(ns => ns.map(n => Object.values(window.__k.s.players).find(p => p.name === n).rid), names);

  const run = async (until, accuse = () => null, limit = 60000) => {
    const t0 = Date.now(); let st;
    while (Date.now() - t0 < limit) {
      st = await kst(tv); if (until(st)) return st;
      if (st.k === 'turn' && names.includes(st.name) && !shots.has('tv-turn')) { await tv.waitForTimeout(600); await shot(tv, 'tv-turn'); }
      for (const k of ['move', 'ask', 'show', 'rolled', 'accuse', 'wrong']) if (st.k === k) { if (k === 'accuse' || k === 'wrong') await tv.waitForTimeout(300); await shot(tv, 'tv-' + k); }
      for (let i = 0; i < 3; i++) await play(phones[i], st, names[i], accuse(names[i], st));
      await tv.waitForTimeout(40);
    }
    return st;
  };
  let st = await run(s => s.theories >= 7 && s.k === 'turn');
  check(st.theories >= 7, `the table heard ${st.theories} theories in ${st.turns} turns`);
  // the TV hands its effects to the phones, and takes them back
  await press(tv, 'fx', 'off'); await phones[0].waitForTimeout(600); await phones[0].click('[data-a=settings]'); await phones[0].waitForSelector('text=Sound effects from this phone'); check( await phones[0].isHidden('#pboard'), 'the TV can leave its effects to the phones');
  await phones[0].click('[data-a=loud][data-v=off]'); check(!!(await phones[0].$('[data-a=loud][data-v=off].on')), 'and each phone can switch its own off');
  await press(tv, 'fx', 'on'); await phones[0].waitForSelector('text=Sound effects from this phone', { state: 'detached' }); if (await phones[0].$('[data-a=panelno]')) await done(phones[0]); check(true, 'and the TV takes them back');
  // the relay restarts in the middle of the game, as it does when a new one is deployed: same code, same seats, same cards
  { const was = await tv.evaluate(() => ({ code: window.__k.code, hands: JSON.stringify(window.__k.s.order.map(r => window.__k.s.players[r].hand)) })), n = phones.map(p => p.heard.length);
    const socks = [...relay.rooms.values()].flatMap(r => [...r.peers.values()].map(p => p.sock)); relay.rooms.clear(); socks.forEach(s => s.close(1001, 'restart'));
    await tv.waitForFunction(() => !Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 5000 }).catch(() => {});
    await tv.waitForFunction(() => Object.values(window.__k.s.players).every(p => p.bot || p.online), null, { timeout: 20000 }); await until(() => phones.every((p, i) => p.heard.length > n[i]), 20000);
    check(await tv.evaluate(() => window.__k.code) === was.code && await tv.evaluate(() => JSON.stringify(window.__k.s.order.map(r => window.__k.s.players[r].hand))) === was.hands, 'after the relay restarts everyone is back in the same game'); }
  await phones[0].waitForSelector('.mboard'); check(await phones[0].$$eval('.mtok', a => a.length) === 8 && await phones[0].$$eval('.mwpn', a => a.length) === 8, 'the phone has the board, with all the pieces on it'); await shot(phones[0], 'phone-board');
  await phones[0].click('[data-a=g-big]'); check(await phones[0].evaluate(() => { const w = document.querySelector('.mwin.wide'); return w.scrollWidth > w.clientWidth * 2; }), 'the board can be made bigger'); await phones[0].waitForTimeout(100); await shot(phones[0], 'phone-big'); await phones[0].click('[data-a=g-big]');
  for (const [t, n] of [['cards', 'cards'], ['log', 'log'], ['notes', 'notes']]) { await phones[0].click(`[data-t=${t}]`); await phones[0].waitForTimeout(150); await shot(phones[0], 'phone-' + n); }
  if (!await phones[0].$('[data-a=g-mark]')) { await phones[0].click('[data-t=notes]'); await phones[0].waitForSelector('[data-a=g-mark]'); } // being asked for a card brings the Play screen back
  const free = await phones[0].$('[data-a=g-mark]'); const c = await free.getAttribute('data-c'); await free.click();
  check((await phones[0].textContent(`[data-a=g-mark][data-c="${c}"]`)).trim() === '✗', 'a mark goes in the notebook');
  await phones[0].click('[data-g="1"]'); await phones[0].waitForTimeout(150); await shot(phones[0], 'phone-grid');
  await phones[0].reload(); await phones[0].waitForSelector('[data-t=notes]'); await phones[0].click('[data-t=notes]');
  check((await phones[0].textContent(`[data-a=g-mark][data-c="${c}"]`)).trim() === '✗', 'a reloaded phone is back in its seat, with its notes'); await phones[0].click('[data-t=play]');

  // the TV is reloaded half way: Resume carries on in the same room
  const before = await kst(tv); await tv.reload(); await tv.waitForFunction(() => window.__k.code);
  await tv.waitForFunction(() => Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv);
  check(after.env.join() === before.env.join() && after.theories >= before.theories && await tv.evaluate(() => window.__k.code) === code, 'a reloaded TV resumes the same game, and the phones come back');

  st = await run(s => s.out.includes('Leo') || s.k === 'over', (n, s) => (n === 'Leo' ? [(s.env[0] + 1) % 8, s.env[1], s.env[2]] : null));
  check(st.out.includes('Leo') || st.k === 'over', 'Leo accuses wrongly and is out: ' + st.out.join(', '));
  if (st.k !== 'over') { const leo = phones[1]; await leo.waitForSelector('[data-a=g-haunt]:not([disabled])', { timeout: 20000 }); await shot(leo, 'phone-ghost'); await leo.click('[data-a=g-haunt][data-c="1"]'); await tv.waitForFunction(() => window.__k.s.haunt, null, { timeout: 3000 }); check(true, 'Leo comes back as a ghost and haunts the TV'); await tv.waitForTimeout(500); await shot(tv, 'tv-haunt'); }
  st = await run(s => s.k === 'over', (n, s) => (n === 'Attila' ? s.env : null));
  check(st.k === 'over', 'the case is closed'); await tv.waitForTimeout(8000); await shot(tv, 'tv-over'); await shot(phones[2], 'phone-over');
  phones.forEach((p, i) => check(p.heard.length > 20 && secrets(p, rids[i]), `${names[i]}'s phone was never sent anyone else's secrets (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 5); await phones[1].waitForSelector('[data-a=g-suspect]');
  check(true, 'play again: same people, back in the lobby');
  // stopping part way, then all eight seats
  for (let i = 0; i < 3; i++) await press(tv, 'bot');
  await press(tv, 'set:walk', 1); await press(tv, 'set:scare', 1); check(await tv.evaluate(() => window.__k.s.settings.scare === false), 'scares can be set to gentle'); await tv.waitForTimeout(300); await shot(tv, 'tv-lobby8'); await tv.click('[data-a=start]');
  check(await tv.evaluate(() => window.__k.s.order.length === 8), 'eight at the table');
  // the cards are really shuffled, so once in a while a game is solved before this: deal again
  for (let i = 0; i < 3; i++) { st = await run(s => s.k === 'over' || (s.theories >= 4 && s.k === 'ask')); if (st.k !== 'over') break; await tv.click('.lobbyctl [data-a=again]'); await tv.click('[data-a=start]'); }
  check(st.k !== 'over', `eight are still playing after ${st.theories} theories`); await tv.waitForTimeout(250); await shot(tv, 'tv-eight'); await phones[1].click('[data-t=notes]').catch(() => {}); await tap(phones[1], '[data-g="1"]'); await shot(phones[1], 'phone-grid8');
  await leave(tv, 'endask'); await tv.click('[data-a=end]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby'); check(true, 'ending a game part way asks first');

  // a phone hosts, a TV watches, and the wrong page finds the right one
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'host phone'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await press(hp, 'h:bot'); await press(hp, 'h:bot'); await hp.waitForTimeout(400); await shot(hp, 'phone-host');
  const hc = (await hp.textContent('.hcode')).trim(), w = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await w.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8786/?join=${hc}&${R}`, 'lost phone'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/mystery/'), { timeout: 8000 });
  check(true, 'a code typed on the main page finds this game');
  await hp.click('[data-a="h:start"]'); const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 40000 && n < 3) { const s = await kst(hp); n = s.theories; await play(hp, s, 'Dad'); await play(lost, s, 'Mo'); await hp.waitForTimeout(40); }
  check(n >= 3 && await w.evaluate(() => window.__k.v.theories.length) >= 2, 'a phone hosts and plays, and the watching TV follows');
  await shot(w, 'tv-watch'); check(w.heard.length > 5 && secrets(w, null), 'the watching TV is sent no secrets');
} catch (e) { console.log('FAIL', e.stack); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good');
process.exit(fails ? 1 : 0);
