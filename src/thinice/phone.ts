// Thin Ice on a player's phone: the floes in reach for whoever is crossing, two big buttons for everyone on the shore.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { CALL, CREAK, LIVES, type PubPlayer, type View } from './engine';
import { colOf, laneOf } from './lake';
import { sounds } from './sound';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff8a78', '#b9a2ff', '#ffcf6e', '#7dffcf', '#ff9fd6', '#8fd0ff', '#c5ec6a', '#ffb070'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.indexOf(p) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#8fb0c4');
export const letter = (i: number) => 'ABCDEF'[i];
/** has the ice made up its mind yet? Until it has, no screen gives the answer or the points away */
export function creaking(v: View, now: number) { const ph = v.phase; return (ph.k === 'step' || ph.k === 'finalshow') && now < ph.at + (v.until - ph.at) * CREAK; }
/** scores as they stood before the step that is still creaking */
export class Before {
  pts: Record<string, number> = {}; sides: Record<string, number> = {}; pot = 0; lives = LIVES; last: Record<string, number> = {};
  note(v: View, was: View | null) { const w = was && (v.phase.k === 'step' || v.phase.k === 'finalshow') ? (was.phase.k === v.phase.k ? null : was) : v; if (!w) return; this.pts = {}; w.players.forEach(p => { this.pts[p.rid] = p.pts; }); this.sides = {}; w.sides.forEach(s => { this.sides[s.id] = s.score; }); if (w.trip) { this.pot = w.trip.pot; this.lives = w.trip.lives; } if (w.last) this.last = w.last.lives; }
}

export class IcePhone implements PhoneGame<View> {
  start = SCENE; sel = -1; sure = false; at = ''; old = new Before();
  rules = `<p><b>Cross.</b> Each floe has something written on it. If it's true, it holds and the pot grows. If it's a lie, it cracks and the pot halves. Three lies and you're in the water with nothing.</p>
    <p><b>Call.</b> When someone else crosses, secretly say whether each floe will hold. Being right earns you points.</p>
    <p><b>Get help.</b> Whoever crosses can ask the shore once. Each side also has one rescue sleigh, which brings a crosser home with half the pot.</p>
    <p><b>The last crossing.</b> Everybody at once: three floes in each row, and only one is true. Get across earlier and you have a life to spare.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="isides">${v.sides.map((s, i) => btn('side', s.name, 'iside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="ime"><button class="ibadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="iwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="iwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="iwho">${who(v.players)}</div>`}</div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    if (was) sounds(v, was, c.rid); this.old.note(v, was);
    const at = v.phase.k + ('at' in v.phase ? v.phase.at : 0) + (v.trip ? v.trip.at : ''); if (at !== this.at) { this.at = at; this.sel = -1; this.sure = false; }
    const need = (x: View | null) => !!x && !!x.you && ((x.phase.k === 'choose' && x.you.crossing) || (x.phase.k === 'advice' && x.you.crossing) || x.you.calling || x.you.stepping || (x.you.vote.length > 0 && !x.you.voted));
    if (need(v) && (!was || v.phase.k !== was.phase.k)) { scrollTo(0, 0); try { navigator.vibrate?.(150); } catch { /* */ } }
  }

  // ---------- pieces ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  clock(v: View) { return `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`; }
  /** the whole lake, small: where the crosser is, and what has held or gone */
  map(v: View) {
    const c = v.trip!, w = 300 / c.cols, h = 21, fill = ['#3f6d86', '#dff3fc', '#45cfa2', '#020a14'];
    return `<svg class="imap" viewBox="0 0 330 ${h * 4.5 + 6}" aria-hidden="true"><rect x="0" y="0" width="12" height="100%" rx="4" fill="#dff3fc"/><rect x="318" y="0" width="12" height="100%" rx="4" fill="#ffcf6e"/>${c.floes.map((f, i) => { const x = 15 + colOf(i) * w, y = 3 + (laneOf(i) + (colOf(i) % 2) / 2) * h; return `<rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="6" fill="${f.lie && f.st < 2 ? '#a34b49' : fill[f.st]}"${i === c.pick ? ' stroke="#ffcf6e" stroke-width="3"' : ''}/>${i === c.at ? `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="7" fill="#ffcf6e" stroke="#06182c" stroke-width="2"/>` : ''}`; }).join('')}</svg>`;
  }
  stat(v: View, pot: number, lives: number, clock = true) { return `<div class="istat"><span class="lives" aria-label="${lives} lives left">${Array.from({ length: LIVES }, (_, i) => `<i class="${i < lives ? 'on' : ''}">♥</i>`).join('')}</span>${clock ? this.clock(v) : ''}<span>Pot ${pot}</span></div>`; }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const wait = creaking(v, c.now()), side = v.sides.find(s => s.id === me.side), pts = wait ? this.old.pts[me.rid] || 0 : me.pts;
    const bar = `<div class="ibar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? `${side.name}: ${wait ? this.old.sides[side.id] || 0 : side.score}` : 'Solo'}</small></div><span><b>${pts}</b><small>your points</small></span></div>`;
    return { key: [v.v, this.sel, this.sure, wait].join('|'), body: bar + this.main(v, me, wait) };
  }
  main(v: View, me: PubPlayer, wait: boolean): string {
    const y = v.you!, c = v.trip, ph = v.phase, who = c ? this.nm(v, c.who) : '';
    switch (ph.k) {
      case 'intro': { const s = v.sides.find(x => x.id === me.side); return `<div class="prompt huge">${s ? `You're with ${s.name}` : 'Everyone for themselves'}</div>${s ? `<div class="iwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}<p class="sub lg">True floes hold. Lies crack.</p>`; }
      case 'subject': case 'vote': {
        const s = v.sides.find(x => x.id === c!.side), head = `<p class="sub">Crossing ${c!.n + 1} of ${c!.of}${s ? `, ${s.name}` : ''}</p><div class="ibig">${esc(c!.cat)}</div>`;
        if (!y.vote.length) return head + `<p class="sub lg">${ph.k === 'subject' || !s || s.id === me.side ? 'Who should cross?' : `${s.name} are choosing who crosses.`}</p>`;
        return `${head}<div class="prompt">Who should cross?</div><div>${y.vote.map(r => { const p = v.players.find(q => q.rid === r)!; return `<button class="ivote${y.voted === r ? ' on' : ''}" style="--c:${colour(v, p)}" data-a="g-vote" data-r="${r}"><i>${faceImg(p.icon, colour(v, p))}</i>${r === me.rid ? 'Me! I\'ll go' : esc(p.name)}</button>`; }).join('')}</div><p class="sub">Your vote is secret.</p>${this.clock(v)}`;
      }
      case 'picked': return `<div class="prompt huge">${y.crossing ? "You're crossing!" : `${who} is crossing`}</div><div class="ibig">${esc(c!.cat)}</div><p class="sub lg">${y.crossing ? 'Step only on what is true.' : 'Get ready to call every step.'}</p>`;
      case 'choose': return y.crossing ? this.cross(v) : this.shore(v);
      case 'call': {
        const f = c!.floes[c!.pick], q = `<div class="icat">${esc(c!.cat)}</div><div class="ibig">${esc(f.t)}</div>`;
        if (!y.calling) return `${q}<p class="sub lg">${c!.asking ? 'Asking the shore. You can still back away.' : 'The ice is thinking about it…'}</p>${this.map(v)}`;
        return `${q}<div class="prompt">Will it hold?</div><div class="icall${y.call === null ? '' : ' set'}">${btn('call', 'Holds<small>It\'s true</small>', 'yes' + (y.call === true ? ' on' : ''), 'data-on="1"')}${btn('call', 'Cracks<small>It\'s a lie</small>', 'no' + (y.call === false ? ' on' : ''))}</div>${this.clock(v)}${c!.asking ? `<p class="sub">${who} will see what you say before stepping. Helping is optional.</p>` : ''}`;
      }
      case 'advice': {
        const f = c!.floes[c!.pick], l = Object.keys(c!.calls), says = `<div class="isay">${l.map(r => `<span class="${c!.calls[r] ? 'y' : ''}">${this.nm(v, r)}: ${c!.calls[r] ? 'holds' : 'cracks'}</span>`).join('') || '<p class="sub">Not a word from the shore.</p>'}</div>`;
        return `<div class="icat">${esc(c!.cat)}</div><div class="ibig">${esc(f.t)}</div>${says}${y.crossing ? `${btn('step', 'Step on it', 'big', 'data-on="1"')}${btn('step', 'Back away', 'big alt')}${this.clock(v)}` : `<p class="sub lg">Will ${who} trust you all?</p>${this.sleigh(v)}`}`;
      }
      case 'step': {
        const f = c!.floes[c!.pick]; if (wait) return `<div class="ibig">${esc(f.t)}</div><div class="prompt huge">Creak…</div>${this.map({ ...v, trip: { ...c!, at: c!.pick, floes: c!.floes.map((x, i) => (i === c!.pick ? { ...x, st: 1 } : x)) } })}`;
        const mine = c!.calls[me.rid], right = mine === ph.held, tail = y.crossing ? (ph.held ? '+100 in the pot' : c!.lives ? `The pot halves. ${c!.lives} ${c!.lives > 1 ? 'lives' : 'life'} left` : "That's three. In you go!") : mine === undefined ? 'You made no call' : right ? `You called it! +${v.sides.find(s => s.id === me.side)?.call || CALL}` : 'You called it wrong';
        return `<div class="ifloe ${ph.held ? 'good' : 'bad'}"><span>${esc(f.t)}</span></div><div class="prompt huge">${ph.held ? 'It holds!' : 'It was a lie!'}</div><p class="sub lg">${tail}</p>${this.map(v)}`;
      }
      case 'ashore': {
        const you = y.crossing, w = c!.why, got = c!.got[me.rid] || 0, n = you ? 'You' : who;
        return `<div class="prompt huge">${w === 'across' ? `${n} made it across!` : w === 'sleigh' ? `The sleigh brought ${you ? 'you' : who} home` : w === 'away' ? `${who} had to go` : w === 'time' ? `${n} ran out of time` : `${n} fell in!`}</div><p class="sub lg">${c!.banked ? `${c!.banked} banked` : 'The pot sinks to the bottom'}</p>${this.map(v)}<div class="ipay">+${got}<small>for you from this crossing</small></div>`;
      }
      case 'finalintro': return `<div class="prompt huge">The last crossing</div><p class="sub lg">Everybody at once. Three floes in every row, and only one is true.</p><div class="ipay">${'♥'.repeat(v.last!.lives[me.rid])}<small>${v.last!.lives[me.rid] > 1 ? 'You stayed dry earlier, so you have a life to spare' : 'One life. Tread carefully'}</small></div>`;
      case 'final': case 'finalshow': return this.last(v, me, wait);
      case 'over': {
        const best = Math.max(...v.players.map(p => p.pts)), star = me.pts === best, top = Math.max(0, ...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${v.solo ? (star ? 'You win!' : 'Good game') : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div><div class="ipay">${me.pts}<small>${star && !v.solo ? "points, and that makes you the star!" : 'points'}</small></div>`;
      }
    }
    return '';
  }
  /** the crosser: tap a floe, then say how */
  cross(v: View) {
    const c = v.trip!, col = Math.max(-1, c.at < 0 ? -1 : colOf(c.at)), one = (i: number, k: number) => { const f = c.floes[i]; return f.st === 2 ? btn('walk', `<i>${letter(k)}</i><span>${esc(f.t)}, safe</span>`, 'ifloe held', `data-i="${i}"`) : btn('sel', `<i>${letter(k)}</i><span>${esc(f.t)}</span>`, 'ifloe' + (this.sel === i ? ' on' : ''), `data-i="${i}"`) + (this.sel === i ? `${btn('go', 'Step on it', 'big')}${c.asked || v.players.length < 2 ? '' : btn('ask', 'Ask the shore first<small>Once a crossing</small>', 'big alt')}` : ''); };
    const group = (t: string, ok: (d: number) => boolean) => { const l = c.opts.map((i, k) => (ok(colOf(i) - col) ? one(i, k) : '')).join(''); return l ? `<div><p class="igrp">${t}</p>${l}</div>` : ''; };
    return `<div class="icat">${esc(c.cat)}</div>${this.stat(v, c.pot, c.lives)}${c.shore ? btn('shore', `Step ashore<small>and bank ${c.pot}</small>`) : ''}
      ${group(c.at < 0 ? 'Which one is true?' : 'Ahead', d => d > 0)}${group(c.shore ? 'Or go on for more' : 'Alongside', d => d === 0)}${group('Back', d => d < 0)}${this.sleigh(v)}${this.map(v)}`;
  }
  /** everyone else, while the crosser thinks */
  shore(v: View) {
    const c = v.trip!, who = this.nm(v, c.who);
    return `<div class="icat">${esc(c.cat)}</div>${this.stat(v, c.pot, c.lives)}<div class="prompt">${who} is choosing</div>${this.map(v)}<div>${c.opts.map((i, k) => (c.floes[i].st === 1 ? `<div class="ifloe"><i>${letter(k)}</i><span>${esc(c.floes[i].t)}</span></div>` : '')).join('')}</div>${this.sleigh(v)}`;
  }
  sleigh(v: View) {
    if (!v.you!.sleigh) return ''; const c = v.trip!, half = Math.floor(c.pot / 20) * 10, you = v.you!.crossing;
    return this.sure ? `<div class="card center"><p class="prompt">${you ? 'Whistle for' : 'Send'} the sleigh?</p><p class="sub">${you ? 'You come' : `${this.nm(v, c.who)} comes`} home with ${half}.${v.solo ? '' : ' Your side only has one.'}</p><div class="row2">${btn('nosleigh', 'Not yet', 'big alt')}${btn('sleigh', 'Yes, go!')}</div></div>` : btn('sure', `🛷 ${you ? 'Whistle for' : 'Send'} the sleigh<small>Home now, with ${half}</small>`, 'big alt');
  }
  last(v: View, me: PubPlayer, wait: boolean) {
    const f = v.last!, y = v.you!, show = v.phase.k === 'finalshow', pick = show ? f.picks[me.rid] : y.pick, was = this.old.last[me.rid] || 0, lives = wait ? was : f.lives[me.rid], head = `<div class="istat"><span class="lives"><i class="${lives > 0 ? 'on' : ''}">${'♥'.repeat(Math.max(1, lives))}</i></span>${show ? '' : this.clock(v)}<span>Row ${f.row + 1} of ${f.of}</span></div>`;
    const row = f.t.map((t, i) => (show || !y.stepping ? `<div class="ifloe${show && !wait ? (i === f.good ? ' good' : ' bad') : pick === i ? ' on' : ''}"><i>${letter(i)}</i><span>${esc(t)}</span></div>` : btn('pick', `<i>${letter(i)}</i><span>${esc(t)}</span>`, 'ifloe' + (pick === i ? ' on' : ''), `data-i="${i}"`))).join('');
    const say = show ? (wait ? 'Creak…' : f.got[me.rid] ? `Solid! +${f.got[me.rid]}` : was < 1 ? 'You\'re watching from the bank' : f.lives[me.rid] > 0 ? 'Splash! One life left' : 'Splash! You\'re out') : y.stepping ? 'Which one is true?' : 'You\'re drying off. Shout for your side!';
    return `${head}<div class="prompt">${say}</div><div>${row}</div>${y.stepping && !show ? `<p class="sub">${pick >= 0 ? 'Locked, unless you change your mind.' : `Worth ${f.pays[me.side] || f.worth}${v.solo ? '' : ' to you and your side'}.`}</p>` : ''}`;
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, t = v.trip;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-vote': c.send({ k: 'vote', r: d.r }); return false;
      case 'g-sel': this.sel = this.sel === +d.i! ? -1 : +d.i!; return true;
      case 'g-walk': c.send({ k: 'go', i: +d.i! }); return false;
      case 'g-go': c.send({ k: 'go', i: this.sel }); return false;
      case 'g-ask': c.send({ k: 'go', i: this.sel, ask: true }); return false;
      case 'g-shore': c.send({ k: 'shore' }); return false;
      case 'g-call': if (t) c.send({ k: 'call', i: t.pick, on: d.on === '1' }); return false;
      case 'g-step': c.send({ k: 'step', on: d.on === '1' }); return false;
      case 'g-sure': this.sure = true; return true;
      case 'g-nosleigh': this.sure = false; return true;
      case 'g-sleigh': c.send({ k: 'sleigh' }); return false;
      case 'g-pick': if (v.last) c.send({ k: 'pick', row: v.last.row, i: +d.i! }); return false;
    }
    return false;
  }
}
