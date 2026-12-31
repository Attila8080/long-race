// Ticked Off! on the TV: Tock the giant stopwatch on the left, always, and on the right whatever is being asked, bought, wound or won.
// Draws only from the view everyone may see. Round about everything is timed from the phase's start, so every screen shows the same.
import { rr, wrap, qrCanvas, brief, W, H, type G2 } from '../party/stage';
import { act, badge } from '../party/cast';
import { stamp, lands, fetchLetters } from '../party/stamp';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { KINDS, RED, type PubPlayer, type View } from './engine';
import { cue } from './lines';
import { sounds, tune, tick, pip, rewind, land, slam, speak, inRed, cheer } from './sound';
import { SCENE, C, ANS, DISP, TEXT, backdrop, sign, watch, type Face } from './scene';

export const COLOURS = ['#ff8a7a', '#7cb8ff', '#ffd166', '#ff9ecb', '#a5e075', '#c9adff', '#ffb067', '#83e2d6'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo ? COLOURS[v.players.indexOf(p) % 8] : p.side === 'A' ? COLOURS[0] : p.side === 'B' ? COLOURS[1] : C.dim);
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
export const secs = (n: number, d = 1) => n.toFixed(d);
export const LETTER = 'ABCD';
/** seconds on the stopwatch at this moment */
export const leftNow = (v: View, now: number) => (v.from ? Math.max(0, v.clock - Math.max(0, Math.min(now - v.from, 8 * v.sec))) : v.clock) / v.sec;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), clamp = (x: number) => Math.max(0, Math.min(1, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/** the stopwatch, and the right-hand side */
const WX = 445, WY = 628, WR = 350, X0 = 890, XW = 980;
interface Bit { x: number; y: number; vx: number; vy: number; r: number; s: number; c: string; life: number }

export class TickedTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; fired = new Set<string>(); bits: Bit[] = []; at = 0; clock = 0; heat = 0;
  /** seconds the stopwatch shows: it takes a moment to wind up to more */ disp = 0; crown = 0; turned = 0; note = 0; noted = -9; spoke = ''; talked = -9; said = 0;
  once(key: string, f: () => void) { key = this.at + '/' + key; if (this.fired.has(key)) return; if (this.fired.size > 900) this.fired.clear(); this.fired.add(key); f(); }
  burst(x: number, y: number, n: number, power = 1) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = (160 + Math.random() * 460) * power; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 260 * power, r: a, s: 9 + Math.random() * 12, c: COLOURS[i % 8], life: 1 + Math.random() }); } if (this.bits.length > 180) this.bits.splice(0, this.bits.length - 180); }

  /** with no TV: a phone shows Tock, and the whole stage when there is a table to read */
  frame(v: View, me: Watcher): Rect | null { if (me.busy) return null; const k = v.phase.k; return ['ask', 'show', 'wind', 'wound', 'saved', 'dead', 'gasp'].includes(k) ? [0, 110, 890, 900] : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; }
    const ph = v.phase, now = i.now, k = ph.k; this.at = 'at' in ph ? ph.at : 0; const t = 'at' in ph ? (now - ph.at) / v.sec : 0; this.clock += i.dt;
    const red = inRed(v) || (k === 'ask' && leftNow(v, now) <= RED); this.heat += ((red ? 1 : 0) - this.heat) * Math.min(1, i.dt * 4); if (this.heat < 0.01) this.heat = 0; if (this.heat > 0.99) this.heat = 1;
    const beat = Math.pow(1 - ((this.clock * 1.6) % 1), 2); backdrop(g, this.heat, red && !calm ? beat : 0);
    const say = cue(v), id = this.at + k; if (say && t < 3 && this.spoke !== id && t > 0.35) { this.spoke = id; this.talked = this.clock; this.said = say.t.length / 14; if (!i.quiet) speak(v, !!i.fx); }
    if (k === 'lobby') { this.lobby(g, v, i); this.confetti(g, i.dt); return; }
    if (k === 'over') { this.over(g, v, t); this.confetti(g, i.dt); return; }
    this.tock(g, v, i, t, red); if (say && this.spoke === id && this.clock - this.talked < Math.max(3, this.said + 1.4) && k !== 'show') this.bubble(g, say.t);
    switch (k) {
      case 'intro': this.intro(g, v, t); break; case 'card': this.card(g, v, t); break;
      case 'dead': case 'deadshow': this.dead(g, v, now, t); break;
      case 'ask': case 'show': this.ask(g, v, now, t); break;
      case 'wind': case 'wound': this.wind(g, v, t); break; case 'gasp': case 'saved': this.gasp(g, v, now, t); break;
      case 'done': this.table(g, v, t); break;
    }
    this.confetti(g, i.dt);
  }
  confetti(g: G2, dt: number) { for (const b of this.bits = this.bits.filter(b => (b.life -= dt) > 0)) { b.vy += 800 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += 5 * dt; g.save(); g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c; g.translate(b.x, b.y); g.rotate(b.r); g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5); g.restore(); } }

  // ---------- Tock ----------
  tock(g: G2, v: View, i: TvInfo, t: number, red: boolean) {
    const k = v.phase.k, d = v.dead, real = leftNow(v, i.now), n = v.note; let face: Face = 'smug', cover = 0, text = '', hand = 0, look = 0.8;
    // time won back is held for a breath, then the hand spins up to it
    if (n && n.n !== this.note) { this.note = n.n; if (t < 2) { this.noted = this.clock; this.once('note', () => { rewind(n.secs); this.burst(WX, WY - 90, 46); }); } }
    if (real > this.disp + 0.12 && this.clock - this.noted < 4) { if (this.clock - this.noted > 0.35) this.disp = Math.min(real, this.disp + Math.max(6, (n ? n.secs : 5) * 1.6) * i.dt); } else this.disp = real;
    hand = this.disp; text = secs(this.disp).padStart(4, '0');
    if (k === 'dead' && d) {
      const s = (i.now - d.start) / v.sec, shut = s >= d.peek, end = d.target + 3.5; hand = Math.max(0, Math.min(s, end)); text = s < 0 ? '00.0' : shut ? '??.?' : secs(s).padStart(4, '0'); cover = shut ? ease((s - d.peek) / 0.25) : 0; face = s < 0 ? 'sly' : 'smug';
      if (s < 0 && s > -3) { const c = Math.ceil(-s); this.once('go' + c, () => pip(c + 1)); } if (s >= 0) this.once('gogo', () => pip(1)); if (s >= 0 && s < d.peek) this.once('d' + Math.floor(s), () => tick(Math.floor(s), false));
      if (shut && s < end) { const wrong = Math.floor((s - d.peek) * [1, 1.18, 0.83, 1.3, 0.74][v.round % 5]); if (v.round) this.once('fib' + wrong, () => tick(wrong, false)); } // from the second round on he ticks at the wrong speed
    } else if (k === 'deadshow' && d) { hand = d.target; text = secs(d.target).padStart(4, '0'); face = d.best && Math.abs(d.press![d.best] - d.target) <= 0.05 ? 'shock' : 'happy'; }
    else if (k === 'ask') {
      const s = Math.ceil(real), run = i.now >= v.from; face = real <= 0 ? 'shock' : real <= 5 ? 'panic' : red ? 'worry' : v.ask!.n % 5 === 4 ? 'sly' : 'smug'; if (run && real > 0) this.once('s' + s, () => { tick(s, red); if (s <= 3) pip(s); });
    } else if (k === 'show') face = v.ask!.won ? 'shock' : real <= 0 ? 'happy' : red ? 'worry' : v.ask!.first ? 'worry' : 'happy';
    else if (k === 'wind') { face = 'panic'; look = 0; } else if (k === 'wound') face = v.wind!.secs ? 'shock' : 'smug'; else if (k === 'gasp') { face = 'sly'; text = '00.0'; } else if (k === 'saved') face = 'shock'; else if (k === 'done') { face = 'happy'; } else if (k === 'intro' || k === 'card') look = 0.4;
    const spin = k === 'wind' && v.wind ? v.wind.total : this.clock - this.noted < 1.4 && n && n.n === this.note ? this.turned + i.dt * 40 : this.turned; this.turned += (spin - this.turned) * Math.min(1, i.dt * 6); this.crown = this.turned * 0.07;
    const shake = calm ? 0 : k === 'wind' ? 7 : k === 'ask' && red && i.now >= v.from ? (real < 4 ? 6 : 3) : k === 'show' && real <= 0 && t < 0.9 ? 10 : 0, x = WX + Math.sin(this.clock * 61) * shake, y = WY + Math.cos(this.clock * 53) * shake;
    watch(g, x, y, WR, { secs: hand, text, face, crown: this.crown, red: red || (k === 'show' && real <= 0), cover, look, time: calm ? 1 : this.clock, talk: this.clock - this.talked < this.said });
    if (n && k !== 'wound' && this.clock - this.noted < 2.6 && this.noted > 0) { // who put it back, and how much
      const a = this.clock - this.noted, who = v.players.find(p => p.rid === n.who), z = calm ? 1 : a < 0.2 ? 1.6 - a * 3 : 1; g.save(); g.translate(WX, 196 - 0); g.scale(z, z); this.word(g, `+${n.secs} second${n.secs > 1 ? 's' : ''}`, 0, 0, 84, 780, '#dfffe9', '#2fd888'); g.restore();
      const s = n.how === 'wound' ? 'All wound up!' : `${who ? who.name : 'Somebody'} ${n.how === 'won' ? 'wins time back' : n.how === 'free' ? 'uses the free five' : `pays ${num(v.price)}`}!`; this.tag(g, s, WX, 262, C.good, '#fff', 34);
    } else if (red && k === 'ask' && v.next && i.now >= v.from) this.tag(g, v.ask!.red ? `Get it right: +${v.next} s` : 'Last ten seconds!', WX, 66, C.red, '#fff', 38);
  }
  bubble(g: G2, s: string) { const w = 760, x = WX - w / 2; g.font = `800 34px ${TEXT}`; const n = g.measureText(s).width > w - 70 ? 2 : 1, h = 44 + n * 42; g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, x + 5, 36, w, h, 26); g.fill(); g.fillStyle = C.cream; rr(g, x, 28, w, h, 26); g.fill(); g.beginPath(); g.moveTo(WX + 70, 26 + h); g.lineTo(WX + 105, 60 + h); g.lineTo(WX + 118, 26 + h); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; wrap(g, s, WX, 28 + 54, w - 60, 42, 2); }
  tag(g: G2, s: string, x: number, y: number, c: string, ink = C.ink, size = 30, most = 800) { g.font = `900 ${size}px ${TEXT}`; g.textAlign = 'center'; const w = Math.min(most, g.measureText(s).width + size * 1.3); g.fillStyle = c; rr(g, x - w / 2, y - size * 1.05, w, size * 1.6, size * 0.45); g.fill(); g.fillStyle = ink; g.fillText(s, x, y + size * 0.08, w - size * 0.8); }
  word(g: G2, s: string, x: number, y: number, size: number, w: number, a = '#fffbe6', b = C.gold) { g.textAlign = 'center'; g.font = `400 ${size}px ${DISP}`; const m = g.measureText(s).width; if (m > w) g.font = `400 ${Math.floor((size * w) / m)}px ${DISP}`; g.lineJoin = 'round'; g.strokeStyle = '#06202a'; g.lineWidth = size * 0.17; g.strokeText(s, x, y + size * 0.04); const q = g.createLinearGradient(0, y - size * 0.8, 0, y); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillText(s, x, y); }

  // ---------- the question ----------
  ask(g: G2, v: View, now: number, t: number) {
    const a = v.ask!, open = v.phase.k === 'show', live = open || now >= a.open, two = a.a.length === 2, mid = X0 + XW / 2; sign(g, X0, 34, XW, 262);
    g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `900 30px ${TEXT}`; g.fillText(`${KINDS[v.kind].name}${v.double ? '. Double points' : ''}`, X0 + 40, 88, 620); g.textAlign = 'right'; g.fillStyle = C.dim; g.fillText(`Round ${v.round + 1} of ${v.rounds}`, X0 + XW - 40, 88);
    g.textAlign = 'center'; g.fillStyle = C.cream; let s = 62; g.font = `900 ${s}px ${TEXT}`; while (s > 42 && g.measureText(a.q).width > (XW - 90) * 1.75) { s -= 2; g.font = `900 ${s}px ${TEXT}`; } const one = g.measureText(a.q).width <= XW - 90; wrap(g, a.q, mid, one ? 206 : 172, XW - 80, s * 1.14, 2);
    const bh = two ? 262 : 148, bw = (XW - 24) / 2, top = 330; a.a.forEach((x, i) => {
      const bx = X0 + (i % 2) * (bw + 24), y = top + Math.floor(i / 2) * (bh + 22), pop = live ? ease((open ? 9 : (now - a.open) / v.sec) / 0.16) : 0, right = open && i === a.right, off = open && !right, c = ANS[i]; g.save(); g.translate(bx + bw / 2, y + bh / 2); const z = right && !calm ? 1 + 0.05 * Math.exp(-t * 4) * Math.cos(t * 20) : 0.94 + 0.06 * pop; g.scale(z, z); g.translate(-bw / 2, -bh / 2);
      g.globalAlpha = off ? 0.32 : live ? 1 : 0.45; sign(g, 0, 0, bw, bh, live ? c : '#24505a', right ? '#ffffff' : live ? '#ffffff55' : '#ffffff22', 30); g.globalAlpha = off ? 0.6 : 1;
      if (live) { g.fillStyle = 'rgba(0,0,0,.26)'; g.beginPath(); g.arc(62, two ? 62 : bh / 2, 36, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `400 42px ${DISP}`; g.fillText(right ? '✓' : LETTER[i], 62, (two ? 62 : bh / 2) + 15); let z2 = two ? 54 : 46; g.font = `900 ${z2}px ${TEXT}`; const wide = two ? bw - 50 : bw - 130, cx = two ? bw / 2 : 104 + (bw - 124) / 2; while (z2 > 32 && g.measureText(x).width > wide * (two ? 1.7 : 1.6)) { z2 -= 2; g.font = `900 ${z2}px ${TEXT}`; } const l1 = g.measureText(x).width <= wide; g.lineJoin = 'round'; wrap(g, x, cx, bh / 2 + (two ? 24 : 0) + (l1 ? z2 * 0.34 : -z2 * 0.2), wide, z2 * 1.08, 2); }
      g.restore();
      if (open) { const who = v.players.filter(p => a.ans![p.rid] && a.ans![p.rid].a === i); who.forEach((p, q) => badge(g, p.icon, colour(v, p), bx + bw - 34 - q * 50, y + bh - 14, 25)); }
    });
    if (open && a.why) this.tag(g, a.why, mid, 268, C.cream, C.ink, 30, XW - 60); else if (!live) { const s2 = Math.ceil((a.open - now) / v.sec * 2.4); this.tag(g, s2 > 0 ? 'Get ready' : 'Go!', mid, 268, C.gold, C.ink, 32); }
    this.crew(g, v, now, t);
  }
  /** everybody along the bottom, with who has pressed and what it was worth */
  crew(g: G2, v: View, now: number, t: number) {
    const n = v.players.length, a = v.ask, open = v.phase.k === 'show' && a, top = Math.max(...v.players.map(p => p.pts)); const y0 = 984;
    if (v.sides.length) { v.sides.forEach((s, i) => { const w = (XW - 24) / 2, x = X0 + i * (w + 24); g.fillStyle = COLOURS[i]; rr(g, x, 676, w, 58, 18); g.fill(); g.fillStyle = C.ink; g.textAlign = 'left'; g.font = `900 34px ${TEXT}`; g.fillText(s.name, x + 24, 717); g.textAlign = 'right'; g.font = `400 36px ${DISP}`; g.fillText(num(s.score), x + w - 22, 718); }); }
    const order = v.solo ? v.players : v.players.slice().sort((p, q) => (p.side < q.side ? -1 : p.side > q.side ? 1 : 0)), gap = Math.min(200, XW / n), x0 = X0 + XW / 2 - ((n - 1) * gap) / 2; order.forEach((p, i) => {
      const x = x0 + i * gap, c = colour(v, p), w = gap - 10, done = v.done.includes(p.rid), got = open ? a!.got![p.rid] : null, mood = open ? (got ? (got.ok ? 'happy' : 'sad') : 'idle') : done ? 'idle' : 'think', fh = v.sides.length ? 176 : 226;
      act(g, p.icon, c, mood, x, y0 - 56, Math.min(fh, gap * 1.62), calm ? 0 : this.clock * 1000, i, false);
      g.fillStyle = C.ink; rr(g, x - w / 2 - 3, y0 - 73, w + 6, 98, 16); g.fill(); g.fillStyle = c; rr(g, x - w / 2, y0 - 70, w, 92, 14); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `900 26px ${TEXT}`; g.fillText(brief(g, p.name, w - 12), x, y0 - 38, w - 10); g.font = `400 34px ${DISP}`; g.fillText(num(p.pts), x, y0 + 6, w - 10);
      if (v.solo && p.pts === top && top > 0) { g.fillStyle = C.gold; g.beginPath(); const q = y0 - 66, z = x - w / 2 + 22; g.moveTo(z - 21, q); g.lineTo(z - 25, q - 24); g.lineTo(z - 11, q - 13); g.lineTo(z, q - 30); g.lineTo(z + 11, q - 13); g.lineTo(z + 25, q - 24); g.lineTo(z + 21, q); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); }
      if (done && !open) this.tag(g, 'In!', x + w / 2 - 26, y0 - 84, C.good, '#fff', 25);
      if (got) { const q = calm ? 1 : ease(t / 0.35), y = (v.sides.length ? 782 : 736) - q * 6; this.tag(g, got.n > 0 ? `+${got.n}` : got.n ? `−${-got.n}` : '0', x, y, got.ok ? C.good : C.red, '#fff', 32, w + 8); if (got.ok) { g.font = `900 25px ${TEXT}`; const s = secs(got.s, 2) + ' s', first = a!.first === p.rid; this.tag(g, (first ? '1st ' : '') + s, x, y0 - 84, first ? C.gold : 'rgba(6,30,40,.85)', first ? C.ink : '#fff', 24, w + 8); } }
      else if (!open && p.streak >= 3) this.tag(g, `${p.streak} in a row`, x, y0 + 28, C.gold, C.ink, 20, w);
    });
  }

  // ---------- the other moments ----------
  intro(g: G2, v: View, t: number) { const a = ease(t / 0.5), mid = X0 + XW / 2; g.globalAlpha = a; g.textAlign = 'center'; this.word(g, 'Ticked Off!', mid, 200 + (1 - a) * 40, 128, XW - 20); g.fillStyle = C.cream; g.font = `900 40px ${TEXT}`; g.fillText(v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, mid, 270, XW); [['100', 'for a right answer, and up to 100 more for being quick'], ['−50', 'for a wrong one. With only two answers, −100'], ['+5', 'seconds back, if you\'re clever in the last ten']].forEach(([big, s], i) => { const q = ease((t - 0.8 - i * 0.7) / 0.4), y = 330 + i * 160; g.globalAlpha = q; sign(g, X0 + (1 - q) * 90, y, XW, 136); g.fillStyle = [C.good, C.red, C.gold][i]; g.textAlign = 'center'; g.font = `400 66px ${DISP}`; g.fillText(big, X0 + 130 + (1 - q) * 90, y + 92, 200); g.fillStyle = C.cream; g.textAlign = 'left'; g.font = `800 38px ${TEXT}`; wrap(g, s, X0 + 262 + (1 - q) * 90, y + (g.measureText(s).width > XW - 320 ? 60 : 82), XW - 320, 44, 2); }); g.globalAlpha = 1; this.row(g, v, 940); }
  row(g: G2, v: View, y: number, lit: string[] = []) { const n = v.players.length, gap = Math.min(122, XW / n); v.players.forEach((p, i) => { const x = X0 + XW / 2 + (i - (n - 1) / 2) * gap; badge(g, p.icon, colour(v, p), x, y, 46); if (lit.includes(p.rid)) this.tag(g, '✓', x + 34, y + 38, C.good, '#fff', 26); }); }
  card(g: G2, v: View, t: number) { const a = ease(t / 0.4), mid = X0 + XW / 2, k = KINDS[v.kind]; g.globalAlpha = a; sign(g, X0, 250, XW, 420, v.double ? '#8a1530' : C.panel); g.fillStyle = C.gold; g.textAlign = 'center'; g.font = `900 46px ${TEXT}`; g.fillText(`Round ${v.round + 1} of ${v.rounds}`, mid, 340); this.word(g, k.name, mid, 480, 112, XW - 90); g.fillStyle = C.cream; g.font = `800 44px ${TEXT}`; wrap(g, k.line, mid, 570, XW - 100, 52, 2); g.globalAlpha = 1; this.tag(g, `${v.full / v.sec} seconds on the clock`, mid, 760, C.gold, C.ink, 42); this.row(g, v, 900); }
  dead(g: G2, v: View, now: number, t: number) {
    const d = v.dead!, mid = X0 + XW / 2, told = v.phase.k === 'deadshow'; sign(g, X0, 60, XW, 190); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `900 40px ${TEXT}`; g.fillText('Dead on', mid, 122); g.fillStyle = C.cream; g.font = `900 50px ${TEXT}`; g.fillText(told ? `It should have been ${d.target} seconds` : `Press STOP at exactly ${d.target} seconds`, mid, 200, XW - 60);
    if (!told) { this.word(g, secs(d.target, 2), mid, 530, 230, XW - 60); this.tag(g, now < d.start ? 'Phones ready…' : `Tock hides after ${d.peek} seconds. Keep counting!`, mid, 640, C.cream, C.ink, 38); this.row(g, v, 800, v.done); g.fillStyle = C.dim; g.textAlign = 'center'; g.font = `800 34px ${TEXT}`; g.fillText('The nearest wins a free five seconds for later', mid, 940, XW); return; }
    const l = v.players.slice().sort((p, q) => (p.rid in d.press! ? Math.abs(d.press![p.rid] - d.target) : 99) - (q.rid in d.press! ? Math.abs(d.press![q.rid] - d.target) : 99)), rh = Math.min(96, 620 / l.length); l.forEach((p, i) => { const q = ease((t - 0.3 - (l.length - i) * 0.16) / 0.3); if (q <= 0) return; this.once('l' + i, () => land(l.length - i)); const y = 280 + i * rh, has = p.rid in d.press!, off = has ? d.press![p.rid] - d.target : 0, best = p.rid === d.best; g.globalAlpha = q; sign(g, X0, y, XW, rh - 12, best ? '#2a7a4d' : C.panel, colour(v, p), 20); const m = y + (rh - 12) / 2; badge(g, p.icon, colour(v, p), X0 + 62, m + 2, Math.min(34, rh * 0.36)); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `900 36px ${TEXT}`; g.fillText(brief(g, p.name, 260), X0 + 118, m + 13, 260); g.textAlign = 'right'; g.font = `400 40px ${DISP}`; g.fillText(has ? secs(d.press![p.rid], 2) : '–', X0 + 560, m + 14); g.fillStyle = Math.abs(off) <= 0.05 && has ? '#8dffb9' : C.dim; g.font = `800 32px ${TEXT}`; g.fillText(!has ? 'no press' : Math.abs(off) < 0.005 ? 'perfect!' : `${secs(Math.abs(off), 2)} ${off > 0 ? 'late' : 'early'}`, X0 + 765, m + 12, 190); g.fillStyle = C.gold; g.font = `400 38px ${DISP}`; g.fillText(d.pts![p.rid] ? '+' + d.pts![p.rid] : '0', X0 + XW - 36, m + 14); g.globalAlpha = 1; });
    const b = v.players.find(p => p.rid === d.best); if (b && t > 1.8) { this.once('b', () => { cheer(); this.burst(mid, 330, 40); }); this.tag(g, `${b.name} wins a free five seconds!`, mid, 280 + l.length * rh + 46, C.gold, C.ink, 40, XW); }
  }
  wind(g: G2, v: View, t: number) {
    const w = v.wind!, mid = X0 + XW / 2, told = v.phase.k === 'wound', f = clamp(w.total / w.need), go = t > 1.5; sign(g, X0, 100, XW, 760, '#7a1020'); this.word(g, told ? (w.secs ? `+${w.secs} seconds!` : 'Not a peep') : go ? 'Wind it up!' : 'Ten seconds!', mid, 260, 120, XW - 80); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `900 42px ${TEXT}`; g.fillText(told ? (w.best ? `Fastest thumb: ${(v.players.find(p => p.rid === w.best) || { name: '' }).name}` : 'Nobody wound it') : 'Tap your phone as fast as you can. Everybody!', mid, 335, XW - 80);
    // the spring: a bar of coils that fills up
    const bx = X0 + 70, bw = XW - 140, by = 420, bh = 150; g.fillStyle = '#2c050c'; rr(g, bx, by, bw, bh, 40); g.fill(); g.save(); rr(g, bx + 10, by + 10, Math.max(60, (bw - 20) * f), bh - 20, 32); g.clip(); g.fillStyle = g.createLinearGradient(bx, 0, bx + bw, 0); (g.fillStyle as CanvasGradient).addColorStop(0, C.orange); (g.fillStyle as CanvasGradient).addColorStop(1, '#ffe27a'); g.fillRect(bx, by, bw, bh); g.strokeStyle = 'rgba(120,40,0,.55)'; g.lineWidth = 12; g.beginPath(); const step = 46 - 20 * f; for (let x = bx - 40; x < bx + bw * f + 40; x += step) { g.moveTo(x, by + bh); g.lineTo(x + 30, by); } g.stroke(); g.restore(); g.strokeStyle = C.gold; g.lineWidth = 8; rr(g, bx, by, bw, bh, 40); g.stroke();
    for (let s = 1; s <= 6; s++) { g.fillStyle = (told ? w.secs || 0 : Math.round(f * 6)) >= s ? C.gold : 'rgba(255,255,255,.55)'; g.font = `400 38px ${DISP}`; g.textAlign = s === 6 ? 'right' : 'center'; g.fillText(`+${s}`, bx + (bw * s) / 6, by + bh + 52); } this.row(g, v, 740);
  }
  gasp(g: G2, v: View, now: number, t: number) {
    const mid = X0 + XW / 2, saved = v.phase.k === 'saved', left = Math.max(0, (v.until - now) / v.sec); sign(g, X0, 150, XW, 640, saved ? '#1c6b45' : '#7a1020'); if (saved) { this.word(g, "It's going again!", mid, 330, 110, XW - 90); const n = v.note, p = n && v.players.find(q => q.rid === n.who); if (p && n) { act(g, p.icon, colour(v, p), 'happy', mid, 730, 330, calm ? 0 : this.clock * 1000, 1); this.tag(g, `${p.name} ${n.how === 'free' ? 'used the free five seconds' : `paid ${num(v.price)} points`}`, mid, 420, C.cream, C.ink, 40, XW - 80); } return; }
    const beat = calm ? 1 : 1 + 0.05 * Math.pow(1 - (t % 1), 3); g.save(); g.translate(mid, 310); g.scale(beat, beat); this.word(g, 'It stopped!', 0, 0, 122, XW - 90); g.restore(); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `900 46px ${TEXT}`; g.fillText(`Who will pay ${num(v.price)} points for five more seconds?`, mid, 400, XW - 80); const p = v.players.find(q => q.rid === v.free && !v.bought.includes(q.rid)); if (p) this.tag(g, `${p.name} has a free five!`, mid, 478, C.gold, C.ink, 38); this.word(g, ['Going…', 'Going…', 'Going…', 'Gone'][Math.min(3, Math.floor(t / 1.6))], mid, 610, 84, XW); g.fillStyle = '#2c050c'; rr(g, X0 + 80, 680, XW - 160, 40, 20); g.fill(); g.fillStyle = C.gold; rr(g, X0 + 80, 680, Math.max(40, (XW - 160) * clamp(left / 5)), 40, 20); g.fill(); this.row(g, v, 900);
  }
  /** the scores after a round, highest at the top, with what this round brought */
  table(g: G2, v: View, t: number) {
    const mid = X0 + XW / 2, l = v.players.slice().sort((a, b) => b.pts - a.pts), top = v.sides.length ? 250 : 190; this.word(g, "Time's up!", mid, 130, 100, XW); if (v.sides.length) this.tag(g, `${v.sides[0].name} ${num(v.sides[0].score)}      ${v.sides[1].name} ${num(v.sides[1].score)}`, mid, 200, C.cream, C.ink, 42, XW);
    const rh = Math.min(100, (850 - top) / l.length); l.forEach((p, i) => { const q = ease((t - 0.3 - i * 0.1) / 0.4), y = top + i * rh, m = y + (rh - 12) / 2; g.globalAlpha = q; sign(g, X0 + (1 - q) * 120, y, XW, rh - 12, C.panel, colour(v, p), 20); if (q > 0) { g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `400 40px ${DISP}`; g.fillText(String(i + 1), X0 + 46, m + 14); badge(g, p.icon, colour(v, p), X0 + 116, m + 2, Math.min(34, rh * 0.36)); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `900 36px ${TEXT}`; g.fillText(brief(g, p.name, 300), X0 + 172, m + 13, 300); g.textAlign = 'right'; g.fillStyle = p.gain < 0 ? '#ff9b9b' : '#8dffb9'; g.font = `900 32px ${TEXT}`; g.fillText(p.gain < 0 ? `−${-p.gain}` : `+${num(p.gain)}`, X0 + 690, m + 12); g.fillStyle = C.cream; g.font = `400 42px ${DISP}`; g.fillText(num(p.pts), X0 + XW - 36, m + 15); } g.globalAlpha = 1; });
    const f = v.players.filter(p => p.avg).sort((a, b) => a.avg - b.avg)[0]; if (f && t > 1) this.tag(g, `Quickest so far: ${f.name}, ${secs(f.avg)} s an answer`, mid, 906, C.gold, C.ink, 34, XW); if (v.gained && t > 1.6) this.tag(g, `You squeezed out ${v.gained} extra seconds`, mid, 970, C.good, '#fff', 34, XW);
  }
  over(g: G2, v: View, t: number) {
    fetchLetters(); watch(g, 1640, 660, 235, { secs: 0, text: '00.0', face: 'shock', time: calm ? 1 : this.clock, look: -1, talk: this.clock - this.talked < this.said }); if (this.clock - this.talked < 5) { const s = cue(v)!.t; sign(g, 1330, 60, 560, 130, C.cream, C.gold); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 32px ${TEXT}`; wrap(g, s, 1610, 116, 500, 40, 2); }
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), stars = l.filter(p => p.pts === l[0].pts).map(p => p.name), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); this.word(g, v.solo ? `${stars.join(' and ')} ${stars.length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, 670, 130, 108, 1200);
    g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; g.fillText(v.solo ? 'Beaten by nobody but the clock' : `${v.sides[0].name} ${num(v.sides[0].score)}, ${v.sides[1].name} ${num(v.sides[1].score)}. Top scorer: ${stars.join(' and ')}`, 670, 190, 1200);
    const rh = Math.min(120, 780 / l.length), y0 = 226, most = Math.max(1, l[0].pts); l.forEach((p, i) => { const a = ease(t / 0.5 - (l.length - i) * 0.12), y = y0 + i * rh, m = y + (rh - 12) / 2, c = colour(v, p); g.globalAlpha = a; sign(g, 50, y, 1240, rh - 12, C.panel, c, 20); g.fillStyle = c; g.globalAlpha = a * 0.28; rr(g, 56, y + 6, Math.max(30, 1228 * (p.pts / most) * ease((t - 0.6) / 1.4)), rh - 24, 15); g.fill(); g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `400 44px ${DISP}`; g.fillText(String(i + 1), 104, m + 15); badge(g, p.icon, c, 178, m + 2, Math.min(38, rh * 0.37)); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `900 38px ${TEXT}`; g.fillText(brief(g, p.name, 330), 236, m + (rh > 90 ? 2 : 13), 330); if (rh > 90) { g.fillStyle = C.dim; g.font = `800 26px ${TEXT}`; g.fillText(p.avg ? `${p.right} right, ${secs(p.avg)} s each` : 'none right', 236, m + 34, 400); } g.textAlign = 'right'; g.fillStyle = C.cream; g.font = `400 46px ${DISP}`; g.fillText(num(Math.round(p.pts * ease((t - 0.6) / 1.4))), 1010, m + 16, 300); g.globalAlpha = 1; });
    l.forEach((p, i) => { const at = lands(i, l.length, 2.2); if (t > at) this.once('g' + i, () => slam(p.grade)); const y = y0 + i * rh; g.save(); rr(g, 50, y, 1240, rh - 12, 20); g.clip(); stamp(g, p.grade, 1150, y + rh / 2 - 6, rh * 0.72, t - at, i, 'light'); g.restore(); stamp(g, p.grade, 1150, y + rh / 2 - 6, rh * 0.72, t - at, i, 'letter'); });
    for (let k = 0; k < 9; k++) if (t > 1 + k * 0.7) this.once('fw' + k, () => this.burst(150 + Math.random() * 1500, 160 + Math.random() * 260, 30, 1.1));
  }
  lobby(g: G2, v: View, i: TvInfo) {
    const m = v.settings.teams, P = 1250, PW = 620; this.word(g, 'Ticked Off!', 640, 170, 130, 1080); g.fillStyle = C.cream; g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; g.fillText('One giant stopwatch. Quick answers pay more.', 640, 236, 1080);
    watch(g, 245, 740, 190, { secs: (this.clock * 3) % 60, text: secs((this.clock * 3) % 60).padStart(4, '0'), face: Math.floor(this.clock / 5) % 3 === 2 ? 'sly' : 'smug', look: Math.sin(this.clock * 0.7), time: calm ? 1 : this.clock });
    const lx = 480, lw = 720; if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, lx, lw); else v.sides.forEach((s, n) => this.list(g, v, s.name, COLOURS[n], v.players.filter(p => p.side === s.id), lx + n * (lw / 2 + 5), lw / 2 - 5));
    const lost = v.sides.length && m !== 'random' ? v.players.filter(p => !p.side) : []; if (lost.length) this.tag(g, `Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 640, 1040, C.cream, C.ink, 32, 1150);
    sign(g, P, 60, PW, 960); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), P + 32, 96, 250, 250); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 306, 136, 290); g.fillStyle = C.gold; g.font = `900 92px ${TEXT}`; g.fillText(i.code, P + 302, 236, 296); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 306, 286, 296); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 306, 326); }
    else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 220); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number) {
    sign(g, x, 300, w, 660, C.panel, c); g.fillStyle = c; g.textAlign = 'center'; g.font = `900 38px ${TEXT}`; g.fillText(head, x + w / 2, 360, w - 40); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 470); }
    const rh = Math.min(84, 570 / Math.max(6, l.length)), slim = w < 500; l.forEach((p, k) => { const y = 384 + k * rh, R = Math.min(33, rh / 2 - 3); badge(g, p.icon, colour(v, p), x + 30 + R, y + rh / 2 + 4, R); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 34px ${TEXT}`; g.fillText(p.name, x + 44 + R * 2, y + rh / 2 + 14, w - R * 2 - (p.bot && !slim ? 220 : 70)); if (!slim && (p.bot || p.easy)) { g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText(p.bot ? 'computer' : 'easier', x + w - 32, y + rh / 2 + 12); } });
  }
}
