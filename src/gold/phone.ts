// Fool's Gold on a player's phone: the bauble nobody else can see, who to trust, what to say out loud, and one secret choice.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { AWARDS, CALL, LEVELS, WORTH, type Move, type View } from './engine';
import { SAY } from './lines';
import { LEAD, NAME, lasts, opens } from './race';
import { COL, SCENE, urlOf, type Thing } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const img = (t: Thing) => `<img alt="" src="${urlOf(t)}">`, ball = (n: number, small: string) => `<div class="gball">${n === 0 ? img('coal') : img('bauble')}${n ? `<b>${n > 0 ? n : '?'}</b>` : ''}<small>${small}</small></div>`;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* */ } };

export class GoldPhone implements PhoneGame<View> {
  start = SCENE; private tell = -1; private at = -1; private beat = 0;
  /** the test: what has been tapped, when it opened on this screen, and what it shows just now */
  private run: number[] = []; private sent = false; private from = 0; private step = ''; private alarms: number[] = [];
  rules = `<p><b>Two baubles.</b> Everybody sees one. Only you see the other. Say what it holds, truly or not. Coal halves the pot.</p><p><b>Win the pick.</b> A quick test comes before each pot, and the quickest right answer picks a partner. Nobody picks twice in a row. If you can’t win the pick, or there are only two of you, the quickest gets ${CALL} gold.</p><p><b>Share or snatch.</b> Two people open their baubles, talk, and choose in secret. Both share: half each. One snatches: they take it all. Both snatch: nobody gets a thing.</p><p><b>Snatchers get coal.</b> It hangs on their next pot, where everybody can see it.</p><p><b>Not at the table?</b> Call what each of them will do, for ${CALL} a time, and whisper to one of them if you like.</p><p><b>The last bauble</b> is for everybody at once. One snatcher takes it all. Two or more get nothing.</p>`;
  private send(v: View, c: PhoneCtx, a: object) { c.send({ ...a, at: 'at' in v.phase ? v.phase.at : 0 }); }

  lobby(v: View, c: PhoneCtx) {
    const i = v.players.findIndex(p => p.rid === c.rid), me = v.players[i]; if (!me) return ''; const n = 4 - v.players.length;
    return `<div class="card ime"><button class="ibadge" data-a="g-icon" aria-label="Change your character">${faceImg(me.icon, COL[i], true)}</button><div><b>${esc(me.name)}</b><small>Tap the picture to change it</small></div></div><div class="card"><label class="fld">At the table</label><div class="dtown">${v.players.map((p, k) => `<span style="--c:${COL[k]}">${faceImg(p.icon, COL[k])} ${esc(p.name)}${p.bot ? ` <small>${LEVELS[p.level].toLowerCase()}</small>` : ''}</span>`).join('')}</div>${n > 0 && v.settings.fill ? `<p class="sub">Computers will fill ${n} more ${n === 1 ? 'chair' : 'chairs'}.</p>` : ''}</div>`;
  }
  busy(v: View) { if (v.phase.k === 'race') return !!v.you && !v.race!.done[v.you.me]; const y = v.you, r = v.round, k = v.phase.k; if (!y || !r) return false; const two = y.me === r.chair || y.me === r.mate; return (k === 'claim' && y.claim === -1) || (k === 'pick' && y.me === r.chair) || (k === 'choose' && two) || (k === 'talk' && !two && (!y.call[0] || !y.call[1])) || k === 'lastchoose'; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    const y = v.you, r = v.round, at = 'at' in v.phase ? v.phase.at : 0; if (y && at !== this.at && v.phase.k === 'race') { this.at = at; this.arm(v, c, at); buzz([40, 60, 40]); scrollTo(0, 0); } if (!y || !r) return; if (at !== this.at) { this.at = at; this.tell = -1; const k = v.phase.k; if (y && ((k === 'pick' && y.me === r.chair) || k === 'claim' || k === 'choose' && (y.me === r.chair || y.me === r.mate) || k === 'lastchoose' || (k === 'open' && y.me === r.mate))) buzz(k === 'choose' || k === 'lastchoose' ? [60, 90, 60] : 40); scrollTo(0, 0); }
    const z = was && was.you; if (z && y.heard.length > z.heard.length) buzz([20, 40, 20]); if (z && y.seen && !z.seen) { buzz([90, 60, 90, 60, 160]); c.render(); }
  }

  /** wake up exactly when the test opens or changes, not at the next look round */
  private arm(v: View, c: PhoneCtx, at: number) { this.run = []; this.sent = false; this.from = 0; this.step = ''; this.alarms.forEach(clearTimeout); const t = v.race!.test; this.alarms = [LEAD, LEAD + opens(t), ...t.coal.reduce((l: number[], x) => l.concat(LEAD + x[0], LEAD + x[1]), [])].map(s => window.setTimeout(() => c.render(), Math.max(0, at + s * v.sec - c.now()) + 4)); }
  /** what the test shows at this moment. coal, wait and gold are for the grab, look for the memory */
  private stage(v: View, c: PhoneCtx): string { const t = v.race!.test, s = (c.now() - (v.phase as { at: number }).at) / v.sec - LEAD; if (s < 0) return 'ready'; if (t.kind === 'grab') return s >= t.gold ? 'gold' : t.coal.some(x => s >= x[0] && s < x[1]) ? 'coal' : 'wait'; return s < t.hold ? 'look' : 'go'; }
  private test(v: View, c: PhoneCtx): { step: string; body: string } {
    const x = v.race!, t = x.test, me = v.you!.me, step = this.stage(v, c), [name, how] = NAME[t.kind], prize = x.free[me] ? 'The quickest picks a partner' : v.players.length === 2 ? `The quickest gets ${x.prize} gold` : `You can\u2019t pick this time. Be quickest for ${x.prize} gold`;
    if (step !== this.step) { this.step = step; if ((step === 'go' || step === 'gold') && !this.from) this.from = performance.now(); if (step === 'gold') buzz(40); }
    if (x.done[me] || this.sent) return { step: 'done', body: '<div class="prompt huge">Done!</div><p class="sub mid lg">Let\u2019s see who was quickest.</p>' };
    const end = (v.phase as { at: number }).at + (LEAD + lasts(t)) * v.sec, head = (s: string) => `<div class="dhead"><b>${s}</b>${step === 'go' ? `<i class="timer in" data-until="${end}" data-fmt="{s}s"></i>` : ''}</div>`, cell = (s: string) => (s === '?' || /^[0-9A-Z]*$/.test(s) ? `<i class="gdot">${s}</i>` : img(s as Thing));
    if (step === 'ready') return { step, body: `<div class="prompt huge">${name}</div><p class="sub mid lg">${how}</p><div class="gwhis gprize">${prize}</div>` };
    const grid = (cls: string, on: boolean, hide = false) => `<div class="ggrid ${t.opts.length === 4 ? 'two' : cls}">${t.opts.map((o, i) => (t.kind === 'sort' && this.run.includes(i) ? '<span></span>' : `<button ${on ? `data-a="g-run" data-n="${i}"` : 'disabled'} aria-label="${hide ? 'Place ' + (i + 1) : o || 'Bauble'}">${cell(hide ? '?' : o)}</button>`)).join('')}</div>`;
    switch (t.kind) {
      case 'grab': return { step, body: `${head(name)}<button class="ggrab ${step}" data-a="g-run" data-n="${step === 'gold' ? 1 : 0}">${step === 'wait' ? '<b>Wait…</b>' : `${img(step === 'gold' ? 'bauble' : 'coal')}<b>${step === 'gold' ? 'Tap!' : 'Not coal'}</b>`}</button>` };
      case 'where': return { step, body: step === 'look' ? `${head('Remember these')}${grid('three', false)}` : `${head(`Where was the ${t.q}?`)}${grid('three', true, true)}` };
      case 'find': return { step, body: `${head(name)}${grid('four', true)}` };
      case 'sort': return { step, body: `${head(name)}${grid('three', true)}<p class="sub mid">${t.opts.length - this.run.length} to go</p>` };
      default: return { step, body: `${head(name)}<div class="gask">${t.q}${t.kind === 'sum' ? ' = ?' : ''}</div><div class="gopts">${t.opts.map((o, i) => `<button data-a="g-run" data-n="${i}">${o}</button>`).join('')}</div>` };
    }
  }

  screen(v: View, c: PhoneCtx) {
    const y = v.you, r = v.round, k = v.phase.k; if (!y || (!r && !v.race && k !== 'intro')) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const me = v.players[y.me], at = 'at' in v.phase ? v.phase.at : 0, nm = (i: number) => esc(v.players[i].name), ready = v.ready.includes(y.me), humans = v.players.filter(p => !p.bot && p.online).length, wait = Math.max(0, humans - v.ready.length), left = `<i class="timer in" data-until="${v.until}" data-fmt="{s}s"></i>`;
    const top = `<div class="dtop">${faceImg(me.icon, COL[y.me])}<b>${esc(me.name)}</b><span>${me.pts}</span></div>`, wrap = (s: string) => top + (c.alone ? `<div class="dtight">${s}</div>` : s), head = (s: string, bad = false, clock = true) => `<div class="dhead"><b${bad ? ' class="bad"' : ''}>${s}</b>${clock ? left : ''}</div>`, go = (t: string) => (ready ? `<button class="big alt" disabled>${wait ? `Waiting for ${wait} more` : 'Here we go'}</button>` : btn('ready', t)), look = (s: string) => `<p class="sub mid lg">${s}</p>`;
    const key = [k, at, ready, v.ready.length, humans, y.claim, y.move, y.call.join(), y.tip ? 1 : 0, y.heard.join(), y.saw, y.seen, y.peek, y.said, this.tell, r ? r.in.join() : ''].join('|'), out = (s: string, more = '') => ({ key: key + more, body: wrap(s) });
    if (k === 'intro') return out(`<div class="prompt huge">Share, or snatch?</div>${([['bauble', 'You have two baubles. Lie about the hidden one if you like'], ['heart', 'Both share: half each'], ['claw', 'One snatches: they take it all'], ['coal', 'Snatchers bring coal next time']] as [Thing, string][]).map(([t, s]) => `<div class="dhow">${img(t)}<span>${s}</span></div>`).join('')}${go('Ready')}`);
    if (k === 'race') { const q = this.test(v, c); return out(q.body, '|' + q.step + this.run.length); }
    if (k === 'raced') {
      const x = v.race!, ms = x.ms[y.me], took = ms > 0 ? `${(ms / 1000).toFixed(2)} seconds` : ms < 0 ? 'Not this time' : 'Too slow', gold = x.best === y.me && !x.free[y.me], duo = v.players.length === 2, pick = x.won === y.me && !duo;
      return out(`<div class="prompt huge${pick || gold ? ' good' : ''}">${pick ? 'You pick!' : gold ? `+${x.prize} gold` : duo ? (x.best < 0 ? 'Nobody got it' : `${nm(x.best)} was quickest`) : `${nm(x.won)} picks`}</div><div class="dbig award">${took}${pick && x.lucky ? '<small>Nobody got it, and you have picked least</small>' : gold && !duo ? `<small>Quickest of all. ${nm(x.won)} picks</small>` : ''}</div>`);
    }
    const two = r!.chair === y.me || r!.mate === y.me, o = r!.chair === y.me ? r!.mate : r!.chair, rec = (i: number) => { const p = v.players[i]; return `<span class="grec">${img('heart')}${p.shared}${img('claw')}${p.snatched}${p.lies ? `<em>Lies ${p.lies}</em>` : ''}</span>`; };
    const mine = r!.open.length ? `<div class="gmine">${ball(r!.open[y.me], 'Everybody sees')}${ball(y.hid, me.coal ? 'Everybody sees' : 'Only you see')}</div>` : '', moves = (big: boolean) => `<div class="gtwo">${(['share', 'snatch'] as Move[]).map(m => btn('move', `${img(m === 'share' ? 'heart' : 'claw')}${m === 'share' ? 'Share' : 'Snatch'}`, `gmove ${m}${y.move === m ? ' on' : ''}${big ? ' tall' : ''}`, `data-m="${m}" aria-pressed="${y.move === m}"`)).join('')}</div>`;
    const talk = (last: boolean) => `<div class="gsay">${(Object.keys(SAY) as (keyof typeof SAY)[]).map(s => btn('say', SAY[s][1], y.said === s ? 'on' : '', `data-s="${s}"`)).join('')}</div><p class="sub mid">${last ? 'Say it out loud too' : 'These go up on the screen. Say it out loud too'}</p>`;
    switch (k) {
      case 'claim':
        if (r!.chair === y.me) return out(`${head('You pick next')}${mine}${look(me.coal ? 'You snatched, so you have coal.' : 'Listen to their stories. Then pick one of them.')}`);
        if (me.coal) return out(`${head('Coal for you')}${mine}${look('You snatched last time, and everybody can see it. Talk your way out of that.')}`);
        return out(`${head('What will you say it is?')}${mine}<div class="gsay five">${WORTH.map(n => btn('claim', n ? String(n) : 'Coal', y.claim === n ? 'on' : '', `data-n="${n}"`)).join('')}${btn('claim', 'Not saying', y.claim === -2 ? 'on' : '', 'data-n="-2"')}</div><p class="sub mid">${y.claim === -1 ? 'It doesn\'t have to be true' : y.claim === y.hid ? 'How honest' : y.claim >= 0 ? 'A lie. Straight face, please' : 'That will make them wonder'}</p>`);
      case 'pick':
        if (r!.chair !== y.me) return out(`<div class="prompt huge">${nm(r!.chair)} is choosing</div>${mine}${look('Do you want to be picked? Say something.')}`);
        return out(`${head('Who do you trust?')}<div class="gwho">${v.players.map((p, i) => (i === y.me ? '' : btn('pick', `${faceImg(p.icon, COL[i])}<b>${esc(p.name)}</b><span>${r!.open[i]} + ${p.coal ? 'coal' : r!.claim[i] === -2 ? 'a secret' : r!.claim[i] === 0 ? '“coal”' : `“${r!.claim[i]}”`}</span>${rec(i)}`, '', `data-n="${i}"`))).join('')}</div>`);
      case 'open': return out(`<div class="prompt huge">${two ? `You and ${nm(o)}` : `${nm(r!.chair)} and ${nm(r!.mate)}`}</div>${two ? mine : ''}${look(two ? 'Your baubles are being opened.' : 'You call it next. Watch their faces.')}`);
      case 'talk': case 'choose': {
        const heard = y.heard.map(m => `<div class="gwhis">🤫 Somebody whispers: <b>${nm(o)} will ${m}</b></div>`).join('');
        if (two && k === 'talk') return out(`${head(`Talk to ${nm(o)}`)}<div class="gpot">${r!.pot}<small>in the pot</small></div>${heard}${talk(false)}${ready ? '<button class="big alt" disabled>Ready to choose</button>' : btn('ready', 'Ready to choose', 'big alt')}`);
        if (two) { const has = r!.in[o]; return out(`${head(y.move ? 'Tap to change it' : 'Hide your screen')}${y.seen ? `<div class="gwhis bad">👁️ <b>${nm(o)} has just seen your choice.</b> Change it?</div>` : ''}${y.saw ? `<div class="gwhis">👁️ When you looked, ${nm(o)} had: <b>${y.saw}</b></div>` : ''}${y.seen || y.saw ? '' : heard}${moves(!c.alone)}${y.peek && !y.saw ? `<button class="big alt" data-a="g-peek" ${has ? '' : 'disabled'}>👁️ Take a look<small>${has ? `Once a game. ${nm(o)} will be told` : `${nm(o)} hasn't chosen yet`}</small></button>` : ''}`); }
        const called = !!y.call[0] && !!y.call[1], rows = [r!.chair, r!.mate].map((i, w) => `<div class="gcall"><div>${faceImg(v.players[i].icon, COL[i])}<b>${nm(i)}</b>${rec(i)}</div><div class="gtwo">${(['share', 'snatch'] as Move[]).map(m => btn('call', `${img(m === 'share' ? 'heart' : 'claw')}${m === 'share' ? 'Share' : 'Snatch'}`, `gmove ${m}${y.call[w] === m ? ' on' : ''}`, `data-w="${w}" data-m="${m}"`)).join('')}</div></div>`).join('');
        let whis = ''; if (y.tip) whis = `<p class="sub mid">You whispered to ${nm(y.tip.to)}.</p>`; else if (k === 'talk' && called) { if (this.tell < 0) whis = `<div class="gtwo">${[r!.chair, r!.mate].map(i => btn('tell', `🤫 Whisper to ${nm(i)}`, 'big alt', `data-n="${i}"`)).join('')}</div>`; else { const ab = this.tell === r!.chair ? r!.mate : r!.chair; whis = `<p class="sub mid">Tell ${nm(this.tell)}: ${nm(ab)} will…</p><div class="gtwo">${btn('tip', 'Share', 'big alt', 'data-m="share"')}${btn('tip', 'Snatch', 'big alt', 'data-m="snatch"')}</div>`; } }
        return out(`${head('What will they do?')}${rows}${whis || `<p class="sub mid">${CALL} for each one you get right</p>`}`);
      }
      case 'reveal': return out(`<div class="prompt huge">${two ? 'No going back' : 'Here it comes'}</div><div class="gone">${img('bauble')}</div>${look('Eyes up.')}`);
      case 'settle': {
        const m = r!.move, sn = m[y.me] === 'snatch', os = two && m[o] === 'snatch', hit = [m[r!.chair], m[r!.mate]].filter((x, w) => x === y.call[w]).length, t = !two ? (hit === 2 ? 'You saw it coming' : hit ? 'Half right' : y.call[0] || y.call[1] ? 'They fooled you' : 'No calls') : sn ? (os ? 'Two snatchers' : 'All yours') : os ? 'You were robbed' : 'You both shared';
        return out(`<div class="prompt huge${two && ((os && !sn) || (sn && os)) ? ' bad' : ' good'}">${t}</div><div class="dbig">${me.got ? '+' + me.got : 'Nothing'}<small>${me.pts} in all</small></div>${two && sn ? '<div class="gwhis">You will bring <b>coal</b> next time.</div>' : ''}${go(v.n + 1 >= v.total ? 'The last bauble' : 'Next')}`);
      }
      case 'lastintro': return out(`<div class="prompt huge">The last bauble</div><div class="gpot">${r!.pot}</div>${look('Everybody plays this one.')}`);
      case 'lasttalk': return out(`${head('What will you tell them?')}<div class="gpot">${r!.pot}</div>${talk(true)}<div class="dhow">${img('claw')}<span>One snatcher takes it all. Two or more get nothing</span></div>${ready ? '<button class="big alt" disabled>Ready to choose</button>' : btn('ready', 'Ready to choose', 'big alt')}`);
      case 'lastchoose': return out(`${head(y.move ? 'Tap to change it' : 'Hide your screen')}${moves(!c.alone)}<p class="sub mid">One snatcher takes it all. Two or more get nothing</p>`);
      case 'lastreveal': return out(`<div class="prompt huge">Too late now</div><div class="gone">${img('bauble')}</div>${look('Eyes up.')}`);
    }
    const a = AWARDS[me.award], l = v.players.map((p, i) => ({ p, i })).sort((x, z) => z.p.pts - x.p.pts), won = l[0].p.pts === me.pts; return { key, body: `${top}<div class="prompt huge">${won ? (l.length > 1 && l[1].p.pts === me.pts ? 'A dead heat!' : 'You win!') : `${esc(l[0].p.name)} wins`}</div>${a ? `<div class="dbig award">${a.name}<small>${a.of}</small></div>` : ''}<div class="llist">${l.map(({ p, i }) => `<div class="${i === y.me ? 'me' : ''}">${faceImg(p.icon, COL[i])}<b>${esc(p.name)}</b><span>${p.pts}</span></div>`).join('')}</div>` };
  }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx) {
    const n = Number(b.dataset.n), m = b.dataset.m; switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); break; case 'g-ready': this.send(v, c, { k: 'ready' }); break; case 'g-claim': this.send(v, c, { k: 'claim', n }); break; case 'g-run': {
        if (this.sent || !v.race) break; const t = v.race.test, gap = this.from ? performance.now() - this.from : 0, go = (l: number[]) => { this.sent = true; buzz(30); this.send(v, c, { k: 'race', a: l, ms: gap }); };
        if (t.kind !== 'sort') { go([n]); return true; } this.run.push(n); const left = t.opts.map(Number).filter((_, i) => !this.run.includes(i)), wrong = left.some(x => x < Number(t.opts[n])); if (wrong || !left.length) go(this.run); else buzz(15); return true;
      }
      case 'g-pick': this.send(v, c, { k: 'pick', p: n }); break; case 'g-say': this.send(v, c, { k: 'say', s: b.dataset.s }); break;
      case 'g-call': this.send(v, c, { k: 'call', w: Number(b.dataset.w), m }); break; case 'g-tell': this.tell = n; return true; case 'g-tip': this.send(v, c, { k: 'tip', to: this.tell, m }); this.tell = -1; break; case 'g-move': buzz(30); this.send(v, c, { k: 'move', m }); break; case 'g-peek': this.send(v, c, { k: 'peek' }); break;
    } return false;
  }
  constructor() { if (typeof setInterval !== 'undefined' && typeof document !== 'undefined') setInterval(() => this.pulse(), 250); }
  /** a heart in your hand while you choose */
  private pulse() { const el = document.querySelector('.gmove.tall'); if (!el || document.hidden) return; if (++this.beat % 4 === 0) buzz([18, 110, 12]); }
}
