// Pudding Bowl on a player's phone: the lane to aim down, spin, and the power button for whoever is up; tricks and the bar for everyone else.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { faceImg } from '../party/cast';
import { light } from '../party/light';
import { DRINKS, knows, type PubPlayer, type View } from './engine';
import { HALF, HEAD, REACH, RED, SPOTS, line, patch, type Trick } from './lane';
import { marks, tally } from './score';
import { ball } from './scene';
import { sounds } from './sound';
import { tone } from '../party/audio';
import { SCENE } from './scene';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
export const SOLO = ['#ff7f73', '#7fd4ff', '#ffd05e', '#7de0a0', '#ff9fd6', '#c3a6ff', '#ffb070', '#c5ec6a'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? SOLO[v.players.indexOf(p) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#9fb6c8');
export const TRICK: Record<Trick, { icon: string; name: string; what: string }> = {
  gust: { icon: '💨', name: 'Gust of wind', what: 'Blows the pudding off line' }, ice: { icon: '🧊', name: 'Black ice', what: 'A patch on the lane to skid on' }, sprout: { icon: '🥬', name: 'Brussels sprout', what: 'Swaps their pudding for a sprout' },
};
/** how good or bad that was, in a word or two */
export function verdict(v: View): string {
  const c = v.go!, n = c.down.length, all = n === c.pins.length;
  if (all && c.pins.length === 10 && c.ball === 0) return 'STRIKE!'; if (all) return c.pins.length === 10 ? 'STRIKE!' : 'SPARE!'; return n ? `${n} down` : 'Missed!';
}
/** where the power meter is, 0 to 1 and back, this many seconds after it started */
export const meter = (t: number, tipsy: number, steady: boolean) => { const w = steady ? 1.6 : 1.2 - tipsy * 0.09, x = (t / w) % 2, y = x < 1 ? x : 2 - x; return Math.max(0, Math.min(1, y + (tipsy ? Math.sin(t * 9) * 0.02 * tipsy : 0))); };

export class BowlPhone implements PhoneGame<View> {
  start = SCENE; x = 0; off = 0; s = 0; since = 0; latched = false; sent = false; at = 0; pick: Trick | '' = ''; asking = false; wrong = false; v: View | null = null; c: PhoneCtx | null = null; told = 0; heard = '';
  rules = `<p><b>Aim.</b> Slide the pudding across the lane to where you want it, and drag the target to point it.</p><p><b>Spin.</b> Left or right. Curl it into the side of the pack and more nutcrackers go down than with a straight one.</p>
    <p><b>Power.</b> Hold the button and let go as the meter climbs. The nearer the red line, the truer it rolls. Past it, the pudding slips out of your hand and jumps.</p>
    <p><b>Tricks.</b> While you wait, lay a secret one on a rival: a gust of wind, black ice, or a sprout instead of a pudding.</p><p><b>Scoring.</b> Ten-pin rules: a spare counts your next pudding twice, a strike your next two.</p>`;
  constructor() { if (typeof addEventListener !== 'undefined') { addEventListener('pointerup', () => this.release()); addEventListener('pointercancel', () => { this.since = 0; this.latched = false; }); } }

  lobby(v: View, c: PhoneCtx) {
    const me = v.players.find(p => p.rid === c.rid); if (!me) return ''; this.v = v; this.c = c;
    const m = v.settings.teams, who = (l: PubPlayer[]) => l.map(p => this.chip(v, p.rid)).join('') || '<em>Nobody yet</em>';
    const pick = m === 'solo' ? '<p class="sub lg">Free for all: everyone for themselves.</p>' : m === 'random' ? '<p class="sub lg">The sides are drawn at random when the game starts.</p>'
      : `<div class="prompt">${me.side ? "You're on" : 'Which side are you on?'}</div><div class="isides">${v.sides.map((s, i) => btn('side', s.name, 'iside s' + i + (me.side === s.id ? ' on' : ''), `data-s="${s.id}"`)).join('')}</div>`;
    const rails = v.settings.rails === 'choose' ? `<label class="fld">Gutter rails for you</label><div class="seg">${btn('rails', 'No rails', me.rails ? '' : 'on')}${btn('rails', 'Rails up<small>It can\'t fall in the gutter</small>', me.rails ? 'on' : '', 'data-on="1"')}</div>` : `<p class="sub">${v.settings.rails === 'all' ? 'Gutter rails are up for everyone.' : 'No gutter rails this time.'}</p>`;
    const bar = this.asking ? `<label class="fld" for="barpw">The bar's password</label><input class="inp" id="barpw" type="password" autocomplete="off" autocapitalize="none" maxlength="20">${this.wrong ? '<p class="err">Not that one.</p>' : ''}<div class="row2">${btn('barno', 'Never mind', 'big alt')}${btn('barok', 'Open up')}</div>`
      : v.settings.bar ? `<label class="fld">The bar is open</label><p class="sub">${me.adult ? 'It serves you everything.' : 'It serves you soft drinks.'}</p><div class="seg">${me.adult ? '' : btn('barask', 'I know the password', '')}${btn('barshut', 'Shut the bar', '')}</div>` : `<div class="seg">${btn('barask', 'Open the bar<small>Password needed</small>', '')}</div>`;
    return `<div class="ime"><button class="ibadge" style="--c:${colour(v, me)}" data-a="g-icon" aria-label="Change your badge">${faceImg(me.icon, colour(v, me), true)}</button><div><b>${esc(me.name)}</b><small>Tap the badge to change it</small></div></div>${pick}
      <div class="card">${rails}</div><div class="card">${bar}</div>
      <div class="card">${v.sides.length && m !== 'random' ? v.sides.map(s => `<label class="fld">${s.name}</label><div class="iwho">${who(v.players.filter(p => p.side === s.id))}</div>`).join('') + (v.players.some(p => !p.side) ? `<label class="fld">Still choosing</label><div class="iwho">${who(v.players.filter(p => !p.side))}</div>` : '') : `<label class="fld">Playing</label><div class="iwho">${who(v.players)}</div>`}</div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; if (was) sounds(v, was, c.rid); const ph = v.phase, at = 'at' in ph ? ph.at : 0;
    if (ph.k === 'aim' && v.you && v.you.up && this.at !== at) { this.at = at; this.x = this.off = this.s = 0; this.since = 0; this.latched = this.sent = false; scrollTo(0, 0); try { navigator.vibrate?.(150); } catch { /* */ } }
    if (this.pick && (!v.you || !v.you.tricks.includes(this.pick))) this.pick = '';
  }
  busy(v: View) { return v.phase.k === 'aim' && !!v.you && v.you.up; }

  // ---------- pieces ----------
  chip(v: View, r: string) { const p = v.players.find(q => q.rid === r)!; return `<span style="--c:${colour(v, p)}">${faceImg(p.icon, colour(v, p))} ${esc(p.name)}</span>`; }
  nm(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? esc(p.name) : 'Nobody'; }
  card(v: View, me: PubPlayer) { const t = tally(me.frames, v.frames); let sum = 0; return `<div class="bcard${v.frames > 5 ? ' ten' : ''}">${Array.from({ length: v.frames }, (_, i) => { const f = me.frames[i], live = v.phase.k === 'roll' && v.go!.who === me.rid; if (f && t[i]) sum += t[i].pts; return `<div class="${f ? '' : 'todo'}"><i>${f ? marks(f).join(' ') || '&nbsp;' : i + 1}</i><b>${f && f.length && t[i].sure && !live ? sum : ''}</b></div>`; }).join('')}</div>`; }

  // ---------- screens ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const me = v.players.find(p => p.rid === c.rid), ph = v.phase; if (!me || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    if (ph.k === 'aim' && v.you.up) return { key: 'aim' + ph.at, body: this.aiming(v) }; // drawn once: nothing may move under the player's thumb
    const side = v.sides.find(s => s.id === me.side), bar = `<div class="ibar" style="--c:${colour(v, me)}"><i>${faceImg(me.icon, colour(v, me))}</i><div><b>${esc(me.name)}</b><small>${side ? `${side.name}: ${side.score}` : 'Free for all'}</small></div><span><b>${me.pts}</b><small>${side && side.each > 1 ? `${me.score} pins, x${+side.each.toFixed(2)}` : 'your score'}</small></span></div>`;
    return { key: [v.v, this.pick].join('|'), body: bar + this.main(v, me) };
  }
  main(v: View, me: PubPlayer): string {
    const y = v.you!, c = v.go, ph = v.phase, who = c ? this.nm(v, c.who) : '';
    switch (ph.k) {
      case 'intro': { const s = v.sides.find(x => x.id === me.side); return `<div class="prompt huge">${s ? `You're with ${s.name}` : 'Every bowler for themselves'}</div>${s ? `<div class="iwho mid">${v.players.filter(p => p.side === me.side).map(p => this.chip(v, p.rid)).join('')}</div>` : ''}<p class="sub lg">${v.frames} frames, two puddings each. Ten nutcrackers.</p>`; }
      case 'over': {
        const l = v.players.slice().sort((a, b) => b.score - a.score), star = me.score === l[0].score, best = l.filter(p => p.score === l[0].score), top = Math.max(0, ...v.sides.map(s => s.score)), w = v.sides.filter(s => s.score === top);
        return `<div class="prompt huge">${v.solo ? (star ? (best.length > 1 ? "It's a tie at the top!" : 'You win!') : `${best.map(p => esc(p.name)).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}`) : w.length > 1 ? "It's a draw!" : `${w[0].name} win!`}</div><div class="ipay">${me.score}<small>${star && !v.solo ? (best.length > 1 ? 'pins, and a share of star bowler!' : 'pins, and that makes you the star bowler!') : star && best.length > 1 ? `pins, level with ${best.filter(p => p !== me).map(p => esc(p.name)).join(' and ')}` : 'pins'}</small></div>${this.card(v, me)}`;
      }
    }
    let top = '';
    if (!c) top = `<div class="prompt huge">Frame ${v.players[0].frames.length} done</div>`;
    else if (y.up) {
      const t = c.trick ? TRICK[c.trick] : null; top = ph.k === 'ready' ? `<div class="prompt huge">${t ? `${t.icon} ${t.name}!` : "You're up!"}</div><p class="sub lg">${t ? `${this.nm(v, c.by)} left you a surprise. ${{ gust: `It's blowing to the ${c.way > 0 ? 'right' : 'left'}, so aim the other way.`, ice: 'Look for the dark patch, and bowl round it.', sprout: "That's no pudding. Aim well." }[c.trick as Trick]}` : c.tipsy ? 'Is the lane moving, or is it you?' : me.frames.length > 1 || c.ball ? 'Pick up your pudding.' : ''}</p>${!t && me.frames.length < 2 && !c.ball ? '<ol class="bsteps"><li>Slide the pudding and the target to aim</li><li>Add some spin if you like</li><li>Hold the button, and let go just before the red line</li></ol>' : ''}`
        : ph.k === 'roll' ? `<div class="prompt huge">${c.elf ? 'An elf gave it a push' : c.th!.p > RED ? 'It slipped!' : 'There it goes!'}</div><p class="sub lg">Power ${Math.round(c.th!.p * 100)}%${c.th!.p > RED ? ', over the red line' : ''}</p>` : `<div class="prompt huge">${verdict(v)}</div>`;
    } else top = `<div class="prompt">${ph.k === 'show' ? `${who}: ${verdict(v)}` : ph.k === 'roll' ? `${who} bowls…` : `${who} is up`}</div>`;
    const next = v.next === me.rid && !y.up ? "<p class=\"sub lg next\">You're next!</p>" : '';
    return top + next + this.card(v, me) + (y.up && ph.k !== 'show' ? '' : this.plot(v) + this.drinks(v, me));
  }
  /** tricks to lay while you wait */
  plot(v: View) {
    const y = v.you!, laid = y.laid.map(l => `<p class="sub laid">${TRICK[l.k].icon} is waiting for ${this.nm(v, l.on)}. Say nothing.</p>`).join(''); if (!y.tricks.length || !y.rivals.length) return laid;
    if (this.pick) { const t = TRICK[this.pick]; return `<div class="card"><p class="prompt">${t.icon} ${t.name}, for whom?</p><div class="bwho">${y.rivals.map(r => btn('lay', this.chip(v, r), '', `data-r="${r}"`)).join('')}</div>${btn('nolay', 'Not now', 'big alt')}</div>`; }
    return `<div class="card"><label class="fld">Lay a secret trick on a rival</label><div class="btricks">${y.tricks.filter((t, i) => y.tricks.indexOf(t) === i).map(t => btn('trick', `<i>${TRICK[t].icon}</i><span>${TRICK[t].name}${y.tricks.filter(q => q === t).length > 1 ? ` ×${y.tricks.filter(q => q === t).length}` : ''}<small>${TRICK[t].what}</small></span>`, '', `data-t="${t}"`)).join('')}</div></div>${laid}`;
  }
  drinks(v: View, me: PubPlayer) {
    if (!v.settings.bar) return ''; const m = v.you!.menu, d = DRINKS.find(x => x.id === me.drink), state = me.tipsy ? `<p class="sub">${['', 'A little merry', 'Merry', 'Very merry', 'Seeing double', 'Which lane is it?'][me.tipsy]}. A soft drink helps.</p>` : '';
    if (!m.length) return d || state ? `<div class="card"><label class="fld">The bar</label>${d ? `<p class="sub">${d.icon} ${d.name}, coming up.</p>` : ''}${state}</div>` : '';
    return `<div class="card"><label class="fld">Order at the bar</label>${state}<div class="bbar">${DRINKS.filter(x => m.includes(x.id)).map(x => btn('drink', `<i>${x.icon}</i>${x.name}<small>${x.proof ? (v.settings.tricks && v.players.length > 1 ? `Blurry, +${x.proof} trick${x.proof > 1 ? 's' : ''}` : 'Blurry') : 'Steadies your hand'}</small>`, x.proof ? 'strong' : '', `data-d="${x.id}"`)).join('')}</div></div>`;
  }

  // ---------- bowling ----------
  aiming(v: View) {
    const c = v.go!, t = c.trick ? TRICK[c.trick] : null, bar = c.pins.length < 10 ? `${c.pins.length} left` : `Frame ${c.frame + 1}`;
    return `<div class="btop"><b>${bar}</b><span>${t ? `${t.icon} ${t.name}` : c.tipsy ? '🍷 Steady now' : c.steady ? '☕ Steady hand' : c.rails ? 'Rails up' : ''}</span><i class="timer" data-until="${v.until}" data-fmt="{s}s"></i></div>
      <canvas id="blane"></canvas>
      <div class="bspin" id="bspin" role="slider" aria-label="Spin" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span>⟲ Spin left</span><span>Spin right ⟳</span><u></u><i id="bknob"></i></div>
      <div class="bmeter"><div id="bfill"></div><em style="left:${RED * 100}%"></em><span id="bsay">Power</span></div>
      <button class="big bgo" id="bgo" data-a="g-hold">Hold for power<small>Let go just before the red line</small></button>`;
  }
  /** a drink or two, and nothing stays where you put it */
  sway(t: number) { const n = this.v && this.v.go ? this.v.go.tipsy : 0; return { x: n * 0.018 * Math.sin(t * 1.9), to: n * 0.05 * Math.sin(t * 1.3 + 2) }; }
  aim(t: number) { const w = this.sway(t), cl = (n: number, m: number) => Math.max(-m, Math.min(m, n)); return { x: cl(this.x + w.x, REACH), to: cl(this.x + this.off + w.x + w.to, 1), s: this.s }; }
  tell() { const n = Date.now(), a = { x: this.x, to: this.x + this.off, s: this.s }, k = JSON.stringify(a); if (n - this.told < 180 || k === this.heard || this.sent) return; this.told = n; this.heard = k; this.c!.send({ k: 'aim', ...a }); }
  grip() { if (this.sent) return; if (this.latched) { this.roll(); return; } if (!this.since) { this.since = performance.now(); } }
  /** letting go rolls it. A quick tap instead leaves the meter running, and the next tap rolls */
  release() { if (!this.since || this.latched || this.sent) return; if (performance.now() - this.since < 190) { this.latched = true; const b = document.getElementById('bgo'); if (b) b.innerHTML = 'Tap to let go!<small>Just before the red line</small>'; return; } this.roll(); }
  roll() { const v = this.v!, c = v.go; if (!c || !this.since || v.phase.k !== 'aim') return; const now = performance.now(), p = meter((now - this.since) / 1000, c.tipsy, c.steady); this.sent = true; this.latched = false; this.c!.send({ k: 'bowl', at: this.at, p, ...this.aim(now / 1000) }); try { navigator.vibrate?.(p > RED ? [60, 40, 120] : 40); } catch { /* */ } if (p > RED) tone(700, 0, 0.35, 'sawtooth', 0.06, 200); }

  drawn(el: HTMLElement) {
    const cv = el.querySelector('#blane') as HTMLCanvasElement | null; if (!cv) return; const go = el.querySelector('#bgo') as HTMLElement, spin = el.querySelector('#bspin') as HTMLElement, knob = el.querySelector('#bknob') as HTMLElement, fill = el.querySelector('#bfill') as HTMLElement, say = el.querySelector('#bsay') as HTMLElement;
    const w = cv.parentElement!.clientWidth - 28, h = Math.max(230, Math.min(400, innerHeight - 340)), d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!;
    // the lane as it looks from behind the pudding: wide here, narrow there
    const y0 = h - 44, y1 = 58, w0 = w * 0.36, w1 = w * 0.17, X = (x: number, y: number) => w / 2 + (x / HALF) * (w0 + (w1 - w0) * (y / HEAD)), Y = (y: number) => y0 + (y1 - y0) * (y / HEAD);
    let hold: '' | 'x' | 'to' = '', from = 0, was = 0;
    cv.onpointerdown = e => { const r = cv.getBoundingClientRect(); hold = e.clientY - r.top > h * 0.52 ? 'x' : 'to'; from = e.clientX; was = hold === 'x' ? this.x : this.off; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } e.preventDefault(); };
    cv.onpointermove = e => { if (!hold || this.sent) return; const m = e.clientX - from; if (hold === 'x') this.x = Math.max(-REACH, Math.min(REACH, was + (m / w0) * HALF)); else this.off = Math.max(-1, Math.min(1, was + (m / w1) * HALF * 0.8)); };
    cv.onpointerup = cv.onpointercancel = () => { hold = ''; };
    const set = (n: number) => { this.s = Math.abs(n) < 0.07 ? 0 : Math.max(-1, Math.min(1, n)); knob.style.left = 50 + this.s * 44 + '%'; spin.setAttribute('aria-valuenow', String(Math.round(this.s * 100))); }; set(this.s); let turning = false;
    const slide = (e: PointerEvent) => { const r = spin.getBoundingClientRect(); set(((e.clientX - r.left) / r.width - 0.5) / 0.44); };
    spin.onpointerdown = e => { turning = true; try { spin.setPointerCapture(e.pointerId); } catch { /* */ } slide(e); }; spin.onpointermove = e => { if (turning && !this.sent) slide(e); }; spin.onpointerup = spin.onpointercancel = () => { turning = false; };
    spin.onkeydown = e => { if (e.key === 'ArrowLeft') set(this.s - 0.1); if (e.key === 'ArrowRight') set(this.s + 0.1); };
    go.onpointerdown = e => { e.preventDefault(); this.grip(); }; go.oncontextmenu = cv.oncontextmenu = e => e.preventDefault();
    go.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.grip(); if (!this.latched && this.since && !this.sent) this.latched = true; } };
    const paint = () => {
      if (!cv.isConnected) return; requestAnimationFrame(paint); const v = this.v, c = v && v.go; if (!c) return; const now = performance.now(), t = now / 1000, a = this.aim(t), th = { ...a, p: 0.7, rails: c.rails }; this.tell();
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const quad = (l: number, r: number, q: string | CanvasGradient) => { g.fillStyle = q; g.beginPath(); g.moveTo(X(l, 0), h); g.lineTo(X(l, HEAD + 1.4), Y(HEAD + 1.4)); g.lineTo(X(r, HEAD + 1.4), Y(HEAD + 1.4)); g.lineTo(X(r, 0), h); g.fill(); };
      const ice = g.createLinearGradient(0, 0, 0, h); ice.addColorStop(0, '#d9f1fb'); ice.addColorStop(1, '#8fc3dc'); quad(-HALF - 0.17, HALF + 0.17, c.rails ? '#d8232f' : '#0a1a28'); quad(-HALF, HALF, ice);
      g.strokeStyle = 'rgba(30,90,120,.18)'; g.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(X(i * 0.21, 0), h); g.lineTo(X(i * 0.21, HEAD), Y(HEAD)); g.stroke(); }
      if (c.trick === 'ice') { const q = patch(c.way); g.fillStyle = 'rgba(14,34,60,.72)'; g.beginPath(); g.ellipse(X(q.x, q.y), Y(q.y), (q.a / HALF) * (w0 + w1) / 2, (q.b / HEAD) * (y0 - y1), 0, 0, 7); g.fill(); }
      if (c.trick === 'gust') { g.fillStyle = 'rgba(20,60,90,.55)'; g.font = '800 26px Nunito,sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k = ((t * 0.7 + i / 3) % 1) * 2 - 1; g.globalAlpha = 1 - Math.abs(k); g.fillText(c.way > 0 ? '➤' : '⮜', w / 2 + k * c.way * w * 0.25, y1 + (y0 - y1) * (0.28 + i * 0.2)); } g.globalAlpha = 1; }
      // the way it would go with this spin, if nothing got in the way
      g.setLineDash([9, 8]); g.lineDashOffset = -t * 26; g.strokeStyle = '#d8232f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); line(th).forEach(([x, y], i) => (i ? g.lineTo(X(x, y), Y(y)) : g.moveTo(X(x, y), Y(y)))); g.stroke(); g.setLineDash([]);
      c.pins.slice().reverse().forEach(i => { const [x, y] = SPOTS[i], px = X(x, HEAD), py = y1 - (y - HEAD) * 44; g.fillStyle = 'rgba(0,20,40,.3)'; g.beginPath(); g.ellipse(px, py + 3, 9, 5, 0, 0, 7); g.fill(); g.fillStyle = '#d8232f'; g.beginPath(); g.arc(px, py - 5, 7.5, 0, 7); g.fill(); g.fillStyle = '#1c1420'; g.beginPath(); g.arc(px, py - 11, 6, 0, 7); g.fill(); g.fillStyle = '#ffd05e'; g.beginPath(); g.arc(px, py - 11, 2, 0, 7); g.fill(); });
      const tx = X(a.to, HEAD), ty = y1 + 26; g.strokeStyle = '#0b2233'; g.lineWidth = 7; g.beginPath(); g.arc(tx, ty, 15, 0, 7); g.stroke(); g.strokeStyle = '#ffd05e'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#ffd05e'; g.beginPath(); g.arc(tx, ty, 4, 0, 7); g.fill();
      const r = c.trick === 'sprout' ? 17 : 33, bx = X(a.x, 0); g.fillStyle = 'rgba(0,25,45,.4)'; g.beginPath(); g.ellipse(bx, y0 + r * 0.8, r, r * 0.3, 0, 0, 7); g.fill(); g.drawImage(ball(0, c.trick === 'sprout'), bx - r, y0 - r, r * 2, r * 2); g.fillStyle = '#0b2233'; g.font = '800 24px Nunito,sans-serif'; g.textAlign = 'center'; if (!this.sent) { g.fillText('◀', bx - r - 15, y0 + 8); g.fillText('▶', bx + r + 15, y0 + 8); }
      cv.style.filter = c.tipsy && !light.on ? `blur(${(c.tipsy * 0.9 * (1 + 0.25 * Math.sin(t * 1.7))).toFixed(1)}px)` : '';
      if (!this.sent) { const p = this.since ? meter((now - this.since) / 1000, c.tipsy, c.steady) : 0; fill.style.width = p * 100 + '%'; fill.className = p > RED ? 'hot' : ''; say.textContent = this.since ? Math.round(p * 100) + '%' : 'Power'; } else { go.setAttribute('disabled', ''); }
    }; paint();
  }

  // ---------- buttons ----------
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx): boolean {
    const d = b.dataset;
    switch (a) {
      case 'g-icon': c.send({ k: 'icon' }); return false;
      case 'g-side': c.send({ k: 'side', s: d.s }); return false;
      case 'g-rails': c.send({ k: 'rails', on: d.on === '1' }); return false;
      case 'g-barask': this.asking = true; this.wrong = false; setTimeout(() => document.getElementById('barpw')?.focus(), 50); return true;
      case 'g-barno': this.asking = false; return true;
      case 'g-barok': { const w = (document.getElementById('barpw') as HTMLInputElement | null)?.value || ''; if (knows(w)) { this.asking = false; c.send({ k: 'bar', pw: w }); } else this.wrong = true; return true; }
      case 'g-barshut': c.send({ k: 'bar', on: false }); return false;
      case 'g-trick': this.pick = d.t as Trick; return true;
      case 'g-nolay': this.pick = ''; return true;
      case 'g-lay': c.send({ k: 'trick', t: this.pick, on: d.r }); this.pick = ''; return true;
      case 'g-drink': c.send({ k: 'drink', d: d.d }); return false;
    }
    return false;
  }
}
