// Ho Ho Hush! on a player's phone: a different pair of hands for every round. Slide to fly, tilt and tap on the roof, answers and clues,
// hold to tiptoe, give the child what they want, and slap the bricks. What moves under a thumb is worked out here at once, then told to the host.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg, figure } from '../party/cast';
import { tone } from '../party/audio';
import { deer } from '../champions/props';
import { AWARDS, LOUD, rank, ropes, type Game, type PubRound, type View } from './engine';
import { FLY, STEADY, STEPS, TOP, ahead, brick, flight, lean, stirring, wind } from './night';
import { COL, infoOf } from './info';
import { LOW_H, LOW_W, SCENE, STORM_H, STORM_W, gift, low, spark, storm } from './scene';
import { WISHES } from './wishes';
import { loudTv, sounds } from './sound';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { fetchIcons, icon } from './icons';
import { Mic } from './mic';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mic = new Mic(), buzz = (p: number | number[]) => { mic.cover((typeof p === 'number' ? p : p.reduce((a, x) => a + x, 0)) + 180); try { navigator.vibrate?.(p); } catch { /* */ } };
/** these rounds are all on the phone, so with no TV the picture makes way for them */
const OWN: (Game | '')[] = ['roof', 'elf', 'sort'];
const starry = (n: number, of = 3) => `<div class="hstars">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</div>`;
const HEAR = `<div id="hear" style="visibility:hidden"><b>${icon('👂')}</b><div><span></span><u><i></i></u></div></div>`;
type R<K> = Extract<PubRound, { g: K }>;
type Asks = { requestPermission?: () => Promise<string> };

export class HushPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null;
  rules = `<p><b>One team.</b> You all win stars together, up to three a round, and everyone has points of their own.</p><p><b>Every house is seven rounds.</b> Fly the sleigh, cross the roof, get past the Elf on the Shelf, solve a puzzle, tiptoe to the tree, settle the child who wakes, and climb back up the chimney.</p>
    <p><b>Your phone is your hands.</b> Slide it, tilt it, tap it or hold it. Each round shows you how before it starts, and waits until you're all ready.</p><p><b>Keep it down.</b> Bumps, slips and wrong answers make a noise. The noisier the team, the harder the child is to settle.</p>`;
  // what this phone is in the middle of; all of it starts again with each round
  private at = -1; private told = 0; private said = '';
  private y = 0.5; private tilt: number | null = null; private zero: number | null = null; private tiltAt = 0; private thumb = false; private slide = 0;
  private roof = { x: 0, n: 0, f: 0, down: 0, step: 0, last: 0, oops: 0 }; private held = false; private heldAt = 0; private draft: number[] = [-1, -1, -1, -1]; private bi = 0; private lock = 0; private ack = { i: 0, t: 0 }; private flash = 0;
  /** the microphone: noEar when its owner would rather not, or can't. asking: the browser is putting it to them now */
  private noEar = !Mic.can(); private asking = false; private heard = { l: -1, t: 0 };
  constructor() {
    if (typeof addEventListener === 'undefined') return; (window as { __hush?: HushPhone }).__hush = this; // for the tests
    setInterval(() => this.listen(), 100); addEventListener('pointerdown', () => mic.cover(220), true);
    const off = () => this.hold(false); addEventListener('pointerup', off); addEventListener('pointercancel', off); addEventListener('blur', off); document.addEventListener('visibilitychange', () => { if (document.hidden) off(); });
    addEventListener('deviceorientation', e => {
      if (e.gamma === null || e.beta === null) return; const o = (screen.orientation && screen.orientation.angle) || Number((window as { orientation?: number }).orientation) || 0, a = o === 90 ? e.beta : o === 270 || o === -90 ? -e.beta : e.gamma; if (this.zero === null) this.zero = clamp(a, -14, 14); this.tilt = clamp((a - this.zero) / 26, -1, 1); this.tiltAt = performance.now();
    });
  }
  private begun() { return this.v && 'at' in this.v.phase ? this.v.phase.at : 0; }
  // the two quiet rounds
  private quiet(v: View) { return (v.now === 'creep' || v.now === 'shush') && v.settings.mic !== 0; }
  /** tell the host how loud it is here: a number from 0 to 1, a few times a second while it changes */
  private listen() {
    const v = this.v; if (!v || !this.c) return; const play = v.phase.k === 'play'; mic.learning = !play; if (!mic.on || !play || !v.you) { this.heard.l = -1; return; } const r = v.r, t = this.t(); if (!r || (r.g !== 'creep' && r.g !== 'shush')) return;
    if (r.g === 'creep') { const s = stirring(r.seed, v.lvl, t + 0.15, r.extra); if (s && t < s[0] + 0.5) mic.cover(400); } // the chair creaks
    const l = Math.round(mic.level * 10) / 10, now = performance.now(), gone = now - this.heard.t; if (gone > 900 || (gone > 190 && l !== this.heard.l)) { this.heard = { l, t: now }; this.send({ k: 'hear', l }); }
  }
  /** seconds since the round began, by the host's clock */
  private t() { return this.v && this.c ? (this.c.now() - this.begun()) / this.v.sec : 0; }
  private send(a: object) { this.c!.send({ ...a, at: this.begun() }); }

  changed(v: View, was: View | null, c: PhoneCtx) {
    fetchIcons(); fetchLetters(); this.v = v; this.c = c; if (was) sounds(v, was, c.rid); const at = this.begun(), me = v.you ? v.you.me : -1, r = v.r;
    if (was) mic.cover(loudTv(v, was)); if (mic.on && (!this.quiet(v) || (v.now === 'shush' && v.phase.k === 'done') || v.phase.k === 'over' || v.phase.k === 'lobby')) mic.close();
    if (at !== this.at) {
      this.at = at; this.told = 0; this.said = ''; this.y = 0.5; this.held = false; this.slide = 0; this.lock = 0; this.draft = [-1, -1, -1, -1]; this.zero = null; if (v.phase.k !== 'lobby') scrollTo(0, 0); if (v.phase.k === 'play') buzz(120);
      // a phone that has just been reloaded picks up where it was
      if (r && me >= 0 && v.phase.k === 'play') { if (r.g === 'roof') this.roof = { x: 0, n: r.n[me], f: r.slips[me], down: 0, step: 0, last: 0, oops: 0 }; if (r.g === 'fly') this.y = r.h[me]; if (r.g === 'climb') { this.bi = v.you!.brick || 0; this.ack = { i: this.bi, t: performance.now() }; } if (r.g === 'sort' && v.you!.draft) this.draft = v.you!.draft.slice(); }
    }
    if (!r || me < 0 || v.phase.k !== 'play') return;
    if (r.g === 'climb') { const i = v.you!.brick || 0, now = performance.now(); if (i !== this.ack.i) this.ack = { i, t: now }; if (this.bi < i || (this.bi > i && now - this.ack.t > 800)) { this.bi = i; this.ack.t = now; } }
    if (r.g === 'creep' && was && was.r && was.r.g === 'creep' && r.caught[me] > was.r.caught[me]) { this.held = false; buzz([90, 50, 200]); }
    if (r.g === 'shush' && was && was.r && was.r.g === 'shush' && r.n > was.r.n) buzz(r.shh ? [60, 60, 60] : 40);
  }
  busy(v: View) { return v.phase.k === 'play' && OWN.indexOf(v.now) >= 0; }

  // ---------- the lobby ----------
  lobby(v: View, c: PhoneCtx) {
    const i = v.players.findIndex(p => p.rid === c.rid), me = v.players[i]; if (!me) return '';
    return `<div class="ime"><button class="ibadge" data-a="g-icon" aria-label="Change your animal">${faceImg(me.icon, COL[i], true)}</button><div><b>${esc(me.name)}</b><small>Tap your animal to change it</small></div></div>
      <div class="card"><label class="fld">The team</label><div class="hteam">${v.players.map((p, k) => `<span style="--c:${COL[k]}">${faceImg(p.icon, COL[k])} ${esc(p.name)}</span>`).join('')}</div></div>`;
  }

  // ---------- the screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const y = v.you; if (!y) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    const me = v.players[y.me], ph = v.phase, at = this.begun(), top = `<div class="htop" style="--c:${COL[y.me]}">${faceImg(me.icon, COL[y.me])}<b>${esc(me.name)}</b><span>${ph.k === 'play' ? `<i class="timer" data-until="${v.until}" data-fmt="{s}s"></i>` : `${me.pts} points`}</span></div>`;
    if (ph.k !== 'play') { const ready = v.ready.indexOf(y.me) >= 0; return { key: [ph.k, at, ready, v.ready.length, v.players.length, v.players.filter(p => p.online).length, this.thumb, this.noEar, this.asking].join(), body: top + this.between(v, ready) }; }
    const r = v.r!, live = (body: string, k = '') => ({ key: [r.g, at, k].join(), body: top + body });
    switch (r.g) {
      case 'fly': return live('<canvas id="hcv" class="hpad" role="slider" aria-label="Your height. Slide up and down" tabindex="0"></canvas>');
      case 'roof': return live(`<canvas id="hcv"></canvas><div class="hslide" id="hslide" role="slider" aria-label="Lean" tabindex="0"><span>◀ Lean</span><i id="hknob"></i><span>Lean ▶</span></div><button class="big hgo" id="hstep">Step<small id="hsay">Only when you're steady</small></button>`);
      case 'elf': { const show = r.stage === 'show', p = show ? r.picks[y.me] : y.pick!; return live(`<div class="hq"><small>Question ${r.i + 1} of ${r.of}</small>${esc(r.q)}</div><div class="hans">${r.a.map((a, i) => btn('pick', esc(a), show ? (i === r.ok ? 'ok' : i === p ? 'no' : 'off') : i === p ? 'on' : '', `data-n="${i}"${show ? ' disabled' : ''}`)).join('')}</div><p class="sub mid">${show ? (r.passed[r.passed.length - 1] ? 'You got past that one!' : 'The elf is telling on you!') : p >= 0 ? 'You can still change your mind' : 'Talk it over, quietly'}</p>`, [r.i, r.stage, p].join()); }
      case 'sort': return live(this.sorting(v, r, y.me), [r.sent[y.me], r.ans.length, this.draft.join()].join());
      case 'creep': return live(`<div class="hbar"><i id="hfill"></i><span>Fireplace</span><span>Tree</span></div><button class="hhold" id="hhold"><b id="hbig">Hold to tiptoe</b><small id="hsay">Let go when they stir</small></button><p class="sub mid" id="hsum"></p>${c.alone ? '' : HEAR}`);
      case 'shush': return live(this.shushing(v, r, y.items || []) + (r.shh || r.end || c.alone ? '' : HEAR), [r.n, r.shh, r.end, r.till > 0, r.hint, r.last ? r.last.t : 0].join());
      case 'climb': return live(`<div class="hbar"><i id="hfill"></i><span>Fireplace</span><span>Rooftop</span></div><p class="sub mid" id="hsum">Tap the side with the brick</p><div class="hpads"><button data-side="0" id="hl" aria-label="Left"><i></i></button><button data-side="1" id="hr" aria-label="Right"><i></i></button></div>`);
    }
  }
  private between(v: View, ready: boolean): string {
    const y = v.you!, me = v.players[y.me], ph = v.phase, humans = v.players.filter(p => !p.bot && p.online).length, wait = Math.max(0, humans - v.ready.length), go = (t: string) => (ready ? `<button class="big alt" disabled>${wait ? `Waiting for ${wait} more` : 'Here we go'}</button>` : btn('ready', t));
    if (ph.k === 'intro') return `<div class="prompt huge">Merry Christmas Eve!</div><p class="sub lg">You're all on one team. ${v.houses.length > 1 ? `${v.houses.length} houses` : 'One house'} to do tonight, seven rounds ${v.houses.length > 1 ? 'in each' : 'in all'}.</p><div class="hkids">${v.houses.map(h => `<div><b>${h.child}</b><small>${h.sleeper === 'dog' ? 'The dog' : h.sleeper === 'gran' ? 'Gran' : 'Dad'} in the armchair</small></div>`).join('')}</div>${go("Let's go")}`;
    if (ph.k === 'card') {
      const inf = infoOf(v.now || 'fly', v.house), roof = v.now === 'roof', ear = this.quiet(v) && Mic.can(); return `<div class="prompt huge">${icon(inf.icon)} ${inf.name}</div><div class="hhow">${inf.how.map(([e, s]) => `<div><i>${icon(e)}</i>${s}</div>`).join('')}</div>${this.asking ? '<button class="big alt" disabled>Tap Allow to let me listen</button>' : go("I'm ready")}${ear && !ready ? `<div class="seg">${btn('ear', icon('👂') + ' Listen', this.noEar ? '' : 'on')}${btn('noear', "Don't listen", this.noEar ? 'on' : '')}</div><p class="sub mid">${this.noEar ? 'Your phone will not listen' : 'Your phone listens for noise. Only how loud it is, never what you say'}</p>` : ''}${roof && !ready ? `<div class="seg">${btn('tilt', 'Tilt the phone', this.thumb ? '' : 'on')}${btn('thumb', 'Use my thumb', this.thumb ? 'on' : '')}</div>` : ''}<p class="sub mid">Starts in <i class="timer in" data-until="${v.until}" data-fmt="{s}s"></i></p>`;
    }
    if (ph.k === 'done') { const n = v.stars[v.stars.length - 1] || 0; return `<div class="prompt huge">${['Oh dear!', 'Just about!', 'Good work!', 'Perfect!'][n]}</div>${this.c!.alone ? '' : `${starry(n)}<p class="sub mid">for the team</p>`}<div class="hgrade"><small>Your grade</small><canvas id="hgr" role="img" aria-label="${me.grade}"></canvas><b>+${me.got} points</b><small>${me.pts} altogether</small></div>${go(v.n + 1 >= v.total ? 'How did we do?' : 'Next round')}`; }
    const sum = v.stars.reduce((a, x) => a + x, 0), most = v.stars.length * 3, a = AWARDS[me.award], l = v.players.map((p, i) => ({ p, i })).sort((x, z) => z.p.pts - x.p.pts);
    return `<p class="sub mid">Santa says you are</p><div class="prompt huge">${rank(sum, most)}</div><p class="sub mid lg">★ ${sum} of ${most} stars together</p><div class="hgrade"><small>Your grade for the night</small><canvas id="hgr" role="img" aria-label="${me.overall}"></canvas>${a ? `<b>${a.name}</b><small>${a.of}</small>` : ''}</div><div class="hlist">${l.map(({ p, i }) => `<div class="${i === y.me ? 'me' : ''}">${faceImg(p.icon, COL[i])}<b>${esc(p.name)}</b><u>${p.overall}</u><span>${p.pts}</span></div>`).join('')}</div>`;
  }
  private sorting(v: View, r: R<'sort'>, me: number) {
    const show = r.ans.length > 0, sent = r.sent[me], d = this.draft, full = d.every(x => x >= 0);
    return `${show || sent ? '' : '<div class="hfuse" id="hfuse"><i></i><s>★</s></div>'}<div class="hclues">${(v.you!.clues || []).map(c => `<p>${esc(c)}</p>`).join('')}</div><div class="hsort">${r.slots.map((s, k) => `<div><b>${r.skin === 'gifts' ? icon(s.icon) + ' ' : ''}${s.name}</b>${r.items.map((it, i) => btn('put', icon(it.icon), show ? (r.ans[k] === i ? 'ok' : d[k] === i ? 'no' : 'off') : d[k] === i ? 'on' : d.indexOf(i) >= 0 ? 'used' : '', `data-k="${k}" data-i="${i}" aria-label="${it.name}"${sent || show ? ' disabled' : ''}`)).join('')}</div>`).join('')}</div>
      ${show ? `<p class="sub mid lg">You got ${r.right[me]} of 4</p>` : sent ? '<button class="big alt" disabled>Sent. Help the others!</button>' : `<button class="big" data-a="g-sent" ${full ? '' : 'disabled'}>${full ? 'Send my answer' : 'Pick one for each'}</button>`}`;
  }
  private shushing(v: View, r: R<'shush'>, items: number[]) {
    const name = v.houses[v.house].child; if (r.end) return `<div class="prompt huge">${r.end === 'asleep' ? `${name} is fast asleep!` : r.end === 'cried' ? `${name} is crying!` : `${name} is still awake`}</div>`;
    if (r.shh) return `<div class="hsay">Everybody together…</div><button class="hhold shh" id="hhold"><b>Hold to shush</b><small>All of you, at the same time</small></button>`;
    return `<div class="hsay">${r.till ? `“${esc(r.says)}”` : r.last && r.last.k === 'ok' ? 'That helped!' : r.last && r.last.k === 'shh' ? 'Lovely and quiet…' : `${name} is stirring…`}</div><div class="hitems">${items.map(i => btn('give', `<i>${icon(WISHES[i].icon)}</i>${WISHES[i].name}`, r.till && r.hint === i ? 'hint' : '', `data-i="${i}"${r.till ? '' : ' disabled'}`)).join('')}</div>${items.length ? '' : '<p class="sub mid">Help the others listen</p>'}`;
  }

  // ---------- presses ----------
  press(a: string, b: HTMLElement, v: View, c: PhoneCtx): boolean {
    const d = b.dataset;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-ready': if (this.quiet(v) && v.phase.k === 'card' && !this.noEar && !mic.on) { this.hark(c); return true; } if (v.now === 'roof' && v.phase.k === 'card' && !this.thumb) this.permit(); this.send({ k: 'ready' }); return false;
      case 'g-tilt': this.thumb = false; this.permit(); return true;
      case 'g-thumb': this.thumb = true; return true;
      case 'g-ear': this.noEar = false; return true;
      case 'g-noear': this.noEar = true; mic.close(); return true;
      case 'g-pick': if (v.r && v.r.g === 'elf') this.send({ k: 'pick', i: v.r.i, n: +d.n! }); return false;
      case 'g-put': { const k = +d.k!, i = +d.i!, was = this.draft[k]; this.draft = this.draft.map((x, j) => (j === k ? (was === i ? -1 : i) : x === i ? -1 : x)); this.send({ k: 'put', d: this.draft }); return true; }
      case 'g-sent': this.send({ k: 'put', d: this.draft, done: true }); return false;
      case 'g-give': if (v.r && v.r.g === 'shush') { this.send({ k: 'give', n: v.r.n, i: +d.i! }); buzz(30); } return false;
    }
    return false;
  }
  /** an iPhone only lets a page feel it tilt after being asked, and only from a tap */
  private permit() { const D = (window as { DeviceOrientationEvent?: Asks }).DeviceOrientationEvent; if (D && D.requestPermission) D.requestPermission().then(x => { if (x !== 'granted') this.thumb = true; }, () => { this.thumb = true; }); }
  /** ask for the microphone, and only then say we're ready, so that nobody's round begins behind the question. Without it the round plays just the same */
  private hark(c: PhoneCtx) { const at = this.begun(); this.asking = true; mic.open().then(ok => { this.asking = false; if (!ok) this.noEar = true; c.send({ k: 'ready', at }); c.render(); }); }
  private hold(on: boolean) {
    const v = this.v, r = v && v.r; if (!v || !r || v.phase.k !== 'play' || this.held === on || !this.c) return; const b = document.getElementById('hhold'); if (on && !b) return; this.held = on; this.heldAt = performance.now(); if (b) b.classList.toggle('on', on);
    if (r.g === 'creep') { const t = this.t(); if (on && r.frozen[v.you!.me] > t) { this.held = false; if (b) b.classList.remove('on'); return; } this.send({ k: 'go', on, t }); } else if (r.g === 'shush') this.send({ k: 'shh', on }); if (on) buzz(20);
  }

  // ---------- the live ones: drawn once, then moved along by hand ----------
  drawn(el: HTMLElement) {
    const v = this.v, r = v && v.r; const gr = el.querySelector('#hgr') as HTMLCanvasElement | null; if (gr && v && v.you) this.grading(gr, v); const fuse = el.querySelector('#hfuse') as HTMLElement | null; if (fuse) this.burning(fuse);
    if (!v || !r || v.phase.k !== 'play' || !v.you) return;
    const hold = el.querySelector('#hhold') as HTMLElement | null; if (hold) { hold.onpointerdown = e => { e.preventDefault(); this.hold(true); }; hold.oncontextmenu = e => e.preventDefault(); hold.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.hold(true); } }; hold.onkeyup = () => this.hold(false); if (this.held) hold.classList.add('on'); }
    const hear = el.querySelector('#hear') as HTMLElement | null; if (hear) this.hearing(hear);
    if (r.g === 'fly') this.flying(el); else if (r.g === 'roof') this.balancing(el); else if (r.g === 'creep') this.creeping(el); else if (r.g === 'climb') this.climbing(el);
  }
  /** the grade comes down on the phone as it does on the TV */
  private grading(cv: HTMLCanvasElement, v: View) {
    const over = v.phase.k === 'over', me = v.you!.me, p = v.players[me], s = over ? p.overall : p.grade, n = v.players.length, k = over ? v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts).indexOf(me) : me, at = lands(k, n, over ? 1.6 : 1.9), w = 320, h = this.c!.alone && !over ? 118 : 168, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!; let hit = this.t() > at + 0.5;
    this.loop(cv, () => { const t = this.t() - at; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); stamp(g, s, w / 2, h / 2, h * 0.76, t); if (!hit && t > 0.14) { hit = true; buzz(s[0] === 'S' ? [60, 40, 60, 40, 200] : 90); } });
  }
  private burning(el: HTMLElement) { const bar = el.querySelector('i') as HTMLElement, star = el.querySelector('s') as HTMLElement; this.loop(el, () => { const r = this.v!.r; if (!r || r.g !== 'sort') return; const left = clamp(1 - this.t() / r.long), mark = 1 - r.fast / r.long; bar.style.width = left * 100 + '%'; star.style.left = mark * 100 + '%'; el.className = 'hfuse' + (left < 0.18 ? ' hot' : left > mark ? ' quick' : ''); }); }
  /** how loud the room is, as the host has it from everybody's phones */
  private hearing(el: HTMLElement) { const fill = el.querySelector('i') as HTMLElement, say = el.querySelector('span') as HTMLElement; this.loop(el, () => { const r = this.v!.r; if (!r || (r.g !== 'creep' && r.g !== 'shush')) return; const bad = r.room > LOUD[r.g], k = Math.max(r.room, r.g === 'creep' ? r.din : 0), s = bad ? 'Too loud!' : 'Your room is quiet'; el.style.visibility = r.mics ? '' : 'hidden'; fill.style.width = k * 100 + '%'; el.className = bad ? 'bad' : ''; if (say.textContent !== s) say.textContent = s; }); }
  private canvas(el: HTMLElement, h: number) { const cv = el.querySelector('#hcv') as HTMLCanvasElement, w = cv.parentElement!.clientWidth - 28, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); return { cv, g, w, h }; }
  private loop(el: Element, f: (now: number, dt: number) => void) { let last = performance.now(); const go = () => { if (!el.isConnected) return; requestAnimationFrame(go); const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; f(n, dt); }; go(); }
  /** the way ahead as this reindeer sees it */
  private flying(el: HTMLElement) {
    const { cv, g, w, h } = this.canvas(el, clamp(innerHeight - (this.c!.alone ? 116 + Math.min(innerWidth, 640) * 0.44 : 110), 250, 640)), me = this.v!.you!.me, n = this.v!.players.length, lead = ahead(me, n), sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a1c4a'); sky.addColorStop(0.7, '#1d4b86'); sky.addColorStop(1, '#5b8dbb');
    let y = this.y; const Y = (k: number) => h - 26 - k * (h - 52), px = w * 0.27, pace = (w - px) / 2.6, set = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); this.y = clamp((b.bottom - 26 - e.clientY) / (b.height - 52)); }; let drag = false;
    cv.onpointerdown = e => { e.preventDefault(); drag = true; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } set(e); }; cv.onpointermove = e => { if (drag) set(e); }; cv.onpointerup = cv.onpointercancel = () => { drag = false; }; cv.onkeydown = e => { if (e.key === 'ArrowUp') this.y = clamp(this.y + 0.08); if (e.key === 'ArrowDown') this.y = clamp(this.y - 0.08); };
    this.loop(cv, (now, dt) => {
      const v = this.v!, r = v.r; if (!r || r.g !== 'fly') return; const t = this.t() + lead, f = flight(r.seed, v.lvl); y += (this.y - y) * Math.min(1, dt * 5); const k = this.y.toFixed(2); if (now - this.told > 110 && k !== this.said) { this.told = now; this.said = k; this.send({ k: 'steer', y: +k }); }
      g.fillStyle = sky; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 26; i++) g.fillRect((((i * 97 - t * 14) % w) + w) % w, (i * 53) % (h * 0.8), 2, 2); g.fillStyle = '#dce9fb'; g.fillRect(0, h - 14, w, 14);
      const X = (s: number) => px + (s - t) * pace, z = w / 620; for (const b of f.blocks) { const x = X(b.t); if (x < -80 || x > w + 90) continue; if (b.low) g.drawImage(low(b.look), x - (LOW_W * z) / 2, Y(b.h), LOW_W * z, Math.max(LOW_H * z, h - Y(b.h))); const top = b.low ? b.top : b.h; if (top) g.drawImage(storm(b.look), x - (STORM_W * z) / 2, Math.min(0, Y(top) - STORM_H * z), STORM_W * z, Math.max(Y(top), STORM_H * z)); }
      for (const s of f.stars) { const x = X(s.t); if (x > px - 6 && x < w + 20) g.drawImage(spark(), x - 19, Y(s.y) - 19, 38, 38); } for (const s of f.gifts) { const x = X(s.t); if (x > -30 && x < w + 20) g.drawImage(gift(1), x - 15, Y(s.y) - 17, 30, 33); }
      const D = 118; g.save(); g.translate(px, Y(y)); g.scale(-1, 1); g.drawImage(deer(Math.floor(now / 85) % 6, me === 0), -D * 0.4, -D * 0.4, D, (D * 225) / 290); g.restore();
      g.fillStyle = COL[me]; g.beginPath(); g.moveTo(4, Y(this.y)); g.lineTo(24, Y(this.y) - 13); g.lineTo(24, Y(this.y) + 13); g.fill(); if (t - lead < 4) { g.fillStyle = '#ffd76a'; g.font = "800 24px Nunito,sans-serif"; g.textAlign = 'center'; g.fillText('Slide up and down', w / 2, 40); } if (t - lead > FLY - 0.5) { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = "800 24px Nunito,sans-serif"; g.fillText('Coming in to land…', w / 2, 40); }
    });
  }
  /** the balancing is all done here, so that it answers at once */
  private balancing(el: HTMLElement) {
    const { cv, g, w, h } = this.canvas(el, clamp(innerHeight - 336, 220, 380)), step = el.querySelector('#hstep') as HTMLElement, say = el.querySelector('#hsay') as HTMLElement, bar = el.querySelector('#hslide') as HTMLElement, knob = el.querySelector('#hknob') as HTMLElement, me = this.v!.you!.me, icon = this.v!.players[me].icon; let on = false, words = '';
    const put = (e: PointerEvent) => { const b = bar.getBoundingClientRect(); this.slide = clamp(((e.clientX - b.left) / b.width - 0.5) / 0.4, -1, 1); }; bar.onpointerdown = e => { e.preventDefault(); on = true; try { bar.setPointerCapture(e.pointerId); } catch { /* */ } put(e); }; bar.onpointermove = e => { if (on) put(e); }; bar.onpointerup = bar.onpointercancel = () => { on = false; this.slide = 0; };
    bar.onkeydown = e => { if (e.key === 'ArrowLeft') this.slide = -0.7; if (e.key === 'ArrowRight') this.slide = 0.7; }; bar.onkeyup = () => { this.slide = 0; };
    const walk = () => { const q = this.roof, t = this.t(); if (q.n >= STEPS || q.down > t || t < q.step) return; if (Math.abs(q.x) >= STEADY) { q.x += Math.sign(q.x) * 0.06; q.oops = t + 0.6; buzz(60); return; } q.step = t + 0.27; q.n++; q.x += (Math.random() - 0.5) * 0.14; buzz(12); tone(q.n % 2 ? 330 : 392, 0, 0.06, 'triangle', 0.05); if (q.n >= STEPS) { buzz([60, 40, 60, 40, 160]); this.told = 0; } };
    step.onpointerdown = e => { e.preventDefault(); walk(); }; step.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); walk(); } };
    this.loop(cv, (now, dt) => {
      const v = this.v!, r = v.r; if (!r || r.g !== 'roof') return; const t = this.t(), q = this.roof, home = q.n >= STEPS, down = q.down > t, live = this.tilt !== null && now - this.tiltAt < 700 && !this.thumb, hand = on || this.slide || !live ? this.slide : this.tilt!, wd = wind(r.seed, v.lvl, t); bar.style.display = live ? 'none' : ''; knob.style.left = 50 + this.slide * 40 + '%';
      if (!home && !down && t > 0) { q.x = lean(q.x, hand, wd, ropes(r.home), (dt * 1000) / v.sec); if (Math.abs(q.x) > 1) { q.x = 0; q.f++; q.n = Math.max(0, q.n - 2); q.down = t + 1.6; this.told = 0; buzz([90, 50, 220]); tone(700, 0, 0.45, 'sine', 0.1, 160); } }
      if (now - this.told > 200) { this.told = now; this.send({ k: 'lean', x: Math.round(q.x * 100) / 100, n: q.n, f: q.f }); }
      const steady = Math.abs(q.x) < STEADY, line = home ? 'You made it! Hold that rope' : down ? 'Whoops! Climbing back up…' : q.oops > t ? 'Get your balance first!' : `${STEPS - q.n} steps to go`; if (line !== words) say.textContent = words = line; step.className = 'big hgo' + (home || down ? ' off' : steady ? '' : ' wait');
      g.clearRect(0, 0, w, h); const cx = w / 2, cy = h - 34, R = Math.min(h - 74, w * 0.44), A = (x: number) => -Math.PI / 2 + x * 1.0; const arc = (a: number, b: number, c: string) => { g.strokeStyle = c; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, R, A(a), A(b)); g.stroke(); }; arc(-1, 1, '#a8323c'); arc(-0.8, 0.8, '#c98a2c'); arc(-STEADY, STEADY, '#2f9e62');
      const a = A(q.x); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 14, 0, 7); g.fill(); g.strokeStyle = '#141633'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#eef5ff'; g.beginPath(); g.moveTo(0, h); g.lineTo(cx, cy - 4); g.lineTo(w, h); g.fill(); const fh = R * 0.86, fw = (fh * 260) / 360; g.save(); g.translate(cx, cy + 2); g.rotate(down ? 1.4 : q.x * 1.0); g.drawImage(figure(icon, COL[me], home ? 'happy' : down || !steady ? 'sad' : 'idle', { hat: true, scale: 1.2 }), -fw / 2, -fh, fw, fh); g.restore();
      const m = Math.round(Math.abs(wd) * 5); g.fillStyle = '#cfe0ff'; g.font = '800 20px Nunito,sans-serif'; g.textAlign = wd < 0 ? 'right' : 'left'; if (m) g.fillText((wd < 0 ? '◀' : '▶').repeat(Math.min(5, m)), wd < 0 ? w - 4 : 4, 22); g.fillStyle = '#b9c4ea'; g.font = '800 15px Nunito,sans-serif'; g.fillText(m ? 'Wind' : '', wd < 0 ? w - 4 : 4, 42);
    });
  }
  private creeping(el: HTMLElement) {
    const fill = el.querySelector('#hfill') as HTMLElement, big = el.querySelector('#hbig') as HTMLElement, say = el.querySelector('#hsay') as HTMLElement, sum = el.querySelector('#hsum') as HTMLElement, b = el.querySelector('#hhold') as HTMLElement, me = this.v!.you!.me; let was = '';
    this.loop(b, now => {
      const v = this.v!, r = v.r; if (!r || r.g !== 'creep') return; const t = this.t(), ice = r.frozen[me] > t, k = ice ? 'Caught!' : this.held ? 'Tiptoeing…' : 'Hold to tiptoe', s = k + r.placed[me]; fill.style.width = r.x[me] * 100 + '%'; if (s !== was) { was = s; big.textContent = k; say.textContent = ice ? 'Back to the fireplace. Keep still' : this.held ? 'Let go when they stir' : 'Let go when they stir'; sum.textContent = `You've placed ${r.placed[me]}`; b.classList.toggle('ice', ice); if (!this.held) b.classList.remove('on'); }
      // word that this one set off can be lost with the line: say it again
      if (this.held && !r.on[me] && now - this.heldAt > 900 && !ice) { this.heldAt = now; this.send({ k: 'go', on: true, t }); }
    });
  }
  private climbing(el: HTMLElement) {
    const fill = el.querySelector('#hfill') as HTMLElement, sum = el.querySelector('#hsum') as HTMLElement, pads = [el.querySelector('#hl') as HTMLElement, el.querySelector('#hr') as HTMLElement], me = this.v!.you!.me; let was = '', words = '';
    pads.forEach((b, s) => { const hit = () => { const v = this.v!, r = v.r, now = performance.now(); if (!r || r.g !== 'climb' || r.up || now < this.lock || v.phase.k !== 'play') return; const ok = brick(r.seed, me, this.bi) === s; this.send({ k: 'grab', i: this.bi, s }); if (this.bi === (v.you!.brick || 0)) this.ack.t = now; this.bi++; if (ok) { buzz(10); tone(300 + (this.bi % 8) * 40, 0, 0.05, 'triangle', 0.05); } else { this.lock = now + 620; this.flash = now + 500; buzz([80, 40, 80]); tone(200, 0, 0.3, 'triangle', 0.1, 110); } }; b.onpointerdown = e => { e.preventDefault(); hit(); }; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } }; });
    this.loop(pads[0], now => { const v = this.v!, r = v.r; if (!r || r.g !== 'climb') return; const up = r.h[me] >= TOP, s = brick(r.seed, me, this.bi), slip = now < this.flash, k = [s, slip, this.bi].join(); if (k !== was) { was = k; pads.forEach((b, i) => { b.className = (i === s ? 'brick' : '') + (slip ? ' slip' : '') + (this.bi % 2 ? ' odd' : ''); }); } fill.style.width = (r.h[me] / TOP) * 100 + '%'; const w = r.up ? 'Everybody is up!' : slip ? 'Slipped! Wrong side' : up ? 'At the top! Keep tapping to haul the others' : 'Tap the side with the brick'; if (w !== words) sum.textContent = words = w; });
  }
}
