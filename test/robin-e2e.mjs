// Round Robin end to end: the real /robin/ page in headless Chromium. A TV, four phones and two computer players go through a whole team
// game on the local relay by pressing the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo game with a TV
// watching. Every message a phone or watching TV receives is checked for the hidden phrases.
// Run: npm run gamee2e -- robin   (screenshots: test/shots/r-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { build } from 'esbuild';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
await build({ entryPoints: ['src/robin/puzzles.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'test/.robinwords.mjs', logLevel: 'warning' });
const { PUZZLES } = await import('./.robinwords.mjs');
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8882);
const relay = await startRelay(8881);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8881', URL0 = 'http://localhost:8882/robin/', SPEED = +(process.env.SPEED || 5);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/r-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
/** everything, from the host's own page: the test plays with the answers in hand */
const kst = async p => {
  const st = await p.evaluate(() => { const s = window.__k.s, it = s.plan[s.at], who = r => s.players[r] && s.players[r].name, ph = s.phase, turn = {}; for (const r in s.players) turn[s.players[r].name] = s.players[r].side;
    return { k: ph.k, pat: ph.at, at: s.at, kind: it && it.k, p: it && it.p, round: it && it.round, w: ph.w, by: who(ph.by), byLeft: ph.by && s.players[ph.by].side, side: s.side, sides: turn, called: s.called, shown: s.shown, n: s.places.length, scores: s.scores, eggs: Object.keys(s.eggs).map(who), pot: s.pot, fins: Object.fromEntries(Object.keys(s.fins).map(r => [who(r), s.fins[r]])), plan: s.plan }; });
  st.t = st.kind ? PUZZLES[st.kind][st.p].t : ''; return st;
};
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
/** fill the gaps on the phone's own keyboard, then press the button */
async function spell(p, t, name) {
  if (await p.$('.rchoice')) { await shot(p, 'phone-choices'); return tap(p, `.rchoice[data-t="${t}"]`); }
  for (let i = 0; i < 45; i++) { const at = await p.$eval('.rboard i.cur', e => +e.dataset.i).catch(() => -1); if (at < 0) break; if (!await tap(p, `.rkeys [data-l=${t[at]}]`)) return false; if (i === 4 && name) await shot(p, name + '-half'); }
  if (name) await shot(p, name); return tap(p, '.rkeys .go');
}
async function play(p, st, i) {
  const n = p.nick, mine = st.by === n, tag = n + st.at;
  if (st.k === 'toss') { if (st.shown >= st.n * 0.5 && i === st.at % 4) { await shot(p, 'phone-buzz'); await tap(p, '[data-a=g-buzz]'); } }
  else if ((st.k === 'buzzed' || st.k === 'solve') && mine) await spell(p, st.t, 'phone-spell');
  else if (st.k === 'turn' && mine) {
    const rest = [...'TNSRHLDCMFPGWYBVK'].filter(c => st.t.includes(c) && !st.called.includes(c)); await p.waitForTimeout(80); await shot(p, 'phone-turn');
    if (await p.$('[data-a=g-crack]') && rest.length < 5) { await shot(p, 'phone-crack'); await tap(p, '[data-a=g-crack]'); return; }
    if (st.called.length > 3 && !p.vowel && await p.$('[data-a=g-vowels]:not([disabled])')) { p.vowel = true; await tap(p, '[data-a=g-vowels]'); await shot(p, 'phone-vowel'); await tap(p, '.rtiles [data-l=E]') || await tap(p, '.rtiles [data-l=A]'); return; }
    if (rest.length < 3) { await tap(p, '[data-a=g-solve]'); return; }
    if (i % 2) { const b = await (await p.$('.rwheel'))?.boundingBox(); if (!b) return; const x = b.x + b.width / 2, y = b.y + b.height / 2, r = b.width * 0.4; await p.mouse.move(x - r, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) await p.mouse.move(x - r * Math.cos(k * 0.3), y - r * Math.sin(k * 0.3)); await p.mouse.up(); check((await kst(p.host)).k !== 'turn' || (await p.waitForTimeout(200), (await kst(p.host)).k !== 'turn'), n + ' flicks the wreath with a finger'); }
    else await tap(p, '.rwheel button');
  } else if (st.k === 'letter' && mine) { const l = [...'TNSRHLDCMFPGWYBVKXJQZ'].filter(c => !st.called.includes(c)); await p.waitForTimeout(60); await shot(p, 'phone-letter'); await tap(p, `.rtiles [data-l=${st.called.length === 2 ? l.find(c => !st.t.includes(c)) || l[0] : l.find(c => st.t.includes(c)) || l[0]}]`); }
  else if (st.kind === 'long' && ['turn', 'letter'].includes(st.k) && !mine) {
    if (st.side === st.sides[n] && p.said !== st.pat && await p.$('[data-a=g-idea]')) { p.said = st.pat; await shot(p, 'phone-whisper'); await tap(p, '[data-a=g-idea]'); }
    if (i >= 2 && st.called.length > 1 && !st.eggs.includes(n) && p.egged !== tag && await tap(p, '[data-a=g-nest]')) { p.egged = tag; await p.waitForTimeout(40); await spell(p, i === 2 ? st.t : st.t.slice(0, -1) + 'Z', 'phone-egg'); await p.waitForTimeout(100); await shot(p, 'phone-egg-laid'); }
  } else if (st.k === 'pick' && st.fins[n] && !st.fins[n].picks) { for (const l of ['HDCO', 'HM', 'D', 'PGA'][i]) await tap(p, `.rtiles [data-l=${l}]`); await shot(p, 'phone-pick'); await tap(p, '[data-a=g-picked]'); }
  else if (st.k === 'final' && st.fins[n] && st.fins[n].state === 'go') { if (i === 3) { await shot(p, 'phone-final'); return; } await spell(p, st.t); await p.waitForTimeout(80); await shot(p, 'phone-safe'); }
  else if (['spin', 'hit', 'bad', 'solved', 'score', 'finalshow', 'over'].includes(st.k)) { await p.waitForTimeout(st.k === 'spin' ? 300 : 80); await shot(p, 'phone-' + st.k); }
}
/** no message may hold a phrase that its reader had not earned */
const plain = t => t.replace(/[^A-Z]/g, ''), clean = (p, st) => p.heard.every(v => {
  if (!v.board || v.board.answer || !v.board.m.includes('_') || (v.phase.k === 'wrong')) return true; const it = v.round < 0 ? st.plan[st.plan.length - 1] : st.plan[v.round * 2 + (v.board.quick ? 0 : 1)], t = PUZZLES[it.k][it.p].t, flat = JSON.stringify({ ...v, you: v.you && { ...v.you, choices: [], egg: null } });
  return (v.you && !v.you.m.includes('_')) || (!flat.includes(t) && !flat.includes(plain(t)));
});
const run = async (host, ps, until, limit = 300000, look = host) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st; const nm = st.k + (st.k === 'toss' && st.kind === 'long' ? '-dark' : st.k === 'bad' ? st.w : '');
    if (nm !== was) { was = nm; if (look && !shots.has('tv-' + nm)) { await look.waitForTimeout({ bad: 700, finalshow: 1300, solved: 900, spin: 450, hit: 500 }[st.k] || 300); await shot(look, 'tv-' + nm); } }
    if (look && st.k === 'turn' && st.called.length > 4) await shot(look, 'tv-turn2'); if (look && st.k === 'solved' && st.kind === 'long' && st.eggs.length) { await look.waitForTimeout(900); await shot(look, 'tv-eggs'); }
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(50);
  } return st;
};
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); p.host = tv; if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:size"][data-v="0"]'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.at === 2); check(st.at === 2 && st.scores.A + st.scores.B > 0, 'round one is played from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.at >= before.at && JSON.stringify(after.plan) === JSON.stringify(before.plan), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.rbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.scores)); await tv.waitForTimeout(1500); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  check(st.fins.Grandma.state === 'won' && st.fins.Grandma.prize === 150 && st.fins.Attila.prize === 300 && st.fins.Zsofia.state === 'time', 'the final is played out: ' + names.map(n => st.fins[n].state + st.fins[n].prize).join());
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p, st), `${names[i]}'s phone was never sent a hidden phrase (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.rside.on'); check(true, 'play again: same people, same sides');
}
async function alone() {
  // a phone hosts a solo game, a TV watches, and a code typed on the main page finds it
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); hp.host = hp; await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:teams"][data-v="4"]'); await hp.click('[data-a="h:set:size"][data-v="0"]'); for (let i = 0; i < 5; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/r-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8882/?join=${hc}&${R}`, 'Mo'); lost.host = hp; await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/robin/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(300); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  let solo = false; const st = await run(hp, [hp, lost], s => { if (s.k === 'turn' && !solo) { solo = true; wt.waitForTimeout(400).then(() => shot(wt, 'tv-solo')); } return s.at === 2; }, 180000, null); check(st.at === 2, 'a phone hosts and plays solo, and the watching TV follows'); check(wt.heard.length > 10 && clean(wt, st) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(lost, st), "nor is the other player's phone");
}
// the two games run side by side
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
