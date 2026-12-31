// Round Robin on the TV: the board on the left, the wreath on the right, the sides along the bottom. Draws only from the view everyone may see.
import { dots, light } from '../party/light';
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { FIN_BASE, FIN_EXTRA, FIN_PICKS, T, type PubPlayer, type View } from './engine';
import { HINTS, VOWELS, isLetter, layout } from './puzzles';
import { WEDGE, WEDGES, turned, under, worth } from './wheel';
import { colour } from './phone';
import { peg, sounds, tune, air } from './sound';
import { C, SCENE, backdrop, berry, birdPic, cat, feather, gift, wreath } from './scene';

const DISP = "'Alfa Slab One', Rockwell, Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960;
/** the wreath's place beside the board, and in the middle while it spins */
const WX = 1572, WY = 452, WR = 312, BX = 36, BY = 56, BW = 1190, CW = 78, CH = 92, GAP = 6;
const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const poss = (n: string) => n + (/s$/.test(n) ? "'" : "'s"), many = (n: number, w: string) => `${n} ${n === 1 ? w : w.replace(/y$/, 'ie') + 's'}`;

export class RobinTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; m = ''; cat = ''; pop: number[] = []; tick = 0; tickAt = 0; bits: { x: number; y: number; v: number; r: number; s: number }[] = [];
  /** on a phone with no TV: the phrase, the letters called and the news; the wreath when it matters. The phone keeps both at hand for its own player */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (me.busy) return null;
    return ['toss', 'buzzed', 'wrong', 'turn', 'letter', 'hit', 'miss', 'solve', 'solved', 'pick', 'final', 'finalshow'].includes(k) ? [BX - 16, 20, BW + 32, 795] : [0, 0, W, H];
  }
  draw(g: G2, v: View, i: TvInfo) {
    const now = i.now, ph = v.phase; if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.notice(v, now); this.before = v; }
    g.drawImage(backdrop(), 0, 0, W, H);
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; } if (ph.k === 'over') { this.over(g, v, now, i.dt); return; } this.bits = [];
    const t = now - ph.at;
    switch (ph.k) {
      case 'intro': this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Round Robin', v.solo ? 'Your phone is your nest. Keep it to yourself.' : 'Teammates take turns on the wreath, and can whisper letters by phone.', t); return;
      case 'round': this.title(g, `Round ${v.round + 1}`, v.round + 1 === v.rounds ? 'The last round before the final' : `${v.rounds} rounds, then the final`, v.round ? `Every slice is worth ${v.round * 10} more berries now.` : 'First, a quick one. Letters appear by themselves: buzz when you know it. The winner starts on the wreath.', t); return;
      case 'dusk': this.title(g, "It's getting dark", 'Time to head home', `Letters will appear by themselves, and anyone can buzz. Solve it for your berries and ${v.board!.value} more.`, t, true); return;
      case 'score': this.score(g, v, t); return;
      case 'finalintro': this.title(g, 'The final', 'Phones close to your chest', `One phrase, everyone alone. Ask for up to ${FIN_PICKS} letters, or fewer for a bigger prize.`, t); return;
    }
    this.board(g, v, now);
    if (ph.k === 'pick' || ph.k === 'final' || ph.k === 'finalshow') { this.final(g, v, now, t); return; }
    this.strip(g, v, t); this.say(g, v, now, t);
    if (v.eggs.length && ph.k === 'solved') this.eggs(g, v, t); else this.wheel(g, v, now, t);
  }
  /** remember when each letter came up, so that they appear one at a time */
  notice(v: View, now: number) {
    const b = v.board; if (!b) { this.m = ''; this.pop = []; return; } const ph = v.phase;
    if (b.m.length !== this.m.length || b.cat !== this.cat) { this.m = b.m; this.cat = b.cat; this.pop = b.m.split('').map(() => 0); return; }
    let n = 0; const old = this.m; b.m.split('').forEach((c, i) => { if (c !== old[i] && old[i] === '_') { this.pop[i] = now + (ph.k === 'hit' ? n * T.letterUp + 200 : ph.k === 'solved' || ph.k === 'finalshow' ? n * 45 : 0); n++; } }); this.m = b.m;
  }
  name(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? p.name : ''; }
  p(v: View, r: string) { return v.players.find(q => q.rid === r)!; }
  side(v: View, id: string) { return v.sides.find(x => x.id === id); }

  // ---------- the board ----------
  sheet: HTMLCanvasElement | null = null; painted = '';
  /** a TV keeps the whole board as one picture, and paints it again when a letter turns */
  board(g: G2, v: View, now: number) {
    const b = v.board!; if (!light.on || this.pop.some(at => at && now < at + 300)) { this.painted = ''; this.boardOn(g, v, now); return; }
    const x = 0, y = 0, w = BX + BW + 70, h = 840, key = [b.m, b.cat, b.called, b.quick, b.dusk, !!b.answer, !!(b.won || v.phase.k === 'finalshow'), light.scale, document.fonts ? document.fonts.status : ''].join('|'); if (!this.sheet || this.sheet.width !== dots(w)) { this.sheet = document.createElement('canvas'); this.sheet.width = dots(w); this.sheet.height = dots(h); this.painted = ''; }
    if (this.painted !== key) { this.painted = key; const q = this.sheet.getContext('2d')!; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, this.sheet.width, this.sheet.height); q.scale(this.sheet.width / w, this.sheet.height / h); this.boardOn(q, v, now); }
    g.drawImage(this.sheet, x, y, w, h);
  }
  boardOn(g: G2, v: View, now: number) {
    const b = v.board!, rows = layout(b.m, 14, 4), top = Math.floor((4 - rows.length) / 2), X = BX + 10, Y = BY + 12, ph = v.phase, over = b.answer && !!(b.won || ph.k === 'finalshow');
    g.save(); g.shadowColor = 'rgba(20,40,30,.4)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#7a4d27'; rr(g, BX - 10, BY - 8, BW + 20, 4 * (CH + GAP) + 34, 26); g.fill(); g.restore();
    g.fillStyle = C.deep; rr(g, BX + 2, BY + 4, BW - 4, 4 * (CH + GAP) + 10, 16); g.fill();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { g.fillStyle = (r + c) % 2 ? '#1c4b34' : '#1a452f'; rr(g, X + c * (CW + GAP), Y + r * (CH + GAP), CW, CH, 10); g.fill(); }
    rows.forEach((row, r) => { const off = Math.floor((14 - row.length) / 2); row.forEach((at, c) => {
      if (at < 0) return; const x = X + (off + c) * (CW + GAP), y = Y + (top + r) * (CH + GAP), ch = b.m[at], due = this.pop[at] || 0, wait = now < due, k = clamp((now - due) / 260), up = ch !== '_' && !wait, s = up && due ? 1 + Math.sin(k * Math.PI) * 0.16 : 1;
      g.save(); g.translate(x + CW / 2, y + CH / 2); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, -CW / 2, -CH / 2 + 4, CW, CH, 10); g.fill();
      g.fillStyle = wait && ph.k === 'hit' ? C.gold : over ? '#ffe39a' : C.paper; rr(g, -CW / 2, -CH / 2, CW, CH, 10); g.fill(); g.fillStyle = 'rgba(120,80,30,.10)'; g.fillRect(-CW / 2 + 8, CH / 2 - 9, CW - 16, 3);
      if (up) { g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `${isLetter(ch) ? 62 : 54}px ${DISP}`; g.fillText(ch, 0, 23, CW - 8); } g.restore();
    }); });
    // snow along the top of the frame
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(BX - 18, BY + 2); for (let i = 0; i <= 24; i++) { const x = BX - 18 + (i / 24) * (BW + 36); g.quadraticCurveTo(x - 25, BY - 34 - ((i * 7) % 5) * 3, x, BY - 16 - ((i * 3) % 4) * 3); } g.lineTo(BX + BW + 18, BY + 2); for (let i = 24; i >= 0; i--) { const x = BX - 18 + (i / 24) * (BW + 36); g.quadraticCurveTo(x + 25, BY + 6 + ((i * 5) % 7) * 3, x, BY + 1); } g.fill();
    // the category hangs below, then the letters that have gone
    const y = BY + 4 * (CH + GAP) + 38; g.font = `40px ${DISP}`; const hint = HINTS[b.cat], w = Math.max(300, g.measureText(b.cat).width + 80), cx = BX + BW / 2; g.fillStyle = '#6b431e'; g.fillRect(cx - w / 2 + 30, y - 16, 6, 20); g.fillRect(cx + w / 2 - 36, y - 16, 6, 20); g.fillStyle = C.red; rr(g, cx - w / 2, y, w, 62, 14); g.fill(); g.fillStyle = C.paper; g.textAlign = 'center'; g.fillText(b.cat, cx, y + 45);
    if (hint) { g.fillStyle = C.ink; g.font = `800 25px ${TEXT}`; g.textAlign = 'left'; wrap(g, hint, cx + w / 2 + 24, y + 26, BX + BW - cx - w / 2 - 24, 28, 2); }
    if (!b.quick && !b.dusk && !b.answer) 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((l, i) => { const x = BX + 5 + i * 45.6, gone = b.called.includes(l), vow = VOWELS.includes(l); g.fillStyle = gone ? 'rgba(28,56,41,.13)' : vow ? '#f7d489' : C.paper; rr(g, x, y + 78, 41, 48, 9); g.fill(); g.fillStyle = gone ? 'rgba(28,56,41,.32)' : C.ink; g.textAlign = 'center'; g.font = `28px ${DISP}`; g.fillText(l, x + 20.5, y + 112); });
  }

  // ---------- what is going on, in words ----------
  say(g: G2, v: View, now: number, t: number) {
    const ph = v.phase, b = v.board!; let a = '', s = '', clock = false; const who = 'by' in ph ? this.name(v, ph.by) : '', p = 'by' in ph ? this.p(v, ph.by) : null, side = p && this.side(v, p.side), team = side && !v.solo ? side.name : '';
    switch (ph.k) {
      case 'toss': a = 'Know it? Buzz!'; s = b.dusk ? `Your berries, and ${b.value} more` : `${b.value} berries, and first go on the wreath`; break;
      case 'buzzed': a = `${who}?`; s = 'Spelling it out by phone'; clock = true; break;
      case 'turn': a = `${who}, spin the wreath`; s = side && side.pot >= 25 ? 'Or buy a vowel, or solve it' : v.solo ? 'Everyone else: know it already? Lay an egg' : 'Teammates: whisper a letter, or lay an egg'; clock = true; break;
      case 'spin': return;
      case 'letter': { const w = WEDGES[ph.w]; a = `${worth(w, v.round)} for every one`; s = `${who}, call a consonant${w.k === 'feather' ? '. Get one right and the feather is yours' : w.k === 'gift' ? '. Get one right and open the present' : ''}`; clock = true; break; }
      case 'hit': {
        const end = t > T.hit * 0.4 + ph.n * T.letterUp; a = end ? (ph.n === 1 ? `One ${ph.l}` : `${ph.n} ${ph.l}s`) : `${ph.l}?`; s = !end ? '' : ph.gift && t > T.hit + ph.n * T.letterUp ? (ph.gift === 'feather' ? 'And a feather: it saves your next lost go' : `And ${ph.gift} berries in the present`) : ph.gain ? `${ph.gain - (typeof ph.gift === 'number' ? ph.gift : 0)} berries` : ''; if (end && v.goDone) s += `${s ? '. ' : ''}Three good letters, so on we go`; break;
      }
      case 'miss': a = ph.l ? `No ${ph.l}` : 'Too slow!'; s = ph.saved ? 'But the feather saves the go' : ''; break;
      case 'bad': if (WEDGES[ph.w].k === 'cat') { a = t < T.bad * 0.18 ? 'Oh no…' : ph.lost ? `The cat has ${many(ph.lost, 'berry')}!` : 'The cat goes hungry'; s = ph.lost ? 'Berries banked in earlier rounds are safe' : 'Nothing there to eat'; } else { a = 'Snowed in!'; s = ph.saved ? 'But the feather saves the go' : 'That go is lost'; } break;
      case 'solve': a = `${who} wants to solve it`; s = 'Hold your breath'; clock = true; break;
      case 'wrong': a = ph.text ? `“${ph.text}”` : 'Too slow!'; s = `${ph.text ? 'No! ' : ''}${ph.saved ? 'But the feather saves the go' : ph.round ? '' : v.solo ? `${who} is out of this one` : `${team} are out of this one`}`; break;
      case 'solved': { const w = b.won ? this.p(v, b.won) : null, sd = w && this.side(v, w.side); a = w ? `${w.name} has it!` : 'Nobody got it'; s = w ? `${many(b.gain, 'berry')}${sd && !v.solo ? ` to ${sd.name}` : ''}` : b.quick ? 'Whoever is behind starts on the wreath' : 'The berries stay on the bush'; break; }
    }
    const X = BX, Y = 628, WW = BW - (clock ? 150 : 0); g.fillStyle = 'rgba(255,250,240,.92)'; rr(g, X, Y, BW, 148, 24); g.fill(); g.textAlign = 'left'; g.fillStyle = C.ink; fit(g, a, WW - 70, 58, 30); g.fillText(a, X + 34, s ? Y + 72 : Y + 94, WW - 70); g.fillStyle = C.red; g.font = `800 31px ${TEXT}`; g.fillText(s, X + 36, Y + 120, WW - 70);
    if (clock) { const left = Math.max(0, v.until - now) / 1000; g.textAlign = 'center'; g.fillStyle = left < 6 ? C.red : C.green; g.beginPath(); g.arc(X + BW - 82, Y + 74, 56, 0, 7); g.fill(); g.fillStyle = C.paper; g.font = `54px ${DISP}`; g.fillText(String(Math.ceil(left)), X + BW - 82, Y + 94); }
  }

  // ---------- the wreath ----------
  wheel(g: G2, v: View, now: number, t: number) {
    const ph = v.phase; let z = 0, angle = v.angle, slice = -1, hop = 0;
    if (ph.k === 'spin') { const f = clamp(t / (T.spin * 0.94)); angle = turned(ph.from, ph.to, f); z = ease(t / 450); slice = under(angle); const n = Math.floor(angle / WEDGE + 0.5); if (n !== this.tick) { this.tick = n; if (now - this.tickAt > 45) { this.tickAt = now; peg(1 - f); } } }
    else if (ph.k === 'letter' || ph.k === 'bad') { z = 1 - ease((t - 600) / 500); slice = ph.w; } else if (ph.k === 'hit') { hop = Math.abs(Math.sin(t / 160)) * (t < ph.n * T.letterUp + 500 ? 1 : 0); }
    if (ph.k === 'solved' && v.board!.won) hop = Math.abs(Math.sin(t / 150)); const x = mix(WX, MID, z), y = mix(WY, 606, z), R = mix(WR, 432, z), rest = ph.k === 'toss' || ph.k === 'buzzed' || (ph.k === 'wrong' && !ph.round);
    if (z > 0) { g.fillStyle = `rgba(18,38,30,${0.62 * z})`; g.fillRect(0, 0, W, H); } g.globalAlpha = rest ? 0.55 : 1; wreath(g, x, y, R, angle, Math.max(0, v.round), hop); g.globalAlpha = 1; g.textAlign = 'center';
    const hub = (a: string, size: number) => { g.fillStyle = C.ink; g.font = `${(size * R) / 312}px ${DISP}`; g.textAlign = 'center'; g.fillText(a, x, y + (size * R) / 312 * 0.36, R * 0.4); };
    if (rest) { g.fillStyle = 'rgba(255,250,240,.95)'; g.beginPath(); g.arc(x, y, 130, 0, 7); g.fill(); hub('+' + v.board!.value, 72); berry(g, x, y + 82, 24); }
    else if (slice >= 0) { const w = WEDGES[slice], n = worth(w, v.round), q = R / 312; if (w.k === 'cat') { if (ph.k !== 'bad' || t < 1000) cat(g, x, y, 0.52 * q); } else if (w.k === 'snow') hub('Snow', 34); else if (w.k === 'feather' && z > 0.5) feather(g, x, y, 42 * q); else if (w.k === 'gift' && z > 0.5) gift(g, x, y, 42 * q); else hub(String(n), 64); }
    if (ph.k === 'bad') { const on = ease((t - 900) / 600) * (1 - ease((t - T.bad + 350) / 300)); if (WEDGES[ph.w].k === 'cat' && on) { g.save(); g.beginPath(); g.rect(x - 420, 0, 840, y + R + 40); g.clip(); cat(g, x, mix(y + R + 260, y + R * 0.45, on), 1.9 * (R / 312), true); g.restore(); } else if (on) { g.fillStyle = `rgba(255,255,255,${0.75 * on})`; g.beginPath(); g.arc(x, y, R * 0.97, 0, 7); g.fill(); g.globalAlpha = on; g.fillStyle = '#3d7ea0'; g.font = `74px ${DISP}`; g.fillText('Brrr!', x, y + 26); g.globalAlpha = 1; } }
    if (ph.k === 'hit' && ph.gift) { const on = ease((t - T.hit * 0.6 - ph.n * T.letterUp) / 400); if (on) { g.save(); g.translate(x, y); g.scale(on, on); g.fillStyle = C.paper; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.fill(); if (ph.gift === 'feather') feather(g, 0, 0, 90); else { gift(g, 0, -30, 60); g.fillStyle = C.red; g.font = `64px ${DISP}`; g.fillText('+' + ph.gift, 0, 104); } g.restore(); } }
  }
  /** what everyone had been sitting on */
  eggs(g: G2, v: View, t: number) {
    const X = 1262, Y = 60, WW = 624, l = v.eggs, rh = Math.min(104, 600 / l.length); g.fillStyle = 'rgba(255,250,240,.95)'; rr(g, X, Y, WW, 716, 26); g.fill(); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `46px ${DISP}`; g.fillText('Crack the eggs!', X + 34, Y + 70);
    l.forEach((e, k) => { const y = Y + 100 + k * rh, p = this.p(v, e.rid), on = t > 1500 + k * 450, m = y + rh / 2; badge(g, p, colour(v, p), X + 66, m, Math.min(38, rh / 2 - 5)); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 29px ${TEXT}`; g.fillText(p.name, X + 118, m - (rh > 70 ? 8 : -9), 300); if (rh > 70) { g.font = `700 25px ${TEXT}`; g.fillStyle = C.dim; g.fillText(on ? e.t : 'Shh…', X + 118, m + 25, 350); }
      g.textAlign = 'right'; g.font = `40px ${DISP}`; if (on) { g.fillStyle = e.ok ? C.green : C.red; g.fillText(e.ok ? '+' + e.worth : 'Rotten', X + WW - 30, m + 14, 150); } else { const wob = Math.sin(t / 60) * 2; g.save(); g.translate(X + WW - 70, m); g.rotate(wob * 0.03); egg(g, 0, 0, Math.min(34, rh / 2 - 4)); g.restore(); } });
  }

  // ---------- the sides ----------
  strip(g: G2, v: View, t: number) {
    const n = v.sides.length, X = 36, gap = 16, w = (1848 - gap * (n - 1)) / n, Y = 796, h = 214, ph = v.phase, act = 'by' in ph ? ph.by : '', turn = act ? this.p(v, act).side : '';
    // new berries wait until the letters have turned over
    const late = (id: string) => (ph.k === 'hit' && id === turn && t < T.hit * 0.4 + ph.n * T.letterUp ? ph.gain : 0);
    v.sides.forEach((s, i) => {
      const x = X + i * (w + gap), c = colour(v, { side: s.id, rid: s.id } as PubPlayer), out = !!v.board && v.board.out.includes(s.id) && !v.board.answer, all = v.players.filter(p => p.side === s.id); g.globalAlpha = out ? 0.5 : 1;
      g.fillStyle = C.paper; rr(g, x, Y, w, h, 22); g.fill(); g.fillStyle = c; rr(g, x, Y, w, v.solo ? 62 : 70, 22); g.fill(); g.fillRect(x, Y + 40, w, v.solo ? 22 : 30); if (turn === s.id) { g.strokeStyle = C.gold; g.lineWidth = 9; rr(g, x + 1, Y + 1, w - 2, h - 2, 22); g.stroke(); }
      if (v.solo) {
        const p = all[0]; badge(g, p, c, x + 40, Y + 36, 36); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 30px ${TEXT}`; g.fillText(p.name, x + 86, Y + 43, w - 100 - (p.egg ? 40 : 0)); if (p.egg) egg(g, x + w - 28, Y + 32, 20);
        g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `60px ${DISP}`; g.fillText(String(s.score), x + w / 2, Y + 128, w - 20); this.pot(g, s.pot - late(s.id), s.feathers, x + w / 2, Y + 176, v, w); if (!p.online) { g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText('Away', x + w / 2, Y + 206); }
      } else {
        g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `44px ${DISP}`; g.fillText(s.name, x + 26, Y + 52, w * 0.5); g.textAlign = 'right'; g.font = `54px ${DISP}`; g.fillText(String(s.score), x + w - 26, Y + 56); this.pot(g, s.pot - late(s.id), s.feathers, x + w / 2 + 70, Y + 46, v, 0);
        const cw = (w - 30) / Math.max(4, all.length); all.forEach((p, k) => { const px = x + 15 + k * cw, on = p.rid === act; if (on) { g.fillStyle = '#ffe39a'; rr(g, px + 3, Y + 77, cw - 6, h - 84, 16); g.fill(); } g.globalAlpha = p.online ? (out ? 0.5 : 1) : 0.4; const R = Math.min(40, cw / 2 - 6); badge(g, p, c, px + cw / 2, Y + 122, R); if (p.egg) egg(g, px + cw / 2 + R, Y + 144, 19); g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `800 25px ${TEXT}`; g.fillText(brief(g, p.name, cw - 12), px + cw / 2, Y + 192, cw - 12); });
      } g.globalAlpha = 1;
    });
  }
  /** this round's berries, not banked yet */
  pot(g: G2, n: number, feathers: number, x: number, y: number, v: View, w: number) {
    if (v.board && v.board.quick) return; const t = String(n), f = Math.min(3, feathers); g.font = `800 ${w && w < 260 ? 30 : 34}px ${TEXT}`; const tw = g.measureText(t).width, all = 48 + tw + f * 26, x0 = x - all / 2; g.fillStyle = w ? '#f0e6cf' : 'rgba(255,255,255,.92)'; rr(g, x0 - 14, y - 26, all + 28, 50, 25); g.fill(); berry(g, x0 + 18, y, 17); g.fillStyle = C.red; g.textAlign = 'left'; g.fillText(t, x0 + 44, y + 12); for (let i = 0; i < f; i++) feather(g, x0 + 60 + tw + i * 26, y, 15);
  }
  title(g: G2, big: string, over: string, below: string, t: number, dark = false) {
    if (dark) { g.fillStyle = 'rgba(24,30,66,.72)'; g.fillRect(0, 0, W, H); }
    const a = ease(t / 500); g.globalAlpha = a; g.fillStyle = 'rgba(255,250,240,.93)'; rr(g, 90, 250, 1060, 520, 40); g.fill(); g.textAlign = 'center'; const x = 620; g.fillStyle = C.red; g.font = `800 42px ${TEXT}`; g.fillText(over, x, 350, 1000); g.fillStyle = C.ink; const s = fit(g, big, 960, 120, 60); g.fillText(big, x, 490 + (1 - a) * 30, 1000); g.font = `700 38px ${TEXT}`; wrap(g, below, x, 490 + s * 0.4 + 40, 940, 50, 4); g.globalAlpha = 1;
    wreath(g, 1520, 560, 330, t / 160, 0, Math.abs(Math.sin(t / 300)) * (t < 1900 ? 1 : 0));
  }
  score(g: G2, v: View, t: number) {
    const l = v.sides.slice().sort((a, b) => b.score - a.score), gap = l[0].score - l[1].score, last = v.round + 1 >= v.rounds;
    this.title(g, !gap ? 'Neck and neck' : `${l[0].name} ${v.solo ? 'leads' : 'lead'}`, `${last ? 'Only the final to come' : `After round ${v.round + 1}`}: ${l.slice(0, 3).map(s => `${s.name} ${s.score}`).join(', ')}`, !gap ? 'Not a berry between them.' : `By ${many(gap, 'berry')}. ${last ? 'The final can still change it.' : 'The slices get bigger now.'}`, t);
  }

  // ---------- the final ----------
  final(g: G2, v: View, now: number, t: number) {
    const ph = v.phase, show = ph.k === 'finalshow', told = show && t > 3000, X = 1262, WW = 624, n = v.players.length, rh = Math.min(118, 800 / n), left = Math.max(0, v.until - now) / 1000;
    g.fillStyle = 'rgba(255,250,240,.95)'; rr(g, X, 40, WW, 960, 26); g.fill(); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `50px ${DISP}`; g.fillText('The final', X + 34, 112);
    v.players.forEach((p, k) => { const f = v.final![p.rid], m = 150 + (k + 0.5) * rh; badge(g, p, colour(v, p), X + 74, m, Math.min(44, rh / 2 - 6)); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 33px ${TEXT}`; g.fillText(p.name, X + 134, m + (told && rh > 74 ? -4 : 11), 240); if (told && rh > 74) { g.font = `700 25px ${TEXT}`; g.fillStyle = C.dim; g.fillText(f.picks ? `Asked for ${f.picks.split('').join(' ')}` : 'Asked for nothing', X + 134, m + 27, 260); }
      g.textAlign = 'right'; if (told) { g.font = `46px ${DISP}`; g.fillStyle = f.won ? C.green : C.dim; g.fillText(f.won ? '+' + f.prize : '0', X + WW - 34, m + 16); } else { g.font = `800 27px ${TEXT}`; g.fillStyle = f.busy ? C.dim : C.green; g.fillText(show ? '…' : f.busy ? (ph.k === 'pick' ? 'Choosing' : 'Thinking') : ph.k === 'pick' ? 'Ready' : 'In the nest', X + WW - 34, m + 10); } });
    g.fillStyle = 'rgba(255,250,240,.93)'; rr(g, BX, 640, BW, 300, 26); g.fill(); g.textAlign = 'left'; const wide = show ? BW - 80 : BW - 300, a = ph.k === 'pick' ? 'Which letters do you need?' : ph.k === 'final' ? 'Spell it out, in secret' : told ? (v.players.some(p => v.final![p.rid].won) ? 'Who was in the nest?' : 'Nobody made it to the nest') : 'And who got it?';
    g.fillStyle = C.ink; fit(g, a, wide, 62, 34); g.fillText(a, BX + 40, 742, wide); g.font = `700 34px ${TEXT}`; g.fillStyle = C.red; wrap(g, ph.k === 'pick' ? `R, S, T, L, N and E are free. ${FIN_PICKS} more letters: play for ${FIN_BASE}. Just one: ${FIN_BASE + FIN_EXTRA * (FIN_PICKS - 1)}.` : ph.k === 'final' ? 'Your own letters are on your own phone. Try as often as you like.' : 'Prizes go straight on the score.', BX + 40, 806, wide, 46, 3);
    if (!show) { g.textAlign = 'center'; g.fillStyle = left < 10 ? C.red : C.green; g.beginPath(); g.arc(BX + BW - 140, 790, 104, 0, 7); g.fill(); g.fillStyle = C.paper; g.font = `100px ${DISP}`; g.fillText(String(Math.ceil(left)), BX + BW - 140, 826, 170); }
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = C.red; g.font = `132px ${DISP}`; g.fillText('Round Robin', 622, 176, 1130); g.font = `800 38px ${TEXT}`; g.fillStyle = C.ink; g.fillText('Spin the wreath. Spell it out.', 622, 242, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.green, v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, colour(v, { side: s.id } as PubPlayer), v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1010, 1140); } }
    g.fillStyle = 'rgba(255,250,240,.95)'; rr(g, P, 24, PW, 1000, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.red; g.font = `88px ${DISP}`; g.fillText(i.code, P + 318, 196, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 252, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 322, 292);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = 'rgba(255,250,240,.93)'; rr(g, x, 290, w, 660, 26); g.fill(); g.fillStyle = c; rr(g, x + 12, 302, w - 24, 88, 18); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `44px ${DISP}`; g.fillText(head, x + w / 2, 361, w - 50); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 490); }
    const rows = Math.ceil(8 / cols), rh = Math.min(110, 540 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 402 + (k % rows) * rh, R = Math.min(46, rh / 2 - 3); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - (p.bot ? 286 : 160)); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, now: number, dt: number) {
    const l = v.players.slice().sort((a, b) => b.berries - a.berries), best = l.filter(p => p.berries === l[0].berries), stars = best.map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), t = now - ('at' in v.phase ? v.phase.at : 0);
    if (!this.bits.length) for (let i = 0; i < 26; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 110 + Math.random() * 170, r: Math.random() * 6, s: 16 + Math.random() * 20 }); for (const b of this.bits) { b.y += b.v * dt; b.r += dt; if (b.y > H + 50) b.y = -50; g.save(); g.translate(b.x, b.y); g.rotate(b.r); if (b.s > 28) feather(g, 0, 0, b.s); else berry(g, 0, 0, b.s); g.restore(); }
    const head = v.solo ? `${stars} ${best.length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.textAlign = 'center'; g.fillStyle = 'rgba(255,250,240,.94)'; rr(g, 60, 40, 1200, 900, 34); g.fill(); g.fillStyle = v.solo || win.length > 1 ? C.red : colour(v, { side: win[0].id } as PubPlayer); fit(g, head, 1100, 112, 54); g.fillText(head, 660, 172, 1120);
    g.fillStyle = C.ink; g.font = `800 36px ${TEXT}`; g.fillText(v.solo ? 'Top of the pecking order' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Top bird: ${stars}!`, 660, 234, 1120); const x = 110, rh = Math.min(92, 650 / l.length), most = Math.max(1, l[0].berries), f = ease(t / 1800);
    l.forEach((p, k) => { const m = 270 + rh * (k + 0.5); badge(g, p, colour(v, p), x + 40, m, Math.min(40, rh / 2 - 3)); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 33px ${TEXT}`; g.fillText(p.name, x + 96, m + 12, 260); g.fillStyle = '#e9dfc8'; rr(g, x + 370, m - 20, 540, 40, 14); g.fill(); const bw = (p.berries / most) * 540 * f; if (bw > 28) { g.fillStyle = colour(v, p); rr(g, x + 370, m - 20, bw, 40, 14); g.fill(); } g.fillStyle = C.ink; g.font = `38px ${DISP}`; g.fillText(String(Math.round(p.berries * f)), x + 934, m + 14, 120); berry(g, x + 1076, m, 22); });
    wreath(g, 1590, 520, 300, t / 50, 0, Math.abs(Math.sin(t / 220)));
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number) { g.drawImage(birdPic(p.icon, c), x - r, y - r, r * 2, r * 2); }
export function egg(g: G2, x: number, y: number, r: number) { const q = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.2); q.addColorStop(0, '#f4fbff'); q.addColorStop(0.6, '#a9d4de'); q.addColorStop(1, '#6fa7b8'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y - r); g.bezierCurveTo(x + r * 0.7, y - r, x + r * 0.95, y + r * 0.9, x, y + r); g.bezierCurveTo(x - r * 0.95, y + r * 0.9, x - r * 0.7, y - r, x, y - r); g.fill(); g.strokeStyle = '#5b8fa0'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(70,60,60,.45)'; for (const [a, b] of [[-0.25, 0.3], [0.3, 0.1], [0.05, 0.55], [-0.05, -0.35]]) { g.beginPath(); g.arc(x + a * r, y + b * r, r * 0.07, 0, 7); g.fill(); } }
