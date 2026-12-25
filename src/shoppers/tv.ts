// Window Shoppers on the TV: a shop window with the prizes in it, and the players on the snowy pavement underneath.
// Draws only from the view everyone may see. Results are in the view as soon as a reveal starts, so nothing is shown before its beat.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { ABOUT, ICONS, POTS, COLS, ROWS, RUNGS, WHEEL, wheelSum, type PubItem, type PubPlayer, type View } from './engine';
import { money, photoUrl, pounds } from './items';
import { sounds, tune, tock, pop, rung, fall, flip, till, good, landAt } from './sound';
import { SCENE, C, backdrop, tag, present } from './scene';

export const COLOURS = ['#ff8a7a', '#7cb8ff', '#ffd166', '#ff9ecb', '#a5e075', '#c9adff', '#ffb067', '#83e2d6'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? COLOURS[v.players.indexOf(p) % 8] : p.side === 'A' ? COLOURS[0] : p.side === 'B' ? COLOURS[1] : C.dim);
const DISP = "'Berkshire Swash', Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), clamp = (x: number) => Math.max(0, Math.min(1, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pence = (n: number) => (n === 100 ? '£1' : n + 'p');
interface Bit { x: number; y: number; vx: number; vy: number; r: number; s: number; c: string; life: number }

export class ShoppersTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; fired = new Set<string>(); bits: Bit[] = []; at = 0;
  flakes = Array.from({ length: 60 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + (i % 5) * 0.8, w: Math.random() * 7 }));
  /** run something once for this moment of the game */
  once(key: string, f: () => void) { key = this.at + '/' + key; if (this.fired.has(key)) return; if (this.fired.size > 900) this.fired.clear(); this.fired.add(key); f(); }
  burst(x: number, y: number, n: number, power = 1) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = (160 + Math.random() * 420) * power; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 240 * power, r: a, s: 9 + Math.random() * 12, c: COLOURS[i % 8], life: 1.5 + Math.random() }); } if (this.bits.length > 220) this.bits.splice(0, this.bits.length - 220); }

  /** confetti from both sides of something, so that it isn't hidden */
  sides(x: number, y: number, w: number, n: number) { this.burst(x - w, y, n / 2, 1.1); this.burst(x + w, y, n / 2, 1.1); }

  /** on a phone with no TV: the shop window, and the pavement too when it has everyone's bids on it */
  frame(v: View, me: Watcher): Rect | null {
    if (me.busy) return null; const k = v.phase.k;
    return ['bids', 'show', 'drop', 'wheelshow', 'fshow', 'over', 'score', 'respin'].includes(k) ? [0, 40, W, 980] : [150, 80, 1620, 740];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; }
    const ph = v.phase, now = i.now; this.at = 'at' in ph ? ph.at : 0; const t = 'at' in ph ? now - ph.at : 0;
    g.drawImage(backdrop(), 0, 0, W, H); this.snow(g, now, i.dt);
    if (ph.k === 'lobby') this.lobby(g, v, i);
    else if (ph.k === 'over') this.over(g, v, t);
    else { this.window(g, v, now, t); this.pavement(g, v, now, t); }
    for (const b of this.bits = this.bits.filter(b => (b.life -= i.dt) > 0)) { b.vy += 760 * i.dt; b.x += b.vx * i.dt; b.y += b.vy * i.dt; b.r += 5 * i.dt; g.save(); g.globalAlpha = Math.min(1, b.life * 2); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5); g.restore(); }
    const left = Math.ceil((v.until - now) / 1000); if (['bid', 'play', 'aim', 'stick', 'win1', 'fbid'].includes(ph.k) && left > 0 && left <= 5) this.once('tick' + left, () => tock(left < 3));
  }
  snow(g: G2, t: number, dt: number) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); for (const f of this.flakes) { if (!calm) { f.y += (24 + f.r * 15) * dt; f.x += Math.sin(t / 1500 + f.w) * 14 * dt; if (f.y > H + 8) { f.y = 812; f.x = Math.random() * W; } } if (f.y > 812) { g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); } } g.fill(); }

  window(g: G2, v: View, now: number, t: number) {
    const ph = v.phase, r = v.round;
    switch (ph.k) {
      case 'intro': this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Welcome to the window', 'Real things, real UK prices. Get close, but never go over.', t); break;
      case 'bid': case 'bids': this.bidding(g, v, now, t); break;
      case 'doors': this.doors(g, v, now, t); break;
      case 'gintro': { const a = ABOUT[r!.game as keyof typeof ABOUT]; this.title(g, a.name, `${this.name(v, r!.picker)} plays for double`, a.line, t, a.icon); break; }
      case 'play': case 'show': if (r!.game === 'ladder') this.ladder(g, v, now, t); else if (r!.game === 'hilo') this.hilo(g, v, now, t); else if (r!.game === 'line') this.line(g, v, now, t); else if (r!.game === 'snow') this.tags(g, v, now, t); else this.stock(g, v, now, t); break;
      case 'aim': case 'drop': this.pegs(g, v, now, t); break;
      case 'score': this.scores(g, v, t); break;
      case 'wheelintro': this.title(g, 'The big wheel', 'Everybody spins', 'As near £1 as you can. One spin or two, but over £1 and you are out. The best spin earns a secret tip.', t, '🎡'); break;
      case 'spin': case 'stick': case 'respin': case 'wheelshow': this.wheel(g, v, now, t); break;
      case 'finalintro': this.title(g, 'The grand windows', 'Last of all', 'Three prizes, one price for the lot. Bid on the first window, or pass and take the second, sight unseen.', t, '🎁'); break;
      case 'win1': case 'win2': case 'fbid': case 'fshow': this.grand(g, v, now, t); break;
    }
  }
  name(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? p.name : ''; }
  title(g: G2, big: string, over: string, under: string, t: number, icon = '') {
    const a = ease(t / 500); g.globalAlpha = a; g.textAlign = 'center'; if (icon) emoji(g, icon, MID, 236, 130);
    const y = icon ? 380 : 300; g.fillStyle = C.gold; g.font = `800 42px ${TEXT}`; g.fillText(over, MID, y, 1500); g.fillStyle = C.cream; const s = fit(g, big, 1500, 130, 70); g.fillText(big, MID, y + s + 14 + (1 - a) * 30);
    g.font = `700 40px ${TEXT}`; wrap(g, under, MID, y + s + 96, 1240, 52, 3); g.globalAlpha = 1;
  }
  head(g: G2, left: string, right = '') { g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.textAlign = 'left'; g.fillText(left, 190, 186, 900); if (right) { g.textAlign = 'right'; g.fillStyle = C.cream; g.fillText(right, 1580, 186, 700); } }
  clock(g: G2, v: View, now: number, x = 1690, y = 200) {
    const left = Math.max(0, v.until - now), s = Math.ceil(left / 1000), low = s <= 5; g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 58, 0, 7); g.fill(); g.strokeStyle = low ? C.red : C.gold; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 58, 0, 7); g.stroke();
    g.fillStyle = low ? C.red : C.ink; g.textAlign = 'center'; g.font = `900 56px ${TEXT}`; g.fillText(String(s), x, y + 20);
  }
  /** something for sale, standing in the snow under its own spotlight */
  prop(g: G2, x: PubItem, cx: number, base: number, size: number, dy = 0) { const q = g.createRadialGradient(cx, base - size * 0.5, 0, cx, base - size * 0.5, size * 0.95); q.addColorStop(0, 'rgba(255,236,190,.6)'); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.fillRect(cx - size, base - size * 1.5, size * 2, size * 2); g.fillStyle = 'rgba(40,30,80,.24)'; g.beginPath(); g.ellipse(cx, base, size * 0.46, size * 0.07, 0, 0, 7); g.fill(); photo(g, x, cx, base - size * 0.55 + dy, size * 1.1); }
  label(g: G2, x: PubItem, cx: number, y: number, w: number, big = 34, colourful = C.ink, sub = '#4a3f6b') { g.textAlign = 'center'; g.fillStyle = colourful; fit(g, x.n, w, big, 21, TEXT, '900 '); g.fillText(x.n, cx, y, w); g.fillStyle = sub; g.font = `700 ${Math.round(big * 0.68)}px ${TEXT}`; wrap(g, x.d, cx, y + big * 0.88, w, big * 0.8, 2); }
  /** a price tag that turns over: k runs from 0 (blank) to 1 (the price) */
  price(g: G2, p: number | undefined, x: number, y: number, w: number, h: number, k: number, c = C.gold, tilt = 0, blank = '£ ?') {
    const sq = Math.max(0.04, Math.abs(k * 2 - 1)), open = k > 0.5 && p !== undefined; g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1, sq); tag(g, 0, 0, w, h, open ? c : C.cream); const s = open ? money(p!) : blank; g.fillStyle = C.ink; g.textAlign = 'center'; fit(g, s, w * 0.72, h * 0.62, 14, TEXT, '900 '); g.textBaseline = 'middle'; g.fillText(s, w * 0.05, h * 0.03, w * 0.74); g.textBaseline = 'alphabetic'; g.restore();
  }
  /** turn a tag at a moment, with its sound */
  turn(t: number, at: number, key: string) { if (t > at) this.once('turn' + key, () => { flip(); }); return ease((t - at) / 420); }

  // ---------- the bid ----------
  bidding(g: G2, v: View, now: number, t: number) {
    const r = v.round!, L = landAt(v), told = v.phase.k === 'bids', again = r.over && !('p' in r.item), k = told && !again ? this.turn(t, L, 'bid') : 0;
    this.head(g, `Round ${r.n + 1} of ${r.of}. ${r.cap ? 'Bid again' : 'Secret bids'}`); if (!told) this.clock(g, v, now);
    const a = told || r.cap ? 1 : ease(t / 700); this.prop(g, r.item, 490, 722, 420 * (0.7 + 0.3 * a), (1 - a) * -260);
    g.textAlign = 'center'; g.fillStyle = C.cream; const s = fit(g, r.item.n, 980, 92, 48); g.fillText(r.item.n, 1240, 330); g.font = `700 38px ${TEXT}`; g.fillStyle = '#ffe3b8'; wrap(g, r.item.d, 1240, 330 + s * 0.4 + 34, 960, 46, 2);
    this.price(g, r.item.p, 1240, 560, 470, 170, k, C.gold, -0.03); g.textAlign = 'center'; g.font = `800 36px ${TEXT}`; g.fillStyle = C.ink;
    if (!told) this.banner(g, r.cap ? `Everybody was too high. Go lower than ${money(r.cap)}` : 'Closest without going over', 1240, 700);
    else if (t > L && again) { this.once('again', () => this.burst(1240, 560, 6)); this.banner(g, "Everybody's too high! Bid again", 1240, 700, C.red, C.cream); }
    else if (t > L) {
      const w = r.winners.map(x => this.name(v, x)), exact = r.winners.some(x => r.got[x] >= 200); this.once('won', () => { this.sides(1240, 600, 330, exact ? 90 : 40); });
      this.banner(g, r.over ? `All over again! ${w.join(' and ')} ${w.length > 1 ? 'were' : 'was'} nearest` : w.length ? `${w.join(' and ')} ${w.length > 1 ? 'win' : 'wins'} it${exact ? ', spot on!' : '!'}` : 'Nobody bid!', 1240, 700, C.good, '#fff'); this.source(g, r.item);
    }
  }
  banner(g: G2, text: string, x: number, y: number, c = C.cream, ink = C.ink, size = 40) { g.font = `900 ${size}px ${TEXT}`; const w = Math.min(1500, g.measureText(text).width + 70); g.fillStyle = 'rgba(20,8,30,.28)'; rr(g, x - w / 2 + 4, y - size * 0.86 + 6, w, size * 1.7, 18); g.fill(); g.fillStyle = c; rr(g, x - w / 2, y - size * 0.86, w, size * 1.7, 18); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(text, x, y + size * 0.34, w - 40); }
  source(g: G2, x: PubItem) { if (!x.src) return; const c = x.p! % 100 ? `, counted as ${money(pounds(x.p!))}` : ''; g.textAlign = 'center'; g.fillStyle = '#ffe3b8'; g.font = `700 25px ${TEXT}`; g.fillText(`${x.src}${c}`, 1240, 444, 980); }
  doors(g: G2, v: View, now: number, t: number) {
    const r = v.round!, who = this.name(v, r.picker); g.textAlign = 'center'; g.fillStyle = C.cream; const h = `${who} picks the next game`; fit(g, h, 1250, 70, 40); g.fillText(h, MID, 226); g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText('Everyone plays it. The winner of the bid scores double.', MID, 282, 1300); this.clock(g, v, now);
    r.doors.forEach((d, i) => { const x = MID + (i ? 330 : -330), a = ease((t - i * 180) / 600), y = 340 + (1 - a) * 200; g.globalAlpha = a; g.fillStyle = 'rgba(20,8,30,.3)'; rr(g, x - 272, y + 8, 560, 356, 26); g.fill(); g.fillStyle = i ? '#2f6ab5' : C.red; rr(g, x - 280, y, 560, 356, 26); g.fill(); g.fillStyle = C.gold; g.fillRect(x - 280, y + 70, 560, 18); emoji(g, ABOUT[d].icon, x, y + 96, 130); g.fillStyle = '#fff'; g.textAlign = 'center'; fit(g, ABOUT[d].name, 500, 58, 40); g.fillText(ABOUT[d].name, x, y + 218); g.font = `700 27px ${TEXT}`; wrap(g, ABOUT[d].line, x, y + 260, 500, 33, 3); g.globalAlpha = 1; });
  }

  // ---------- Up the Ladder ----------
  ladder(g: G2, v: View, now: number, t: number) {
    const r = v.round!, show = v.phase.k === 'show', item = r.items[r.step], k = show ? this.turn(t, 700, 'l') : 0; this.head(g, `Up the Ladder. ${r.step + 1} of 3`); if (!show) this.clock(g, v, now, 700, 190);
    this.prop(g, item, 460, 500, 250); g.textAlign = 'center'; g.fillStyle = C.cream; fit(g, item.n, 600, 50, 30, TEXT, '900 '); g.fillText(item.n, 460, 542, 600);
    this.price(g, item.p, 460, 640, 300, 112, k); g.fillStyle = '#ffe3b8'; g.font = `700 32px ${TEXT}`; g.textAlign = 'center'; g.fillText(item.d, 460, 580, 600);
    const n = v.players.length, x0 = 860, sp = Math.min(124, 860 / n), top = 262, rh = 17.2, foot = top + RUNGS * rh, off = x0 + (860 - sp * n) / 2; g.fillStyle = C.gold; g.font = `800 28px ${TEXT}`; g.textAlign = 'center'; g.fillText('Every 10p out is a rung', 1290, 196);
    v.players.forEach((p, i) => {
      const l = r.ladder[p.rid], x = off + (i + 0.5) * sp, c = colour(v, p), was = l.pos - (show && !l.out ? l.add : 0), f = show && !l.out ? clamp((t - 1300) / 1900) : 1, pos = was + (l.pos - was) * f, gone = l.fell && (pos > RUNGS || l.out);
      g.strokeStyle = gone ? 'rgba(255,255,255,.22)' : '#e9c48a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 23, foot + 10); g.lineTo(x - 23, top - 8); g.moveTo(x + 23, foot + 10); g.lineTo(x + 23, top - 8); g.stroke(); g.lineWidth = 4; g.beginPath(); for (let q = 0; q <= RUNGS; q++) { const y = foot - q * rh; g.moveTo(x - 23, y); g.lineTo(x + 23, y); } g.stroke(); g.fillStyle = C.red; g.fillRect(x - 32, top - 12, 64, 7);
      let y = foot - Math.min(RUNGS, pos) * rh, turn = 0; if (show && !l.out && Math.floor(pos) > Math.floor(was) && f < 1 && i === Math.floor(t / 90) % n) this.once('r' + i + Math.floor(pos), () => rung(Math.floor(pos)));
      if (gone) { if (l.out) { y = foot + 14; turn = 1.6; } else { const hit = 1300 + (1900 * (RUNGS - was)) / Math.max(1, l.pos - was), q = clamp((t - hit) / 900); this.once('fall' + i, () => fall()); y = top - 20 + q * q * (foot - top + 34); turn = q * 7.9; if (q >= 1) this.once('thud' + i, () => this.burst(x, foot, 16, 0.7)); } }
      g.save(); g.translate(x, y - 12); g.rotate(turn); g.globalAlpha = gone && l.out ? 0.55 : 1; badge(g, p, c, 0, 0, Math.min(30, sp * 0.4)); g.restore();
      g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `900 27px ${TEXT}`; g.fillText(gone ? 'Down!' : String(Math.floor(pos)), x, foot + 52, sp - 6);
    });
  }
  // ---------- Higher, Lower ----------
  hilo(g: G2, v: View, now: number, t: number) {
    const r = v.round!, show = v.phase.k === 'show', item = r.items[0], k = show ? this.turn(t, 1200, 'h') : 0; this.head(g, 'Higher, Lower. Between £100 and £1,000'); this.prop(g, item, 490, 722, 420); g.textAlign = 'center'; g.fillStyle = C.cream; const s = fit(g, item.n, 960, 84, 46); g.fillText(item.n, 1240, 310); g.fillStyle = '#ffe3b8'; g.font = `700 36px ${TEXT}`; g.fillText(item.d, 1240, 310 + s * 0.4 + 32, 940);
    if (show) { this.price(g, item.p, 1240, 550, 470, 170, k, C.gold, -0.03); if (k > 0.5) { this.source(g, item); const l = v.players.filter(p => r.tries![p.rid].hit).sort((a, b) => r.tries![b.rid].left - r.tries![a.rid].left); this.banner(g, l.length ? `${l[0].name} was quickest` : 'Nobody hit it. Close ones still score', 1240, 700, l.length ? C.good : C.cream, l.length ? '#fff' : C.ink); if (l.length) this.once('q', () => { good(); this.sides(1240, 600, 330, 50); }); } return; }
    const all = v.until - ('at' in v.phase ? v.phase.at : 0), left = Math.max(0, v.until - now), f = clamp(left / all); g.lineWidth = 24; g.strokeStyle = 'rgba(20,8,30,.5)'; g.beginPath(); g.arc(1240, 560, 116, 0, 7); g.stroke(); g.strokeStyle = left < 6000 ? '#ff7a6a' : C.gold; g.beginPath(); g.arc(1240, 560, 116, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); g.stroke(); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `900 100px ${TEXT}`; g.fillText(String(Math.ceil(left / 1000)), 1240, 594); g.font = `800 34px ${TEXT}`; g.fillStyle = C.ink; g.fillText('Keep guessing on your phone!', 1240, 746);
  }
  // ---------- Line Them Up ----------
  line(g: G2, v: View, now: number, t: number) {
    const r = v.round!, show = v.phase.k === 'show'; this.head(g, 'Line Them Up. Cheapest first'); if (!show) this.clock(g, v, now);
    const right = show ? r.items.map((_, i) => i).sort((a, b) => r.items[a].p! - r.items[b].p!) : [], X = (i: number) => 360 + i * 400;
    r.items.forEach((x, i) => { const at = show ? right.indexOf(i) : i, m = show ? ease((t - 300) / 1100) : 1, cx = X(i) + (X(at) - X(i)) * (show ? m : 1), k = show ? this.turn(t, 1700 + at * 750, 'o' + at) : 0; this.prop(g, x, cx, 496, 220, show ? -Math.sin(m * Math.PI) * 60 : 0); this.price(g, x.p, cx, 541, 250, 92, k); this.label(g, x, cx, 642, 370, 34, C.cream, '#ffe3b8'); });
    if (show && t > landAt(v)) { const l = v.players.filter(p => this.places(v, p.rid) === 4); this.once('l', () => { if (l.length) { good(); this.sides(MID, 300, 700, 60); } }); this.head(g, 'Line Them Up', l.length ? `All four: ${l.map(p => p.name).join(', ')}` : 'Nobody got all four'); }
  }
  places(v: View, rid: string) { const r = v.round!, right = r.items.map((_, i) => i).sort((a, b) => r.items[a].p! - r.items[b].p!); return ((r.order || {})[rid] || []).filter((x, i) => x === right[i]).length; }
  // ---------- Snowball Drop ----------
  tags(g: G2, v: View, now: number, t: number) {
    const r = v.round!, show = v.phase.k === 'show'; this.head(g, show ? 'So the real prices are…' : 'Every tag is wrong. Is the real price higher or lower?'); if (!show) this.clock(g, v, now);
    r.items.forEach((x, i) => {
      const cx = 360 + i * 400, at = 900 + i * 900, k = show ? this.turn(t, at, 's' + i) : 0; this.prop(g, x, cx, 496, 220);
      if (show && k > 0.5) this.price(g, x.p, cx, 541, 250, 92, k); else { this.price(g, r.tags[i], cx, 541, 250, 92, show ? 1 - k * 2 * 0.5 : 1, '#ffb3a7', -0.05); g.strokeStyle = C.redDk; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 78, 559); g.lineTo(cx + 92, 523); g.stroke(); }
      if (show && k > 0.5) { const up = pounds(x.p!) > r.tags[i]; this.banner(g, up ? '▲ Higher' : '▼ Lower', cx, 236, up ? C.good : '#2f6ab5', '#fff', 32); } this.label(g, x, cx, 642, 370, 34, C.cream, '#ffe3b8');
    });
  }
  pegs(g: G2, v: View, now: number, t: number) {
    const r = v.round!, drop = v.phase.k === 'drop', x0 = 420, gap = 135, X = (c: number) => x0 + c * gap / 2, top = 300, rh = 41, base = top + ROWS * rh; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText(drop ? 'Look out below!' : 'Pick your spot on your phone. All your snowballs start there', MID, 186, 1250); if (!drop) this.clock(g, v, now);
    g.fillStyle = 'rgba(16,28,62,.72)'; rr(g, x0 - gap / 2 - 14, top - 74, gap * COLS + 28, base - top + 186, 22); g.fill();
    for (let c = 0; c < COLS; c++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `900 24px ${TEXT}`; g.fillText(String(c + 1), X(c * 2), top - 44); }
    g.fillStyle = C.cream; for (let q = 0; q < ROWS; q++) for (let c = q % 2 ? 1 : 0; c <= (COLS - 1) * 2; c += 2) { g.beginPath(); g.arc(X(c), top + q * rh + 14, 6, 0, 7); g.fill(); }
    POTS.forEach((n, c) => { const x = X(c * 2); g.fillStyle = n === 100 ? C.gold : n === 50 ? '#ff9a8c' : n === 30 ? '#9cc4ff' : C.cream; rr(g, x - gap / 2 + 5, base + 26, gap - 10, 70, 12); g.fill(); g.fillStyle = C.ink; g.font = `900 40px ${TEXT}`; g.fillText(String(n), x, base + 75); });
    if (!drop || !r.paths) return; const rest: Record<number, number> = {};
    v.players.forEach((p, i) => (r.paths![p.rid] || []).forEach((path, b) => {
      const s = (t - 200 - b * 950 - i * 105) / 300, end = ROWS, q = Math.min(end, s), cell = Math.floor(q); if (s < 0) return; const f = q - cell, a = path[cell], z = path[Math.min(end, cell + 1)], hop = cell < end ? Math.sin(f * Math.PI) * 12 : 0; let x = X(a + (z - a) * f), y = top - 14 + q * rh - hop;
      if (cell >= end) { const n = (rest[path[end]] = (rest[path[end]] || 0) + 1); this.once('pot' + i + '/' + b, () => { const v1 = POTS[path[end] / 2]; if (v1 === 100) { till(); this.burst(x, base, 24); } else pop(0, 300 + v1 * 5); }); x += ((n * 37) % 76) - 38; y = base + 12 - (n % 3) * 9; }
      else if (cell > 0) this.once(`p${i}/${b}/${cell}`, () => { if ((i + cell) % 3 === 0) pop(0, 900 + cell * 40); });
      g.fillStyle = colour(v, p); g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 12.5, 0, 7); g.fill(); emoji(g, ICONS[p.icon], x, y, 17);
    }));
  }
  // ---------- Fill the Stocking ----------
  stock(g: G2, v: View, now: number, t: number) {
    const r = v.round!, show = v.phase.k === 'show'; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText('Fill the Stocking', 330, 186); if (!show) this.clock(g, v, now, 1640, 176); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `800 40px ${TEXT}`; g.fillText('As near as you dare to', 960, 186); this.price(g, r.limit, 1330, 174, 230, 88, 1);
    r.items.forEach((x, i) => {
      const cx = 380 + (i % 4) * 386, y = 256 + Math.floor(i / 4) * 272, k = show ? this.turn(t, 600 + i * 800, 'k' + i) : 0; g.fillStyle = C.cream; rr(g, cx - 182, y, 364, 256, 20); g.fill(); g.fillStyle = '#e6c78f'; rr(g, cx - 182, y + 236, 364, 20, 10); g.fill(); photo(g, x, cx - 90, y + 76, 136); this.price(g, x.p, cx + 84, y + 78, 168, 72, k); this.label(g, x, cx, y + 178, 336, 32);
    });
    if (show && t > landAt(v)) { const l = v.players.map(p => ({ p, n: this.spent(v, p.rid, 8) })).filter(q => q.n <= r.limit && q.n > 0).sort((a, b) => b.n - a.n); this.once('s', () => { if (l.length) { good(); this.sides(MID, 516, 480, 50); } }); if (l.length) this.banner(g, `${l[0].p.name} got nearest: ${money(l[0].n)}`, MID, 516, C.good, '#fff'); else this.banner(g, 'Everybody overfilled it!', MID, 516, C.red, '#fff'); }
  }
  spent(v: View, rid: string, upTo: number) { const r = v.round!; return ((r.order || {})[rid] || []).reduce((n, i) => n + (i < upTo ? r.items[i].p || 0 : 0), 0); }

  // ---------- between games ----------
  scores(g: G2, v: View, t: number) {
    const r = v.round!; g.textAlign = 'center'; g.fillStyle = C.cream; g.font = `76px ${DISP}`; g.fillText(r.n + 1 < r.of ? `After round ${r.n + 1}` : 'With the wheel to come', MID, 220); let y = 262;
    if (v.sides.length) { v.sides.forEach((s, i) => { const x = MID + (i ? 300 : -300); g.fillStyle = COLOURS[i]; rr(g, x - 270, y, 540, 92, 20); g.fill(); g.fillStyle = C.ink; g.font = `900 46px ${TEXT}`; g.textAlign = 'left'; g.fillText(s.name, x - 244, y + 62, 330); g.textAlign = 'right'; g.fillText(String(s.score), x + 244, y + 62); }); y += 108; g.textAlign = 'center'; g.fillStyle = '#ffe3b8'; g.font = `700 25px ${TEXT}`; g.fillText("A side scores its players' average, so big sides have no head start", MID, y + 14); y += 34; }
    this.bars(g, v, y, 756, ease(t / 900));
  }
  bars(g: G2, v: View, y0: number, y1: number, f: number) {
    g.fillStyle = 'rgba(16,28,62,.8)'; rr(g, 250, y0 - 8, 1420, y1 - y0 + 16, 24); g.fill(); const l = v.players.slice().sort((a, b) => b.pts - a.pts), most = Math.max(1, l[0].pts), rh = Math.min(84, (y1 - y0) / l.length); l.forEach((p, i) => { const y = y0 + i * rh, h = rh - 8, m = y + h / 2, w = 40 + ((880 * p.pts) / most) * f; badge(g, p, colour(v, p), 330, m, h / 2); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 ${Math.min(36, h * 0.6)}px ${TEXT}`; g.fillText(p.name, 378, m + h * 0.2, 250); g.fillStyle = colour(v, p); rr(g, 650, y + 4, w, h - 8, Math.min(12, h / 3)); g.fill(); g.fillStyle = C.cream; g.font = `900 ${Math.min(40, h * 0.7)}px ${TEXT}`; g.fillText(String(Math.round(p.pts * f)), 664 + w, m + h * 0.24); });
  }

  // ---------- the wheel: a drum each, turning together ----------
  wheel(g: G2, v: View, now: number, t: number) {
    const w = v.wheel!, k = v.phase.k, n = v.players.length, gap = Math.min(210, 1620 / n), dw = gap - 22, top = 240, hh = 460, seg = 108, mid = top + hh / 2, spin = k === 'spin' || k === 'respin', f = spin ? clamp(t / 4100) : 1, q = 1 - Math.pow(1 - f, 3.2);
    g.textAlign = 'center'; g.fillStyle = C.cream; const h = k === 'spin' ? 'Round she goes' : k === 'stick' ? 'Stick or spin again?' : k === 'respin' ? 'The brave ones go again' : w.best.length ? `${w.best.map(r => this.name(v, r)).join(' and ')} ${w.best.length > 1 ? 'win' : 'wins'} the wheel!` : 'Everybody is over!'; fit(g, h, 1200, 62, 36); g.fillText(h, MID, 208); if (k === 'stick') this.clock(g, v, now, 1700, 186);
    v.players.forEach((p, i) => {
      const x = MID + (i - (n - 1) / 2) * gap - dw / 2, one = w.one[p.rid], two = w.two[p.rid], ia = WHEEL.indexOf(one), again = two !== undefined && k !== 'spin'; let pos = ia;
      if (k === 'spin') pos = ia - (1 - q) * (60 + i * 3); if (again) { const ib = WHEEL.indexOf(two) + 60; pos = k === 'respin' ? ia + (ib - ia) * q : ib; }
      const settled = k !== 'spin' && !(k === 'respin' && again) || f >= 1, sum = again ? wheelSum(w, p.rid) : one, bust = settled && sum > 100, best = k === 'wheelshow' && w.best.includes(p.rid);
      g.save(); rr(g, x, top, dw, hh, 18); g.fillStyle = C.ink; g.fill(); g.clip();
      for (let j = Math.floor(pos) - 3; j <= Math.floor(pos) + 4; j++) { const val = WHEEL[((j % 20) + 20) % 20], a = (j - pos) * 0.47; if (Math.abs(a) > 1.5) continue; const y = mid + Math.sin(a) * hh * 0.52, sh = seg * Math.cos(a); g.fillStyle = val === 100 ? C.gold : ((j % 2) + 2) % 2 ? '#c9283a' : '#f7e8c8'; g.fillRect(x, y - sh / 2, dw, sh - 3); g.save(); g.translate(x + dw / 2, y); g.scale(1, Math.max(0.05, Math.cos(a))); g.fillStyle = val === 100 || !(((j % 2) + 2) % 2) ? C.ink : '#fff'; g.font = `900 ${Math.min(60, dw * 0.34)}px ${TEXT}`; g.textAlign = 'center'; g.fillText(pence(val), 0, 20); g.restore(); }
      const s = g.createLinearGradient(0, top, 0, top + hh); s.addColorStop(0, 'rgba(15,5,30,.82)'); s.addColorStop(0.35, 'rgba(15,5,30,0)'); s.addColorStop(0.65, 'rgba(15,5,30,0)'); s.addColorStop(1, 'rgba(15,5,30,.82)'); g.fillStyle = s; g.fillRect(x, top, dw, hh); if (bust) { g.fillStyle = 'rgba(15,5,30,.55)'; g.fillRect(x, top, dw, hh); } g.restore();
      g.strokeStyle = best ? C.gold : colour(v, p); g.lineWidth = best ? 12 : 7; rr(g, x, top, dw, hh, 18); g.stroke(); g.fillStyle = C.gold; g.beginPath(); g.moveTo(x - 9, mid - 17); g.lineTo(x + 17, mid); g.lineTo(x - 9, mid + 17); g.fill();
      if (settled && f >= 1) { g.textAlign = 'center'; const label = bust ? 'Over!' : pence(sum); this.banner(g, label, x + dw / 2, 746, bust ? C.red : best ? C.gold : C.cream, bust ? '#fff' : C.ink, Math.min(38, dw * 0.24)); if (best) this.once('b' + i, () => this.burst(x + dw / 2, mid, 50, 1.1)); }
    });
  }
  // ---------- the grand windows ----------
  grand(g: G2, v: View, now: number, t: number) {
    const f = v.fin!, k = v.phase.k, two = f.windows.length > 1;
    if (k === 'fbid' && two) { // both in view while people bid
      this.head(g, 'One price for all three. Closest without going over', ''); this.clock(g, v, now, 1700, 180);
      f.windows.forEach((w, n) => { const cx = n ? 1380 : 540; g.fillStyle = 'rgba(255,244,220,.95)'; rr(g, cx - 380, 236, 760, 520, 24); g.fill(); g.fillStyle = C.redDk; g.textAlign = 'center'; fit(g, w.name, 700, 56, 36); g.fillText(w.name, cx, 304); w.items.forEach((x, i) => { const y = 326 + i * 116; photo(g, x, cx - 300, y + 54, 104); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `900 35px ${TEXT}`; g.fillText(x.n, cx - 230, y + 48, 580); g.fillStyle = '#4a3f6b'; g.font = `700 24px ${TEXT}`; wrap(g, x.d, cx - 230, y + 78, 590, 27, 2); }); const who = v.players.filter(p => f.on![p.rid] === n); who.forEach((p, i) => badge(g, p, colour(v, p), cx + (i - (who.length - 1) / 2) * 66, 714, 28)); }); return;
    }
    // one window at a time: on the night the first is priced, then the second
    const n = k === 'win2' ? 1 : k === 'fshow' && two && t > 6600 ? 1 : 0, w = f.windows[n], show = k === 'fshow', t0 = n ? 6600 : 0, tt = t - t0;
    g.textAlign = 'center'; g.fillStyle = C.cream; fit(g, w.name, 1200, 84, 50); g.fillText(w.name, MID, 226); if (k === 'win1' || k === 'fbid') this.clock(g, v, now, 1700, 190);
    w.items.forEach((x, i) => { const cx = 430 + i * 530, kk = show ? this.turn(t, t0 + 500 + i * 1000, 'g' + n + i) : 0; this.prop(g, x, cx, 496, 220, (1 - ease((t - i * 350) / 600)) * (show || k === 'fbid' ? 0 : -300)); this.price(g, x.p, cx, 534, 290, 96, kk); this.label(g, x, cx, 632, 480, 36, C.cream, '#ffe3b8'); });
    if (show && tt > 3500) { const l = f.best.filter(r => f.on![r] === n), any = v.players.some(p => f.on![p.rid] === n); this.once('t' + n, () => { till(); if (l.length) this.sides(MID, 700, 760, 70); }); this.banner(g, `Altogether ${money(pounds(w.total!))}`, MID, tt > 4300 ? 290 : 752, C.gold, C.ink, 42); if (tt > 4300) this.banner(g, l.length ? `${l.map(r => this.name(v, r)).join(' and ')} ${l.length > 1 ? 'are' : 'is'} closest${l.some(r => f.near[r]) ? ', and nearly spot on!' : '!'}` : any ? 'Too high, all of them!' : 'Nobody chose this one', MID, 752, l.length ? C.good : C.red, '#fff', 40); }
    else if (k === 'win1') this.banner(g, 'Bid on this window, or pass and take the next one?', MID, 752, C.cream, C.ink, 38); else if (k === 'win2') this.banner(g, 'This one is for everybody who passed', MID, 752, C.cream, C.ink, 38); else if (k === 'fbid') this.banner(g, 'One price for all three. Closest without going over', MID, 752, C.cream, C.ink, 38);
  }

  // ---------- the players, out in the snow ----------
  pavement(g: G2, v: View, now: number, t: number) {
    const list = v.solo ? v.players : v.players.slice().sort((a, b) => (a.side < b.side ? -1 : a.side > b.side ? 1 : 0)), n = list.length, gap = 14, w = Math.min(330, (1860 - gap * (n - 1)) / n), x0 = MID - (w * n + gap * (n - 1)) / 2;
    list.forEach((p, i) => {
      const x = x0 + i * (w + gap), y = 846, h = 176, c = colour(v, p), st = this.status(v, p, t), won = st.c === 'win', bad = st.c === 'bad'; g.globalAlpha = p.online ? 1 : 0.5; g.fillStyle = won ? C.gold : C.panel; rr(g, x, y, w, h, 20); g.fill(); g.fillStyle = c; rr(g, x, y, w, 62, 20); g.fill(); g.fillRect(x, y + 34, w, 28);
      badge(g, p, c, x + 36, y + 34, 29); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `900 30px ${TEXT}`; g.fillText(p.name, x + 74, y + 42, w - 86);
      const waiting = ['bid', 'play', 'aim', 'stick', 'win1', 'fbid'].includes(v.phase.k), done = v.done.includes(p.rid); g.textAlign = 'center'; g.fillStyle = won ? C.ink : bad ? '#ff9d92' : C.cream;
      const text = st.s || (!p.online ? 'Away' : waiting ? (done ? '✓' : '.'.repeat(1 + (Math.floor(now / 400 + i) % 3))) : ''); fit(g, text || ' ', w - 24, 52, 24, TEXT, '900 '); if (!st.s && done) g.fillStyle = C.gold; g.fillText(text, x + w / 2, y + (text ? 116 : 0), w - 20);
      g.fillStyle = won ? '#5b3f10' : C.dim; g.font = `800 25px ${TEXT}`; g.fillText(st.sub || `${p.pts} points`, x + w / 2, y + (text ? 156 : 126), w - 16); g.globalAlpha = 1;
    });
  }
  /** the big word on someone's card. '' leaves it to the ticks */
  status(v: View, p: PubPlayer, t: number): { s: string; c?: 'win' | 'bad'; sub?: string } {
    const r = v.round, f = v.fin, k = v.phase.k, id = p.rid, L = landAt(v), got = (o: Record<string, number>) => (o[id] ? `+${o[id]} points` : undefined);
    if (k === 'bids' && r) { const b = (r.bids || {})[id], at = 500 + v.players.indexOf(p) * 330; if (!b) return { s: t > at ? 'No bid' : '' }; if (t < at) return { s: '' }; this.once('b' + id, () => pop()); if (t < L) return { s: money(b) }; const over = r.item.p === undefined || b > pounds(r.item.p); return { s: money(b), c: r.winners.includes(id) ? 'win' : over ? 'bad' : undefined, sub: got(r.got) || (over ? 'Too high' : undefined) }; }
    if (k === 'show' && r) {
      if (r.game === 'ladder') { const l = r.ladder[id]; return l.out ? { s: '', sub: 'In the snow' } : { s: l.guess ? money(l.guess) : 'No guess', c: t > L ? (l.fell ? 'bad' : l.add === 0 ? 'win' : undefined) : undefined, sub: t > L ? got(r.got) || (l.fell ? 'Down!' : `${l.add} ${l.add === 1 ? 'rung' : 'rungs'}`) : undefined }; }
      if (r.game === 'hilo') { const z = r.tries![id]; return { s: z.hit ? 'Got it!' : 'Missed', c: z.hit ? 'win' : undefined, sub: t > L ? got(r.got) : `${z.n} ${z.n === 1 ? 'guess' : 'guesses'}` }; }
      if (r.game === 'line') { if (t < L) return { s: '' }; const n = this.places(v, id); return { s: `${n} right`, c: n === 4 ? 'win' : undefined, sub: got(r.got) }; }
      if (r.game === 'snow') return t < L ? { s: '' } : { s: '❄'.repeat(r.balls![id]), sub: `${r.balls![id]} ${r.balls![id] === 1 ? 'snowball' : 'snowballs'}` };
      const upTo = Math.max(0, Math.floor((t - 600) / 800) + 1), n = this.spent(v, id, upTo), over = n > r.limit; return { s: money(n) === '£0' ? '£0' : money(n), c: over ? 'bad' : t > L && r.got[id] >= (r.picker === id ? 340 : 170) ? 'win' : undefined, sub: t > L ? got(r.got) || (over ? 'Overfilled' : undefined) : over ? 'Overfilled!' : undefined };
    }
    if (k === 'play' && r) { if (r.game === 'ladder' && r.ladder[id].fell) return { s: '', sub: 'In the snow' }; if (r.game === 'hilo') { const z = r.tries![id]; return z.hit ? { s: 'Got it!', c: 'win' } : { s: String(z.n), sub: z.n === 1 ? 'guess' : 'guesses' }; } }
    if (k === 'drop' && r) return t > L ? { s: '+' + (r.got[id] || 0), sub: r.picker === id ? 'Doubled!' : undefined } : { s: '' };
    if (k === 'wheelshow' && v.wheel) { const n = v.wheel.got[id]; return { s: n ? '+' + n : 'Out', c: v.wheel.best.includes(id) ? 'win' : n ? undefined : 'bad', sub: v.wheel.best.includes(id) ? 'Earns a tip' : undefined }; }
    if (k === 'stick' && v.wheel && v.wheel.one[id] === 100) return { s: '£1!', c: 'win' };
    if (k === 'win2' && f) return { s: f.on![id] ? 'Passed' : 'Bidding' };
    if (k === 'fshow' && f) { const b = f.bids![id], n = f.on![id], at = n && f.windows.length > 1 ? 6600 : 0; if (t < at) return { s: '', sub: 'Next window' }; if (!b) return { s: 'No bid' }; if (t < at + 4000) return { s: money(b) }; const over = b > pounds(f.windows[n].total!); return { s: money(b), c: f.best.includes(id) ? 'win' : over ? 'bad' : undefined, sub: got(f.got) || (over ? 'Too high' : undefined) }; }
    return { s: '' };
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 634, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = C.cream; g.font = `112px ${DISP}`; g.fillText('Window Shoppers', 640, 238, 1100); g.font = `800 36px ${TEXT}`; g.fillStyle = C.gold; g.fillText("Guess the price. Just don't go over.", 640, 294);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 90, 1110, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, COLOURS[n], v.players.filter(p => p.side === s.id), 90 + n * 565, 545, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) this.banner(g, `Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 640, 900, C.cream, C.ink, 32); }
    g.fillStyle = 'rgba(16,28,62,.97)'; rr(g, P, 132, PW, 900, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), P + 28, 160, 250, 250); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 306, 200); g.fillStyle = C.gold; g.font = `900 92px ${TEXT}`; g.fillText(i.code, P + 302, 300, 310); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 306, 350, 310); g.fillText(`${v.players.length} of 8 players`, P + 306, 390); }
    else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 280); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = 'rgba(16,28,62,.94)'; rr(g, x, 326, w, 452, 24); g.fill(); g.fillStyle = c; rr(g, x, 326, w, 74, 24); g.fill(); g.fillRect(x, 372, w, 28); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; g.fillText(head, x + w / 2, 377, w - 40); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 500); }
    const rows = Math.ceil(8 / cols), rh = Math.min(88, 360 / (cols === 1 ? Math.max(4, l.length) : rows)); l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 410 + (k % rows) * rh, R = Math.min(36, rh / 2 - 3); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 ${Math.min(33, rh * 0.62)}px ${TEXT}`; g.fillText(p.name, px + R * 2 + 16, y + rh / 2 + 11, w / cols - 240); if (p.bot) { g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 44, y + rh / 2 + 8); } });
  }
  over(g: G2, v: View, t: number) {
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), stars = l.filter(p => p.pts === l[0].pts).map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); g.textAlign = 'center';
    const big = v.solo ? `${stars} ${stars.includes(' and ') ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.fillStyle = C.cream; fit(g, big, 1400, 112, 60); g.fillText(big, MID, 246); g.fillStyle = C.gold; g.font = `800 38px ${TEXT}`; g.fillText(v.solo ? 'The sharpest shopper on the street' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Sharpest shopper: ${stars}`, MID, 306, 1500);
    this.bars(g, v, 340, 770, ease(t / 1600)); if (t > 1500) for (let k = 0; k < 12; k++) if (t > 1500 + k * 600) this.once('fw' + k, () => this.burst(200 + Math.random() * 1520, 200 + Math.random() * 300, 34, 1.1));
    [[260, C.red, C.cream], [1520, '#3a62b5', '#ffd77a']].forEach(([x, a, b]) => present(g, x as number, 1010, 150, 130, a as string, b as string));
  }
}

/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, face = DISP, weight = '') { let s = max; g.font = `${weight}${s}px ${face}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${weight}${s}px ${face}`; return s; }
// emoji are drawn once each to small pictures, so that an old TV can keep up
const pics = new Map<string, HTMLCanvasElement>();
function emoji(g: G2, e: string, x: number, y: number, s: number) {
  const big = s > 60 ? 320 : 96, key = e + big; let c = pics.get(key); if (!c) { c = document.createElement('canvas'); c.width = c.height = big; const q = c.getContext('2d')!; q.font = `${big * 0.76}px sans-serif`; q.textAlign = 'center'; q.fillStyle = C.ink; q.fillText(e, big / 2, big * 0.77); pics.set(key, c); }
  const z = s * 1.28; g.drawImage(c, x - z / 2, y - z / 2, z, z);
}
// the photos of what is for sale, as prints with a white edge. An emoji stands in for one that won't load
const shots = new Map<string, HTMLImageElement>();
function photo(g: G2, x: PubItem, cx: number, cy: number, s: number) {
  let im = shots.get(x.f); if (!im) { if (shots.size >= 40) shots.delete(shots.keys().next().value!); im = new Image(); im.src = photoUrl(x.f); shots.set(x.f, im); }
  if (im.complete && !im.naturalWidth) { emoji(g, x.e, cx, cy, s * 0.9); return; }
  const m = s * 0.035; g.save(); g.translate(cx, cy); g.rotate(((x.f.length % 5) - 2) * 0.012); g.fillStyle = 'rgba(20,8,30,.35)'; g.fillRect(-s / 2 + 4, -s / 2 + 6, s, s); g.fillStyle = '#fffaf0'; g.fillRect(-s / 2, -s / 2, s, s);
  if (im.complete) g.drawImage(im, -s / 2 + m, -s / 2 + m, s - m * 2, s - m * 2); g.restore();
}
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number) { g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.fill(); emoji(g, ICONS[p.icon], x, y, r * 1.25); }
