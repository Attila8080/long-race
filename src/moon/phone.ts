// Over the Moon on a player's phone: two big buttons for the dash, then a number pad. Everything needed to play is on the phone too
// (the question, the clue, the lives, and how it came out), because some rooms have no TV.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { EXTRA, FEW, MANY, landsAt, worth, type PubPlayer, type View } from './engine';
import { BONUS, HOSTS, NAME, type Host } from './hosts';
import { hostUrl } from './presenters';
import { colour, num, THING } from './tv';
import { sounds } from './sound';
import { SCENE, thing } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const face = (h: Host | 'suit') => `<img class="mhost" src="${hostUrl(h)}" alt="${h === 'suit' ? 'Panda in a panda suit' : NAME[h]}" data-h="${h}">`;
const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export class MoonPhone implements PhoneGame<View> {
  start = SCENE; n = 0; at = 0; sure = false; fresh = true;
  rules = `<p><b>The dash.</b> Thirty seconds of quick questions. Every right one is two more lives.</p><p><b>Climb.</b> Every answer is a number, and your guess is how many rungs you climb. Too low costs a life for each rung you are short. Too high and you fall.</p><p><b>Extra life.</b> Under 1,000 points? Your first fall of each climb is caught, and you carry on from the same rung. Look for the gold +1 by your lives.</p>
    <p><b>Lamps.</b> Every tenth rung is worth more. Step off when you like and keep the last lamp you passed. A spot-on guess makes that lamp safe and wins five lives.</p><p><b>Cass, Panda and Logi.</b> Find their presents on the ladder: ${HOSTS.map(h => `${BONUS[h].name}, ${BONUS[h].short.toLowerCase().replace(/\?$/, '')}`).join('; ')}.</p><p><b>Panda-monium.</b> Panda puts the panda suit on and throws things about. Count the right ones for more lives.</p><p>On sides, you share a ladder and take turns to decide. Off the ladder, a close guess still scores.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone has their own ladder this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="msides">${v.sides.map((s, i) => btn('side', s.name, 'mside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="mme"><button class="mbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="mwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="mwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="mwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to guess?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Type numbers</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); const at = 'at' in v.phase ? v.phase.at : 0; if (at === this.at) return; this.at = at; this.sure = false; this.n = v.you ? v.you.guess : 0; this.fresh = true;
    if (was && ['ask', 'dash', 'tally'].includes(v.phase.k)) { scrollTo(0, 0); try { navigator.vibrate?.(120); } catch { /* */ } }
  }
  busy(v: View) { return v.phase.k === 'dash' || (v.phase.k === 'tally' && !!v.you && !v.you.guess) || (v.phase.k === 'ask' && !!v.you && !v.you.locked); }

  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid), y = v.you; if (!me || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const a = v.ask, t = 'at' in v.phase ? (c.now() - v.phase.at) / v.sec : 0, landed = v.phase.k === 'paws' ? t > 2.4 : !!a && a.answer !== undefined && t > landsAt(a.answer), side = v.sides.find(s => s.id === me.side), stun = !!y.dash && c.now() < y.dash.stun;
    const bar = `<div class="mbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? side.name : 'Solo'}</small></div><span><b>${num(me.pts)}</b><small>points</small></span></div>`;
    return { key: [v.v, this.n, this.sure, landed, stun].join('|'), body: bar + this.main(v, me, landed, stun) };
  }
  wait(big: string, small = '') { return `<div class="prompt huge">${big}</div>${small ? `<p class="sub lg">${small}</p>` : ''}`; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  nm(v: View, r: string, me: string) { const p = v.players.find(q => q.rid === r); return !p ? 'Somebody' : r === me ? 'You' : esc(p.name); }

  main(v: View, me: PubPlayer, landed: boolean, stun: boolean): string {
    const y = v.you!, l = v.ladders.find(x => x.id === y.ladder)!, side = v.sides.find(s => s.id === me.side), a = v.ask;
    switch (v.phase.k) {
      case 'intro': return `<div class="mtrio">${HOSTS.map(face).join('')}</div>${this.wait(side ? `You're climbing for ${side.name}` : 'Your own ladder awaits', 'Every answer is a number. Cass, Panda and Logi are here to help. Sort of.')}`;
      case 'ready': return this.wait(v.double ? 'Last climb. Double points!' : 'Get your thumbs ready', 'Thirty seconds. Tap as many right answers as you can. Each one is two more lives.');
      case 'dash': { const d = y.dash!; return `<div class="mscore"><b>${d.right}</b> right</div><div class="mq dash">${esc(d.q)}</div><div class="mtwo${stun ? ' stun' : ''}">${d.a.map((x, i) => btn('dash', esc(x), 'mans', `data-i="${d.i}" data-w="${i}" ${stun ? 'disabled' : ''}`)).join('')}</div><p class="sub lg">${stun ? 'Oops! Wait a second…' : d.last ? 'Yes!' : '&nbsp;'}</p>${this.clock(v)}`; }
      case 'dashed': return `${this.wait(count(l.lives, 'life', 'lives'), side ? `That's what ${side.name} start with, from everybody's answers.` : 'Look after them. Each rung you guess short costs one.')}<div class="mhearts">${'<i>♥</i>'.repeat(Math.min(40, l.lives))}</div>`;
      case 'ask': return this.ask(v, me);
      case 'show': return landed ? this.shown(v, me) : `<div class="mq">${esc(a!.text)}</div>${this.wait(y.guess ? `You said ${y.guess}` : 'No guess from you', 'Counting up to the answer…')}`;
      case 'suit': case 'throw': return `<div class="mtrio">${face('suit')}</div>${this.wait(`Count the ${THING[v.pandas!.what]}!`, 'Panda is throwing all sorts. Only these count, so keep your eyes up there and ignore the rest.')}<div class="mthing"><img src="${thing(v.pandas!.what).toDataURL()}" alt=""></div>`;
      case 'tally': return `<div class="mq">How many ${THING[v.pandas!.what]}?</div><div class="mgrid">${Array.from({ length: MANY - FEW + 1 }, (_, i) => btn('count', String(FEW + i), 'mkey' + (y.guess === FEW + i ? ' on' : ''), `data-n="${FEW + i}"`)).join('')}</div><p class="sub lg">${y.guess ? 'Got it. You can change it until everyone is in.' : 'Spot on wins five lives. Close wins a few.'}</p>${this.clock(v)}`;
      case 'paws': { const z = v.pandas!, d = y.guess ? Math.abs(y.guess - z.n!) : 99, w = z.lives![y.ladder] || 0, got = z.got![me.rid] || 0; return !landed ? this.wait(y.guess ? `You said ${y.guess}` : 'No answer from you', 'Counting them up…') : `<div class="mnum ans">${z.n}</div>${this.wait(!d ? 'Spot on!' : d < 3 ? `Only ${d} out` : y.guess ? 'Not even close!' : 'Were you asleep?', l.st === 'on' ? (w ? `${side ? side.name + ' win' : 'You win'} ${count(w, 'life', 'lives')}.` : 'No lives this time.') : '')}${got ? `<div class="mpay">+${got}<small>points for your counting</small></div>` : ''}`; }
      case 'down': { const won = l.won, n = v.climb + 1; return `${this.wait(won ? `${num(won)} ${side ? `for ${side.name}` : 'for you'}` : 'Down with a bump', won ? (v.double ? 'Doubled, because it was the last climb.' : '') : 'You fell with no safe lamp. A spot-on guess would have saved it.')}${this.table(v, me.rid)}${n < v.climbs ? `<p class="sub lg">Climb ${n + 1} is next${n + 1 === v.climbs ? ', for double points' : ''}.</p>` : ''}`; }
      case 'over': { const l2 = v.players.slice().sort((p, q) => q.pts - p.pts), star = me.pts === l2[0].pts, top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); return `${this.wait(v.solo ? (star ? 'You win!' : `${esc(l2[0].name)} wins`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, v.sides.length ? v.sides.map(s => `${s.name} ${num(s.score)}`).join(', ') : '')}<div class="mgrade ${me.grade[0]}">${me.grade}<small>for your points</small></div>${this.table(v, me.rid)}`; }
    }
    return '';
  }
  /** lives, rung and lamp in one line */
  stand(v: View) { const l = v.ladders.find(x => x.id === v.you!.ladder)!, w = Math.max(l.safe, worth(l.pos)); return `<div class="mstand"><span><i>♥</i>${l.lives}${l.extra ? '<small class="mgold">+1</small>' : ''}</span><span>Rung ${l.pos}</span><span class="mgold">${w ? `${num(w)}${l.safe >= w ? ' safe' : ''}` : 'No lamp'}</span></div>`; }
  ask(v: View, me: PubPlayer): string {
    const y = v.you!, a = v.ask!, l = v.ladders.find(x => x.id === y.ladder)!, watch = y.role === 'watch', mate = y.role === 'mate', boss = this.nm(v, a.calls[l.id] || '', me.rid), w = Math.max(l.safe, worth(l.pos)), n = y.locked ? y.guess : this.n, h = y.help;
    const q = `<div class="mq">${esc(a.text)}</div>`, clue = a.clue ? `<div class="mclue">${face(a.by)}<span>${esc(a.clue)}</span></div>` : '';
    const told = h ? `<div class="mclue help">${face(h.who)}<span>${h.who === 'cass' ? (h.yes ? `It's higher than ${h.at}` : `It's not higher than ${h.at}`) : h.who === 'panda' ? `It's from ${h.lo} to ${h.lo! + 9}` : 'Logi is having a go too. Be brave!'}</span></div>` : '';
    const mates = y.mates.length ? `<div class="mmates">${y.mates.map(m => `<span>${esc(m.name)} <b>${m.off ? 'step off' : m.n || '…'}</b></span>`).join('')}</div>` : '';
    if (y.locked) return `${watch ? '' : this.stand(v)}${q}${y.off ? this.wait(mate ? 'You say step off' : 'Stepping off', `with ${num(w)}`) : `<div class="mnum set">${n}</div><p class="sub lg">${watch ? 'A close guess still scores.' : mate ? `${boss} can see your number.` : n ? `Up to rung ${l.pos + n}, if it isn't too high.` : ''}</p>`}${clue}${told}${mates}${btn('open', 'Change it', 'mlink')}${this.clock(v)}`;
    const line = watch ? 'Off the ladder, but a close guess scores' : mate ? `${boss} decides. Send your number to help` : !n ? 'How many rungs will you climb?' : worth(l.pos + n) > w ? `To rung ${l.pos + n}, past the ${num(worth(l.pos + n))} lamp` : `To rung ${l.pos + n}`;
    const pad = y.choices.length ? `<div class="mchoices">${y.choices.map(x => btn('pick', String(x), 'mans' + (x === n ? ' on' : ''), `data-n="${x}"`)).join('')}</div>`
      : `<div class="mpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(x => btn('key', String(x), 'mkey', `data-n="${x}"`)).join('')}</div>`;
    const helps = y.role === 'climb' && !h && l.bonus.length ? `<div class="mhelps">${l.bonus.map(b => btn('bonus', `${face(b)}<b>${BONUS[b].name}</b><small>${b === 'cass' && n ? `Is it higher than ${n}?` : BONUS[b].short}</small>`, 'mhelp', `data-w="${b}" ${b === 'cass' && !n ? 'disabled' : ''}`)).join('')}</div>` : '';
    const go = `<div class="row2">${btn('lock', watch || mate ? 'Send it' : 'Lock it in', 'big', n ? '' : 'disabled')}${!watch && w ? btn('off', this.sure ? `Sure? Keep ${num(w)}` : mate ? 'Say step off' : `Step off with ${num(w)}`, 'big alt' + (this.sure ? ' sure' : '')) : ''}</div>`;
    return `${watch ? '' : this.stand(v)}${q}${clue}${told}<div class="mrow">${btn('step', '−1', 'mkey', 'data-n="-1" aria-label="One less"')}<div class="mnum">${n || '?'}</div>${btn('step', '+1', 'mkey', 'data-n="1" aria-label="One more"')}${btn('del', '⌫', 'mkey dim', 'aria-label="Delete"')}</div><p class="sub mline">${line}</p>${pad}${go}${helps}${mates}${this.clock(v)}`;
  }
  shown(v: View, me: PubPlayer): string {
    const y = v.you!, a = v.ask!, r = a.rows![y.ladder], ans = a.answer!, got = a.got![me.rid] || 0, team = !v.solo, who = team ? v.sides.find(s => s.id === me.side)!.name : 'You', cap = team ? 'are' : 'are', l = v.ladders.find(x => x.id === y.ladder)!; let big = '', small = '';
    if (!r) { const g = y.guess; big = !g ? 'No guess' : g === ans ? 'Spot on!' : g > ans ? 'Too high' : `${ans - g} short`; small = g ? `You said ${g}.` : ''; }
    else if (r.how === 'exact') { big = 'Spot on!'; small = `${who} ${team ? 'win' : 'win'} five lives, and ${r.safe ? num(r.safe) + ' is safe.' : 'the next lamps are calling.'}`; }
    else if (r.how === 'climb') { big = `Up ${count(r.guess, 'rung')}`; small = `${count(r.short, 'rung')} short, so ${count(r.short, 'life', 'lives')} lost. ${who} ${cap} on rung ${r.to}.`; }
    else if (r.saved) { big = 'Extra life!'; small = `${r.how === 'over' ? `${r.guess} was too high` : `${r.guess} was ${r.short} short, more lives than ${who === 'You' ? 'you' : who} had`}. But ${who === 'You' ? 'you' : who} had under ${num(EXTRA.under)} points, so ${who === 'You' ? 'you' : 'they'} are back on rung ${r.to} with ${count(r.after, 'life', 'lives')}.`; }
    else if (r.how === 'over') { big = 'Too high!'; small = `${who} said ${r.guess} and fell. ${l.won ? `The safe lamp keeps ${num(l.won)}.` : 'Nothing was safe.'}`; }
    else if (r.how === 'spent') { big = 'Out of lives!'; small = `${r.guess} was ${r.short} short, and ${who.toLowerCase() === 'you' ? 'you' : who} only had ${r.lives}. ${l.won ? `The safe lamp keeps ${num(l.won)}.` : ''}`; }
    else if (r.how === 'off') { big = 'Safely down'; small = `${who} stepped off with ${num(l.won)}.`; } else { big = 'Hanging on'; small = `No guess, so ${count(r.lives - r.after, 'life', 'lives')} lost.`; }
    const gift = r && r.found ? `<div class="mclue help">${face(r.found)}<span>You found ${BONUS[r.found].name}! ${BONUS[r.found].line}</span></div>` : '';
    return `<div class="mq">${esc(a.text)}</div><div class="mnum ans">${ans}</div>${a.why ? `<p class="sub">${esc(a.why)}</p>` : ''}${this.wait(big, (r && r.logi ? "Logi's guess was the better one! " : '') + small)}${got ? `<div class="mpay">+${got}<small>points for your own guess of ${y.guess}</small></div>` : ''}${gift}`;
  }
  table(v: View, me: string) { const l = v.players.slice().sort((a, b) => b.pts - a.pts); return `<div class="card mtable">${l.map((p, i) => `<div class="${p.rid === me ? 'me' : ''}"><em>${i + 1}</em><i>${faceImg(p.icon, colour(v, p))}</i><b>${esc(p.name)}</b>${p.grade ? `<u>${p.grade}</u>` : ''}<span>${num(p.pts)}</span></div>`).join('')}</div>`; }

  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, set = (n: number) => { this.n = Math.max(0, Math.min(99, n)); this.sure = false; this.fresh = false; c.send({ k: 'dial', n: this.n }); return true; };
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-dash': c.send({ k: 'dash', i: +d.i!, a: +d.w! }); return false;
      case 'g-key': return set(this.fresh || this.n > 9 ? +d.n! : this.n * 10 + +d.n!); // a third digit starts again
      case 'g-del': return set(Math.floor(this.n / 10));
      case 'g-step': return set(Math.max(1, this.n + +d.n!));
      case 'g-pick': return set(+d.n!);
      case 'g-count': c.send({ k: 'count', n: +d.n! }); return false;
      case 'g-lock': if (this.n) c.send({ k: 'lock', n: this.n }); return false;
      case 'g-open': this.n = v.you ? v.you.guess : 0; this.fresh = true; c.send({ k: 'open' }); return true;
      case 'g-off': if (!this.sure) { this.sure = true; return true; } this.sure = false; c.send({ k: 'off' }); return true;
      case 'g-bonus': if (this.n) c.send({ k: 'dial', n: this.n }); c.send({ k: 'bonus', w: d.w }); return false;
    }
    return false;
  }
}
