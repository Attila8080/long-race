// Wrap Stars on a player's phone: four pads, or a record to spin, and a strip showing the line as this player hears it.
// Nothing that is tapped waits for the TV: the pad sounds at once, the phone works out for itself how good the tap was, and the times go to the host in small bundles.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { play, preload, unlock } from '../party/audio';
import { board as where } from '../party/where';
import { beatMs, depthOf, spot, which, type PubPlayer, type View } from './engine';
import { ANSWER, BREAK, CALL, COUNT, IN, ROUNDS, WORTH, lineAt, lineFor, lineOf, places, shown, slackOf, taps, tier, wait } from './rounds';
import { blank, jam, jamPerfect, perfect, tap, type Tally, type Tap } from './judge';
import { C, LOOK, PADS, SCENE, dollUrl, glyph, headUrl, note } from './scene';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { CALLED, colour, counting, moved, verdict } from './tv';
import { PAD_SOUNDS, SWIPE } from './sound';
import { Clock } from './deck';

/** this phone was there when Hard was finished, so any screen it joins has Insane open */
const KEY = 'wrap.insane', kept = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;

export class WrapPhone implements PhoneGame<View> {
  start = SCENE; private told = false; private v: View | null = null; private c: PhoneCtx | null = null; private clock = new Clock(); private queue: Tap[] = []; private sentAt = 0; private y: Tally = blank(0); private before: number[] = []; private line = -1; private said = { t: 0, s: '', q: 0 }; private lit = [0, 0, 0, 0]; private count = 0;
  rules = `<p><b>Tap along.</b> The rapper's words are on four pads. Each line is on show before it starts: tap it on the beat, as the marker crosses it.</p><p><b>Two rounds are different.</b> In the first and the dark one, listen first. After 3, 2, 1, tap it back.</p>
    <p><b>Six rounds.</b> Copy it, share it out, spin it, remember it, say it backwards, and make up your own.</p><p><b>Points.</b> Near the beat is 5, perfect is 10, and they grow as the game gets harder. A line with every tap perfect counts double, and folds a paper bird. A stray tap costs as much as a near one earns.</p><p><b>Grades.</b> Every round you get one from E- to S+, and one for the whole game at the end. They go by your timing, whatever the level.</p>
    <p><b>Finding four pads hard?</b> Choose "Any pad" and only the timing counts. Lines don't double.</p>`;

  private pads(me: PubPlayer) { return `<div class="wany"><label class="fld">Your pads</label><div class="seg">${btn('any', 'Right pad<small>Lines can double</small>', me.any ? '' : 'on')}${btn('any', 'Any pad<small>Just the beat</small>', me.any ? 'on' : '', 'data-on="1"')}</div></div>`; }
  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; this.v = v; this.c = c; preload(PAD_SOUNDS); const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p)).join('') || '<em>Nobody yet</em>';
    if (!v.open && !this.told && kept()) { this.told = true; c.send({ k: 'open' }); }
    const pick = m === 'solo' ? '' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>' : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="wsides">${v.sides.map((s, i) => btn('side', s.name, 'wside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="wme"><button data-a="g-icon" aria-label="Change your paper doll"><img src="${dollUrl(me.icon, colour(v, me), 'happy')}" alt=""></button><div><b>${esc(me.name)}</b><small>Tap your doll to change it</small></div></div>${pick}<div class="card">${this.pads(me)}</div>
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="wwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="wwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="wwho">${who(v.players)}</div>`}</div>`;
  }
  private chip(v: View, p: PubPlayer) { return `<span style="--c:${colour(v, p)}"><img src="${headUrl(p.icon, colour(v, p))}" alt="">${esc(p.name)}</span>`; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; (window as any).__w = { v, now: c.now }; /* for automated tests */ this.clock.at(c.now()); if (!was || v.phase.k !== was.phase.k) { preload(PAD_SOUNDS); if (v.phase.k === 'song' || v.phase.k === 'check') { this.queue = []; this.line = -1; this.count = 0; scrollTo(0, 0); } }
    if (v.phase.k === 'over' && v.level === 2 && v.open && v.set.length === ROUNDS.length) try { localStorage.setItem(KEY, '1'); } catch { /* */ }
    const me = v.players.find(p => p.rid === c.rid), old = was && was.players.find(p => p.rid === c.rid); if (me && old && me.birds > old.birds) { this.say('Double!', 3); try { navigator.vibrate?.([30, 40, 30]); } catch { /* */ } }
  }
  busy(v: View) { return v.phase.k === 'song' || v.phase.k === 'check'; }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const me = v.players.find(p => p.rid === c.rid), ph = v.phase; if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' }; const r = which(v), R = ROUNDS[r];
    // these two are drawn once and then left alone: nothing may move under the player's thumbs
    if (ph.k === 'check') return { key: 'check' + ph.at, body: `<div class="wtop"><b>Sound check</b><i id="wsay"></i></div><p class="wtell">Listen to ${esc(where.name)}, and tap along with every clap.</p><div class="wone" id="wpads" data-p="0" role="button" aria-label="Tap with the claps"><span>Tap<br>on every clap</span></div>` };
    if (ph.k === 'song') return { key: 'song' + ph.at, body: `<div class="wtop"><b id="wtell">${esc(R.title)}</b><i id="wsay"></i><span id="wpts"></span></div><canvas id="wline"></canvas>${R.twist === 'scratch' ? `<div class="wdisc" id="wpads"><canvas id="wrec"></canvas></div>` : `<div class="wpads" id="wpads">${PADS.map((p, i) => `<div class="wpad" data-p="${i}" role="button" aria-label="${p.name}" style="--c:${p.c}"><canvas width="140" height="140"></canvas><b>${p.name}</b></div>`).join('')}</div>`}` };
    const side = v.sides.find(s => s.id === me.side), bar = `<div class="wbar" style="--c:${colour(v, me)}"><img src="${headUrl(me.icon, colour(v, me))}" alt=""><div><b>${esc(me.name)}</b><small>${side ? `${side.name}: ${side.score}` : 'Everyone for themselves'}</small></div><span><b>${me.score}</b><small>your score</small></span></div>`;
    if (ph.k === 'intro') return { key: 'intro' + ph.at + me.any + me.score, body: `${bar}<div class="prompt huge center">Round ${v.round + 1}<br>${R.title}</div><p class="sub lg center">${R.tip}${moved(v, R) ? ' Look out: your pads have moved!' : ''}</p>${this.pads(me)}` };
    const l = v.players.slice().sort((a, b) => b.score - a.score), at = l.findIndex(p => p.score === me.score) + 1, got = me.got[v.round] || 0;
    if (ph.k === 'marks') return { key: 'marks' + v.v, body: `${bar}${this.graded(me.grade, 'Your grade')}<div class="wbig">+${got}<small>${this.tally(me.hits[v.round])}<br>${at === 1 ? 'You are in front!' : `You are ${at}${['', 'st', 'nd', 'rd'][at] || 'th'} of ${l.length}`}</small></div><p class="sub lg center">${me.birds ? `${me.birds} paper bird${me.birds > 1 ? 's' : ''} so far` : 'Get every tap in a line perfect to double it'}</p>${v.round + 1 < v.set.length ? `<p class="sub lg center">Next: ${ROUNDS[v.set[v.round + 1]].title}</p>` : ''}` };
    const best = l.filter(p => p.score === l[0].score), top = Math.max(0, ...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
    return { key: 'over' + v.v, body: `${bar}<div class="prompt huge center">${v.solo ? (me.score === l[0].score ? (best.length > 1 ? "It's a tie at the top!" : 'You win!') : `${best.map(p => esc(p.name)).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}`) : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div>${this.graded(me.overall, 'Your grade for the night')}<div class="wbig">${me.score}<small>${this.tally(me.hits.reduce((a, h) => (h ? [a[0] + h[0], a[1] + h[1]] : a), [0, 0]))}<br>${me.birds ? `and ${me.birds} paper bird${me.birds > 1 ? 's' : ''}` : 'points'}</small></div>${v.won ? '<p class="prompt center">Insane is unlocked!</p>' : ''}` };
  }

  private graded(s: string, what: string) { return s ? `<div class="wgrade"><small>${what}</small><canvas id="wgr" role="img" aria-label="${s}"></canvas></div>` : ''; }
  private tally(h?: [number, number] | number[]) { return h ? `${h[0]} perfect, ${h[1]} near` : ''; }
  /** the grade comes down on the phone as it does on the TV */
  private grading(cv: HTMLCanvasElement) {
    const v = this.v!, ph = v.phase as { k: string; at: number }, over = ph.k === 'over', l = v.players.slice().sort((a, b) => b.score - a.score), k = l.findIndex(p => p.rid === v.you!.rid), s = over ? l[k].overall : l[k].grade, at = lands(k, l.length, 1.4 + l.length * 0.12), w = 320, h = 150, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; fetchLetters();
    const g = cv.getContext('2d')!, t = () => ((this.c!.now() - ph.at) / 1000) * v.rate - at; let hit = t() > 0.5; const paint = () => { if (!cv.isConnected) return; requestAnimationFrame(paint); const u = t(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); stamp(g, s, w / 2, h / 2, h * 0.76, u); if (!hit && u > 0.14) { hit = true; try { navigator.vibrate?.(s[0] === 'S' ? [60, 40, 60, 40, 200] : 90); } catch { /* */ } } }; paint();
  }

  // ---------- tapping ----------
  /** this phone's idea of how long the song has been on, ms, as the player's own ears have it when late is taken off */
  private pos(mono = performance.now()) { const ph = this.v!.phase as { at: number }; return this.clock.at(this.c!.now(), performance.now()) - (performance.now() - mono) - ph.at; }
  private say(s: string, q: number) { this.said = { t: performance.now(), s, q }; }
  private hit(p: number, stamp: number) {
    const v = this.v, c = this.c; if (!v || !c || !v.you || (v.phase.k !== 'song' && v.phase.k !== 'check')) return; const now = performance.now(), t = this.pos(Math.abs(now - stamp) < 400 ? stamp : now);
    const r = which(v), check = v.phase.k === 'check'; play(PAD_SOUNDS[check ? 2 : ROUNDS[r].twist === 'scratch' ? 4 : p], check ? 0.45 : 0.8, 0, 0, ROUNDS[r].twist === 'scratch' && !check ? SWIPE[p] : 1); this.lit[p] = now; this.queue.push([Math.round(t), p]);
    if (check) { this.count++; return; }
    // the same sums as the host does, so that nobody has to wait to be told
    const ms = beatMs(r, v.tempo), R = ROUNDS[r], li = lineFor(R, (t - v.you.lag) / ms); if (li < 0) return; const x = t - v.you.lag - (lineAt(R, li) + wait(R)) * ms; if (x < -0.45 * ms || x > ANSWER * ms) return; // still listening
    this.turn(li); const d = depthOf(v, li), k = slackOf(d, ms * v.rate) / v.rate, full = WORTH(d), own = v.you.own[li] ?? 15, any = v.you.any, free = R.lines[li].free, notes = taps(R, li, d); const q = free ? jam(this.y, [x, p], ms, this.before, k) : tap(notes, this.y, [x, p], ms, own, any, k); this.before.push(p);
    this.say(q < 0 ? CALLED[3] : q ? `${CALLED[q].replace('!', '')} +${q === 2 ? full : full / 2}` : CALLED[0], Math.max(0, q)); try { navigator.vibrate?.(q ? 12 : [20, 30, 20]); } catch { /* */ } if (!any && (free ? jamPerfect(this.y) : perfect(notes, this.y, own))) this.say('Double!', 3);
  }
  private turn(li: number) { if (this.line === li) return; this.line = li; this.before = []; const v = this.v!, R = ROUNDS[which(v)]; this.y = blank(R.lines[li].free ? 16 : taps(R, li, depthOf(v, li)).length); }
  private post(now: number) { if (!this.queue.length || now - this.sentAt < 140 || !this.v || !('at' in this.v.phase)) return; this.sentAt = now; this.c!.send({ k: 'tap', at: this.v.phase.at, l: this.queue.splice(0, 24) }); }

  drawn(el: HTMLElement) {
    const gr = el.querySelector('#wgr') as HTMLCanvasElement | null; if (gr && this.v && this.v.you) this.grading(gr); const pads = el.querySelector('#wpads') as HTMLElement | null; if (!pads) return; const v0 = this.v!, song = v0.phase.k === 'song', r = which(v0), R = ROUNDS[r], cv = el.querySelector('#wline') as HTMLCanvasElement | null, rec = el.querySelector('#wrec') as HTMLCanvasElement | null, say = el.querySelector('#wsay') as HTMLElement, tell = el.querySelector('#wtell') as HTMLElement | null, pts = el.querySelector('#wpts') as HTMLElement | null, d = Math.min(2, devicePixelRatio || 1);
    pads.oncontextmenu = e => e.preventDefault(); const cells = Array.from(pads.querySelectorAll<HTMLElement>('.wpad')); cells.forEach((q, i) => { const g = q.querySelector('canvas')!.getContext('2d')!; glyph(g, i, 70, 70, 46, '#fffaf0'); });
    // the pads take whatever is left of the screen, wherever the board above ends
    const size = () => { const top = pads.getBoundingClientRect().top + scrollY, h = Math.max(200, Math.min(620, innerHeight - top - 74)); if (Math.abs(h - pads.clientHeight) > 3) pads.style.height = h + 'px'; }; size();
    const at = (e: PointerEvent) => { unlock(); return e.timeStamp || performance.now(); };
    if (rec) {
      // a swipe counts when the finger has clearly set off, not when it stops; after that it has to turn or lift to count again
      const f = new Map<number, { x: number; y: number; way: number; far: number }>(); const w = Math.min(pads.clientWidth, pads.clientHeight) || 300; rec.width = rec.height = w * d; rec.style.width = rec.style.height = w + 'px';
      pads.onpointerdown = e => { at(e); e.preventDefault(); try { pads.setPointerCapture(e.pointerId); } catch { /* */ } f.set(e.pointerId, { x: e.clientX, y: e.clientY, way: -1, far: 0 }); };
      pads.onpointermove = e => { const q = f.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y, l = Math.hypot(dx, dy); if (l < 14) return; const way = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 0 : 3; if (way !== q.way) { q.way = way; this.hit(way, at(e)); } q.x = e.clientX; q.y = e.clientY; };
      pads.onpointerup = pads.onpointercancel = e => { f.delete(e.pointerId); };
    } else pads.onpointerdown = e => { const q = (e.target as HTMLElement).closest('[data-p]') as HTMLElement | null; e.preventDefault(); if (q) this.hit(+q.dataset.p!, at(e)); };
    pads.onpointerup = pads.onpointerup || (() => unlock());
    let laid = -1, saw = '', points = '', told = '', owned = -1, wide = 0, spin = 0, last = performance.now();
    const paint = () => {
      if (!pads.isConnected) return; requestAnimationFrame(paint); const v = this.v, now = performance.now(), dt = now - last; last = now; this.post(now); if (!v || !v.you) return; size(); const b0 = song && v.phase.k === 'song' ? (this.pos() - v.you.lag) / beatMs(r, v.tempo) : -1, li0 = b0 < lineAt(R, R.lines.length / 2) - BREAK ? 0 : R.lines.length - 1;
      const fresh = now - this.said.t < 700, s = v.phase.k === 'check' ? (this.count > 4 ? 'Keep going!' : this.count ? 'That\'s it' : '') : fresh ? this.said.s : ''; if (s !== saw) { saw = s; say.textContent = s; say.className = 'q' + this.said.q; const c = fresh && this.said.q && v.phase.k === 'song' ? colour(v, v.players.find(p => p.rid === v.you!.rid)!) : ''; say.style.color = c; say.style.background = c ? C.paper : ''; }
      if (song && li0 !== laid) { laid = li0; places(R, li0, spot(v)).forEach((p, i) => { if (cells[p]) cells[p].style.order = String(i); }); } (cells.length ? cells : [pads]).forEach((q, i) => q.classList.toggle('lit', now - this.lit[i] < 110)); if (!song || v.phase.k !== 'song' || !cv) return;
      const me = v.players.find(p => p.rid === v.you!.rid), n = String(me ? me.score : ''); if (n !== points) { points = n; pts!.textContent = n; }
      const ms = beatMs(r, v.tempo), b = (this.pos() - v.you.lag) / ms, show = shown(R), half = R.lines.length / 2, again = lineAt(R, half), li = lineOf(R, b), second = b >= again - BREAK, near = li >= 0 ? li : second ? half : 0, x = b - lineAt(R, near), go = CALL + COUNT, call = show && li >= 0 && x < CALL, rest = show && li >= 0 && x >= go + ANSWER, mine = li >= 0 && (!show || (x >= go && !rest)), count = counting(R, b); if (li >= 0 && (!show || x > go - 1)) { const f = lineFor(R, b); if (f >= 0) this.turn(f); }
      const own = v.you.own[near] ?? v.you.own[v.you.own.length - 1] ?? 15; if (own !== owned) { owned = own; cells.forEach((q, i) => q.classList.toggle('off', !(owned & (1 << i)))); }
      const line = R.lines[near], over = second && li < 0 && b > again, t = b < 0 ? 'Get ready' : over ? "That's a wrap!" : count ? count : rest ? verdict(v.was ? v.was.room : v.mood) : li < 0 ? (b < IN ? R.title : b > again - 6 ? 'Get ready' : verdict(v.mood)) : call ? 'Listen…' : line.free ? 'Make it up!' : show ? 'Your turn!' : R.twist === 'back' ? 'Right to left' : R.twist === 'scratch' ? 'Swipe along' : 'Tap along'; if (t !== told) { told = t; tell!.textContent = t; tell!.className = mine || count ? 'go' : ''; pads.dataset.count = count === 'Ready?' ? '' : count; pads.classList.toggle('go', mine || (!show && !over)); }
      const w = cv.parentElement!.clientWidth - 28, h = show ? 92 : 150; if (w !== wide) { wide = w; cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } const g = cv.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const dark = R.twist === 'dark' && mine;
      g.fillStyle = dark ? '#2a1a4a' : mine && show ? '#fff3c4' : C.paper; g.fillRect(0, 0, w, h); if (rec) this.disc(rec, d, (spin += dt * 0.0022 + (now - Math.max(...this.lit) < 120 ? dt * 0.02 : 0)), LOOK[R.id].c, now);
      const step = (w - 40) / 8, back = R.twist === 'back', X = (q: number) => 24 + (back ? 7 - q : q) * step, big = (s: string) => { g.fillStyle = C.berry; g.textAlign = 'center'; g.font = "400 30px 'Bowlby One',Impact,sans-serif"; g.fillText(s, w / 2, h / 2 + 10, w - 20); };
      /** one line of the strip, with its middle at y. k: where the music is in it, in beats */
      const row = (li: number, y: number, k: number, on: boolean, tapping: boolean, hidden: boolean) => {
        for (let i = 0; i < 8; i++) { g.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(58,22,38,.13)'; g.fillRect(X(i) - 1, y - 30, 2, 60); }
        if (R.lines[li].free) for (let i = 0; i < 16; i++) { g.fillStyle = on && i / 2 <= k ? C.gold : 'rgba(58,22,38,.25)'; g.beginPath(); g.arc(X(i / 2), y, i % 2 ? 4 : 7, 0, 7); g.fill(); }
        const notes = taps(R, li, depthOf(v, li)), yours = v.you!.own[li] ?? own, y0 = tapping && this.line === li && !R.lines[li].free ? this.y : null;
        notes.forEach((q, i) => { const hit = y0 && y0.hits[i], tight = notes.some(m => m !== q && Math.abs(m.t - q.t) <= 0.5); note(g, X(q.t), y, tight ? Math.min(20, step * 0.46) : 30, hidden && !hit ? '#9a7f88' : PADS[q.p].c, y0 ? (hit ? 1 : 0) : on && k >= q.t ? 1 : 0, hidden && !hit ? null : q.p, R.twist === 'scratch', yours & (1 << q.p) ? (y0 && !hit && k > q.t + 0.4 ? 0.3 : 1) : 0.22); });
        if (on) { g.fillStyle = tapping ? C.win : C.red; g.fillRect(X(Math.max(-0.4, Math.min(k, 7.4))) - 2, y - 36, 4, 74); }
      };
      let foot = '';
      if (show) {
        if (li < 0 || rest) { big(b < 0 ? '' : b < IN ? (b < 4 ? R.who : 'Listen!') : v.was ? `Room: ${Math.round(v.was.room * 100)}%` : ''); return; } const k = call ? x : x - go, blind = dark && tier(depthOf(v, li)) > 1;
        if (blind) { g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.font = "400 30px 'Bowlby One',Impact,sans-serif"; g.fillText('? ? ?', w / 2, 50); g.fillStyle = C.win; g.fillRect(X(Math.min(k, 7.4)) - 2, 2, 4, 74); } else row(li, 38, k, true, mine, dark); const cur = call ? taps(R, li, depthOf(v, li)).filter(q => q.t <= k + 0.05).pop() : null; foot = call ? (cur ? cur.w : '') : count ? 'Your turn is coming' : dark ? 'From memory' : v.you.any ? 'Any pad, on the beat' : '';
      } else {
        if (over || (li < 0 && (second ? b < again - 6 : b < 3.2))) { big(b < 0 || over ? R.title : b < 4 ? R.who : v.was ? `Room: ${Math.round(v.was.room * 100)}%` : ''); return; } const first = second ? half : 0;
        // two lines at a time: while one is played the other is already there
        g.fillStyle = '#ffe9a8'; g.fillRect(0, ((near - first) % 2) * 66, w, 66); for (const k of [near, x < 0.7 && near > first ? near - 1 : near + 1]) if (k < first + half) row(k, 33 + ((k - first) % 2) * 66, k === near ? x : 9, k === near, k === near || k === near - 1, false);
        foot = b < IN || (li < 0 && second) ? `Starts in ${Math.max(1, Math.ceil(-x))}` : line.free ? 'Any pads, on the beat. Mix them up' : R.twist === 'band' ? 'Yours are the bright ones' : v.you.any ? 'Any pad, on the beat' : (taps(R, near, depthOf(v, near)).filter(q => q.w && q.t <= x + 0.05).pop()?.w || '');
      }
      g.fillStyle = dark ? '#c9b8f0' : C.dim; g.font = '800 15px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(foot, w / 2, h - 4, w - 20);
    }; paint();
  }
  /** the record under the player's fingers */
  private disc(cv: HTMLCanvasElement, d: number, spin: number, c: string, now: number) {
    const w = cv.width / d, g = cv.getContext('2d')!, R = w / 2 - 6; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, w); g.save(); g.translate(w / 2, w / 2); g.save(); g.rotate(spin); g.fillStyle = '#17121c'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1.5; for (let i = 1; i < 7; i++) { g.beginPath(); g.arc(0, 0, R * (0.42 + i * 0.085), 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.12)'; for (const a of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.96, a, a + 0.5); g.fill(); } g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * 0.36, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(R * 0.2, 0, R * 0.05, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, R * 0.03, 0, 7); g.fill(); g.restore();
    PADS.forEach((p, i) => { const on = now - this.lit[i] < 160, x = [0, -1, 1, 0][i] * R * 0.7, y = [-1, 0, 0, 1][i] * R * 0.7; g.fillStyle = p.c; g.beginPath(); g.arc(x, y, R * (on ? 0.21 : 0.17), 0, 7); g.fill(); glyph(g, i, x, y, R * 0.095, '#fffaf0', true); }); g.restore();
  }

  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx): boolean {
    const d = b.dataset; if (a === 'g-icon') c.send({ k: 'icon' }); else if (a === 'g-side') c.send({ k: 'side', s: d.s }); else if (a === 'g-any') c.send({ k: 'any', on: d.on === '1' }); return false;
  }
}
