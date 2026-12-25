// Top of the Tree on a player's phone: vote, predict, answer, help, overrule, poach. One thing to do at a time, and never a hint
// about whether an answer is right before the light on the TV has got there.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { LADDER, SAFE, FINAL, HELPER, POACH, SPOT_ON, CLOSE, STANDING, type PubPlayer, type View } from './engine';
import { sounds } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff6b5e', '#58b8ff', '#ffd15c', '#ff9ecb', '#8fdd6a', '#c3a5ff', '#ffa53d', '#7fe0d4'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.slice().sort((a, b) => (a.rid < b.rid ? -1 : 1)).findIndex(q => q.rid === p.rid) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#6f8fbf');
const box = () => document.getElementById('tanswer') as HTMLInputElement | null;

export class TreePhone implements PhoneGame<View> {
  start = SCENE; text = ''; sent = ''; ctx: PhoneCtx | null = null; wired = false; job = '';
  rules = `<p><b>Climb.</b> One player at a time fills in a top ten list. ${SAFE} right answers score ${LADDER[SAFE]} points, and all ten score ${LADDER[10]}. One slip is forgiven. A second loses the lot, so stop while you can.</p>
    <p><b>Help.</b> Before the fifth answer, the climber can ask a teammate, and a teammate can overrule the climber once. On your own you get a clue instead.</p>
    <p><b>Predict and poach.</b> Everyone else secretly predicts how high the climber gets, and the other side poaches answers that were missed.</p><p><b>The final.</b> One list, everyone in turn. Miss and you're out. If you reached ${SAFE} in a climb you get a spare life.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="tsides">${v.sides.map((s, i) => btn('side', s.name, 'tside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="tme"><button class="tbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="twho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="twho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="twho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to answer?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Type it</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  /** what this phone is being asked to do: the box is kept while that stays the same, so nobody loses what they were typing */
  task(v: View, me: string): string {
    const p = v.phase, y = v.you; if (!y || !('at' in p)) return p.k;
    if (y.vote.length || p.k === 'guess') return p.k + p.at;
    if ((p.k === 'climb' || p.k === 'turn') && p.by === me) return p.k + p.at;
    if ((p.k === 'ask' || p.k === 'boss') && p.who === me) return p.k + p.at;
    if (y.canBoss) return 'canboss'; if (y.poacher) return p.k === 'poach' ? 'poach' : 'early' + v.round!.n;
    return '';
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.wire(); if (was) sounds(v, was, c.rid);
    const job = this.task(v, c.rid), moved = job !== this.job, y = v.you, again = !!y && !!was && !!was.you && y.noteN !== was.you.noteN; this.job = job;
    if (moved || again) { if (moved && !(job === 'poach')) this.text = ''; this.sent = ''; const b = box(); if (b && document.activeElement === b) b.blur(); }
    if (moved && job && !/^early|lobby|over/.test(job)) { scrollTo(0, 0); try { navigator.vibrate?.(job === 'canboss' ? [80, 60, 80] : 160); } catch { /* */ } }
  }
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('input', e => { if ((e.target as HTMLElement).id === 'tanswer') this.text = (e.target as HTMLInputElement).value; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'tanswer') { e.preventDefault(); (document.querySelector('[data-a=g-say]') as HTMLButtonElement | null)?.click(); } });
  }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid), y = v.you; this.ctx = c;
    if (!me || (!y && v.phase.k !== 'intro')) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const side = v.sides.find(s => s.id === me.side), f = v.round && v.round.final && v.phase.k !== 'over';
    const bar = `<div class="tbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? side.name : 'Solo'}${f ? (me.out ? ', out' : me.lives > 1 ? ', one spare life' : '') : ''}</small></div><span><b>${me.pts}</b><small>your points</small></span></div>`;
    // while others are at work a poacher's box must not be redrawn under their thumbs, so only what matters to them is in the key
    const quiet = y && this.task(v, c.rid).slice(0, 5) === 'early', r = v.round;
    const key = quiet ? ['early', r!.n, y!.poach, y!.noteN, y!.note, this.sent, y!.choices.join(), me.pts].join('|') : [v.v, this.sent].join('|');
    return { key, body: bar + (y && r ? this.main(v, me) : this.intro(v, me)) };
  }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? (this.ctx && r === this.ctx.rid ? 'you' : esc(p.name)) : 'nobody'; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  intro(v: View, me: PubPlayer) {
    const s = v.sides.find(x => x.id === me.side);
    return `<div class="prompt huge">${s ? `You're with the ${s.name}` : 'Everyone for themselves'}</div>${s ? `<div class="twho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}<p class="sub lg">Ten answers on every tree. Who dares climb to the star?</p>`;
  }
  /** a box to type in, or some choices to tap */
  ask(v: View, label: string) {
    const y = v.you!, note = y.note ? `<p class="tnote">${esc(y.note)}</p>` : '';
    if (this.sent) return '<p class="sub lg">Sending…</p>';
    if (v.players.find(p => p.rid === y.rid)!.help) return y.choices.length ? `${note}<div class="tchoices">${y.choices.map(t => btn('choose', esc(t), 'tchoice', `data-t="${esc(t)}"`)).join('')}</div>` : '<p class="sub lg">Getting your choices…</p>';
    return `${note}<input class="inp" id="tanswer" maxlength="40" autocomplete="off" autocorrect="on" enterkeyhint="send" placeholder="Type an answer" aria-label="Your answer" value="${esc(this.text)}">${btn('say', label)}`;
  }
  /** how the climber is doing: ten dots, the fifth one marked */
  steps(v: View) { const r = v.round!; return `<div class="tsteps">${LADDER.slice(1).map((_, i) => `<i class="${i < r.right ? 'on' : ''}${i === SAFE - 1 ? ' safe' : ''}"></i>`).join('')}</div>`; }

  main(v: View, me: PubPlayer): string {
    const y = v.you!, r = v.round!, ph = v.phase, up = r.by === me.rid, q = r.q ? `<div class="tq">${esc(r.q)}</div>` : '', team = v.sides.find(s => s.id === r.side), pays = v.sides.find(s => s.id === me.side)?.pays || { spot: SPOT_ON, close: CLOSE, poach: POACH, stand: STANDING }, look = `<p class="sub lg">Look at ${where.name}</p>`;
    if (y.poacher && ph.k !== 'poach' && ph.k !== 'ended') return `${q}<div class="prompt">Get a poach ready</div><p class="sub">When the climb is over, a missed answer is worth ${pays.poach} points. Keep it to yourself!</p>${y.poach ? `<p class="sub lg">Your idea: <b class="tgold">${esc(y.poach)}</b></p>` : ''}${this.ask(v, y.poach ? 'Change it' : 'Save it')}`;
    switch (ph.k) {
      case 'round': return `<p class="sub">Climb ${r.n + 1} of ${r.of}</p><div class="prompt huge">${v.solo ? (up ? "It's your climb" : `${this.nm(v, r.by)} climbs next`) : `${team!.name} climb next`}</div>`;
      case 'choose': return up ? `<div class="prompt">You're climbing. Which list?</div><div class="tchoices">${r.cats.map((x, i) => btn('pick', esc(x), 'tchoice', `data-i="${i}"`)).join('')}</div>${this.clock(v)}` : `<div class="prompt huge">${this.nm(v, r.by)} is choosing a list</div>`;
      case 'vote':
        if (!y.vote.length) return `<div class="prompt huge">${esc(r.cat)}</div><p class="sub lg">${team!.name} are choosing their climber.</p>`;
        return `<div class="prompt">Who climbs for<br><b class="tgold">${esc(r.cat)}</b>?</div><div class="tchoices">${y.vote.map(x => { const p = v.players.find(z => z.rid === x)!; return btn('vote', `<i>${faceImg(p.icon, colour(v, p))}</i>${x === me.rid ? 'Me!' : esc(p.name)}`, 'tchoice' + (y.voted === x ? ' on' : ''), `data-r="${x}"`); }).join('')}</div><p class="sub">${y.voted ? 'Voted. You can still change your mind.' : 'Nobody sees who you vote for.'}</p>${this.clock(v)}`;
      case 'picked': return up ? `<div class="prompt huge">Up you go!</div><p class="sub lg">Your list: ${esc(r.cat)}</p>` : `<div class="prompt huge">${this.nm(v, r.by)} is climbing</div><p class="sub lg">${esc(r.cat)}</p>`;
      case 'guess': return up ? `<div class="prompt huge">Get ready to climb</div><p class="sub lg">The others are predicting how high you'll get.</p>`
        : `<div class="prompt">How many will ${this.nm(v, r.by)} get?</div><p class="sub">List: <b class="tgold">${esc(r.cat)}</b></p><div class="tnums">${Array.from({ length: 11 }, (_, n) => btn('guess', String(n), 'tnum' + (y.guess === n ? ' on' : ''), `data-n="${n}"`)).join('')}</div><p class="sub">${y.guess >= 0 ? `You said ${y.guess}. Nobody sees it until the climb is over.` : `Spot on: ${pays.spot} points. One out: ${pays.close}.`}</p>${this.clock(v)}`;
      case 'climb': {
        if (!up) return `${q}${this.steps(v)}<div class="prompt">${this.nm(v, ph.by)} is thinking</div><p class="sub lg">${me.side === r.side ? (r.right < SAFE ? 'Stay ready. They may ask you, and you can overrule once.' : "They're past five, so they're on their own.") : ''}</p>`;
        const worth = LADDER[r.right], next = LADDER[Math.min(10, r.right + 1)], asks = v.sides.find(s => s.id === me.side);
        return `${q}${this.steps(v)}<p class="sub">${r.right} right. ${r.spare ? 'One slip is forgiven.' : '<b class="tred">No slips left!</b>'}</p>${y.idea ? `<button class="tidea" data-a="g-choose" data-t="${esc(y.idea.t)}"><b>${esc(y.idea.t)}</b><small>${esc(y.idea.name)}'s idea. Tap to use it</small></button>` : ''}${r.clue ? `<p class="tclue">${esc(r.clue)}</p>` : ''}${this.ask(v, 'Say it')}
          ${y.canStop && !this.sent ? btn('stop', `Stop and keep ${worth}<small>${r.right < 10 ? `The next one makes it ${next}. ${r.spare ? '' : 'A slip makes it nothing.'}` : ''}</small>`, 'big alt') : ''}
          ${!this.sent && y.mates.length ? `<label class="fld">Ask a teammate (${asks!.asks} left this game)</label><div class="twho">${y.mates.map(x => btn('ask', `${(p => faceImg(p.icon, colour(v, p)))(v.players.find(p => p.rid === x)!)} ${esc(v.players.find(p => p.rid === x)!.name)}`, 'task', `data-r="${x}"`)).join('')}</div>` : ''}${!this.sent && y.canClue ? btn('clue', 'Give me a clue<small>Once per climb, before the fifth answer</small>', 'big alt') : ''}${this.clock(v)}`;
      }
      case 'ask': return ph.who === me.rid ? `${q}<div class="prompt">${this.nm(v, ph.by)} asks you!</div><p class="sub">They can use your answer or not. If it's right, you get ${HELPER} points.</p>${this.ask(v, 'Send it')}${this.clock(v)}` : `${q}<div class="prompt huge">Asking ${this.nm(v, ph.who)}…</div>`;
      case 'said': return y.canBoss ? `${q}<div class="prompt">${this.nm(v, ph.by)} says</div><div class="prompt huge">“${esc(ph.text)}”</div><button class="tboss" data-a="g-boss">Overrule!</button><p class="sub">Once per climb. If they were right, that answer is lost. ${this.clock(v)}</p>` : `${q}<div class="prompt huge">“${esc(ph.text)}”</div>${up && ph.risk ? '<p class="sub lg">Will anyone overrule you?</p>' : look}`;
      case 'boss': return ph.who === me.rid ? `${q}<div class="prompt">Not “${esc(ph.text)}”? What, then?</div>${this.ask(v, 'Say this instead')}${this.clock(v)}` : `${q}<div class="prompt huge">Overruled!</div><p class="sub lg">${this.nm(v, ph.who)} doesn't like “${esc(ph.text)}”.</p>`;
      case 'thrown': case 'judge': case 'tried': return `${q}<div class="prompt huge">${ph.text ? `“${esc(ph.text)}”` : 'Out of time'}</div>${look}`;
      case 'ended': return `<div class="prompt huge">${r.end === 'fall' ? (up ? 'You fell!' : `${this.nm(v, r.by)} fell!`) : r.end === 'full' ? 'All ten!' : `${up ? 'You stop' : `${this.nm(v, r.by)} stops`} at ${r.right}`}</div>${this.gain(v, me)}`;
      case 'poach':
        if (!y.poacher) return `${q}<div class="prompt huge">Hands off our tree!</div><p class="sub lg">The others are poaching what was missed.</p>`;
        if (y.locked) return `${q}<div class="prompt huge">${y.poach ? `“${esc(y.poach)}”` : 'No poach this time'}</div><p class="sub lg">Locked in.</p>`;
        return `${q}<div class="prompt">Poach one that was missed</div>${y.poach && !this.sent ? btn('choose', `Go with “${esc(y.poach)}”`, 'big', `data-t="${esc(y.poach)}"`) : ''}${this.ask(v, 'Poach it')}${this.sent ? '' : btn('pass', 'I have nothing', 'tlink')}${this.clock(v)}`;
      case 'poached': { const mine = ph.list.find(x => x.rid === me.rid); return `${q}<div class="prompt huge">${mine ? (mine.hit >= 0 ? 'Poached!' : 'Not on the list') : 'Who poached what?'}</div>${look}`; }
      case 'reveal': case 'score': return `<div class="prompt huge">${ph.k === 'score' ? 'That climb is over' : 'The ones nobody got'}</div>${this.gain(v, me)}`;
      case 'finalintro': return `<div class="prompt huge">The final</div><p class="sub lg">One list, everyone in turn. ${FINAL} points an answer. Miss and you're out.</p><div class="tpay">${me.lives > 1 ? 'Two lives<small>because you reached five in a climb</small>' : 'One life<small>so choose carefully</small>'}</div>`;
      case 'turn': return ph.by === me.rid ? `${q}<div class="prompt">Your turn!</div><p class="sub">${me.lives > 1 ? 'You have a spare life.' : '<b class="tred">Miss, and you\'re out.</b>'}</p>${this.ask(v, 'Say it')}${this.clock(v)}` : `${q}<div class="prompt huge">${this.nm(v, ph.by)} to answer</div><p class="sub lg">${me.out ? "You're out. No helping!" : 'Think of a few. Your turn is coming.'}</p>`;
      case 'finalshow': return `<div class="prompt huge">${r.kept.includes(me.rid) ? 'Still standing!' : 'What a climb'}</div>${r.kept.includes(me.rid) ? `<p class="sub lg">${pays.stand} points for staying in.</p>` : ''}${this.gain(v, me)}`;
      case 'over': {
        const best = Math.max(...v.players.map(p => p.pts)), star = me.pts === best, top = Math.max(...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${v.solo ? (star ? "You're the star!" : 'Good climbing') : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div><div class="tpay">${me.pts}<small>${star && !v.solo ? "points. You're the star of the tree!" : 'points of your own'}</small></div>`;
      }
    }
    return '';
  }
  gain(v: View, me: PubPlayer) {
    const r = v.round!, g = r.got[me.rid] || 0, n = r.guesses[me.rid], said = n !== undefined && v.phase.k !== 'finalshow' ? `<p class="sub">You predicted ${n}${Math.abs(n - r.right) === 0 ? '. Spot on!' : Math.abs(n - r.right) === 1 ? '. One out.' : '.'}</p>` : '';
    return (g ? `<div class="tpay">+${g}<small>points this time</small></div>` : '<p class="sub lg">Nothing for you this time.</p>') + said;
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-vote': c.send({ k: 'vote', r: d.r }); return false;
      case 'g-pick': c.send({ k: 'choose', i: +d.i! }); return false;
      case 'g-guess': c.send({ k: 'guess', n: +d.n! }); return false;
      case 'g-stop': c.send({ k: 'stop' }); return false;
      case 'g-ask': c.send({ k: 'ask', r: d.r }); return false;
      case 'g-clue': c.send({ k: 'clue' }); return false;
      case 'g-boss': c.send({ k: 'boss' }); return false;
      case 'g-pass': c.send({ k: 'pass' }); return false;
      case 'g-say': { const t = this.text.trim(); if (!t) { box()?.focus(); return false; } this.say(v, t); return true; }
      case 'g-choose': this.say(v, d.t!); return true;
    }
    return false;
  }
  /** send an answer, and hold the box until the host replies (or give it back if the message got lost) */
  say(v: View, t: string) {
    const c = this.ctx!, poach = !!v.you?.poacher, keep = this.text; c.send({ k: poach ? 'poach' : 'answer', t }); box()?.blur(); this.text = '';
    const tag = (this.sent = t + Math.random()); setTimeout(() => { if (this.sent === tag) { this.sent = ''; if (!poach) this.text = keep; c.render(); } }, poach ? 700 : 2500);
  }
}
