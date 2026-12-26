// Mistletoe Manor on a player's phone: Play (what to do now), Cards (your hand), Notebook and Theories.
// Your cards are never on the Play screen unless you have to show one, so a phone left on the table gives little away.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { SUSPECTS, ROOMS, KINDS, KIND_NAMES, HAUNTS, R0, cardName, kindOf, ways, type Way } from './board';
import { T, type PubTheory, type View } from './engine';
import { SCENE } from './scene';
import { suspicions } from './brain';
import { sounds } from './sound';
import { phonePictures } from './art';
import { board } from './pocket';

type Tab = 'play' | 'cards' | 'notes' | 'log';
const MARKS = ['', '✗', '?', '★'];
const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;

export class ManorPhone implements PhoneGame<View> {
  start = SCENE;
  tab: Tab = 'play'; grid = false; pickS = -1; pickW = -1; accusing = false; pickR = -1; sure = false; sent = ''; turnKey = ''; wait = false; big = false; now = 0; alone = false; scroll: [number, number] | null = null;
  rules = `<p><b>Who</b> killed Lord Mistletoe, <b>with what</b>, and <b>where</b>? One card of each is sealed in the envelope. The rest are dealt out.</p>
    <p><b>On your turn</b> walk to a room and put a theory to the table. The next player who holds one of those cards secretly shows it to you, so you can cross it off.</p>
    <p><b>When you're sure,</b> accuse. Right, and you win. Wrong, and you're out.</p>`;

  lobby(v: View, c: PhoneCtx) {
    phonePictures(); const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const u = SUSPECTS[me.suspect];
    return `<div class="title"><p>${esc(me.name)}, you are</p><h1 class="ptitle">${u.name}</h1></div><div class="mbadge pic p${me.suspect}" style="--c:${u.color}"></div>${btn('suspect', 'Be someone else', 'big alt')}
      <div class="card"><label class="fld">At the table</label><div class="mwho">${v.players.map(p => `<span style="--c:${SUSPECTS[p.suspect].color};--i:${SUSPECTS[p.suspect].ink}">${esc(p.name)}</span>`).join('')}</div></div>`;
  }

  changed(v: View, was: View | null, c: PhoneCtx) {
    const me = v.you; if (!me) return;
    if (was) sounds(v, was, me.i);
    if (!was || was.gid !== v.gid) { this.tab = 'play'; clean(v.gid); }
    const k = v.turns + ':' + v.phase.k; if (k !== this.turnKey) { this.turnKey = k; this.pickS = this.pickW = this.pickR = -1; this.accusing = this.sure = false; this.sent = ''; }
    // the TV tells the ending first
    if (v.phase.k === 'over' && v.phase.why === 'solved' && !this.told(v, c.now())) setTimeout(() => c.render(), Math.max(60, v.phase.at + T.howl - c.now() + 60));
    const need = (x: View | null) => !!x && !!x.you && (x.you.must.length > 0 || (x.turn === x.you.i && x.phase.k === 'turn' && !x.players[x.you.i].out));
    if (need(v) && !(need(was) && was!.turns === v.turns)) { this.tab = 'play'; try { navigator.vibrate?.(200); } catch { /* */ } }
    void c;
  }

  /** with no TV: the board stays out of the way of a turn, a choice and the other tabs, until somebody accuses */
  busy(v: View) {
    const k = v.phase.k; if (k === 'accuse' || k === 'wrong' || k === 'over' || !v.you) return false;
    return this.tab !== 'play' || v.you.must.length > 0 || (v.turn === v.you.i && ['turn', 'rolled', 'theory', 'end'].includes(k));
  }
  told(v: View, now: number) { const p = v.phase; return p.k !== 'over' || p.why !== 'solved' || now >= p.at + T.howl; }

  screen(v: View, c: PhoneCtx) {
    this.now = c.now(); this.alone = c.alone; this.wait = !this.told(v, this.now);
    this.load(v); phonePictures();
    const me = v.you; if (!me) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const p = v.players[me.i], u = SUSPECTS[p.suspect], ph = v.phase;
    const mine = v.turn === me.i && ph.k !== 'over', act = me.must.length > 0 || (mine && ['turn', 'rolled', 'theory', 'end'].includes(ph.k));
    const tabs = ([['play', 'Play'], ['cards', 'Cards'], ['notes', 'Notebook'], ['log', 'Theories']] as [Tab, string][]).map(([t, n]) => `<button class="${this.tab === t ? 'on' : ''}" data-a="g-tab" data-t="${t}">${n}${t === 'play' && act && this.tab !== 'play' ? '<i></i>' : ''}</button>`).join('');
    const nag = act && this.tab !== 'play' ? btn('tab', me.must.length ? 'You have to show a card' : "It's your move", 'mnag', 'data-t="play"') : '';
    const bar = `<div class="mbar" style="--c:${u.color}"><i class="pic p${p.suspect}"></i><b>${esc(p.name)}</b><span>${p.out ? 'Out of the hunt' : u.name}</span></div><nav class="mtabs">${tabs}</nav>${nag}`;
    const body = this.tab === 'cards' ? this.cards(v) : this.tab === 'notes' ? this.notes(v) : this.tab === 'log' ? this.log(v) : this.play(v);
    // the other tabs only redraw when what they show changes, so reading and note-taking are not disturbed
    const at = 'at' in ph ? ph.at : 0, base = [this.tab, act, p.out].join();
    const key = this.tab === 'play' ? [base, v.v, ph.k, at, this.pickS, this.pickW, this.pickR, this.accusing, this.sure, this.sent, this.wait, this.big, me.rest > this.now, ph.k === 'move' ? Math.floor((this.now - ph.at) / T.hop) : ''].join('|') : [base, v.theories.length, me.seen.length, me.gave.length, v.theories.map(t => t.passed.length + t.by).join(), this.grid].join('|');
    void c; return { key, body: bar + body };
  }

  // ---------- Play ----------
  house(v: View, picks: Way[] = []) { return board(v, v.players[v.you!.i].suspect, this.now, picks, this.big); }
  /** a bigger board is wider than the phone: start with your own piece in the middle, then stay where it was left */
  drawn(el: HTMLElement) {
    const w = el.querySelector('.mwin.wide') as HTMLElement | null; if (!w) { this.scroll = null; return; }
    if (this.scroll) [w.scrollLeft, w.scrollTop] = this.scroll; else { const m = el.querySelector('.mtok.me') as HTMLElement | null; if (m) { w.scrollLeft = m.offsetLeft - w.clientWidth / 2; w.scrollTop = m.offsetTop - w.clientHeight / 2; } }
    w.addEventListener('scroll', () => { this.scroll = [w.scrollLeft, w.scrollTop]; });
  }
  play(v: View): string {
    const me = v.you!, ph = v.phase, p = v.players[me.i], cur = v.players[v.turn], who = esc(cur.name), mine = v.turn === me.i, at = v.places[p.suspect];
    const clock = v.until ? `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>` : '';
    const t = v.theories[v.theories.length - 1];
    if (me.must.length) return this.sent ? wait('Showing it…') : `<div class="prompt">${who} asked about these. Show one:</div><div class="mhand">${me.must.map(c => card(c, `data-a="g-show" data-c="${c}"`)).join('')}</div><p class="sub">Only ${who} will see it.</p>${clock}`;
    if (this.wait) return wait('…');
    if (ph.k === 'over') return `<div class="prompt huge">${ph.winner === p.rid ? 'You cracked it!' : ph.winner ? esc(v.players.find(q => q.rid === ph.winner)!.name) + ' wins' : 'The murderer got away'}</div><p class="sub lg">What was in the envelope:</p><div class="mhand small">${(v.envelope || []).map(c => card(c)).join('')}</div>${(v.held || []).length ? `<p class="sub lg">Who held what:</p><div class="mlog held">${v.held!.map((h, i) => `<div style="--c:${SUSPECTS[v.players[i].suspect].color}"><b>${i === me.i ? 'You' : esc(v.players[i].name)}</b><span>${h.map(c => `<i class="pic mini p${c}" title="${cardName(c)}"></i>`).join('')}</span></div>`).join('')}</div>` : ''}`;
    if (ph.k === 'intro') return `<div class="prompt huge">Lord Mistletoe is dead</div><p class="sub lg">These are your cards. None of them did it. Keep them to yourself.</p><div class="mhand small">${me.hand.map(c => card(c)).join('')}</div>`;
    if (mine && this.sent) return wait('One moment…');
    if (mine && this.accusing && (ph.k === 'turn' || ph.k === 'end')) return this.accuse();
    const accuse = btn('accuse', 'Make an accusation<small>Right wins the game. Wrong and you\'re out</small>', 'big alt');
    if (mine) switch (ph.k) {
      case 'turn': {
        const tun = at < 100 ? ROOMS[at].tunnel : undefined, any = v.settings.walk === 'any';
        return `<div class="prompt huge">Your turn</div><p class="sub lg">${at < 100 ? `You're in the ${ROOMS[at].name}.` : "You're in the corridor."}</p>
          ${p.dragged && at < 100 ? btn('do', `Stay for a theory here<small>Someone brought you to the ${ROOMS[at].name}</small>`, 'big', 'data-k="stay"') : ''}
          ${btn('do', any ? 'Go to another room' : '🎲 Roll the dice', 'big', 'data-k="roll"')}
          ${tun !== undefined ? btn('do', `Take the secret tunnel<small>To the ${ROOMS[tun].name}</small>`, 'big alt', 'data-k="tunnel"') : ''}${clock}${this.house(v)}${v.settings.help !== false ? this.left(v, true) : ''}${accuse}`;
      }
      case 'rolled': {
        const rooms = ways(at, ph.steps), near = rooms.filter(x => x.ok), far = rooms.filter(x => !x.ok);
        // the rooms still in question come first, so nobody walks to one they have crossed off without meaning to
        const help = v.settings.help !== false, shut = (x: Way) => help && this.known(R0 + x.r); near.sort((a, b) => +shut(a) - +shut(b));
        const row = (x: Way) => btn('go', `<i class="pic p${R0 + x.r}"></i><b>${ROOMS[x.r].name}${shut(x) ? '<small>Crossed off in your notebook</small>' : ''}</b><span>${x.note}</span>`, 'mroom' + (x.ok ? ' ok' : '') + (shut(x) ? ' shut' : ''), `data-r="${x.r}"`);
        return `<div class="prompt huge">${ph.dice.length ? `You rolled ${ph.steps}` : 'Where to?'}</div><p class="sub lg">Tap a room on the board, or choose below.</p>${this.house(v, rooms)}${near.length ? near.map(row).join('') : '<p class="sub lg">No room in reach this time.</p>'}${far.length ? `<p class="sub">Or walk towards:</p>${far.map(row).join('')}` : ''}${clock}`;
      }
      case 'theory': return `<div class="prompt">It happened in the ${ROOMS[at].name}…</div><p class="sub">You always ask about the room you're in. To test another room, go there.</p>${this.chooser(0, this.pickS, 's')}${this.chooser(1, this.pickW, 'w')}
          <button class="big mstick" data-a="g-theory" ${this.pickS < 0 || this.pickW < 0 ? 'disabled' : ''}>${this.pickS < 0 ? 'Choose who' : this.pickW < 0 ? 'Choose what with' : `${SUSPECTS[this.pickS].name}, ${cardName(this.pickW)}: ask!`}</button>${clock}`;
      case 'end': {
        const s = me.seen.find(x => x.n === v.theories.length - 1);
        return (s ? `<div class="prompt">${esc(v.players[s.by].name)} shows you</div><div class="mhand mflip">${card(s.c)}</div><p class="sub lg">So it's innocent. Crossed off in your notebook.</p>` : `<div class="prompt huge">Nobody could show a card!</div>${this.sealed(v, v.theories[v.theories.length - 1])}`) + btn('do', 'End my turn', 'big', 'data-k="end"') + accuse + clock;
      }
    }
    // everybody else's turn, and the parts told on the TV
    const g = t && me.gave.find(x => x.n === v.theories.length - 1);
    const line = ph.k === 'accuse' ? `${mine ? 'You make' : who + ' makes'} an accusation!` : ph.k === 'wrong' ? (mine ? 'Wrong. You\'re out.' : `${who} got it wrong.`)
      : ph.k === 'ask' || ph.k === 'show' ? `${mine ? 'Your' : who + "'s"} theory` : ph.k === 'end' ? (t && t.by >= 0 ? (g ? `You showed ${who}` : `${esc(v.players[t.by].name)} showed ${who} a card`) : `Nobody could help ${who}`) : ph.k === 'rolled' ? (ph.dice.length ? `${who} rolled ${ph.steps}` : `${who}'s turn`) : ph.k === 'move' ? `${mine ? 'You\'re' : who + ' is'} on the move` : `${who}'s turn`;
    const show = ph.k === 'accuse' || ph.k === 'wrong' ? ph.cards : (ph.k === 'ask' || ph.k === 'show' || ph.k === 'end') && t ? (g && ph.k === 'end' ? [g.c] : t.cards) : [];
    const extra = ph.k === 'wrong' && mine ? 'You still have to show cards when asked. The rest of the time, you can haunt the house.' : ph.k === 'ask' && t ? (ph.i < v.players.length ? `Asking ${esc(v.players[(t.who + ph.i) % v.players.length].name)}…` : '') : ph.k === 'show' ? `${esc(v.players.find(q => q.rid === ph.by)!.name)} has something to show` : ph.k === 'turn' ? 'A good moment to look at your notebook.' : '';
    return `<div class="prompt huge">${line}</div>${show.length ? `<div class="mhand small">${show.map(c => card(c)).join('')}</div>` : ''}<p class="sub lg">${extra}</p>${this.ghost(v)}${ph.k === 'accuse' || ph.k === 'wrong' || this.alone ? '' : this.house(v)}`;
  }
  /** nobody else could show a card, so whichever of the three this player doesn't hold is sealed up */
  sealed(v: View, t: PubTheory) {
    if (v.settings.help === false) return `<p class="sub lg">Any of the three you don't hold yourself is in the envelope.</p>`;
    const l = t.cards.filter(c => !v.you!.hand.includes(c)); return l.length ? `<p class="sub lg">Nobody else has these and nor do you, so ${l.length > 1 ? 'they are' : 'it is'} in the envelope:</p><div class="mhand small">${l.map(c => card(c)).join('')}</div>` : '<p class="sub lg">You hold all three yourself, so this tells you nothing new.</p>';
  }
  /** cards this player has proved to be in the envelope */
  proved(v: View, c: number) { return v.settings.help !== false && v.theories.some(t => t.who === v.you!.i && t.by < 0 && t.passed.length === v.players.length - 1 && t.cards.includes(c)) && !v.you!.hand.includes(c); }
  /** out of the hunt, but not out of the house */
  ghost(v: View) {
    const me = v.you!, k = v.phase.k; if (!v.players[me.i].out || k === 'accuse' || k === 'wrong' || k === 'over') return ''; const rest = me.rest > this.now;
    return `<div class="card mghost"><b>You're a ghost now</b><p>Haunt ${where.name} while the others play.</p><div class="mpicks">${HAUNTS.map((h, i) => `<button class="mpick" data-a="g-haunt" data-c="${i}" ${rest ? 'disabled' : ''}>${h[0]}</button>`).join('')}</div>${rest ? `<p class="timer" data-until="${me.rest}" data-fmt="Gathering your strength… {s}s"></p>` : ''}</div>`;
  }
  /** what could still be in the envelope, going by your own cards, what you were shown, and your crosses */
  left(v: View, secret = false) { // secret: on the Play screen, which others may see, only how many
    const n = suspicions(v, 0).map((a, k) => { const [x, y] = KINDS[k], sure = Array.from({ length: y - x }, (_, i) => x + i).filter(c => this.proved(v, c)); return sure.length ? sure : a.filter(c => this.marks[c] !== 1); });
    return `<div class="mleft">${n.map((l, k) => `<div class="${l.length === 1 ? 'found' : ''}"><small>${['Who', 'With what', 'Where'][k]}</small><b>${l.length !== 1 ? `${l.length} left` : secret ? 'You know!' : cardName(l[0])}</b></div>`).join('')}</div>`;
  }
  chooser(kind: number, picked: number, k: string) {
    const [a, b] = KINDS[kind]; let h = '';
    for (let c = a; c < b; c++) h += `<button class="mpick ${picked === c ? 'on' : ''}" data-a="g-pick" data-k="${k}" data-c="${c}"><i class="pic p${c}"></i>${cardName(c)}${this.known(c) ? '<em>✗</em>' : ''}</button>`;
    return `<label class="fld">${KIND_NAMES[kind]}</label><div class="mpicks">${h}</div>`;
  }
  accuse() {
    const all = [this.pickS, this.pickW, this.pickR], ready = all.every(c => c >= 0);
    if (this.sure && ready) return `<div class="prompt huge">Are you certain?</div><div class="mhand small">${all.map(c => card(c)).join('')}</div><p class="sub lg">If any of the three is wrong, you're out of the hunt.</p>${btn('accuse-yes', 'Open the envelope')}${btn('accuse-back', 'Not yet', 'big alt')}`;
    return `<div class="prompt">Your accusation</div>${this.chooser(0, this.pickS, 's')}${this.chooser(1, this.pickW, 'w')}${this.chooser(2, this.pickR, 'r')}
      <button class="big mstick" data-a="g-accuse-sure" ${ready ? '' : 'disabled'}>${ready ? 'Accuse' : 'Choose one of each'}</button>${btn('accuse-no', 'Never mind', 'big alt')}`;
  }

  // ---------- Cards ----------
  cards(v: View) {
    const me = v.you!, seen = uniq(me.seen.map(x => x.c));
    return `<p class="sub">Your cards. None of these is in the envelope.</p><div class="mhand small">${me.hand.map(c => card(c)).join('')}</div>${seen.length ? `<p class="sub">Shown to you</p><div class="mhand small">${seen.map(c => card(c, '', 'from ' + esc(v.players[me.seen.find(x => x.c === c)!.by].name))).join('')}</div>` : ''}`;
  }

  // ---------- Notebook ----------
  /** marks made by hand, kept on this phone only */
  marks: Record<string, number> = {}; gid = ''; view: View | null = null;
  load(v: View) { this.view = v; if (this.gid === v.gid) return; this.gid = v.gid; try { this.marks = JSON.parse(localStorage.getItem('mystery.notes.' + v.gid) || '{}') || {}; } catch { this.marks = {}; } }
  /** whose card it is, if this player has seen it: a seat number, or -1 */
  owner(v: View, c: number) { const me = v.you!; if (me.hand.includes(c)) return me.i; const s = me.seen.find(x => x.c === c); return s ? s.by : -1; }
  known(c: number) { return !!this.view && (this.owner(this.view, c) >= 0 || this.marks[c] === 1); }
  notes(v: View) {
    this.load(v); const me = v.you!, others = v.players.map((_, i) => i).filter(i => i !== me.i), help = v.settings.help !== false;
    const cellOf = (c: number, p: number): [string, boolean] => {
      const o = this.owner(v, c); if (o >= 0) return [o === p ? '✓' : '·', true];
      if (help && v.theories.some(t => t.cards.includes(c) && t.passed.includes(p))) return ['✗', true];
      return [MARKS[this.marks[c + ':' + p] || 0], false];
    };
    const rows = KINDS.map(([a, b], k) => {
      let h = `<tr class="h"><th>${KIND_NAMES[k]}</th>${this.grid ? others.map(p => `<th><span style="--c:${SUSPECTS[v.players[p].suspect].color};--i:${SUSPECTS[v.players[p].suspect].ink}">${esc(v.players[p].name.slice(0, 2))}</span></th>`).join('') : '<th></th>'}<th></th></tr>`;
      for (let c = a; c < b; c++) {
        const o = this.owner(v, c), hit = this.proved(v, c), m = o >= 0 ? '✗' : hit ? '★' : MARKS[this.marks[c] || 0];
        h += `<tr class="${o >= 0 ? 'done' : m === '✗' ? 'mine' : ''}"><td class="n"><div><i class="pic mini p${c}"></i><span>${cardName(c)}</span></div></td>`;
        if (this.grid) h += others.map(p => { const [x, fixed] = cellOf(c, p); return `<td>${fixed ? `<b>${x}</b>` : `<button data-a="g-mark" data-c="${c}:${p}">${x || '&nbsp;'}</button>`}</td>`; }).join('');
        else h += `<td class="o">${o === me.i ? 'yours' : o >= 0 ? esc(v.players[o].name) : hit ? 'in the envelope' : ''}</td>`;
        h += `<td class="m">${o >= 0 || hit ? `<b>${m}</b>` : `<button data-a="g-mark" data-c="${c}" aria-label="Mark ${cardName(c)}">${m || '&nbsp;'}</button>`}</td></tr>`;
      }
      return h;
    }).join('');
    return `<div class="seg"><button class="${this.grid ? '' : 'on'}" data-a="g-grid" data-g="0">Simple</button><button class="${this.grid ? 'on' : ''}" data-a="g-grid" data-g="1">Who has what</button></div>${help ? this.left(v) : ''}
      <table class="mbook ${this.grid ? 'grid' : ''}">${rows}</table><p class="hint">Tap a box for ✗ no, ? maybe, ★ I think so. Cards you hold or were shown are crossed off for you${this.grid && help ? ', and so is anyone who had nothing to show' : ''}.</p>`;
  }

  // ---------- Theories ----------
  log(v: View) {
    const me = v.you!; if (!v.theories.length) return '<p class="sub lg">No theories yet. Every one put to the table is listed here.</p>';
    const nm = (i: number) => (i === me.i ? 'You' : esc(v.players[i].name));
    return `<div class="mlog">${v.theories.map((t, n) => { const s = me.seen.find(x => x.n === n), g = me.gave.find(x => x.n === n);
      return `<div style="--c:${SUSPECTS[v.players[t.who].suspect].color}"><b>${nm(t.who)}</b> asked: ${t.cards.map(cardName).join(', ')}<small>${t.passed.length ? t.passed.map((x, i) => (i && nm(x) === 'You' ? 'you' : nm(x))).join(', ').replace(/, ([^,]+)$/, ' and $1') + ' had nothing. ' : ''}${t.by >= 0 ? `${nm(t.by)} showed ${s || g ? cardName((s || g)!.c) : 'a card'}.` : t.passed.length === v.players.length - 1 ? 'Nobody could show a card!' : ''}</small></div>`; }).reverse().join('')}</div>`;
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, n = +(d.c || 0); this.load(v);
    switch (a) {
      case 'g-tab': this.tab = d.t as Tab; scrollTo(0, 0); return true;
      case 'g-big': this.big = !this.big; this.scroll = null; return true;
      case 'g-haunt': c.send({ k: 'haunt', what: n }); return true;
      case 'g-suspect': c.send({ k: 'suspect' }); return false;
      case 'g-do': this.go(c, { k: d.k }); return true;
      case 'g-go': this.go(c, { k: 'go', room: +d.r! }); return true;
      case 'g-show': this.go(c, { k: 'show', c: n }); return true;
      case 'g-pick': if (d.k === 's') this.pickS = n; else if (d.k === 'w') this.pickW = n; else this.pickR = n; return true;
      case 'g-theory': this.go(c, { k: 'theory', s: this.pickS, w: this.pickW }); return true;
      case 'g-accuse': this.accusing = true; this.sure = false; this.pickS = this.pickW = this.pickR = -1; scrollTo(0, 0); return true;
      case 'g-accuse-no': this.accusing = false; scrollTo(0, 0); return true;
      case 'g-accuse-sure': this.sure = true; scrollTo(0, 0); return true;
      case 'g-accuse-back': this.sure = false; return true;
      case 'g-accuse-yes': this.go(c, { k: 'accuse', cards: [this.pickS, this.pickW, this.pickR] }); return true;
      case 'g-grid': this.grid = d.g === '1'; return true;
      case 'g-mark': this.marks[d.c!] = ((this.marks[d.c!] || 0) + 1) % MARKS.length; try { localStorage.setItem('mystery.notes.' + v.gid, JSON.stringify(this.marks)); } catch { /* */ } return true;
    }
    return false;
  }
  /** send it, and hold the buttons until the host answers (or give them back if the message got lost) */
  go(c: PhoneCtx, a: any) { const tag = this.sent = a.k + Math.random(); c.send(a); scrollTo(0, 0); setTimeout(() => { if (this.sent === tag) { this.sent = ''; c.render(); } }, 2500); }
}
const wait = (t: string) => `<div class="prompt huge">${t}</div>`;
const uniq = (a: number[]) => a.filter((x, i) => a.indexOf(x) === i);
function card(c: number, data = '', note = '') {
  const k = kindOf(c), tag = data ? 'button' : 'div';
  return `<${tag} class="mcard" ${data}><i class="pic p${c}"></i><small>${note || KIND_NAMES[k]}</small><b>${cardName(c)}</b></${tag}>`;
}
/** old games' notes are not worth keeping */
function clean(gid: string) { try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i) || ''; if (/^mystery\.notes\./.test(k) && k !== 'mystery.notes.' + gid) localStorage.removeItem(k); } } catch { /* */ } }
