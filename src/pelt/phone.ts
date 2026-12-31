// The phone: a gamepad under a TV, or with no TV the whole race, with the gamepad over it. With no TV this phone works its own runner out, so it answers at once,
// and tells the host where it has got to each time its player presses something else, or once a second (engine.ts).
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { Pad, pressed, type PadMsg } from '../party/pad';
import { TRICKS, WHO } from './cast';
import { NAMES, aid, pack, stepAt, unpack, zones, type Ev, type PubPlayer, type View } from './engine';
import { faceUrl } from './look';
import { SCENE } from './scene';
import { Eye, Feed, TEXT, hueOf, words } from './show';
import { runner, step, type Input, type Runner, type World } from './sim';
import { hear } from './sound';
import { WHAT, badge, label, nth, order, track } from './tv';

const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`;
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } };
const img = (p: PubPlayer, v: View) => `<img alt="" src="${faceUrl(p.who, hueOf(v, p))}">`;
const FELT: Record<string, number | number[]> = { hurt: [40, 40, 120], shot: 80, spring: 25, smash: 25, crate: 30, gold: [30, 30, 30], bosshit: 80, bossdown: [60, 40, 160], lost: [40, 40, 120], bump: 20, dash: 20 };

export class PeltPhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; pad: Pad | null = null; el: HTMLElement | null = null; cv!: HTMLCanvasElement; top!: HTMLElement; menu = false;
  me: Runner | null = null; stop = -1; t = 0; slip = 0; eye = new Eye(); help = { hold: 0, jn: 0 }; n: number[] = [0, 0]; jn = 0; rn = 0; gust = 0; sentAt = 0; late: any = null; running = false; last = 0; wasTop = ''; evs: Ev[] = [];
  rules = `<p><b>Run.</b> Hold your left thumb right and keep going. Hills and loops need speed.</p><p><b>Jump.</b> Tap for a hop, hold to go high. You curl up in the air, so landing on a beast smashes it.</p><p><b>Roll.</b> Press it while running to roll through beasts and faster down hills. Standing still, hold it, let go, and shoot off. In the air it does your animal's trick.</p><p><b>Bells</b> are a point each. A knock spills them. <b>Golden acorns</b> are worth 25.</p>`;
  constructor(public feed: Feed) {}
  mine(v = this.v) { return v && this.c ? v.players.filter(p => p.rid === this.c!.rid)[0] : undefined; }
  playing(v = this.v) { return !!v && !!v.you && (v.phase.k === 'intro' || v.phase.k === 'run'); }
  busy(v: View) { return this.playing(v); }

  private who(v: View, m: PubPlayer) { const w = WHO[m.who], t = TRICKS[w.trick]; return `<div class="pwho" style="--c:${hueOf(v, m)}">${btn('who', '‹', 'arr', 'data-d="-1" aria-label="The animal before"')}<div><img alt="" src="${faceUrl(m.who, hueOf(v, m))}"><b>${w.name} ${w.kind}</b><small>${t[0]}. ${t[1]}</small></div>${btn('who', '›', 'arr', 'data-d="1" aria-label="The next animal"')}</div>`; }
  lobby(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.mine(v); if (!m) return ''; this.cover();
    return `<div class="card">${this.who(v, m)}</div>${v.sides ? `<div class="card"><label class="fld">Your side</label><div class="seg">${v.sides.map((n, i) => btn('side', n, m.side === i ? 'on' : '', `data-t="${i}"`)).join('')}</div></div>` : ''}
      <div class="card"><label class="fld">Helping hand</label><div class="seg">${btn('help', 'On', m.help ? 'on' : '', 'data-t="1"')}${btn('help', 'Off', m.help ? '' : 'on', 'data-t="0"')}</div><p class="sub">It jumps for you when something is in the way, and knocks cost fewer bells</p></div>
      <div class="card"><label class="fld">Who is running</label><div class="iwho">${v.players.map(p => `<span style="--c:${hueOf(v, p)}">${img(p, v)}${esc(p.name)}</span>`).join('')}</div></div>`;
  }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; if (!this.playing(v)) { this.me = null; this.stop = -1; if (v.phase.k === 'lobby') this.feed.forget(); if (v.phase.k !== 'result') this.menu = false; this.cover(); if (was && was.phase.k === 'run' && v.phase.k === 'result') buzz([60, 60, 160]); return; }
    if (v.stop !== this.stop || !this.me || (v.phase.k === 'intro' && was && was.phase.k !== 'intro')) { const z = zones()[v.zone]; this.stop = v.stop; this.me = runner(z); this.t = 0; this.slip = 0; this.help = { hold: 0, jn: 0 }; if (v.phase.k === 'run') { if (v.you!.r) unpack(z, this.me, v.you!.r); if (this.mine(v)?.time) this.me.fin = Math.round(this.mine(v)!.time * 60); this.t = stepAt(v.begin, c.now()); } this.eye.reset(); this.evs = []; this.me.jn = this.jn; this.me.rn = this.rn; this.build(); if (c.alone) this.tell(true); }
    this.build(); this.cover(); this.loop();
  }

  // ---------- the pages under the gamepad ----------
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.mine(v), ph = v.phase; if (!m || !v.you) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' }; const val = (p: PubPlayer) => (ph.k === 'result' ? p.got : p.pts), l = v.players.slice().sort((a, b) => val(b) - val(a)), hue = hueOf(v, m);
    const bar = `<div class="ibar" style="--c:${hue}"><i>${img(m, v)}</i><div><b>${esc(m.name)}</b><small>${NAMES[v.zone]}</small></div><span><b>${m.pts}</b><small>points</small></span></div>`; if (this.playing(v)) return { key: 'play' + this.menu, body: bar + btn('back', 'Back to the race') };
    const tab = `<div class="btab">${l.map(p => `<div style="--c:${hueOf(v, p)}"><i>${l.filter(q => val(q) > val(p)).length + 1}</i>${img(p, v)}<b>${esc(p.name)}</b><span>${ph.k === 'result' ? '+' : ''}${val(p)}</span></div>`).join('')}</div>`;
    if (ph.k === 'result') return { key: 'res' + (ph as any).at + m.who, body: bar + `<div class="prompt huge">${m.time ? `${nth(m.place)} home in ${m.time.toFixed(1)}s` : 'Not home in time'}</div><p class="sub lg">${m.bells} bell${m.bells === 1 ? '' : 's'}, ${m.gold} golden acorn${m.gold === 1 ? '' : 's'}: ${m.got} points</p>${v.stop + 1 < v.stops.length ? `<div class="card">${this.who(v, m)}</div>` : ''}${tab}${v.stop + 1 < v.stops.length ? `<p class="sub"><span data-until="${v.until}" data-fmt="${NAMES[v.stops[v.stop + 1]]} in {s}"></span></p>` : ''}` };
    if (ph.k === 'over') { const top = l.filter(p => p.pts === l[0].pts), s = v.sides ? [0, 1].map(q => v.players.filter(p => p.side === q).reduce((a, p) => a + p.pts, 0)) : null, head = s ? (s[0] === s[1] ? 'A draw!' : `${v.sides![s[0] > s[1] ? 0 : 1]} win ${Math.max(...s)} to ${Math.min(...s)}!`) : top.indexOf(m) >= 0 ? (top.length > 1 ? 'A shared win!' : 'You win!') : `${esc(top.map(p => p.name).join(' and '))} ${top.length > 1 ? 'win' : 'wins'}`; return { key: 'over', body: bar + `<div class="prompt huge">${head}</div><p class="sub lg">You came ${nth(l.filter(p => p.pts > m.pts).length + 1)} with ${m.pts} points</p>${tab}` }; }
    return { key: 'x', body: bar };
  }
  press(a: string, b: HTMLElement, _v: View, c: PhoneCtx) { switch (a) { case 'g-who': c.send({ k: 'who', d: +b.dataset.d! }); return false; case 'g-side': c.send({ k: 'side', to: +b.dataset.t! }); return false; case 'g-help': c.send({ k: 'help', on: b.dataset.t === '1' }); return false; case 'g-back': this.menu = false; this.cover(); return true; } return false; }

  // ---------- the gamepad ----------
  private build() {
    if (this.el) return; const e = document.createElement('div'); e.id = 'pelt'; e.innerHTML = '<div class="wtop"></div>'; document.body.appendChild(e); this.el = e; this.top = e.querySelector('.wtop')!;
    this.pad = new Pad({ buttons: [{ id: 'jump', label: 'Jump', colour: '#e0443a', main: true }, { id: 'roll', label: 'Roll', colour: '#3f7fd0' }], notches: 1, menu: () => { this.menu = true; this.cover(); this.c!.render(); } }, m => this.moved(m), e); this.cv = document.createElement('canvas'); this.cv.className = 'kview'; this.pad.view.appendChild(this.cv);
  }
  cover() { if (!this.el) return; const on = this.playing() && !this.menu, al = !!this.c && this.c.alone; this.el.className = on ? 'on' + (al ? ' alone' : '') : ''; this.pad!.show(on); this.pad!.el.classList.toggle('alone', on && al); }
  private moved(m: PadMsg) { if (!this.c || !this.playing()) return; this.count(m); if (this.c.alone) this.tell(true); else this.c.send(m); }
  private count(m: PadMsg) { this.jn += pressed(m.n[0], this.n[0]); this.rn += pressed(m.n[1], this.n[1]); this.n = m.n.slice(); }
  /** where this phone's runner is, for the host */
  private tell(now = false) {
    const go = () => { this.late = null; const r = this.me, c = this.c, v = this.v; if (!r || !c || !v || !c.alone || !this.playing()) return; this.sentAt = performance.now(); const g = this.gust; this.gust = 0; c.send({ k: 'me', at: v.stop, i: this.pad ? this.pad.now() : { k: 'pad', x: 0, y: 0, b: 0, n: [0, 0] }, b: pack(r), ...(g ? { gust: 1 } : {}) }); };
    if (this.late) { if (!now) return; clearTimeout(this.late); } const wait = Math.max(0, (now ? 50 : 300) - (performance.now() - this.sentAt)); if (wait) this.late = setTimeout(go, wait); else go();
  }
  private world: World = {
    say: (k, x, y, z) => { const e: Ev = { n: 0, k, r: this.c!.rid, x, y, z }; this.evs.push(e); hear(e); if (FELT[k]) buzz(FELT[k]); if (k === 'fin') { buzz([60, 40, 60, 40, 160]); this.tell(true); } },
    gust: () => { if (!this.v!.settings.gusts || this.v!.players.length < 2) this.me!.shoes = 360; else { this.gust = 1; this.tell(true); } },
  };

  private loop() { if (this.running) return; this.running = true; this.last = performance.now(); const go = (q: number) => { const dt = Math.min(0.25, (q - this.last) / 1000); this.last = q; if (!this.playing()) { this.running = false; this.cover(); return; } requestAnimationFrame(go); try { this.tick(dt); } catch (e) { console.error(e); } }; requestAnimationFrame(go); }
  private tick(dt: number) {
    const v = this.v!, c = this.c!, m = this.mine(), r = this.me; if (!m || !r || !this.el) return; this.cover(); if (!c.alone) { this.plain(v, m); return; } const z = zones()[v.zone], now = c.now();
    if (v.phase.k === 'run') {
      // the host's own count of the steps has the last word, so that spikes and beasts are in the same place for everybody
      let goal = stepAt(v.begin, now) + Math.round(this.slip); if (this.feed.last && this.feed.last.a === v.stop) { const d = this.feed.step(now) - goal; if (Math.abs(d) > 12) this.slip += Math.abs(d) > 90 ? d : d * Math.min(1, dt); goal = stepAt(v.begin, now) + Math.round(this.slip); }
      if (goal - this.t > 45 || goal < this.t - 45) this.t = goal; const p = this.pad!.now(); this.count(p); const i: Input = { x: this.menu ? 0 : p.x > 0.3 ? 1 : p.x < -0.3 ? -1 : 0, j: !!(p.b & 1), r: !!(p.b & 2), jn: this.jn, rn: this.rn };
      while (this.t < goal) { step(z, r, m.help ? aid(z, r, i, this.t, this.help) : i, this.t, WHO[m.who].trick, m.help, this.world); this.t++; }
      for (const e of this.feed.fresh.splice(0)) { if (e.k === 'gust' && e.r === m.rid) { if (!r.shield) r.slow = 150; r.shield = false; this.evs.push(e); hear(e); } else if (e.r !== m.rid && ['fin', 'gold', 'bossdown'].indexOf(e.k) >= 0) hear(e, true); }
      if (performance.now() - this.sentAt > (Math.abs(r.vx) + Math.abs(r.g) > 0.5 && !r.fin ? 1000 : 4000)) this.tell();
    }
    this.picture(v, m, r, dt);
  }
  /** a gamepad for the TV: your face and what Roll does in the air */
  private plain(v: View, m: PubPlayer) { const k = [m.who, m.pts, m.time, m.side, v.phase.k].join(); if (k === this.wasTop) return; this.wasTop = k; const h = hueOf(v, m), t = TRICKS[WHO[m.who].trick]; this.top.innerHTML = `<img alt="" src="${faceUrl(m.who, h)}"><b style="color:${h}">${esc(m.name)}</b><span class="wpts">${m.pts} points</span><p>${m.time ? `Home in ${m.time.toFixed(1)}s! Watch the rest on the TV` : `Watch the TV. ${t[0]}: ${t[1].charAt(0).toLowerCase() + t[1].slice(1)}`}</p>`; }
  private picture(v: View, m: PubPlayer, me: Runner, dt: number) {
    const w = innerWidth, h = innerHeight, land = w > h, H = land ? h : Math.round(h - Math.min(250, h * 0.36)), d = Math.min(2, devicePixelRatio || 1), cv = this.cv, cw = Math.round(w * d), ch = Math.round(H * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = H + 'px'; }
    const g = cv.getContext('2d')!, now = this.c!.now(), z = zones()[v.zone], rs = this.feed.at(z, now, false), all = v.players.filter(p => p.rid === m.rid || rs[p.rid]).map(p => ({ p, r: p.rid === m.rid ? me : rs[p.rid] })), rank = order(all), mine = rank.filter(o => o.r === me)[0]; g.setTransform(d, 0, 0, d, 0, 0); g.textBaseline = 'alphabetic';
    // home already: watch whoever is still running
    let on = mine; if (me.fin && this.t - me.fin > 120) { const o = rank.filter(q => !q.p.time && !q.r.fin)[0]; if (o) on = o; } for (const e of this.evs.splice(0)) this.eye.hear(e, z); this.eye.names = 15; this.eye.draw(g, v.zone, v, on.r, all, this.t, dt, 0, 0, w, H, land ? H / 900 : w / 930, d, m.rid);
    label(g, String(me.bells), 48, 36, 26, '#ffc84a', 'left', d); badge(g, m.who, hueOf(v, m), 8, 10, 34, d); label(g, `${me.gold} gold`, 48, 56, 15, '#fff6ea', 'left', d); if (all.length > 1) label(g, nth(rank.indexOf(mine) + 1), w - 70, 42, 30, rank.indexOf(mine) ? '#fff6ea' : '#ffc84a', 'right', d); track(g, v, all, 26, 80, w - 110, 24, d, m.rid);
    if (v.phase.k === 'intro') { const t = (v.begin - now) / 1000, n = Math.ceil(t); if (n > 3) { words(g, NAMES[v.zone], w / 2, H * 0.36, Math.min(44, w * 0.1), '#ffc84a', 'center', w - 20); words(g, WHAT[z.id], w / 2, H * 0.36 + 30, 17, '#fff6ea', 'center', w - 20, `800 17px ${TEXT}`); } else if (n > 0) words(g, String(n), w / 2, H * 0.55, 110, ['#8df07f', '#ffc84a', '#ff7a6b'][n - 1]); return; }
    if (now - v.begin < 900) words(g, 'GO!', w / 2, H * 0.5, 90, '#8df07f'); const left = this.feed.last ? this.feed.last.l : 99; if (v.ending || left <= 30) label(g, `${left} seconds left`, w / 2, 122, 20, left <= 10 ? '#ff8f7a' : '#fff6ea', 'center', d); if (me.fin) label(g, on === mine ? 'Home!' : `Watching ${on.p.name}`, w / 2, H * 0.27, on === mine ? 44 : 24, '#8df07f', 'center', d); else this.eye.shout(g, w / 2, H * 0.3, 28, w - 24);
  }
}
