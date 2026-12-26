// Wrap Stars on the TV: a paper stage, the rapper on the left, the line on a card above, and everyone's paper doll along the front.
// Light for a TV's small chip: each picture is made once, folding is only stretching and slanting, and nothing is blurred.
import { brief, rr, wrap, qrCanvas, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { ANSWER, BEATS, BREAK, CALL, COUNT, IN, ROUNDS, HOW, WORTH, counts, lineAt, lineOf, places, shown, taps, tier, type Round } from './rounds';
import { beatMs, depthOf, spot, which, type PubPlayer, type View } from './engine';
import { C, COLOURS, DH, DISP, DW, H, LOOK, PADS, SCENE, SIDE, TEXT, W, bird, doll, fan, glyph, head, note, pleats, popup, puppet, ready, scissors, spring, stage, unfold } from './scene';
import { PAD_SOUNDS, SWIPE, air, paper, slam, sounds, tune } from './sound';
import { Clock, Deck, type Cue } from './deck';

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo || !SIDE[p.side] ? COLOURS[v.players.indexOf(p) % COLOURS.length] : SIDE[p.side]);
/** how a line went, in the words of someone looking at a wrapped present */
export const verdict = (f: number) => (f >= 0.85 ? 'Gift wrapped!' : f >= 0.65 ? 'Neat!' : f >= 0.4 ? 'A bit crumpled' : 'Torn to bits');
/** what a tap was, by its q. The TV and the phones say the same */
export const CALLED = ['Miss', 'Near miss', 'Perfect!', 'Mix it up'];
/** the count before a go: 'Ready?', then 3, 2, 1. '' at any other time */
export function counting(R: Round, b: number): string { for (const c of counts(R)) { const k = Math.floor(b - c + 4); if (k >= 0 && k < 4) return k ? String(4 - k) : 'Ready?'; } return ''; }
/** on Insane the pads change places: whether they have in this round */
export const moved = (v: View, R: Round) => places(R, 0, spot(v))[0] !== 0;
export const songOf = (r: number) => [`E${r + 1}_wrap_${ROUNDS[r].id}`, `E${r + 1}_wraphype_${ROUNDS[r].id}`];
type Float = { x: number; y: number; img: HTMLCanvasElement; t: number };
// the card the line is on
const LX = 600, LY = 118, LW = 1290, LH = 330, BEAT = 148, X0 = LX + 78, NY = LY + 172, ROW = 186;
/** what the pads are called: in the record round they are ways to swipe */
const names = (R: Round) => (R.twist === 'scratch' ? ['Up', 'Left', 'Right', 'Down'] : PADS.map(q => q.name));
/** points, on their way up, in the colour of whoever made them */
const tags = new Map<string, HTMLCanvasElement>();
function tag(s: string, c: string, size: number) { const k = s + c + size; let v = tags.get(k); if (!v) { v = document.createElement('canvas'); const g = v.getContext('2d')!; g.font = `${size}px ${DISP}`; v.width = Math.ceil(g.measureText(s).width + size * 0.5); v.height = Math.ceil(size * 1.5); g.font = `${size}px ${DISP}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.3; g.strokeStyle = C.paper; g.strokeText(s, v.width / 2, size * 1.1); g.fillStyle = c; g.fillText(s, v.width / 2, size * 1.1); if (tags.size > 80) tags.clear(); tags.set(k, v); } return v; }
/** pictures are a little late too, so they aim at this much before the sound is heard */
const SCREEN = 60;

export class WrapTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; deck = ((window as any).__deck = new Deck()); /* for automated tests too */ private clock = new Clock();
  private moves = new Map<string, { n: number; t: number; q: number }>(); private floats: Float[] = []; private birds: { x: number; y: number; c: string; t: number }[] = []; private opened: number[] = []; private slams = 0; private page = 0;
  flakes = Array.from({ length: 34 }, (_, i) => ({ x: (i * 397) % W, y: (i * 211) % H, r: 5 + (i % 4) * 3, a: i }));
  hush() { this.deck.stop(); }
  /** on a phone with no TV: the rapper and the dolls while a song is on (the line is on the phone's own strip), the lot otherwise */
  frame(v: View, _me: Watcher): Rect | null { return v.phase.k === 'song' ? [0, 470, W, 610] : v.phase.k === 'check' ? [560, 430, 1360, 650] : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) { sounds(v, this.before); this.notice(v, this.before); } this.before = v; }
    const ph = v.phase, r = which(v), t = 'at' in ph ? i.now - ph.at : 0; this.sing(v, i);
    switch (ph.k) {
      case 'lobby': this.back(g, -1); this.snow(g, i.dt); this.lobby(g, v, i); return;
      case 'check': this.back(g, -1); this.check(g, v, t, i); break;
      case 'intro': this.intro(g, v, r, t * v.rate); return;
      case 'song': this.song(g, v, r, i); break;
      case 'marks': case 'over': this.back(g, ph.k === 'over' ? -1 : r); this.snow(g, i.dt); this.marks(g, v, r, t * v.rate); break;
    }
    this.flying(g, i.dt, ph.k === 'song' && !shown(ROUNDS[r]));
  }
  /** the song keeps itself in time; everything else only looks at the clock */
  private sing(v: View, i: TvInfo) {
    const ph = v.phase; if (i.quiet || v.rate !== 1) { this.deck.stop(); return; }
    if (ph.k === 'check') this.deck.run(['E0_wrap_check'], ph.at, i.now, 0); else if (ph.k === 'song') this.deck.run(songOf(which(v)), ph.at, i.now, clamp((v.mood - 0.5) / 0.35), v.tempo, this.cues(v, ph.at)); else { this.deck.stop(); if (ph.k === 'intro') this.deck.load(songOf(which(v))); }
  }
  /** the pads as the rapper plays them: the very sounds the phones make, and just as clear. When the line is tapped back, the phones have it to themselves */
  private cues(v: View, at: number) {
    if (this.made.at === at) return this.made; const r = which(v), R = ROUNDS[r], ms = beatMs(r, v.tempo), swipe = R.twist === 'scratch', l: Cue[] = [], beats: { b: number; p: number }[] = [];
    R.lines.forEach((_, i) => taps(R, i, depthOf(v, i)).forEach(n => { const b = lineAt(R, i) + n.t; beats.push({ b, p: n.p }); l.push({ t: (b * ms) / 1000, id: PAD_SOUNDS[swipe ? 4 : n.p], vol: shown(R) ? 0.8 : 0.65, rate: swipe ? SWIPE[n.p] : 1 }); })); return (this.made = Object.assign(l, { at, beats }));
  }
  private made: Cue[] & { at: number; beats: { b: number; p: number }[] } = Object.assign([], { at: 0, beats: [] });
  private notice(v: View, was: View) {
    const now = performance.now(), n = v.players.length, down = shown(ROUNDS[which(v)]) ? 0 : 215; // under the tall strip of a live round there is no room above the dolls, so the points rise in front of them
    v.players.forEach((p, i) => {
      const o = was.players.find(q => q.rid === p.rid); if (!o) return; const x = this.spot(i, n);
      if (p.last.n !== o.last.n) { this.moves.set(p.rid, { n: p.last.n, t: now, q: p.last.q }); if (v.phase.k === 'song') p.last.l.filter(e => e.n > o.last.n && e.v).forEach((e, k) => { if (this.floats.length > 30) return; const up = (y: number, s: string, size: number, dx = 0) => this.floats.push({ x: x + dx, y: y + down, img: tag(s, colour(v, p), size), t: -0.09 * k }), s = (e.v > 0 ? '+' : '−') + Math.abs(e.v); if (e.twice) { up(655, 'Double!', 40); up(710, s, 58); } else up(660, s, e.v < 0 ? 40 : p.last.q === 2 ? 60 : 48, ((e.n * 37) % 70) - 35); }); }
      if (p.birds > o.birds && this.birds.length < 8) this.birds.push({ x, y: 760, c: colour(v, p), t: 0 });
    });
  }
  private spot(i: number, n: number) { const gap = Math.min(190, 1240 / n); return 1245 + (i - (n - 1) / 2) * gap; }
  private back(g: G2, r: number) { g.drawImage(stage(r), 0, 0, W, H); }
  /** squares of paper coming down, turning over as they go */
  private snow(g: G2, dt: number) { for (const f of this.flakes) { f.y += (30 + f.r * 4) * dt; f.a += dt * 2; f.x += Math.sin(f.a * 0.7) * 20 * dt; if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; } const k = Math.cos(f.a); g.fillStyle = k > 0 ? 'rgba(255,250,240,.9)' : 'rgba(240,215,200,.9)'; g.fillRect(f.x - f.r * Math.abs(k), f.y - f.r, f.r * 2 * Math.abs(k), f.r * 2); } }
  /** low: points and birds keep under the strip of a live round, so as not to hide what is coming */
  private flying(g: G2, dt: number, low: boolean) {
    for (let n = this.floats.length - 1; n >= 0; n--) { const f = this.floats[n]; f.t += dt; if (f.t > 1) { this.floats.splice(n, 1); continue; } if (f.t < 0) continue; const k = 0.5 + 0.5 * spring(f.t * 6), w = f.img.width * k, h = f.img.height * k; g.globalAlpha = clamp((1 - f.t) * 3); g.drawImage(f.img, f.x - w / 2, f.y - h / 2 - ease(f.t) * (low ? 80 : 150), w, h); } g.globalAlpha = 1;
    for (let n = this.birds.length - 1; n >= 0; n--) { const b = this.birds[n]; b.t += dt; if (b.t > 3.6) { this.birds.splice(n, 1); continue; } const k = b.t; bird(g, b.x + k * k * 90 * (b.x > 1200 ? 1 : -0.4) + Math.sin(k * 3) * 30, b.y - (low ? Math.min(k * 90, 100) : k * 250), 0.9 + k * 0.25, b.c, k + n); }
  }
  /** everyone's paper doll. beat: where the music is, for dancing; null: they stand still */
  private crowd(g: G2, v: View, beat: number | null, o: { pads?: boolean; tick?: boolean } = {}) {
    const n = v.players.length, now = performance.now(), k0 = n > 6 ? 0.76 : 0.88;
    v.players.forEach((p, i) => {
      const x = this.spot(i, n), c = colour(v, p), m = this.moves.get(p.rid), a = m ? (now - m.t) / 260 : 9, on = a < 1, miss = on && m!.q === 0, hop = on && m!.q ? Math.sin(a * Math.PI) * (m!.q === 2 ? 46 : 26) : 0, sway = beat === null ? 0 : Math.sin(beat * Math.PI + i) * 0.05;
      const img = doll(p.icon, c, miss ? 'sad' : on ? 'happy' : 'idle'), h = DH * k0, w = DW * k0, sq = miss ? 1 - 0.22 * Math.sin(a * Math.PI) : beat === null ? 1 : 1 - 0.035 * Math.abs(Math.cos(beat * Math.PI)); const y = 990;
      g.globalAlpha = p.online ? 1 : 0.45; g.fillStyle = 'rgba(60,10,30,.22)'; g.beginPath(); g.ellipse(x, y - 6, w * 0.34, 11, 0, 0, 7); g.fill();
      g.save(); g.transform(1, 0, sway + (miss ? 0.12 : 0), sq, x, y - hop); g.drawImage(img, -w / 2, -h, w, h * (340 / 330)); g.restore();
      const tw = Math.min(1240 / n, 190) - 10; g.fillStyle = c; rr(g, x - tw / 2, y - 6, tw, 76, 12); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `800 26px ${TEXT}`; g.fillText(brief(g, p.name, tw - 14), x, y + 24, tw - 14); g.font = `26px ${DISP}`; g.fillText(o.tick ? (p.heard ? 'Ready' : '…') : String(p.score), x, y + 58, tw - 14);
      // how their last tap went, in words, over their own doll
      if (beat !== null && m && now - m.t < 800) { const u = (now - m.t) / 800, t = tag(CALLED[m.q], m.q === 2 ? c : m.q ? C.berry : '#7d6670', 34), s = Math.min(1.05, (tw + 8) / t.width) * (u < 0.12 ? 0.7 + u * 4 : u < 0.24 ? 1.18 - (u - 0.12) * 1.5 : 1); g.globalAlpha = clamp((1 - u) * 4); g.drawImage(t, x - (t.width * s) / 2, y - h - (o.pads ? 84 : 40) - (t.height * s) / 2, t.width * s, t.height * s); g.globalAlpha = 1; }
      if (o.pads) { const l = [0, 1, 2, 3].filter(b => (p.own[Math.min(v.line, p.own.length - 1)] || 0) & (1 << b)); l.forEach((b, j) => { const px = x + (j - (l.length - 1) / 2) * 44; g.fillStyle = PADS[b].c; g.beginPath(); g.arc(px, y - h - 24 - hop, 21, 0, 7); g.fill(); glyph(g, b, px, y - h - 24 - hop, 12, '#fff'); }); }
      g.globalAlpha = 1;
    });
  }

  // ---------- a song ----------
  private song(g: G2, v: View, r: number, i: TvInfo) {
    const R = ROUNDS[r], L = LOOK[R.id], ph = v.phase as { at: number }, ms = beatMs(r, v.tempo), late = v.rate === 1 ? Math.max(0, v.lag - SCREEN) : 0, b = (this.clock.at(i.now) - ph.at - late) / ms, show = shown(R), half = R.lines.length / 2, again = lineAt(R, half);
    const li = lineOf(R, b), x = li < 0 ? 0 : b - lineAt(R, li), go = CALL + COUNT, mine = show && li >= 0 && x >= go && x < go + ANSWER, count = counting(R, b), dance = b >= again - BREAK && b < again, dark = R.twist === 'dark' && mine;
    this.back(g, r); fan(g, 320, 1010, 640, b < 0 ? 0 : v.mood, L.c);
    // the rapper, talking on each word
    let mouth = 0; const say = (at: number) => { const d = b - at; if (d >= -0.05 && d < 0.55) mouth = Math.max(mouth, Math.sin(clamp((d + 0.05) / 0.6) * Math.PI)); }; if (li >= 0) R.lines[li].notes.forEach(n => say(lineAt(R, li) + n.t)); if (b < IN) [4, 5, 6, 7].forEach(say);
    const nod = b < 0 ? 0 : Math.cos(b * Math.PI * 2); puppet(g, r, 320, H + 6 + (nod + 1) * 5, 680, nod, mouth, Math.sin(b * Math.PI / 2) * 0.025);
    if (dark) { g.fillStyle = 'rgba(14,6,34,.62)'; g.fillRect(0, 0, W, H); }
    this.crowd(g, v, b < 0 ? null : b, { pads: R.twist === 'band' }); this.hud(g, v, r); this.pads(g, v, R, b, li, ph.at);
    // what is coming is up well before it starts: during the count, and at the end of the dance
    if (show) { if (li >= 0 && x < go + ANSWER) this.card(g, v, r, li, x, dark); } else { const second = b >= again - BREAK + 0.5, from = second ? again - 6 : 3.2, end = second ? BEATS - 8 : again - BREAK; if (b > from && b < end + 0.5) this.strip(g, v, r, b, second ? half : 0, Math.min((b - from) * 1.5, (end + 0.5 - b) * 2)); }
    if (b < 3.2) this.title(g, R.title, 110, 1); else if (show && b > 4.5 && b < IN) this.title(g, 'Listen!', 130, spring((b - 4.5) * 1.6));
    if (dance && (show || b < again - 6)) this.title(g, b % 8 < 4 ? 'Dance break!' : verdict(v.mood), 110, 1 + 0.05 * Math.abs(Math.cos(b * Math.PI)));
    if (li < 0 && b > BEATS - 8) this.title(g, `That's a wrap!`, 110, 1);
    if (count) this.title(g, count, count === 'Ready?' ? 120 : 210, 1 + 0.25 * (1 - (((b % 1) + 1) % 1)), show ? 560 : 660);
    // the first moment of a go, and how it went, before the next one is shown
    if (mine && x < go + 1.2) this.title(g, 'Go!', 120, 1, 560); else if (li >= 0 && show && x > go + ANSWER && v.was && v.was.line === li) this.title(g, verdict(v.was.room), 110, spring((x - go - ANSWER) * 1.2));
  }
  /** the four pads as they are on every phone, lighting up as the rapper plays them */
  private pads(g: G2, v: View, R: Round, b: number, li: number, at: number) {
    const cue = this.cues(v, at).beats, label = names(R), scratch = R.twist === 'scratch', now = [9, 9, 9, 9]; for (const c of cue) { const d = b - c.b; if (d >= 0 && d < 0.5) now[c.p] = Math.min(now[c.p], d); }
    places(R, li >= 0 ? li : b < lineAt(R, R.lines.length / 2) - BREAK ? 0 : R.lines.length - 1, spot(v)).forEach((p, k) => { const x = 24 + (k % 2) * 275, y = 112 + (k >> 1) * 112, lit = now[p] < 0.5, s = lit ? 1 + 0.12 * (1 - now[p] * 2) : 1; g.save(); g.translate(x + 132, y + 51); g.scale(s, s); g.globalAlpha = lit ? 1 : 0.9; g.fillStyle = PADS[p].c; rr(g, -132, -51, 265, 102, 18); g.fill(); if (lit) { g.lineWidth = 9; g.strokeStyle = C.paper; g.stroke(); } glyph(g, p, -84, 0, 32, '#fffaf0', scratch); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `34px ${DISP}`; g.fillText(label[p], -38, 12, 160); g.restore(); });
  }
  private title(g: G2, s: string, size: number, k: number, y = 300) { if (k <= 0) return; g.save(); g.translate(1245, y); g.scale(k, k); fit(g, s, 1200, size, 40); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.24; g.strokeStyle = C.paper; g.strokeText(s, 0, size * 0.36); g.fillStyle = C.red; g.fillText(s, 0, size * 0.36); g.restore(); }
  private hud(g: G2, v: View, r: number) {
    g.fillStyle = LOOK[ROUNDS[r].id].dark; rr(g, 24, 20, 540, 78, 18); g.fill(); g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `800 25px ${TEXT}`; g.fillText(`${HOW[v.level].name}, round ${v.round + 1} of ${v.set.length}`, 46, 50); g.fillStyle = C.paper; g.font = `32px ${DISP}`; g.fillText(ROUNDS[r].title, 46, 86, 380);
    // how the room is doing, line by line
    const n = ROUNDS[r].lines.length / 2, gap = 108 / n; for (let i = 0; i < n * 2; i++) { const x = 446 + (i % n) * gap, y = 42 + Math.floor(i / n) * 34; g.fillStyle = i < v.line ? C.gold : i === v.line ? C.paper : 'rgba(255,255,255,.25)'; g.fillRect(x, y - 11, gap - 6, 24); }
    v.sides.forEach((s, n) => { const x = 1890 - (2 - n) * 330 + 10; g.fillStyle = SIDE[s.id]; rr(g, x, 20, 320, 78, 18); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 30px ${TEXT}`; g.fillText(s.name, x + 20, 70, 150); g.textAlign = 'right'; g.font = `44px ${DISP}`; g.fillText(String(s.score), x + 302, 76, 140); });
  }
  /** the top of a card: what to do, and what a perfect tap is worth just now */
  private head(q: G2, h: number, c: string, bg: string, text: string, worth: number) { q.fillStyle = 'rgba(60,10,30,.25)'; q.fillRect(8, 10, LW, h); q.fillStyle = bg; q.fillRect(0, 0, LW, h); q.fillStyle = c; q.fillRect(0, 0, LW, 62); q.fillStyle = '#fff'; q.textAlign = 'left'; q.font = `34px ${DISP}`; q.fillText(text, 26, 43, LW - 400); if (worth) { q.textAlign = 'right'; q.fillStyle = C.paper; q.font = `30px ${DISP}`; q.fillText(`Perfect = ${worth}`, LW - 24, 42, 340); } }
  /** one line's notes. y: the middle of them; x: where the music is, in beats after the line starts; now: it is this line's turn */
  private notes(g: G2, v: View, R: Round, li: number, y: number, x: number, now: boolean, o: { secret?: boolean; dark?: boolean; listen?: boolean } = {}) {
    const back = R.twist === 'back', at = (t: number) => X0 + (back ? 7 - t : t) * BEAT, scratch = R.twist === 'scratch', l = taps(R, li, depthOf(v, li));
    if (R.lines[li].free) { for (let k = 0; k < 16; k++) { g.fillStyle = now && k / 2 <= x ? C.gold : 'rgba(58,22,38,.2)'; g.beginPath(); g.arc(X0 + (k * BEAT) / 2, y, k % 2 ? 9 : 16, 0, 7); g.fill(); } g.fillStyle = C.berry; g.textAlign = 'left'; g.font = `800 34px ${TEXT}`; g.fillText('Make it up! Any pads, on the beat', X0 - 16, y + 74); }
    l.forEach(n => {
      const px = at(n.t), tight = l.some(m => m !== n && Math.abs(m.t - n.t) <= 0.5), open = now ? clamp((x - n.t) * 5) : 0, dim = o.listen && x < n.t - 0.1 ? 0.55 : 1; note(g, px, y, tight ? 66 : 84, o.secret ? '#9a7f88' : PADS[n.p].c, open, o.secret && open < 0.5 ? null : n.p, scratch, dim);
      if (n.w && !o.secret) { g.fillStyle = dim < 1 ? 'rgba(58,22,38,.45)' : C.ink; g.textAlign = 'center'; g.font = `800 ${tight ? 29 : 34}px ${TEXT}`; const room = Math.min(2, ...l.filter(m => m !== n && m.w).map(m => Math.abs(m.t - n.t))) * BEAT - 6, half = Math.min(room, g.measureText(n.w).width) / 2; g.fillText(n.w, Math.max(px, LX + 12 + half), y + 78, room); }
    });
    // scissors cut along under it as it goes
    const yy = y + 100, sx = at(Math.max(-0.4, Math.min(x, 7.6))), from = LX + 26, to = LX + LW - 26; g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = o.dark ? '#8f79c4' : '#c9ab8d'; g.beginPath(); g.moveTo(now && !back ? sx : from, yy); g.lineTo(now && back ? sx : to, yy); g.stroke(); g.setLineDash([]);
    if (now) { g.fillStyle = 'rgba(228,65,47,.85)'; g.fillRect(sx - 3, y - 62, 6, 160); g.save(); g.translate(sx, yy); if (back) g.scale(-1, 1); scissors(g, Math.abs(Math.sin(x * Math.PI)) * 0.9, 0.42); g.restore(); }
  }
  /** a line that is shown first and tapped back after, on one card. b: beats into the line */
  private card(g: G2, v: View, r: number, li: number, b: number, dark: boolean) {
    const R = ROUNDS[r], call = b < CALL, go = CALL + COUNT, x = call ? b : b - go, d = depthOf(v, li), end = go + ANSWER, inn = b < 0.5 ? b * 2 : b > end - 0.4 ? (end - b) * 2.5 : 1;
    pleats(g, LX, LY, LW, LH, inn, q => this.head(q, LH, call ? LOOK[R.id].c : x < 0 ? C.berry : dark ? '#7a4fc0' : C.win, dark ? '#2a1a4a' : x < 0 || call ? C.paper : '#fff3c4', call ? `${R.who}: listen!` : x < 0 ? 'Get ready…' : dark ? 'From memory!' : 'Tap it back!', WORTH(d)), 10); if (inn < 1) return;
    // in the dark there is nothing to go by; at the start, where the taps fall
    if (dark && tier(d) > 1) { g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.font = `96px ${DISP}`; g.fillText('? ? ?', LX + LW / 2, NY + 34); } else this.notes(g, v, R, li, NY, x, true, { listen: call, secret: dark, dark });
  }
  /** a live round: two lines at a time, one under the other. While one is played the other is already there, and nothing moves. first: the line this half starts with */
  private strip(g: G2, v: View, r: number, b: number, first: number, inn: number) {
    const R = ROUNDS[r], n = R.lines.length / 2, li = Math.max(first, Math.min(first + n - 1, first + Math.floor((b - lineAt(R, first)) / 8))), x = b - lineAt(R, li), h = 62 + ROW * 2 + 40;
    pleats(g, LX, LY, LW, h, inn, q => { this.head(q, h, LOOK[R.id].c, C.paper, R.lines[li].free ? 'Your own line!' : R.twist === 'scratch' ? 'Live! Swipe along' : R.twist === 'back' ? 'Live! Right to left' : R.twist === 'band' ? 'Live! Tap your own sound' : 'Live! Tap along', WORTH(depthOf(v, li))); if (x >= -1) { q.fillStyle = '#ffe9a8'; q.fillRect(0, 62 + ((li - first) % 2) * (ROW + 20), LW, ROW + 20); } }, 10); if (inn < 1) return;
    for (const k of [li, x < 0.7 && li > first ? li - 1 : li + 1]) if (k < first + n) this.notes(g, v, R, k, LY + 62 + 76 + ((k - first) % 2) * (ROW + 20), k === li ? x : 9, k === li);
  }

  // ---------- between songs ----------
  private intro(g: G2, v: View, r: number, t: number) {
    const R = ROUNDS[r], was = v.round ? v.set[v.round - 1] : -1; ready(r);
    // the last stage folds up small, and the next one opens out of it
    g.fillStyle = C.berry; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 12; k++) g.fillRect(k * 180 - 40, 0, 60, H);
    if (t < 1300) { unfold(g, stage(was), 1 - t / 1300); return; } unfold(g, stage(r), (t - 1300) / 1500); if (t < 2800) return;
    fan(g, 420, 1010, 640, ease((t - 2900) / 900) * 0.7, LOOK[R.id].c); popup(g, 420, H + 6, (t - 2800) / 650, q => puppet(q, r, 0, 0, 760, Math.sin(t / 160), t > 4200 && t < 6600 ? Math.abs(Math.sin(t / 90)) : 0));
    const p = (t - 3300) / 700, x = 860, w = 1000; pleats(g, x, 210, w, 430, p, q => { q.fillStyle = 'rgba(60,10,30,.3)'; q.fillRect(10, 12, w, 430); q.fillStyle = C.paper; q.fillRect(0, 0, w, 430); q.fillStyle = LOOK[R.id].c; q.fillRect(0, 0, w, 92); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `40px ${DISP}`; q.fillText(`Round ${v.round + 1}: ${R.who}`, w / 2, 61, w - 60); q.fillStyle = C.ink; fit(q, R.title, w - 80, 104, 50); q.fillText(R.title, w / 2, 212); q.font = `800 36px ${TEXT}`; q.fillStyle = C.berry; wrap(q, R.how + (moved(v, R) ? ' And your pads have moved!' : ''), w / 2, 280, w - 90, 46, 3); }, 8);
    if (t > 4300) { const label = names(R); PADS.forEach((q, k) => popup(g, 985 + k * 250, 860, (t - 4300 - k * 160) / 450, h => { note(h, 0, -92, 130, q.c, clamp((t - 4700 - k * 160) / 300), k, R.twist === 'scratch'); h.fillStyle = C.ink; h.textAlign = 'center'; h.lineWidth = 9; h.strokeStyle = C.paper; h.lineJoin = 'round'; h.font = `34px ${DISP}`; h.strokeText(label[k], 0, 24); h.fillText(label[k], 0, 24); })); }
  }
  private check(g: G2, v: View, t: number, i: TvInfo) {
    popup(g, W / 2, 470, (t + 2500) / 600, q => { q.fillStyle = 'rgba(60,10,30,.25)'; q.fillRect(-640, -380, 1296, 396); q.fillStyle = C.paper; q.fillRect(-650, -390, 1300, 390); q.fillStyle = C.red; q.fillRect(-650, -390, 1300, 92); q.textAlign = 'center'; q.fillStyle = '#fff'; q.font = `46px ${DISP}`; q.fillText('Sound check', 0, -328); q.fillStyle = C.ink; fit(q, 'Tap along with the claps', 1180, 78, 40); q.fillText('Tap along with the claps', 0, -190); q.fillStyle = C.berry; q.font = `800 38px ${TEXT}`; q.fillText('Use your ears, not your eyes. This sets the timing on every phone.', 0, -112, 1200); const s = Math.max(0, Math.ceil((v.until - i.now) / 1000)); q.fillStyle = C.dim; q.fillText(t < 0 ? 'Get ready…' : s > 3 ? `${s} seconds` : 'Lovely!', 0, -42); });
    g.save(); g.translate(-285, 0); this.crowd(g, v, null, { tick: true }); g.restore();
  }
  private marks(g: G2, v: View, r: number, t: number) {
    const over = v.phase.k === 'over', at = (v.phase as { at: number }).at; if (this.page !== at) { this.page = at; this.slams = 0; fetchLetters(); } const l = v.players.slice().sort((a, b) => b.score - a.score), tops = l.filter(p => p.score === l[0].score), stars = tops.map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), best = Math.max(0, ...v.players.map(p => p.got[v.round] || 0)), n = l.length;
    const headline = !over ? 'Wrapped up!' : v.solo ? (n < 2 ? `${l[0].score} points!` : `${stars} ${tops.length > 1 ? 'win' : 'wins'}!`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, sub = over && v.won ? 'All six on Hard! Insane is now unlocked' : !over ? `${ROUNDS[r].who}: ${verdict(v.mood).toLowerCase()}` : v.solo ? 'Now that is a wrap star' : `Star of the night: ${stars}`;
    popup(g, W / 2, 232, t / 600, q => { q.fillStyle = 'rgba(60,10,30,.25)'; q.fillRect(-770, -196, 1560, 210); q.fillStyle = C.paper; q.fillRect(-780, -206, 1560, 206); q.textAlign = 'center'; q.fillStyle = C.red; fit(q, headline, 1480, 96, 40); q.fillText(headline, 0, -92); q.fillStyle = C.berry; q.font = `800 40px ${TEXT}`; q.fillText(sub, 0, -30, 1480); });
    if (!v.solo) v.sides.forEach((s, k) => popup(g, 540 + k * 840, 340, (t - 300) / 500, q => { q.fillStyle = SIDE[s.id]; q.fillRect(-390, -84, 780, 84); q.fillStyle = '#fff'; q.font = `46px ${DISP}`; q.textAlign = 'left'; q.fillText(s.name, -360, -26, 400); q.textAlign = 'right'; q.fillText(String(s.score), 360, -26, 300); }));
    const y0 = v.solo ? 268 : 366, rh = Math.min(n < 5 ? 140 : 112, (1010 - y0) / n), w = 1040, x = over ? 640 : 330;
    l.forEach((p, k) => pleats(g, x, y0 + k * rh, w, rh - 12, (t - 500 - k * 170) / 600, q => {
      const c = colour(v, p), h = rh - 12, m = h / 2; q.fillStyle = 'rgba(60,10,30,.22)'; q.fillRect(6, 8, w, h); q.fillStyle = C.paper; q.fillRect(0, 0, w, h); q.fillStyle = c; q.fillRect(0, 0, 16, h); const hh = Math.min(h - 6, 92); q.drawImage(head(p.icon, c), 30, m - hh / 2, hh * (130 / 158) , hh); q.fillStyle = C.ink; q.textAlign = 'left'; q.font = `${Math.min(40, h * 0.46)}px ${DISP}`; const h2 = over ? [0, 1].map(j => p.hits.reduce((a, z) => a + ((z && z[j]) || 0), 0)) : p.hits[v.round] || [0, 0], tall = h >= 84; q.fillText(p.name, 130, m + (tall ? 0 : 14), 400); if (tall) { q.font = `800 27px ${TEXT}`; q.fillStyle = C.dim; q.fillText(`${h2[0]} perfect, ${h2[1]} near`, 130, m + 34, 420); }
      q.font = `800 32px ${TEXT}`; q.fillStyle = C.dim; q.textAlign = 'right'; if (p.birds) { bird(q, 590, m + 8, 0.45, c, 0.6); q.fillText(`× ${p.birds}`, 685, m + 11); } const got = p.got[v.round] || 0; if (!over) { q.fillStyle = got === best && got ? C.win : C.dim; q.fillText(`+${got}${got === best && got ? ' best!' : ''}`, 885, m + 11, 190); } q.fillStyle = C.ink; q.font = `${Math.min(46, h * 0.52)}px ${DISP}`; q.fillText(String(p.score), w - 24, m + 16, 125);
    }, 10));
    // the grades come down one after another, over everything
    l.forEach((p, k) => { const s = over ? p.overall : p.grade, a = t / 1000 - lands(k, n, 1.4 + n * 0.12); stamp(g, s, x + w + 110, y0 + k * rh + (rh - 12) / 2, Math.min(136, rh * 1.12), a, k); if (s && a > 0.14 && k >= this.slams) { this.slams = k + 1; if (a < 1) slam(s); } });
    if (over) tops.slice(0, 3).forEach((p, k) => popup(g, 330 - (tops.length - 1) * 60 + k * 130, 1000, (t - 700) / 600, q => q.drawImage(doll(p.icon, colour(v, p), 'happy', 1.6), -190, -640 + Math.abs(Math.sin(t / 260)) * -26, 380, 646)));
    if (over && t > 1500 && this.birds.length < 3 && Math.random() < 0.03) this.birds.push({ x: 200 + Math.random() * 1500, y: 1000, c: COLOURS[Math.floor(Math.random() * 8)], t: 0 });
  }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658, m = v.settings.teams; g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `128px ${DISP}`; g.lineWidth = 30; g.strokeStyle = C.paper; g.strokeText('Wrap Stars', 622, 160); g.fillStyle = C.red; g.fillText('Wrap Stars', 622, 160); g.font = `800 40px ${TEXT}`; g.fillStyle = '#fff'; g.fillText('Hear the rap. Tap the beat.', 622, 236, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 4);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SIDE[s.id], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 3)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `800 32px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1030, 1140); } }
    g.fillStyle = C.berry; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.off; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320);
      g.fillStyle = C.off; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.off; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
  private list(g: G2, v: View, title: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = c; rr(g, x + w / 2 - 260, 276, 520, 64, 16); g.fill(); g.fillStyle = c === C.gold ? C.ink : '#fff'; g.textAlign = 'center'; g.font = `34px ${DISP}`; g.fillText(title, x + w / 2, 320, 490); if (!l.length) { g.fillStyle = '#fff'; g.font = `800 34px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 480); }
    l.forEach((p, k) => { const row = Math.floor(k / cols), inRow = Math.min(cols, l.length - row * cols), rows = Math.ceil(l.length / cols), h = rows > 2 ? 160 : 260, gap = Math.min(240, w / cols), px = x + w / 2 + ((k % cols) - (inRow - 1) / 2) * gap, y = 620 + row * (h + 62) - (rows > 2 ? 60 : 0), wd = h * (DW / DH); if (!this.opened[p.icon]) { this.opened[p.icon] = performance.now(); paper(0.25); }
      popup(g, px, y, (performance.now() - this.opened[p.icon]) / 500, q => q.drawImage(doll(p.icon, colour(v, p), 'happy'), -wd / 2, -h, wd, h)); const cc = colour(v, p); g.fillStyle = cc; rr(g, px - gap / 2 + 8, y - 2, gap - 16, 46, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 28px ${TEXT}`; g.fillText(brief(g, p.name, gap - 34), px, y + 31, gap - 34); });
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { g.font = `${max}px ${DISP}`; const m = g.measureText(t).width; g.font = `${m > w ? Math.max(min, Math.floor((max * w) / m)) : max}px ${DISP}`; }
