// Champions on a player's phone: vote, bet, buzz, answer. One thing to do at a time, and nothing on it that gives the board away.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { STAKES, FINAL_N, DUEL, purseFor, type PubPlayer, type View } from './engine';
import { sounds, REVEAL } from './sound';
import { SCENE } from './scene';
import { CAST, faceUrl, figureUrl, type Mood } from '../party/cast';
import { treatUrl } from './props';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff6458', '#5aa6ff', '#ffc95c', '#ff9ecb', '#9fdc5c', '#c3a5ff', '#ffa03d', '#7fe0d4'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.indexOf(p) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#7f79b5');
/** a player's face, and their whole character */
const face = (v: View, p: PubPlayer) => `<img class="cface" alt="" src="${faceUrl(p.icon, colour(v, p))}">`;
const body = (v: View, p: PubPlayer, mood: Mood, hat = false, cls = '') => `<img class="cfig ${cls}" alt="" src="${figureUrl(p.icon, colour(v, p), mood, hat)}">`;
const pay = (n: number, small: string) => `<div class="cpay ${n >= 0 ? 'up' : 'down'}">${n > 0 ? `<i>${[0, 5, 1].map(k => `<img alt="" src="${treatUrl(k)}">`).join('')}</i>` : ''}${n >= 0 ? '+' : '−'}${Math.abs(n)}${small ? `<small>${small}</small>` : ''}</div>`;
const box = () => document.getElementById('canswer') as HTMLInputElement | null;

export class ChampionsPhone implements PhoneGame<View> {
  start = SCENE;
  text = ''; buzzed = false; sent = ''; on = ''; ctx: PhoneCtx | null = null; view: View | null = null; wired = false; at = ''; pts = 0; told = true;
  rules = `<p><b>Vote.</b> You only see the category. Each side secretly picks who goes up.</p><p><b>Bet.</b> Everyone else secretly bets on who wins the head to head. Yes, you can bet against your own side.</p>
    <p><b>Play.</b> The winner's side fills in the rest of the board. Three strikes and the others can steal the lot.</p><p><b>Shine.</b> If your side wins the pot, the answers you gave are yours and the rest is shared. What's in your purse counts for your side at the end. One side wins, and so does one star.</p>
    <p>The boards are our own top answers, not a real poll, so do argue.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => `<span style="--c:${colour(v, p)}">${face(v, p)}${esc(p.name)}</span>`).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="csides">${v.sides.map((s, i) => btn('side', s.name, 'cside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="cme"><button class="cbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="You are the ${CAST[me.icon].toLowerCase()}. Change character">${body(v, me, 'happy')}</button><div><b>${esc(me.name)}</b><small>${CAST[me.icon]}. Tap to change character</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="cwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="cwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="cwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to answer?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Type it</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.view = v; this.wire(); if (was) sounds(v, was, c.rid);
    const y = v.you, y0 = was && was.you, k = v.phase.k + ('at' in v.phase ? v.phase.at : 0);
    const typing = (x: View | null) => (x && x.you ? (x.you.stealer ? 'steal' + x.round!.n : x.phase.k === 'final' ? 'final' : (x.phase.k === 'answer' || x.phase.k === 'board') && x.phase.by === c.rid ? 'go' + x.phase.at : x.phase.k) : '');
    const again = y && y0 && y.noteN !== y0.noteN, moved = typing(v) !== typing(was);
    if (k !== this.at) { this.at = k; this.sent = ''; this.on = ''; }
    // a buzz the host has just confirmed keeps the box (and the keyboard) that opened with it
    const kept = this.buzzed && v.phase.k === 'answer' && v.phase.by === c.rid;
    if ((moved && !kept) || again) { if (moved) this.text = ''; this.sent = ''; const b = box(); if (b && document.activeElement === b) b.blur(); }
    if (kept) { const t = document.querySelector<HTMLElement>('.timer'); if (t) { t.dataset.until = String(v.until); t.dataset.fmt = '{s}s'; } }
    if (v.phase.k !== 'buzz') this.buzzed = false;
    const ideas = document.getElementById('cideas'); if (ideas && y) ideas.innerHTML = this.ideas(v);
    const need = (x: View | null) => !!x && !!x.you && ((x.you.vote.length > 0 && !x.you.voted) || (x.you.betting && !x.you.bet) || ((x.phase.k === 'answer' || x.phase.k === 'board') && x.phase.by === c.rid) || (x.phase.k === 'ready' && x.round!.champs.includes(c.rid)) || (x.phase.k === 'steal' && !!x.you.stealer) || x.phase.k === 'final');
    if (need(v) && (!need(was) || moved)) { scrollTo(0, 0); try { navigator.vibrate?.(180); } catch { /* */ } }
  }
  /** the answer box: remember what is typed, and let the keyboard's Go key send it */
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('input', e => { if ((e.target as HTMLElement).id === 'canswer') this.text = (e.target as HTMLInputElement).value; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'canswer') { e.preventDefault(); (document.querySelector('[data-a=g-say]') as HTMLButtonElement | null)?.click(); } });
  }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid), y = v.you;
    if (!me || (!y && v.phase.k !== 'intro')) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const side = v.sides.find(s => s.id === me.side); if (v.phase.k !== 'said' && v.phase.k !== 'steals') this.pts = me.pts; // no peeking before the TV tells
    const bar = `<div class="cbar" style="--c:${colour(v, me)}">${face(v, me)}<div><b>${esc(me.name)}</b><small>${side ? side.name + (me.loan ? ' (on loan)' : '') : 'Solo'}</small></div><span><b>${this.pts}</b><small>your points</small></span></div>`;
    // the TV gets to say who is going up; phones only tell once it has
    const ph = v.phase; this.told = ph.k !== 'picked' || c.now() - ph.at > ((v.until - ph.at) * (REVEAL.v + 300)) / 6500;
    const key = [v.v, this.sent, this.on, this.buzzed, this.told].join('|');
    return { key, body: bar + (y ? this.main(v, me) : this.intro(v, me)) };
  }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? (this.ctx && r === this.ctx.rid ? 'you' : esc(p.name)) : 'nobody'; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  intro(v: View, me: PubPlayer) {
    const s = v.sides.find(x => x.id === me.side), us = v.players.filter(p => p.side === me.side).length;
    return `${body(v, me, 'happy', false, 'cbig')}<div class="prompt huge">${s ? `You're playing for ${s.name}` : 'Everyone for themselves'}</div>${s ? `<div class="cwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}<p class="sub lg">You start with a secret purse of ${purseFor(us, v.solo ? 0 : v.players.length - us)} to bet with. It counts at the end${s ? ', for your side too' : ''}.</p>`;
  }
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${face(v, p)}${esc(p.name)}</span>`; }
  versus(v: View) { const [a, b] = v.round!.champs; return a ? `<div class="cvs">${this.chip(v, a)}<em>v</em>${this.chip(v, b)}</div>` : ''; }
  ideas(v: View) { const l = v.you!.ideas; return l.length ? `<label class="fld">Whispered by your side. Tap one to use it.</label>${l.map(x => `<button class="cidea" data-a="g-use" data-t="${esc(x.t)}"><b>${esc(x.t)}</b><small>${esc(x.name)}</small></button>`).join('')}` : ''; }
  /** a box to type in, or some choices to tap */
  ask(v: View, label: string) {
    const y = v.you!, note = y.note && y.noteN ? `<p class="cnote">${esc(y.note)}</p>` : '';
    if (this.sent) return `<p class="sub lg">Sending…</p>`;
    if (y.choices.length) return `${note}<div class="cchoices${y.choices.length > 5 ? ' pair' : ''}">${y.choices.map(t => btn('choose', esc(t), 'cchoice', `data-t="${esc(t)}"`)).join('')}</div>`;
    const me = v.players.find(p => p.rid === y.rid)!; if (me.help) return '<p class="sub lg">Getting your choices…</p>';
    return `${note}<input class="inp" id="canswer" maxlength="40" autocomplete="off" autocorrect="on" enterkeyhint="send" placeholder="Type your answer" aria-label="Your answer" value="${esc(this.text)}">${btn('say', label)}`;
  }

  main(v: View, me: PubPlayer): string {
    const y = v.you!, r = v.round!, ph = v.phase, up = r.champs.includes(me.rid), mine = !!r.control && r.control === me.side, q = `<div class="cq">${esc(r.q)}</div>`;
    switch (ph.k) {
      case 'round': return `<p class="sub">Round ${r.n + 1} of ${r.of}${r.mult > 1 ? ', double points' : ''}</p><div class="prompt huge">${esc(r.cat)}</div>${r.swap.includes(me.rid) ? `<div class="ctwist">Swap! You play for ${esc(v.sides.find(s => s.id === me.side)!.name)} this round. What you win goes to ${this.nm(v, r.swap.find(x => x !== me.rid)!)}, and what they win goes to you.</div>` : `<p class="sub lg">${r.swap.length ? `Two players have swapped sides. Look at ${where.name}.` : 'Who is good at this?'}</p>`}`;
      case 'vote':
        if (!y.vote.length) return `<div class="prompt huge">${esc(r.cat)}</div><p class="sub lg">${v.solo ? 'The room is choosing.' : 'No vote needed on your side.'}</p>`;
        return `<div class="prompt">Who goes up for<br><b class="cgold">${esc(r.cat)}</b>?</div><div class="cchoices">${y.vote.map(x => { const p = v.players.find(z => z.rid === x)!; return btn('vote', `${face(v, p)}${x === me.rid ? 'Me!' : esc(p.name)}`, 'cchoice' + (y.voted === x ? ' on' : ''), `data-r="${x}"`); }).join('')}</div><p class="sub">${y.voted ? 'Voted. You can still change your mind.' : 'Nobody sees who you vote for.'}</p>${this.clock(v)}`;
      case 'picked': if (!this.told) return `<div class="prompt huge">${v.solo ? 'Going up…' : 'The votes are in…'}</div><p class="sub lg">Look at ${where.name}</p>`; return up ? `${body(v, me, 'happy', true, 'cbig')}<div class="prompt huge">It's you!</div><p class="sub lg">You're going up against ${this.nm(v, r.champs.find(x => x !== me.rid)!)}. Topic: ${esc(r.cat)}.</p>` : `<div class="prompt huge">Head to head</div>${this.versus(v)}`;
      case 'bet': {
        if (up) return `<div class="prompt huge">Get ready</div>${this.versus(v)}<p class="sub lg">The others are betting on you. Or against you.</p>`;
        const on = this.on || (y.bet ? y.bet.on : ''), max = Math.max(y.purse, STAKES[0]);
        return `<div class="prompt">Who will win?</div><div class="cchoices two">${r.champs.map(x => { const p = v.players.find(z => z.rid === x)!; return btn('beton', `${face(v, p)}${esc(p.name)}${!v.solo ? `<small>${v.sides.find(s => s.id === p.side)!.name}</small>` : ''}`, 'cchoice' + (on === x ? ' on' : ''), `data-r="${x}"`); }).join('')}</div>
          <p class="sub">Your secret purse: <b class="cgold">${y.purse}</b></p><div class="cstakes">${STAKES.map(n => btn('stake', String(n), 'cstake' + (y.bet && y.bet.stake === n ? ' on' : ''), `data-n="${n}" ${!on || n > max ? 'disabled' : ''}`)).join('')}</div>
          <p class="sub">${y.bet ? `${y.bet.stake} on ${this.nm(v, y.bet.on)}. Nobody else can see this.` : y.locked ? 'No bet from you this time.' : on ? (y.purse < STAKES[0] ? "Your purse is empty, so this one's on the house." : 'How much?') : 'Pick a side. Any side.'}</p>${!y.bet && !y.locked ? btn('nobet', 'No bet this time', 'clink') : ''}${this.clock(v)}`;
      }
      case 'ready': return up ? `<div class="prompt huge">Thumb ready…</div><div class="cbuzz off">Wait</div>` : `<div class="prompt huge">Here it comes</div>${this.versus(v)}`;
      case 'buzz':
        if (!up) return `${q}${this.versus(v)}<p class="sub lg">Who will buzz first? No shouting out!</p>`;
        if (!this.buzzed) return `${q}<button class="cbuzz" data-a="g-buzz">BUZZ</button>`;
        // straight to the box, inside the tap, so that phones agree to open the keyboard
        return `${q}<div class="prompt">You buzzed. What's your answer?</div>${me.help ? '<p class="sub lg">Getting your choices…</p>' : this.ask(v, 'Say it')}<p class="timer" data-until="${v.until}" data-fmt=""></p>`;
      case 'answer': case 'board':
        if (ph.by === me.rid) return `${q}<div class="prompt">${ph.k === 'board' ? 'Your go' : r.pot ? 'Can you beat that?' : "What's your answer?"}</div>${this.ask(v, 'Say it')}${this.clock(v)}`;
        if (y.stealer) return q + this.early(v);
        return `${q}<div class="prompt">${this.nm(v, ph.by)} ${ph.k === 'answer' ? 'is answering' : "is up"}</div>${mine && !v.solo ? '<p class="sub lg">Your side has the board. Help out loud if the room allows it.</p>' : this.versus(v)}`;
      case 'said': return `${q}${y.stealer ? this.early(v) : `<div class="prompt huge">${ph.text ? `“${esc(ph.text)}”` : 'Out of time'}</div><p class="sub lg">Look at ${where.name}</p>`}`;
      case 'won': {
        const b = y.betWon; return `${body(v, me, ph.by === me.rid || b > 0 ? 'happy' : up || b < 0 ? 'sad' : 'idle', up, 'cbig')}<div class="prompt huge">${ph.toss ? 'Nobody got one' : ph.by === me.rid ? 'You won it!' : `${this.nm(v, ph.by)} wins it`}</div>${ph.toss ? `<p class="sub lg">A coin toss gives ${this.nm(v, ph.by)} the board. All bets are off.</p>` : b ? pay(b, 'your secret bet') : ph.by === me.rid ? pay(DUEL, 'for the head to head') : ''}`;
      }
      case 'steal':
        if (!y.stealer) return `${q}<div class="prompt huge">Three strikes</div><p class="sub lg">Cross your fingers. They get one go at stealing ${r.pot * r.mult} points.</p>`;
        if (y.locked && y.stealer !== 'help') return `${q}<div class="prompt huge">“${esc(y.idea)}”</div><p class="sub lg">Locked in.</p>`;
        return `${q}<div class="prompt">${y.stealer === 'help' ? 'Whisper an idea to your champion' : `One answer steals ${r.pot * r.mult} points`}</div><div id="cideas">${this.ideas(v)}</div>${y.idea ? `<p class="sub">${y.stealer === 'help' ? 'Sent' : 'Your idea so far'}: <b class="cgold">${esc(y.idea)}</b></p>${y.stealer !== 'help' && !this.sent ? btn('use', `Go with “${esc(y.idea)}”`, 'big', `data-t="${esc(y.idea)}"`) : ''}` : ''}${this.ask(v, y.stealer === 'help' ? 'Whisper it' : 'Steal!')}${this.clock(v)}`;
      case 'steals': return `${q}<div class="prompt huge">Is it up there?</div><p class="sub lg">Look at ${where.name}</p>`;
      case 'reveal': case 'score': {
        const g = r.got[me.rid] || 0, w = v.sides.find(s => s.id === r.winner), glad = v.solo ? g > 0 : !!w && w.id === me.side; return `${q}${body(v, me, glad ? 'happy' : 'sad', false, 'cbig')}<div class="prompt huge">${v.solo ? (r.got[me.rid] ? 'Nicely done' : `${this.nm(v, r.winner)} takes it`) : w ? `${w.name} take ${r.pot * r.mult}` : ''}</div>${g ? pay(g, 'points of your own this round') : '<p class="sub lg">Nothing for you this round. Your turn will come.</p>'}`;
      }
      case 'finalintro': return `<div class="prompt huge">The final</div><p class="sub lg">Everyone at once, on your own. One question, ${FINAL_N} answers, one minute.</p><p class="sub lg">Topic: <b class="cgold">${esc(r.cat)}</b></p>`;
      case 'final': {
        const l = y.finals, list = l.map((t, i) => `<div class="cfin"><b>${esc(t)}</b>${y.done ? '' : `<button data-a="g-undo" data-i="${i}" aria-label="Remove ${esc(t)}">✕</button>`}</div>`).join('');
        if (y.done) return `${q}${list}<p class="sub lg">All locked in. Look at ${where.name}.</p>`;
        const left = FINAL_N - l.length; return `${q}<p class="sub">${left ? `${left} more ${left === 1 ? 'answer' : 'answers'}` : 'That\'s all five'}</p>${left ? this.ask(v, 'Add it') : ''}${list}${l.length ? btn('done', left ? "That's all I have" : 'Lock them in', left ? 'clink' : 'big') : ''}${this.clock(v)}`;
      }
      case 'finalshow': return `<div class="prompt huge">Your final</div>${y.finals.map(t => `<div class="cfin"><b>${esc(t)}</b></div>`).join('') || '<p class="sub lg">No answers this time.</p>'}${pay(r.got[me.rid] || 0, '')}`;
      case 'over': {
        const best = Math.max(...v.players.map(p => p.total || 0)), star = me.total === best, top = Math.max(...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
        return `${body(v, me, star || w.some(x => x.id === me.side) ? 'happy' : 'idle', star, 'cbig')}<div class="prompt huge">${star ? (v.solo ? 'You are the champion!' : "You're the star!") : v.solo ? 'Good game' : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div><div class="cpay up">${me.total}<small>${me.pts} points + ${me.purse} in your purse</small></div>`;
      }
    }
    return '';
  }
  /** the other side's phones while the board is being played: get a steal ready */
  early(v: View) {
    const y = v.you!, left = 3 - v.round!.strikes;
    return `<div class="prompt">Get your steal ready</div><p class="sub">${left} more ${left === 1 ? 'strike' : 'strikes'} and it's yours. Keep it to yourself!</p>${y.idea ? `<p class="sub lg">Your idea: <b class="cgold">${esc(y.idea)}</b></p>` : ''}${this.ask(v, y.idea ? 'Change it' : 'Save it')}`;
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-vote': c.send({ k: 'vote', r: d.r }); return false;
      case 'g-beton': this.on = d.r!; if (v.you?.bet) c.send({ k: 'bet', on: d.r, stake: v.you.bet.stake }); return true;
      case 'g-stake': c.send({ k: 'bet', on: this.on || v.you?.bet?.on, stake: +d.n! }); return false;
      case 'g-nobet': c.send({ k: 'nobet' }); return false;
      case 'g-buzz': c.send({ k: 'buzz' }); this.buzzed = true; this.text = ''; c.render(); box()?.focus(); return false;
      case 'g-say': { const t = this.text.trim(); if (!t) { box()?.focus(); return false; } this.say(v, t); return true; }
      case 'g-choose': case 'g-use': this.say(v, d.t!); return true;
      case 'g-undo': c.send({ k: 'unfinal', i: +d.i! }); return false;
      case 'g-done': c.send({ k: 'done' }); return false;
    }
    return false;
  }
  /** send an answer, and hold the box until the host replies (or give it back if the message got lost) */
  say(v: View, t: string) {
    const c = this.ctx!, k = v.phase.k === 'final' ? 'final' : v.phase.k === 'steal' ? 'steal' : v.you?.stealer ? 'idea' : 'answer';
    c.send({ k, t }); box()?.blur(); const keep = this.text; this.text = '';
    const tag = (this.sent = t + Math.random()); setTimeout(() => { if (this.sent === tag) { this.sent = ''; if (k === 'answer') this.text = keep; c.render(); } }, k === 'answer' ? 2500 : 600);
    if (k === 'final') { this.sent = ''; c.render(); box()?.focus(); }
  }
}
