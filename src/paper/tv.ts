// Paper Chain on the TV: the chain across the top, the question on a card, and the players as paper dolls holding hands along the bottom.
// Draws only from the view everyone may see.
import { put } from '../party/light';
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { FULL, LADDER, SHOTS, clockLeft, finalScore, type PubPlayer, type View } from './engine';
import { colour } from './phone';
import { sounds, speak, ticking, tune, air } from './sound';
import { C, DISP, DH, DW, LOOPS, SCENE, SIDE, TEXT, backdrop, doll, goose, head, loop, scissors, type Mood } from './scene';

const MID = 960, ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const font = (g: G2, s: number, f = DISP) => { g.font = f === DISP ? `400 ${s}px ${DISP}` : `800 ${s}px ${TEXT}`; };
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, f = DISP) { font(g, max, f); const m = g.measureText(t).width, s = m > w ? Math.max(min, Math.floor((max * w) / m)) : max; font(g, s, f); return s; }
function card(g: G2, x: number, y: number, w: number, h: number, c: string = C.paper, r = 26) { g.fillStyle = 'rgba(70,15,30,.24)'; rr(g, x + 5, y + 10, w, h, r); g.fill(); g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); }
/** a torn-off label */
function tag(g: G2, t: string, x: number, y: number, w: number, c: string, ink = '#fff', s = 30) { fit(g, t, w - 24, s, 16, TEXT); const tw = Math.min(w, g.measureText(t).width + 30); g.fillStyle = 'rgba(70,15,30,.25)'; rr(g, x - tw / 2 + 2, y - s * 0.7 + 4, tw, s * 1.42, 10); g.fill(); g.fillStyle = c; rr(g, x - tw / 2, y - s * 0.7, tw, s * 1.42, 10); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(t, x, y + s * 0.35, w - 12); }

export class PaperTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; sec = -1; grown = 0; bits: { x: number; y: number; v: number; r: number; c: string }[] = [];
  /** on a phone with no TV: the paper dolls, the chain and Madam Snip */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (me.busy) return null;
    return k === 'over' || k === 'snip' ? [0, 0, W, H] : [0, 30, W, 1000];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) { sounds(v, this.before, ''); speak(v, this.before); } this.before = v; }
    g.drawImage(backdrop(), 0, 0); const ph = v.phase, now = i.now; if (ph.k !== 'over') this.bits = []; if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    const t = now - ph.at;
    switch (ph.k) {
      case 'intro': this.says(g, v, 'Paper Chain', v.solo ? 'One chain. One of you keeps it.' : `${v.sides[0].name} v ${v.sides[1].name}`, t); this.row(g, v, v.players, now, 60, 1860, 996, () => 'happy'); return;
      case 'roundintro': this.roundIntro(g, v, now, t); return;
      case 'time': this.time(g, v, now, t); return;
      case 'vote': case 'votes': case 'tie': this.vote(g, v, now, t); return;
      case 'snip': this.snip(g, v, now, t); return;
      case 'tapeintro': this.says(g, v, 'Sticky tape!', v.solo ? 'One scrap can be stuck back in' : 'One scrap from each side can be stuck back in', t, 'Five quick questions, all at once, on your phones. Most right wins a place in the chain.'); this.row(g, v, v.players.filter(p => p.out), now, 60, 1860, 996, () => 'idle'); return;
      case 'tape': case 'tapeshow': this.tape(g, v, now, t); return;
      case 'finalintro': case 'back': this.finalIntro(g, v, now, t); return;
      case 'over': this.over(g, v, now, t, i.dt); return;
    }
    if (v.fin) this.final(g, v, now, t); else this.play(g, v, now, t);
  }
  p(v: View, r: string) { return v.players.find(q => q.rid === r)!; }

  // ---------- pieces ----------
  /** players holding hands between x0 and x1, feet at y. The one called on steps forward */
  row(g: G2, v: View, l: PubPlayer[], now: number, x0: number, x1: number, y: number, mood: (p: PubPlayer) => Mood, star = '', tall = 330) {
    if (!l.length) return; const w = Math.min((x1 - x0) / l.length, tall * (DW / DH)), k = w / DW, a = (x0 + x1) / 2 - (w * l.length) / 2;
    const one = (p: PubPlayer, n: number) => {
      const on = p.rid === star, m = mood(p), hop = calm ? 0 : m === 'happy' ? Math.abs(Math.sin(now / 190 + n)) * 14 : Math.sin(now / 700 + n * 0.9) * 4, s = on ? 1.16 : 1, x = a + w * (n + 0.5), h = DH * k * s, c = colour(v, p);
             g.globalAlpha = p.online ? 1 : 0.45; g.save(); g.translate(x, y - hop); g.rotate(calm ? 0 : Math.sin(now / 900 + n * 0.9) * 0.012); put(g, doll(p.doll, c, m, 2), (-DW / 2) * k * s, -h, DW * k * s, (DH + 10) * k * s); g.restore(); g.globalAlpha = 1;
      tag(g, p.online ? p.name : p.name + ' (away)', x, y + 12, Math.max(120, w * 0.98), c, '#fff', Math.max(22, Math.min(32, w * 0.17)));
    };
    // a burst of yellow paper goes behind everybody
    const at = l.findIndex(p => p.rid === star); if (at >= 0) { const h = DH * k * 1.16; g.save(); g.translate(a + w * (at + 0.5), y - h * 0.5); g.rotate(calm ? 0 : now / 4000); g.fillStyle = '#ffe08a'; g.beginPath(); for (let q = 0; q < 32; q++) { const r = (q % 2 ? 0.5 : 0.64) * h; g.lineTo(Math.cos((q * Math.PI) / 16) * r, Math.sin((q * Math.PI) / 16) * r); } g.closePath(); g.fill(); g.restore(); }
    l.forEach((p, n) => { if (p.rid !== star) one(p, n); }); l.forEach((p, n) => { if (p.rid === star) one(p, n); });
  }
  /** those who are out, or the side that is waiting: small, in a box, still answering along */
  box(g: G2, v: View, l: PubPlayer[], title: string, x: number, y: number, w: number, h: number) {
    card(g, x, y, w, h, '#b9794a', 14); g.fillStyle = 'rgba(255,240,215,.16)'; g.fillRect(x + 12, y + 56, w - 24, h - 68); g.textAlign = 'center'; g.fillStyle = C.paper; fit(g, title, w - 30, 28, 16); g.fillText(title, x + w / 2, y + 40);
    if (!l.length) { font(g, 24, TEXT); g.fillStyle = '#f7dcc0'; g.fillText('Empty, so far', x + w / 2, y + h / 2 + 30); return; }
    const cols = l.length > 4 ? 4 : Math.min(l.length, l.length > 2 ? 2 : l.length) || 1, rows = Math.ceil(l.length / cols), cw = (w - 20) / cols, ch = (h - 64) / rows;
    l.forEach((p, n) => { const cx = x + 10 + cw * ((n % cols) + 0.5), cy = y + 58 + ch * Math.floor(n / cols), s = Math.min(ch - 34, cw * 1.2); g.globalAlpha = p.online ? 1 : 0.45; put(g, head(p.doll, colour(v, p), p.out ? 'think' : 'idle'), cx - (s * 130) / 340, cy, (s * 130) / 170, s); font(g, 22, TEXT); g.fillStyle = C.paper; g.textAlign = 'center'; g.fillText(p.name, cx, cy + s + 20, cw - 8); g.globalAlpha = 1; });
  }
  side(v: View, id: string) { return v.sides.find(s => s.id === id)!; }
  /** the strip along the top */
  head(g: G2, v: View, left: string) {
    g.textAlign = 'left'; g.fillStyle = C.ink; fit(g, left, 560, 36, 20); g.fillText(left, 56, 70);
    if (v.solo) { card(g, 1500, 22, 370, 66, C.berry, 18); g.fillStyle = C.paper; font(g, 26, TEXT); g.textAlign = 'left'; g.fillText('To win', 1524, 64); g.textAlign = 'right'; font(g, 38); g.fillText(`${v.total} m`, 1850, 69); }
    else v.sides.forEach((s, n) => { const x = 1290 + n * 296; card(g, x, 22, 280, 66, SIDE[s.id], 18); g.fillStyle = '#fff'; g.textAlign = 'left'; font(g, 28, TEXT); g.fillText(s.name, x + 20, 65, 130); g.textAlign = 'right'; font(g, 34); g.fillText(`${s.total} m`, x + 262, 68); });
  }
  /** a big board with Madam Snip beside it, for the moments between rounds */
  says(g: G2, v: View, title: string, over: string, t: number, under = v.line) {
    const a = ease(t / 450); g.globalAlpha = a; card(g, 560, 90, 1290, 520); g.textAlign = 'center'; g.fillStyle = C.red; fit(g, over, 1180, 40, 24, TEXT); g.fillText(over, 1205, 176); g.fillStyle = C.ink; const s = fit(g, title, 1180, 124, 54); g.fillText(title, 1205, 210 + s * 0.95); font(g, 42, TEXT); wrap(g, under, 1205, 300 + s, 1130, 56, 4); g.globalAlpha = 1;
    goose(g, 260 - (1 - a) * 500, 770, 690, 0.25 + (calm ? 0 : Math.max(0, Math.sin(t / 260)) * 0.7), true);
  }
  clock(g: G2, ms: number, x: number, y: number, r: number, secs: number, on: boolean) {
    const s = Math.ceil(ms / 1000), low = s <= 10; if (on && low && s !== this.sec && s > 0) ticking(s); this.sec = s;
    card(g, x - r, y - r, r * 2, r * 2, C.paper, r); g.strokeStyle = low ? C.red : C.teal; g.lineWidth = r * 0.17; g.beginPath(); g.arc(x, y, r * 0.86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ms / (secs * 1000))); g.stroke();
    g.fillStyle = low ? C.red : C.ink; g.textAlign = 'center'; const m = Math.floor(s / 60), txt = m ? `${m}:${String(s % 60).padStart(2, '0')}` : String(s); fit(g, txt, r * 1.35, r * 0.85, 20); g.fillText(txt, x, y + r * 0.3);
  }
  /** the eight loops, each marked with what a chain that long is worth */
  chain(g: G2, v: View, t: number) {
    const r = v.run!, n = r.chain, wrong = v.phase.k === 'mark' && v.last.k === 'wrong' && v.last.n > 0, was = wrong ? LADDER.indexOf(v.last.n) + 1 : 0, f = t / 700;
    LADDER.forEach((m, k) => {
      const x = 330 + k * 152, y = 214 + Math.sin((k / 7) * Math.PI) * 26, on = k < n, fresh = v.phase.k === 'mark' && v.last.k === 'right' && k === n - 1, s = fresh ? Math.max(0.1, pop(t / 380)) : 1;
      loop(g, x, y, 78, '', false);
      if (wrong && k < was) { g.save(); g.globalAlpha = Math.max(0, 1 - f); g.translate((k < was / 2 ? -1 : 1) * f * 160, f * f * 420); g.translate(x, y); g.rotate((k % 2 ? 1 : -1) * f * 1.4); loop(g, 0, 0, 78, LOOPS[k], true); g.restore(); }
      if (on) { g.save(); g.translate(x, y); g.scale(s, s); loop(g, 0, 0, 78, LOOPS[k], true); g.restore(); }
      g.textAlign = 'center'; g.fillStyle = on ? C.ink : C.dim; font(g, k === n - 1 ? 44 : 34); g.fillText(String(m), x, y + 14);
    });
    const banked = v.last.k === 'bank' && v.phase.k === 'ask' && t < 1400; card(g, 1560, 124, 310, 172, banked ? C.gold : C.berry); g.fillStyle = banked ? C.ink : C.paper; g.textAlign = 'center'; font(g, 30, TEXT); g.fillText(banked ? `${this.p(v, v.last.who).name} banked ${v.last.n}` : 'Banked', 1715, 170, 290); font(g, 70); g.fillText(`${r.banked} m`, 1715, 244, 280); font(g, 24, TEXT); g.fillText(r.double ? 'counts double' : `${FULL} m is the lot`, 1715, 280);
  }
  opts(g: G2, v: View, x: number, y: number, w: number, h: number) { const q = v.q!, cw = (w - 40) / 3; q.opts.forEach((o, i) => { const ok = q.ok === i, no = q.ok >= 0 && q.pick === i && !ok; card(g, x + i * (cw + 20), y, cw, h, ok ? C.win : no ? C.red : q.ok >= 0 ? C.off : C.berry, 20); g.fillStyle = q.ok >= 0 && !ok && !no ? C.dim : '#fff'; g.textAlign = 'center'; const s = fit(g, o, cw - 36, 46, 22); g.fillText(o, x + i * (cw + 20) + cw / 2, y + h / 2 + s * 0.35, cw - 24); }); }
  question(g: G2, v: View, t: number, x: number, y: number, w: number) {
    const q = v.q!, p = this.p(v, q.who), mark = v.phase.k === 'mark'; card(g, x, y, w, 196); g.textAlign = 'center'; g.fillStyle = C.ink; let s = 62; for (; s > 34; s -= 4) { font(g, s); if (g.measureText(q.t).width < (w - 90) * 1.85) break; } font(g, s); const one = g.measureText(q.t).width < w - 90; wrap(g, q.t, x + w / 2, y + (one ? 118 : 92), w - 80, s * 1.18, 2);
    tag(g, mark ? (q.pick === q.ok ? `${p.name}: right!` : q.pick < 0 ? `${p.name}: too slow!` : `${p.name}: wrong!`) : `${p.name}'s question`, x + w / 2, y - 4, 700, mark ? (q.pick === q.ok ? C.win : C.red) : colour(v, p), '#fff', 34); this.opts(g, v, x, y + 220, w, 96);
    if (mark && v.last.pinch && !v.fin) { const k = pop((t - 500) / 400); if (k > 0) { g.save(); g.translate(MID, y + 90); g.rotate(-0.05); g.scale(k, k); const o = v.sides.find(z => z.id !== v.run!.side)!; card(g, -520, -80, 1040, 160, SIDE[o.id]); g.fillStyle = '#fff'; const m = `${o.name} knew it! Pinched ${v.last.pinch} m`; fit(g, m, 960, 64, 30); g.fillText(m, 0, 24); g.restore(); } }
  }

  // ---------- a round ----------
  roundIntro(g: G2, v: View, now: number, t: number) {
    const r = v.run!, s = r.side ? this.side(v, r.side) : null, who = this.p(v, r.who); this.says(g, v, s ? `${s.name}' turn` : `Round ${v.round}`, s ? `Round ${v.round} of ${v.rounds}` : r.double ? 'The last two' : `${v.players.filter(p => !p.out).length} links in the chain`, t, `${r.secs} seconds on the clock. ${who.name} goes first.${r.double ? ' Everything you bank counts double!' : ''}`);
    this.row(g, v, v.players.filter(p => !p.out && (!r.side || p.side === r.side)), now, 60, 1860, 996, () => 'idle', r.who);
  }
  play(g: G2, v: View, now: number, t: number) {
    const r = v.run!, k = v.phase.k, inn = v.players.filter(p => !p.out && (!r.side || p.side === r.side)), rest = v.players.filter(p => p.out || (r.side && p.side !== r.side)), q = v.q, last = v.last.k === 'wrong';
    this.head(g, v, r.side ? `Round ${v.round}: ${this.side(v, r.side).name}` : `Round ${v.round} of ${v.rounds}`); this.chain(g, v, t); this.clock(g, clockLeft(r, now), 140, 212, 92, r.secs, r.ticking);
    if (k === 'ready') { const p = this.p(v, r.who), n = LADDER[r.chain - 1]; card(g, 260, 360, 1400, 250); g.textAlign = 'center'; g.fillStyle = C.ink; const h = `${p.name}, you're up`; fit(g, h, 1300, 86, 40); g.fillText(h, MID, 468); g.fillStyle = C.red; font(g, 48, TEXT); g.fillText(`Bank ${n} m, or go for ${LADDER[r.chain]}?`, MID, 556); }
    const boxed = rest.length > 0 || (v.solo && v.round > 1); this.row(g, v, inn, now, 50, boxed ? 1470 : 1870, 996, p => (k === 'mark' && q && p.rid === q.who ? (last ? 'sad' : 'happy') : p.rid === r.who ? 'think' : 'idle'), r.who, 262); if (boxed) this.box(g, v, rest, r.side ? 'Answering along' : 'The scraps', 1500, 704, 380, 312);
    if (q) this.question(g, v, t, 200, 366, 1520);
  }
  time(g: G2, v: View, now: number, t: number) {
    const r = v.run!, n = r.banked * (r.double ? 2 : 1), s = r.side ? this.side(v, r.side) : null, a = v.got.A, b = v.got.B, both = !v.solo && a !== undefined && b !== undefined;
    this.says(g, v, `${n} m`, s ? `${s.name} banked` : r.why === 'full' ? 'A whole chain! You banked' : r.double ? 'Time! Counted double, you banked' : 'Time! You banked', t);
    card(g, 700, 634, 1010, 84, C.berry, 20); g.fillStyle = C.paper; g.textAlign = 'center'; const m = v.solo ? `${v.total} m of chain to win` : both ? `This round: ${v.sides[0].name} ${a} m, ${v.sides[1].name} ${b} m${v.round >= v.rounds ? '' : a === b ? '. Nobody goes' : ''}` : `${v.sides.find(z => z.id !== r.side)!.name} are next`; fit(g, m, 950, 40, 22); g.fillText(m, 1205, 690);
    const inn = v.players.filter(p => !p.out && (!r.side || p.side === r.side)); this.row(g, v, inn, now, 60, 1860, 1000, () => (r.banked >= 15 ? 'happy' : r.banked < 5 ? 'sad' : 'idle'), '', 250);
  }

  // ---------- the vote ----------
  vote(g: G2, v: View, now: number, t: number) {
    const o = v.vote!, k = v.phase.k, inn = v.players.filter(p => !p.out && (!o.side || p.side === o.side)), s = o.side ? this.side(v, o.side) : null; goose(g, 240, 760, 640, k === 'vote' ? 0.35 + (calm ? 0 : Math.sin(now / 300) * 0.3) : 0.8, true);
    card(g, 500, 50, 1360, 150); g.textAlign = 'center'; g.fillStyle = C.ink; const j = o.judge ? this.p(v, o.judge).name : '', head1 = k === 'tie' ? `It's a tie! ${j} decides` : k === 'votes' ? 'Who said who?' : 'Who is the flimsiest link?', sub = k === 'tie' ? `The strongest link of the round picks who gets snipped.` : k === 'votes' ? '' : `${s ? `${s.name} banked less, so they lose one. ` : ''}Vote on your phones. ${o.left ? `Waiting for ${o.left}` : ''}`; const hs = fit(g, head1, 1280, 74, 40); g.fillText(head1, 1180, sub ? 122 : 122 + hs * 0.18); if (sub) { fit(g, sub, 1280, 34, 22, TEXT); g.fillStyle = C.dim; g.fillText(sub, 1180, 176); }
    if (k === 'vote') { const left = Math.max(0, v.until - now); this.clock(g, left, 1180, 420, 140, 30, true); }
    else {
      const n = o.of, cols = n > 4 ? 3 : 2, w = (1360 - (cols - 1) * 20) / cols, h = Math.min(124, 420 / Math.ceil(n / cols) - 16);
      o.cards.forEach((c, i) => { const x = 500 + (i % cols) * (w + 20), y = 226 + Math.floor(i / cols) * (h + 16), last = k === 'votes' && i === o.cards.length - 1, f = last ? pop(t / 380) : 1, to = this.p(v, c.to); g.save(); g.translate(x + w / 2, y + h / 2); g.scale(Math.max(0.03, f), 1); card(g, -w / 2, -h / 2, w, h, C.paper, 16); g.fillStyle = colour(v, to); rr(g, -w / 2, -h / 2, 14, h, 7); g.fill();
        g.textAlign = 'left'; g.fillStyle = C.dim; font(g, 28, TEXT); g.fillText(c.by === 'scraps' ? 'The scraps say' : `${this.p(v, c.by).name} says`, -w / 2 + 34, -h * 0.13, w - 150); g.fillStyle = C.ink; fit(g, to.name, w - 160, 40, 20); g.fillText(to.name, -w / 2 + 34, h * 0.3); put(g, head(to.doll, colour(v, to), 'sad'), w / 2 - h * 0.86, -h * 0.47, h * 0.72, h * 0.94); g.restore(); });
    }
    const x0 = 520, x1 = 1870, tall = 290; this.row(g, v, inn, now, x0, x1, 996, p => { const n = o.cards.filter(c => c.to === p.rid).length; return o.tied.includes(p.rid) || n > 1 ? 'sad' : 'think'; }, k === 'tie' ? o.judge : '', tall);
    // a pair of scissors for every vote so far
    const w = Math.min((x1 - x0) / inn.length, tall * (DW / DH)), a = (x0 + x1) / 2 - (w * inn.length) / 2; inn.forEach((p, n) => { const c = o.cards.filter(q => q.to === p.rid).length; if (c) { const x = a + w * (n + 0.5), y = 992 - (DH * w) / DW - 26; tag(g, `✂ ${c}`, x, y, 130, C.red, '#fff', 34); } });
  }
  /** the big one: she cuts the doll out of the chain, and it flutters down into the scraps box */
  snip(g: G2, v: View, now: number, t: number) {
    const o = v.vote!, p = this.p(v, o.going), c = colour(v, p), inn = v.players.filter(q => (!q.out || q.rid === p.rid) && (!o.side || q.side === o.side)), i = inn.indexOf(p), n = inn.length, w = Math.min(230, 1240 / n), a = 1230 - (w * n) / 2, y = 610, k = w / DW, cut = t > 2300, f = Math.max(0, (t - 2350) / 2200), shut = t < 1700 ? 0.55 + (calm ? 0 : Math.sin(t / 130) * 0.3) : t < 2300 ? Math.abs(Math.cos(((t - 1700) / 300) * Math.PI)) : 0.1;
    card(g, 560, 40, 1300, 190); g.textAlign = 'center'; g.fillStyle = C.ink; fit(g, v.line, 1220, 42, 28, TEXT); if (t > 500) g.fillText(v.line, 1210, 149, 1240);
    inn.forEach((q, m) => { if (q === p) return; const s = m < i ? -1 : 1, off = cut ? s * Math.min(26, f * 90) : 0; put(g, doll(q.doll, colour(v, q), cut ? 'happy' : 'think', 2), a + w * m + off, y - DH * k, DW * k, (DH + 10) * k); tag(g, q.name, a + w * (m + 0.5) + off, y + 12, w, colour(v, q), '#fff', 26); });
    const px = a + w * (i + 0.5), g1 = Math.min(1, f), tx = px + (1560 - px) * g1 + (calm ? 0 : Math.sin(f * 9) * 90 * (1 - g1)), ty = y - (DH * k) / 2 + (862 - y + (DH * k) / 2) * g1 * g1; card(g, 1340, 756, 440, 250, '#94592f', 14);
    g.save(); g.translate(tx, ty); g.rotate(cut ? Math.sin(f * 7) * 0.6 * (1 - g1) + g1 * 0.25 : 0); put(g, doll(p.doll, c, 'sad', 2), (-DW * k) / 2, (-DH * k) / 2, DW * k, (DH + 10) * k); g.restore();
    card(g, 1330, 846, 460, 170, '#b9794a', 14); g.fillStyle = C.paper; g.textAlign = 'center'; font(g, 46); g.fillText('SCRAPS', 1560, 951); if (!cut) tag(g, p.name, px, y + 12, w * 1.2, c, '#fff', 30);
    const near = ease(t / 1500), sx = 330 + (px - w * 0.5 - 330) * near * (cut ? Math.max(0, 1 - f * 0.8) : 1); goose(g, 250, 1000, 700, t < 4200 ? -1 : 0.1, true); if (t < 4200) { g.save(); g.translate(sx - 40, y - DH * k * 0.42 + 130 * (1 - near)); g.rotate(-0.25 * near); scissors(g, shut, 1.25); g.restore(); }
    if (t > 4300) { const h = pop((t - 4300) / 400), w0 = o.weak ? this.p(v, o.weak).name : ''; g.save(); g.translate(890, 890); g.scale(h, h); card(g, -390, -100, 780, 190, C.paper); g.textAlign = 'center'; g.fillStyle = C.red; font(g, 32, TEXT); g.fillText('By the numbers, the flimsiest was', 0, -34); g.fillStyle = C.ink; const m = w0 || 'nobody. A clean round!'; fit(g, m, 700, 62, 30); g.fillText(m, 0, 42); if (w0) { font(g, 26, TEXT); g.fillStyle = C.dim; g.fillText(o.weak === p.rid ? 'So that was fair.' : `So ${w0} got away with it.`, 0, 76); } g.restore(); }
  }

  // ---------- the tape ----------
  tape(g: G2, v: View, now: number, t: number) {
    const o = v.tape!, done = v.phase.k === 'tapeshow', l = o.racers, h = Math.min(130, 760 / l.length), shown = done && t > 1300; card(g, 60, 40, 1800, 150); g.textAlign = 'center'; g.fillStyle = C.ink; const m = shown ? v.line : done ? 'And the tape goes to…' : 'Race for the sticky tape!'; fit(g, m, done ? 1700 : 1300, 76, 34); g.fillText(m, MID, 142); if (!done) this.clock(g, Math.max(0, v.until - now), 1740, 114, 62, 45, true);
    l.forEach((r, n) => { const p = this.p(v, r.rid), y = 226 + n * h, c = colour(v, p), back = shown && o.back.includes(r.rid), len = 1180; card(g, 60, y, 1800, h - 16, back ? C.gold : C.paper, 18); put(g, head(p.doll, c, back ? 'happy' : shown ? 'sad' : 'think'), 86, y - 6, (h - 8) * 0.76, h - 8); g.textAlign = 'left'; g.fillStyle = C.ink; fit(g, p.name, 280, 36, 20); g.fillText(p.name, 200, y + h / 2 + 4);
      g.fillStyle = 'rgba(58,22,38,.12)'; rr(g, 500, y + h / 2 - 32, len, 48, 8); g.fill(); const f = (r.n / o.of) * len; if (f) { g.fillStyle = 'rgba(255,214,120,.95)'; g.fillRect(500, y + h / 2 - 32, f, 48); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(500, y + h / 2 - 28, f, 10); } g.fillStyle = c; g.beginPath(); g.arc(500 + f, y + h / 2 - 8, 34, 0, 7); g.fill(); g.fillStyle = C.paper; g.beginPath(); g.arc(500 + f, y + h / 2 - 8, 15, 0, 7); g.fill(); g.textAlign = 'right'; g.fillStyle = C.ink; font(g, 36); g.fillText(shown ? `${r.right} right` : `${r.n} of ${o.of}`, 1840, y + h / 2 + 6, 150); });
  }

  // ---------- the final ----------
  finalIntro(g: G2, v: View, now: number, t: number) {
    const f = v.fin!, back = v.phase.k === 'back'; if (v.solo) { const [a, b] = f.ends.map(r => this.p(v, r)); this.says(g, v, `${a.name} v ${b.name}`, `The final, for ${v.total} m of paper chain`, t, back ? `Scraps, who will win? Back somebody in secret on your phone.${v.waiting ? ` Waiting for ${v.waiting}.` : ''}` : v.line); this.row(g, v, [a, b], now, 760, 1660, 996, () => 'think', '', 380); }
    else { this.says(g, v, `${f.worth} m a question`, `The last stretch: ${SHOTS} questions a side`, t); this.row(g, v, v.players.filter(p => !p.out), now, 60, 1860, 996, () => 'think'); }
  }
  final(g: G2, v: View, now: number, t: number) {
    const f = v.fin!, q = v.q; this.head(g, v, f.marks[0].length >= SHOTS && f.marks[1].length >= SHOTS && v.phase.k === 'ask' ? 'Sudden death' : 'The final');
    ([0, 1] as const).forEach(i => { const x = i ? 980 : 60, on = f.turn === i, p = v.solo ? this.p(v, f.ends[i]) : null, c = p ? colour(v, p) : SIDE[f.ends[i]], n = Math.max(SHOTS, f.marks[i].length, f.marks[1 - i].length), w = Math.min(78, 560 / n); card(g, x, 116, 880, 190, on ? C.paper : '#f3d9c4'); g.fillStyle = c; rr(g, x, 116, 880, 66, 22); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; const name = p ? p.name : v.sides[i].name; fit(g, name, 560, 42, 22); g.fillText(name, x + 26, 164); g.textAlign = 'right'; font(g, 42); g.fillText(v.solo ? String(finalScore(f, i)) : `${finalScore(f, i)} m`, x + 854, 164);
      for (let k = 0; k < n; k++) { const m = f.marks[i][k]; g.save(); if (k === f.marks[i].length - 1 && on && v.phase.k === 'mark') { const s = pop(t / 350); g.translate(x + 70 + k * w * 1.3, 244); g.scale(s, s); g.translate(-(x + 70 + k * w * 1.3), -244); } loop(g, x + 70 + k * w * 1.3, 244, w * 0.42, m === undefined ? '' : m ? '#3fae6a' : '#8b7078', m !== undefined); if (m === false) { g.strokeStyle = C.red; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 48 + k * w * 1.3, 222); g.lineTo(x + 92 + k * w * 1.3, 266); g.stroke(); } g.restore(); } });
    const inn = v.players.filter(p => !p.out), out = v.players.filter(p => p.out), who = q ? q.who : ''; this.row(g, v, inn, now, 50, out.length ? 1470 : 1870, 996, p => (v.phase.k === 'mark' && q && p.rid === who ? (q.pick === q.ok ? 'happy' : 'sad') : p.rid === who ? 'think' : 'idle'), who, 262); if (out.length) this.box(g, v, out, 'The scraps', 1500, 704, 380, 312);
    if (q) this.question(g, v, t, 200, 372, 1520);
  }
  over(g: G2, v: View, now: number, t: number, dt: number) {
    if (!this.bits.length) for (let i = 0; i < 90; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 90 + Math.random() * 190, r: Math.random() * 7, c: LOOPS[i % 8] }); const w = v.solo ? this.p(v, v.winner) : null, s = w ? null : this.side(v, v.winner), n = w ? v.total : s!.total;
    card(g, 60, 40, 1800, 230); g.textAlign = 'center'; g.fillStyle = C.red; const h = w ? `${w.name} wins!` : `${s!.name} win!`; fit(g, h, 1700, 120, 60); g.fillText(h, MID, 160); g.fillStyle = C.ink; const m = `${n} m of paper chain${v.record ? ', the longest this screen has ever seen!' : v.best > n ? `. The record here is ${v.best} m` : ''}`; fit(g, m, 1700, 42, 26, TEXT); g.fillText(m, MID, 232);
    const stars = w ? [w] : v.players.filter(p => p.side === v.winner), aw = v.awards, x0 = 1010; this.row(g, v, stars, now, 60, 960, 900, () => 'happy', w ? w.rid : '', w ? 480 : 400);
    aw.forEach((a, i) => { const k = pop((t - 1200 - i * 700) / 400); if (k <= 0) return; const p = this.p(v, a.who), y = 306 + i * 150; g.save(); g.translate(x0 + 425, y + 65); g.scale(k, k); card(g, -425, -65, 850, 132); put(g, head(p.doll, colour(v, p), 'happy'), -405, -62, 96, 125); g.textAlign = 'left'; g.fillStyle = C.red; font(g, 28, TEXT); g.fillText(a.t, -290, -22); g.fillStyle = C.ink; fit(g, p.name, 420, 42, 22); g.fillText(p.name, -290, 32); g.fillStyle = C.dim; g.textAlign = 'right'; fit(g, a.n, 280, 28, 18, TEXT); g.fillText(a.n, 400, -22); g.restore(); });
    for (const b of this.bits) { if (!calm) { b.y += b.v * dt; b.r += dt * 2; if (b.y > H + 30) b.y = -30; } g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-14, -6 * Math.cos(b.r * 1.7), 28, 12 * Math.cos(b.r * 1.7)); g.restore(); }
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, m = v.settings.teams, now = i.now; g.textAlign = 'center'; fit(g, 'Paper Chain', 1100, 132, 60); g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = 'rgba(70,15,30,.3)'; g.strokeText('Paper Chain', 628, 170); g.strokeStyle = C.paper; g.strokeText('Paper Chain', 622, 160); g.fillStyle = C.red; g.fillText('Paper Chain', 622, 160); font(g, 40, TEXT); g.fillStyle = C.ink; g.fillText('Hold it together, or get snipped.', 622, 226);
    if (m === 'solo' || m === 'random') {
      const l = v.players, top = l.slice(0, l.length > 4 ? Math.ceil(l.length / 2) : 4), low = l.slice(top.length); card(g, 420, 262, 404, 62, C.berry, 18); g.fillStyle = C.paper; font(g, 28); g.textAlign = 'center'; g.fillText(m === 'solo' ? 'One chain' : 'Sides drawn at the start', 622, 303, 380); if (!l.length) { font(g, 40, TEXT); g.fillStyle = C.ink; g.fillText('Nobody here yet. Scan the code to join.', 622, 620); }
      this.row(g, v, top, now, 40, 1204, low.length ? 648 : 830, () => 'happy', '', low.length ? 300 : 420); this.row(g, v, low, now, 40, 1204, 1010, () => 'happy', '', 300);
    } else { v.sides.forEach((s, n) => { const l = v.players.filter(p => p.side === s.id), y = n ? 1010 : 640; card(g, 40, y - 340, 1164, 354, n ? '#cfe6e2' : '#ffd9cc', 26); tag(g, s.name, 150, y - 316, 260, SIDE[s.id], '#fff', 38); this.row(g, v, l, now, 60, 1184, y - 14, () => 'happy', '', 270); if (!l.length) { font(g, 34, TEXT); g.fillStyle = C.dim; g.textAlign = 'center'; g.fillText('Nobody yet', 622, y - 150); } }); const lost = v.players.filter(p => !p.side); if (lost.length) tag(g, `Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1048, 1140, C.gold, C.ink, 30); }
    card(g, P, 24, PW, 1000, C.berry, 34);
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 240, 240); g.textAlign = 'left'; g.fillStyle = '#ffd9cc'; font(g, 28, TEXT); g.fillText('Scan to join, or type', P + 302, 92); g.fillStyle = C.gold; fit(g, i.code, 330, 92, 40); g.fillText(i.code, P + 298, 190); g.fillStyle = '#ffd9cc'; font(g, 22, TEXT); g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 302, 246, 330); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 302, 284);
    } else { g.textAlign = 'center'; g.fillStyle = '#ffd9cc'; font(g, 32, TEXT); g.fillText('Opening a room…', P + PW / 2, 180); }
  }
}
