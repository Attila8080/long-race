// Ticked Off! on a player's phone: big buttons, and the stopwatch in small. The phone times its own player, from the moment the buttons light up to
// the press, so nobody loses points to a slow connection. Everything needed to play is here too, because some rooms have no TV.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { BUY, KINDS, RED, type PubPlayer, type View } from './engine';
import { colour, num, secs, leftNow, LETTER } from './tv';
import { sounds } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };

export class TickedPhone implements PhoneGame<View> {
  start = SCENE; at = 0; /** when this question's buttons lit up on this phone, by its own clock */ lit = 0; litFor = ''; /** pressed, and not yet back from the host */ mine = -1; mineS = 0; stopped = -1; taps = 0; sentAt = 0; later: any = null; v: View | null = null; c: PhoneCtx | null = null; loop: any = null;
  rules = `<p><b>Beat the stopwatch.</b> Everybody answers at once. Right is 100 points, and up to 100 more for being quick. Wrong costs 50, or 100 when there are only two answers.</p><p><b>Fair for all.</b> Your own phone times you, so a slow connection costs you nothing.</p>
    <p><b>Dead on.</b> Each round starts with a watch you can't see. Stop it on the second. The nearest wins a free five seconds.</p><p><b>The last ten seconds.</b> The clock goes red, and there are three ways to put time back: get a question right, wind the watch up together, or buy five seconds for points.</p><p><b>Think first!</b> More time helps whoever is behind.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="ksides">${v.sides.map((s, i) => btn('side', s.name, 'kside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="kme"><button class="kbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="kwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="kwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="kwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to play?</label><div class="seg"><button class="${me.easy ? '' : 'on'}" data-a="g-easy" data-h="0">Full speed</button><button class="${me.easy ? 'on' : ''}" data-a="g-easy" data-h="1">Easier<small>Two answers, more time, no penalty</small></button></div></div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; if (was) sounds(v, was, c.rid); const ph = v.phase, at = 'at' in ph ? ph.at : 0; if (at === this.at) return; this.at = at; this.mine = -1; this.stopped = -1; this.taps = 0; this.sentAt = 0; clearTimeout(this.later);
    // the buttons light up on time, not at the next look round
    const due = ph.k === 'ask' ? v.ask!.open : ph.k === 'dead' ? v.dead!.start : ph.k === 'wind' ? ph.at + 1.5 * v.sec : 0; if (due) setTimeout(() => { if (this.at === at) c.render(); }, Math.max(0, due - c.now()) + 1);
    if (!was) return; if (ph.k === 'ask' || ph.k === 'dead') { scrollTo(0, 0); } if (ph.k === 'wind' || ph.k === 'gasp') buzz([120, 60, 120]); else if (ph.k === 'dead') buzz(80);
  }
  /** pressed already? Asked of this phone, so that the picture comes back at once */
  private in(v: View) { return this.mine >= 0 || !!(v.you && v.you.pick >= 0); }
  busy(v: View, c: PhoneCtx) { const k = v.phase.k; return (k === 'ask' && !this.in(v)) || (k === 'dead' && this.stopped < 0 && !!v.you && v.you.stop < 0) || k === 'wind' || (k === 'gasp' && this.buyable(v, c)); }
  buyable(v: View, c: PhoneCtx) { const k = v.phase.k, l = leftNow(v, c.now()); return !!v.you && v.you.canBuy && (k === 'gasp' || ((k === 'ask' || k === 'show') && l > 0.15 && l <= RED)); }

  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; if (!this.loop) this.loop = setInterval(() => this.live(), 60);
    const me = v.players.find(p => p.rid === c.rid), y = v.you; if (!me || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const ph = v.phase, at = 'at' in ph ? ph.at : 0, open = ph.k === 'ask' ? c.now() >= v.ask!.open : ph.k === 'dead' ? c.now() >= v.dead!.start : ph.k === 'wind' ? c.now() >= at + 1.5 * v.sec : false;
    if (open && this.litFor !== at + ph.k) { this.litFor = at + ph.k; this.lit = performance.now(); }
    const side = v.sides.find(s => s.id === me.side), can = this.buyable(v, c), red = ['ask', 'show', 'wind', 'wound', 'gasp', 'saved'].includes(ph.k) && leftNow(v, c.now()) <= RED;
    const bar = `<div class="kbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? side.name : me.streak >= 3 ? `${me.streak} in a row!` : 'Solo'}</small></div><span><b>${num(me.pts)}</b><small>points</small></span></div>`;
    // only what this screen shows, so that it isn't redrawn under a thumb each time somebody else presses
    return { key: [ph.k, at, open, this.mine, y.pick, this.stopped, y.stop, can, y.freebie, red, v.note ? v.note.n : 0, me.pts, me.easy].join('|'), body: `<div class="kpage${red ? ' red' : ''}">${bar}${this.main(v, me, c, open, can)}</div>` };
  }
  wait(big: string, small = '') { return `<div class="prompt huge">${big}</div>${small ? `<p class="sub lg">${small}</p>` : ''}`; }
  clock(v: View, c: PhoneCtx) { return `<div class="kclock"><span class="kleft">${secs(leftNow(v, c.now()))}</span><small>seconds left</small></div>`; }
  buy(v: View) { const y = v.you!; return btn('buy', y.freebie ? `Use your free ${BUY.secs} seconds` : `Buy ${BUY.secs} seconds<small>for ${num(v.price)} points</small>`, 'big kbuy'); }

  main(v: View, me: PubPlayer, c: PhoneCtx, open: boolean, can: boolean): string {
    const y = v.you!, side = v.sides.find(s => s.id === me.side), a = v.ask, d = v.dead;
    switch (v.phase.k) {
      case 'intro': return this.wait(side ? `You're playing for ${side.name}` : 'You against the clock', 'Right is 100 points, and up to 100 more for being quick.');
      case 'card': return `<p class="sub lg">Round ${v.round + 1} of ${v.rounds}</p>${this.wait(KINDS[v.kind].name, KINDS[v.kind].line)}`;
      case 'dead': { const s = this.stopped >= 0 ? this.stopped : y.stop; return `<div class="kq">Press STOP at exactly <b>${d!.target}</b> seconds</div>${s >= 0 ? this.wait('Stopped!', 'How near was it?') : `<div class="kclock"><span class="kdead">0.0</span><small>${open ? 'keep counting' : 'get ready'}</small></div>${btn('stop', open ? 'STOP' : 'Wait…', 'kstop', open ? '' : 'disabled')}`}`; }
      case 'deadshow': { const p = d!.press![me.rid], off = p - d!.target, got = d!.pts![me.rid] || 0; return p === undefined ? this.wait('No press', 'Next time!') : `<div class="knum">${secs(p, 2)}</div>${this.wait(Math.abs(off) <= 0.05 ? 'Dead on!' : `${secs(Math.abs(off), 2)} ${off > 0 ? 'late' : 'early'}`, d!.best === me.rid ? 'Nearest of all! You have a free five seconds to use when the clock goes red.' : '')}${got ? `<div class="kpay">+${got}</div>` : ''}`; }
      case 'ask': {
        const mine = this.mine >= 0 ? this.mine : y.pick, s = this.mine >= 0 ? this.mineS : y.s, two = a!.a.length === 2;
        return `${this.clock(v, c)}<div class="kq">${esc(a!.q)}</div><div class="kans${two ? ' two' : ''}">${a!.a.map((x, i) => (me.easy && y.few.length && !y.few.includes(i) ? '' : btn('ans', `<em>${LETTER[i]}</em>${esc(x)}`, `kan a${i}${mine === i ? ' on' : mine >= 0 ? ' off' : ''}`, `data-v="${i}" ${open && mine < 0 ? '' : 'disabled'}`))).join('')}</div>${mine >= 0 ? `<p class="sub lg">In after <b>${secs(s, 2)}</b> seconds</p>` : `<div class="kdrain${open ? ' go' : ''}"><i style="animation-duration:${(8 * v.sec * (me.easy ? 2 : 1)) / 1000}s"></i></div><p class="sub">${open ? 'Quicker is worth more' : 'Get ready…'}</p>`}${can ? this.buy(v) : ''}`;
      }
      case 'show': { const g = a!.got![me.rid], right = `<p class="sub lg">It was <b>${esc(a!.a[a!.right!])}</b>${a!.why ? `. ${esc(a!.why)}` : ''}</p>`; return `${this.clock(v, c)}${!g ? this.wait('Too slow!') : g.ok ? `<div class="kpay">+${g.n}</div>${this.wait(a!.first === me.rid && v.players.length > 1 ? 'Quickest!' : 'Right!', `${secs(g.s, 2)} seconds${g.streak >= 3 ? `, and ${g.streak} in a row` : ''}`)}` : `<div class="kpay bad">${g.n ? `−${-g.n}` : '0'}</div>${this.wait('Wrong!')}`}${right}${can ? this.buy(v) : ''}`; }
      case 'wind': return `${this.wait(open ? 'Wind it up!' : 'Ten seconds left!', 'Tap as fast as you can.')}${btn('wind', `<span class="kcog">⚙️</span><b class="ktaps">${this.taps}</b>`, 'kwind', open ? '' : 'disabled')}`;
      case 'wound': return `${this.wait(v.wind!.secs ? `+${v.wind!.secs} seconds!` : 'No extra time', v.wind!.best === me.rid ? 'You had the fastest thumb.' : `You tapped ${y.wound} times.`)}`;
      case 'gasp': return `${this.wait('It stopped!', can ? (y.freebie ? 'You still have a free five seconds.' : 'Start it again?') : v.bought.includes(me.rid) ? 'You have had your five seconds this round.' : 'Will anybody pay to start it again?')}${can ? this.buy(v) + '<p class="sub">Winning? Then say nothing.</p>' : ''}`;
      case 'saved': return this.wait("It's going again!", v.note && v.note.who === me.rid ? 'Thanks to you.' : 'Get ready…');
      case 'done': return `${this.wait("Time's up!", `This round: ${me.gain < 0 ? '−' : '+'}${num(Math.abs(me.gain))}`)}${this.table(v, me.rid)}`;
      case 'over': { const l = v.players.slice().sort((p, q) => q.pts - p.pts), star = me.pts === l[0].pts, top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); return `${this.wait(v.solo ? (star ? 'You win!' : `${esc(l[0].name)} wins`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, v.sides.map(s => `${s.name} ${num(s.score)}`).join(', '))}<div class="kgrade ${me.grade[0]}">${me.grade}<small>${me.avg ? `${me.right} right, ${secs(me.avg)} seconds each` : 'for your points'}</small></div>${this.table(v, me.rid)}`; }
    }
    return '';
  }
  table(v: View, me: string) { return `<div class="card ktable">${v.players.slice().sort((a, b) => b.pts - a.pts).map((p, i) => `<div class="${p.rid === me ? 'me' : ''}"><em>${i + 1}</em><i>${faceImg(p.icon, colour(v, p))}</i><b>${esc(p.name)}</b>${p.grade ? `<u>${p.grade}</u>` : ''}<span>${num(p.pts)}</span></div>`).join('')}</div>`; }

  /** the numbers that run all the time are changed in place: no redrawing */
  live() {
    const v = this.v, c = this.c; if (!v || !c) return; const l = document.querySelector('.kleft'); if (l) l.textContent = secs(leftNow(v, c.now()));
    const d = document.querySelector('.kdead'); if (d && v.dead) { const s = (c.now() - v.dead.start) / v.sec; d.textContent = s < 0 ? String(Math.ceil(-s)) : s < v.dead.peek ? secs(s) : '?'; }
  }
  drawn(el: HTMLElement) {
    // a press counts when the thumb lands, not when it lifts. A keyboard still comes through press()
    const on = (q: string, f: () => void) => { const b = el.querySelector<HTMLButtonElement>(q); if (b) b.addEventListener('pointerdown', () => { if (!b.disabled) f(); }); };
    on('.kstop', () => this.stop()); on('.kwind', () => this.tap()); el.querySelectorAll<HTMLButtonElement>('.kan').forEach(b => b.addEventListener('pointerdown', () => { if (!b.disabled) this.answer(+b.dataset.v!); }));
  }
  private since() { return Math.round(performance.now() - this.lit); }
  private stop() { const v = this.v, c = this.c; if (!v || !c || v.phase.k !== 'dead' || this.stopped >= 0) return; const ms = this.since(); this.stopped = ms / v.sec; buzz(60); c.send({ k: 'stop', ms }); }
  private answer(i: number) { const v = this.v, c = this.c; if (!v || !c || v.phase.k !== 'ask' || this.in(v)) return; const ms = this.since(); this.mine = i; this.mineS = ms / v.sec; buzz(30); c.send({ k: 'ans', n: v.ask!.n, a: i, ms }); }
  /** taps are counted here and sent a few times a second */
  private tap() {
    const c = this.c; if (!c) return; this.taps++; const el = document.querySelector('.ktaps'), w = document.querySelector<HTMLElement>('.kcog'); if (el) el.textContent = String(this.taps); if (w) w.style.transform = `rotate(${this.taps * 24}deg)`;
    const send = () => { this.sentAt = Date.now(); this.later = null; c.send({ k: 'wind', n: this.taps }); }, wait = 350 - (Date.now() - this.sentAt); if (wait <= 0) send(); else if (!this.later) this.later = setTimeout(send, wait);
  }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.v = v; this.c = c;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-easy': c.send({ k: 'easy', on: d.h === '1' }); return false;
      case 'g-stop': this.stop(); return true;
      case 'g-ans': this.answer(+d.v!); return true;
      case 'g-buy': c.send({ k: 'buy' }); return false;
    }
    return false;
  }
}
