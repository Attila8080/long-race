// Stocking Fillers on a player's phone: the line, a box to fill it in, and a secret vote. One thing to do at a time.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { DAFTVOTE, LAUGH, MATCH, MAX, SLOTS, type PubPlayer, type View } from './engine';
import { sounds } from './sound';
import { COLOURS, SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const SIDE: Record<string, string> = { A: '#e2483d', B: '#2f8fd8' };
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? COLOURS[v.players.indexOf(p) % COLOURS.length] : SIDE[p.side] || '#7d8a78');
const box = () => document.getElementById('sanswer') as HTMLInputElement | null;
const sats = (n: number) => `${n} ${n === 1 ? 'satsuma' : 'satsumas'}`;

export class StockingPhone implements PhoneGame<View> {
  start = SCENE; text = ''; pick = ''; sending = ''; at = ''; ctx: PhoneCtx | null = null; view: View | null = null; wired = false;
  rules = `<p><b>The big chair.</b> One player picks a stocking with a line inside it. Everyone fills in the blank in secret. Say the same as the big chair and you both get ${MATCH} satsumas.</p>
    <p><b>Chuckles.</b> Then give a secret chuckle to whoever made you laugh. Playing solo, each one is worth ${LAUGH} to them.</p><p><b>In teams,</b> match your own side to score. Match the other side and you pinch it. Everything you earn counts for your side. Chuckles are just for glory.</p>
    <p><b>The daft round.</b> Nothing to match. Vote for the funniest: ${DAFTVOTE} satsumas a vote.</p><p><b>The final.</b> Say what most people would say, then secretly pick one person and try to say the same as them to double it.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="ssides">${v.sides.map((s, i) => btn('side', s.name, 'sside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="sme"><button class="sbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="swho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="swho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="swho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to answer?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Write it</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  /** what this player has to do now, if anything */
  todo(v: View | null): string { const y = v && v.you, r = v && v.round; if (!v || !y || !r) return ''; const k = v.phase.k; if (k === 'choose') return r.by === y.rid ? 'choose' : ''; if (k === 'write') return y.text ? '' : 'write'; return (k === 'laugh' || k === 'vote') && !y.vote ? k : ''; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.view = v; this.wire(); if (was) sounds(v, was, c.rid);
    const at = v.phase.k + ('at' in v.phase ? v.phase.at : 0), y = v.you, y0 = was && was.you, moved = at !== this.at, again = !!y && !!y0 && (y.noteN !== y0.noteN || y.text !== y0.text);
    if (moved) { this.at = at; this.text = this.pick = ''; } if (moved || again) { this.sending = ''; const b = box(); if (b && document.activeElement === b) b.blur(); }
    if (this.todo(v) && this.todo(v) !== this.todo(was)) { scrollTo(0, 0); try { navigator.vibrate?.(150); } catch { /* */ } }
  }
  /** the box: remember what is typed, and let the keyboard's Go key send it */
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('input', e => { if ((e.target as HTMLElement).id === 'sanswer') this.text = (e.target as HTMLInputElement).value; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'sanswer') { e.preventDefault(); (document.querySelector('[data-a=g-say]') as HTMLButtonElement | null)?.click(); } });
  }

  // ---------- pieces ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  line(v: View, fill = '') { return `<div class="sline${v.round!.line.length < 22 ? ' short' : ''}">${esc(v.round!.line).replace('_', fill ? `<b>${esc(fill)}</b>` : '<i></i>')}</div>`; }
  ask(v: View) {
    const y = v.you!, r = v.round!, note = y.note ? `<p class="snote">${esc(y.note)}</p>` : '', tip = (t: string) => btn('choose', esc(t), 'schoice', `data-t="${esc(t)}"`);
    if (this.sending) return '<p class="sub lg">Stuffing it in…</p>';
    if (y.choices.length) return `${note}<div class="schoices">${y.choices.map(tip).join('')}</div>`;
    return `${note}<input class="inp" id="sanswer" maxlength="${MAX}" autocomplete="off" autocorrect="on" autocapitalize="none" enterkeyhint="send" placeholder="Fill in the blank" aria-label="Your answer" value="${esc(this.text)}">${btn('say', 'Stuff it in')}${r.tips.length ? `<label class="fld center">Or take next door's word for it</label><div class="schoices">${r.tips.map(tip).join('')}</div>` : ''}`;
  }
  /** the answers turned over so far, for anyone who can't see the TV */
  told(v: View) { const r = v.round!; return `<div class="stold">${r.answers.filter(a => a.open && a.rid !== r.by).map(a => `<div class="${a.hit ? 'hit' : ''}"><small>${this.nm(v, a.rid)}</small><b>${a.t ? esc(a.t) : 'Empty!'}</b>${a.got ? `<span>+${a.got}</span>` : ''}</div>`).join('')}</div>`; }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.view = v; this.ctx = c; const me = v.players.find(p => p.rid === c.rid); if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const s = v.sides.find(x => x.id === me.side), k = v.phase.k, bar = `<div class="sbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${s ? s.name : 'Solo'}</small></div><span><b>${me.total}</b><small>satsumas</small></span></div>`;
    // while everyone is writing or voting, other people's news must not redraw this page
    const quiet = k === 'write' || k === 'laugh' || k === 'vote'; return { key: JSON.stringify([v.phase, v.you, this.pick, this.sending, quiet ? (this.todo(v) ? 0 : this.waiting(v)) : v.v]), body: bar + this.main(v, me) };
  }
  waiting(v: View) { const r = v.round!; return v.phase.k === 'write' ? r.answers.filter(a => !a.done).length : v.players.length - r.voted.length; }
  others(v: View) { const n = this.waiting(v); return `<p class="sub">${n > 0 ? `Waiting for ${n} more` : 'Everyone is in'}</p>`; }
  main(v: View, me: PubPlayer): string {
    const y = v.you!, r = v.round, ph = v.phase, mine = r ? r.answers.find(a => a.rid === me.rid) : undefined;
    if (ph.k === 'intro') return v.solo ? `<div class="prompt huge">Everyone for themselves</div><p class="sub lg">Keep your answers to yourself until ${where.name} tells.</p>` : `<div class="prompt huge">You're on ${v.sides.find(s => s.id === me.side)!.name}</div><div class="swho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div><p class="sub lg">Think like your own side.</p>`;
    if (ph.k === 'over') {
      const best = Math.max(...v.players.map(p => p.total)), star = me.total === best, top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top);
      return `<div class="prompt huge">${v.solo ? (star ? 'You win!' : `${v.players.filter(p => p.total === best).map(p => esc(p.name)).join(' and ')} won`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`}</div><div class="spay">${me.total}<small>${star && !v.solo ? 'satsumas. You are the top player!' : 'satsumas'}</small></div>${me.laughs ? `<p class="sub lg">You made people laugh ${me.laughs} ${me.laughs === 1 ? 'time' : 'times'}.</p>` : ''}`;
    }
    if (!r) return ''; const by = r.by ? this.nm(v, r.by) : '', chair = r.by === me.rid;
    switch (ph.k) {
      case 'choose': return chair ? `<div class="prompt huge">You're in the big chair</div><p class="sub lg">Pick a stocking. There's a line in each.</p><div class="spick">${btn('pick', '🧦<small>Red</small>', 'red', 'data-n="0"')}${btn('pick', '🧦<small>Green</small>', 'green', 'data-n="1"')}</div>${this.clock(v)}` : `<div class="prompt huge">${by} is in the big chair</div><p class="sub lg">Get inside ${by}'s head. What would ${by} say?</p>`;
      case 'daftintro': return `<div class="prompt huge">The daft round</div><p class="sub lg">Nothing to match. Just be funny.</p>`;
      case 'finalintro': return `<div class="prompt huge">The big board</div><p class="sub lg">Say what most people would say. ${SLOTS[0]}, ${SLOTS[1]} or ${SLOTS[2]} satsumas for the top three.</p>`;
      case 'pairintro': return `<div class="prompt huge">Double up</div><p class="sub lg">The big board gave you ${sats(y.board)}. Pick one person, say the same thing, and you double it.</p>`;
      case 'write': {
        if (y.text) return `${this.line(v, y.text)}<div class="prompt">In it goes!</div>${y.pick ? `<p class="sub lg">You picked ${this.nm(v, y.pick)}. Say nothing.</p>` : ''}${this.others(v)}${btn('undo', 'Change my answer', 'big alt')}`;
        if (r.kind === 'pair') { const who = v.players.filter(p => p.rid !== me.rid); if (!this.pick) return `${this.line(v)}<div class="prompt">Who thinks like you?</div><div class="schoices two">${who.map(p => btn('who', `${faceImg(p.icon, colour(v, p))} ${esc(p.name)}`, 'schoice', `data-r="${p.rid}"`)).join('')}</div><p class="sub">Nobody sees who you pick.</p>${this.clock(v)}`; return `${this.line(v)}<div class="srow"><p>What will <b>${this.nm(v, this.pick)}</b> say?</p>${btn('who', 'Pick someone else', 'slink', 'data-r=""')}</div>${this.ask(v)}${this.clock(v)}`; }
        const hint = r.kind === 'daft' ? 'The funnier the better' : r.kind === 'board' ? 'What would most people say?' : chair ? 'Say something they might guess' : `What will ${by} say? Or make us laugh`;
        return `${this.line(v)}<div class="srow"><p>${hint}</p>${this.clock(v)}</div>${this.ask(v)}`;
      }
      case 'show': { const s = r.answers.find(a => a.rid === r.by)!; return `${this.line(v, s.open ? s.t || '…' : '')}<div class="prompt">${s.open ? `${chair ? 'You' : by} said ${s.t ? `“${esc(s.t)}”` : 'nothing!'}` : `What did ${chair ? 'you' : by} say?`}</div>${this.told(v)}`; }
      case 'laugh': {
        if (y.vote) return `<div class="prompt huge">${y.vote === '-' ? 'Tough crowd' : `A chuckle for ${this.nm(v, y.vote)}`}</div><p class="sub lg">It's a secret.</p>${this.others(v)}`;
        return `${this.line(v)}<div class="prompt">Who made you laugh?</div><div class="schoices">${r.answers.filter(a => a.t && a.rid !== me.rid).map(a => btn('laugh', `${esc(a.t)}<small>${this.nm(v, a.rid)}</small>`, 'schoice', `data-r="${a.rid}"`)).join('')}${btn('laugh', 'None of them', 'slink', 'data-r=""')}</div>${this.clock(v)}`;
      }
      case 'tally': { const n = mine ? mine.got + (v.solo ? mine.laughs * LAUGH : 0) : 0, fun = !!mine && !!mine.laughs; return `<div class="prompt huge">${n || fun ? 'Nice one' : 'Nothing this time'}</div>${n || fun ? `<div class="spay">${n ? '+' + n : '😂'}<small>${[mine!.got ? `${mine!.got} for matching` : '', mine!.laughs ? `${mine!.laughs} ${mine!.laughs === 1 ? 'chuckle' : 'chuckles'}` : ''].filter(Boolean).join(', ')}</small></div>` : '<p class="sub lg">Their loss.</p>'}`; }
      case 'vote': {
        if (y.vote) return `<div class="prompt huge">Voted</div><p class="sub lg">Keep a straight face.</p>${this.others(v)}`;
        return `${this.line(v)}<div class="srow"><p>Which is the funniest?</p>${this.clock(v)}</div><div class="schoices">${r.groups.map((q, i) => (i === y.mine ? `<p class="smine">${esc(q.t)}<small>Yours. Look innocent.</small></p>` : btn('vote', esc(q.t), 'schoice', `data-n="${i}"`))).join('')}</div>`;
      }
      case 'votes': { const g = r.groups[y.mine], n = g ? g.votes : 0; return `<div class="prompt huge">${n ? `${n} ${n === 1 ? 'vote' : 'votes'} for you` : 'No votes for you'}</div>${n ? `<div class="spay">+${g.pays[me.rid]}<small>satsumas</small></div>` : ''}<div class="stold">${r.groups.slice().sort((a, b) => b.votes - a.votes).map(q => `<div><small>${q.who.map(x => this.nm(v, x)).join(' and ')}</small><b>${esc(q.t)}</b>${q.votes ? `<span>+${q.pays[q.who[0]]}</span>` : ''}</div>`).join('')}</div>`; }
      case 'score': { const s = v.sides.find(x => x.id === me.side), place = v.players.filter(p => p.total > me.total).length; return `<div class="prompt huge">${s ? `${s.name}: ${s.score}` : ['In the lead!', 'Second', 'Third'][place] || `${place + 1}th`}</div><p class="sub lg">You have ${sats(me.total)}${me.laughs ? ` and ${me.laughs} ${me.laughs === 1 ? 'chuckle' : 'chuckles'}` : ''}.</p>`; }
      case 'boardshow': return `${this.line(v, mine && mine.t ? mine.t : '')}<div class="sboard">${r.board.map(b => `<div class="${b.t ? 'on' : ''}"><b>${b.t ? esc(b.t) : '?'}</b><span>${b.n}</span></div>`).join('')}</div>${mine && mine.got ? `<div class="spay">+${mine.got}</div>` : ''}`;
      case 'pairshow': { const l = r.answers.filter(a => a.open), a = l[l.length - 1]; if (!a) return `${this.line(v)}<div class="prompt huge">Who picked who?</div>`; const b = r.answers.find(x => x.rid === a.pick); return `${this.line(v)}<div class="prompt">${this.nm(v, a.rid)} ${b ? `picked ${this.nm(v, b.rid)}` : 'ran out of time'}</div>${b ? `<div class="stold two"><div class="${a.hit ? 'hit' : ''}"><small>${this.nm(v, a.rid)}</small><b>${esc(a.t)}</b></div><div class="${a.hit ? 'hit' : ''}"><small>${this.nm(v, b.rid)}</small><b>${esc(b.t) || 'Empty!'}</b></div></div><p class="sub lg">${a.hit ? `The same! +${a.got}` : 'Not the same.'}</p>` : ''}`; }
    }
    return '';
  }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c; this.view = v;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-pick': c.send({ k: 'choose', n: +d.n! }); return false;
      case 'g-who': this.pick = d.r!; return true;
      case 'g-say': { const t = this.text.trim(); if (!t) { box()?.focus(); return false; } this.say(t); return true; }
      case 'g-choose': this.say(d.t!); return true;
      case 'g-undo': this.text = v.you!.text; this.pick = v.you!.pick; c.send({ k: 'undo' }); return false;
      case 'g-laugh': c.send({ k: 'laugh', r: d.r }); return false;
      case 'g-vote': c.send({ k: 'vote', n: +d.n! }); return false;
    }
    return false;
  }
  /** send it, and give the box back if the message got lost */
  say(t: string) { const c = this.ctx!, tag = (this.sending = t + Math.random()); this.text = t; c.send({ k: 'write', t, r: this.pick }); box()?.blur(); setTimeout(() => { if (this.sending === tag) { this.sending = ''; c.render(); } }, 2500); }
}
