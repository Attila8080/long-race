// The Long Race end to end: the real /race/ page in headless Chromium. A TV, three phones (two of them on one team)
// and a computer team race through the local relay: rolling, powers, forks, storms, questions, challenges.
// Then the World theme, Play again, End game, and a phone hosting with a watching TV.
// Run: npm run racee2e   (screenshots: test/shots/r-*.png)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { startRelay } from './.relay.mjs';

const SHOTS = 'test/shots'; mkdirSync(SHOTS, { recursive: true });
const web = createServer((req, res) => {
  const p = join('dist', decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.m4a': 'audio/mp4' }[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8798);
const relay = await startRelay(8797);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let fails = 0; const errors = [];
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const R = 'relay=ws://localhost:8797';
const SPEED = +(process.env.SPEED || 3);
const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
try {
  const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  tv.on('pageerror', e => errors.push('tv: ' + e.message));
  await tv.goto(`http://localhost:8798/race/?tv&speed=${SPEED}&theme=xmas&${R}`);
  await tv.waitForFunction(() => window.__k && window.__k.code, null, { timeout: 8000 });
  const code = await tv.evaluate(() => window.__k.code);
  check(/^[A-Z]{4}$/.test(code), 'TV opened room ' + code);
  const names = ['Grandma', 'Leo', 'Attila'], phones = [];
  for (let i = 0; i < names.length; i++) {
    const p = await (await phoneCtx()).newPage(); p.on('pageerror', e => errors.push(names[i] + ': ' + e.message));
    if (i < 2) await p.goto(`http://localhost:8798/race/?join=${code}&${R}`);
    else { await p.goto(`http://localhost:8798/race/?play&${R}`); for (const ch of code) await p.click(`[data-a=letter][data-l="${ch}"]`); }
    await p.fill('#name', names[i]); await p.click('[data-a=join]');
    await p.waitForSelector('.hint.center'); phones.push(p);
  }
  const teamOf = () => tv.evaluate(() => Object.fromEntries(Object.values(window.__k.s.players).map(p => [p.name, p.team])));
  let teams = await teamOf();
  check(new Set(Object.values(teams)).size === 3, 'everyone starts on their own team');
  // Leo joins Grandma's team
  await phones[1].click(`[data-a=team][data-v="${teams.Grandma}"]`);
  await tv.waitForFunction(g => Object.values(window.__k.s.players).find(p => p.name === 'Leo').team === g, teams.Grandma, { timeout: 4000 });
  teams = await teamOf();
  check(teams.Leo === teams.Grandma, 'Leo joined Grandma\'s team');
  await tv.click('[data-a=bot]');
  await tv.click('[data-a=length][data-v="0"]');
  await tv.click('[data-a=time][data-v="0"]');
  await tv.waitForTimeout(600);
  await tv.screenshot({ path: SHOTS + '/r-1-tv-lobby.png' }); await phones[1].screenshot({ path: SHOTS + '/r-1-phone-lobby.png', fullPage: true });
  await tv.click('[data-a=dad]'); await tv.waitForFunction(() => window.__k.s.settings.dad === false, null, { timeout: 4000 });
  check(true, 'the TV can switch Dad off');
  await tv.click('[data-a=dad]'); await tv.waitForFunction(() => window.__k.s.settings.dad !== false, null, { timeout: 4000 });
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k !== 'lobby', null, { timeout: 5000 });
  check((await tv.evaluate(() => window.__k.s.order.length)) === 3, 'three teams race (two people, one person, one computer)');
  // keep the test short: the clock runs out after about a minute and a half
  await tv.evaluate(() => { window.__k.s.endsAt = Date.now() + 90000; window.__k.push(); });
  await tv.waitForTimeout(800); await tv.screenshot({ path: SHOTS + '/r-2-tv-intro.png' }); await phones[0].screenshot({ path: SHOTS + '/r-2-phone-intro.png', fullPage: true });
  const seen = new Set(), did = new Set(); let guard = 0;
  const shot = async (k, fn) => { if (seen.has(k)) return; seen.add(k); await fn(); };
  while (guard++ < 4000) {
    const st = await tv.evaluate(() => { const s = window.__k.s, ph = s.phase; return { k: ph.k, team: ph.team, step: ph.step, game: ph.game, canPower: ph.canPower, until: ph.until, now: Date.now(), dadAt: s.dad && s.dad.at, rolling: ph.rolling, pushes: ph.pushes, n: ph.n, qi: ph.qi }; });
    if (st.k === 'over') break;
    const mine = Object.entries(teams).filter(([, t]) => t === st.team).map(([n]) => phones[names.indexOf(n)]);
    const ph = mine[guard % Math.max(1, mine.length)];
    if (st.k === 'roll' && ph) {
      const gift = await ph.$('[data-a=gift]');
      if (gift && !did.has('gift')) { did.add('gift'); await shot('gift', () => ph.screenshot({ path: SHOTS + '/r-3-phone-roll-gifts.png', fullPage: true })); const g = await gift.getAttribute('data-g'); await gift.click().catch(() => {}); if (g === 'pick') { await ph.waitForSelector('[data-a=picked]', { timeout: 3000 }).catch(() => {}); await ph.click('[data-a=picked][data-n="4"]').catch(() => {}); } }
      else { const b = await ph.$('[data-a=roll]'); if (b) { await shot('roll', () => ph.screenshot({ path: SHOTS + '/r-3-phone-roll.png', fullPage: true })); await b.click().catch(() => {}); } }
    }
    if (st.k === 'dice' && ph && st.now > st.until) {
      const p = await ph.$('[data-a=boost]');
      if (p && !did.has('power')) { did.add('power'); await shot('power', async () => { await ph.screenshot({ path: SHOTS + '/r-4-phone-power.png', fullPage: true }); await tv.screenshot({ path: SHOTS + '/r-4-tv-dice.png' }); }); await p.click().catch(() => {}); }
      else { const g = await ph.$('[data-a=go]'); if (g) await g.click().catch(() => {}); }
    }
    if (st.k === 'choose' && ph) {
      const opts = await ph.$$('[data-a=way]');
      if (opts.length) { await shot('choose', async () => { await ph.screenshot({ path: SHOTS + '/r-5-phone-choose.png', fullPage: true }); await tv.screenshot({ path: SHOTS + '/r-5-tv-choose.png' }); }); did.add('choose'); await opts[guard % opts.length].click().catch(() => {}); }
    }
    if (st.k === 'storm' && ph && !st.rolling) {
      await shot('storm', async () => { await ph.screenshot({ path: SHOTS + '/r-6-phone-storm.png', fullPage: true }); await tv.screenshot({ path: SHOTS + '/r-6-tv-storm.png' }); });
      const b = await ph.$(st.pushes < 1 ? '[data-a=push]' : '[data-a=stop]'); if (b) { did.add('storm'); await b.click().catch(() => {}); }
    }
    // make sure a people team gets a question even if nobody lands on one in time
    if (st.k === 'roll' && !did.has('forceq') && Object.values(teams).includes(st.team) && guard > 40) { did.add('forceq'); await tv.evaluate(id => window.__k.ask(id), st.team); continue; }
    if (st.k === 'question' && st.step === 'ask' && !seen.has('q' + st.n)) {
      seen.add('q' + st.n); await tv.waitForTimeout(200);
      for (const p of mine) { const b = await p.$('[data-a=ans]'); if (b) { await shot('question', async () => { await p.screenshot({ path: SHOTS + '/r-7-phone-question.png', fullPage: true }); }); await b.click().catch(() => {}); did.add('answer'); } }
      await shot('tv-question', () => tv.screenshot({ path: SHOTS + '/r-7-tv-question.png' }));
    }
    if (st.k === 'card') await shot('card', async () => { await tv.screenshot({ path: SHOTS + '/r-8-tv-card.png' }); });
    if (st.k === 'mini' && st.step === 'play') {
      const key = 'm' + st.n + ':' + st.qi;
      if (!seen.has(key)) {
        seen.add(key);
        for (let k = 0; k < phones.length; k++) {
          const p = phones[k];
          if (st.game === 'tap') { await p.waitForSelector('[data-a=tap]', { timeout: 3000 }).catch(() => {}); for (let t = 0; t < 10 + k * 5; t++) await p.click('[data-a=tap]').catch(() => {}); }
          else { const b = await p.$(`[data-a=mq][data-n="${k % 4}"]`); if (b) await b.click().catch(() => {}); }
        }
        await shot('mini-' + st.game, async () => { await tv.waitForTimeout(400); await tv.screenshot({ path: SHOTS + `/r-9-tv-${st.game}.png` }); await phones[0].screenshot({ path: SHOTS + `/r-9-phone-${st.game}.png`, fullPage: true }); });
        did.add('mini-' + st.game);
      }
    }
    if (st.k === 'miniResult') await shot('miniResult', async () => { await tv.screenshot({ path: SHOTS + '/r-10-tv-challenge-result.png' }); });
    if (st.dadAt && st.now - st.dadAt > 900 && st.now - st.dadAt < 1800 && st.k !== 'intro') await shot('dad', async () => { await tv.screenshot({ path: SHOTS + '/r-11-tv-dad.png' }); for (let k = 0; k < 3; k++) await phones[k].screenshot({ path: SHOTS + `/r-11-phone-dad-${k}.png`, fullPage: true }); });
    await tv.waitForTimeout(50);
  }
  const fin = await tv.evaluate(() => window.__k.s);
  check(fin.phase.k === 'over', 'the race ended' + (fin.phase.byTime ? ' (by the clock)' : ' (someone got home)'));
  check(did.has('choose'), 'a phone picked a way at a fork');
  check(seen.has('tv-question') && did.has('answer'), 'a team answered a question on their phones');
  check([...did].some(d => d.startsWith('mini-')), 'a challenge was played on every phone: ' + [...did].filter(d => d.startsWith('mini')).join(', '));
  check(seen.has('dad'), "Dad's head came up");
  console.log('     also seen:', [...did].join(', '));
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: SHOTS + '/r-12-tv-over.png' }); await phones[0].screenshot({ path: SHOTS + '/r-12-phone-over.png', fullPage: true });
  check(!!(await tv.$('[data-a=menu]')) && !!(await phones[0].$('a.othergame[href^="../"]')), 'Main menu offered on the TV and phones after the race');
  await tv.click('[data-a=again]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'Play again goes back to the lobby with the same teams');
  // the World theme, and ending a race part way through after an "are you sure?"
  await tv.click('[data-a=theme][data-v="world"]'); await tv.waitForTimeout(400);
  await tv.screenshot({ path: SHOTS + '/r-13-tv-lobby-world.png' });
  await tv.click('[data-a=start]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'roll', null, { timeout: 8000 });
  await tv.waitForTimeout(500);
  await tv.screenshot({ path: SHOTS + '/r-13-tv-world.png' }); await phones[2].screenshot({ path: SHOTS + '/r-13-phone-world.png', fullPage: true });
  check((await tv.evaluate(() => window.__k.s.theme)) === 'world', 'World theme chosen');
  await tv.click('[data-a=end]'); await tv.waitForSelector('[data-a=endyes]');
  await tv.click('[data-a=endno]'); await tv.waitForTimeout(300);
  check((await tv.evaluate(() => window.__k.s.phase.k)) !== 'lobby', 'Keep playing carries on');
  await tv.click('[data-a=end]'); await tv.click('[data-a=endyes]');
  await tv.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'Yes, end it goes back to the lobby');
  // a phone hosts with no TV, and a TV shows that phone's race
  const hp = await (await phoneCtx()).newPage(); hp.on('pageerror', e => errors.push('host phone: ' + e.message));
  await hp.goto(`http://localhost:8798/race/?host&speed=${SPEED}&${R}`);
  await hp.fill('#name', 'Mo'); await hp.click('[data-a=join]');
  await hp.waitForSelector('.hcode');
  const hcode = (await hp.textContent('.hcode')).trim();
  check(/^[A-Z]{4}$/.test(hcode), 'phone host opened room ' + hcode);
  await hp.click('[data-a=h-bot]'); await hp.waitForTimeout(300);
  await hp.screenshot({ path: SHOTS + '/r-14-phonehost-lobby.png', fullPage: true });
  const w = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); w.on('pageerror', e => errors.push('watch: ' + e.message));
  await w.goto(`http://localhost:8798/race/?watch=${hcode}&${R}`);
  await w.waitForFunction(() => window.__k && window.__k.s.teams.some(t => t.bot), null, { timeout: 6000 });
  check(true, 'the watching TV sees the phone-hosted lobby');
  await hp.click('[data-a=start]');
  let rolls = 0;
  for (let k = 0; k < 500 && rolls < 3; k++) {
    for (const sel of ['[data-a=roll]', '[data-a=go]', '[data-a=way]', '[data-a=stop]', '[data-a=ans]', '[data-a=mq]', '[data-a=tap]']) { const b = await hp.$(sel); if (b) { await b.click().catch(() => {}); if (sel === '[data-a=roll]') rolls++; break; } }
    await hp.waitForTimeout(80);
  }
  check(rolls === 3, 'the host phone rolled three times');
  await w.waitForTimeout(800);
  const moved = await w.evaluate(() => window.__k.s.order.some(id => window.__k.s.teams[id].pos !== 0));
  check(moved, 'the watching TV follows the race');
  await w.screenshot({ path: SHOTS + '/r-15-watch.png' }); await hp.screenshot({ path: SHOTS + '/r-15-phonehost-game.png', fullPage: true });
  await hp.click('[data-a=end]'); await hp.click('[data-a=endyes]');
  await w.waitForFunction(() => window.__k.s.phase.k === 'lobby', null, { timeout: 4000 });
  check(true, 'the host phone ended its race after asking');
} catch (e) { console.log('FAIL', e.message); fails++; }
for (const e of errors) { console.log('page error:', e); fails++; }
await browser.close(); relay.close?.(); web.close();
console.log(fails ? fails + ' FAILED' : 'all good');
process.exit(fails ? 1 : 0);
