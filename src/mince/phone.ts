// Mince Words on a player's phone: the letters so far, a keyboard coloured by what is known, and one thing to do at a time.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { GOES, type Pad, type PubPlayer, type View } from './engine';
import { keys } from './mark';
import { sounds } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff7a6b', '#6fb4ff', '#ffc95c', '#ff9ecb', '#9fdc5c', '#c9adff', '#ffa65a', '#7fe0d4'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.indexOf(p) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#b98a94');
export const LENGTHS: Record<number, string> = { 4: 'four', 5: 'five', 6: 'six', 7: 'seven' };
const pies = (n: number) => `${n} ${n === 1 ? 'pie' : 'pies'}`;
type Doing = '' | 'guess' | 'idea' | 'answer';

export class MincePhone implements PhoneGame<View> {
  start = SCENE; text = ''; sent = false; ctx: PhoneCtx | null = null; view: View | null = null; wired = false;
  rules = `<p><b>Guess.</b> You get the first letter and five goes. On a team, take turns, and whisper ideas to whoever is guessing.</p>
    <p><b>Read the icing.</b> Green with holly means the right place. Gold and round means it's in the word, but somewhere else. Dull means it isn't there.</p>
    <p><b>Steal.</b> Miss all five and the other side gets an extra letter and one go.</p><p><b>Buzz.</b> Each round ends with a long word and a clue. Read the clue, wait for the count, then buzz. The sooner you buzz, the more pies.</p>
    <p><b>The final.</b> Three words on your own, against the clock. Then stop, or secretly risk your final's pies on one more word: double or nothing.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="msides">${v.sides.map((s, i) => btn('side', s.name, 'mside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="mme"><button class="mbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="mwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="mwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="mwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to guess?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Spell it</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  // ---------- typing ----------
  doing(v: View): Doing {
    const y = v.you, ph = v.phase; if (!y) return '';
    if (ph.k === 'turn') return ph.by === y.rid ? 'guess' : y.pad && v.word!.side === y.side ? 'idea' : '';
    if (ph.k === 'buzzed') return ph.by === y.rid ? 'answer' : '';
    if (ph.k === 'race') return v.runs![y.rid].done ? '' : 'guess';
    return ph.k === 'final' && y.fin && y.fin.state === 'go' ? 'guess' : '';
  }
  pad(v: View): Pad | null { return this.doing(v) === 'answer' ? { len: v.puzzle!.letters.length, known: v.puzzle!.letters, rows: [] } : v.you ? v.you.pad : null; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.view = v; this.wire(); if (was) sounds(v, was, c.rid);
    if (v.phase.k === 'ready' && (!was || was.phase.k !== 'ready')) this.count(v, c);
    if (v.phase.k === 'puzzle') this.buzzer(v);
    const at = (x: View | null) => (x && x.you ? [x.phase.k, 'at' in x.phase ? x.phase.at : 0, x.you.pad ? x.you.pad.rows.length : 0, x.you.fin ? x.you.fin.step + '.' + x.you.fin.swaps : ''].join() : '');
    if (at(v) !== at(was)) { this.text = ''; this.sent = false; } else if (was && was.you && v.you && (was.you.noteN !== v.you.noteN || was.you.idea !== v.you.idea)) { this.sent = false; if (was.you.idea !== v.you.idea) this.text = ''; }
    const d = this.doing(v), need = d && d !== 'idea', had = was && this.doing(was); if (need && (d !== had || (v.phase.k === 'turn' && at(v) !== at(was)))) { scrollTo(0, 0); try { navigator.vibrate?.(180); } catch { /* */ } }
  }
  /** redraw on each stroke of the count, by the host's clock, so every phone and the TV turn over together */
  count(v: View, c: PhoneCtx) {
    scrollTo(0, 0); const until = v.until; for (let n = Math.ceil((until - c.now()) / 1000); n >= 0; n--) setTimeout(() => { if (this.view && this.view.until === until) c.render(); }, Math.max(0, until - n * 1000 - c.now()) + 5);
  }
  /** a new letter changes what the buzzer is worth, but must not replace the button under somebody's thumb */
  buzzer(v: View) {
    const el = document.querySelector<HTMLElement>('.mbuzz small'), t = document.querySelector<HTMLElement>('.mleft'); if (el) el.textContent = pies(v.puzzle!.value); if (t) { t.dataset.until = String(v.puzzle!.closes); t.dataset.fmt = '{s}s left to buzz'; }
  }
  /** can this player buzz right now? The phone opens the button itself on the stroke of go; the host still decides */
  live(v: View, c: PhoneCtx) { return !v.you!.out && (v.phase.k === 'puzzle' || (v.phase.k === 'ready' && c.now() >= v.until)); }
  /** a real keyboard works too, for anyone playing on a laptop */
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('keydown', e => {
      const v = this.view; if (!v || e.ctrlKey || e.metaKey || e.altKey || !this.doing(v) || !document.querySelector('.mkeys')) return;
      if (/^[a-z]$/i.test(e.key)) this.type(e.key.toLowerCase()); else if (e.key === 'Backspace') this.type('<'); else if (e.key === 'Enter') { e.preventDefault(); this.go(); }
    });
  }
  type(k: string) {
    const p = this.view && this.pad(this.view); if (!p || this.sent) return;
    if (k === '<') this.text = this.text.slice(0, -1); else if (this.text.length < p.len) this.text += k;
    this.spell(p);
  }
  /** put the typed letters in the slots without redrawing the page, so that fast thumbs never lose a tap */
  spell(p: Pad) {
    Array.from(document.querySelectorAll<HTMLElement>('.mrow.now i')).forEach((el, i) => { const c = this.text[i]; el.textContent = (c || p.known[i] || '').toUpperCase(); el.className = c ? 'typed' : p.known[i] ? 'ghost' : ''; });
    const g = document.querySelector<HTMLButtonElement>('.mkeys .go'); if (g) g.disabled = this.text.length !== p.len || this.sent;
  }
  go() {
    const v = this.view!, c = this.ctx!, p = this.pad(v), d = this.doing(v); if (!p || !d || this.sent || this.text.length !== p.len) return;
    c.send({ k: d, w: this.text }); this.sent = true; this.spell(p); setTimeout(() => { if (this.sent) { this.sent = false; const q = this.view && this.pad(this.view); if (q) this.spell(q); } }, 2500);
  }

  // ---------- screens ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  side(v: View, id: string) { const s = v.sides.find(x => x.id === id); return s ? s.name : this.nm(v, id); }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  /** a heading with the clock beside it, where it can't fall off the bottom of a small screen */
  head(v: View, t: string) { return `<div class="mhead"><div class="prompt">${t}</div>${this.clock(v)}</div>`; }
  row(w: string, m: string, len: number) { return `<div class="mrow">${Array.from({ length: len }, (_, i) => `<i class="m${m[i] || ''}">${w[i] ? w[i].toUpperCase() : ''}</i>`).join('')}</div>`; }
  grid(p: Pad, last = 5, now = false) { return `<div class="mgrid n${p.len}${Math.min(last, p.rows.length) > 2 ? ' tight' : ''}">${p.rows.slice(-last).map(r => (r.w ? this.row(r.w, r.m, p.len) : '<div class="mrow miss">Out of time</div>')).join('')}${now ? `<div class="mrow now">${p.known.map((k, i) => { const c = this.text[i]; return `<i class="${c ? 'typed' : k ? 'ghost' : ''}">${(c || k || '').toUpperCase()}</i>`; }).join('')}</div>` : ''}</div>`; }
  /** the keyboard, or some words to tap */
  ask(v: View, label: string) {
    const y = v.you!, p = this.pad(v)!, d = this.doing(v), note = y.note ? `<p class="mnote">${esc(y.note)}</p>` : '';
    if (y.choices.length) return `${note}<div class="mchoices">${y.choices.map(t => btn('choose', t.toUpperCase(), 'mchoice', `data-w="${t}"`)).join('')}</div>`;
    const k = d === 'answer' ? {} : keys(p.known, p.rows), key = (l: string) => `<button data-a="g-key" data-l="${l}" class="k${k[l] || ''}">${l.toUpperCase()}</button>`;
    return `${note}<div class="mkeys"><div>${[...'qwertyuiop'].map(key).join('')}</div><div>${[...'asdfghjkl'].map(key).join('')}</div><div><button data-a="g-key" data-l="<" class="wide" aria-label="Delete">⌫</button>${[...'zxcvbnm'].map(key).join('')}</div>${btn('go', label, 'go', this.text.length !== p.len || this.sent ? 'disabled' : '')}</div>`;
  }
  screen(v: View, c: PhoneCtx) {
    this.view = v; this.ctx = c; const me = v.players.find(p => p.rid === c.rid); if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const s = v.sides.find(x => x.id === me.side), busy = v.phase.k === 'race' || v.phase.k === 'final';
    const bar = `<div class="mbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${s ? s.name : 'Solo'}</small></div><span><b>${me.pies}</b><small>your pies</small></span></div>`;
    // while everyone is busy on their own word, other people's news must not redraw this page
    if (this.live(v, c)) return { key: 'buzz' + v.puzzle!.clue + v.puzzle!.out.join(), body: bar + this.main(v, me) };
    return { key: JSON.stringify([v.phase, v.you, busy ? me.pies : v.v]), body: bar + this.main(v, me) };
  }
  main(v: View, me: PubPlayer): string {
    const y = v.you!, ph = v.phase, w = v.word, z = v.puzzle, mine = !!w && w.side === me.side;
    switch (ph.k) {
      case 'intro': return v.solo ? '<div class="prompt huge">Everyone for themselves</div><p class="sub lg">Spell your guesses here. Keep your screen to yourself!</p>' : `<div class="prompt huge">You're baking for ${this.side(v, me.side)}</div><div class="mwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div><p class="sub lg">Every letter you place earns pies, and cracking the word earns more.</p>`;
      case 'round': {
        const [x, z] = v.sides, behind = x && x.score !== z.score ? (x.score < z.score ? x : z) : null;
        return `<p class="sub">Round ${v.round + 1} of ${v.rounds}</p><div class="prompt huge">${LENGTHS[v.len].replace(/^./, c => c.toUpperCase())}-letter words</div><p class="sub lg">${v.solo ? 'Everyone gets the same word. Fewer guesses, more pies.' : behind ? `${behind.name} are behind, so they start.` : `Eyes on ${where.name}.`}</p>`;
      }
      case 'turn': {
        if (ph.by === me.rid) return `${this.head(v, w!.steal ? `Steal ${pies(w!.value)}!` : w!.rows.length === GOES - 1 ? 'Last go!' : 'Your go')}${this.grid(y.pad!, 6, !y.choices.length)}${y.ideas.length ? `<div class="mideas"><small>Whispered:</small>${y.ideas.map(x => `<button data-a="g-use" data-w="${esc(x.t)}"><b>${esc(x.t.toUpperCase())}</b> ${esc(x.name)}</button>`).join('')}</div>` : ''}${this.ask(v, 'Say it')}`;
        if (mine) return `<div class="prompt">${this.nm(v, ph.by)} is guessing</div>${this.grid(y.pad!, 6, true)}<p class="sub">${y.idea ? `You whispered <b class="mgold">${y.idea.toUpperCase()}</b>. Another idea?` : `Whisper an idea. Only ${this.nm(v, ph.by)} sees it.`}</p>${this.ask(v, 'Whisper it')}`;
        return `<div class="prompt">${w!.steal ? `${this.side(v, w!.side)} can steal it` : `${this.nm(v, ph.by)} is guessing`}</div>${this.ctx!.alone ? '' : this.grid(y.pad!, 6)}<p class="sub lg">${w!.steal ? 'Fingers crossed.' : 'If they miss all five, you get a go. Any ideas? Keep a straight face.'}</p>`;
      }
      case 'shown': case 'pass': return `<div class="prompt huge">${ph.k === 'pass' ? (mine ? 'Your side can steal!' : 'They can steal it') : `Look at ${where.name}`}</div>`;
      case 'done': return `<div class="prompt huge">${w!.won ? (w!.won === me.side ? `Yours! +${w!.value}` : `${this.side(v, w!.won)} get it`) : 'Nobody got it'}</div>${this.row(w!.answer, '2'.repeat(w!.len), w!.len).replace('mrow', 'mrow big')}`;
      case 'race': {
        const r = v.runs![me.rid]; if (!r.done) return `${this.head(v, `Go ${r.marks.length + 1} of ${GOES}`)}${this.grid(y.pad!, 5, !y.choices.length)}${this.ask(v, 'Try it')}`;
        return `<div class="prompt huge">${r.pies ? `Got it! +${r.pies}` : 'Not this time'}</div>${this.grid(y.pad!)}<p class="sub lg">${r.pies ? "Don't say it out loud!" : 'You will see the word when everyone has finished.'}</p>`;
      }
      case 'raced': { const r = v.runs![me.rid]; return `<div class="prompt huge">${r.pies ? `+${pies(r.pies)}` : 'It was'}</div>${this.row(w!.answer, '2'.repeat(w!.len), w!.len).replace('mrow', 'mrow big')}`; }
      case 'ready': case 'puzzle': case 'wrong': case 'buzzed': {
        const clue = `<div class="mclue">${esc(z!.clue)}</div>`;
        if (ph.k === 'buzzed' && ph.by === me.rid) return `${clue}${this.head(v, "What's the word?")}${y.choices.length ? this.row(z!.letters.join('|').split('|').map(x => x || ' ').join(''), '', z!.letters.length).replace('mrow', 'mrow n12') : this.grid(this.pad(v)!, 0, true).replace(/n\d+/, 'n12')}${this.ask(v, 'Say it')}`;
        if (ph.k === 'buzzed') return `${clue}<div class="prompt huge">${this.nm(v, ph.by)} buzzed</div><p class="timer mleft" data-until="${v.until}" data-fmt="{s}s to answer"></p>`;
        if (ph.k === 'wrong') return `${clue}<div class="prompt huge">${ph.by === me.rid ? 'Not that one' : `${this.nm(v, ph.by)} missed`}</div>`;
        if (y.out) return `${clue}<div class="prompt huge">${v.solo ? "You're" : 'Your side is'} out of this one</div>`;
        // the same page with the same heights before and after "go", so the button is where the thumb already is
        if (!this.live(v, this.ctx!)) return `${clue}<p class="timer mleft">Buzzers open in</p><button class="mbuzz wait" disabled>${Math.max(1, Math.ceil((v.until - this.ctx!.now()) / 1000))}<small>Get ready</small></button>`;
        return `${clue}<p class="timer mleft" data-until="${z!.closes || v.until + 1000 * 60}" data-fmt="${z!.closes ? '{s}s left to buzz' : 'Go!'}"></p><button class="mbuzz" data-a="g-buzz">BUZZ<small>${pies(z!.value)}</small></button>`;
      }
      case 'solved': return `<div class="prompt huge">${!z!.won ? 'Nobody got it' : z!.won === me.rid ? `Yes! +${z!.value}` : `${this.nm(v, z!.won)} got it`}</div><div class="prompt mgold">${z!.answer.toUpperCase()}</div>`;
      case 'score': return `<div class="prompt huge">${v.solo ? pies(me.pies) : `${this.side(v, me.side)}: ${v.sides.find(s => s.id === me.side)!.score}`}</div><p class="sub lg">${v.solo ? "That's your tray so far." : `You've earned ${me.pies} of your own.`}</p>`;
      case 'finalintro': return `<div class="prompt huge">The final</div><p class="sub lg">On your own, no conferring. A four, a five and a six-letter word, as many guesses as you like.</p><p class="sub lg">Stuck? You can change a word.</p>`;
      case 'final': {
        const f = y.fin!; if (f.state === 'choose') return `<div class="prompt huge">${pies(f.pies)} in the bag</div><p class="sub lg">Stop here, or risk them all on one seven-letter word? Get it in time and they double. Miss it and they're gone.</p>${btn('gamble', `Risk it for ${f.pies * 2}`, 'big', 'data-on="1"')}${btn('gamble', `Keep my ${f.pies}`, 'big alt')}<p class="sub">Nobody else can see what you choose.</p>${this.clock(v)}`;
        if (f.state !== 'go') return `<div class="prompt huge">${f.state === 'won' ? `Doubled! ${pies(f.pies)}` : `${pies(f.pies)}, safe`}</div><p class="sub lg">Keep a straight face until the time is up.</p>`;
        return `${this.head(v, f.step < 3 ? `Word ${f.step + 1} of 3` : 'Double or nothing')}<div class="mstep"><b>For ${pies(f.step < 3 ? f.pays[f.step] : f.pies * 2)}</b>${f.step < 3 && f.swaps ? btn('swap', `Change word (${f.swaps} left)`, 'mlink') : ''}</div>${this.grid(y.pad!, 4, !y.choices.length)}${this.ask(v, 'Try it')}`;
      }
      case 'finalshow': { const f = y.fin!; return `<div class="prompt huge">${f.state === 'won' ? 'You risked it and doubled!' : f.state === 'lost' ? 'You risked it. Ouch.' : f.state === 'stopped' ? 'A wise baker stops in time' : 'Time!'}</div><div class="mpay">+${f.pies}<small>pies from the final</small></div>`; }
      case 'over': {
        const best = Math.max(...v.players.map(p => p.pies)), star = me.pies === best, top = Math.max(...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${v.solo ? (star ? 'You win the pies!' : 'Good game') : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`}</div><div class="mpay">${me.pies}<small>${star && !v.solo ? "pies of your own. You're the star baker!" : 'pies of your own'}</small></div>`;
      }
    }
    return '';
  }
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c; this.view = v;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-key': this.type(d.l!); return false;
      case 'g-go': this.go(); return false;
      case 'g-use': this.text = d.w!; if (v.you!.choices.length) c.send({ k: 'guess', w: d.w }); else this.spell(this.pad(v)!); return false;
      case 'g-choose': c.send({ k: this.doing(v), w: d.w }); return false;
      case 'g-buzz': c.send({ k: 'buzz' }); return false;
      case 'g-swap': c.send({ k: 'swap' }); return false;
      case 'g-gamble': c.send({ k: 'gamble', on: d.on === '1' }); return false;
    }
    return false;
  }
}
