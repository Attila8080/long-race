// Top of the Tree end to end: the real /tree/ page in headless Chromium. A TV, four phones and two computer players go through a
// whole team game on the local relay by pressing the real buttons, a reloaded TV and phone carry on, and then a phone hosts a solo
// game with a TV watching. Every message a phone or watching TV receives is checked for secrets.
// Run: npm run gamee2e -- tree   (screenshots: test/shots/t-*.png)
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

await build({ entryPoints: ['src/tree/content.ts'], bundle: true, format: 'esm', outfile: 'test/.treelists.mjs', logLevel: 'warning' });
const { LISTS } = await import('./.treelists.mjs');
const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8764);
const relay = await startRelay(8763), exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [], shots = new Set();
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8763', URL0 = 'http://localhost:8764/tree/', SPEED = +(process.env.SPEED || 3);
const shot = async (p, n) => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${SHOTS}/t-${n}.png` }).catch(() => {}); } };
async function open(url, name, phone = true) {
  const p = await (await browser.newContext(phone ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1920, height: 1080 } })).newPage();
  p.heard = []; p.nick = name; p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('websocket', ws => ws.on('framereceived', f => { try { const m = JSON.parse(f.payload); if (m.k === 'm' && m.d.t === 'state') p.heard.push(m.d.s); } catch { /* */ } }));
  await p.goto(url); return p;
}
/** everything, from the host's own page: the test plays with the answers in hand */
const kst = p => p.evaluate(() => { const s = window.__k.s, ph = s.phase, nm = r => r && s.players[r] ? s.players[r].name : '', c = s.cl, f = s.fin, x = f || c;
  return { k: ph.k, n: c ? c.n : -1, by: nm(ph.by || (c && c.by)), who: nm(ph.who), side: c && c.side, q: x ? x.q : -1, shown: x ? Object.keys(x.shown).map(Number).concat(c && !f ? c.lost : []) : [], right: c ? Object.keys(c.shown).length : 0, risk: !!ph.risk, sides: Object.fromEntries(Object.values(s.players).map(p => [p.name, p.side])), scores: s.scores, final: !!f }; });
const tap = async (p, sel) => { const b = await p.$(sel); if (!b) return false; return b.click({ timeout: 800 }).then(() => true, () => false); };
const good = st => { const l = LISTS[st.q].items.filter((_, i) => !st.shown.includes(i)); return l.length ? l[Math.floor(Math.random() * l.length)].t : 'nothing'; }, bad = st => LISTS[st.q].wrong[Math.floor(Math.random() * 5)];
async function type(p, t, name) { if (await p.$('.tchoice[data-a=g-choose]')) { await shot(p, 'phone-choices'); return tap(p, '.tchoice[data-a=g-choose]'); } if (!await p.$('#tanswer')) return false; await p.fill('#tanswer', t, { timeout: 500 }).catch(() => {}); if (name) await shot(p, name); return p.press('#tanswer', 'Enter', { timeout: 500 }).catch(() => {}); }
/** whatever this phone is being asked to do, do it */
async function play(p, st) {
  const n = p.nick;
  switch (st.k) {
    case 'vote': if (await p.$('[data-a=g-vote]') && !await p.$('[data-a=g-vote].on')) { await shot(p, 'phone-vote'); await tap(p, '[data-a=g-vote]'); } return;
    case 'choose': if (await p.$('[data-a=g-pick]')) { await shot(p, 'phone-pick'); await tap(p, '[data-a=g-pick]'); } return;
    case 'guess': if (await p.$('[data-a=g-guess]') && !await p.$('.tnum.on')) { await tap(p, `[data-a=g-guess][data-n="${4 + Math.floor(Math.random() * 4)}"]`); await p.waitForTimeout(60); await shot(p, 'phone-guess'); } return;
    case 'climb':
      if (st.by !== n) { if (st.sides[n] !== st.side && await p.$('#tanswer') && p.early !== st.n) { p.early = st.n; await type(p, good(st)); await p.waitForTimeout(150); await shot(p, 'phone-early'); } else if (st.sides[n] === st.side) await shot(p, 'phone-mate'); return; }
      if (!p.asked && await p.$('[data-a=g-ask]')) { p.asked = true; await shot(p, 'phone-climb'); await tap(p, '[data-a=g-ask]'); return; }
      if (await p.$('.tidea')) { await shot(p, 'phone-idea'); await tap(p, '.tidea'); return; }
      if (await p.$('[data-a=g-clue]') && !p.clue) { p.clue = true; await tap(p, '[data-a=g-clue]'); await p.waitForTimeout(150); await shot(p, 'phone-clue'); return; }
      if (st.right >= 5) { await shot(p, 'phone-stop'); if (Math.random() < 0.35) { await tap(p, '[data-a=g-stop]'); return; } }
      await type(p, Math.random() < 0.8 ? good(st) : bad(st)); return;
    case 'ask': if (st.who === n) await type(p, good(st), 'phone-asked'); return;
    case 'said': if (await p.$('[data-a=g-boss]') && !run.bossed) { run.bossed = true; await shot(p, 'phone-overrule'); await tap(p, '[data-a=g-boss]'); } return;
    case 'boss': if (st.who === n) await type(p, good(st), 'phone-boss'); return;
    case 'poach': if (await p.$('#tanswer') || await p.$('.tchoice')) await type(p, Math.random() < 0.6 ? good(st) : bad(st), 'phone-poach'); return;
    case 'turn': if (st.by === n) await type(p, Math.random() < 0.8 ? good(st) : bad(st), 'phone-turn'); return;
    case 'ended': case 'score': case 'finalintro': case 'finalshow': await shot(p, 'phone-' + st.k);
  }
}
const secrets = (p, rid) => p.heard.every(v => {
  const r = v.round, flat = JSON.stringify({ ...v, you: 0 }), all = ['reveal', 'score', 'finalshow', 'over'].includes(v.phase.k);
  return !/"votes"|"ideas"|"says"|"wrong"|"offer"/.test(flat) && (v.phase.k !== 'said' || !('hit' in v.phase)) && (!r || all || r.slots.every(s => !s || s.by || s.lost)) && (!r || r.end || r.final || !Object.keys(r.guesses).length) && (rid === null ? !v.you : !v.you || v.you.rid === rid);
});
async function run(host, ps, tv, until, pre, limit = 280000) {
  const t0 = Date.now(); let st, was = '';
  while (Date.now() - t0 < limit) {
    st = await kst(host); if (until(st)) return st;
    if (tv && st.k !== was) { was = st.k; const n = pre + st.k; if (!shots.has(n)) { await tv.waitForTimeout({ judge: 750, tried: 900, thrown: 900, reveal: 1100, poached: 700, finalshow: 1500 }[st.k] || 350); if ((await kst(host)).k === st.k) await shot(tv, n); } if (st.k === 'climb' && st.right >= 5) await shot(tv, pre + 'five'); }
    await Promise.all(ps.map(p => play(p, st))); await host.waitForTimeout(60);
  }
  return st;
}
const guard = f => f().catch(e => { console.log('FAIL', e.stack); fails++; });
async function team() {
  const tv = await open(`${URL0}?tv&speed=${SPEED}&${R}`, 'tv', false); await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  await tv.waitForTimeout(900); await shot(tv, 'tv-start'); await tv.click('[data-s=how]'); await tv.waitForTimeout(100); await shot(tv, 'tv-how'); await tv.click('[data-s=back]'); await tv.click('[data-s=play]');
  const code = await tv.evaluate(() => window.__k.code), names = ['Grandma', 'Leo', 'Attila', 'Zsofia'], phones = [];
  for (const n of names) { const p = await open(`${URL0}?join=${code}&${R}`, n); if (n === 'Leo') await shot(p, 'phone-join'); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('[data-a=g-side]'); phones.push(p); }
  check(/still to pick/.test(await tv.textContent('[data-a=start]')), 'the TV waits until everyone has picked a side');
  for (let i = 0; i < 4; i++) await phones[i].click(`[data-a=g-side][data-s=${i % 2 ? 'B' : 'A'}]`);
  await phones[1].click('[data-a=g-help][data-h="1"]'); await tv.click('[data-a=bot]'); await tv.click('[data-a=bot]'); await tv.click('[data-a="set:length"][data-v="0"]'); await tv.waitForTimeout(500);
  await shot(tv, 'tv-lobby'); await shot(phones[0], 'phone-lobby'); await tv.click('[data-a=start]');
  const rids = await tv.evaluate(ns => ns.map(n => Object.values(window.__k.s.players).find(p => p.name === n).rid), names);
  let st = await run(tv, phones, tv, s => s.n === 1 && s.k === 'guess', 'tv-'); check(st.n === 1, 'the first climb is played from the phones ' + JSON.stringify(st.scores));
  const before = await kst(tv); await tv.reload(); await tv.click('[data-a=resume]'); await tv.waitForFunction(() => window.__k.code && Object.values(window.__k.s.players).every(p => p.online), null, { timeout: 15000 });
  const after = await kst(tv); check(after.n === before.n && after.q === before.q && JSON.stringify(after.scores) === JSON.stringify(before.scores), 'a reloaded TV picks the game up, and the phones come back');
  await phones[0].reload(); await phones[0].waitForSelector('.tbar'); check(true, 'a reloaded phone is back in its seat');
  st = await run(tv, phones, tv, s => s.k === 'over', 'tv-'); check(st.k === 'over', 'the game ends ' + JSON.stringify(st.scores)); await tv.waitForTimeout(4200); await shot(tv, 'tv-end'); await shot(phones[2], 'phone-end');
  phones.forEach((p, i) => check(p.heard.length > 30 && secrets(p, rids[i]), `${names[i]}'s phone was never sent a secret (${p.heard.length} messages)`));
  await tv.click('.lobbyctl [data-a=again]'); await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby' && Object.keys(window.__k.s.players).length === 6); await phones[1].waitForSelector('.tside.on'); check(true, 'play again: same people, same sides');
}
/** a phone hosts a solo game, a TV watches, and a code typed on the main page finds it */
async function solo() {
  const hp = await open(`${URL0}?host&speed=${SPEED}&${R}`, 'Dad'); await hp.fill('#name', 'Dad'); await hp.click('[data-a=join]'); await hp.waitForSelector('.hcode');
  await hp.click('[data-a="h:set:teams"][data-v="4"]'); for (let i = 0; i < 6; i++) await hp.click('[data-a="h:bot"]'); await hp.waitForTimeout(300); await hp.screenshot({ path: SHOTS + '/t-phone-host.png', fullPage: true });
  const hc = (await hp.textContent('.hcode')).trim(), wt = await open(`${URL0}?watch=${hc}&${R}`, 'watch', false); await wt.waitForFunction(() => window.__k.v);
  const lost = await open(`http://localhost:8764/?join=${hc}&${R}`, 'Mo'); await lost.fill('#name', 'Mo'); await lost.click('[data-a=join]'); await lost.waitForURL(u => String(u).includes('/tree/'), { timeout: 8000 }); check(true, 'a code typed on the main page finds this game');
  await lost.waitForSelector('[data-a=g-icon]'); await wt.waitForTimeout(400); await shot(wt, 'tv-solo-lobby'); await hp.click('[data-a="h:start"]');
  const st = await run(hp, [hp, lost], wt, s => s.n === 2, 'tv-solo-', 200000); check(st.n === 2 && await wt.evaluate(() => window.__k.v.round.n) >= 1, 'a phone hosts and plays solo, and the watching TV follows'); check(wt.heard.length > 10 && secrets(wt, null), 'the watching TV is sent no secrets');
}
await Promise.all([guard(team), guard(solo)]);
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
