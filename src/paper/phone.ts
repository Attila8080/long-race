// Paper Chain on a player's phone. In the chain: bank or carry on, then answer. Out of it: answer along, vote, race for the tape.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { LADDER, SHOTS, finalScore, type PubPlayer, type View } from './engine';
import { sounds } from './sound';
import { COLOURS, SCENE, SIDE, dollUrl, headUrl, type Mood } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? COLOURS[p.hue % COLOURS.length] : SIDE[p.side] || '#8d6f78');

export class PaperPhone implements PhoneGame<View> {
  start = SCENE; tapped = ''; choice = -1; at = '';
  rules = `<p><b>Build the chain.</b> You answer in turn, against the clock. Each right answer in a row makes the paper chain longer: ${LADDER.slice(0, 5).join(', ')} metres and up, to ${LADDER[LADDER.length - 1]}.</p>
    <p><b>Bank it.</b> A wrong answer tears the chain. When your turn comes you can bank what's there first, and then it's safe.</p><p><b>Snip.</b> After each round everyone votes for the flimsiest link, and Madam Snip cuts them out.</p>
    <p><b>The scraps.</b> Snipped players keep answering on their phones, share one vote, and race for the sticky tape that puts one of them back.</p><p><b>The end.</b> Solo: the last two get ${SHOTS} questions each, and the winner keeps the whole chain. In sides: the longest chain wins. If the other side tears theirs and more of you knew the answer than didn't, you pinch it.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">One chain, one winner.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="psides">${v.sides.map((s, i) => btn('side', s.name, 'pside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="pme"><button data-a="g-doll" aria-label="Change your paper doll"><img src="${dollUrl(me.doll, colour(v, me), 'happy')}" alt=""></button><div><b>${esc(me.name)}</b><small>Tap your doll to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="pwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="pwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">In the chain</label><div class="pwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">Your questions</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Same as everyone</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Easier ones<small>Good for little ones</small></button></div></div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); const at = v.phase.k + ('at' in v.phase ? v.phase.at : 0) + (v.you && v.you.tape ? v.you.tape.n : ''), y = v.you, r = v.run;
    if (at !== this.at) { this.at = at; this.tapped = ''; this.choice = -1; const mine = y && ((v.phase.k === 'ready' && r && r.who === y.rid) || (v.phase.k === 'ask' && v.q && v.q.who === y.rid && was && was.phase.k !== 'ready') || y.can.length); if (mine) { scrollTo(0, 0); try { navigator.vibrate?.(120); } catch { /* */ } } }
  }

  // ---------- pieces ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}"><img src="${headUrl(p.doll, colour(v, p))}" alt="">${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  timer(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  /** the round's own clock, which stops while an answer is marked */
  clock(v: View) { const r = v.run!; return r.ticking ? `<span class="pclock" data-until="${r.from + r.left}" data-fmt="{s}"></span>` : `<span class="pclock">${Math.ceil(r.left / 1000)}</span>`; }
  strip(v: View) { const r = v.run!; return `<div class="pstrip"><div><small>Chain</small><b>${r.chain ? LADDER[r.chain - 1] : 0} m</b></div>${this.clock(v)}<div><small>Banked</small><b>${r.banked} m</b></div></div>`; }
  opts(o: string[], act: string, t: string, ok = -1, mine = -1) { return `<div class="popts">${o.map((x, i) => btn(act, esc(x), 'popt' + (ok >= 0 ? (i === ok ? ' yes' : i === mine ? ' no' : ' dull') : mine === i ? ' picked' : mine >= 0 ? ' dull' : ''), `data-n="${i}" data-t="${esc(t)}" ${ok >= 0 || mine >= 0 ? 'disabled' : ''}`)).join('')}</div>`; }
  people(v: View, l: string[], act: string, mine: string) { return `<div class="ppick">${l.map(r => { const p = v.players.find(q => q.rid === r)!; return btn(act, `<img src="${headUrl(p.doll, colour(v, p))}" alt=""><b>${esc(p.name)}</b>`, mine === r ? 'on' : '', `data-r="${r}"`); }).join('')}</div>`; }
  pic(v: View, r: string, mood: Mood) { const p = v.players.find(q => q.rid === r)!; return `<img class="pbig" src="${dollUrl(p.doll, colour(v, p), mood)}" alt="">`; }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your place…</p></div>' };
    const s = v.sides.find(x => x.id === me.side), y = v.you, bar = `<div class="pbar" style="--c:${colour(v, me)}"><img src="${headUrl(me.doll, colour(v, me))}" alt=""><div><b>${esc(me.name)}</b><small>${me.out ? 'In the scraps box' : s ? s.name : 'In the chain'}</small></div><span><b>${s ? s.total : v.total} m</b><small>${s ? s.name : 'to win'}</small></span></div>`;
    return { key: JSON.stringify([v.phase, v.you, this.choice, this.tapped, v.vote ? [v.vote.left && y.vote ? v.vote.left : 0, v.vote.cards.length] : 0, v.tape && !y.tape ? v.tape : 0, v.waiting && y.back ? v.waiting : 0, me.out]), body: bar + this.main(v, me) };
  }
  main(v: View, me: PubPlayer): string {
    const y = v.you!, r = v.run, q = v.q, k = v.phase.k, mine = v.sides.find(s => s.id === me.side), line = `<p class="pline">${esc(v.line)}</p>`;
    switch (k) {
      case 'intro': return `<div class="prompt huge">${mine ? `You're on ${mine.name}` : 'Hold hands'}</div>${mine ? `<div class="pwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}${line}`;
      case 'roundintro': { const s = v.sides.find(x => x.id === r!.side), on = !s || s.id === me.side; return `<div class="prompt huge">${s ? `${s.name}' turn` : `Round ${v.round}`}</div><p class="sub lg">${me.out ? 'Answer along on here. You could still get back in.' : !on ? "Answer along on here. If they tear their chain and most of you knew it, you pinch it." : r!.who === me.rid ? 'You go first!' : `${this.nm(v, r!.who)} goes first.`}</p><p class="sub lg">${r!.secs} seconds on the clock.${r!.double ? ' Everything counts double.' : ''}</p>`; }
      case 'ready': { const n = LADDER[r!.chain - 1]; return this.strip(v) + (r!.who === me.rid ? `<div class="prompt huge">Your turn</div>${this.tapped ? '<p class="sub lg">Right you are…</p>' : `${btn('bank', `Bank ${n} m`, 'big pbank')}${btn('go', 'Carry on', 'big')}<p class="sub">Get the next one right and it grows to ${LADDER[r!.chain]} m.</p>`}` : `<div class="prompt huge">${this.nm(v, r!.who)} is up next</div><p class="sub lg">Bank ${n} m, or carry on?</p>`); }
      case 'ask': case 'mark': {
        if (!q) return ''; const my = q.who === me.rid, done = k === 'mark', top = v.fin ? this.score(v) : this.strip(v), card = `<div class="pq"><small>${my ? 'Your question' : `${this.nm(v, q.who)}'s question`}</small>${esc(q.t)}</div>`;
        if (my) return `${top}${card}${this.opts(q.opts, 'answer', q.t, q.ok, done ? q.pick : this.choice)}${done ? `<div class="prompt ${q.pick === q.ok ? 'good' : 'bad'}">${q.pick === q.ok ? 'Right!' : q.pick < 0 ? 'Too slow!' : 'Wrong!'}</div>` : v.fin ? this.timer(v) : ''}`;
        if (y.along) return `${top}${card}${this.opts(q.opts, 'answer', q.t, q.ok, this.choice)}<p class="sub">${done ? (v.last.pinch && !v.fin ? `Torn! ${v.last.pinch} m pinched` : y.hit === null ? 'Too slow that time' : y.hit ? `Got it. ${y.glue} right from the side` : 'Not this time') : 'Answer along. Nobody sees this but you.'}</p>`;
        return `${top}${card}<div class="popts still">${q.opts.map((x, i) => `<div class="popt${done ? (i === q.ok ? ' yes' : i === q.pick ? ' no' : ' dull') : ''}">${esc(x)}</div>`).join('')}</div><p class="sub">${done ? '' : 'No helping. She can hear you.'}</p>`;
      }
      case 'time': return `<div class="prompt huge">${r!.why === 'full' ? 'A whole chain!' : 'Time!'}</div><div class="pnum">${r!.banked * (r!.double ? 2 : 1)} m<small>${r!.double ? 'banked, counted double' : 'banked'}</small></div>${line}${y.stat.asked ? `<p class="sub">You got ${y.stat.right} right out of ${y.stat.asked}${y.stat.banked ? ` and banked ${y.stat.banked} m` : ''}.</p>` : ''}`;
      case 'vote': {
        const s = v.sides.find(x => x.id === v.vote!.side); if (!y.can.length) return `<div class="prompt huge">${s ? `${s.name} banked less` : 'Votes are being cast'}</div><p class="sub lg">${s ? 'So they lose one of their own.' : ''}</p>`;
        return `<div class="prompt">Who is the flimsiest link?</div>${me.out ? '<p class="sub">You scraps share one vote between you.</p>' : ''}${this.people(v, y.can, 'vote', y.vote)}${y.vote ? `<p class="sub lg">${v.vote!.left ? `Waiting for ${v.vote!.left} more. You can change your mind.` : ''}</p>` : this.timer(v)}`;
      }
      case 'votes': { const n = v.vote!.cards.filter(x => x.to === me.rid).length, l = v.vote!.cards; return `<div class="prompt huge">${me.out || (v.vote!.side && v.vote!.side !== me.side) ? 'The votes' : n ? `${n} ${n === 1 ? 'vote' : 'votes'} for you` : 'None for you. Yet.'}</div><div class="pcards">${l.map(x => `<div><span>${x.by === 'scraps' ? 'The scraps' : this.nm(v, x.by)}</span><b>${this.nm(v, x.to)}</b></div>`).join('')}</div>`; }
      case 'tie': return y.can.length ? `<div class="prompt huge">It's a tie</div><p class="sub lg">You were the strongest link, so you decide. Who gets snipped?</p>${this.people(v, y.can, 'judge', '')}${this.timer(v)}` : `<div class="prompt huge">It's a tie</div><p class="sub lg">${this.nm(v, v.vote!.judge)} was the strongest link, and decides.</p>`;
      case 'snip': { const g = v.vote!.going; return g === me.rid ? `<div class="prompt huge">Snip, snip</div>${this.pic(v, g, 'sad')}${line}<p class="sub lg">You're a scrap now, but not out of it. Keep answering on here.</p>` : `<div class="prompt huge">${this.nm(v, g)} is snipped</div>${this.pic(v, g, 'sad')}${line}`; }
      case 'tapeintro': return `<div class="prompt huge">Sticky tape!</div><p class="sub lg">${me.out ? 'Five quick questions. The best scrap is stuck back in the chain.' : 'The scraps are racing to get back in.'}</p>`;
      case 'tape': return y.tape ? `<div class="srow"><p>Question ${y.tape.n + 1} of ${v.tape!.of}</p>${this.timer(v)}</div><div class="pq">${esc(y.tape.t)}</div>${this.opts(y.tape.opts, 'tape', y.tape.t, -1, this.choice)}` : `<div class="prompt huge">${me.out ? 'All done!' : 'The scraps are racing'}</div><div class="pcards">${v.tape!.racers.map(x => `<div><span>${this.nm(v, x.rid)}</span><b>${x.n} of ${v.tape!.of}</b></div>`).join('')}</div>`;
      case 'tapeshow': { const b = v.tape!.back; return `<div class="prompt huge">${b.includes(me.rid) ? "You're back in!" : b.length ? `${b.map(x => this.nm(v, x)).join(' and ')} ${b.length > 1 ? 'are' : 'is'} back` : 'Nobody made it'}</div>${b.length ? this.pic(v, b.includes(me.rid) ? me.rid : b[0], 'happy') : ''}<div class="pcards">${v.tape!.racers.map(x => `<div><span>${this.nm(v, x.rid)}</span><b>${x.right} right</b></div>`).join('')}</div>`; }
      case 'finalintro': { const f = v.fin!; return v.solo ? `<div class="prompt huge">${f.ends.includes(me.rid) ? "You're in the final" : `${this.nm(v, f.ends[0])} v ${this.nm(v, f.ends[1])}`}</div><p class="sub lg">${SHOTS} questions each. The winner takes ${v.total} m of chain.</p>${line}` : `<div class="prompt huge">The last stretch</div><p class="sub lg">${SHOTS} questions a side, and each right answer is worth ${f.worth} m.</p>${line}`; }
      case 'back': return y.can.length ? `<div class="prompt">Who will win?</div><p class="sub">Back somebody in secret.</p>${this.people(v, y.can, 'back', y.back)}${y.back ? '' : this.timer(v)}` : '<div class="prompt huge">Deep breath</div><p class="sub lg">The scraps are deciding who to back.</p>';
      case 'over': {
        const won = v.solo ? v.winner === me.rid : v.winner === me.side, name = v.solo ? this.nm(v, v.winner) : v.sides.find(s => s.id === v.winner)!.name, n = v.solo ? v.total : v.sides.find(s => s.id === v.winner)!.total;
        return `<div class="prompt huge">${won ? (v.solo ? 'You win!' : `${name} win!`) : `${name} ${v.solo ? 'wins' : 'win'}`}</div>${v.solo ? this.pic(v, v.winner, 'happy') : ''}<div class="pnum">${n} m<small>of paper chain${v.record ? '. The longest yet!' : ''}</small></div>${y.back ? `<p class="sub lg">You backed ${this.nm(v, y.back)}. ${y.back === v.winner ? 'Good eye!' : 'Oh well.'}</p>` : ''}<div class="pcards">${v.awards.map(a => `<div><span>${a.t}</span><b>${this.nm(v, a.who)}<small>${a.n}</small></b></div>`).join('')}</div>`;
      }
    }
    return '';
  }
  score(v: View) { const f = v.fin!; return `<div class="pfin">${([0, 1] as const).map(i => `<div class="${f.turn === i ? 'on' : ''}"><b>${v.solo ? this.nm(v, f.ends[i]) : v.sides[i].name}</b><i>${f.marks[i].slice(-6).map(m => (m ? '✓' : '✗')).join(' ') || '·'}</i><span>${finalScore(f, i)}${v.solo ? '' : ' m'}</span></div>`).join('')}</div>`; }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; switch (a) {
      case 'g-doll': c.send({ k: 'doll' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-bank': case 'g-go': { const k = a.slice(2); c.send({ k }); this.hold(k, c); return true; }
      case 'g-answer': case 'g-tape': this.choice = +d.n!; c.send({ k: a.slice(2), n: +d.n!, t: d.t }); if (v.you && !(a === 'g-answer' && v.you.along)) this.retry(c); return true;
      case 'g-vote': case 'g-judge': case 'g-back': c.send({ k: a.slice(2), r: d.r }); return false;
    } return false;
  }
  /** give the buttons back if the message got lost */
  hold(k: string, c: PhoneCtx) { const at = this.at; this.tapped = k; setTimeout(() => { if (this.at === at && this.tapped) { this.tapped = ''; c.render(); } }, 2000); }
  retry(c: PhoneCtx) { const at = this.at; setTimeout(() => { if (this.at === at && this.choice >= 0) { this.choice = -1; c.render(); } }, 2500); }
}
