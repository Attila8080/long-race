// Snap Crackers on a player's phone: one box to name pictures in, a tile for each picture, and the pictures themselves when they
// are switched on for phones. The box stays put while the rest changes around it, so the keyboard stays open.
import { board as where } from '../party/where';
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { T, span, type PubPlayer, type View } from './engine';
import { sounds } from './sound';
import { SCENE } from './scene';
import { ROUND, how, nameOf, poss, theme, icon, picUrl, fetchPics, landAt, lit } from './words';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff7f6e', '#7cc7ff', '#ffcf5a', '#ff9ecb', '#9fdc5c', '#c3a5ff', '#ffa94d', '#8fe3c0'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.indexOf(p) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#8fb5ae');
const box = () => document.getElementById('sanswer') as HTMLInputElement | null;
const at = (v: View) => ('at' in v.phase ? v.phase.at : 0);
const hosting = () => new URLSearchParams(location.search).has('host');

export class SnapPhone implements PhoneGame<View> {
  start = SCENE;
  text = ''; open = 0; sure = 0; zoom = -1; ctx: PhoneCtx | null = null; wired = false; told = false; thaw = { id: '', css: '' }; shown = { at: 0, late: 0 }; had: Record<string, string> = {};
  rules = `<p><b>Name what you see.</b> Pictures come up on the board, or on your phone if the host switches that on. Type every one you know, in any order. Wrong guesses cost nothing.</p><p><b>Get the full set</b> and a cracker goes off, with bonus points.</p>
    <p><b>Pick a cracker.</b> Choose a theme and get six pictures of your own. Any you miss, the others can take.</p><p><b>Teams.</b> Everyone who names a picture scores for their side. A bonus is shared out between you.</p>
    <p><a href="credits.html">Who took the pictures</a></p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return '';
    // a phone is running the game, so there may be no TV: put the pictures on phones, unless the host changes it back
    if (hosting() && !this.told) { this.told = true; if (v.settings.pics === 'tv') c.send({ k: 'notv' }); }
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Everyone for themselves this time.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="csides">${v.sides.map((s, i) => btn('side', s.name, 'cside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="cme"><button class="cbadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="cwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="cwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="cwho">${who(v.players)}</div>`}</div>
      <div class="card"><label class="fld">How do you want to answer?</label><div class="seg"><button class="${me.help ? '' : 'on'}" data-a="g-help" data-h="0">Type it</button><button class="${me.help ? 'on' : ''}" data-a="g-help" data-h="1">Give me choices<small>Good for little ones</small></button></div></div>`;
  }
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }

  changed(v: View, was: View | null, c: PhoneCtx) {
    this.ctx = c; this.wire(); if (was) sounds(v, was, c.rid); if (v.settings.pics === 'both' && v.step) fetchPics(v.step.pics.map(p => p.id).concat(v.load));
    const moved = !was || v.phase.k !== was.phase.k || at(v) !== at(was), y = v.you, y0 = was && was.you;
    if (moved) {
      if (v.phase.k === 'play') { this.open = 0; this.sure = 0; this.zoom = -1; this.text = ''; const b = box(); if (b) b.value = ''; if (!b || document.activeElement !== b) scrollTo(0, 0); }
      const mine = v.phase.k === 'pick' && v.step!.picker === c.rid; if (mine || (v.phase.k === 'play' && !(v.step!.part && v.step!.pics.length === 1))) { try { navigator.vibrate?.(mine ? [120, 80, 120] : 120); } catch { /* */ } }
    }
    // playing from choices: on to the next picture that still needs an answer
    if (y && y0 && !moved && y.noteN !== y0.noteN && y.choices.length) { const n = y.have.length, free = (i: number) => !y.have[i] && !y.wrong.includes(i); for (let k = 0; k < n && !free(this.open); k++) this.open = (this.open + 1) % n; }
    const root = document.getElementById('slive'), key = this.live(v);
    if (root && root.dataset.key === key) this.patch(v); else if (document.activeElement === box()) box()?.blur();
  }
  wire() {
    if (this.wired) return; this.wired = true;
    document.addEventListener('input', e => { if ((e.target as HTMLElement).id === 'sanswer') this.text = (e.target as HTMLInputElement).value; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'sanswer') { e.preventDefault(); this.say(); } });
    // keep the keyboard open when the button beside the box is tapped
    document.addEventListener('mousedown', e => { const b = (e.target as HTMLElement).closest && (e.target as HTMLElement).closest('[data-a=g-say]'); if (b) e.preventDefault(); });
  }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.ctx = c; const me = v.players.find(p => p.rid === c.rid); if (!me) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const k = this.live(v); if (k) { const p = this.parts(v, me); this.had = { ...p }; return { key: k, body: `<div id="slive" data-key="${k}">${Object.keys(p).map(id => (id === 'box' ? p.box : `<div id="s-${id}">${p[id]}</div>`)).join('')}</div>` }; }
    return { key: String(v.v), body: this.bar(v, me) + this.still(v, me) };
  }
  /** a screen that is patched rather than redrawn: its name, or '' for the others. Quick pictures share one from start to finish */
  live(v: View) { const st = v.step, k = v.phase.k; if (!st || !v.you || (k !== 'play' && k !== 'show')) return ''; if (st.kind === 'streak' || st.kind === 'frost') return 'run' + st.round; return k === 'play' ? 'live' + at(v) + (v.you.done ? 'done' : '') : ''; }
  patch(v: View) { const me = v.players.find(p => p.rid === v.you!.rid)!, p = this.parts(v, me); for (const id in p) if (id !== 'box') { const e = document.getElementById('s-' + id); if (e && this.had[id] !== p[id]) { this.had[id] = p[id]; e.innerHTML = p[id]; } } }
  redo(v: View) { const root = document.getElementById('slive'); if (root && root.dataset.key === this.live(v)) this.patch(v); }
  bar(v: View, me: PubPlayer) {
    const side = v.sides.find(s => s.id === me.side), show = v.phase.k === 'show', got = show && v.step ? v.step.got[me.rid] || 0 : 0;
    return `<div class="cbar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? `${side.name}: ${side.score - (show ? v.step!.gotSide[side.id] || 0 : 0)}` : 'Solo'}</small></div><span><b>${me.pts - got}</b><small>your points</small></span></div>`;
  }
  /** when something should appear, in step with the TV, as an animation delay. Worked out once for each show */
  after(v: View, ms: number) { if (this.shown.at !== at(v)) this.shown = { at: at(v), late: Math.max(0, this.ctx!.now() - at(v)) }; return `style="animation-delay:${Math.round(ms - this.shown.late)}ms"`; }
  img(v: View, i: number) {
    const st = v.step!, id = st.pics[i].id; let css = '';
    if (st.kind === 'frost' && v.phase.k === 'play') { if (this.thaw.id !== id + at(v)) { const long = span(v, st) * 0.85; this.thaw = { id: id + at(v), css: `animation:thaw ${Math.round(long)}ms linear ${-Math.max(0, Math.round(this.ctx!.now() - at(v)))}ms both` }; } css = this.thaw.css; }
    return `<div class="spix"><img src="${picUrl(id)}" alt="Picture ${i + 1}" style="${css}"></div>`;
  }
  /** the pieces of the screen while pictures are up */
  parts(v: View, me: PubPlayer): Record<string, string> {
    const st = v.step!, y = v.you!, n = st.pics.length, one = n === 1, both = v.settings.pics === 'both', play = v.phase.k === 'play', left = n - y.have.filter(Boolean).length, typing = !me.help && (one || !y.done);
    let head = ROUND[st.kind].go; if (one) head = `Picture ${st.part + 1} of ${st.parts}`; if (st.kind === 'board') head = `${theme(st.theme)}: ${st.control === me.side ? 'your six!' : 'grab what they miss'}`;
    const snap = st.kind === 'streak' ? `<div class="ssnap">${'SNAP'.split('').map((l, i) => `<i class="${i < lit(v.solo ? me.run : v.sides.find(s => s.id === me.side)!.run) ? 'on' : ''}">${l}</i>`).join('')}</div>` : '';
    const p: Record<string, string> = { bar: this.bar(v, me), head: `<div class="shead"><b>${head}</b>${snap}${play ? `<p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>` : ''}</div>` };
    if (one) p.pic = both ? this.img(v, 0) : `<p class="sub center">${play ? (st.kind === 'frost' ? `Look at ${where.name}. The sooner the better!` : `Look at ${where.name}. What is it?`) : ''}</p>`;
    let note = '';
    if (!play) { const q = st.pics[0], mine = !!y.have[0]; note = `<div class="snote ${mine ? 'yes' : 'no'} later" ${this.after(v, 250)}>${mine ? '✓ ' : ''}${esc(q.ans!)}${st.got[me.rid] ? ` <b>+${st.got[me.rid]}</b>` : ''}</div>`; }
    else if (y.note) note = `<div class="snote ${y.good ? 'yes' : 'no'}" data-n="${y.noteN}">${y.good ? '✓ ' : ''}${esc(y.note)}${one && y.good ? '. Got it!' : ''}</div>`;
    else if (y.done) note = '<div class="snote">Waiting for the others</div>';
    if (typing) p.box = `<div class="sbox"><input class="inp" id="sanswer" maxlength="48" autocomplete="off" autocorrect="on" autocapitalize="none" enterkeyhint="send" placeholder="${one ? 'What is it?' : 'Type one you can see'}" aria-label="Name a picture" value="${esc(this.text)}">${btn('say', 'Go', 'sgo')}</div>`;
    p.note = note;
    if (me.help && play && !y.done) { const i = this.open, l = y.choices[i] || []; p.ask = `${!one ? `<div class="prompt">Picture ${i + 1}</div>${both ? this.img(v, i) : ''}` : ''}<div class="cchoices">${y.have[i] || y.wrong.includes(i) ? '' : l.map(t => btn('choose', esc(t), 'cchoice', `data-t="${esc(t)}" data-i="${i}"`)).join('')}</div>`; }
    if (!one) p.tiles = this.tiles(v, me, both && !me.help);
    p.foot = play && !y.done ? `${!one && st.kind === 'final' && !me.help ? `<p class="sub center">${y.clues ? `You have ${y.clues} ${y.clues > 1 ? 'clues' : 'clue'}. Tap “clue” by a picture to use one.` : 'No clues left.'}</p>` : ''}${left ? btn('done', this.sure ? 'Tap again to finish' : one ? 'No idea. Skip it' : "That's all I know", 'clink') : ''}` : '';
    return p;
  }
  /** one for each picture: its number, and what you called it. Tap one for a closer look, or to choose an answer */
  tiles(v: View, me: PubPlayer, thumbs: boolean) {
    const st = v.step!, y = v.you!, n = st.pics.length;
    return `<div class="stiles n${n > 6 ? 12 : 6}${thumbs ? ' thumbs' : ''}">${st.pics.map((q, i) => {
      const got = y.have[i], bad = y.wrong.includes(i), side = q.side ? v.sides.findIndex(s => s.id === q.side) : -1, clue = y.clue[i];
      const can = st.kind === 'final' && !me.help && !got && !clue && y.clues > 0 && !y.done;
      return `<div class="stile${got ? ' got' : bad ? ' bad' : ''}${me.help && this.open === i && !y.done ? ' cur' : ''}${this.zoom === i ? ' zoom' : ''}${side >= 0 ? ' s' + side : ''}"><button data-a="g-tile" data-i="${i}">${thumbs ? this.img(v, i) : ''}<i>${i + 1}</i><b${got && /\S{11}/.test(got) ? ' class="long"' : ''}>${got ? esc(got) : bad ? '✕' : clue ? esc(clue) : side >= 0 && !can ? v.sides[side].name : ''}</b></button>${can ? btn('clue', 'clue', 'sclue', `data-i="${i}"`) : ''}</div>`;
    }).join('')}</div>`;
  }
  still(v: View, me: PubPlayer): string {
    const st = v.step!, y = v.you, both = v.settings.pics === 'both', ph = v.phase.k;
    switch (ph) {
      case 'intro': { const s = v.sides.find(x => x.id === me.side); return `<div class="prompt huge">${s ? `You're playing for ${s.name}` : 'Everyone for themselves'}</div>${s ? `<div class="cwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}<p class="sub lg center">See it, name it. ${both ? 'The pictures will be right here on your phone.' : `Keep your eyes on ${where.name}.`}</p>`; }
      case 'round': return `<p class="sub center">Round ${st.round + 1} of ${st.rounds}</p><div class="prompt huge">${ROUND[st.kind].name}</div><p class="sub lg center">${how(v)}</p>${st.round ? this.table(v) : ''}`;
      case 'pick':
        if (st.picker !== me.rid) return `<div class="prompt huge">${esc(nameOf(v, st.picker))} is choosing</div><p class="sub lg center">${st.control === me.side && !v.solo ? 'These six are for your side. Shout out what you want!' : 'You can take any that they miss.'}</p><div class="scrackers">${st.offers.map((o, i) => `<div class="scracker p${i}"><i>${icon(o)}</i>${theme(o)}</div>`).join('')}</div>`;
        return `<div class="prompt huge">Pick a cracker</div><p class="sub lg center">What ${v.solo ? 'do you' : 'does your side'} know best?</p><div class="scrackers">${st.offers.map((o, i) => btn('pick', `<i>${icon(o)}</i>${theme(o)}`, 'scracker p' + i, `data-t="${o}"`)).join('')}</div><p class="timer" data-until="${v.until}" data-fmt="{s}s"></p>`;
      case 'ready': return `<div class="prompt huge">${icon(st.theme)}<br>${theme(st.theme)}</div><p class="sub lg center">${st.control === me.side ? 'Six pictures coming up. Name them all!' : `${esc(poss(nameOf(v, st.control)))} pictures. Name any you can: you get the ones they miss.`}</p>`;
      case 'play': return '';
      case 'show': {
        const got = st.got[me.rid] || 0, n = st.pics.length, full = st.full.includes(me.rid) || st.full.includes(me.side);
        return `${both ? '' : `<p class="sub center">Look at ${where.name}</p>`}<div class="sshow${both ? ' thumbs' : ''}">${st.pics.map((q, i) => `<div class="${y && y.have[i] ? 'got' : ''}">${both ? this.img(v, i) : ''}<b class="later" ${this.after(v, i * T.each + 250)}>${both ? '' : i + 1 + '. '}${esc(q.ans!)}${y && y.have[i] ? ' ✓' : ''}</b></div>`).join('')}</div>
          <div class="later" ${this.after(v, landAt(n))}>${got ? `<div class="cpay up">+${got}<small>${full ? 'Full set! ' : ''}${st.kind === 'board' && st.control !== me.side ? 'for pictures they missed' : 'points of your own'}</small></div>` : '<p class="sub lg center">Nothing for you this time.</p>'}</div>`;
      }
      case 'over': {
        const best = Math.max(...v.players.map(p => p.pts)), star = me.pts === best, top = Math.max(0, ...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${star ? (v.solo ? 'You win!' : "You're the star player!") : v.solo ? 'Good game' : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div><div class="cpay up">${me.pts}<small>points</small></div>${v.solo ? '' : `<p class="sub lg center">${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}</p>`}${this.table(v)}<p class="sub center"><a href="credits.html">Who took the pictures</a></p>`;
      }
    }
    return '';
  }
  table(v: View) { return `<div class="card stable">${v.players.slice().sort((a, b) => b.pts - a.pts).map(p => `<div>${this.chip(v, p.rid)}<b>${p.pts}</b></div>`).join('')}</div>`; }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset; this.ctx = c; if (a !== 'g-done') this.sure = 0;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-help': c.send({ k: 'help', on: d.h === '1' }); return false;
      case 'g-pick': c.send({ k: 'pick', t: d.t }); return false;
      case 'g-say': this.say(); return false;
      case 'g-choose': c.send({ k: 'choose', i: +d.i!, t: d.t }); return false;
      case 'g-clue': c.send({ k: 'clue', i: +d.i! }); return false;
      case 'g-tile': { const i = +d.i!; if (v.you!.choices.length) this.open = i; else this.zoom = this.zoom === i ? -1 : i; this.redo(v); return false; }
      case 'g-done': if (!this.sure && v.step!.pics.length > 1) { this.sure = 1; this.redo(v); } else { this.sure = 0; c.send({ k: 'done' }); } return false;
    }
    return false;
  }
  say() { const b = box(), t = (b ? b.value : this.text).trim(); if (b) { b.value = ''; b.focus(); } this.text = ''; if (t) this.ctx!.send({ k: 'say', t }); }
}
