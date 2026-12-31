// Thin Ice on the TV: the lake from shore to shore, with whoever is crossing standing on it. Draws only from the view everyone may see.
import { dots, light } from '../party/light';
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { badge } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { CALL, CREAK, HOLD, LIVES, type PubPlayer, type View } from './engine';
import { colOf, laneOf } from './lake';
import { Before, SOLO, colour, creaking, letter } from './phone';
import { sounds, tune, air } from './sound';
import { SCENE, backdrop, crack, outline, rnd, trace, water } from './scene';

const C = { panel: 'rgba(8,34,56,.9)', gold: '#ffcf6e', snow: '#f1faff', dim: '#a9cbdc', ink: '#06182c', mint: '#7dffcf', bad: '#ff8a78' };
const DISP = "'Titan One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960;
const TOP = 136, LANE = 158, FH = 142, X0 = 136, X1 = 1784;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
type P = { x: number; y: number };

export class IceTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; old = new Before(); shapes = new Map<string, [number, number][]>(); fits = new Map<string, number>();
  from: P = { x: 60, y: 480 }; now: P = { x: 60, y: 480 }; walkAt = -1e9; spot = ''; flakes = Array.from({ length: 90 }, (_, i) => ({ x: rnd(i, 1) * W, y: rnd(i, 2) * H, r: 1.4 + rnd(i, 3) * 3 }));
  /** on a phone with no TV: the ice around whoever is crossing, near enough to read, and the whole lake once they are off it */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k, c = v.trip; if (me.busy) return null; if (['intro', 'subject', 'vote', 'picked', 'finalintro'].includes(k)) return [60, 270, 1800, 740];
    if (!c || !['choose', 'call', 'advice', 'step'].includes(k)) return k === 'ashore' ? [0, 100, W, 830] : [0, 0, W, H];
    const at = k === 'choose' || c.pick < 0 ? c.at : c.pick, x = at < 0 ? 0 : this.floeAt(at, c.cols).x - 420; return [Math.max(0, Math.min(W - 960, x)), 112, 960, 740];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.old.note(v, this.before); this.before = v; }
    const ph = v.phase, now = i.now, t = 'at' in ph ? now - ph.at : 0;
    switch (ph.k) {
      case 'lobby': g.drawImage(backdrop('', 0.35), 0, 0, W, H); this.snow(g, i.dt); this.lobby(g, v, i); return;
      case 'over': g.drawImage(backdrop('_last', 0.3), 0, 0, W, H); this.snow(g, i.dt); this.over(g, v, t); return;
      case 'intro': g.drawImage(backdrop('_shore', 0.45), 0, 0, W, H); this.snow(g, i.dt); this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Thin Ice', 'If it\'s true, the ice will hold. If it\'s a lie, it won\'t.', t); return;
      case 'subject': case 'vote': case 'picked': g.drawImage(backdrop('_shore', 0.45), 0, 0, W, H); this.snow(g, i.dt); this.pills(g, v); this.subject(g, v, now, t); return;
      case 'finalintro': g.drawImage(backdrop('_last', 0.4), 0, 0, W, H); this.snow(g, i.dt); this.title(g, 'The last crossing', 'Everybody on the ice', `Three floes in every row. Only one is true. Made it across before? You have a life to spare.${v.solo ? '' : ' Every right answer scores for your side.'}`, t); return;
      case 'final': case 'finalshow': g.drawImage(backdrop('_last', 0.55), 0, 0, W, H); this.snow(g, i.dt); this.pills(g, v, creaking(v, now)); this.last(g, v, now, t); return;
      default: g.drawImage(water(), 0, 0); this.lake(g, v, now, t); this.pills(g, v); this.shore(g, v, now, t);
    }
  }
  name(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? p.name : ''; }
  snow(g: G2, dt: number) { g.fillStyle = 'rgba(255,255,255,.75)'; const t = performance.now(); for (const f of this.flakes) { f.y += (20 + f.r * 26) * dt; f.x += Math.sin(t / 1500 + f.r * 9) * 14 * dt; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); } }

  // ---------- the words between crossings ----------
  title(g: G2, big: string, over: string, under: string, t: number) {
    const a = ease(t / 500); g.textAlign = 'center'; g.globalAlpha = a; shade(g, 0.8); g.fillStyle = C.mint; g.font = `800 48px ${TEXT}`; g.fillText(over, MID, 350, 1500);
    g.fillStyle = C.snow; const s = fit(g, big, 1660, 150, 70); g.fillText(big, MID, 510 + (1 - a) * 40, 1700); g.font = `800 42px ${TEXT}`; wrap(g, under, MID, 510 + s * 0.5 + 46, 1240, 58, 4); shade(g, 0); g.globalAlpha = 1;
  }
  subject(g: G2, v: View, now: number, t: number) {
    const c = v.trip!, k = v.phase.k, s = v.sides.find(x => x.id === c.side); this.title(g, c.cat, `Crossing ${c.n + 1} of ${c.of}`, '', k === 'subject' ? t : 9e9);
    g.textAlign = 'center'; g.fillStyle = C.snow; shade(g, 0.8);
    if (k === 'picked') { const p = v.players.find(q => q.rid === c.who)!, a = ease(t / 600); shade(g, 0); badge(g, p.icon, colour(v, p), MID, 760 + (1 - a) * 400, 110); shade(g, 0.8); g.fillStyle = C.snow; g.font = `64px ${DISP}`; g.textAlign = 'center'; g.fillText(`${p.name} is crossing`, MID, 960, 1400); shade(g, 0); return; }
    g.font = `800 42px ${TEXT}`; g.fillText(c.up.length < 2 ? (s ? `${s.name} to cross` : 'One more to cross') : s ? `${s.name}, who should cross? Vote on your phones.` : 'Who should cross? Vote on your phones.', MID, 640, 1500); shade(g, 0);
    if (k !== 'vote') return;
    const vs = s ? v.players.filter(p => p.side === s.id) : v.players, w = 170; vs.forEach((p, i) => { const x = MID + (i - (vs.length - 1) / 2) * w, on = c.done.includes(p.rid); g.globalAlpha = on ? 1 : 0.55; badge(g, p.icon, colour(v, p), x, 780, 56); g.globalAlpha = 1; g.textAlign = 'center'; g.font = `800 26px ${TEXT}`; g.fillStyle = on ? C.gold : C.snow; g.fillText(on ? `${p.name} ✓` : p.name, x, 870, w - 12); });
    this.clock(g, v, now, MID, 990, 76);
  }
  clock(g: G2, v: View, now: number, x: number, y: number, size: number) { const left = Math.max(0, v.until - now) / 1000; g.textAlign = 'center'; g.fillStyle = left < 10 ? C.bad : C.gold; g.font = `${size}px ${DISP}`; g.fillText(String(Math.ceil(left)), x, y); }
  /** the two sides, in the top corners */
  pills(g: G2, v: View, wait = creaking(v, 0)) {
    v.sides.forEach((s, n) => { const x = n ? W - 344 : 24; g.fillStyle = SOLO[n]; rr(g, x, 18, 320, 92, 30); g.fill(); g.fillStyle = C.ink; g.textAlign = 'left'; g.font = `800 28px ${TEXT}`; g.fillText(s.name, x + 24, 54, 150); g.font = `24px sans-serif`; if (s.sleigh) g.fillText('🛷', x + 24, 92); else { g.font = `800 24px ${TEXT}`; g.fillText('Sleigh used', x + 24, 90); } g.textAlign = 'right'; g.font = `62px ${DISP}`; g.fillText(String(wait ? this.old.sides[s.id] || 0 : s.score), x + 298, 86, 150); });
  }

  // ---------- the lake ----------
  floeAt(i: number, cols: number): P { const s = (X1 - X0) / cols; return { x: X0 + s * (colOf(i) + 0.5), y: TOP + LANE * (laneOf(i) + 0.5 + (colOf(i) % 2) / 2) }; }
  shape(seed: string, n: number, w: number, h: number) { let s = this.shapes.get(seed); if (!s) { if (this.shapes.size > 200) this.shapes.clear(); s = outline(n + 1, w, h); this.shapes.set(seed, s); } return s; }
  slab(g: G2, key: string, n: number, x: number, y: number, w: number, h: number, look: 'snow' | 'ice' | 'held' | 'lie', k = 1) {
    const o = this.shape(key + w, n, w, h), F = { snow: ['#2c5f7b', '#5d91ab', '#7eaec4'], ice: ['#2b7f9b', '#f7fdff', '#b4dced'], held: ['#138a6b', '#dcfff2', '#6ff0c2'], lie: ['#7c2d3a', '#ffd9d2', '#ff9a8a'] }[look];
    // on a TV every floe is painted once and then only moved
    if (light.on && k === 1 && n >= 0 && !g.shadowBlur) {
      const id = [key, w, h, look, light.scale].join(); let c = this.slabs.get(id); if (!c) { if (this.slabs.size > 48) this.slabs.clear(); c = document.createElement('canvas'); c.width = dots(w + 60); c.height = dots(h + 60); const q = c.getContext('2d')!; q.scale(c.width / (w + 60), c.height / (h + 60)); this.paint(q, o, w / 2 + 30, h / 2 + 24, h, 1, F); this.slabs.set(id, c); }
      const s = light.scale; g.drawImage(c, Math.round((x - w / 2 - 30) * s) / s, Math.round((y - h / 2 - 24) * s) / s, c.width / s, c.height / s); return o;
    }
    this.paint(g, o, x, y, h, k, F); return o;
  }
  slabs = new Map<string, HTMLCanvasElement>();
  paint(g: G2, o: [number, number][], x: number, y: number, h: number, k: number, F: string[]) {
    trace(g, o, x, y + 13 * k, k); g.fillStyle = 'rgba(2,12,26,.55)'; g.fill(); trace(g, o, x, y + 7 * k, k); g.fillStyle = F[0]; g.fill(); trace(g, o, x, y, k); const q = g.createLinearGradient(0, y - (h / 2) * k, 0, y + (h / 2) * k); q.addColorStop(0, F[1]); q.addColorStop(1, F[2]); g.fillStyle = q; g.fill();
  }
  /** words as big as will fit on a floe */
  words(g: G2, t: string, x: number, y: number, w: number, h: number, max: number) {
    const key = t + w; let s = this.fits.get(key) || 0; const font = (n: number) => { g.font = `800 ${n}px ${TEXT}`; }, lines = (n: number) => { font(n); let c = 1, l = ''; for (const wd of t.split(' ')) { const z = l ? l + ' ' + wd : wd; if (l && g.measureText(z).width > w) { c++; l = wd; } else l = z; } return c; };
    if (!s) { for (s = max; s > 17; s--) { font(s); if (t.split(' ').every(wd => g.measureText(wd).width <= w) && lines(s) * s * 1.12 <= h) break; } this.fits.set(key, s); }
    const n = lines(s); g.textAlign = 'center'; wrap(g, t, x, y + s * 0.36 - ((n - 1) * s * 1.12) / 2, w + 4, s * 1.12, 6);
  }
  hole(g: G2, key: string, n: number, x: number, y: number, w: number, h: number, t = 9e9) {
    const o = this.shape(key + w, n, w, h); trace(g, o, x, y); g.fillStyle = '#020814'; g.fill(); g.strokeStyle = 'rgba(160,220,240,.5)'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 6; i++) { const a = rnd(n, i) * 6.3, d = ease(t / 900) * 0.32, bx = x + Math.cos(a) * w * d, by = y + Math.sin(a) * h * d + Math.sin(performance.now() / 900 + i) * 2, r = 12 + rnd(n, i + 9) * 16; g.fillStyle = '#9ccbdd'; g.beginPath(); for (let k = 0; k < 5; k++) { const b = (k / 5) * 6.3 + a; g.lineTo(bx + Math.cos(b) * r, by + Math.sin(b) * r * 0.6); } g.fill(); }
  }
  splash(g: G2, x: number, y: number, t: number, seed: number) {
    if (t < 0 || t > 1500) return; const s = t / 1000; g.strokeStyle = `rgba(200,240,255,${0.7 * (1 - s / 1.5)})`; g.lineWidth = 5; for (let i = 0; i < 3; i++) { const r = (s - i * 0.18) * 170; if (r > 0) { g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, 7); g.stroke(); } }
    g.fillStyle = '#d9f4ff'; for (let i = 0; i < 34; i++) { const a = rnd(seed, i) * Math.PI, u = 240 + rnd(seed, i + 50) * 420, px = x + Math.cos(a) * u * 0.55 * s, py = y - Math.sin(a) * u * s + 760 * s * s; if (py < y + 30) { g.beginPath(); g.arc(px, py, 3 + rnd(seed, i + 99) * 7, 0, 7); g.fill(); } }
  }
  lake(g: G2, v: View, now: number, t: number) {
    const c = v.trip!, ph = v.phase, w = Math.min(312, (X1 - X0) / c.cols - 12), wait = creaking(v, now), held = ph.k === 'step' && ph.held, mark = ph.k === 'choose' || ph.k === 'call' || ph.k === 'advice', land = 'at' in ph ? (v.until - ph.at) * CREAK : 0;
    c.floes.forEach((f, i) => {
      const p = this.floeAt(i, c.cols), key = `${c.n}/${i}`, on = i === c.pick; if (on) return;
      const y = p.y + Math.sin(now / 1100 + i * 1.7) * 2.5;
      if (f.st === 3) { this.hole(g, key, i, p.x, y, w, FH); g.fillStyle = 'rgba(170,205,222,.75)'; this.words(g, f.t, p.x, y, w * 0.76, FH * 0.7, 30); return; }
      const lie = f.lie && ph.k === 'ashore'; this.slab(g, key, i, p.x, y, w, FH, lie ? 'lie' : f.st === 2 ? 'held' : f.st || ph.k === 'ashore' ? 'ice' : 'snow');
      if (f.t) { g.fillStyle = lie ? '#5a0f1c' : C.ink; this.words(g, f.t, p.x, y, w * 0.76, FH * 0.7, 34); }
      const o = c.opts.indexOf(i); if (mark && o >= 0) this.tag(g, o, p.x - w / 2 + 16, y - FH / 2 + 18, f.st === 1);
    });
    if (c.pick >= 0) this.picked(g, v, now, t, w, wait, held, land);
    // whoever is crossing walks from floe to floe
    const who = v.players.find(p => p.rid === c.who)!, seat = (i: number): P => { if (i < 0) return { x: 62, y: 480 }; const p = this.floeAt(i, c.cols); return { x: p.x + w / 2 - 34, y: p.y - FH / 2 + 12 }; };
    const goal = ph.k === 'ashore' ? (c.why === 'fell' || c.why === 'time' ? seat(c.at) : { x: W - 60, y: 480 }) : ph.k === 'step' && (wait || held) ? seat(c.pick) : seat(c.at), spot = goal.x + ',' + goal.y;
    if (spot !== this.spot) { this.from = this.spot ? this.now : goal; if (c.at < 0 && ph.k === 'choose') this.from = goal; this.spot = spot; this.walkAt = now; }
    const a = ease((now - this.walkAt) / (ph.k === 'ashore' ? 1500 : 480)), x = this.from.x + (goal.x - this.from.x) * a, y = this.from.y + (goal.y - this.from.y) * a - Math.sin(clamp(a) * Math.PI) * 46; this.now = { x, y };
    const sunk = (ph.k === 'ashore' && (c.why === 'fell' || c.why === 'time')), shake = wait ? Math.sin(now / 28) * 4 : 0; if (sunk) { const p = c.at < 0 ? { x: 240, y: 480 } : this.floeAt(c.at, c.cols); this.splash(g, p.x, p.y, t, 5); if (t > 500) return; }
    if (ph.k === 'ashore' && c.why === 'sleigh') { g.font = '96px sans-serif'; g.textAlign = 'center'; g.save(); g.translate(x, y + 30); g.scale(-1, 1); g.fillText('🛷', 0, 20); g.restore(); }
    badge(g, who.icon, colour(v, who), x + shake, y + (ph.k === 'choose' ? Math.sin(now / 260) * 5 : 0), 42);
  }
  /** the floe everyone is looking at */
  picked(g: G2, v: View, now: number, t: number, w: number, wait: boolean, held: boolean, land: number) {
    const c = v.trip!, i = c.pick, p = this.floeAt(i, c.cols), key = `${c.n}/${i}`, f = c.floes[i], k = v.phase.k;
    if (k !== 'step' || wait) {
      const s = 1.16, dx = wait ? Math.sin(now / 23) * 5 * clamp(t / land) : 0; g.save(); g.shadowColor = C.gold; g.shadowBlur = 46; const o = this.slab(g, key, i, p.x + dx, p.y, w, FH, 'ice', s); g.restore(); trace(g, o, p.x + dx, p.y, s); g.strokeStyle = C.gold; g.lineWidth = 7; g.stroke();
      if (wait) { g.save(); trace(g, o, p.x + dx, p.y, s); g.clip(); g.translate(p.x + dx, p.y); g.strokeStyle = '#2f7896'; g.lineWidth = 3.5; crack(g, i + 1, w * s, FH * s, clamp(t / land)); g.restore(); }
      g.fillStyle = C.ink; this.words(g, f.t, p.x + dx, p.y, w * 0.86, FH * 0.8, 38); return;
    }
    const u = t - land;
    if (held) { const a = clamp(1 - u / 1100); g.save(); g.shadowColor = C.mint; g.shadowBlur = 30 + a * 80; this.slab(g, key, i, p.x, p.y, w, FH, 'held', 1 + a * 0.14); g.restore(); g.fillStyle = C.ink; this.words(g, f.t, p.x, p.y, w * 0.76, FH * 0.7, 34); g.globalAlpha = clamp((2200 - u) / 500); g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 10; g.textAlign = 'center'; g.font = `72px ${DISP}`; const yy = Math.max(190, p.y - 96) - ease(u / 700) * 20; g.strokeText('+' + HOLD, p.x, yy); g.fillText('+' + HOLD, p.x, yy); g.globalAlpha = 1; }
    else { this.hole(g, key, i, p.x, p.y, w, FH, u); g.fillStyle = 'rgba(170,205,222,.75)'; this.words(g, f.t, p.x, p.y, w * 0.76, FH * 0.7, 30); this.splash(g, p.x, p.y, u, i); }
  }
  tag(g: G2, n: number, x: number, y: number, fresh: boolean) { g.fillStyle = fresh ? C.gold : '#0c5a49'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.fillStyle = fresh ? C.ink : C.snow; g.textAlign = 'center'; g.font = `28px ${DISP}`; g.fillText(letter(n), x, y + 10); }

  // ---------- along the bottom ----------
  shore(g: G2, v: View, now: number, t: number) {
    const c = v.trip!, ph = v.phase, wait = creaking(v, now), who = v.players.find(p => p.rid === c.who)!, pot = wait ? this.old.pot : c.pot, lives = wait ? this.old.lives : c.lives, Y = 858;
    g.textAlign = 'center'; g.fillStyle = C.gold; shade(g, 0.8); fit(g, c.cat, v.solo ? 1700 : 1130, 58, 34); g.fillText(c.cat, MID, 84, v.solo ? 1700 : 1130); shade(g, 0);
    g.fillStyle = C.panel; rr(g, 20, Y, W - 40, 168, 30); g.fill();
    badge(g, who.icon, colour(v, who), 100, Y + 88, 58); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `44px ${DISP}`; g.fillText(who.name, 176, Y + 74, 290); g.font = '46px sans-serif'; for (let i = 0; i < LIVES; i++) { g.fillStyle = i < lives ? C.mint : '#2b5068'; g.fillText('♥', 176 + i * 50, Y + 136); }
    g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText(ph.k === 'ashore' ? 'Banked' : 'In the pot', 560, Y + 48); g.fillStyle = C.gold; g.font = `84px ${DISP}`; g.fillText(String(ph.k === 'ashore' ? c.banked : pot), 560, Y + 134, 210);
    let a = '', b = ''; const l = Object.keys(c.calls), yes = l.filter(r => c.calls[r]).length;
    switch (ph.k) {
      case 'choose': a = c.at < 0 ? 'Pick the first step' : c.shore ? 'Bank it, or go on for more?' : 'Which one is true?'; b = `${who.name} chooses on the phone`; break;
      case 'call': a = 'Will it hold?'; b = c.asking ? `${who.name} asks the shore first` : 'Call it on your phones'; break;
      case 'advice': a = l.length ? `${yes} say${yes === 1 ? 's' : ''} holds, ${l.length - yes} say${l.length - yes === 1 ? 's' : ''} cracks` : 'The shore says nothing'; b = `Does ${who.name} trust you?`; break;
      case 'step': a = wait ? 'Creak…' : ph.held ? 'It holds!' : 'It was a lie!'; b = wait ? '' : ph.held ? 'True as snow is cold' : c.lives ? 'Half the pot goes under' : 'Three lies, and in you go'; break;
      case 'ashore': a = { across: 'Safely across!', sleigh: 'The sleigh to the rescue!', fell: 'Man overboard!', time: 'Too slow!', away: 'Fetched ashore' }[c.why || 'across'].replace('Man', who.name); b = c.banked ? `${c.banked} banked. Red floes were the lies` : 'The pot sinks. Red floes were the lies'; break;
    }
    g.fillStyle = ph.k === 'step' && !wait ? (ph.held ? C.mint : C.bad) : C.snow; g.textAlign = 'center'; fit(g, a, 500, 48, 26); g.fillText(a, 950, Y + 78, 520); g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText(b, 950, Y + 126, 520);
    if (ph.k === 'choose' || ph.k === 'call' || ph.k === 'advice') this.clock(g, v, now, 1262, Y + 118, 84);
    // the shore: everyone else, and what they called
    const ps = v.players.filter(p => p.rid !== c.who), cw = Math.min(110, 560 / ps.length), x0 = 1620 - ((ps.length - 1) * cw) / 2;
    ps.forEach((p, i) => {
      const x = x0 + i * cw, told = (ph.k === 'advice' || ph.k === 'step') && p.rid in c.calls, call = c.calls[p.rid], in_ = ph.k === 'call' && c.done.includes(p.rid), R = Math.min(34, cw / 2 - 5); g.globalAlpha = p.online ? 1 : 0.4; badge(g, p.icon, colour(v, p), x, Y + 54, R); g.globalAlpha = 1; g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 25px ${TEXT}`; g.fillText(brief(g, p.name, cw - 6), x, Y + 115, cw - 6);
      const right = ph.k === 'step' && !wait && told && call === ph.held; g.font = `800 24px ${TEXT}`;
      if (told) { g.fillStyle = call ? C.mint : C.bad; rr(g, x - R - 4, Y + 124, R * 2 + 8, 34, 12); if (ph.k !== 'step' || wait || right) g.fill(); g.fillStyle = ph.k !== 'step' || wait || right ? C.ink : C.dim; g.font = `800 ${cw < 90 ? 22 : 25}px ${TEXT}`; g.fillText(right ? `+${v.sides.find(s => s.id === p.side)?.call || CALL}` : call ? 'holds' : 'cracks', x, Y + 149, cw - 6); }
      else if (ph.k === 'call') { g.fillStyle = in_ ? C.gold : C.dim; g.fillText(in_ ? '✓' : p.online ? '…' : 'away', x, Y + 150); }
      else { g.fillStyle = C.dim; g.fillText(String(wait ? this.old.pts[p.rid] : p.pts), x, Y + 150); }
    });
  }

  // ---------- the last crossing ----------
  last(g: G2, v: View, now: number, t: number) {
    const f = v.last!, show = v.phase.k === 'finalshow', wait = creaking(v, now), land = 'at' in v.phase ? (v.until - v.phase.at) * CREAK : 0, u = t - land, FW = 570, F = 300, cy = 430;
    g.textAlign = 'center'; shade(g, 0.8); g.fillStyle = C.snow; g.font = `62px ${DISP}`; g.fillText(`Row ${f.row + 1} of ${f.of}`, MID, 74, 1100); g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText(f.pays.A === f.pays.B ? `${f.worth} for each of you who is right` : `For each of you who is right: ${v.sides.map(s => `${s.name} ${f.pays[s.id]}`).join(', ')}`, MID, 122, 1150);
    g.fillStyle = C.snow; g.font = `800 40px ${TEXT}`; g.fillText(show ? (wait ? 'Creak…' : Object.keys(f.got).length ? 'Solid!' : 'Everybody in!') : 'Which one is true?', MID, 214); shade(g, 0);
    f.t.forEach((s, i) => {
      const x = MID + (i - 1) * 618, lie = show && !wait && i !== f.good, on = show && v.players.some(p => f.picks[p.rid] === i), dx = show && wait && on ? Math.sin(now / 23 + i) * 6 * clamp(t / land) : 0, key = `last${f.row}/${i}`, n = f.row * 3 + i;
      if (lie) { this.hole(g, key, n, x, cy, FW, F, u); g.fillStyle = 'rgba(170,205,222,.8)'; this.words(g, s, x, cy, FW * 0.8, F * 0.62, 38); if (on) this.splash(g, x, cy, u, n); }
      else { const good = show && !wait; g.save(); if (good) { g.shadowColor = C.mint; g.shadowBlur = 70; } const o = this.slab(g, key, n, x + dx, cy, FW, F, good ? 'held' : 'ice'); g.restore(); if (show && wait && on) { g.save(); trace(g, o, x + dx, cy); g.clip(); g.translate(x + dx, cy); g.strokeStyle = '#2f7896'; g.lineWidth = 4; crack(g, n + 1, FW, F, clamp(t / land)); g.restore(); } g.fillStyle = C.ink; this.words(g, s, x + dx, cy, FW * 0.8, F * 0.62, 46); }
      this.tag(g, i, x - FW / 2 + 26, cy - F / 2 + 24, true);
      if (show) { const l = v.players.filter(p => f.picks[p.rid] === i); l.forEach((p, k) => { const gone = lie ? clamp(u / 500) : 0; if (gone < 1) { g.globalAlpha = 1 - gone; badge(g, p.icon, colour(v, p), x + (k - (l.length - 1) / 2) * 68 + dx, cy + F / 2 + 6 + gone * 40, 34); g.globalAlpha = 1; } }); }
    });
    if (!show) this.clock(g, v, now, MID, 716, 92);
    const n = v.players.length, cw = Math.min(230, 1840 / n);
    v.players.forEach((p, i) => {
      const x = MID + (i - (n - 1) / 2) * cw, y = 760, lives = wait ? this.old.last[p.rid] || 0 : f.lives[p.rid], w = cw - 12; g.fillStyle = C.panel; rr(g, x - w / 2, y, w, 250, 26); g.fill(); g.globalAlpha = lives > 0 ? 1 : 0.4; badge(g, p.icon, colour(v, p), x, y + 62, 46); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(p.name, x, y + 146, w - 16);
      g.globalAlpha = 1; g.font = lives > 0 ? '34px sans-serif' : `800 24px ${TEXT}`; g.fillStyle = lives > 0 ? C.mint : C.bad; g.fillText(lives > 0 ? '♥'.repeat(lives) : 'Overboard', x, y + 186, w - 10);
      const got = show && !wait ? f.got[p.rid] : 0; g.fillStyle = got ? C.gold : C.dim; g.font = `800 29px ${TEXT}`; g.fillText(got ? `+${got}` : !show && lives > 0 ? (f.done.includes(p.rid) ? '✓ ready' : p.online ? 'choosing…' : 'away') : String(wait ? this.old.pts[p.rid] : p.pts), x, y + 230, w - 10);
    });
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658, m = v.settings.teams; g.textAlign = 'center'; shade(g, 0.8); g.fillStyle = C.snow; g.font = `160px ${DISP}`; g.fillText('Thin Ice', 622, 176, 1130); g.font = `800 38px ${TEXT}`; g.fillStyle = C.mint; g.fillText('The truth will hold you. A lie will not.', 622, 244, 1130); shade(g, 0);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1010, 1140); } }
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1010, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `96px ${DISP}`; g.fillText(i.code, Q + 318, 202, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = C.panel; rr(g, x, 290, w, 660, 26); g.fill(); g.fillStyle = c; rr(g, x + 12, 302, w - 24, 88, 18); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `46px ${DISP}`; g.fillText(head, x + w / 2, 362, w - 50); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 490); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 410 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); badge(g, p.icon, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - (p.bot ? 268 : 160)); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, t: number) {
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), tops = l.filter(p => p.pts === l[0].pts), stars = tops.map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top);
    const head = v.solo ? `${stars} ${tops.length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.textAlign = 'center'; shade(g, 0.8); g.fillStyle = v.solo || win.length > 1 ? C.gold : SOLO[v.sides.indexOf(win[0])]; fit(g, head, 1500, 140, 60); g.fillText(head, MID, 170, 1700);
    g.fillStyle = C.snow; g.font = `800 40px ${TEXT}`; g.fillText(v.solo ? 'Warm feet and a hot chocolate for the winner' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Star of the ice: ${stars}!`, MID, 238, 1700); shade(g, 0);
    const w = 1240, x = MID - w / 2, rh = Math.min(92, 600 / l.length), most = Math.max(1, l[0].pts), f = ease(t / 1800); g.fillStyle = C.panel; rr(g, x - 30, 270, w + 60, rh * l.length + 24, 26); g.fill();
    l.forEach((p, k) => { const m = 282 + rh * (k + 0.5); badge(g, p.icon, colour(v, p), x + 40, m, Math.min(36, rh / 2 - 4)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; g.fillText(p.name, x + 92, m + 12, 330); g.fillStyle = '#04122a'; rr(g, x + 440, m - 22, 620, 44, 14); g.fill(); const bw = (p.pts / most) * 620 * f; if (bw > 28) { g.fillStyle = colour(v, p); rr(g, x + 440, m - 22, bw, 44, 14); g.fill(); } g.fillStyle = C.snow; g.font = `44px ${DISP}`; g.fillText(String(Math.round(p.pts * f)), x + 1084, m + 15, 170); });
  }
}
function shade(g: G2, a: number) { g.shadowColor = `rgba(2,10,24,${a})`; g.shadowBlur = a ? 22 : 0; }
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
