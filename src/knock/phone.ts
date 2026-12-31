// The phone: choose an ornament, then it is a gamepad. With no TV about, the fight is on the phone as well, above the buttons or behind them when it is held sideways.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { Pad } from '../party/pad';
import { W, H } from '../party/stage';
import { arena } from './arena';
import { WHO } from './cast';
import { SIDES, type PubPlayer, type View } from './engine';
import { faceUrl } from './look';
import { SCENE } from './scene';
import { Painter, moment, heat } from './show';
import { KnockTv, banner, hud, intro, nth } from './tv';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`, buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };
export class KnockPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; pad: Pad | null = null; menu = false; cv = document.createElement('canvas'); info = document.createElement('div'); paint = new Painter((e, s) => { const f = s.figs[e.b]; if (f && this.c && f.rid === this.c.rid && (e.k === 'hit' || e.k === 'out')) buzz(e.k === 'out' ? 260 : Math.round(20 + e.z * 40)); }); over = new KnockTv(); cam = { x: 960, y: 540, w: W }; last = 0; running = false; lives = -1;
  rules = `<p><b>Stick and four buttons.</b> Left thumb moves. Right thumb: Jump, Hit, Trick and Guard.</p><p><b>Hit.</b> Tap for a quick one, hold for a wallop. Lean the stick up, down or sideways to aim it.</p><p><b>Wobble.</b> Every hit makes you wobble more, and the more you wobble the further you fly. Off the edge costs a life.</p><p><b>Get home.</b> Jump again in the air. If that isn't enough, stick up and Trick.</p>`;
  me(v = this.v) { return v && this.c ? v.players.find(p => p.rid === this.c!.rid) : undefined; }
  hue(v: View, p: PubPlayer) { return this.paint.hue(v, p.rid); }

  chooser(v: View, m: PubPlayer) { const w = WHO[m.who], bar = (n: string, x: number) => `<span><i>${n}</i><b style="--w:${Math.round(Math.max(0.12, Math.min(1, x)) * 100)}%"></b></span>`;
    return `<div class="card kcard" style="--c:${this.hue(v, m)}"><div class="kpick">${btn('prev', '‹', 'karrow', 'aria-label="The one before"')}<img src="${faceUrl(m.who, this.hue(v, m))}" alt="">${btn('next', '›', 'karrow', 'aria-label="The next one"')}</div><b class="kname">${w.name}</b><p>${w.what}</p><p class="ktrick">Trick: ${w.trickName}</p><div class="kbars">${bar('Speed', (w.run - 330) / 270)}${bar('Punch', (w.power - 0.8) / 0.36)}${bar('Weight', (w.heavy - 0.75) / 0.45)}</div></div>`; }
  lobby(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.me(v); if (!m) return ''; const seg = (l: string, a: string, o: string[], on: number) => `<div class="card"><label class="fld">${l}</label><div class="seg">${o.map((t, i) => btn(a, t, on === i ? 'on' : '', `data-v="${i}"`)).join('')}</div></div>`;
    return this.chooser(v, m) + (v.settings.sides === 'teams' ? seg('Your side', 'side', SIDES, m.side) : '') + seg('A helping hand, for you only', 'help', ['Off<small>All you</small>', 'On<small>Saves you from falls, softer knocks</small>'], m.help ? 1 : 0);
  }
  playing(v = this.v) { return !!v && (v.phase.k === 'fight' || v.phase.k === 'intro') && !!this.me(v); }
  busy(v: View) { return this.playing(v); }
  changed(v: View, _was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.me(); if (!m) return; if (!this.playing(v)) this.menu = false;
    if (!this.pad) { this.pad = new Pad({ buttons: [{ id: 'jump', label: 'Jump', colour: '#2f9e63', main: true }, { id: 'hit', label: 'Hit', colour: '#d9433d' }, { id: 'trick', label: 'Trick', colour: '#8a55d6' }, { id: 'guard', label: 'Guard', colour: '#2f86c9' }], menu: () => { this.menu = true; this.cover(); c.render(); } }, q => this.c!.send(q)); this.cv.className = 'kview'; this.pad.view.appendChild(this.cv); this.info.className = 'kinfo'; this.pad.view.appendChild(this.info); }
    if (v.phase.k === 'fight' && this.lives >= 0 && m.lives < this.lives) buzz([80, 60, 200]); this.lives = m.lives; this.cover(); this.loop();
  }
  cover() { if (this.pad) { this.pad.show(this.playing() && !this.menu); this.pad.el.classList.toggle('alone', !!this.c?.alone); } }
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; this.cover(); const m = this.me(v), ph = v.phase; if (!m) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' }; const tm = v.settings.sides === 'teams';
    if (this.playing(v)) return { key: 'play' + this.menu + m.help, body: `<div class="card"><label class="fld">A helping hand, for you only</label><div class="seg">${btn('help', 'Off<small>All you</small>', m.help ? '' : 'on', 'data-v="0"')}${btn('help', 'On<small>Saves you from falls, softer knocks</small>', m.help ? 'on' : '', 'data-v="1"')}</div></div>${btn('back', 'Back to the fight')}<div class="card rules">${this.rules}</div>` };
    if (ph.k === 'result') return { key: 'res' + ph.at + m.who, body: `<div class="prompt huge">${m.place === 1 ? (tm ? `${SIDES[m.side]} take it!` : 'You win!') : tm ? 'Not this time' : `${nth(m.place)} place`}</div><p class="sub lg">${m.knocks} knocked off. ${m.got} point${m.got === 1 ? '' : 's'}, ${m.pts} in all</p>${v.round + 1 < v.rounds ? this.chooser(v, m) + `<p class="sub center" data-until="${v.until}" data-fmt="Next fight in {s}"></p>` : this.table(v)}` };
    if (ph.k === 'over') return { key: 'over', body: `<div class="prompt huge">The final score</div>${this.table(v)}` }; return { key: 'x', body: '' };
  }
  table(v: View) { const l = v.players.slice().sort((a, b) => b.pts - a.pts || b.kos - a.kos), sum = (s: number) => v.players.filter(p => p.side === s).reduce((a, p) => a + p.pts, 0); return `${v.settings.sides === 'teams' ? `<p class="sub lg center">${SIDES[0]} ${sum(0)}, ${SIDES[1]} ${sum(1)}</p>` : ''}<div class="ktab">${l.map(p => `<div style="--c:${this.hue(v, p)}"><i>${l.filter(q => q.pts > p.pts).length + 1}</i><img src="${faceUrl(p.who, this.hue(v, p))}" alt=""><b>${esc(p.name)}</b><span>${p.pts}</span></div>`).join('')}</div>`; }
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx) { switch (a) { case 'g-prev': c.send({ k: 'who', d: -1 }); return false; case 'g-next': c.send({ k: 'who', d: 1 }); return false; case 'g-side': c.send({ k: 'side', to: +b.dataset.v! }); return false; case 'g-help': c.send({ k: 'help', on: b.dataset.v === '1' }); return false; case 'g-back': this.menu = false; this.cover(); return true; } return false; }

  // ---------- behind the buttons ----------
  loop() { if (this.running) return; this.running = true; this.last = performance.now(); const go = (t: number) => { if (!this.v || !this.playing()) { this.running = false; this.cover(); return; } requestAnimationFrame(go); const dt = Math.min(0.1, (t - this.last) / 1000); if (dt < 0.015) return; this.last = t; if (this.pad!.showing) try { this.tick(dt); } catch (e) { console.error(e); } }; requestAnimationFrame(go); }
  private said = '';
  tick(dt: number) {
    const v = this.v!, c = this.c!, now = c.now(), m = this.me()!, alone = c.alone, s = alone ? moment(now) : null; this.cv.style.display = alone ? 'block' : 'none'; this.info.style.display = alone ? 'none' : 'block';
    if (!alone) { const n = Math.ceil((v.until - now) / 1000), w = WHO[m.who], t = v.phase.k === 'intro' ? (n > 3 ? arena(v.arena).name : String(Math.max(1, n))) : m.lives > 0 ? 'Watch the TV' : 'You are a robin now. Hit drops a snowball', k = t + m.lives + m.who; if (k !== this.said) { this.said = k; this.info.innerHTML = `<img src="${faceUrl(m.who, this.hue(v, m))}" alt=""><div><b style="color:${this.hue(v, m)}">${esc(m.name)}</b><span>${'★'.repeat(Math.max(0, m.lives))}</span><p>${t}</p><small>Up and Trick: leap home. Trick: ${w.trickName}</small></div>`; } return; }
    const wide = innerWidth > innerHeight, w = innerWidth, h = wide ? innerHeight : Math.min(Math.round(innerWidth * 0.8), innerHeight - 330), d = Math.min(2, devicePixelRatio || 1), cv = this.cv, cw = Math.round(w * d), ch = Math.round(h * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const g = cv.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1024'; g.fillRect(0, 0, cw, ch); g.textBaseline = 'alphabetic'; if (!s) return;
    // look at whoever is still in it, me above all, never closer than is comfortable
    const on = s.figs.filter(f => !f.gone && !f.bird), mine = s.figs.find(f => f.rid === m.rid), xs = on.map(f => Math.max(0, Math.min(W, f.x))), ys = on.map(f => Math.max(80, Math.min(960, f.y - 50))), asp = w / h; let x0 = Math.min(...xs, 960), x1 = Math.max(...xs, 960), y0 = Math.min(...ys, 600), y1 = Math.max(...ys, 760); let want = Math.max(860, x1 - x0 + (wide ? 640 : 360), (y1 - y0 + 320) * asp), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const most = Math.min(W, H * asp); want = Math.min(want, most); if (mine && !mine.gone) { const mx = Math.max(0, Math.min(W, mine.x)), my = Math.max(80, Math.min(960, mine.y - 50)); cx = Math.max(mx - want / 2 + 130, Math.min(mx + want / 2 - 130, cx)); cy = Math.max(my - want / asp / 2 + 90, Math.min(my + want / asp / 2 - 90, cy)); }
    const e = Math.min(1, dt * 5), q = this.cam; q.w += (want - q.w) * Math.min(1, dt * 3); q.w = Math.min(q.w, most); const vh = q.w / asp; q.x += (Math.max(q.w / 2, Math.min(W - q.w / 2, cx)) - q.x) * e; q.y += (Math.max(vh / 2, Math.min(H - vh / 2, cy)) - q.y) * e; q.x = Math.max(q.w / 2, Math.min(W - q.w / 2, q.x)); q.y = Math.max(vh / 2, Math.min(H - vh / 2, q.y)); const z = cw / q.w;
    g.setTransform(z, 0, 0, z, cw / 2 - q.x * z, ch / 2 - q.y * z); this.paint.draw(g, v, s, now, dt, z, m.rid);
    // words and cards: along the top, small
    const n = s.figs.length, k = d, bw = Math.min(74, (w - 66) / n - 4); g.setTransform(k, 0, 0, k, 0, 0); s.figs.forEach((f, i) => { const p = v.players.find(o => o.rid === f.rid); if (!p) return; const x = 6 + i * (bw + 4), hue = this.hue(v, p); g.globalAlpha = f.lives > 0 ? 1 : 0.45; g.fillStyle = 'rgba(38,20,48,.82)'; g.fillRect(x, 6, bw, 36); g.fillStyle = hue; g.fillRect(x, 6, bw, f.rid === m.rid ? 5 : 3); g.textAlign = 'center'; g.font = '800 10px Nunito, sans-serif'; g.fillText(p.name, x + bw / 2, 20, bw - 4); g.fillStyle = heat(f.wob); g.font = "14px 'Bowlby One', Impact, sans-serif"; g.fillText(f.lives > 0 ? `${Math.round(f.wob)}` : '-', x + bw * 0.34, 37, bw * 0.55); g.fillStyle = '#ffc84a'; g.font = '800 10px Nunito, sans-serif'; g.fillText(f.lives > 0 ? `★${f.lives}` : '', x + bw * 0.78, 36); g.globalAlpha = 1; });
    const u = Math.min(cw / W, ch / 700); g.setTransform(u, 0, 0, u, cw / 2 - 960 * u, ch / 2 - 480 * u); if (v.phase.k === 'intro') intro(g, v, now); else { banner(g, v, s, now); if (!s.done) { const r = Math.max(0, Math.ceil(s.left)); g.setTransform(k, 0, 0, k, 0, 0); g.textAlign = 'right'; g.font = "15px 'Bowlby One', Impact, sans-serif"; g.fillStyle = r < 10 || s.sudden ? '#ff7a6b' : '#fff'; g.fillText(s.sudden ? 'Next one wins' : `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`, w - (w > 500 ? 62 : 12), 60); } }
  }
}
export { hud, W, H };
