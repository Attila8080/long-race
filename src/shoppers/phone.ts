// Window Shoppers on a player's phone: a till to type prices on, and one thing to do at a time. Everything needed to play is on
// the phone too (what is for sale, and how it came out), because some rooms have no TV.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { ABOUT, COLS, HILO, POTS, RUNGS, wheelSum, type GameId, type PubItem, type PubPlayer, type View } from './engine';
import { money, photoUrl, pounds } from './items';
import { colour } from './tv';
import { sounds, landAt } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
/** a photo of the thing, or its emoji if the photo won't load. Decoded at once, so that typing a price doesn't make it blink */
const pic = (x: PubItem) => `<i><img src="${photoUrl(x.f)}" alt="" decoding="sync" onerror="this.parentNode.textContent='${x.e}'"></i>`;
const pence = (n: number) => (n === 100 ? '£1' : n + 'p');

export class ShoppersPhone implements PhoneGame<View> {
  start = SCENE; keys = ''; edit = false; list: number[] = []; ctx: PhoneCtx | null = null; at = 0;
  rules = `<p><b>Bid.</b> Something real appears in the window. Type what you think it costs. Closest without going over wins.</p><p><b>Play.</b> The winner picks a game and scores double. Everyone plays it at once.</p>
    <p><b>Spin.</b> The big wheel: as near £1 as you dare.</p><p><b>Finish.</b> Two grand windows full of prizes. Bid on the first, or pass and take the second.</p><p>All the prices are real UK ones, and the game says where each came from. The photos show the kind of thing, not always the exact one. <a href="credits.html" target="_blank" rel="noopener">Who took them</a></p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="wsides">${v.sides.map((s, i) => btn('side', s.name, 'wside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="wme"><button class="wbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="wwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="wwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="wwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to guess?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Type prices</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; if (was) sounds(v, was, c.rid);
    const at = 'at' in v.phase ? v.phase.at : 0, y = v.you; if (at !== this.at) { this.at = at; this.keys = ''; this.edit = false; this.list = y ? y.order.slice() : []; const p = v.phase.k; if ((['bid', 'play', 'aim', 'stick', 'win1', 'fbid'].includes(p) && was) || (p === 'doors' && v.round!.picker === c.rid)) { scrollTo(0, 0); try { navigator.vibrate?.(120); } catch { /* */ } } }
  }

  // ---------- pieces ----------
  screen(v: View, c: PhoneCtx) {
    this.ctx = c; const me = v.players.find(p => p.rid === c.rid); if (!me) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const side = v.sides.find(s => s.id === me.side), landed = 'at' in v.phase && c.now() - v.phase.at > landAt(v);
    const bar = `<div class="wbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? side.name : 'Solo'}</small></div><span><b>${me.pts}</b><small>points</small></span></div>`;
    return { key: [v.v, this.keys, this.edit, this.list.join(), landed].join('|'), body: bar + this.main(v, me, landed) };
  }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return !p ? 'nobody' : this.ctx && r === this.ctx.rid ? 'you' : esc(p.name); }
  names(v: View, l: string[]) { const t = l.map(r => this.nm(v, r)).join(' and '); return t.slice(0, 1).toUpperCase() + t.slice(1); }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  item(x: PubItem, small = false) { return `<div class="witem${small ? ' sm' : ''}">${pic(x)}<div><b>${esc(x.n)}</b><small>${esc(x.d)}</small>${x.p ? `<span class="wtag">${money(x.p)}</span>` : ''}</div></div>`; }
  /** the till. pennies: little things are typed as on a real till, so 315 is £3.15 */
  pad(v: View, label: string, pennies: boolean) {
    const y = v.you!, shown = this.keys ? (pennies ? `£${(+this.keys / 100).toFixed(2)}` : money(+this.keys * 100)) : pennies ? '£0.00' : '£0', note = y.note ? `<p class="wnote">${esc(y.note)}</p>` : '';
    if (y.choices.length) return `${note}<div class="wchoices">${y.choices.map(p => btn('choose', pennies ? '£' + (p / 100).toFixed(2) : money(p), 'wchoice', `data-p="${p}"`)).join('')}</div>`;
    return `${note}<div class="wtill"><output>${shown}</output>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => btn('key', String(n), 'wkey', `data-n="${n}"`)).join('')}${btn('del', '⌫', 'wkey dim', 'aria-label="Delete"')}${btn('key', '0', 'wkey', 'data-n="0"')}${btn('key', '00', 'wkey', 'data-n="00"')}</div>${pennies ? '<p class="sub">Type 315 for £3.15</p>' : ''}${btn('ok', label, 'big', +this.keys ? '' : 'disabled')}`;
  }
  mine(v: View, p: number, what = 'Your bid') { return `<div class="wbig">${money(p)}<small>${what}. Nobody else can see it.</small></div>${btn('edit', 'Change it', 'wlink')}`; }
  mates(v: View) { const l = v.you!.mates; return l.length ? `<div class="card"><label class="fld">Your side's bids. Spread out!</label><div class="wmates">${l.map(m => `<span>${esc(m.name)} <b>${money(m.bid)}</b></span>`).join('')}</div></div>` : ''; }
  pay(n: number, what: string) { return n ? `<div class="wpay">+${n}<small>${what}</small></div>` : `<p class="sub lg">${what}</p>`; }
  wait(big: string, small = '') { return `<div class="prompt huge">${big}</div>${small ? `<p class="sub lg">${small}</p>` : ''}`; }

  // ---------- screens ----------
  main(v: View, me: PubPlayer, landed: boolean): string {
    const y = v.you, r = v.round, ph = v.phase, w = v.wheel, f = v.fin, id = me.rid; if (!y) return '';
    switch (ph.k) {
      case 'intro': { const s = v.sides.find(x => x.id === me.side); return this.wait(s ? `You're shopping for ${s.name}` : 'Everyone for themselves', 'Guess the prices. Get close, but never go over.'); }
      case 'bid': return `${this.item(r!.item)}${y.bid && !this.edit ? this.mine(v, y.bid) : `<div class="prompt">${r!.cap ? `Everybody was too high. Go lower than ${money(r!.cap)}` : 'What does it cost?'}</div>${this.pad(v, 'Bid', false)}`}${this.mates(v)}${this.clock(v)}`;
      case 'bids': {
        const b = r!.bids![id]; if (!landed) return `${this.item({ ...r!.item, p: undefined })}${this.wait(b ? money(b) : 'No bid', 'And the price is…')}`;
        if (r!.item.p === undefined) return `${this.item(r!.item)}${this.wait("Everybody's too high!", 'Bid again in a moment.')}`;
        const won = r!.winners.includes(id), over = b > pounds(r!.item.p); return `${this.item(r!.item)}<p class="sub">${esc(r!.item.src || '')}</p>${this.wait(won ? (r!.over ? 'Nearest of a bad lot!' : r!.got[id] >= 200 ? 'Spot on!' : 'You win it!') : r!.winners.length ? `${this.names(v, r!.winners)} ${r!.winners.length > 1 ? 'win' : 'wins'} it` : 'Nobody bid')}${this.pay(r!.got[id] || 0, r!.got[id] ? `for bidding ${money(b)}` : !b ? 'No bid from you.' : over ? `${money(b)} was too high.` : `You bid ${money(b)}.`)}`;
      }
      case 'doors': return r!.picker === id ? `<div class="prompt huge">Your pick!</div><p class="sub lg">Everyone plays, and you score double.</p>${r!.doors.map(g => `<button class="wdoor" data-a="g-door" data-g="${g}"><i>${ABOUT[g].icon}</i><b>${ABOUT[g].name}</b><small>${ABOUT[g].line}</small></button>`).join('')}${this.clock(v)}` : this.wait(`${this.names(v, [r!.picker])} is picking a game`, `It's ${r!.doors.map(g => ABOUT[g].name).join(' or ')}.`);
      case 'gintro': { const a = ABOUT[r!.game as GameId]; return `<div class="wicon">${a.icon}</div>${this.wait(a.name, a.line)}${r!.picker === id ? '<div class="wtwice">You score double</div>' : ''}`; }
      case 'play': return this.play(v, id);
      case 'show': return landed ? this.shown(v, id) : this.wait('Pencils down', 'Here come the prices…');
      case 'aim': return `<div class="prompt">${r!.balls![id]} ${r!.balls![id] === 1 ? 'snowball' : 'snowballs'}. Where will you drop ${r!.balls![id] === 1 ? 'it' : 'them'}?</div><div class="wcols">${Array.from({ length: COLS }, (_, i) => btn('aim', String(i + 1), 'wcol' + (y.aim === i ? ' on' : ''), `data-c="${i}"`)).join('')}</div><div class="wpots">${POTS.map(n => `<span>${n}</span>`).join('')}</div><p class="sub lg">They bounce a bit on the way down.</p>${this.clock(v)}`;
      case 'drop': return landed ? `${this.pay(r!.got[id] || 0, r!.picker === id ? 'from your snowballs, doubled' : 'from your snowballs')}<div class="wpots big">${r!.paths![id].map(p => `<span>${POTS[p[p.length - 1] / 2]}</span>`).join('')}</div>` : this.wait('Look out below!', `${r!.balls![id]} of those are yours.`);
      case 'score': { const l = v.players.slice().sort((a, b) => b.pts - a.pts); return `<div class="prompt huge">So far</div>${this.table(v, l)}`; }
      case 'wheelintro': return `<div class="wicon">🎡</div>${this.wait('The big wheel', 'As near £1 as you can, in one spin or two. Over £1 and you are out.')}`;
      case 'spin': return this.wait('Round she goes…');
      case 'stick': { const n = w!.one[id]; if (n === 100) return `<div class="wwheel">£1</div>${this.wait('Straight to a pound!', 'Sit back and enjoy it.')}`; return `<div class="wwheel">${pence(n)}</div><div class="prompt">Stick, or spin again?</div><p class="sub lg">A second spin is added on. ${n >= 5 ? `More than ${pence(100 - n)} and you are out.` : ''}</p><div class="row2">${btn('stick', 'Stick', 'big' + (y.stick === true ? ' on' : ''), 'data-on="1"')}${btn('stick', 'Spin again', 'big' + (y.stick === false ? ' on' : ''), 'data-on=""')}</div>${this.clock(v)}`; }
      case 'respin': return id in w!.two ? this.wait('Round again…', `You had ${pence(w!.one[id])}.`) : `<div class="wwheel">${pence(w!.one[id])}</div>${this.wait('You stuck', 'Now watch the brave ones.')}`;
      case 'wheelshow': { const n = wheelSum(w!, id); return `<div class="wwheel${n > 100 ? ' bust' : ''}">${pence(n)}</div>${w!.best.includes(id) ? this.wait('You win the wheel!', 'A secret tip is coming your way.') : this.wait(n > 100 ? 'Too much!' : 'Not bad')}${this.pay(w!.got[id] || 0, n > 100 ? 'Nothing this time.' : 'from the wheel')}`; }
      case 'finalintro': return `<div class="wicon">🎁</div>${this.wait('The grand windows', 'Three prizes, one price for the lot. Closest without going over, and there are big points in it.')}`;
      case 'win1': return `<div class="prompt">${esc(f!.windows[0].name)}</div>${f!.windows[0].items.map(x => this.item(x, true)).join('')}<div class="prompt">Bid on this one, or pass?</div><p class="sub">Pass and you must bid on the next window, whatever is in it. Nobody sees what you choose yet.</p><div class="row2">${btn('pick', 'Bid on it', 'big' + (y.pick === 'bid' ? ' on' : ''), 'data-w="bid"')}${btn('pick', 'Pass', 'big' + (y.pick === 'pass' ? ' on' : ''), 'data-w="pass"')}</div>${this.clock(v)}`;
      case 'win2': { const x = f!.windows[1]; return f!.on![id] ? `<div class="prompt">You passed, so yours is<br><b class="wgold">${esc(x.name)}</b></div>${x.items.map(z => this.item(z, true)).join('')}` : this.wait('The other window', 'This is what you turned down. Get your bid ready.'); }
      case 'fbid': { const x = f!.windows[f!.on![id]]; return `<div class="prompt">${esc(x.name)}</div><div class="wtrio">${x.items.map(z => this.item(z, true)).join('')}</div>${y.tip ? `<div class="wtwice">Your secret tip: ${esc(y.tip.n)}, ${money(y.tip.p)}</div>` : ''}${y.bid && !this.edit ? this.mine(v, y.bid) : `<div class="prompt">What do all three cost together?</div>${this.pad(v, 'Bid', false)}`}${this.mates(v)}${this.clock(v)}`; }
      case 'fshow': { const x = f!.windows[f!.on![id]], b = f!.bids![id]; if (!landed) return this.wait(b ? money(b) : 'No bid', 'And the price is…'); const t = pounds(x.total!), over = b > t; return `<div class="prompt">${esc(x.name)}: <b class="wgold">${money(t)}</b></div>${this.wait(!b ? 'No bid from you' : over ? `${money(b)} was too high` : f!.near[id] ? 'Nearly spot on!' : f!.best.includes(id) ? 'You were closest!' : `You bid ${money(b)}`)}${this.pay(f!.got[id] || 0, f!.got[id] ? 'from the grand windows' : 'Nothing from this one.')}${x.items.map(z => this.item(z, true)).join('')}`; }
      case 'over': { const l = v.players.slice().sort((a, b) => b.pts - a.pts), star = me.pts === l[0].pts, top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); return `${this.wait(v.solo ? (star ? 'You win!' : `${this.names(v, [l[0].rid])} wins`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, star ? 'You are the sharpest shopper on the street.' : '')}${v.sides.length ? `<p class="sub lg">${v.sides.map(s => `${s.name} ${s.score}`).join(', ')}</p>` : ''}${this.table(v, l)}`; }
    }
    return '';
  }
  table(v: View, l: PubPlayer[]) { return `<div class="card wtable">${l.map((p, i) => `<div class="${this.ctx && p.rid === this.ctx.rid ? 'me' : ''}"><em>${i + 1}</em><i>${faceImg(p.icon, colour(v, p))}</i><b>${esc(p.name)}</b><span>${p.pts}</span></div>`).join('')}</div>`; }

  play(v: View, id: string): string {
    const r = v.round!, y = v.you!, x = r.items[r.step] || r.items[0], done = v.done.includes(id);
    switch (r.game) {
      case 'ladder': { const l = r.ladder[id]; if (l.fell) return this.wait("You're in the snow", 'Brush yourself down and cheer for the others.'); return `${this.item(x)}<div class="wrungs"><i style="width:${(100 * l.pos) / RUNGS}%"></i><b>${l.pos} of ${RUNGS} rungs</b></div>${y.guess && !this.edit ? this.mine(v, y.guess, 'Your guess') : this.pad(v, "That's my guess", true)}${this.clock(v)}`; }
      case 'hilo': {
        const low = y.hist.filter(h => h.r === 'up').map(h => h.p), high = y.hist.filter(h => h.r === 'down').map(h => h.p), last = y.hist[y.hist.length - 1], a = Math.max(HILO[0] * 100, ...low), b = Math.min(HILO[1] * 100, ...high), me = v.players.find(p => p.rid === id)!;
        if (done) return `${this.item(x)}${this.wait('Got it!', `${money(last.p)}. Keep it to yourself.`)}`;
        const l = me.help ? [0.2, 0.4, 0.6, 0.8].map(q => Math.round((a + (b - a) * q) / 100) * 100).filter((p, i, m) => m.indexOf(p) === i) : [];
        return `${this.item(x)}<div class="whint ${last ? last.r : ''}">${!last ? 'Between £100 and £1,000' : `${money(last.p)}? ${last.r === 'up' ? '▲ Higher!' : '▼ Lower!'}`}<small>${last ? `More than ${money(a)}, less than ${money(b)}` : 'Keep guessing until you hit it'}</small></div>${l.length ? `<div class="wchoices">${l.map(p => btn('choose', money(p), 'wchoice', `data-p="${p}"`)).join('')}</div>` : this.pad(v, 'Guess', false)}${this.clock(v)}`;
      }
      case 'line': return `<div class="prompt">${done ? 'Locked in' : 'Tap them, cheapest first'}</div>${r.items.map((z, i) => { const at = this.list.indexOf(i); return `<button class="wpick${at >= 0 ? ' on' : ''}" data-a="g-tap" data-i="${i}" ${done ? 'disabled' : ''}>${pic(z)}<div><b>${esc(z.n)}</b><small>${esc(z.d)}</small></div><em>${at >= 0 ? at + 1 : ''}</em></button>`; }).join('')}${done ? '' : btn('lock', 'Lock it in', 'big', this.list.length === 4 ? '' : 'disabled')}${this.clock(v)}`;
      case 'snow': return `<div class="prompt">These tags are wrong. Is the real price higher or lower?</div>${r.items.map((z, i) => `<div class="wcall">${pic(z)}<div><b>${esc(z.n)}</b><small>${esc(z.d)}</small></div><span class="wtag no">${money(r.tags[i])}</span><div class="row2">${btn('call', '▲ Higher', 'wud' + (y.calls[i] === 'up' ? ' on' : ''), `data-i="${i}" data-w="up"`)}${btn('call', '▼ Lower', 'wud' + (y.calls[i] === 'down' ? ' on' : ''), `data-i="${i}" data-w="down"`)}</div></div>`).join('')}${this.clock(v)}`;
      case 'stock': return `<div class="prompt">${done ? 'Stocking hung' : `Fill it as near ${money(r.limit)} as you dare`}</div><p class="sub">Over the limit scores nothing.</p><div class="wshelf">${r.items.map((z, i) => `<button class="${this.list.includes(i) ? 'on' : ''}" data-a="g-tap" data-i="${i}" ${done ? 'disabled' : ''}>${pic(z)}<b>${esc(z.n)}</b><small>${esc(z.d)}</small></button>`).join('')}</div>${done ? '' : btn('lock', this.list.length ? `Hang it up with ${this.list.length} in it` : 'Tap things to put them in', 'big', this.list.length ? '' : 'disabled')}${this.clock(v)}`;
    }
    return '';
  }
  shown(v: View, id: string): string {
    const r = v.round!, got = r.got[id] || 0, two = r.picker === id && got ? ', doubled' : '';
    switch (r.game) {
      case 'ladder': { const l = r.ladder[id], x = r.items[r.step]; return `${this.item(x)}${l.out ? this.wait('Still in the snow') : this.wait(l.fell ? 'Down you go!' : l.add ? `Up ${l.add} ${l.add === 1 ? 'rung' : 'rungs'}` : 'Spot on!', `${l.guess ? `You said ${money(l.guess)}. ` : 'No guess costs you a dozen. '}${l.fell ? '' : `You're on rung ${l.pos} of ${RUNGS}.`}`)}${got ? this.pay(got, 'for the climb' + two) : ''}`; }
      case 'hilo': { const z = r.tries![id]; return `${this.item(r.items[0])}<p class="sub">${esc(r.items[0].src || '')}</p>${this.wait(z.hit ? 'You got it!' : 'Out of time')}${this.pay(got, got ? (z.hit ? 'the sooner the better' : 'for getting close') + two : 'Nothing this time.')}`; }
      case 'line': { const o = r.items.map((_, i) => i).sort((a, b) => r.items[a].p! - r.items[b].p!), mine = (r.order || {})[id] || [], n = mine.filter((x, i) => x === o[i]).length; return `${this.wait(n === 4 ? 'All four!' : `${n} in the right place`)}${this.pay(got, got ? 'for your line-up' + two : 'Nothing this time.')}${o.map(i => this.item(r.items[i], true)).join('')}`; }
      case 'snow': return `${this.wait(`${r.balls![id]} ${r.balls![id] === 1 ? 'snowball' : 'snowballs'} to drop`, `${r.balls![id] - 1} of 4 right, and one for luck.`)}${r.items.map(x => this.item(x, true)).join('')}`;
      case 'stock': { const l = (r.order || {})[id] || [], n = l.reduce((m, i) => m + r.items[i].p!, 0); return `${this.wait(n > r.limit ? 'Overfilled!' : money(n), `The limit was ${money(r.limit)}${n > r.limit ? `, and yours came to ${money(n)}` : ''}.`)}${this.pay(got, got ? 'for your stocking' + two : 'Nothing this time.')}${l.map(i => this.item(r.items[i], true)).join('')}`; }
    }
    return '';
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c; const small = v.phase.k === 'play' && v.round!.game === 'ladder';
    const say = (p: number) => { c.send({ k: 'bid', p }); this.keys = ''; this.edit = false; };
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-key': { const n = (this.keys + d.n).replace(/^0+/, ''); if (n.length <= (small ? 4 : v.phase.k === 'fbid' ? 5 : 4)) this.keys = n; return true; }
      case 'g-del': this.keys = this.keys.slice(0, -1); return true;
      case 'g-ok': if (+this.keys) say(small ? +this.keys : +this.keys * 100); return true;
      case 'g-choose': say(+d.p!); return true;
      case 'g-edit': this.edit = true; return true;
      case 'g-door': c.send({ k: 'door', g: d.g }); return false;
      case 'g-tap': { const i = +d.i!; this.list = this.list.includes(i) ? this.list.filter(x => x !== i) : this.list.concat(i); c.send({ k: 'order', l: this.list }); return true; }
      case 'g-lock': c.send({ k: 'order', l: this.list, done: true }); return false;
      case 'g-call': c.send({ k: 'call', i: +d.i!, w: d.w }); return false;
      case 'g-aim': c.send({ k: 'aim', c: +d.c! }); return false;
      case 'g-stick': c.send({ k: 'stick', on: !!d.on }); return false;
      case 'g-pick': c.send({ k: 'pick', w: d.w }); return false;
    }
    return false;
  }
}
