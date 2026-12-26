// Gingerbread Getaway on the TV: the question on top, the snowy trail below. Draws only from the view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { FACES, HOME, T, type PubPlayer, type Runner, type View } from './engine';
import { SCENE, COLOURS, backdrop, chaser, house, runner, head, mug, tin, cane } from './scene';
import { sounds, tune, tick, BEAT, air } from './sound';

const C = { ink: '#3a1a08', dough: '#8a4a1c', crust: '#5d2c0e', ice: '#fffaf0', cream: '#ffe9c7', night: '#1a2145', gold: '#ffd047', red: '#d42f45', good: '#1f8f4d' };
const DISP = "Chango, Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), money = (n: number) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-GB');
/** where a step is on the trail */
const X = (n: number) => 330 + n * 168;
const LETTER = ['A', 'B', 'C'];

export class GetawayTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; held: View | null = null; crumbs: { x: number; y: number; vx: number; vy: number; r: number; c: string }[] = []; once = new Set<string>(); ticked = ''; pan = { x: 0, w: 110, c: 0 };
  /** on a phone with no TV: the trail and the chaser. The question is on the phone */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (k === 'rush' && me.busy) return [0, 590, W, 480];
    if (['relay', 'hunt', 'push', 'pushed'].includes(k)) return [0, 290, W, 770];
    return ['ask', 'show'].includes(k) ? [0, 360, W, 700] : [0, 40, W, 1030];
  }
  draw(g: G2, v: View, i: TvInfo) {
    const now = i.now;
    // the view before the answers were settled is kept, so that everyone can be seen to move
    if (this.before !== v) { const was = this.before; if (was) { sounds(v, was, ''); if (v.phase.k === 'show' && was.phase.k !== 'show') this.held = was; if (v.phase.k !== 'show') this.held = null; } this.before = v; }
    const ph = v.phase; g.drawImage(backdrop(['finalintro', 'swap', 'relay', 'hunt', 'push', 'pushed'].includes(ph.k)), 0, 0, W, H); const t = 'at' in ph ? now - ph.at : 0; this.clockTicks(v, now);
    switch (ph.k) {
      case 'lobby': this.lobby(g, v, i); break;
      case 'intro': this.meet(g, v, t, now); break;
      case 'rush': case 'rushed': this.rush(g, v, t, now); break;
      case 'deal': case 'offer': case 'ready': case 'ran': this.trail(g, v, now); this.banner(g, v, t, now); break;
      case 'ask': case 'show': this.trail(g, v, now); this.question(g, v, now); break;
      case 'finalintro': case 'swap': this.dash(g, v, now, i.dt); this.interval(g, v, t); break;
      case 'relay': case 'hunt': case 'push': case 'pushed': this.dash(g, v, now, i.dt); this.question(g, v, now); break;
      case 'over': this.over(g, v, t, now); break;
    }
    this.bits(g, i.dt);
  }
  clockTicks(v: View, now: number) {
    const k = v.phase.k; if (!('at' in v.phase)) return; const left = Math.ceil((v.until - now) / 1000), n = ['rush', 'relay', 'hunt'].includes(k) ? 10 : ['ask', 'offer', 'push'].includes(k) ? 5 : 0, key = k + v.phase.at + '/' + left;
    if (left > 0 && left <= n && this.ticked !== key) { this.ticked = key; tick(left); }
  }
  p(v: View, r: string) { return v.players.find(q => q.rid === r) as PubPlayer; }
  c(v: View, r: string) { return COLOURS[this.p(v, r).icon % COLOURS.length]; }
  face(v: View) { return FACES[v.chaser.face]; }
  burst(x: number, y: number, c: string[], n = 26, p = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = (120 + Math.random() * 420) * p; this.crumbs.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 220, r: 4 + Math.random() * 9, c: c[i % c.length] }); } }
  bits(g: G2, dt: number) { this.crumbs = this.crumbs.filter(b => b.y < H + 30); for (const b of this.crumbs) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } }
  first(k: string, f: () => void) { if (this.once.has(k)) return; if (this.once.size > 300) this.once.clear(); this.once.add(k); f(); }

  // ---------- pieces ----------
  /** an iced biscuit to write on */
  slab(g: G2, x: number, y: number, w: number, h: number, fill = C.ice, edge = C.dough) { g.fillStyle = 'rgba(28,30,80,.3)'; rr(g, x, y + 8, w, h, 24); g.fill(); g.fillStyle = edge; rr(g, x, y, w, h, 24); g.fill(); g.fillStyle = fill; rr(g, x + 8, y + 8, w - 16, h - 16, 17); g.fill(); }
  sign(g: G2, t: string, x: number, y: number, w: number, max: number, c = C.gold, min = 34) { g.textAlign = 'center'; const s = fit(g, t, w, max, min); g.lineJoin = 'round'; g.strokeStyle = C.crust; g.lineWidth = s * 0.2; g.strokeText(t, x, y, w); g.fillStyle = c; g.fillText(t, x, y, w); g.lineJoin = 'miter'; }
  bubble(g: G2, t: string, x: number, y: number, w: number, size = 34) {
    g.font = `800 ${size}px ${TEXT}`; const lines = Math.min(3, Math.ceil(g.measureText(t).width / (w - 60) + 0.15)), tw = lines > 1 ? w : g.measureText(t).width + 60, h = lines * size * 1.2 + 34;
    g.fillStyle = C.ice; rr(g, x, y - h, tw, h, 26); g.fill(); g.beginPath(); g.moveTo(x + 40, y - 6); g.lineTo(x + 26, y + 30); g.lineTo(x + 84, y - 6); g.fill(); g.fillStyle = C.ink; g.textAlign = 'left'; wrap(g, t, x + 30, y - h + 22 + size * 0.85, tw - 56, size * 1.2, 3);
  }
  timer(g: G2, left: number, of: number, x: number, y: number, r: number) {
    const low = left <= 10000 && left > 0; g.fillStyle = C.crust; g.beginPath(); g.arc(x, y, r + 10, 0, 7); g.fill(); g.fillStyle = C.ice; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = low ? C.red : C.good; g.lineWidth = r * 0.2; g.beginPath(); g.arc(x, y, r * 0.84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0, left / of))); g.stroke();
    g.fillStyle = low ? C.red : C.ink; g.textAlign = 'center'; const n = Math.max(0, Math.ceil(left / 1000)); g.font = `${r * (n > 99 ? 0.6 : 0.78)}px ${DISP}`; g.fillText(String(n), x, y + r * 0.27);
  }

  // ---------- questions ----------
  question(g: G2, v: View, now: number) {
    const a = v.ask, ph = v.phase; if (!a || !('at' in ph)) return; const f = v.fin, t = now - ph.at, show = ph.k === 'show', open = a.ok >= 0 && (!show || t > BEAT.right), fast = ph.k !== 'ask' && !show;
    this.slab(g, 40, 24, fast ? 1840 : 1640, 160); g.fillStyle = C.ink; g.textAlign = 'center'; const w = fast ? 1760 : 1560, s = fit(g, a.q, w, 60, 40, TEXT, '900 '); wrap(g, a.q, fast ? MID : 860, g.measureText(a.q).width > w ? 90 : 104 + s * 0.35, w, 52, 2);
    if (!fast) { if (show) { g.save(); mug(g, v.chaser.face, this.face(v).colour, 1786, 104, 74); g.restore(); } else this.timer(g, a.until - now, Math.max(8000, a.until - a.at), 1786, 104, 70); }
    a.opts.forEach((o, i) => {
      const x = 40 + i * 620, out = (ph.k === 'push' || ph.k === 'pushed') && f!.passed === i, good = open && i === a.ok, bad = open && !good, miss = fast && open && !!f && ((f.res && f.res.pick === i && !f.res.ok) || (ph.k === 'pushed' && f.push === i && !good));
      g.globalAlpha = out || (bad && !miss) ? 0.5 : 1; this.slab(g, x, 200, 600, 106, good ? C.good : miss ? C.red : C.cream); g.fillStyle = good || miss ? C.ice : C.dough; g.textAlign = 'left'; g.font = `44px ${DISP}`; g.fillText(LETTER[i], x + 32, 268); g.fillStyle = good || miss ? C.ice : C.ink; const z = fit(g, o, 470, 46, 26, TEXT, '900 '); g.fillText(o, x + 100, 253 + z * 0.35, 470);
      if (out) { g.strokeStyle = C.red; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 24, 253); g.lineTo(x + 576, 253); g.stroke(); } g.globalAlpha = 1;
      // who said what
      if (show || ph.k === 'pushed') { const l = Object.keys(a.picks).filter(r => a.picks[r] === i && (r !== '*' ? v.runners.some(q => q.rid === r) : t > BEAT.chaser)); l.sort((p, q) => (p === '*' ? 1 : q === '*' ? -1 : 0)).forEach((r, k) => { const px = x + 300 + (k - (l.length - 1) / 2) * 70; if (r === '*') mug(g, v.chaser.face, this.face(v).colour, px, 322, 38); else head(g, this.p(v, r).icon, this.c(v, r), px, 322, 30); }); }
    });
  }

  // ---------- the trail: eight steps to the door ----------
  trail(g: G2, v: View, now: number) {
    const ph = v.phase as { k: string; at: number }, t = now - ph.at, show = ph.k === 'show', old = show && this.held && this.held.runners.length ? this.held : null, F = this.face(v);
    const list = v.runners.filter(r => v.group.includes(r.rid)), n = Math.max(1, list.length), top = 432, lane = Math.min(150, 520 / n), y0 = top + (540 - lane * n) / 2, cp = old ? old.chaser.pos + (v.chaser.pos - old.chaser.pos) * ease((t - BEAT.chaser) / 700) : v.chaser.pos;
    // the snow the chaser has already covered
    { const e = X(cp) + 30, q = g.createLinearGradient(0, 0, e, 0); q.addColorStop(0, 'rgba(60,40,110,.42)'); q.addColorStop(0.75, 'rgba(60,40,110,.25)'); q.addColorStop(1, 'rgba(60,40,110,0)'); g.fillStyle = q; for (let i = 0; i < 12; i++) { g.globalAlpha = (i + 1) / 13; g.fillRect(0, 444 + i * 6, e, 6); } g.globalAlpha = 1; g.fillRect(0, 516, e, H - 516); } house(g, 1784, 890, 1.15);
    for (let k = 1; k < HOME; k++) for (let l = 0; l < n; l++) { const y = y0 + lane * (l + 1) - 8; g.fillStyle = k <= Math.round(cp) ? 'rgba(212,47,69,.45)' : 'rgba(120,125,200,.5)'; g.beginPath(); g.ellipse(X(k), y, 58, Math.min(15, lane * 0.13), 0, 0, 7); g.fill(); }
    list.forEach((r, l) => this.onTrail(g, v, r, old ? old.runners.find(q => q.rid === r.rid)! : r, y0 + lane * (l + 1) - 8, Math.min(138, lane * 0.98), now, t));
    const moving = show && t > BEAT.chaser && t < BEAT.chaser + 700 && !!old && old.chaser.pos !== v.chaser.pos, ate = list.some(r => r.st === 'caught' && old && old.runners.some(o => o.rid === r.rid && o.st === 'run'));
    const cx = X(cp) - (cp > 0.5 ? 60 : 110), got = v.chaser.pos > (old || v).chaser.pos; chaser(g, v.chaser.face, cx, 985, 400, now, moving ? 1 : 0.12, show && t > BEAT.snap && ate ? 1 : 0);
    const mark = v.ask ? v.ask.at : 1, say = ph.k === 'ask' ? (v.ask!.locked.includes('*') ? 'Locked in. Tick tock!' : '') : show && t > BEAT.chaser ? (ate && t > BEAT.snap ? F.got : (got ? F.yes : F.no)[Math.floor(mark / 7) % 3]) : '';
    if (say) this.bubble(g, say, Math.max(30, cx - 40), 560, 420, 32);
    const inTin = v.runners.filter(r => r.st === 'caught' && !(show && t < BEAT.snap + 500 && v.group.includes(r.rid) && old && old.runners.some(o => o.rid === r.rid && o.st === 'run'))); if (inTin.length) tin(g, 1590, 1010, 150 + inTin.length * 16, inTin.map(r => ({ icon: this.p(v, r.rid).icon, c: this.c(v, r.rid) })));
    // with one runner, the rest of the team is watching
    if (v.runs > 1) { const rest = v.runners.filter(r => !v.group.includes(r.rid) && r.st !== 'caught'); rest.forEach((r, k) => { const x = 620 + k * 120; runner(g, this.p(v, r.rid).icon, this.c(v, r.rid), x, 470, 84, now + k * 300, r.st === 'home' ? 0.15 : 0); if (r.st === 'home') { g.fillStyle = C.good; g.textAlign = 'center'; g.font = `900 24px ${TEXT}`; g.fillText('home', x, 498); } }); }
  }
  onTrail(g: G2, v: View, r: Runner, o: Runner, y: number, h: number, now: number, t: number) {
    const ph = v.phase, p = this.p(v, r.rid), c = this.c(v, r.rid), show = ph.k === 'show', deal = ph.k === 'offer', out = o.st === 'caught' || o.st === 'home';
    if (deal && !r.pick) { // the three places to start, with what each is worth
      ([[2, r.high, 'Brave'], [3, r.base, 'As earned'], [4, r.low, 'Safe']] as [number, number, string][]).forEach(([k, m]) => { g.fillStyle = C.crust; rr(g, X(k) - 74, y - h * 0.62, 148, Math.min(56, h * 0.6), 16); g.fill(); g.fillStyle = m < 0 ? '#ff9d92' : C.gold; g.textAlign = 'center'; g.font = `${Math.min(30, h * 0.34)}px ${DISP}`; g.fillText(money(m), X(k), y - h * 0.62 + Math.min(56, h * 0.6) * 0.68, 136); });
      runner(g, p.icon, c, X(1), y, h, now, 0); this.name(g, p, c, X(5) - 40, y - h * 0.5, `is choosing${'.'.repeat(1 + (Math.floor(now / 400) % 3))}`, h); return;
    }
    if (ph.k === 'deal') { runner(g, p.icon, c, X(4), y, h, now, 0); this.name(g, p, c, X(4) + h * 0.45, y - h * 0.5, `${money(r.base)}`, h); return; }
    if (out || (r.st === 'caught' && !show)) { this.name(g, p, c, v.chaser.pos > 3 ? X(0) - 110 : X(5) - 60, y - h * 0.45, o.st === 'home' || r.st === 'home' ? `home with ${money(r.coins)}` : 'caught', h, true); return; }
    const f = show ? ease((t - BEAT.right) / 800) : 1, pos = o.pos + ((r.st === 'caught' && r.pos < o.pos ? o.pos : Math.max(r.pos, o.pos)) - o.pos) * f, moving = show && f > 0 && f < 1 && r.pos > o.pos, snap = show && r.st === 'caught' && t > BEAT.snap, x = X(pos);
    if (snap) { this.first('snap' + r.rid + (ph as { at: number }).at, () => this.burst(x, y - h * 0.5, ['#c9782f', '#8a4a1c', '#fff', c], 34)); if (t > BEAT.snap + 260) { this.name(g, p, c, x + h * 0.2, y - h * 0.5, 'into the tin!', h, true); return; } }
    if (show && r.st === 'home' && f >= 1) this.first('home' + r.rid + (ph as { at: number }).at, () => this.burst(X(HOME) - 20, y - h * 0.5, [C.gold, '#fff', c], 40, 1.2));
    const near = o.pos - v.chaser.pos <= 1; runner(g, p.icon, c, Math.min(x, X(HOME) + 20), y, h, now, moving ? 1 : ph.k === 'ready' ? 0.5 : near ? 0.3 : 0.1, show && t > BEAT.right && r.pos === o.pos);
    const locked = !!v.ask && ph.k === 'ask' && v.ask.locked.includes(r.rid); this.name(g, p, c, x + h * 0.42, y - h * 0.5, locked ? '✓' : money(r.coins), h);
  }
  name(g: G2, p: PubPlayer, c: string, x: number, y: number, note: string, h: number, faint = false) {
    const s = Math.min(27, Math.max(20, h * 0.27)); g.font = `900 ${s}px ${TEXT}`; const a = g.measureText(p.name).width, b = g.measureText(note).width, w = a + b + s * 2, right = x + w > 1610 && x > 1300 ? x - w - h * 1 : x; g.globalAlpha = faint ? 0.75 : 1;
    g.fillStyle = C.crust; rr(g, right, y - s * 0.95, w, s * 1.9, s * 0.95); g.fill(); g.fillStyle = c; g.textAlign = 'left'; g.fillText(p.name, right + s * 0.7, y + s * 0.35); g.fillStyle = C.ice; g.fillText(note, right + s * 1.2 + a, y + s * 0.35); g.globalAlpha = 1;
  }
  banner(g: G2, v: View, t: number, now: number) {
    const k = v.phase.k, F = this.face(v), who = v.runs > 1 && v.group.length ? this.p(v, v.group[0]).name : ''; let big = '', small = '';
    if (k === 'deal') { big = who ? `${who} is next to run` : 'Time to run'; small = `${F.name} is deciding what to offer`; }
    if (k === 'offer') { big = who ? `${who}, how brave are you?` : 'How brave are you?'; small = 'More coins if you start close to the chaser. Pick on your phone.'; }
    if (k === 'ready') { big = String(Math.max(1, 3 - Math.floor(t / (T.ready / 3)))); small = 'Get to the house before you get caught'; }
    if (k === 'ran') { const l = v.runners.filter(r => v.group.includes(r.rid)), home = l.filter(r => r.st === 'home'), sum = home.reduce((n, r) => n + r.coins, 0); big = who ? (home.length ? `${who} is home!` : `${who} is in the tin`) : home.length === l.length ? 'Everybody got home!' : home.length ? `${home.length} of ${l.length} got home` : 'Not one of you got home'; small = home.length ? `${money(sum)} coins ${sum < 0 ? 'lost' : 'saved'}` : `${F.name} is feeling rather full`; }
    { const o = k === 'offer'; this.sign(g, big, o ? 860 : MID, 150, o ? 1560 : 1700, 104); } g.textAlign = 'center'; this.pill(g, small, MID, 240, 1500); if (k === 'offer') this.timer(g, v.until - now, T.offer, 1786, 120, 62);
    if (k === 'deal') this.bubble(g, 'Now, what would tempt a biscuit?', 60, 560, 460, 34);
  }
  pill(g: G2, t: string, x: number, y: number, w: number) { g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; const tw = Math.min(w, g.measureText(t).width + 60); g.fillStyle = C.night; rr(g, x - tw / 2, y - 34, tw, 64, 32); g.fill(); g.fillStyle = C.ice; g.fillText(t, x, y + 11, w - 40); }

  // ---------- the last dash ----------
  dash(g: G2, v: View, now: number, dt: number) {
    const f = v.fin!, ph = v.phase as { k: string; at: number }, hunting = ['swap', 'hunt', 'push', 'pushed'].includes(ph.k), gap = f.goal - f.pos, F = this.face(v), y = 900;
    // the camera: with the runners while they run, then wide enough to see how close the chaser is
    const w = hunting ? Math.min(150, 1080 / Math.max(1, gap)) : 120, tx = hunting ? 1420 : 1180, k = Math.min(1, dt * 5); this.pan.w += (w - this.pan.w) * k; if (Math.abs(this.pan.x - f.goal) > 6) this.pan.x = f.goal; this.pan.x += (f.goal - this.pan.x) * k; if (Math.abs(this.pan.c - f.pos) > 6 || !hunting) this.pan.c = f.pos; this.pan.c += (f.pos - this.pan.c) * k;
    const at = (n: number) => tx + (n - this.pan.x) * this.pan.w, lo = Math.floor(this.pan.x - tx / this.pan.w) - 1, hi = Math.ceil(this.pan.x + (W - tx) / this.pan.w);
    for (let n = Math.max(0, lo); n <= hi; n++) { const x = at(n), won = n <= f.goal, eaten = hunting && n <= f.pos; g.fillStyle = eaten ? 'rgba(212,47,69,.55)' : won ? 'rgba(255,200,70,.75)' : 'rgba(120,125,200,.4)'; g.beginPath(); g.ellipse(x, y + 6, Math.min(50, this.pan.w * 0.4), 13, 0, 0, 7); g.fill(); if (n % 5 === 0) { cane(g, x, y - 26, 84); g.fillStyle = C.crust; g.textAlign = 'center'; g.font = `26px ${DISP}`; g.fillText(String(n), x, y + 50); } }
    const live = ph.k === 'relay' || ph.k === 'hunt', carry = v.runners.filter(r => f.crumbs || r.st === 'home'), hold = carry.findIndex(r => r.rid === f.holder), order = carry.map((_, i) => carry[(i + Math.max(0, hold)) % carry.length]);
    order.slice().reverse().forEach((r, j) => { const i = order.length - 1 - j, p = this.p(v, r.rid), big = i === 0 && ph.k === 'relay', x = at(this.pan.x) + (big ? 34 : 20 - i * (hunting ? 26 : 58)), h = big ? 220 : 150, yy = y - (i % 2 ? 26 : 0); runner(g, p.icon, this.c(v, r.rid), x, yy, h, now + i * 90, live ? 0.8 : 0.1, ph.k === 'pushed' && !f.pushed); if (big) cane(g, x + 72, yy - 60, 110); });
    if (ph.k === 'relay') { const p = this.p(v, f.holder); if (p) { this.name(g, p, this.c(v, f.holder), at(this.pan.x) - 60, 640, f.res ? (f.res.ok ? 'yes!' : 'tripped!') : 'has the baton', 110); } }
    if (hunting) { const push = ph.k === 'pushed' && f.pushed; chaser(g, v.chaser.face, at(this.pan.c) - 80, y + 24, 380, now, ph.k === 'hunt' ? 1 : 0.1, gap <= 2 ? 1 : 0); if (push) this.first('push' + ph.at, () => this.burst(at(f.pos) + 20, 700, ['#fff', '#dff3ff', '#bfe4f5'], 40, 1.1)); }
    const jar = v.runners.filter(r => !carry.includes(r)); if (jar.length) tin(g, 170, 1010, 190 + jar.length * 14, jar.map(r => ({ icon: this.p(v, r.rid).icon, c: this.c(v, r.rid) })));
    if (ph.k === 'finalintro' || ph.k === 'swap') return;
    // the numbers that matter
    const left = live ? v.until - now : f.left; this.timer(g, left, T.final, 150, 450, 92); if (!live) this.pill(g, 'Clock stopped', 160, 592, 300);
    const l = ph.k === 'relay' ? `${f.goal} ${f.goal === 1 ? 'step' : 'steps'}` : gap > 0 ? `${gap} to go` : 'Caught!'; this.sign(g, l, MID, 440, 900, 92, hunting && gap <= 3 ? '#ff8d7f' : C.gold);
    if (ph.k === 'push') this.pill(g, `Everyone, push ${F.name} back! ${f.voted} of ${v.runners.length} in, ${Math.max(0, Math.ceil((v.until - now) / 1000))} seconds left`, MID, 520, 1300); else if (ph.k === 'pushed') this.pill(g, f.pushed ? (f.pos === 0 && f.hits ? 'Pushed back!' : 'Pushed back a step!') : 'No push this time', MID, 520, 900); else if (ph.k === 'hunt') this.pill(g, `${F.name} against the clock`, MID, 520, 900); else this.pill(g, 'Shout it out! The one with the baton answers', MID, 520, 1000);
  }
  interval(g: G2, v: View, t: number) {
    const f = v.fin!, F = this.face(v); g.globalAlpha = ease(t / 400);
    if (v.phase.k === 'finalintro') { this.sign(g, f.crumbs ? 'All in the tin?' : 'The last dash', MID, 170, 1700, 120); this.pill(g, f.crumbs ? `The lid is loose! Everyone runs, for ${money(f.pot)} coins` : `${money(f.pot)} coins to carry home, and ${f.start === 1 ? 'a head start of one step' : `a head start of ${f.start} steps`}`, MID, 270, 1700); this.pill(g, 'Two minutes. Take turns to answer, and everybody shout.', MID, 350, 1700); }
    else { this.sign(g, `${f.goal} steps`, MID, 170, 1700, 130); this.pill(g, `${F.name} has two minutes to catch you`, MID, 270, 1600); this.pill(g, 'Every slip stops the clock, and you can all push back', MID, 350, 1700); }
    g.globalAlpha = 1;
  }

  // ---------- the rush ----------
  meet(g: G2, v: View, t: number, now: number) {
    const F = this.face(v), a = ease((t - 600) / 1800); chaser(g, v.chaser.face, 560 - (1 - a) * 1000, 1000, 800, now, a < 1 ? 1 : 0.1, 0);
    v.runners.forEach((r, i) => { const p = this.p(v, r.rid), n = v.runners.length; runner(g, p.icon, this.c(v, r.rid), 1080 + (i - 0) * Math.min(150, 760 / n) + 40, 985 - (i % 2) * 34, 190, now + i * 200, a < 1 ? 0.1 : 0.35); });
    if (t > 2300) { this.sign(g, F.name, 1330, 190, 1060, 96, F.colour); this.pill(g, F.what, 1330, 280, 1000); if (t > 3200) this.bubble(g, F.hi, 900, 520, 760, 44); g.globalAlpha = ease((t - 4200) / 500); this.pill(g, v.chaser.rid ? `${v.chaser.name} is the chaser. Everyone else, run!` : 'Played by the computer. Everyone, run!', 1330, 640, 1100); g.globalAlpha = 1; }
    else this.sign(g, 'Somebody is hungry…', 1200, 200, 1300, 90);
  }
  rush(g: G2, v: View, t: number, now: number) {
    const done = v.phase.k === 'rushed', n = v.runners.length, w = Math.min(250, 1500 / n), x0 = 1130 - (w * n) / 2; this.sign(g, done ? 'Pockets full!' : 'Fill your pockets!', MID, 130, 1300, 96); this.pill(g, done ? 'Now you have to get it home' : 'Everyone at once, on your phone. 1,000 coins for each right answer', MID, 220, 1700);
    if (!done) this.timer(g, v.until - now, T.rush, 1786, 118, 78);
    v.runners.forEach((r, i) => {
      const p = this.p(v, r.rid), hits = v.rush[r.rid] || 0, x = x0 + w * (i + 0.5), base = 900, step = Math.min(24, 380 / Math.max(16, hits)); runner(g, p.icon, this.c(v, r.rid), x - w * 0.16, base, Math.min(180, w * 0.9), now + i * 170, done ? 0.15 : 0.5);
      for (let k = 0; k < hits; k++) { const y = base - 6 - k * step; g.fillStyle = '#b9801a'; g.beginPath(); g.ellipse(x + w * 0.26, y + 5, w * 0.17, w * 0.055, 0, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.ellipse(x + w * 0.26, y, w * 0.17, w * 0.055, 0, 0, 7); g.fill(); }
      this.slab(g, x - w / 2 + 6, 912, w - 12, 90, C.ice, this.c(v, r.rid)); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 24px ${TEXT}`; g.fillText(p.name, x, 948, w - 40); g.font = `30px ${DISP}`; g.fillText(money(hits * 1000), x, 983, w - 36);
    });
    chaser(g, v.chaser.face, 190, 1000, 380, now, 0.1); this.bubble(g, done ? 'My, what heavy pockets.' : v.chaser.rid ? 'I am sharpening my nose.' : 'Take your time. I can wait.', 60, 580, 330, 30);
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, now = i.now; this.sign(g, 'Gingerbread', 620, 170, 1140, 124); this.sign(g, 'Getaway', 620, 306, 1140, 124);
    this.pill(g, v.settings.chaser === 'player' ? 'One of you is the chaser. The rest had better run.' : 'All of you against the computer.', 620, 400, 1140);
    v.players.forEach((p, k) => { const x = 175 + (k % 4) * 296, y = k < 4 ? 690 : 940, c = COLOURS[p.icon % 8]; runner(g, p.icon, c, x, y, 178, now + k * 260, 0.18); g.font = `900 28px ${TEXT}`; const t = p.name, w = Math.min(270, g.measureText(t).width + 40); g.fillStyle = C.crust; rr(g, x - w / 2, y + 8, w, 44, 22); g.fill(); g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, x, y + 39, 240); if (p.keen && v.settings.chaser === 'player') this.pillSmall(g, 'wants to chase', x, y - 196); else if (p.easy) this.pillSmall(g, 'little helper', x, y - 196); });
    if (!v.players.length) this.pill(g, 'Nobody here yet. Scan the code to join.', 620, 640, 1100);
    this.slab(g, P, 24, PW, 1000);
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), P + 32, 52, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dough; g.font = `900 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.red; g.font = `84px ${DISP}`; g.fillText(i.code, P + 318, 196, 310); g.fillStyle = C.dough; g.font = `800 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 248, 310); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 322, 288); }
    else { g.textAlign = 'center'; g.fillStyle = C.dough; g.font = `900 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 190); }
  }
  pillSmall(g: G2, t: string, x: number, y: number) { g.font = `900 22px ${TEXT}`; const w = g.measureText(t).width + 28; g.fillStyle = C.red; rr(g, x - w / 2, y - 17, w, 34, 17); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, x, y + 8); }
  over(g: G2, v: View, t: number, now: number) {
    const f = v.fin!, won = (v.phase as { won: boolean }).won, F = this.face(v), win = v.runners.filter(r => f.crumbs || r.st === 'home'), name = v.chaser.rid ? v.chaser.name : F.name;
    if (won) {
      house(g, 1560, 930, 1.75); win.forEach((r, i) => runner(g, this.p(v, r.rid).icon, this.c(v, r.rid), 1290 - i * 118, 950 - (i % 2) * 26, 210, now + i * 120, 0.55)); if (win.length < 5) chaser(g, v.chaser.face, 690, 985, 300, now, 0.05);
      this.sign(g, 'You got away!', MID, 150, 1700, 130); this.pill(g, `${money(f.pot)} coins, shared by ${win.length === 1 ? this.p(v, win[0].rid).name : `the ${win.length} who made it`}`, MID, 250, 1700); for (let k = 0; k < 12; k++) if (t > 400 + k * 700) this.first('fw' + (v.phase as { at: number }).at + k, () => this.burst(250 + Math.random() * 1400, 200 + Math.random() * 240, [C.gold, '#fff', COLOURS[k % 8]], 34));
    } else {
      chaser(g, v.chaser.face, 1420, 990, 720, now, 0.12, 1); tin(g, 1010, 930, 460, v.runners.map(r => ({ icon: this.p(v, r.rid).icon, c: this.c(v, r.rid) }))); this.sign(g, `${F.name} got you!`, MID, 150, 1700, 120, F.colour); this.pill(g, v.chaser.rid ? `${name} caught you with ${money(f.pot)} coins in your pockets` : `Caught, with ${money(f.pot)} coins in your pockets`, MID, 250, 1700);
    }
    // who knew their stuff
    const l = v.players.slice().sort((a, b) => b.right - a.right), h = 62; this.slab(g, 40, 330, 520, 76 + l.length * h); g.textAlign = 'left'; g.fillStyle = C.dough; g.font = `900 28px ${TEXT}`; g.fillText('Right answers', 72, 382);
    l.forEach((p, i) => { const y = 432 + i * h; if (p.rid === v.chaser.rid) mug(g, v.chaser.face, F.colour, 96, y, 26); else head(g, p.icon, COLOURS[p.icon % 8], 96, y, 26); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `900 30px ${TEXT}`; g.fillText(p.name, 140, y + 11, 300); g.textAlign = 'right'; g.font = `32px ${DISP}`; g.fillText(String(p.right), 524, y + 12); });
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, face = DISP, weight = '') { let s = max; g.font = `${weight}${s}px ${face}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${weight}${s}px ${face}`; return s; }
