// Bauble Beats on a player's phone: the Sound Lab, and strings of lights to switch on and off.
// The lights belong to the phone: they answer the finger at once, and the pattern goes to the TV just after. If a message is lost, it is sent again until the TV agrees.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { desk, unlock } from '../party/audio';
import { faceImg, figureUrl } from '../party/cast';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { board as where } from '../party/where';
import { ABOUT, colour, letter } from './tv';
import { BAND, type PubPlayer, type Snd, type View } from './engine';
import { BACKS, MINE, STEPS, STYLES, barMs, bit, inst, lights, none, sounds, stepMs, wish, type Pat } from './music';
import { NOTES } from './kit';
import { beat, songOf } from './songs';
import { Mixer, hear, mineIs, ready, tap, toy, where as stepOf } from './mixer';
import { ROW, SCENE } from './scene';
import { RATE, TUNINGS, TWISTS, canRecord, pack, record, twist } from './voice';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const TOYNAMES = [['🎅', 'Ho'], ['😮', 'Burp'], ['🐦‍⬛', 'Crow'], ['🪀', 'Twang'], ['🤖', 'Robot'], ['🚪', 'Door'], ['💧', 'Bloop'], ['💰', 'Till'], ['🍾', 'Pop'], ['📞', 'Phone']];
/** faster or slower, and so higher or lower */
const speed = (x: Float32Array, k: number) => { const n = Math.min(Math.floor(x.length / k), Math.floor(RATE * 0.8)), y = new Float32Array(n); for (let i = 0; i < n; i++) { const q = i * k, a = Math.floor(q); y[i] = (x[a] || 0) * (1 - q + a) + (x[a + 1] || 0) * (q - a); } return y; };

export class BeatsPhone implements PhoneGame<View> {
  start = SCENE; private v: View | null = null; private c: PhoneCtx | null = null;
  // the lights: ours, and what we last told the TV
  private pat: Pat = none(); private back = 0; private key = 0; private dirty = 0; private sentAt = 0; private mixer = new Mixer(); private playing = 0;
  // the Sound Lab. raw: what the microphone took in. All of it stays in this page's memory
  private raw: Float32Array | null = null; private from = -1; private tune = 2; private twist = 'plain'; private made: Float32Array | null = null; private rec = ''; private kept = ''; private clip: { id: string; data: string } | null = null; private loud = 0;
  rules = `<p><b>Make a sound.</b> Record a silly noise, or twist a toy one. It is your own drum for the whole game. Recordings only go to your TV, and are gone when the game is.</p><p><b>Switch on lights.</b> Each light plays a sound when its turn comes round. There is no need to tap in time.</p>
    <p><b>By Ear.</b> Rebuild the hidden beat. Every right light scores, and a wrong one takes a right one away.</p><p><b>The Band.</b> The crowd shouts what it wants. Change your lights in time and you score, with a bonus if everybody does.</p><p><b>Beat Battle.</b> Half the marks come from the crowd and half from the room.</p>`;

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; this.v = v; this.c = c; this.forget(); const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>' : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="bsides">${v.sides.map((s, i) => btn('side', s.name, 'bside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    return `<div class="bme"><button data-a="g-icon" aria-label="Change your character"><img src="${figureUrl(me.icon, colour(v, me), 'happy')}" alt=""></button><div><b>${esc(me.name)}</b><small>Tap to change who you are</small></div></div>${pick}
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="bwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="bwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="bwho">${who(v.players)}</div>`}</div>`;
  }
  /** a new game: the recording goes */
  private forget() { this.raw = this.made = null; this.clip = null; mineIs(null); this.from = -1; this.kept = ''; this.tune = 2; this.twist = 'plain'; this.rec = ''; }
  private chip(v: View, p: PubPlayer) { return `<span>${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; (window as any).__b = { v, pat: () => this.pat, mix: this.mixer }; /* for automated tests */ ready(); const ph = v.phase as { k: string; at: number };
    if (v.you && this.key !== ph.at) { this.key = ph.at; this.pat = v.you.pat.slice(); this.back = v.you.back; this.dirty = 0; if (ph.k !== 'make') this.quiet(); if (!was || was.phase.k !== ph.k) scrollTo(0, 0); }
    if (v.you && v.you.need && this.clip && performance.now() - this.sentAt > 3000) { this.sentAt = performance.now(); c.send({ k: 'clip', id: this.clip.id, clip: this.clip.data }); }
    if (ph.k === 'band' && was && was.wish !== v.wish) try { navigator.vibrate?.(v.did && v.did.includes(c.rid) ? [40, 40, 40] : 60); } catch { /* */ }
  }
  /** with no TV, the lights and the microphone need the whole phone */
  busy(v: View) { const k = v.phase.k; return k === 'lab' || k === 'ear' || k === 'band' || k === 'make' || k === 'show' || k === 'vote' || k === 'parade'; }
  private quiet() { this.playing = 0; this.mixer.stop(); }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const me = v.players.find(p => p.rid === c.rid), ph = v.phase as { k: string; at: number; i?: number }, you = v.you; if (!me || !you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const A = ABOUT[v.kind], top = (s: string, r = `<span data-until="${v.until}" data-fmt="{s}"></span>`) => `<div class="btop"><b>${s}</b>${r}</div>`, side = v.sides.find(s => s.id === me.side), bar = `<div class="bbar" style="--c:${colour(v, me)}">${faceImg(me.icon, colour(v, me))}<div><b>${esc(me.name)}</b><small>${side ? `${side.name}: ${side.score}` : 'Everyone for themselves'}</small></div><span><b>${me.score}</b><small>points</small></span></div>`, id = ph.k + ph.at;
    switch (ph.k) {
      case 'lab': return this.lab(v, me, id, top('Make a sound'));
      case 'parade': case 'vote': { const l = v.players.filter(p => p.rid !== me.rid), lab = ph.k === 'parade', can = v.players.length > 2; return { key: id + you.fave + can, body: `${bar}<div class="prompt huge center">${lab ? (can ? 'Which noise is best?' : 'Listen to these!') : 'Who was the star?'}</div>${can ? `<div class="bpick">${l.map(p => btn('fave', `${faceImg(p.icon, colour(v, p))} ${esc(p.name)}${lab ? '' : `<small>${inst(p.inst).icon} ${inst(p.inst).name}</small>`}`, 'big alt' + (you.fave === p.rid ? ' on' : ''), `data-p="${p.rid}"`)).join('')}</div><p class="hint center">You can change your mind until time is up.</p>` : `<p class="sub lg center">${esc(where.name === 'the TV' ? 'The TV' : 'The board')} is playing everybody's sounds.</p>`}` }; }
      case 'ear': { const rows = v.clue.filter(n => n).length; return { key: id + me.done, body: `${top('Find the beat')}<div class="bclue">${['Boom', 'Snap', 'Tick', 'Cowbell'].map((s, r) => (v.clue[r] ? `<span style="--c:${ROW[r]}">${s}<b data-n="${r}"></b></span>` : '')).join('')}</div>${this.grid(v, ['Boom', 'Snap', 'Tick', 'Bell'], rows)}${this.ready(me.done, 'That\'s it!')}` }; }
      case 'band': { const it = inst(me.inst); return { key: id + v.wish + v.wishes.length + (v.did ? v.did.includes(me.rid) : ''), body: `${top(`${it.icon} ${it.name}`, `<span id="bleft"></span>`)}<div class="bwish" id="bwish">${v.wish >= BAND.wishes ? 'Big finish! Play what you like' : `<i>Get playing! The crowd will shout soon</i>`}</div>${this.grid(v, [...it.rows, 'Yours'], 4)}<p class="hint center" id="btold"></p>` }; }
      case 'make': return { key: id + me.done, body: `${top('Your best beat')}<div class="bbacks">${BACKS.map((b, i) => btn('back', `${b.icon}<small>${b.name}</small>`, 'bchip', `data-i="${i}"`)).join('')}</div>${this.grid(v, ['Boom', 'Snap', 'Tick', 'Yours'], 4)}<div class="bduo">${btn('play', '▶ Listen', 'big alt')}${this.ready(me.done, 'Ready!')}</div>` };
      case 'show': { const q = v.now; return { key: id + you.rated, body: `<div class="prompt huge center">Beat ${letter(ph.i || 0)}</div>${you.mine ? '<p class="sub lg center">This one is yours. Keep a straight face!</p>' : `<p class="sub lg center">What do you give it?</p><div class="brate">${[[1, '😐', 'Meh'], [2, '🙂', 'Good'], [3, '🔥', 'Banger!']].map(([n, e, s]) => btn('rate', `${e}<small>${s}</small>`, 'big alt' + (you.rated === n ? ' on' : ''), `data-n="${n}"`)).join('')}</div>`}<p class="hint center">${q ? `${q.i + 1} of ${q.of}` : ''}</p>` }; }
      case 'shown': return { key: id, body: `${bar}<div class="prompt huge center">${me.notes[v.round] || ''}</div><p class="sub lg center">+${me.got[v.round] || 0} points</p>` };
      case 'intro': return { key: id, body: `${bar}<div class="prompt huge center">Round ${v.round + 1}<br>${A.icon} ${A.name}</div><p class="sub lg center">${A.how}</p>${v.kind === 'lab' && v.settings.mic ? '<p class="hint center">Your phone will ask to use its microphone when you press Record. You can say no and use a toy sound.</p>' : ''}` };
    }
    const l = v.players.slice().sort((a, b) => b.score - a.score), at = l.findIndex(p => p.score === me.score) + 1, over = ph.k === 'over', best = l.filter(p => p.score === l[0].score), high = Math.max(0, ...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === high), r = v.results.find(q => q.rid === me.rid);
    if (!over) return { key: id, body: `${bar}${this.graded(me.grade, 'Your grade')}<div class="bbig">+${me.got[v.round] || 0}<small>${me.notes[v.round] || 'No points this time'}</small></div>${r ? `<div class="card">${r.good ? `<p>👍 ${r.good}</p>` : ''}${r.bad ? `<p>👉 ${r.bad}</p>` : ''}</div>` : ''}<p class="sub lg center">${l.length > 1 ? (at === 1 ? 'You are in front!' : `You are ${at}${['', 'st', 'nd', 'rd'][at] || 'th'} of ${l.length}`) : ''}</p>${v.round + 1 < v.rounds.length ? `<p class="hint center">Next: ${ABOUT[v.rounds[v.round + 1]].name}</p>` : ''}` };
    return { key: id, body: `${bar}<div class="prompt huge center">${v.solo ? (me.score === l[0].score ? (best.length > 1 ? "It's a tie at the top!" : 'You win!') : `${best.map(p => esc(p.name)).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}`) : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div>${this.graded(me.overall, 'Your grade')}<div class="bbig">${me.score}<small>points</small></div><p class="sub lg center">Now listen: the song has everybody in it.</p>` };
  }
  private ready(on: boolean, text: string) { return btn('done', on ? 'Wait, one more change' : text, on ? 'big alt' : 'big'); }
  /** the lights: two halves, one under the other, so that every light is big enough for a thumb */
  private grid(v: View, names: string[], rows: number) {
    const n = v.half ? 4 : 8, g = v.half ? 2 : 1, half = (h: number) => `<div class="bhalf"><div class="brow bnum"><em></em>${Array.from({ length: n }, (_, i) => `<i>${h * n + i + 1}</i>`).join('')}</div>${Array.from({ length: rows }, (_, r) => `<div class="brow" style="--c:${ROW[r]}"><em>${names[r]}</em>${Array.from({ length: n }, (_, i) => { const s = (h * n + i) * g; return `<div class="bl${i % (n / 2) === 0 ? ' b1' : ''}" data-r="${r}" data-s="${s}" role="button" aria-label="${names[r]} ${h * n + i + 1}"></div>`; }).join('')}</div>`).join('')}</div>`;
    return `<div class="bgrid${v.half ? ' wide' : ''}${rows < 4 ? ' tall' : ''}" id="bgrid">${half(0)}${half(1)}</div>`;
  }
  private lab(v: View, me: PubPlayer, id: string, top: string) {
    const mic = !!v.settings.mic && canRecord(), have = !!this.raw || this.from >= 0, busy = this.rec === 'wait' || this.rec === 'now';
    return { key: [id, me.done, this.rec, this.from, !!this.raw, this.tune, this.twist, this.kept].join('|'), body: `${top}${mic ? btn('rec', this.rec === 'wait' ? 'Get ready…' : this.rec === 'now' ? 'NOW! Make a noise!<small id="bloud"></small>' : `🎙️ ${this.raw ? 'Record it again' : 'Record a noise'}<small>One short, silly sound</small>`, 'big brec' + (busy ? ' ' + this.rec : ''), busy ? 'disabled' : '') : ''}
      ${this.rec === 'no' ? '<p class="err">The microphone is not allowed here. Pick a toy sound instead.</p>' : this.rec === 'hush' ? '<p class="err">I heard nothing. Get closer and be louder!</p>' : ''}
      <label class="fld">${mic ? 'Or start from a toy' : 'Pick a toy sound'}</label><div class="btoys">${TOYNAMES.map(([e, s], i) => btn('toy', `${e}<small>${s}</small>`, 'bchip' + (this.from === i ? ' on' : ''), `data-i="${i}" ${busy ? 'disabled' : ''}`)).join('')}</div>
      ${have ? `<label class="fld">Twist it</label><div class="bseg">${TUNINGS.map((t, i) => btn('tune', t.name, 'bchip' + (this.tune === i ? ' on' : ''), `data-i="${i}"`)).join('')}</div><div class="bseg three">${TWISTS.map(t => btn('twist', t.name, 'bchip' + (this.twist === t.id ? ' on' : ''), `data-t="${t.id}"`)).join('')}</div><div class="bduo">${btn('hear', '▶ Hear it', 'big alt')}${btn('keep', this.kept === this.stamp() ? 'Kept! ✓' : 'Use this one', 'big' + (this.kept === this.stamp() ? ' kept' : ''))}</div>` : ''}` };
  }
  /** what the sound is made of just now, in a few letters */
  private stamp() { return [this.from, this.raw ? this.raw.length : 0, this.tune, this.twist].join(); }
  private build() { const base = this.raw || (this.from >= 0 ? toy(this.from) : null); this.made = base ? twist(speed(base, TUNINGS[this.tune].rate), this.twist) : null; if (this.made) hear(this.made); }
  private async take(c: PhoneCtx) {
    unlock(); const d = desk(); if (!d) { setTimeout(() => { if (desk()) this.take(c); }, 300); return; } this.rec = 'wait'; c.render(); const at = this.key; let x: Float32Array | null = null, no = false;
    try { x = await record(d.ac, 1.6, () => { this.rec = 'now'; c.render(); try { navigator.vibrate?.(40); } catch { /* */ } }, l => { this.loud = l; const e = document.getElementById('bloud'); if (e) e.style.width = Math.round(12 + l * 84) + '%'; }); } catch { no = true; }
    unlock(); this.rec = no ? 'no' : x ? '' : 'hush'; if (x && this.key === at) { this.raw = x; this.from = -1; this.tune = 2; this.twist = 'plain'; setTimeout(() => this.build(), 250); } c.render();
  }
  private keep(c: PhoneCtx) {
    const v = this.v; if (!v) return; if (!this.made) this.build(); const at = (v.phase as { at: number }).at, plain = !this.raw && this.twist === 'plain';
    if (plain && this.from >= 0) { this.clip = null; mineIs(null); c.send({ k: 'snd', at, toy: this.from, rate: TUNINGS[this.tune].rate }); } else if (this.made) { const id = Array.from({ length: 12 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); this.clip = { id, data: pack(this.made) }; mineIs(this.made); c.send({ k: 'snd', at, toy: Math.max(0, this.from), rate: 1, id, clip: this.clip.data }); } else return;
    this.kept = this.stamp(); this.sentAt = performance.now(); try { navigator.vibrate?.(30); } catch { /* */ }
  }

  private graded(s: string, what: string) { return s ? `<div class="bgrade"><small>${what}</small><canvas id="bgr" role="img" aria-label="${s}"></canvas></div>` : ''; }
  private grading(cv: HTMLCanvasElement) {
    const v = this.v!, ph = v.phase as { k: string; at: number }, over = ph.k === 'over', l = v.players.slice().sort((a, b) => b.score - a.score), k = l.findIndex(p => p.rid === v.you!.rid), s = over ? l[k].overall : l[k].grade, at = lands(k, l.length, 1.3 + l.length * 0.1), w = 320, h = 150, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; fetchLetters();
    const g = cv.getContext('2d')!, paint = () => { if (!cv.isConnected) return; requestAnimationFrame(paint); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); stamp(g, s, w / 2, h / 2, h * 0.76, ((this.c!.now() - ph.at) / 1000) * v.rate - at); }; paint();
  }

  // ---------- the lights ----------
  /** what one light sounds like, under the finger */
  private ping(r: number) {
    const v = this.v!, st = STYLES[v.style], me = v.players.find(p => p.rid === v.you!.rid)!, k = v.phase.k, vol = k === 'band' ? 0.35 : 0.55; unlock();
    if (r === MINE && k !== 'ear') { if (this.made && this.clip) hear(this.made); else tap(null, { ...me.snd, id: '' } as Snd, vol); return; } const id = k === 'band' ? me.inst : k === 'ear' && r === 3 ? 'jingles' : 'drums'; sounds(NOTES, id, k === 'ear' && r === 3 ? 1 : r, st, 0).forEach(h => tap(h, null, vol));
  }
  private flip(r: number, s: number, on: boolean) { if (bit(this.pat, r, s) === on) return; this.pat[r] ^= 1 << s; this.dirty = performance.now(); if (on) this.ping(r); try { navigator.vibrate?.(8); } catch { /* */ } }
  private post(now: number) {
    const v = this.v, c = this.c; if (!v || !v.you || !c) return; const k = v.phase.k; if (k !== 'ear' && k !== 'band' && k !== 'make') return; const same = v.you.pat.join() === this.pat.join() && (k !== 'make' || v.you.back === this.back);
    if (this.dirty ? now - this.sentAt > 150 : !same && now - this.sentAt > 1500) { this.dirty = 0; this.sentAt = now; c.send({ k: 'pat', at: this.key, p: this.pat, b: this.back }); }
  }
  drawn(el: HTMLElement) {
    const gr = el.querySelector('#bgr') as HTMLCanvasElement | null; if (gr && this.v && this.v.you) this.grading(gr); const box = el.querySelector('#bgrid') as HTMLElement | null; if (!box) return;
    const cells = Array.from(box.querySelectorAll<HTMLElement>('.bl')).map(e => ({ e, r: +e.dataset.r!, s: +e.dataset.s!, on: false, now: false })); box.oncontextmenu = e => e.preventDefault();
    // a finger that slides along a row does the same to every light it passes
    let row = -1, to = false; const under = (e: PointerEvent) => { const t = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null; return t && t.classList.contains('bl') && box.contains(t) ? t : null; };
    box.onpointerdown = e => { const t = under(e); if (!t) return; e.preventDefault(); row = +t.dataset.r!; to = !bit(this.pat, row, +t.dataset.s!); this.flip(row, +t.dataset.s!, to); };
    box.onpointermove = e => { if (row < 0) return; const t = under(e); if (t && +t.dataset.r! === row) this.flip(row, +t.dataset.s!, to); }; const up = () => { row = -1; }; box.onpointerup = box.onpointercancel = up; box.onpointerleave = up;
    const left = el.querySelector('#bleft') as HTMLElement | null, wishes = el.querySelector('#bwish') as HTMLElement | null, told = el.querySelector('#btold') as HTMLElement | null, hear2 = el.querySelector('[data-a=g-play]') as HTMLElement | null, counts = Array.from(el.querySelectorAll<HTMLElement>('[data-n]')), backs = Array.from(el.querySelectorAll<HTMLElement>('[data-a=g-back]')); let saw = '', said = '', num = '';
    const paint = () => {
      if (!box.isConnected) { if (this.v && this.v.phase.k !== 'make') this.quiet(); return; } requestAnimationFrame(paint); const v = this.v, now = performance.now(); if (!v || !v.you) return; this.post(now); const k = v.phase.k, st = STYLES[v.style], song = songOf(v), me = v.players.find(p => p.rid === v.you!.rid)!;
      let at = -1; if (k === 'make') { if (this.playing) { const s = { at: this.playing, step: stepMs(st), swing: st.swing, steps: STEPS * 8, notes: (n: number) => beat(this.pat, this.back, st, n, this.made && this.clip ? { toy: 0, rate: 1, id: 'own' } : { ...me.snd, id: '' }) }; at = stepOf(s, now); if (at >= s.steps) { this.quiet(); at = -1; } else this.mixer.run(s, now, 0.75); } } else if (song && this.c) at = stepOf(song, this.c.now());
      const cur = at < 0 ? -1 : Math.floor(at) % STEPS, col = v.half ? cur - (cur % 2) : cur; for (const q of cells) { const on = bit(this.pat, q.r, q.s), hot = cur >= 0 && q.s === col; if (on !== q.on) { q.on = on; q.e.classList.toggle('on', on); } if (hot !== q.now) { q.now = hot; q.e.classList.toggle('now', hot); } }
      counts.forEach(e => { const r = +e.dataset.n!, n = lights([this.pat[r]]), s = `${n}/${v.clue[r]}`; if (e.textContent !== s) { e.textContent = s; e.className = n > v.clue[r] ? 'over' : n === v.clue[r] ? 'full' : ''; } }); backs.forEach((e, i) => e.classList.toggle('on', i === this.back)); if (hear2) { const s = this.playing ? '■ Stop' : '▶ Listen'; if (hear2.textContent !== s) hear2.textContent = s; }
      if (k !== 'band' || !wishes || !this.c) return; const each = BAND.each[v.half ? 0 : v.settings.hard === 2 ? 2 : 1], bars = (this.c.now() - this.key) / (barMs(st) / v.rate), warm = bars < BAND.warm, over = v.wish >= BAND.wishes, to2 = warm ? BAND.warm : BAND.warm + (v.wish + 1) * each, n = Math.max(0, Math.ceil(to2 - bars)), w = !warm && !over ? wish(v.wishes[v.wish]) : null, good = !!w && w.ok(this.pat, v.half);
      const s = over ? 'Big finish! Play what you like' : w ? w.say : 'Get playing! The crowd will shout soon'; if (s !== saw) { saw = s; wishes.textContent = s; } wishes.className = 'bwish' + (w ? (good ? ' good' : n < 2 ? ' last' : ' want') : ''); const t = over ? '' : String(n); if (left && t !== num) { num = t; left.textContent = t; left.className = n < 2 ? 'low' : ''; }
      const u = w && good ? 'That will do! Keep it like that' : v.did && bars < BAND.warm + v.wish * each + 2 ? (v.did.includes(me.rid) ? 'You did it! +' : 'Missed that one') : lights(this.pat) ? '' : 'Tap some lights'; if (told && u !== said) { said = u; told.textContent = u.replace('+', ''); }
    }; paint();
  }

  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset, at = (v.phase as { at: number }).at, me = v.players.find(p => p.rid === c.rid);
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); break; case 'g-side': c.send({ k: 'side', s: d.s }); break; case 'g-fave': c.send({ k: 'fave', at, who: d.p }); break; case 'g-rate': c.send({ k: 'rate', at, i: (v.phase as { i?: number }).i, n: +d.n! }); break;
      case 'g-done': this.sentAt = 0; this.dirty = 1; this.post(performance.now()); c.send({ k: 'done', at, on: !(me && me.done) }); if (v.phase.k === 'make' && me && !me.done) this.quiet(); break;
      case 'g-back': this.back = +d.i!; this.dirty = performance.now(); break; case 'g-play': unlock(); if (this.playing) this.quiet(); else { ready(); this.playing = performance.now() + 120; } break;
      case 'g-rec': this.take(c); break; case 'g-toy': unlock(); ready(); this.from = +d.i!; this.raw = null; this.rec = ''; this.build(); return true; case 'g-tune': this.tune = +d.i!; this.build(); return true; case 'g-twist': this.twist = d.t!; this.build(); return true; case 'g-hear': unlock(); this.build(); break; case 'g-keep': this.keep(c); return true;
    } return false;
  }
}
