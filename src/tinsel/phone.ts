// Tinsel Town on a player's phone: their purse, deeds and secret wish, the dice, secret bids, and deals with anyone at any time.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { board as where } from '../party/where';
import { CAST, faceImg } from '../party/cast';
import { cap, deedBack, mine, rent, share, still, treeCost, treesWord, cardOf, DIG, WISH, type Offer, type PubPlayer, type View } from './engine';
import { DEEDS, QUARTERS, SQUARES, STAR, FARES } from './town';
import { SCENE, dicePic, treePic } from './scene';
import { backing } from './places';
import { colour } from './tv';
import { sounds } from './sound';
import { shade } from '../party/brush';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const coins = (n: number) => `<span class="tc">${n}</span>`;
type Tab = 'play' | 'deeds' | 'trade';

export class TinselPhone implements PhoneGame<View> {
  start = SCENE; tab: Tab = 'play'; bid = 0; bidFor = 0; selling = -1; who = ''; give: number[] = []; get: number[] = []; coins = 0; said = '';
  rules = `<p><b>Throw and buy.</b> Land on a street nobody owns and you can buy it. Say no, and everyone bids for it in secret. Land on someone else's and you pay rent.</p>
    <p><b>Plant trees.</b> With two streets of a colour you can plant one tree on each. With all three, go up to three trees and then a star. On a team, your side's streets count together.</p>
    <p><b>Trade.</b> Offer anyone deeds and coins from your phone, whoever's go it is.</p>
    <p><b>Your secret wish.</b> Your phone names a colour. Every street you own in it is worth ${WISH} more at the end.</p>
    <p><b>Winning.</b> When time is up there's one last round, then everything you own is counted.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="tsides">${v.sides.map((s, i) => btn('side', s.name, 'tside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="tme"><button class="tface" data-a="g-icon" aria-label="Change your character">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>${CAST[me.icon]}. Tap it for another</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="twho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="twho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="twho">${who(v.players)}</div>`}</div>`;
  }

  // ---------- keeping up ----------
  busy(v: View) { const y = v.you, ph = v.phase; if (!y) return false; return this.tab !== 'play' || (ph.k === 'buy' && ph.by === y.rid) || (ph.k === 'debt' && ph.by === y.rid) || (ph.k === 'auction' && y.bid < 0); }
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); const y = v.you, ph = v.phase, z = was && was.you, at = (x: View | null) => (x ? x.phase.k + ('at' in x.phase ? x.phase.at : 0) : ''); if (!y) return;
    if (ph.k === 'intro' && (!was || was.phase.k === 'lobby')) { this.tab = 'play'; this.clear(); this.said = ''; this.bidFor = 0; }
    if (ph.k === 'auction' && this.bidFor !== ph.at) { this.bidFor = ph.at; this.bid = Math.min(y.cash, Math.round(SQUARES[ph.sq].price / 20) * 10); }
    if (z && z.noteN !== y.noteN) { this.said = y.note; setTimeout(() => { this.said = ''; }, 5000); }
    this.give = this.give.filter(i => v.deeds[i] && v.deeds[i].o === y.rid); this.get = this.get.filter(i => v.deeds[i] && v.deeds[i].o === this.who); if (this.selling >= 0 && !(v.deeds[this.selling] && v.deeds[this.selling].o === y.rid)) this.selling = -1;
    const mineNow = 'by' in ph && ph.by === y.rid && (ph.k === 'turn' || ph.k === 'buy' || ph.k === 'debt'), asked = !!z && y.offers.some(o => o.to === y.rid && !z.offers.some(q => q.id === o.id));
    if (at(v) !== at(was) && (mineNow || ph.k === 'auction')) { if (this.tab !== 'trade' || ph.k === 'auction' || ph.k === 'buy') this.tab = 'play'; scrollTo(0, 0); this.buzz(ph.k === 'turn' ? [120, 60, 120] : 180); } else if (asked) this.buzz([60, 40, 60]);
  }
  buzz(n: number | number[]) { try { navigator.vibrate?.(n); } catch { /* */ } }
  clear() { this.who = ''; this.give = []; this.get = []; this.coins = 0; this.selling = -1; }

  // ---------- pieces ----------
  chip(v: View, p: PubPlayer) { return `<span style="background-color:${colour(v, p)}">${faceImg(p.icon, colour(v, p))}${esc(p.name)}</span>`; }
  p(v: View, r: string) { return v.players.find(q => q.rid === r)!; }
  nm(v: View, r: string) { const p = this.p(v, r); return p ? esc(p.name) : 'Nobody'; }
  head(v: View, t: string) { return `<div class="thead"><div class="prompt">${t}</div><p class="timer" data-until="${v.until}" data-fmt="{s}s"></p></div>`; }
  col(i: number) { const g = SQUARES[i].g; return g < 0 ? 'background:#514a86;color:#fff' : `background:${QUARTERS[g].c};color:${QUARTERS[g].ink}`; }
  /** the same, with a picture of the place showing through on the right */
  show(i: number) { const g = SQUARES[i].g, c = g < 0 ? '#514a86' : QUARTERS[g].c, n = parseInt(c.slice(1), 16), b = backing(i, `linear-gradient(90deg,${c} 0,${c} 44%,rgba(${n >> 16},${(n >> 8) & 255},${n & 255},0) 88%),`); return `${this.col(i)}${b ? ';' + b : ''}`; }
  /** a strip of the place's picture */
  strip(i: number) { const b = backing(i, ''); return b ? `<div class="tpic" style="${b}"></div>` : ''; }
  trees(t: number) { return t === STAR ? `<img class="tt" alt="star" src="${treePic(true)}">` : `<img class="tt" alt="tree" src="${treePic(false)}">`.repeat(t); }
  /** the whole deed, as on the TV */
  card(v: View, i: number) {
    const q = SQUARES[i], u = q.g >= 0 ? QUARTERS[q.g] : null, rows: [string, number][] = u ? u.rent.map((n, k) => [k === 0 ? 'Rent' : k === STAR ? 'With a star' : 'With ' + treesWord(k), n]) : FARES.slice(1).map((n, k) => [k ? `With ${k + 1} stops` : 'Rent', n]);
    // rents side by side, so that the buttons below stay on the screen
    return `<div class="tdeed">${this.strip(i)}<h3 style="${this.col(i)}">${q.name}<small>${u ? u.name + ' Quarter' : 'Sleigh stop'}</small></h3><div class="trents">${rows.map(([a, n], k) => `<div aria-label="${a}: ${n}"><small>${k === 0 ? 'Rent' : !u ? `${k + 1} stops` : this.trees(k)}</small><b>${n}</b></div>`).join('')}</div><p>${u ? `A tree costs ${u.tree}. Two streets of a colour to plant` : 'Rent goes up with every stop you own'}</p></div>`;
  }
  /** who has the rest of this colour, to help decide */
  rest(v: View, i: number) {
    const g = SQUARES[i].g, l = (g < 0 ? DEEDS.filter(k => SQUARES[k].k === 'stop') : QUARTERS[g].squares).filter(k => k !== i), y = v.you!;
    return `<p class="sub">${l.map(k => `${SQUARES[k].name}: <b>${v.deeds[k] ? (v.deeds[k].o === y.rid ? 'yours' : this.nm(v, v.deeds[k].o)) : 'free'}</b>`).join('<br>')}</p>`;
  }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid), y = v.you; if (!me || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const ph = v.phase, own = colour(v, me), w = QUARTERS[y.wish], end = ph.k === 'count' || ph.k === 'over', asks = y.offers.filter(o => o.to === me.rid), side = v.sides.find(s => s.id === me.side);
    const bar = `<div class="tbar" style="background:linear-gradient(${shade(own, 0.14)},${own} 50%,${shade(own, -0.2)})">${faceImg(me.icon, own)}<div><b>${esc(me.name)}</b><small>${side ? side.name + '. ' : ''}Worth ${y.worth}</small></div><span class="tc big1">${y.cash}</span></div>`;
    const wish = `<div class="twish" style="background:linear-gradient(135deg,${shade(w.c, 0.16)},${w.c} 45%,${shade(w.c, -0.16)});color:${w.ink}"><img alt="" src="${treePic(true)}"><div><b>Secret wish: ${w.name} Quarter</b><small>${w.squares.map(i => SQUARES[i].name).join(', ')}. ${WISH} each if they're yours at the end</small></div></div>`;
    const tab = (k: Tab, t: string, dot = false) => btn('tab', t + (dot ? '<i></i>' : ''), this.tab === k ? 'on' : '', `data-t="${k}"`), tabs = end || me.out ? '' : `<div class="ttabs">${tab('play', 'Play')}${tab('deeds', `My deeds (${mine(v.deeds, me.rid).length})`)}${tab('trade', 'Trade', asks.length > 0)}</div>`;
    const said = this.said ? `<p class="tnote">${esc(this.said)}</p>` : '', nag = asks.length && this.tab !== 'trade' && !end ? btn('tab', `${this.nm(v, asks[0].from)} has an offer for you`, 'tnag', 'data-t="trade"') : '';
    const go = this.tab !== 'play' && 'by' in ph && ph.by === me.rid && (ph.k === 'turn' || ph.k === 'debt') ? btn('tab', ph.k === 'turn' ? "It's your go! Throw the dice" : `You owe ${ph.owe}!`, 'tnag', 'data-t="play"') : ''; const body = end || me.out || this.tab === 'play' ? this.play(v, me) + (end || me.out || ph.k === 'auction' ? '' : wish) : this.tab === 'deeds' ? this.deeds(v, me) + wish : this.trade(v, me);
    const key = JSON.stringify([this.tab, ph.k, 'at' in ph ? ph.at : 0, y, v.deeds, this.said, this.tab === 'trade' ? [this.who, this.give, this.get, this.coins] : 0, this.selling, ph.k === 'auction' ? [this.bid, v.bidders.length] : 0, v.players.map(p => [p.online, p.out, p.stuck]), v.last, where.name]);
    return { key, body: bar + tabs + said + go + nag + body };
  }
  play(v: View, me: PubPlayer): string {
    const y = v.you!, ph = v.phase, mineNow = 'by' in ph && ph.by === me.rid, by = 'by' in ph && ph.by ? this.nm(v, ph.by) : '', look = `<p class="sub lg">Watch ${where.name}.</p>`;
    if (me.out && ph.k !== 'count' && ph.k !== 'over') return `<div class="prompt huge">You're out of coins and out of the game</div><p class="sub lg">Watch ${where.name} and give the others terrible advice.</p>`;
    switch (ph.k) {
      case 'intro': { const l = mine(v.deeds, me.rid); return `<div class="prompt huge">Welcome to Tinsel Town</div><p class="sub lg">You start with ${y.cash} coins${l.length ? ` and ${l.map(i => SQUARES[i].name).join(' and ')}` : ''}. Keep this phone to yourself!</p>`; }
      case 'last': return '<div class="prompt huge">The last round!</div><p class="sub lg">One more go each. Trees and deeds count in full at the end, so nothing you build is wasted.</p>';
      case 'turn': {
        if (!mineNow) return `<div class="prompt huge">${by} is about to throw</div><p class="sub lg">A good time to plant trees or make someone an offer.</p>`;
        if (me.stuck) return `${this.head(v, "You're snowed in")}<p class="sub lg">Throw a double to get out${y.shovels ? ', or dig' : ''}.</p>${btn('roll', 'Throw for a double', 'big')}${y.shovels ? btn('shovel', `Use your shovel<small>Then throw as usual. You have ${y.shovels}</small>`, 'big alt') : ''}${btn('dig', `Pay ${DIG} to be dug out<small>Then throw as usual</small>`, 'big alt', y.cash < DIG ? 'disabled' : '')}`;
        return `${this.head(v, ph.again ? 'A double! Go again' : "It's your go")}<button class="tdice" data-a="g-roll"><img alt="" src="${dicePic()}">THROW</button>`;
      }
      case 'move': return mineNow ? `<div class="prompt huge">${ph.d ? 'Here we go…' : 'Off you go!'}</div>` : `<div class="prompt huge">${by} is on the move</div>${look}`;
      case 'buy': { if (!mineNow) return `<div class="prompt huge">Will ${by} buy ${SQUARES[ph.sq].name}?</div><p class="sub lg">If not, you can all bid for it.</p>`; const n = SQUARES[ph.sq].price; return `${this.head(v, 'Do you want it?')}${this.card(v, ph.sq)}${btn('buy', `Buy it for ${coins(n)}<small>Leaves you ${y.cash - n}</small>`)}${btn('pass', 'No, let everyone bid<small>You can bid too</small>', 'big alt')}${this.rest(v, ph.sq)}`; }
      case 'auction': {
        if (y.bid >= 0) return `<div class="prompt huge">${y.bid ? `You bid ${y.bid}` : 'No bid from you'}</div><p class="sub lg">Keep a straight face. ${v.bidders.length} of ${v.players.filter(p => !p.out).length} are in.</p>`;
        const b = (n: number) => btn('bid', (n > 0 ? '+' : '−') + Math.abs(n), '', `data-n="${n}" ${n > 0 ? (this.bid >= y.cash ? 'disabled' : '') : this.bid <= 0 ? 'disabled' : ''}`);
        return `${this.head(v, 'Your secret bid')}<div class="tlot">${this.strip(ph.sq)}<b style="${this.col(ph.sq)}">${SQUARES[ph.sq].name}</b><small>Usual price ${SQUARES[ph.sq].price}. Rent from ${SQUARES[ph.sq].g < 0 ? FARES[1] : QUARTERS[SQUARES[ph.sq].g].rent[0]}</small></div><div class="tbid tc">${this.bid}</div><div class="tstep">${[-50, -10, 10, 50].map(b).join('')}</div>${btn('sendbid', this.bid ? `Bid ${this.bid}` : 'Bid nothing', 'big')}${btn('nobid', "I don't want it", 'big alt')}${this.rest(v, ph.sq)}`;
      }
      case 'sold': return ph.by === me.rid ? `<div class="prompt huge">It's yours for ${ph.n}!</div>${this.card(v, ph.sq)}` : `<div class="prompt huge">${ph.by ? `${by} gets it for ${ph.n}` : 'Nobody wanted it'}</div>`;
      case 'card': { const k = cardOf(ph.c); return `<div class="tcard"><b>${k.t}</b><p>${k.s}</p></div>${mineNow ? btn('ok', 'Right then', 'big') : `<p class="sub lg">${by} pulled this one.</p>`}`; }
      case 'debt': return mineNow ? `${this.head(v, `You owe ${ph.owe}`)}<p class="sub lg">You have ${y.cash}. Sell something below, or ask someone for a deal. If the clock runs out, the town sells for you.</p>${this.deeds(v, me)}` : `<div class="prompt huge">${by} owes ${ph.owe}</div><p class="sub lg">A good moment to offer them coins for a deed.</p>`;
      case 'broke': return mineNow ? `<div class="prompt huge">You're broke!</div><p class="sub lg">${ph.out ? 'That was the second time, so the game is over for you.' : "The town lends you a hand: 300 coins, and you're its guest. No rent until you reach Home."}</p>` : `<div class="prompt huge">${by} is broke!</div><p class="sub lg">All their deeds are for sale again.</p>`;
      case 'note': {
        const n = ph.n, q = SQUARES[ph.sq] ? SQUARES[ph.sq].name : '', o = ph.who && ph.who !== '*' ? this.nm(v, ph.who) : ''; if (!mineNow) return ph.who === me.rid && ph.what === 'rent' ? `<div class="prompt huge">${by} pays you!</div><div class="tpay up tc">+${-n}</div><p class="sub lg">Rent on ${q}</p>` : `<div class="prompt huge">${by}'s go</div>${look}`;
        const t = { bought: `${q} is yours!`, rent: `You pay ${o}`, home: 'Home, and paid', bill: 'You pay up', coins: 'Lucky you!', each: n > 0 ? 'Everyone pays you' : 'You pay everyone', kitty: n ? 'You scoop the pot!' : 'You warm your toes', visit: 'Just passing', own: `${q} is your own`, friend: `${o}'s street. No rent!`, guest: "You're the town's guest. No rent!", slide: 'Snowed in!', still: 'Not a double', dug: 'Dug out', shovel: 'You keep the shovel', tree: `A free tree on ${q}`, nothing: n ? 'You sell the tree' : 'Nothing to pay', unsold: 'Nobody wanted it' }[ph.what];
        return `<div class="prompt huge">${t}</div>${n && ph.what !== 'slide' ? `<div class="tpay tc ${n > 0 ? 'up' : ''}">${n > 0 ? '+' : '−'}${Math.abs(n)}</div>` : ''}`;
      }
      case 'count': return '<div class="prompt huge">Counting up…</div><p class="sub lg">Coins, deeds, trees and secret wishes.</p>';
      case 'over': {
        const f = me.final!, l = v.players.slice().sort((a, b) => b.final!.total - a.final!.total), best = f.total === l[0].final!.total, top = Math.max(...v.sides.map(s => s.total)), win = v.sides.filter(s => s.total === top), at = l.findIndex(p => p.final!.total === f.total) + 1;
        return `<div class="prompt huge">${v.solo ? (best ? 'You own this town!' : `You came ${at}${['th', 'st', 'nd', 'rd'][at] || 'th'}`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`}</div>${!v.solo && best ? '<p class="sub lg">And you were the richest of all.</p>' : ''}<table class="tsum"><tr><td>Coins</td><td>${f.cash}</td></tr><tr><td>Deeds</td><td>${f.deeds}</td></tr><tr><td>Trees</td><td>${f.trees}</td></tr><tr><td>Secret wish (${QUARTERS[f.colour].name})</td><td>${f.wish}</td></tr><tr class="all"><td>Total</td><td>${f.total}</td></tr></table>`;
      }
    }
    return '';
  }
  deeds(v: View, me: PubPlayer): string {
    const y = v.you!, l = mine(v.deeds, me.rid), ph = v.phase, open = still(ph.k), owes = ph.k === 'debt' && ph.by === me.rid; if (!l.length) return '<div class="prompt">No deeds yet</div><p class="sub lg">Land on a street, win a bid, or make a deal.</p>';
    return `${open ? '' : `<p class="sub">Hang on: ${ph.k === 'move' ? 'the dice are rolling' : 'the bidding is on'}.</p>`}${l.map(i => {
      const d = v.deeds[i], top = cap(v.deeds, i), cost = treeCost(i), n = share(v.deeds, i), st = SQUARES[i].g >= 0, ask = this.selling === i, more = st && d.t < top;
      const why = !st ? `Rent ${rent(v.deeds, i)}` : `Rent ${rent(v.deeds, i)}${more ? `. ${d.t === STAR - 1 ? 'A star' : 'Next tree'} makes it ${QUARTERS[SQUARES[i].g].rent[d.t + 1]}` : n < 2 ? '. Get another of this colour to plant a tree' : n < 3 && d.t ? '. Get the third to plant more' : ''}`;
      return `<div class="town"><div class="tname" style="${this.show(i)}"><b>${SQUARES[i].name}</b><span>${this.trees(d.t)}</span></div><p>${why}</p>${ask ? `<div class="row2">${btn('nosell', 'Keep it', 'tb')}${btn('sell', `Yes, sell for ${deedBack(v.deeds, i)}`, 'tb red', `data-i="${i}" ${open ? '' : 'disabled'}`)}</div>`
        : `<div class="row2">${st && !owes ? btn('plant', d.t === STAR ? 'Star!' : `${d.t === STAR - 1 ? 'Star' : 'Plant'} −${cost}`, 'tb go', `data-i="${i}" ${more && open && y.cash >= cost ? '' : 'disabled'}`) : ''}${d.t ? btn('chop', `Sell tree +${cost / 2}`, 'tb', `data-i="${i}" ${open ? '' : 'disabled'}`) : ''}${btn('asksell', `Sell +${deedBack(v.deeds, i)}`, 'tb', `data-i="${i}" ${open ? '' : 'disabled'}`)}</div>`}</div>`; }).join('')}`;
  }
  /** an offer in words, from where this player sits */
  terms(v: View, o: Offer, me: string) {
    const mineIt = o.from === me, get = mineIt ? o.get : o.give, give = mineIt ? o.give : o.get, plus = mineIt ? -o.coins : o.coins, l = (d: number[], n: number) => d.map(i => `<span class="tpill" style="${this.col(i)}">${SQUARES[i].name}${v.deeds[i] && v.deeds[i].t ? ' ' + this.trees(v.deeds[i].t) : ''}</span>`).join('') + (n > 0 ? `<span class="tpill coin tc">${n}</span>` : '') || '<em>Nothing</em>';
    return `<div class="tterms"><div><small>You get</small>${l(get, plus)}</div><div><small>You give</small>${l(give, -plus)}</div></div>`;
  }
  trade(v: View, me: PubPlayer): string {
    const y = v.you!, ph = v.phase, shut = ph.k === 'auction' || ph.k === 'broke', asks = y.offers.filter(o => o.to === me.rid), out = y.offers.find(o => o.from === me.rid), others = v.players.filter(p => p.rid !== me.rid && !p.out), dis = shut ? 'disabled' : '';
    let h = shut ? '<p class="sub">Deals can go through again in a moment.</p>' : '';
    h += asks.map(o => `<div class="card toffer"><div class="prompt">${this.nm(v, o.from)} offers you a deal</div>${this.terms(v, o, me.rid)}<div class="row2">${btn('no', 'No thanks', 'big alt', `data-id="${o.id}" ${dis}`)}${btn('yes', 'Yes!', 'big', `data-id="${o.id}" ${dis}`)}</div>${btn('counter', 'Change it and send it back', 'tlink', `data-id="${o.id}"`)}</div>`).join('');
    if (out && !this.who) return h + `<div class="card toffer"><div class="prompt">Waiting for ${this.nm(v, out.to)}</div>${this.terms(v, out, me.rid)}${btn('cancel', 'Take it back', 'big alt')}</div>`;
    if (!this.who || !others.some(p => p.rid === this.who)) return h + `<div class="prompt">Who do you want to deal with?</div><div class="tpeople">${others.map(p => { const l = mine(v.deeds, p.rid); return btn('who', `${faceImg(p.icon, colour(v, p))}<b>${esc(p.name)}</b><small>${l.length ? l.map(i => `<i style="${this.col(i)}"></i>`).join('') : 'No deeds yet'}</small>`, '', `data-r="${p.rid}"`); }).join('')}</div>`;
    const o = this.p(v, this.who), pick = (a: string, l: number[], on: number[]) => l.length ? `<div class="tpick">${l.map(i => btn(a, `${SQUARES[i].name} ${this.trees(v.deeds[i].t)}<small>Price ${SQUARES[i].price}, rent ${rent(v.deeds, i)}</small>`, on.includes(i) ? 'on' : '', `data-i="${i}" style="${this.col(i)}"`)).join('')}</div>` : '<p class="sub">No deeds yet</p>';
    const step = (n: number) => btn('coin', (n > 0 ? '+' : '−') + Math.abs(n), '', `data-n="${n}"`), pal = !v.solo && o.side === me.side, gives = this.give.length || this.coins > 0, gets = this.get.length || this.coins < 0, ok = (pal ? gives || gets : gives && gets) && this.coins <= y.cash;
    return `${h}<div class="thead"><div class="prompt">A deal with ${esc(o.name)}</div>${btn('drop', 'Start again', 'tlink')}</div><label class="fld">You get from ${esc(o.name)}</label>${pick('get', mine(v.deeds, o.rid), this.get)}<label class="fld">You give</label>${pick('give', mine(v.deeds, me.rid), this.give)}
      <label class="fld">${this.coins > 0 ? `And you add ${this.coins} coins` : this.coins < 0 ? `And ${esc(o.name)} adds ${-this.coins} coins` : 'Coins: tap + to add yours, − to ask for theirs'}</label><div class="tstep">${[-100, -10, 10, 100].map(step).join('')}</div>${btn('send', ok ? 'Send the offer' : this.coins > y.cash ? "You don't have that many coins" : pal ? 'Pick something first' : 'Both of you have to give something', 'big', ok && !shut ? '' : 'disabled')}`;
  }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, i = +d.i!, y = v.you, flip = (l: number[]) => (l.includes(i) ? l.filter(x => x !== i) : l.concat(i));
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false; case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-tab': this.tab = d.t as Tab; this.selling = -1; scrollTo(0, 0); return true;
      case 'g-roll': case 'g-buy': case 'g-pass': case 'g-ok': case 'g-dig': case 'g-cancel': c.send({ k: a.slice(2) }); return false; case 'g-shovel': c.send({ k: 'dig', shovel: true }); return false;
      case 'g-bid': this.bid = Math.max(0, Math.min(y ? y.cash : 0, this.bid + +d.n!)); return true; case 'g-sendbid': c.send({ k: 'bid', n: this.bid }); return false; case 'g-nobid': c.send({ k: 'bid', n: 0 }); return false;
      case 'g-plant': case 'g-chop': c.send({ k: a.slice(2), sq: i }); return false; case 'g-asksell': this.selling = i; return true; case 'g-nosell': this.selling = -1; return true; case 'g-sell': this.selling = -1; c.send({ k: 'sell', sq: i }); return true;
      case 'g-who': this.clear(); this.who = d.r!; scrollTo(0, 0); return true; case 'g-drop': this.clear(); return true; case 'g-get': this.get = flip(this.get); return true; case 'g-give': this.give = flip(this.give); return true; case 'g-coin': this.coins += +d.n!; return true;
      case 'g-send': c.send({ k: 'offer', to: this.who, give: this.give, get: this.get, coins: this.coins }); this.clear(); scrollTo(0, 0); return true;
      case 'g-yes': case 'g-no': c.send({ k: a.slice(2), id: +d.id! }); return false;
      case 'g-counter': { const o = y && y.offers.find(x => x.id === +d.id!); if (!o) return true; this.who = o.from; this.give = o.get.slice(); this.get = o.give.slice(); this.coins = -o.coins; return true; }
    }
    return false;
  }
}
