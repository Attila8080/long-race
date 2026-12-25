// Mince Words end to end: the real /mince/ page in headless Chromium. A TV, four phones and two computer players go through a whole team
// game on the local relay by pressing the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo game with a TV
// watching. Every message a phone or watching TV receives is checked for the hidden words.
// Run: npm run mincee2e   (screenshots: test/shots/w-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8782);
const relay = await startRelay(8781);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8781', URL0 = 'http://localhost:8782/mince/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/w-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
/** everything, from the host's own page: the test plays with the answers in hand */
const kst = p => p.evaluate(() => { const s = window.__k.s, it = s.plan[s.at], who = r => s.players[r] && s.players[r].name, fin = {};
  for (const r in s.fins) { const f = s.fins[r]; fin[who(r)] = { ...f, w: s.finWords[f.step][f.step < 3 ? f.swaps : 0] }; }
  return { k: s.phase.k, at: s.at, by: who(s.phase.by), side: s.word && s.word.side, w: s.word && s.word.w, rows: s.word ? s.word.rows.length : 0, fin, runs: Object.fromEntries(Object.keys(s.runs).map(r => [who(r), s.runs[r]])), sides: Object.fromEntries(Object.values(s.players).map(p => [p.name, p.side])), scores: s.scores, won: s.puz && s.puz.won, shown: s.puz && s.puz.shown, words: s.plan.filter(x => x.w).map(x => x.w) }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
/** tap the letters on the phone's own keyboard, then the button */
async function spell(p, w, name) { for (const c of w) if (!await tap(p, `.mkeys [data-l=${c}]`)) return false; if (name) await shot(p, name); return tap(p, '.mkeys .go'); }
async function play(p, st, i) {
  const n = p.nick, tag = n + st.at;
  if (st.k === 'turn') {
    if (st.by === n) {
      if (await p.$('.mchoice')) { await shot(p, 'phone-choices'); await tap(p, '.mchoice'); return; }
      if (st.rows > 1) await shot(p, 'phone-rows');
      if (await p.$('.mideas button') && !p.used) { await shot(p, 'phone-whisper'); p.used = true; await tap(p, '.mideas button'); await p.waitForTimeout(50); await tap(p, '.mkeys .go'); return; }
      if (n === 'Zsofia' && !p.used && (p.waits = (p.waits || 0) + 1) < 25) return; // let Grandma whisper first
      const plan = st.rows >= 3 ? st.w : await first(p, st); if (plan) await spell(p, plan, 'phone-turn');
    } else if (st.sides[n] === st.side && p.said !== tag && !p.help) { p.said = tag; if (await p.$('.mkeys')) await spell(p, st.w, 'phone-idea'); await p.waitForTimeout(150); await shot(p, 'phone-idea-sent'); }
  } else if (st.k === 'puzzle') { if (st.shown >= 4 && i === st.at % 4) { await shot(p, 'phone-buzz'); await tap(p, '[data-a=g-buzz]'); } }
  else if (st.k === 'buzzed' && st.by === n) { const w = await p.host.evaluate(() => { const v = window.__answer(); return v; }); if (await p.$('.mchoice')) await tap(p, `[data-w=${w}]`); else await spell(p, w, 'phone-puzzle'); }
  else if (st.k === 'race' && st.runs[n] && !st.runs[n].done) { const r = st.runs[n].rows.length; if (await p.$('.mchoice')) { await tap(p, '.mchoice'); return; } const w = r >= 1 + i ? st.w : await first(p, st, r); if (w) await spell(p, w, 'phone-race'); await p.waitForTimeout(150); if (r) await shot(p, 'phone-race-rows'); }
  else if (st.k === 'final') {
    const f = st.fin[n]; if (!f) return;
    if (f.state === 'choose') { await shot(p, 'phone-gamble'); await tap(p, i % 2 ? '[data-a=g-gamble][data-on]' : '[data-a=g-gamble]:not([data-on])'); return; }
    if (f.state !== 'go') { await shot(p, 'phone-safe'); return; }
    if (await p.$('.mchoice')) { await tap(p, '.mchoice'); return; }
    if (i === 3 && f.step === 2) return; // one of them runs out of time
    if (!f.rows.length && f.step === 1) { const w = await first(p, { ...st, w: f.w }, 0); if (w) await spell(p, w); await p.waitForTimeout(120); await shot(p, 'phone-final'); return; }
    await spell(p, f.w);
  } else if (['done', 'round', 'score', 'finalshow', 'over', 'solved'].includes(st.k)) { await p.waitForTimeout(80); await shot(p, 'phone-' + st.k); }
}
/** a believable wrong guess: an everyday word with the same first letter */
const LIST = readFileSync('src/mince/words.ts', 'utf8').split('PUZZLES')[0].match(/\b[a-z]{4,7}\b/g);
async function first(p, st, r = st.rows) { const l = LIST.filter(w => w.length === st.w.length && w[0] === st.w[0] && w !== st.w); return l.length ? l[(r * 3 + st.at) % l.length] : st.w; }
const hook = p => p.evaluate(ws => { window.__answer = () => { const s = window.__k.s, z = s.plan[s.at]; return ws[z.p]; }; }, readFileSync('src/mince/words.ts', 'utf8').split('PUZZLES')[1].match(/^[`a-z]+(?=\|)/gm).map(w => w.replace('`', '')));
/** no message may hold a hidden word that its reader had not earned */
const clean = (p, words) => p.heard.every(v => { const k = v.phase.k; if (!v.word || ['done', 'raced'].includes(k) || v.word.won) return true; const flat = JSON.stringify([v.word, v.runs, v.final]); return !v.word.answer && !words.some(w => new RegExp(`"answer":"${w}"`).test(flat)) && (!v.runs || !/"w":/.test(JSON.stringify(v.runs))); });
const run = async (host, ps, until, limit = 240000, look = host) => {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st;
    if (st.k !== was) { was = st.k; if (look && !shots.has('tv-' + st.k)) { await look.waitForTimeout(st.k === 'finalshow' ? 1500 : 420); await shot(look, 'tv-' + st.k); } }
    if (look && st.k === 'turn' && st.rows === 3) await shot(look, 'tv-turn3'); if (look && st.k === 'final' && Object.values(st.fin).some(f => f.step > 1)) await shot(look, 'tv-final2'); if (look && st.k === 'race' && Object.values(st.runs).some(r => r.rows.length > 1)) await shot(look, 'tv-race2');
    await Promise.all(ps.map((p, i) => play(p, st, i))); await host.waitForTimeout(50);
  } return st;
};
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]'); await hook(tv);
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); p.host = tv; if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 3 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); phones[1].help = true; await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:size"][data-v="0"]'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  let st = await run(tv, phones, s => s.at === 3); check(st.at === 3 && st.scores.A + st.scores.B > 0, 'round one is played from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await hook(tv); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.at >= before.at && JSON.stringify(after.words) === JSON.stringify(before.words), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.mbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, s => s.k === 'over'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.scores)); await tv.waitForTimeout(1500); await shot(tv, 'tv-end'); await play(phones[2], st, 2);
  check(['stopped', 'won'].includes(st.fin.Grandma.state) && st.fin.Zsofia.state === 'time', 'the final is played out: ' + names.map(n => st.fin[n].state).join());
  phones.forEach((p, i) => check(p.heard.length > 30 && clean(p, st.words), `${names[i]}'s phone was never sent a hidden word (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.mside.on'); check(true, 'play again: same people, same sides');
}
async function alone() {
  // a phone hosts a solo game, a TV watches, and a code typed on the main page finds it
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); hp.host = hp; await hook(hp); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:teams"][data-v="4"]'); await hp.click('[data-a="h:set:size"][data-v="0"]'); for (let i = 0; i < 5; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/w-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8782/?join=${hc}&${R}`, 'Mo'); lost.host = hp; await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/mince/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(300); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  let st = await run(hp, [hp, lost], s => s.at === 3, 120000, wt); check(st.at === 3, 'a phone hosts and plays solo, and the watching TV follows'); check(wt.heard.length > 10 && clean(wt, st.words) && wt.heard.every(v => !v.you), 'the watching TV is sent no secrets'); check(clean(lost, st.words), "nor is the other player's phone");
}
// the two games run side by side
await Promise.all([team, alone].map(f => f().catch(e => { console.log('FAIL', e.stack); fails++; })));
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
