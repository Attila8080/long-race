// Round Robin on a player's phone: the board, the wreath to flick, a nest for a secret egg, and one thing to do at a time.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { BIRDS, FIN_BASE, FIN_EXTRA, FIN_PICKS, EGG, GIVEN, T, type PubPlayer, type View } from './engine';
import { CONSONANTS, HINTS, VOWELS, hidden, layout } from './puzzles';
import { WEDGE, WEDGES, LABEL, turned, worth } from './wheel';
import { peg, sounds } from './sound';
import { SCENE, birdPic, pic, wheelPic } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#cf3b45', '#2f7fb8', '#d98a1c', '#8a5cc4', '#2b9a5c', '#d9558c', '#2a9a9a', '#8d6840'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[Math.max(0, v.players.findIndex(q => q.rid === p.rid)) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#8a968c');
const berries = (n: number) => `${n} ${n === 1 ? 'berry' : 'berries'}`;
type Doing = '' | 'answer' | 'egg' | 'try';
const faces = new Map<string, string>();
const face = (i: number, c: string) => { const k = i + c; let u = faces.get(k); if (!u) { u = birdPic(i, c).toDataURL(); faces.set(k, u); } return u; };

export class RobinPhone implements PhoneGame<View> {
  start = SCENE; ctx: PhoneCtx | null = null; view: View | null = null; wired = false; sent = false;
  /** letters typed into the gaps, by their place in the phrase, and the order they went in */
  typed: Record<number, string> = {}; order: number[] = []; mode: '' | 'egg' | 'vowel' = ''; picks = ''; wheelFor = ''; drag: { a: number; t: number; v: number; turn: number; moved: number } | null = null; turn = 0; tick = 0;
  rules = `<p><b>Spin.</b> Flick the wreath, then call a consonant. You get the slice's berries for every one there is. A vowel costs 25.</p>
    <p><b>Solve.</b> Spell out the whole phrase and your side banks its berries. Miss, get snowed in, or meet the cat, and the go moves on. The cat eats the round's berries.</p>
    <p><b>Lay an egg.</b> Think you know it when it isn't your go? Lay one secret answer a phrase. The more letters still hidden, the more it pays. On a team, a teammate can crack your egg to solve it.</p>
    <p><b>The final.</b> Everyone alone. Ask for up to ${FIN_PICKS} letters, or fewer for a bigger prize.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="rsides">${v.sides.map((s, i) => btn('side', s.name, 'rside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="rme"><button class="rbadge" data-a="g-icon" aria-label="Change your bird" style="background-image:url(${face(me.icon, colour(v, me))})"></button><div><b>${esc(me.name)}</b><small>${BIRDS[me.icon]}. Tap it for another bird</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="rwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="rwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="rwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">Want a hand with the spelling?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">No, thanks</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }

  // ---------- typing ----------
  doing(v: View): Doing {
    const y = v.you, ph = v.phase; if (!y) return ''; if ((ph.k === 'solve' || ph.k === 'buzzed') && ph.by === y.rid) return 'answer';
    if (ph.k === 'final' && y.fin && y.fin.state === 'go') return 'try'; return this.mode === 'egg' && this.canLay(v) ? 'egg' : '';
  }
  canLay(v: View) { const y = v.you!, ph = v.phase; return !!v.board && !v.board.quick && !v.board.dusk && !y.egg && hidden(v.board.m) > 0 && ['turn', 'spin', 'letter', 'hit', 'miss', 'bad', 'wrong'].includes(ph.k) && !(ph.k !== 'hit' && ph.k !== 'miss' && ph.k !== 'bad' && 'by' in ph && ph.by === y.rid); }
  gaps(m: string) { return m.split('').map((c, i) => (c === '_' ? i : -1)).filter(i => i >= 0); }
  next(m: string) { const g = this.gaps(m).find(i => !this.typed[i]); return g === undefined ? -1 : g; }
  /** with no TV: a player who is spelling, spinning or choosing uses the phrase and the wreath on their own screen; everyone else watches the board */
  busy(v: View) {
    const y = v.you, ph = v.phase; if (!y) return false;
    return !!this.doing(v) || (ph.k === 'toss' && !y.out) || (ph.k === 'pick' && !(y.fin && y.fin.picks)) || (['turn', 'spin', 'letter'].includes(ph.k) && (ph as any).by === y.rid);
  }
  watching(v: View) { return !!this.ctx && this.ctx.alone && !this.busy(v); }
  clear() { this.typed = {}; this.order = []; this.sent = false; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.view = v; this.wire(); if (was) sounds(v, was, c.rid); const at = (x: View | null) => (x ? x.phase.k + ('at' in x.phase ? x.phase.at : 0) : ''), y = v.you, z = was && was.you;
    if (y) { for (const i of this.order.slice()) if (y.m[i] !== '_') { delete this.typed[i]; this.order = this.order.filter(k => k !== i); } if (z && z.m.length !== y.m.length) this.clear(); if (z && z.noteN !== y.noteN) this.clear(); }
    const now = this.doing(v); if (was && at(v) !== at(was) && now === 'answer') this.clear(); if (this.mode === 'egg' && !this.canLay(v)) { this.mode = ''; this.clear(); } if (this.mode === 'vowel' && !(v.phase.k === 'turn' && y && v.phase.by === y.rid)) this.mode = '';
    if (v.phase.k === 'pick' && was && was.phase.k !== 'pick') this.picks = ''; if (v.phase.k === 'final' && was && was.phase.k !== 'final') this.clear();
    const ph = v.phase; if (at(v) !== at(was) && ((ph.k === 'turn' && y && ph.by === y.rid) || ph.k === 'pick' || ph.k === 'final' || now === 'answer')) { if (this.mode === 'egg') { this.mode = ''; this.clear(); } scrollTo(0, 0); try { navigator.vibrate?.(180); } catch { /* */ } }
  }
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('keydown', e => { // a real keyboard works too, for anyone playing on a laptop
      const v = this.view; if (!v || e.ctrlKey || e.metaKey || e.altKey || !this.doing(v) || !document.querySelector('.rkeys')) return;
      if (/^[a-z]$/i.test(e.key)) this.type(e.key.toUpperCase()); else if (e.key === 'Backspace') this.type('<'); else if (e.key === 'Enter') { e.preventDefault(); this.go(); }
    });
    // the wreath: turn it with a finger, and let go to spin
    const where = (e: PointerEvent, el: Element) => { const r = el.getBoundingClientRect(); return (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180) / Math.PI; };
    document.addEventListener('pointerdown', e => { const el = (e.target as HTMLElement).closest?.('.rwheel.live'); if (el) this.drag = { a: where(e, el), t: e.timeStamp, v: 0, turn: 0, moved: 0 }; });
    document.addEventListener('pointermove', e => { const d = this.drag, el = document.querySelector('.rwheel.live'); if (!d || !el) return; const a = where(e, el); let k = a - d.a; if (k > 180) k -= 360; if (k < -180) k += 360; const dt = Math.max(1, e.timeStamp - d.t); d.v = d.v * 0.5 + (k / dt) * 0.5; d.a = a; d.t = e.timeStamp; d.turn += k; d.moved += Math.abs(k); });
    const up = () => { const d = this.drag; if (!d) return; this.drag = null; if (d.moved < 5 || d.moved > 18) this.ctx?.send({ k: 'spin', p: d.moved < 5 ? 0.5 : Math.min(1, Math.abs(d.v) / 1.2) }); };
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    const loop = () => { this.roll(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  /** keep the little wreath in step with the big one */
  roll() {
    const v = this.view, el = document.querySelector<HTMLElement>('.rwheel i'); if (!v || !el || !this.ctx) return; const ph = v.phase;
    if (ph.k === 'spin') { const f = (this.ctx.now() - ph.at) / (T.spin * 0.94); this.turn = turned(ph.from, ph.to, f); const n = Math.floor(this.turn / WEDGE + 0.5); if (n !== this.tick && f < 1) { this.tick = n; if (ph.by === this.ctx.rid) { peg(1 - f); try { navigator.vibrate?.(6); } catch { /* */ } } } } else this.turn = v.angle + (this.drag ? this.drag.turn : 0);
    el.style.transform = `rotate(${this.turn}deg)`;
  }
  type(k: string) {
    const v = this.view, y = v && v.you; if (!y || this.sent) return;
    if (k === '<') { const i = this.order.pop(); if (i !== undefined) delete this.typed[i]; } else { const i = this.next(y.m); if (i < 0) return; this.typed[i] = k; this.order.push(i); }
    this.spell(y.m);
  }
  /** put the typed letters in the gaps without redrawing the page, so that fast thumbs never lose a tap */
  spell(m: string) {
    const n = this.next(m); Array.from(document.querySelectorAll<HTMLElement>('.rboard i[data-i]')).forEach(el => { const i = +el.dataset.i!; if (m[i] !== '_') return; el.textContent = this.typed[i] || ''; el.className = this.typed[i] ? 'typed' : i === n ? 'cur' : 'gap'; });
    const g = document.querySelector<HTMLButtonElement>('.rkeys .go'); if (g) g.disabled = n >= 0 || this.sent;
  }
  go() {
    const v = this.view!, y = v.you!, d = this.doing(v); if (!d || this.sent || this.next(y.m) >= 0) return; const t = y.m.split('').map((c, i) => (c === '_' ? this.typed[i] : c)).join('');
    this.ctx!.send({ k: d, t }); this.sent = true; this.spell(y.m); setTimeout(() => { if (this.sent) { this.sent = false; if (this.view && this.view.you) this.spell(this.view.you.m); } }, 2500);
  }

  // ---------- pieces ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="background-color:${colour(v, p)}"><u style="background-image:url(${face(p.icon, colour(v, p))})"></u>${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  head(v: View, t: string) { return `<div class="rhead"><div class="prompt">${t}</div>${this.clock(v)}</div>`; }
  board(v: View, typing = false, won = false) {
    const b = v.board; if (!b || !v.you || this.watching(v)) return ''; const m = v.you.m, rows = layout(m, 12, 6), n = typing ? this.next(m) : -1, wide = Math.max(9, ...rows.map(r => r.length));
    return `<div class="rcat"><b>${esc(b.cat)}</b>${HINTS[b.cat] ? `<small>${HINTS[b.cat]}</small>` : ''}</div><div class="rboard${won ? ' won' : ''}" style="--n:${wide}">${rows.map(r => `<div>${r.map(i => (i < 0 ? '<s></s>' : m[i] !== '_' ? `<i data-i="${i}">${esc(m[i])}</i>` : `<i data-i="${i}" class="${typing && this.typed[i] ? 'typed' : i === n ? 'cur' : 'gap'}">${typing ? this.typed[i] || '' : ''}</i>`)).join('')}</div>`).join('')}</div>`;
  }
  wheel(v: View, live: boolean) {
    if (this.watching(v)) return ''; const r = Math.max(0, v.round), k = r + (pic('F2_wreath') ? 'full' : 'bare');
    if (this.wheelFor !== k) { this.wheelFor = k; let s = document.getElementById('rwheelcss'); if (!s) { s = document.createElement('style'); s.id = 'rwheelcss'; document.head.appendChild(s); } const c = document.createElement('canvas'); c.width = c.height = 700; c.getContext('2d')!.drawImage(wheelPic(r), 0, 0, 700, 700); s.textContent = `.rwheel i{background-image:url(${c.toDataURL('image/png')})}`; }
    return `<div class="rwheel${live ? ' live' : ''}"><i style="transform:rotate(${this.turn}deg)"></i><em></em>${live ? '<button data-a="g-spin">SPIN</button>' : ''}</div>`;
  }
  keys(v: View, label: string, dead: string) {
    const y = v.you!, note = y.note ? `<p class="rnote">${esc(y.note)}</p>` : ''; if (y.choices.length) return `${note}<div class="rchoices">${y.choices.map(t => btn('choose', esc(t), 'rchoice', `data-t="${esc(t)}"`)).join('')}</div>`;
    const key = (l: string) => `<button data-a="g-key" data-l="${l}" class="${dead.includes(l) ? 'dead' : ''}">${l}</button>`;
    return `${note}<div class="rkeys"><div>${[...'QWERTYUIOP'].map(key).join('')}</div><div>${[...'ASDFGHJKL'].map(key).join('')}</div><div><button data-a="g-key" data-l="<" class="wide" aria-label="Delete">⌫</button>${[...'ZXCVBNM'].map(key).join('')}</div>${btn('go', label, 'go', this.next(y.m) >= 0 || this.sent ? 'disabled' : '')}</div>`;
  }
  tiles(a: string, l: string[], on = '') { return `<div class="rtiles">${l.map(c => btn(a, c, on === c ? 'on' : '', `data-l="${c}"`)).join('')}</div>`; }
  /** the nest: for everyone who is waiting */
  nest(v: View) {
    const y = v.you!; if (y.egg) return `<div class="card rnest"><b>Your egg is in the nest</b><small>${y.egg.cracked ? 'Cracked already, and it was rotten.' : `${y.egg.worth} berries if it's right. Keep a straight face.`}</small></div>`;
    return this.canLay(v) ? btn('nest', `Lay an egg<small>Know it? ${berries(hidden(v.board!.m) * EGG)} if you're right. One try</small>`, 'big egg') : '';
  }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.view = v; this.ctx = c; const me = v.players.find(p => p.rid === c.rid), y = v.you; if (!me || !y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const s = v.sides.find(x => x.id === me.side)!, own = colour(v, me), bar = `<div class="rbar" style="background-color:${own}"><u style="background-image:url(${face(me.icon, own)})"></u><div><b>${esc(me.name)}</b><small>${v.solo ? 'Solo' : `${s.name}: ${s.score}`}</small></div><span><b>${me.berries}</b><small>${s.pot && v.board && !v.board.answer ? `+${s.pot} this round` : 'your berries'}</small></span></div>`;
    // while someone is typing, or everyone is on their own, other people's news must not redraw this page
    const ph = v.phase, alone = this.doing(v) || ph.k === 'pick' || ph.k === 'final', key = JSON.stringify(alone ? [alone, y.m, y.noteN, y.choices, y.fin, y.egg, this.picks, ph.k === 'pick'] : [ph, y, v.sides, me.berries, this.mode, v.players.map(p => p.name)]);
    return { key, body: bar + this.main(v, me) };
  }
  main(v: View, me: PubPlayer): string {
    const y = v.you!, ph = v.phase, b = v.board, mine = 'by' in ph && ph.by === me.rid, by = 'by' in ph ? this.nm(v, ph.by) : '', side = v.sides.find(x => x.id === me.side)!, ours = 'by' in ph && v.players.find(p => p.rid === ph.by)?.side === me.side;
    if (this.doing(v) === 'egg') return `<div class="rhead"><div class="prompt">Your egg</div>${btn('unnest', 'Not now', 'rlink')}</div>${this.board(v, true)}<p class="sub">${berries(hidden(y.m) * EGG)} if you're right. No changing it later.</p>${this.keys(v, 'Lay it', b!.called)}`;
    switch (ph.k) {
      case 'intro': return v.solo ? '<div class="prompt huge">Everyone for themselves</div><p class="sub lg">This phone is your nest. Keep it to yourself!</p>' : `<div class="prompt huge">You're with ${side.name}</div><div class="rwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>`;
      case 'round': return `<p class="sub">Round ${v.round + 1} of ${v.rounds}</p><div class="prompt huge">First, a quick one</div><p class="sub lg">Letters appear by themselves. Buzz as soon as you know it.</p>`;
      case 'toss': return `${this.board(v)}${y.out ? `<div class="prompt huge">${v.solo ? "You're" : 'Your side is'} out of this one</div>` : `<button class="rbuzz" data-a="g-buzz">BUZZ<small>${b!.dusk ? `your berries +${b!.value}` : berries(b!.value)}</small></button>`}`;
      case 'buzzed': case 'solve': return mine ? `${this.head(v, 'Spell it out')}${this.board(v, true)}${this.keys(v, 'Say it', b!.quick || b!.dusk ? '' : b!.called)}` : `${this.board(v)}<div class="prompt huge">${by} ${ph.k === 'solve' ? 'is solving it' : 'buzzed'}</div>`;
      case 'wrong': return `${this.board(v)}<div class="prompt huge">${ph.text ? 'No, not that' : 'Too slow'}</div>${ph.saved ? '<p class="sub lg">But a feather saves the go.</p>' : ''}${this.nest(v)}`;
      case 'turn': {
        if (!mine) return `${this.board(v)}${ours ? `<p class="sub lg">${by} is about to spin. Whisper a letter?</p>${this.tiles('idea', y.letters, y.idea)}` : `<div class="prompt">${by} is about to spin</div>`}${this.nest(v)}`;
        const said = y.ideas.length ? `<div class="rsaid">${y.ideas.map(x => `<span><b>${x.l}</b> says ${esc(x.name)}</span>`).join('')}</div>` : '', vow = y.vowels.length > 0 && side.pot >= y.vowelCost;
        if (this.mode === 'vowel') return `${this.head(v, y.vowelCost ? `A vowel for ${y.vowelCost}` : 'Pick a vowel. No charge')}${this.board(v)}${this.tiles('vowel', y.vowels)}${btn('back', 'Back', 'big alt')}`;
        return `${this.head(v, y.letters.length ? 'Flick the wreath' : 'Only vowels left!')}${this.board(v)}${said}${y.crack.map(e => btn('crack', `Crack ${e.rid === me.rid ? 'your' : `${esc(e.name)}'s`} egg<small>Solve it with that answer</small>`, 'big egg', `data-r="${e.rid}"`)).join('')}
          <div class="row2 rslim">${btn('vowels', `Buy a vowel<small>${y.vowelCost ? `${y.vowelCost} berries` : 'No charge now'}</small>`, 'big alt', vow ? '' : 'disabled')}${btn('solve', 'Solve it<small>Know the lot?</small>', 'big alt')}</div>${y.letters.length ? this.wheel(v, true) : ''}`;
      }
      case 'spin': return `<div class="prompt huge">${mine ? 'Round it goes…' : `${by} spins…`}</div>${this.wheel(v, false)}${this.nest(v)}`;
      case 'letter': {
        const w = WEDGES[ph.w], n = worth(w, v.round); if (mine) return `${this.head(v, `${n} for every one${LABEL[w.k] ? `, and a ${LABEL[w.k].toLowerCase()}` : ''}`)}${this.board(v)}${y.ideas.length ? `<div class="rsaid">${y.ideas.map(x => btn('call', `<b>${x.l}</b> says ${esc(x.name)}`, '', `data-l="${x.l}"`)).join('')}</div>` : ''}<p class="sub lg">Call a consonant</p>${this.tiles('call', y.letters)}`;
        return `${this.board(v)}${ours ? `<p class="sub lg">${n} each. Whisper a letter to ${by}?</p>${this.tiles('idea', y.letters, y.idea)}` : `<div class="prompt">${by} is calling a letter for ${n}</div>`}${this.nest(v)}`;
      }
      case 'hit': return `${this.board(v)}<div class="prompt huge">${ph.n === 1 ? 'One' : ph.n} ${ph.l}${ph.n > 1 ? 's' : ''}!</div>${ph.gain ? `<p class="sub lg">${berries(ph.gain)}${ph.gift === 'feather' ? ', and a feather' : ph.gift ? ', present and all' : ''}</p>` : ''}${this.nest(v)}`;
      case 'miss': return `${this.board(v)}<div class="prompt huge">${ph.l ? `No ${ph.l}` : 'Too slow'}</div>${ph.saved ? '<p class="sub lg">But a feather saves the go.</p>' : ''}${this.nest(v)}`;
      case 'bad': return `<div class="prompt huge">${WEDGES[ph.w].k === 'cat' ? (ph.lost ? `The cat ate ${berries(ph.lost)}!` : 'The cat! Nothing to eat, though') : 'Snowed in!'}</div>${ph.saved ? '<p class="sub lg">But a feather saves the go.</p>' : ''}${this.wheel(v, false)}${this.nest(v)}`;
      case 'dusk': return `<div class="prompt huge">It's getting dark</div><p class="sub lg">Letters will appear by themselves. Buzz when you know it.</p>`;
      case 'solved': { const e = v.eggs.find(x => x.rid === me.rid); return `<div class="prompt huge">${!b!.won ? 'Nobody got it' : b!.won === me.rid ? `Yes! +${b!.gain}` : `${this.nm(v, b!.won)} got it`}</div>${this.board(v, false, true)}${e ? `<div class="card rnest"><b>${e.ok ? `Your egg hatched! +${e.worth}` : 'Your egg was rotten'}</b><small>${esc(e.t)}</small></div>` : ''}`; }
      case 'score': return `<div class="prompt huge">${v.solo ? berries(me.berries) : `${side.name}: ${side.score}`}</div><p class="sub lg">${v.solo ? "That's your haul so far." : `${berries(me.berries)} of them came from you.`}</p>`;
      case 'finalintro': return `<div class="prompt huge">The final</div><p class="sub lg">On your own, no conferring. Everyone gets the same phrase.</p>`;
      case 'pick': {
        const f = y.fin!, n = this.picks.length, vow = [...this.picks].some(l => VOWELS.includes(l)), con = [...this.picks].filter(l => !VOWELS.includes(l)).length; if (f.picks) return `${this.board(v)}<div class="prompt huge">You asked for ${[...f.picks].join(' ')}</div><p class="sub lg">Get it right to win ${FIN_BASE + (FIN_PICKS - f.picks.length) * FIN_EXTRA}.</p>`;
        const t = (l: string, full: boolean) => { const on = this.picks.includes(l); return `<button data-a="g-pick" data-l="${l}" class="${on ? 'on' : ''}" ${!on && full ? 'disabled' : ''}>${l}</button>`; }, free = (l: string) => !GIVEN.includes(l);
        return `${this.head(v, n ? `Playing for ${FIN_BASE + (FIN_PICKS - n) * FIN_EXTRA}` : 'Which letters do you need?')}${this.board(v)}<p class="sub">Up to 3 consonants and a vowel. Fewer letters, bigger prize.</p><div class="rtiles">${[...CONSONANTS].filter(free).map(l => t(l, con >= 3)).join('')}</div><div class="rtiles">${[...VOWELS].filter(free).map(l => t(l, vow)).join('')}</div>${btn('picked', n ? `Just ${n === 1 ? 'this one' : `these ${n}`}` : 'Pick at least one', 'big', n ? '' : 'disabled')}`;
      }
      case 'final': { const f = y.fin!; return f.state === 'won' ? `<div class="prompt huge">Safe in the nest! +${f.prize}</div><p class="sub lg">Keep a straight face until time is up.</p>` : `${this.head(v, `For ${berries(f.prize)}`)}${this.board(v, true)}${this.keys(v, 'Try it', GIVEN + f.picks)}`; }
      case 'finalshow': { const f = y.fin!; return `<div class="prompt huge">${f.state === 'won' ? 'You got it!' : 'Time!'}</div>${this.board(v, false, true)}<div class="rpay">+${f.prize}<small>berries from the final</small></div>`; }
      case 'over': {
        const best = Math.max(...v.players.map(p => p.berries)), star = me.berries === best, top = Math.max(...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${v.solo ? (star ? 'You win the berries!' : 'Good game') : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`}</div><div class="rpay">${me.berries}<small>${star && !v.solo ? "berries of your own. You're the top bird!" : 'berries of your own'}</small></div>`;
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
      case 'g-choose': c.send({ k: this.doing(v), t: d.t }); return false;
      case 'g-buzz': case 'g-solve': c.send({ k: a.slice(2) }); return false;
      case 'g-spin': c.send({ k: 'spin', p: 0.5 }); return false; // for a keyboard; a finger has already spun it, and the second ask is ignored
      case 'g-call': case 'g-vowel': case 'g-idea': c.send({ k: a.slice(2), l: d.l }); return false;
      case 'g-crack': c.send({ k: 'crack', r: d.r }); return false;
      case 'g-vowels': this.mode = 'vowel'; return true; case 'g-back': this.mode = ''; return true;
      case 'g-nest': this.mode = 'egg'; this.clear(); return true; case 'g-unnest': this.mode = ''; this.clear(); return true;
      case 'g-pick': { const l = d.l!; this.picks = this.picks.includes(l) ? this.picks.replace(l, '') : this.picks + l; return true; }
      case 'g-picked': c.send({ k: 'picks', t: this.picks }); return false;
    }
    return false;
  }
}
