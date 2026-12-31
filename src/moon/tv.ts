// Over the Moon on the TV: the ladders against the sky, the question along the top, and Cass, Panda and Logi in the clouds on the right.
// Draws only from the view everyone may see. A reveal's results are in the view as soon as it starts, so nothing is shown before the count gets to it.
import { rr, wrap, qrCanvas, brief, W, H, type G2 } from '../party/stage';
import { act, badge } from '../party/cast';
import { low } from '../party/light';
import { stamp, lands, fetchLetters } from '../party/stamp';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { flung, boxAt, countAt, landsAt, lamp, worth, type Ladder, type PubPlayer, type Row, type View } from './engine';
import { BONUS, HOSTS, LINES, NAME, type Host } from './hosts';
import { present, ready } from './presenters';
import { sounds, tune, air, rung, pop, stay, fall, lampOn, spot, gift, tick, slam, cheer, aww, speak, soon, chuck, whee, bleat, growl } from './sound';
import { SCENE, C, backdrop, board, cloud, fetchKit, heart, kitAt, arrived, glints, ladder, lights, shot, thing } from './scene';

export const COLOURS = ['#ff8a7a', '#7cb8ff', '#ffd166', '#ff9ecb', '#a5e075', '#c9adff', '#ffb067', '#83e2d6'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? COLOURS[v.players.indexOf(p) % 8] : p.side === 'A' ? COLOURS[0] : p.side === 'B' ? COLOURS[1] : C.dim);
export const HOSTC: Record<Host, string> = { cass: '#b48cf0', panda: '#ff7a66', logi: '#5fcf8a' };
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const DISP = "'Titan One', Sniglet, system-ui, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), clamp = (x: number) => Math.max(0, Math.min(1, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/** the ladders' part of the stage, and where the plates under them start */
const L0 = 190, L1 = 1490, PLATE = 884;
interface Bit { x: number; y: number; vx: number; vy: number; r: number; s: number; c: string; life: number; flake: boolean }
/** where one ladder has got to at this moment of the reveal */
interface Now { pos: number; lives: number; safe: number; mood: 'idle' | 'happy' | 'sad' | 'think'; /** 0 to 1 down into the snow */ drop: number; done: boolean; row: Row | null; /** climbing back after a fall, on an extra life */ back?: boolean }

export class MoonTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; fired = new Set<string>(); bits: Bit[] = []; at = 0;
  /** the camera: which rung is in the middle, and how far apart rungs are */
  /** the last line fetched */ fetched = 0; alt = 26; px = 11; spoke = { n: 0, i: -1, at: 0 }; seats: Record<Host, [number, number, number]> | null = null; clock = 0;
  flakes = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + (i % 5) * 0.8, w: Math.random() * 7 }));
  once(key: string, f: () => void) { key = this.at + '/' + key; if (this.fired.has(key)) return; if (this.fired.size > 900) this.fired.clear(); this.fired.add(key); f(); }
  burst(x: number, y: number, n: number, power = 1, flake = false) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = (160 + Math.random() * 420) * power; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 240 * power, r: a, s: 8 + Math.random() * 11, c: flake ? '#ffffff' : COLOURS[i % 8], life: 1 + Math.random(), flake }); } if (this.bits.length > 200) this.bits.splice(0, this.bits.length - 200); }

  /** with no TV: a phone shows the ladders, close to its own player's */
  frame(v: View, me: Watcher): Rect | null {
    if (me.busy) return null; const k = v.phase.k; if (k === 'intro' || k === 'ready' || k === 'over' || k === 'down') return [0, 0, W, H]; if (v.pandas) return [260, 0, 1400, 1080];
    const x = this.middle(v, me.rid), w = 1100; return [Math.max(0, Math.min(W - w, x - w / 2)), 250, w, 810];
  }
  private middle(v: View, rid: string) { const p = v.players.find(q => q.rid === rid), i = v.ladders.findIndex(l => p && l.id === p.side); return i < 0 ? 740 : L0 + ((i + 0.5) * (L1 - L0)) / v.ladders.length; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); else if (v.say && 'at' in v.phase && i.now - v.phase.at > (v.say.after + 4) * v.sec) this.spoke.n = v.say.n; this.before = v; }
    const ph = v.phase, now = i.now; this.at = 'at' in ph ? ph.at : 0; const t = 'at' in ph ? (now - ph.at) / v.sec : 0; this.clock += i.dt;
    if (v.say && v.say.n !== this.spoke.n && this.fetched !== v.say.n) { this.fetched = v.say.n; soon(v.say.i); }
    if (v.say && v.say.n !== this.spoke.n && t >= v.say.after) { this.spoke = { n: v.say.n, i: v.say.i, at: this.clock }; if (!i.quiet) speak(v.say.i, !!i.fx); }
    if (ph.k === 'lobby') { fetchKit(); this.still(g); this.snow(g, i.dt); this.lobby(g, v, i); this.confetti(g, i.dt); return; }
    if (ph.k === 'over') { this.still(g); this.snow(g, i.dt); this.over(g, v, t); g.save(); g.translate(0, -84); this.hosts(g, i.dt, 'side'); g.restore(); /* clear of the Settings button */ this.confetti(g, i.dt); return; }
    if (v.pandas) { this.pandas(g, v, i, now, t); this.confetti(g, i.dt); return; }
    const flat = ph.k === 'intro' || ph.k === 'down', st = v.ladders.map(l => this.now(v, l, t)); this.camera(v, st, i.dt);
    const climb = !flat; this.scenery(g, v, st, climb); this.snow(g, i.dt);
    if (ph.k === 'intro') this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Over the Moon', 'Your guess is how far you climb. Just don\'t go over.', t);
    else if (ph.k === 'down') this.down(g, v, t);
    else { v.ladders.forEach((l, n) => this.climber(g, v, l, st[n], n, t)); v.ladders.forEach((l, n) => this.plate(g, v, l, st[n], n, t)); this.panel(g, v, now, t); }
    this.hosts(g, i.dt, ph.k === 'intro' ? 'row' : 'side'); if (i.rid && !flat) this.held(g, v, i.rid, now, t);
    this.confetti(g, i.dt); const left = Math.ceil((v.until - now) / v.sec); if ((ph.k === 'ask' || ph.k === 'dash') && left > 0 && left <= 5) this.once('tick' + left, () => tick(left < 2));
  }
  /** the sky, the lamps and the ladders. While nothing in them moves, which is most of the time people are thinking, they are painted once and kept */
  layer: HTMLCanvasElement | null = null; kept = ''; last = '';
  scenery(g: G2, v: View, st: Now[], climb: boolean) {
    const paint = (g: G2) => { backdrop(g, this.alt, this.y(0), this.clock * 1000, calm); if (climb) { this.lamps(g); v.ladders.forEach((l, n) => this.rungs(g, v, l, st[n], n)); } };
    const m = g.getTransform ? g.getTransform() : null; if (!m) { paint(g); return; }
    const key = [arrived(), climb, this.alt, this.px, m.a, m.d, m.e, m.f, g.canvas.width, g.canvas.height, ...st.map((s, n) => `${s.pos}/${s.drop > 0 && !s.back}/${v.ladders[n].st !== 'on' && !s.row}`)].join();
    if (key !== this.kept) {
      if (key !== this.last) { this.last = key; paint(g); return; }
      const c = this.layer = this.layer || document.createElement('canvas'); if (c.width !== g.canvas.width || c.height !== g.canvas.height) { c.width = g.canvas.width; c.height = g.canvas.height; }
      const q = c.getContext('2d')!; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.setTransform(m); paint(q); this.kept = key;
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.layer!, 0, 0); g.restore();
  }
  snow(g: G2, dt: number) { const l = low() ? 30 : 70; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); this.flakes.slice(0, l).forEach(f => { if (!calm) { f.y += (24 + f.r * 15) * dt; f.x += Math.sin(this.clock / 1.5 + f.w) * 14 * dt; if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; } } g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); }); g.fill(); }
  confetti(g: G2, dt: number) { for (const b of this.bits = this.bits.filter(b => (b.life -= dt) > 0)) { b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += 5 * dt; g.save(); g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c; if (b.flake) { g.beginPath(); g.arc(b.x, b.y, b.s * 0.5, 0, 7); g.fill(); } else { g.translate(b.x, b.y); g.rotate(b.r); g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5); } g.restore(); } }
  /** the start picture again, a little darker, behind the lobby and the scores */
  still(g: G2) { const im = shot('S6_moon'); if (im) g.drawImage(im, 0, 0, W, H); else { backdrop(g, 40, 1040, 0, true); } g.fillStyle = 'rgba(10,16,60,.38)'; g.fillRect(0, 0, W, H); }

  // ---------- the climb ----------
  y(n: number) { return 545 - (n - this.alt) * this.px; }
  /** what is known about a ladder t seconds in. The view holds the results from the start of a reveal, so they are held back here */
  now(v: View, l: Ladder, t: number): Now {
    const a = v.ask, r = a && a.rows && a.rows[l.id], out: Now = { pos: l.pos, lives: l.lives, safe: l.safe, mood: 'idle', drop: l.st === 'fell' ? 1 : 0, done: true, row: null };
    if (v.phase.k !== 'show' || !r || a!.answer === undefined) return out; const ans = a!.answer, n = this.count(ans, t), end = countAt(ans, ans), over = t > end + 0.25; out.row = r; out.pos = r.from; out.lives = r.lives; out.safe = r.safe && !over ? Math.min(r.safe, l.safe) : r.safe; out.drop = 0; out.done = over; out.mood = 'think';
    if (r.how === 'off') { out.mood = 'happy'; return out; } if (r.how === 'idle') { out.lives = over ? r.after : r.lives; out.mood = over ? 'sad' : 'think'; return out; }
    out.pos = r.from + Math.min(n, r.guess); const lost = Math.max(0, Math.floor(n) - r.guess);
    const at = r.how === 'spent' ? countAt(r.guess + r.lives + 1, ans) : end + 0.25, back = Math.max(at + 1.1, end + 0.25) + 0.7;
    if (r.saved && t > back) { out.pos = r.to; out.lives = r.after; out.drop = 1 - clamp((t - back) / 0.9); out.mood = 'happy'; out.back = true; return out; }
    if (r.how === 'over') { out.pos = r.from + n; if (over) { out.drop = clamp((t - end - 0.25) / 1.1); out.mood = 'sad'; } return out; }
    if (r.how === 'spent') { out.lives = Math.max(0, r.lives - lost); if (t > at) { out.drop = clamp((t - at) / 1.1); out.mood = 'sad'; } return out; }
    out.lives = over ? r.after : r.lives - lost; if (n >= r.guess) out.mood = over ? (r.short <= 5 ? 'happy' : 'idle') : r.how === 'exact' ? 'think' : 'idle'; return out;
  }
  count(ans: number, t: number) { return clamp((t - countAt(0, ans)) / Math.max(0.01, countAt(ans, ans) - countAt(0, ans))) * ans; }
  /** follow whoever is climbing, near enough to see and far enough to fit them all in */
  camera(v: View, st: Now[], dt: number) {
    const on = v.ladders.map((l, i) => ({ l, s: st[i] })).filter(x => (x.s.row ? x.s.row.how !== 'off' && x.s.drop < 0.6 : x.l.st === 'on')), pos = on.length ? on.map(x => x.s.pos) : [0], hi = Math.max(...pos), lo = Math.min(...pos);
    // near enough is there: once it stops, the scene can be painted once
    const px = Math.max(3.4, Math.min(19, 430 / (hi - lo + 10))), alt = Math.max((PLATE - 10 - 545) / px, (hi + lo) / 2 + 55 / px), e = calm ? 1 : Math.min(1, dt * 3.2); this.px = Math.abs(px - this.px) < 0.004 ? px : this.px + (px - this.px) * e; this.alt = Math.abs(alt - this.alt) * this.px < 0.3 ? alt : this.alt + (alt - this.alt) * e;
  }
  /** the lamps' values down the left, a faint line across at each */
  lamps(g: G2) {
    const every = this.px < 5 ? 2 : 1, a = Math.max(1, Math.floor((this.alt - 340 / this.px) / 10)), b = Math.ceil((this.alt + 345 / this.px) / 10);
    for (let n = a; n <= b; n++) { const y = this.y(n * 10); if (n % every || y < 232 || y > PLATE - 18) continue; g.strokeStyle = 'rgba(255,220,130,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(L0 - 14, y); g.lineTo(L1, y); g.stroke(); const im = kitAt(this.alt > n * 10 ? 'lanternlit' : 'lantern', 62), sg = board(134, 52, '#1a2680', 0, false); g.drawImage(sg, 50 - 30, y - 26 - 30); if (im) g.drawImage(im, -4, y - 48); g.fillStyle = C.gold; g.textAlign = 'center'; g.font = `400 30px ${DISP}`; g.fillText(num(lamp(n)), 123, y + 11, 88); }
  }
  col(v: View, n: number): [number, number] { const w = (L1 - L0) / v.ladders.length; return [L0 + (n + 0.5) * w, w]; }
  on(v: View, l: Ladder) { const r = v.ask && v.ask.calls[l.id]; return v.players.find(p => p.rid === (v.solo ? l.id : r || '')) || v.players.find(p => p.side === l.id)!; }
  private span(): [number, number] { return [Math.max(0, Math.floor(this.alt - 350 / this.px)), Math.ceil(this.alt + 350 / this.px)]; }
  rungs(g: G2, v: View, l: Ladder, s: Now, n: number) { const [x, w] = this.col(v, n); ladder(g, x, Math.min(124, w * 0.44), 206, Math.min(PLATE + 10, this.y(0)), ...this.span(), q => this.y(q), 0, l.st !== 'on' && !s.row, s.drop > 0 && !s.back ? 0 : s.pos); }
  climber(g: G2, v: View, l: Ladder, s: Now, n: number, t: number) {
    const [x, w] = this.col(v, n), lw = Math.min(124, w * 0.44), foot = Math.min(PLATE + 10, this.y(0)), fig = Math.min(178, w * 1.02), out = l.st !== 'on' && !s.row, end = v.ask && v.ask.answer !== undefined ? countAt(v.ask.answer, v.ask.answer) : 0;
    if (!out && !calm && !low()) glints(g, x, lw, 206, foot, ...this.span(), q => this.y(q), this.clock * 1000);
    for (let q = 0; q < 40; q++) { const b = boxAt(q), y = this.y(b); if (y < 215) break; if (y > PLATE + 20) continue; const who = v.boxes[q % 3]; if (s.pos < b && !out) { const z = Math.min(84, lw * 0.95), bob = calm ? 0 : Math.sin(this.clock * 2.4 + q + n) * 3; g.drawImage(parcel(who), x - z / 2, y - z + 4 + bob, z, z); } else if (s.row && s.row.from < b) this.once('box' + n + q, () => { gift(); this.burst(x, y, 14, 0.6); }); }
    if (out && s.drop) return; if (out) return;
    if (s.row && s.row.how !== 'off' && !s.done && s.drop === 0) { const c = Math.floor(this.count(v.ask!.answer!, t)), stopped = c > s.row.guess && s.row.how !== 'over'; if (stopped) this.once(`stay${n}`, () => stay()); }
    const p = this.on(v, l); if (!p) return; let yy = this.y(s.pos) + fig * 0.3, turn = 0;
    if (s.row && s.drop > 0) { const from = yy; this.once('fall' + n, () => { fall(); aww(); }); yy = from + s.drop * s.drop * (PLATE + 260 - from); turn = s.back ? 0 : s.drop * 7; if (s.drop >= 1) { this.once('thud' + n, () => this.burst(x, PLATE - 4, 34, 0.9, true)); return; } }
    if (yy - fig > PLATE + 20) return; g.save(); if (turn) { g.translate(x, yy - fig / 2); g.rotate(turn); g.translate(-x, -(yy - fig / 2)); } act(g, p.icon, colour(v, p), s.mood, x, yy, fig, calm ? 0 : this.clock * 1000, n); g.restore();
    if (!s.row) return; const r = s.row, up = yy - fig - 6;
    if (Math.floor(s.pos / 10) > Math.floor(r.from / 10) && worth(s.pos) > worth(r.from) && s.drop === 0) this.once('lamp' + n + Math.floor(s.pos / 10), () => { if (n < 3) lampOn(Math.floor(s.pos / 10) % 5); });
    if (s.done && r.how === 'exact') { this.once('exact' + n, () => { spot(); this.burst(x, yy - fig / 2, 60, 1.1); }); this.tag(g, 'Spot on! +5', x, up, C.good, '#fff'); }
    else if (s.back) { this.once('back' + n, () => { gift(); this.burst(x, yy - fig / 2, 40, 1); }); this.tag(g, 'Extra life!', x, up, C.good, '#fff'); }
    else if (r.how === 'off') this.tag(g, 'Stepped off', x, up, C.gold); else if (s.done && r.how === 'climb' && r.short <= 3) this.once('near', cheer);
    if (r.logi && t > countAt(0, 1)) this.tag(g, "Logi's guess!", x, up - (s.done && r.how === 'exact' ? 48 : 0), HOSTC.logi);
    if (end && t > end) this.once('landed', () => rung(12));
  }
  tag(g: G2, s: string, x: number, y: number, c: string, ink = C.ink, size = 28) { g.font = `900 ${size}px ${TEXT}`; g.textAlign = 'center'; const w = g.measureText(s).width + 32; y = Math.max(244, y); g.fillStyle = c; rr(g, x - w / 2, y - size, w, size * 1.5, 13); g.fill(); g.fillStyle = ink; g.fillText(s, x, y); }
  /** under each ladder: who, how many lives, and what they would take home */
  plate(g: G2, v: View, l: Ladder, s: Now, n: number, t: number) {
    const [x, w] = this.col(v, n), a = v.ask, ph = v.phase.k, W0 = Math.min(w - 10, 620), x0 = x - W0 / 2, h = 184, p = this.on(v, l), c = v.solo ? colour(v, p) : COLOURS[n], open = !!s.row, hidden = open && !s.done && s.drop < 1, fell = l.st === 'fell' && !hidden, off = l.st === 'off' && (!open || s.row!.how === 'off'), crew = v.players.filter(q => q.side === l.id), slim = w < 250;
    g.globalAlpha = 1; g.drawImage(board(Math.round(W0), h, fell || off ? '#1a2150' : '#1b2a8c', parseInt((fell ? '#5a6190' : c).slice(1), 16)), Math.round(x0) - 30, PLATE - 30);
    g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `900 ${slim ? 26 : 32}px ${TEXT}`; const name = v.solo ? p.name : v.sides[n].name; g.fillText(brief(g, name, W0 - 20), x, PLATE + 47, W0 - 44);
    const got = a && a.got && s.done && ph === 'show' && t > landsAt(a.answer!) ? crew.filter(q => a.got![q.rid]) : [];
    if (fell || off) { g.fillStyle = fell ? '#ffb3b8' : C.gold; g.font = `900 ${slim ? 27 : 34}px ${TEXT}`; g.fillText(fell ? 'In the snow' : 'Stepped off', x, PLATE + 88, W0 - 14); g.fillStyle = C.cream; g.font = `400 ${slim ? 34 : 42}px ${DISP}`; g.fillText(num(l.won), x, PLATE + 130, W0 - 14); }
    else if (ph === 'dash' || ph === 'ready') { const sum = v.dash ? crew.reduce((m, q) => m + (v.dash!.right[q.rid] || 0), 0) : 0; g.fillStyle = C.gold; g.font = `400 58px ${DISP}`; g.fillText(String(sum), x, PLATE + 112); g.fillStyle = C.dim; g.font = `800 26px ${TEXT}`; g.fillText('right', x, PLATE + 146); }
    else {
      const lw = slim ? 28 : 40; heart(g, x - (slim ? 40 : 46), PLATE + 86, slim ? 14 : 22); g.fillStyle = s.lives <= 5 ? '#ff9aa4' : C.cream; g.font = `400 ${lw + 8}px ${DISP}`; g.textAlign = 'left'; g.fillText(String(s.lives), x - (slim ? 22 : 12), PLATE + 102); if (l.extra || (s.row && s.row.saved && !s.back)) { const lx = x - (slim ? 18 : 2) + g.measureText(String(s.lives)).width; g.fillStyle = C.gold; g.font = `900 ${slim ? 22 : 26}px ${TEXT}`; g.fillText('+1', lx, PLATE + 98); } g.textAlign = 'center';
      const val = Math.max(s.safe, worth(s.pos)); g.fillStyle = val ? C.gold : C.dim; g.font = `900 ${slim ? 26 : 30}px ${TEXT}`; g.fillText(val ? (s.safe >= val ? `${num(val)} safe` : slim ? num(val) : `Lamp ${num(val)}`) : 'No lamp yet', x, PLATE + (slim ? 136 : 140), W0 - 44);
      if (s.row) { const lost = s.row.lives - s.lives; if (lost > 0) this.once('pop' + n + '/' + lost, () => { if (n === 0 || lost % 2) pop(lost); }); }
    }
    // small faces along the bottom: who has sent a number in, and which presenters are waiting to help
    const y = PLATE + 163; if (v.solo) { if (ph === 'ask') { const ok = v.done.includes(p.rid); if (slim) { if (ok) this.dot(g, x0 + W0 - 14, PLATE + 14, '✓', C.good, '#fff'); } else this.line(g, ok ? (l.st === 'on' ? 'Locked in ✓' : 'Guessed ✓') : 'Thinking…', x, y + 1, ok ? '#8df0b4' : C.dim); } else if (got.length) this.line(g, slim ? `+${a!.got![p.rid]}` : `+${a!.got![p.rid]} for the guess`, x, slim ? PLATE - 12 : y + 1, '#8df0b4'); }
    else { const R = 25, gap = Math.min(64, (W0 * 0.42) / crew.length); crew.forEach((q, i) => { const bx = x0 + 40 + i * gap; badge(g, q.icon, c, bx, PLATE + 146, R); if (ph === 'ask' && v.done.includes(q.rid)) this.dot(g, bx + 20, PLATE + 166, '✓', C.good, '#fff'); if (a && a.calls[l.id] === q.rid) this.dot(g, bx + 20, PLATE + 124, '★', C.gold, C.ink); }); const cp = a && v.players.find(q => q.rid === a.calls[l.id]); g.textAlign = 'right'; g.font = `800 26px ${TEXT}`; g.fillStyle = C.dim; if (got.length) { g.fillStyle = '#8df0b4'; g.fillText(`${got[0].name} +${a!.got![got[0].rid]}`, x0 + W0 - 18, PLATE + 84, 200); } else if (cp && l.st === 'on') g.fillText(`${brief(g, cp.name, 130)} decides`, x0 + W0 - 18, PLATE + 84, 190); }
    if (l.st === 'on') l.bonus.forEach((b, i) => { const z = slim ? 36 : 46; const mid = !slim && W0 < 480; g.drawImage(parcel(b), slim ? x - 18 + (i - (l.bonus.length - 1) / 2) * 36 : mid ? (i ? x0 + 8 : x0 + W0 - 54) : x0 + W0 - 70 - i * 50, slim ? PLATE + 142 : mid ? PLATE + 56 + (i > 1 ? 46 : 0) : PLATE + 122, z, z); }); if (a && a.whisper[l.id] && ph === 'ask') this.tag(g, slim ? NAME[a.whisper[l.id]] : BONUS[a.whisper[l.id]].name, x, PLATE - 14, HOSTC[a.whisper[l.id]], C.ink, 25);
  }
  line(g: G2, s: string, x: number, y: number, c: string) { g.textAlign = 'center'; g.font = `800 25px ${TEXT}`; g.fillStyle = c; g.fillText(s, x, y, 230); }
  dot(g: G2, x: number, y: number, s: string, c: string, ink: string) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.font = `900 17px ${TEXT}`; g.fillText(s, x, y + 6); }
  /** the question, and beside it the clock or the count */
  panel(g: G2, v: View, now: number, t: number) {
    const a = v.ask, ph = v.phase.k; g.drawImage(board(1860, 178), 0, -8); lights(g, 30, 22, 1860, 178, calm ? 0 : this.clock * 1000);
    const head = ph === 'ready' || ph === 'dash' || ph === 'dashed' ? `Climb ${v.climb + 1} of ${v.climbs}${v.double ? '. Everything counts double!' : ''}` : `Question ${a!.n + 1}${v.double ? '. Double points' : ''}`, open = a && a.answer !== undefined && t > landsAt(a.answer);
    const text = ph === 'ready' ? 'Phones ready for the dash!' : ph === 'dash' ? 'Tap the right answers. Each one is two lives!' : ph === 'dashed' ? 'Those are your lives. Now climb!' : a!.text; g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `900 30px ${TEXT}`; g.fillText(head, 78, 76, 1400);
    g.fillStyle = C.cream; let s = 56; g.font = `400 ${s}px ${DISP}`; while (s > 38 && g.measureText(text).width > (open && a!.why ? 1480 : 2850)) { s -= 2; g.font = `400 ${s}px ${DISP}`; } let long = g.measureText(text).width > 1530; if (long && s > 46) { s = 46; g.font = `400 ${s}px ${DISP}`; long = g.measureText(text).width > 1530; if (long && g.measureText(text).width < 1740) { s = 40; g.font = `400 ${s}px ${DISP}`; long = false; } } wrap(g, text, 78, long ? 120 : open && a!.why ? 126 : 142, 1530, s * 1.12, 2);
    if (open && a!.why && !long) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText(a!.why, 78, 170, 1530); }
    this.medal(g, v, now, t, 1770, 111, 74);
  }
  /** the clock's gold ring and cream face */
  dial(g: G2, x: number, y: number, r: number) { const im = kitAt('clock', Math.round((r * 2.32) / 4) * 4); if (im) { g.drawImage(im, x - im.width / 2, y - im.height / 2); return; } g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 9; g.stroke(); }
  medal(g: G2, v: View, now: number, t: number, x: number, y: number, r: number) {
    const a = v.ask, ph = v.phase.k; if (ph === 'show' && a && a.answer !== undefined) {
      const n = Math.floor(this.count(a.answer, t) + 0.001), end = t > countAt(a.answer, a.answer) + 0.1, k = end ? 1 + 0.25 * Math.exp(-(t - countAt(a.answer, a.answer)) * 5) : 1; if (n > 0) this.once('n' + n, () => rung(n)); this.dial(g, x, y, r * k); if (end) { g.fillStyle = 'rgba(255,205,70,.75)'; g.beginPath(); g.arc(x, y, r * k * 0.8, 0, 7); g.fill(); } g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `400 ${r * 1.1 * k}px ${DISP}`; g.fillText(String(n), x, y + r * 0.38 * k, r * 1.7 * k); return;
    }
    if (ph !== 'ask' && ph !== 'dash') return; const left = Math.max(0, v.until - now), all = v.until - this.at, s = Math.ceil(left / v.sec), hot = s <= 8; this.dial(g, x, y, r); g.lineWidth = r * 0.15; g.strokeStyle = hot ? '#e2484a' : '#2f7de0'; g.beginPath(); g.arc(x, y, r * 0.76, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(left / all)); g.stroke(); g.fillStyle = hot ? '#c22230' : C.ink; g.textAlign = 'center'; g.font = `400 ${r * 0.74}px ${DISP}`; g.fillText(String(s), x, y + r * 0.29);
  }
  /** on a phone with no TV the picture is cropped to the ladders, so the count goes there too */
  held(g: G2, v: View, rid: string, now: number, t: number) { const w = 1100, x = Math.max(0, Math.min(W - w, this.middle(v, rid) - w / 2)); this.medal(g, v, now, t, x + w - 100, 350, 84); }

  // ---------- Panda's special activity ----------
  pandas(g: G2, v: View, i: TvInfo, now: number, t: number) {
    const z = v.pandas!, k = v.phase.k, name = THING[z.what], ms = this.clock * 1000; ready(['suit']); this.alt += (70 - this.alt) * Math.min(1, i.dt * 2); this.px = 11; backdrop(g, 70, 2000, ms, calm); this.snow(g, i.dt); const s = this.spoke, l = s.i >= 0 ? LINES[s.i] : null, age = this.clock - s.at, talk = !!l && age < l.t.length / 13, secs = (v.until - this.at) / v.sec - 2.4;
    if (k === 'suit' && t > 3.4) this.once('bleat', bleat);
    if (k === 'throw') {
      this.once('growl', growl); if (t > 6.5) this.once('bleat2', bleat);
      const f = flung(z.seed), busy = f.l.some(o => { const a = t - o.at * secs; return a > -0.15 && a < 0.25; }); present(g, 'suit', 960, 1096, 660, ms, false, busy); g.drawImage(cloud(0), 260, 985, 1400, 190);
      f.l.forEach((o, n) => { const a = t - o.at * secs, u = a / 2.1; if (a < 0 || u > 1.05) return; this.once('fling' + n, () => chuck(n)); const d = o.left ? -1 : 1, x = 960 + d * (225 + (120 + 320 * o.x) * u), y = 590 - (1300 + 460 * o.up) * u + (1960 + 380 * o.up) * u * u, r = 62; g.save(); g.translate(x, y); g.rotate(calm ? 0 : d * a * 3.4); g.drawImage(thing(o.k), -r, -r, r * 2, r * 2); g.restore(); });
    } else if (k !== 'paws') { const c = k === 'suit'; if (c) this.once('whee', whee); present(g, 'suit', c ? 660 : 960, 1096, (c ? 720 : 600) * (c ? 0.6 + 0.4 * ease(t / 0.6) : 1), ms, talk, c && t < 1.5); g.drawImage(cloud(0), 260, 985, 1400, 190); }
    else { const by = l && l.who !== 'panda' && l.on === 'paws' && age < 8 ? l.who : null; present(g, 'suit', by ? 480 : 420, 1096, 540, ms, talk && !by, t > 2.2 && t < 3.4); if (by) present(g, by, 160, 1096, 340, ms, talk); g.drawImage(cloud(1), 40, 1000, 900, 170); }
    g.drawImage(board(1340, 178), 260, -8); lights(g, 290, 22, 1340, 178, calm ? 0 : this.clock * 1000); g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `900 32px ${TEXT}`; g.fillText('Panda-monium!', 336, 70); g.fillStyle = C.cream; g.font = `400 62px ${DISP}`; const ask = k === 'suit' || k === 'throw' ? `Count the ${name}!` : k === 'tally' ? `How many ${name}?` : `${z.n} ${name}!`; g.fillText(k === 'paws' && t < 2.2 ? `How many ${name}?` : ask, 336, 150, 1000); g.drawImage(thing(z.what), 1335, 48, 126, 126); if (k === 'tally') this.medal(g, v, now, t, 1540, 111, 70);
    if (k === 'suit') { g.drawImage(thing(z.what), 1000, 430, 300, 300); this.banner(g, 'Only these count. Ignore the rest!', 1150, 800, 36); this.banner(g, 'Right wins five lives', 1150, 868, 36); }
    if (k === 'tally') { const n = v.players.length, gap = Math.min(150, 1260 / n); v.players.forEach((p, q) => { const x = 960 + (q - (n - 1) / 2) * gap, ok = v.done.includes(p.rid); g.globalAlpha = ok ? 1 : 0.55; badge(g, p.icon, colour(v, p), x, 300, 48); g.globalAlpha = 1; if (ok) this.dot(g, x + 36, 336, '✓', C.good, '#fff'); }); }
    if (k === 'paws') {
      const m = Math.min(z.n!, Math.floor(t / 0.14)), cols = 8; for (let q = 0; q < m; q++) { this.once('c' + q, () => rung(q + 1)); g.drawImage(thing(z.what), 760 + (q % cols) * 104, 224 + Math.floor(q / cols) * 104, 98, 98); }
      if (t > 2.2) { this.once('told', () => { const w = v.players.some(p => z.got![p.rid] >= 150); if (w) { spot(); this.burst(1160, 420, 70, 1.1); } else cheer(); }); const n = v.players.length, rows = Math.ceil(n / 2), rh = Math.min(120, 500 / rows); v.players.forEach((p, q) => { const x = 740 + Math.floor(q / rows) * 440, y = 460 + (q % rows) * rh, G = z.guess![p.rid] || 0, d = G - z.n!, c = !G ? C.dim : d ? (Math.abs(d) < 3 ? C.gold : '#ffb3b8') : '#8df0b4'; g.fillStyle = 'rgba(14,20,72,.93)'; rr(g, x, y, 424, rh - 12, 18); g.fill(); badge(g, p.icon, colour(v, p), x + 52, y + rh / 2 - 6, Math.min(38, rh * 0.36)); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `900 30px ${TEXT}`; g.fillText(brief(g, p.name, 190), x + 104, y + rh / 2 + 4, 195); g.textAlign = 'right'; g.fillStyle = c; g.font = `400 42px ${DISP}`; g.fillText(G ? String(G) : '–', x + 400, y + rh / 2 + 9); });
        const w = v.ladders.filter(q => z.lives![q.id]); if (!v.solo || w.length) this.banner(g, v.solo ? w.map(q => `${v.players.find(p => p.rid === q.id)!.name} +${z.lives![q.id]}`).join('   ') + (w.length > 1 ? ' lives' : ' lives') : v.sides.map(q => `${q.name} +${z.lives![q.id] || 0} lives`).join('   '), 1180, 1010, 30); }
    }
    if (l && age < Math.max(4.5, l.t.length / 13 + 2) && (l.on === 'suit' || l.on === 'paws') && (k === 'suit' || k === 'paws')) { const right = k === 'suit'; this.bubble(g, l.t, '', right ? 940 : 60 + (l.who === 'panda' ? 200 : 0), right ? 420 : l.who === 'panda' ? 530 : 500, right ? 640 : 400, right ? 36 : 31, HOSTC[l.who], right ? 1000 : l.who === 'panda' ? 420 : 200, NAME[l.who], calm ? 1 : Math.min(1, age * 6)); }
  }
  banner(g: G2, s: string, x: number, y: number, z: number) { g.textAlign = 'center'; g.font = `900 ${z}px ${TEXT}`; const w = Math.min(860, g.measureText(s).width + 50); g.fillStyle = C.gold; rr(g, x - w / 2, y - z * 1.1, w, z * 1.6, 16); g.fill(); g.fillStyle = C.ink; g.fillText(s, x, y, w - 30); }

  // ---------- Cass, Panda and Logi ----------
  hosts(g: G2, dt: number, where: 'side' | 'row') {
    ready(HOSTS); const s = this.spoke, l = s.i >= 0 ? LINES[s.i] : null, age = this.clock - s.at, talk = l ? age < l.t.length / 13 : false, show = l ? age < Math.max(4.5, l.t.length / 13 + 2) : false, lead = l ? l.who : 'cass', rest = HOSTS.filter(h => h !== lead), first = !this.seats, seats = (this.seats = this.seats || { cass: [1700, 1090, 380], panda: [1600, 940, 270], logi: [1820, 940, 270] }), e = first || calm ? 1 : Math.min(1, dt * 6);
    const want: Record<string, [number, number, number]> = {}; if (where === 'row') HOSTS.forEach((h, i) => { want[h] = [960 + (i - 1) * 440, 1100, h === lead && talk ? 500 : 450]; }); else { want[lead] = [1706, 1092, 390]; want[rest[0]] = [1600, 868, 250]; want[rest[1]] = [1818, 868, 250]; }
    HOSTS.forEach(h => { for (let k = 0; k < 3; k++) seats[h][k] += (want[h][k] - seats[h][k]) * e; }); const order = HOSTS.slice().sort((a, b) => seats[a][1] + seats[a][2] * 0.1 - seats[b][1] - seats[b][2] * 0.1), ms = calm ? 0 : this.clock * 1000;
    if (where === 'side') { rest.forEach(h => present(g, h, seats[h][0], seats[h][1], seats[h][2], ms, false)); g.drawImage(cloud(1), 1440, 742, 540, 190); present(g, lead, seats[lead][0], seats[lead][1], seats[lead][2], ms, talk); } else order.forEach(h => present(g, h, seats[h][0], seats[h][1], seats[h][2], ms, talk && h === lead));
    g.drawImage(cloud(0), where === 'side' ? 1440 : 160, where === 'side' ? 1000 : 960, where === 'side' ? 540 : 1600, where === 'side' ? 150 : 240);
    if (!l || !show) return; const v = this.before!, a = v.ask, clue = l.on === 'clue' && a && a.clue && v.phase.k === 'ask' ? a.clue : ''; const k = calm ? 1 : Math.min(1, age * 6), bx = where === 'side' ? 1512 : 400, bw = where === 'side' ? 384 : 1120, by = where === 'side' ? 612 : 575, z = where === 'side' ? 31 : 40; this.bubble(g, l.t, clue, bx, by, bw, z, HOSTC[lead], where === 'side' ? 1706 : seats[lead][0], NAME[lead], k);
  }
  /** its bottom edge is at y, so that it never covers a face */
  bubble(g: G2, text: string, more: string, x: number, y: number, w: number, z: number, c: string, tip: number, who: string, k: number) {
    g.font = `800 ${z}px ${TEXT}`; const n = lines(g, text, w - 44), m = more ? (g.font = `900 ${z}px ${TEXT}`, lines(g, more, w - 44)) : 0, h = 58 + (n + m) * z * 1.2 + (m ? 12 : 0), top = y - h; g.save(); g.globalAlpha = k; g.translate(tip, y); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.translate(-tip, -y); g.fillStyle = 'rgba(10,14,50,.35)'; rr(g, x + 5, top + 7, w, h, 24); g.fill(); g.fillStyle = C.cream; rr(g, x, top, w, h, 24); g.fill(); g.beginPath(); g.moveTo(tip - 22, y - 2); g.lineTo(tip + 4, y + 30); g.lineTo(tip + 24, y - 2); g.fill();
    g.fillStyle = c; rr(g, x + 18, top - 16, 40 + who.length * 17, 44, 22); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 28px ${TEXT}`; g.fillText(who, x + 38 + who.length * 8.5, top + 16); g.textAlign = 'left'; g.font = `800 ${z}px ${TEXT}`; wrap(g, text, x + 22, top + 32 + z, w - 44, z * 1.2, 8); if (more) { g.fillStyle = '#b3261e'; g.font = `900 ${z}px ${TEXT}`; wrap(g, more, x + 22, top + 44 + z + n * z * 1.2, w - 44, z * 1.2, 6); } g.restore();
  }

  // ---------- between climbs, the lobby and the end ----------
  title(g: G2, over: string, big: string, under: string, t: number) { const a = ease(t / 0.6); g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `900 44px ${TEXT}`; g.fillText(over, 960, 90, 1500); this.word(g, big, 960, 220 + (1 - a) * 30, 130, 1500); g.fillStyle = C.cream; g.font = `800 40px ${TEXT}`; wrap(g, under, 960, 290, 1300, 50, 2); g.globalAlpha = 1; }
  word(g: G2, s: string, x: number, y: number, size: number, w: number) { g.font = `400 ${size}px ${DISP}`; const m = g.measureText(s).width; if (m > w) g.font = `400 ${Math.floor((size * w) / m)}px ${DISP}`; g.lineJoin = 'round'; g.strokeStyle = '#141a5c'; g.lineWidth = size * 0.17; g.strokeText(s, x, y + size * 0.04); const q = g.createLinearGradient(0, y - size * 0.8, 0, y); q.addColorStop(0, '#fffbe6'); q.addColorStop(1, '#ffc94a'); g.fillStyle = q; g.fillText(s, x, y); }
  down(g: G2, v: View, t: number) { g.textAlign = 'center'; const last = v.climb + 1 >= v.climbs; this.word(g, last ? 'Everybody down!' : `That's climb ${v.climb + 1}`, 760, 130, 100, 1300); g.fillStyle = C.cream; g.font = `800 36px ${TEXT}`; g.fillText(v.sides.length ? v.ladders.map((l, i) => `${v.sides[i].name} ${l.won ? 'brought down ' + num(l.won) : 'came down with nothing'}`).join('. ') : last ? 'Let\'s see who climbed the best' : 'The next one is worth more if it is the last', 760, 190, 1360); this.table(g, v, t, 230, false); }
  table(g: G2, v: View, t: number, top: number, grades: boolean) {
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), rh = Math.min(grades ? 124 : 100, 820 / l.length), most = Math.max(1, l[0].pts); l.forEach((p, i) => {
      const a = ease(t / 0.5 - (l.length - i) * 0.12), y = top + i * rh, c = colour(v, p), lad = v.ladders.find(q => q.id === p.side); g.globalAlpha = a; const ht = Math.round(rh - 12); g.drawImage(board(1400, ht, '#1b2a8c', 0, false), 30, Math.round(y) - 30); g.save(); const d = 17 * Math.min(1, ht / 130); rr(g, 60 + d, y + d, 1400 - 2 * d, ht - 2 * d, 12); g.clip(); g.fillStyle = c; g.globalAlpha = a * 0.34; g.fillRect(60, y, 1400 * (p.pts / most) * ease((t - 0.6) / 1.4), rh - 10); g.restore(); g.globalAlpha = a;
      g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `400 44px ${DISP}`; g.fillText(String(i + 1), 116, y + rh / 2 + 10); badge(g, p.icon, c, 184, y + rh / 2 - 4, Math.min(38, rh * 0.38)); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `900 38px ${TEXT}`; g.fillText(p.name, 244, y + rh / 2 + 8, 480); g.textAlign = 'right'; g.font = `400 46px ${DISP}`; g.fillText(num(Math.round(p.pts * ease((t - 0.6) / 1.4))), grades ? 1210 : 1420, y + rh / 2 + 11, 300);
      if (!grades && v.solo && lad) { g.font = `800 28px ${TEXT}`; g.fillStyle = lad.won ? C.gold : '#ffb3b8'; g.fillText(lad.won ? `+${num(lad.won)} this climb` : 'Fell off', 1130, y + rh / 2 + 6, 330); } g.globalAlpha = 1;
    });
    if (grades) l.forEach((p, i) => { const at = lands(i, l.length, 2.2); if (t > at) this.once('g' + i, () => slam(p.grade)); const y = top + i * rh, put = (part: 'light' | 'letter') => stamp(g, p.grade, 1335, y + rh / 2 - 5, rh * 0.72, t - at, i, part); g.save(); rr(g, 60, y, 1400, rh - 10, 20); g.clip(); put('light'); g.restore(); put('letter'); }); // the light stays in its own row
  }
  over(g: G2, v: View, t: number) {
    fetchLetters(); const l = v.players.slice().sort((a, b) => b.pts - a.pts), stars = l.filter(p => p.pts === l[0].pts).map(p => p.name), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); g.textAlign = 'center';
    this.word(g, v.solo ? `${stars.join(' and ')} ${stars.length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, 760, 125, 104, 1360); g.fillStyle = C.cream; g.font = `900 38px ${TEXT}`; g.fillText(v.solo ? 'Over the moon! The higher the score, the better the letter' : `${v.sides[0].name} ${num(v.sides[0].score)}, ${v.sides[1].name} ${num(v.sides[1].score)}. Best climber: ${stars.join(' and ')}`, 760, 186, 1360); this.table(g, v, t, 222, true);
    for (let k = 0; k < 10; k++) if (t > 1 + k * 0.7) this.once('fw' + k, () => this.burst(150 + Math.random() * 1250, 160 + Math.random() * 260, 30, 1.1));
  }
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 634, m = v.settings.teams; g.textAlign = 'center'; this.word(g, 'Over the Moon', 640, 220, 128, 1090); g.font = `900 36px ${TEXT}`; g.fillStyle = C.cream; g.fillText("The ladder with no top. Just don't go over.", 640, 284, 1090);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 90, 1110, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, COLOURS[n], v.players.filter(p => p.side === s.id), 90 + n * 565, 545, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) this.tag(g, `Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 640, 812, C.cream, C.ink, 30); }
    if (!this.seats || this.spoke.i < 0) this.seats = null; const ms = calm ? 0 : this.clock * 1000, turn = HOSTS[Math.floor(this.clock / 4) % 3]; HOSTS.forEach((h, n) => present(g, h, 360 + n * 280, 1092, 268, ms, false, h === turn)); g.drawImage(cloud(0), 60, 1006, 1160, 140);
    g.drawImage(board(PW + 20, 916), P - 40, 94); lights(g, P - 10, 124, PW + 20, 916, ms);
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), P + 28, 160, 250, 250); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 306, 200); g.fillStyle = C.gold; g.font = `900 92px ${TEXT}`; g.fillText(i.code, P + 302, 300, 310); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 306, 350, 310); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 306, 390); }
    else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 280); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.drawImage(board(w, 462, '#1b2a8c', parseInt(c.slice(1), 16)), x - 30, 316 - 30); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; g.fillText(head, x + w / 2, 366, w - 50); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 490); }
    const rows = Math.ceil(8 / cols), rh = Math.min(88, 360 / (cols === 1 ? Math.max(4, l.length) : rows)); l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 400 + (k % rows) * rh, R = Math.min(36, rh / 2 - 3); badge(g, p.icon, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 ${Math.min(33, rh * 0.62)}px ${TEXT}`; g.fillText(p.name, px + R * 2 + 16, y + rh / 2 + 11, w / cols - (p.bot ? 268 : 160)); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 44, y + rh / 2 + 8); } });
  }
}
/** how many lines wrap() will use */
function lines(g: G2, t: string, w: number) { let n = 1, line = ''; for (const x of t.split(/\s+/)) { const k = line ? line + ' ' + x : x; if (line && g.measureText(k).width > w) { n++; line = x; } else line = k; } return n; }
/** what they are called, by number: engine.ts THINGS */
export const THING = ['bamboo sticks', 'snowballs', 'stotties'];
const kept = new Map<string, HTMLCanvasElement>();
function small(k: string, w: number, h: number, f: (g: G2) => void) { let c = kept.get(k); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); kept.set(k, c); } return c; }
const lantern = () => small('lantern', 96, 120, g => { const q = g.createRadialGradient(48, 66, 4, 48, 66, 48); q.addColorStop(0, 'rgba(255,220,120,.95)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 120); g.fillStyle = '#ffe9a8'; rr(g, 30, 42, 36, 46, 8); g.fill(); g.strokeStyle = '#5a3a14'; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(48, 42); g.lineTo(48, 88); g.stroke(); g.fillStyle = '#5a3a14'; g.fillRect(24, 86, 48, 9); g.beginPath(); g.moveTo(24, 44); g.lineTo(48, 24); g.lineTo(72, 44); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(48, 20, 8, 0, 7); g.stroke(); });
/** a presenter's present, in their colour with their initial on it */
export const parcel = (who: Host): HTMLCanvasElement => kitAt('present' + HOSTS.indexOf(who), 168) || flatParcel(who);
/** until the picture has arrived */
const flatParcel = (who: Host) => small('parcel' + who, 120, 120, g => { const c = HOSTC[who]; g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, 8, 30, 104, 86, 14); g.fill(); g.fillStyle = c; rr(g, 13, 35, 94, 76, 10); g.fill(); g.fillStyle = 'rgba(0,0,40,.16)'; g.fillRect(74, 35, 33, 76); g.fillStyle = C.gold; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(60 + s * 19, 22, 20, 12, s * -0.45, 0, 7); g.fill(); }); g.fillRect(13, 35, 94, 10); g.beginPath(); g.arc(60, 28, 9, 0, 7); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 58px ${TEXT}`; g.fillText(NAME[who][0], 60, 100); });
