// Bauble Beats on the TV: everybody's strings of lights going round together, the crowd's shouts, the battle, and the song at the end.
import { brief, qrCanvas, rr, wrap, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { act, badge } from '../party/cast';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { BAND, SHOW, T, type Kind, type PubPlayer, type View } from './engine';
import { BACKS, STEPS, STYLES, barMs, inst, wish } from './music';
import { C, COLOURS, DISP, H, ROW, SCENE, SIDE, TEXT, W, backdrop, falling, strings, type Box } from './scene';
import { air, slam, sounds, tune } from './sound';
import { finale, songOf, spare } from './songs';
import { Mixer, where } from './mixer';

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3), pop = (x: number) => { const k = clamp(x); return k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: View, p: PubPlayer) => (v.solo || !SIDE[p.side] ? COLOURS[v.players.indexOf(p) % COLOURS.length] : SIDE[p.side]);
export const ABOUT: Record<Kind, { name: string; icon: string; how: string; tip: string }> = {
  lab: { name: 'Sound Lab', icon: '🎙️', how: 'Record a silly noise on your phone, or twist a toy one. It will be your own drum all game!', tip: 'Make a noise to be proud of' },
  ear: { name: 'By Ear', icon: '👂', how: 'The TV plays a hidden beat, round and round. Listen, and switch on the same lights on your phone.', tip: 'Listen first. Boom is low, Snap is sharp, Tick is tiny' },
  band: { name: 'The Band', icon: '🎶', how: 'One instrument each, all playing together. The crowd will shout what it wants: change your lights before the bar runs out!', tip: 'Watch for the crowd\'s shouts' },
  battle: { name: 'Beat Battle', icon: '🔥', how: 'Build your best beat in secret. Then everybody hears them all, without knowing whose is whose, and gives them marks.', tip: 'Boom on one, Snap on the claps, and leave some gaps' },
};
export const letter = (i: number) => 'ABCDEFGH'[i] || String(i + 1);
const fit = (g: G2, s: string, w: number, big: number, small: number, face = DISP) => { let z = big; g.font = `${z}px ${face}`; while (z > small && g.measureText(s).width > w) g.font = `${(z -= 4)}px ${face}`; return z; };

export class BeatsTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; mixer = new Mixer(); private slams = 0; private page = 0; private hops = new Map<string, number>();
  private bits = Array.from({ length: 46 }, (_, i) => ({ x: (i * 397) % W, y: (i * 211) % H, r: 5 + (i % 4) * 2, a: i }));
  constructor() { (window as any).__mix = this.mixer; /* for automated tests */ }
  hush() { this.mixer.stop(); }
  /** with no TV: a phone that has lights to switch on needs all its own room */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; return k === 'lab' || k === 'ear' || k === 'band' || k === 'make' ? null : k === 'show' ? [60, 120, 1800, 800] : k === 'parade' && me.busy ? [360, 130, 1200, 760] : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before); this.before = v; } const ph = v.phase, t = 'at' in ph ? (i.now - ph.at) * v.rate : 0, song = songOf(v);
    if (i.quiet || v.rate > 1.5) this.mixer.stop(); else this.mixer.run(song, i.now); const at = song ? where(song, i.now) : -1, step = song && at < song.steps ? at : -1;
    switch (ph.k) {
      case 'lobby': backdrop(g, ''); falling(g, this.bits, i.dt, false); this.lobby(g, v, i); return;
      case 'intro': this.intro(g, v, t, i); return;
      case 'lab': backdrop(g, 'lab'); this.working(g, v, 'Make your own sound!', 'Phones ready. A bit of quiet, please: the microphones are listening', p => (p.done ? 'Got one!' : 'Making a noise…'), i); break;
      case 'parade': this.parade(g, v, t, i); break;
      case 'ear': case 'shown': this.ear(g, v, t, step, i); break;
      case 'band': case 'vote': this.band(g, v, step, i); break;
      case 'make': backdrop(g, 'stage'); this.working(g, v, 'Build your best beat', 'Hold your phone to your ear to hear it. Keep it secret!', p => `${p.on} light${p.on === 1 ? '' : 's'}${p.done ? '. Ready!' : ''}`, i); break;
      case 'show': this.show(g, v, step, i); break;
      case 'marks': backdrop(g, v.kind === 'lab' ? 'lab' : v.kind === 'battle' ? 'stage' : 'band'); falling(g, this.bits, i.dt, true); this.marks(g, v, t); break;
      case 'over': this.over(g, v, t, step, i); break;
    }
  }

  // ---------- pieces ----------
  private card(g: G2, x: number, y: number, w: number, h: number, c = C.panel, r = 30) { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); g.lineWidth = 3; g.strokeStyle = C.edge; g.stroke(); }
  private say(g: G2, s: string, x: number, y: number, size: number, c: string = C.snow, w = 1700, align: CanvasTextAlign = 'center') { fit(g, s, w, size, 24); g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = C.ink; g.strokeText(s, x, y, w); g.fillStyle = c; g.fillText(s, x, y, w); }
  private head(g: G2, v: View, i: TvInfo, clock = true) {
    this.card(g, 30, 24, 560, 76, C.panel, 38); g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `38px ${DISP}`; g.fillText(`${ABOUT[v.kind].icon} ${ABOUT[v.kind].name}`, 62, 76, 330); g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `800 28px ${TEXT}`; g.fillText(`${v.round + 1} of ${v.rounds.length}`, 560, 73);
    v.sides.forEach((s, n) => { const x = 640 + n * 330; g.fillStyle = SIDE[s.id]; rr(g, x, 24, 310, 76, 38); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 32px ${TEXT}`; g.fillText(s.name, x + 28, 74, 150); g.textAlign = 'right'; g.font = `42px ${DISP}`; g.fillText(String(s.score), x + 284, 77, 110); });
    if (!clock) return; const left = Math.max(0, Math.ceil((v.until - i.now) / 1000)); this.card(g, 1730, 24, 160, 76, left <= 10 ? '#a3203a' : C.panel, 38); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `46px ${DISP}`; g.fillText(String(left), 1810, 79);
  }
  /** faces along the bottom, each with a line of words. Anyone who has finished gets a tick */
  private faces(g: G2, v: View, y: number, words: (p: PubPlayer) => string, good: (p: PubPlayer) => boolean) {
    const n = v.players.length, gap = Math.min(300, 1800 / n); if (n > 6) y -= 36; /* clear of the Settings button */ v.players.forEach((p, k) => { const x = W / 2 + (k - (n - 1) / 2) * gap, c = colour(v, p), w = gap - 14; g.globalAlpha = p.online ? 1 : 0.45; this.card(g, x - w / 2, y, w, 176, C.panel, 24); badge(g, p.icon, c, x, y + 58, 42); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(brief(g, p.name, w - 16), x, y + 132, w - 16); g.fillStyle = good(p) ? C.win : C.dim; g.font = `800 25px ${TEXT}`; g.fillText(words(p), x, y + 164, w - 14); if (good(p)) { g.fillStyle = C.win; g.beginPath(); g.arc(x + 46, y + 28, 19, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 37, y + 28); g.lineTo(x + 44, y + 36); g.lineTo(x + 56, y + 20); g.stroke(); } g.globalAlpha = 1; });
  }
  private dancers(g: G2, v: View, y: number, h: number, i: TvInfo, mood: (p: PubPlayer) => 'happy' | 'idle' | 'think', x0 = 0, w = W) { const n = v.players.length, gap = Math.min(h * 0.72, w / n); v.players.forEach((p, k) => act(g, p.icon, colour(v, p), mood(p), x0 + w / 2 + (k - (n - 1) / 2) * gap, y, h, i.now, k, true)); }

  // ---------- rounds ----------
  private intro(g: G2, v: View, t: number, i: TvInfo) {
    const A = ABOUT[v.kind], k = pop(t / 600); backdrop(g, v.kind === 'lab' ? 'lab' : v.kind === 'battle' ? 'stage' : 'band'); falling(g, this.bits, i.dt, false); this.dancers(g, v, 1090, 300, i, () => 'happy'); if (k <= 0) return;
    g.save(); g.translate(W / 2, 420); g.scale(k, k); this.card(g, -720, -290, 1440, 580, C.panel, 44); g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 36px ${TEXT}`; g.fillText(`Round ${v.round + 1} of ${v.rounds.length}`, 0, -222); this.say(g, `${A.icon} ${A.name}`, 0, -90, 130, C.gold, 1340); g.fillStyle = C.snow; g.font = `800 44px ${TEXT}`; g.textAlign = 'center'; wrap(g, A.how, 0, 10, 1300, 58, 4);
    if (v.kind !== 'lab') { g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText(v.kind === 'ear' ? `${v.half ? 'Two' : 'Three or four'} rows of lights` : `In the style of ${STYLES[v.style].name}`, 0, 244); } g.restore();
  }
  private working(g: G2, v: View, title: string, sub: string, words: (p: PubPlayer) => string, i: TvInfo) {
    falling(g, this.bits, i.dt, false); this.head(g, v, i); this.say(g, title, W / 2, 230, 110, C.gold); this.card(g, 260, 264, 1400, 72, C.panel, 36); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; g.fillText(sub, W / 2, 312, 1350); this.dancers(g, v, 850, v.players.length > 5 ? 330 : 420, i, p => (p.done ? 'happy' : 'think')); this.faces(g, v, 866, words, p => p.done);
  }
  private parade(g: G2, v: View, t: number, i: TvInfo) {
    backdrop(g, 'lab'); falling(g, this.bits, i.dt, false); this.head(g, v, i, false); const n = Math.floor(t / T.parade), p = v.players[n]; if (p) {
      const u = (t % T.parade) / T.parade, c = colour(v, p), beat = [0.115, 0.49, 0.615, 0.74, 0.865].map(q => u - q).filter(q => q >= 0 && q < 0.2); for (const q of beat) { g.strokeStyle = c; g.globalAlpha = 1 - q / 0.2; g.lineWidth = 16; g.beginPath(); g.arc(W / 2, 560, 200 + q * 1300, 0, 7); g.stroke(); } g.globalAlpha = 1; act(g, p.icon, c, beat.length ? 'happy' : 'idle', W / 2, 860, 560, i.now, n, true); this.say(g, `${p.name}'s sound`, W / 2, 220, 110, C.gold);
    } else { this.say(g, 'Which was the best?', W / 2, 230, 110, C.gold); this.say(g, 'Pick your favourite on your phone', W / 2, 320, 54); this.dancers(g, v, 850, 420, i, () => 'happy'); }
    this.faces(g, v, 880, q => (v.players.length > 2 ? (q.voted ? 'Voted' : '') : ''), q => q.voted);
  }
  private ear(g: G2, v: View, t: number, step: number, i: TvInfo) {
    const open = v.phase.k === 'shown', hid = v.hidden || [0, 0, 0, 0], rows = hid[3] ? 4 : hid[2] ? 3 : 2, b: Box = { x: 420, y: 330, w: 1340, h: rows * 118 }; backdrop(g, 'band'); falling(g, this.bits, i.dt, false); this.head(g, v, i, !open); this.say(g, open ? 'Here it is!' : 'What is the hidden beat?', W / 2, 240, 100, C.gold); this.card(g, 130, 304, 1660, b.h + 52);
    ['Boom', 'Snap', 'Tick', 'Cowbell'].slice(0, rows).forEach((s, r) => { const y = b.y + (r + 0.5) * 118; g.textAlign = 'left'; g.fillStyle = ROW[r]; g.font = `50px ${DISP}`; g.fillText(s, 166, y + 6, 210); const n = v.clue[r]; if (!open && n) { g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText(`${n} light${n > 1 ? 's' : ''}`, 168, y + 40); } });
    strings(g, hid, b, step, v.half, rows, !open || t < 500); this.faces(g, v, 866, p => (open ? p.notes[v.round] || '' : p.done ? 'Got it!' : 'Listening…'), p => (open ? p.grade === 'S+' || (p.notes[v.round] || '').indexOf('Every') === 0 : p.done));
  }
  private band(g: G2, v: View, step: number, i: TvInfo) {
    const vote = v.phase.k === 'vote', n = v.players.length, st = STYLES[v.style], top = 122, h = Math.min(220, (H - top - 20) / n), LW = 1310; backdrop(g, 'band'); this.head(g, v, i, vote);
    v.players.forEach((p, k) => {
      const y = top + k * h, c = colour(v, p), won = !vote && v.did && v.did.includes(p.rid) && this.fresh(v, step), hit = p.pat && step >= 0 && p.pat.some(r => r & (1 << (Math.floor(step) % STEPS))); if (hit) this.hops.set(p.rid, i.now); const hop = Math.max(0, 1 - (i.now - (this.hops.get(p.rid) || 0)) / 180);
      this.card(g, 24, y, LW, h - 10, won ? 'rgba(24,110,66,.92)' : C.panel, 22); g.globalAlpha = p.online ? 1 : 0.45; badge(g, p.icon, c, 84, y + h / 2 - 2 - hop * 8, Math.min(44, h * 0.38)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 ${h > 130 ? 34 : 28}px ${TEXT}`; g.fillText(brief(g, p.name, 190), 146, y + h / 2 - 6, 190); g.fillStyle = c; g.font = `${h > 130 ? 32 : 26}px ${DISP}`; g.fillText(`${inst(p.inst).icon} ${inst(p.inst).name}`, 146, y + h / 2 + 30, 200); g.globalAlpha = 1;
      strings(g, p.pat || [0, 0, 0, 0], { x: 356, y: y + 6, w: 940, h: h - 22 }, step, v.half);
    });
    const X = 1360, w = 530; this.card(g, X, top, w, 640); g.textAlign = 'center'; const mid = X + w / 2;
    if (vote) { this.say(g, 'Star of', mid, top + 110, 84, C.gold, w - 40); this.say(g, 'the band?', mid, top + 200, 84, C.gold, w - 40); g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.textAlign = 'center'; wrap(g, 'Vote on your phone. Not for yourself!', mid, top + 290, w - 60, 48, 3); g.fillStyle = C.dim; g.fillText(`${v.players.filter(p => p.voted).length} of ${n} voted`, mid, top + 480); }
    else {
      const bars = v.phase.k === 'band' ? (i.now - v.phase.at) / (barMs(st) / v.rate) : 0, each = BAND.each[v.half ? 0 : v.settings.hard === 2 ? 2 : 1], warm = bars < BAND.warm, done = v.wish >= BAND.wishes, left = warm ? BAND.warm - bars : BAND.warm + (v.wish + 1) * each - bars;
      if (done) { this.say(g, 'Big finish!', mid, top + 180, 90, C.gold, w - 40); g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; wrap(g, 'Play whatever you like', mid, top + 270, w - 60, 48, 2); }
      else if (warm) { this.say(g, 'Get playing!', mid, top + 130, 84, C.gold, w - 40); g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.textAlign = 'center'; wrap(g, 'Switch on some lights. The crowd will soon shout what it wants.', mid, top + 220, w - 60, 50, 5); }
      else { g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText(`The crowd shouts (${v.wish + 1} of ${BAND.wishes})`, mid, top + 62, w - 40); g.fillStyle = C.snow; const s = wish(v.wishes[v.wish]).say, z = s.length > 34 ? 62 : 74; g.font = `${z}px ${DISP}`; wrap(g, s, mid, top + 160, w - 50, z * 1.12, 5); }
      if (!done) { const k = clamp(left / (warm ? BAND.warm : each)), last = left < 1.5; g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, X + 30, top + 540, w - 60, 34, 17); g.fill(); if (k > 0.06) { g.fillStyle = last ? C.red : C.win; rr(g, X + 30, top + 540, (w - 60) * k, 34, 17); g.fill(); } g.fillStyle = last ? C.red : C.dim; g.textAlign = 'center'; g.font = `800 30px ${TEXT}`; g.fillText(last ? 'Now!' : `${Math.ceil(left)} times round`, mid, top + 614); }
      if (v.did && this.fresh(v, step)) { const m = v.did.length, s = m === n && n > 1 ? 'Everybody! Bonus!' : m ? `${m} of ${n} did it!` : 'Nobody? Boo!'; this.card(g, X, 780, w, 110, m ? 'rgba(24,110,66,.95)' : 'rgba(130,30,50,.95)'); this.say(g, s, mid, 854, 56, C.snow, w - 40); }
    }
    this.card(g, X, 910, w, 146); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `38px ${DISP}`; g.fillText(st.name, mid, 951); g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; const extra = spare(v); g.fillText(extra.length ? `The elves are on ${extra.map(x => inst(x).name.toLowerCase()).join(' and ')}` : `${st.bpm} beats a minute`, mid, 987, w - 30); g.fillText('Pink lights are your own sounds', mid, 1018, w - 30);
  }
  /** the first two bars after a shout was judged */
  private fresh(v: View, step: number) { if (!v.did || !v.wish) return false; const each = BAND.each[v.half ? 0 : v.settings.hard === 2 ? 2 : 1]; return step / STEPS < BAND.warm + v.wish * each + 2.2; }
  private show(g: G2, v: View, step: number, i: TvInfo) {
    backdrop(g, 'stage'); falling(g, this.bits, i.dt, true); this.head(g, v, i, false); const q = v.now; if (!q) return; const rows = ['Boom', 'Snap', 'Tick', 'Own sound'], over = step < 0 && i.now > (v.phase as { at: number }).at + 1000; this.say(g, `Beat ${letter(q.i)}`, W / 2, 240, 120, C.gold); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(`${BACKS[q.back].icon} ${BACKS[q.back].name}, ${STYLES[v.style].name}`, W / 2, 292);
    this.card(g, 130, 316, 1660, 496); rows.forEach((s, r) => { g.textAlign = 'left'; g.fillStyle = ROW[r]; g.font = `44px ${DISP}`; g.fillText(s, 162, 340 + (r + 0.5) * 112 + 16, 230); }); strings(g, q.pat, { x: 410, y: 340, w: 1360, h: 448 }, step, v.half);
    const voted = v.players.filter(p => p.voted).length; this.faces(g, v, 866, p => (p.voted ? 'Marked' : ''), p => p.voted); if (over && voted < v.players.length) this.say(g, 'Marks, please!', W / 2, 600, 120, C.gold);
    for (let k = 0; k < SHOW; k++) { g.fillStyle = step >= 0 && k <= Math.floor(step / STEPS) ? C.gold : 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(W / 2 + (k - 1.5) * 44, 838, 11, 0, 7); g.fill(); }
  }

  // ---------- scores ----------
  private rows(g: G2, v: View, x: number, y0: number, w: number, bottom: number, t: number, over: boolean) {
    const at = (v.phase as { at: number }).at; if (this.page !== at) { this.page = at; this.slams = 0; fetchLetters(); } const l = v.players.slice().sort((a, b) => b.score - a.score), n = l.length, rh = Math.min(over ? 116 : 122, (bottom - y0) / n), best = Math.max(1, ...v.players.map(p => p.got[v.round] || 0));
    l.forEach((p, k) => {
      const a = ease((t - 400 - k * 140) / 450); if (a <= 0) return; const y = y0 + k * rh, h = rh - 10, m = y + h / 2, c = colour(v, p), dx = (1 - a) * -300, got = p.got[v.round] || 0; g.globalAlpha = a; this.card(g, x + dx, y, w, h, C.panel, 20); g.fillStyle = c; rr(g, x + dx, y, 14, h, 7); g.fill(); badge(g, p.icon, c, x + dx + 66, m, Math.min(38, h * 0.4)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `${Math.min(42, h * 0.5)}px ${DISP}`; const r = v.results.find(q => q.rid === p.rid), tall = h > 74; g.fillText(brief(g, p.name, over ? 300 : 340), x + dx + 122, m + (tall && !over ? -2 : 14), over ? 300 : 340);
      if (tall && !over) { g.font = `800 25px ${TEXT}`; g.fillStyle = C.dim; g.fillText(p.notes[v.round] || 'No points this time', x + dx + 122, m + 33, 380); } if (!over && r && w > 1200) { g.font = `800 27px ${TEXT}`; g.fillStyle = r.crowd >= 30 || (r.room === null && r.crowd > 60) ? C.win : C.dim; g.fillText(brief(g, `"${r.crowd > (r.room === null ? 60 : 30) && r.good ? r.good : r.bad || r.good}"`, 560), x + dx + 520, m + 10, 560); }
      g.textAlign = 'right'; if (!over) { g.font = `36px ${DISP}`; g.fillStyle = got === best ? C.win : C.dim; g.fillText(`+${got}`, x + dx + w - 160, m + 14, 130); } g.fillStyle = C.gold; g.font = `${Math.min(50, h * 0.58)}px ${DISP}`; g.fillText(String(p.score), x + dx + w - 26, m + 17, 130); g.globalAlpha = 1;
    });
    l.forEach((p, k) => { const s = over ? p.overall : p.grade; if (!s) return; const a = t / 1000 - lands(k, n, 1.3 + n * 0.1); stamp(g, s, x + w + 92, y0 + k * rh + (rh - 10) / 2, Math.min(124, rh * 1.08), a, k); if (a > 0.14 && k >= this.slams) { this.slams = k + 1; if (a < 1) slam(s); } }); return l;
  }
  private marks(g: G2, v: View, t: number) {
    const r = v.results[0], top = r && v.players.find(p => p.rid === r.rid), star = Object.keys(v.stars).sort((a, b) => v.stars[b] - v.stars[a])[0], who = v.players.find(p => p.rid === star), title = v.kind === 'battle' && top ? `Best beat: ${top.name}!` : who ? (v.kind === 'lab' ? `Best noise: ${who.name}!` : `Star of the band: ${who.name}!`) : v.kind === 'lab' ? 'What a racket!' : 'How did it go?'; this.say(g, title, W / 2, 130, 100, C.gold); let y = 176;
    if (!v.solo) { v.sides.forEach((s, k) => { const x = 330 + k * 640; g.fillStyle = SIDE[s.id]; rr(g, x, 172, 620, 78, 39); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `44px ${DISP}`; g.fillText(s.name, x + 36, 226, 320); g.textAlign = 'right'; g.fillText(String(s.score), x + 584, 226, 200); }); y = 272; } this.rows(g, v, 200, y, 1330, 1050, t, false);
  }
  private over(g: G2, v: View, t: number, step: number, i: TvInfo) {
    const f = finale(v), bar = Math.floor(Math.max(0, step) / STEPS), now = f.who(bar), p = v.players.find(q => q.rid === now.rid), l = v.players.slice().sort((a, b) => b.score - a.score), tops = l.filter(q => q.score === l[0].score), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), k = bar % f.bars;
    backdrop(g, 'stage'); falling(g, this.bits, i.dt, true); this.say(g, v.solo ? (l.length < 2 ? `${l[0].score} points!` : `${tops.map(q => q.name).join(' and ')} ${tops.length > 1 ? 'win' : 'wins'}!`) : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`, W / 2, 130, 110, C.gold); let y = 180; if (!v.solo) { v.sides.forEach((s, n) => { const x = 40 + n * 400; g.fillStyle = SIDE[s.id]; rr(g, x, 172, 384, 72, 36); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `38px ${DISP}`; g.fillText(s.name, x + 26, 221, 200); g.textAlign = 'right'; g.fillText(String(s.score), x + 358, 221, 130); }); y = 262; }
    this.rows(g, v, 40, y, 780, 985, t, true); const X = 1040, w = 850; this.card(g, X, 180, w, 470); g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('The song you all made', X + w / 2, 232);
    if (step >= 0) { this.say(g, now.say, X + w / 2, 306, 60, p ? colour(v, p) : C.gold, w - 50); const beats = v.players.filter(q => q.beat && q.beat.pat.some(r => r)), pat = p ? (/ on /.test(now.say) || !p.beat || !beats.includes(p) ? p.band && p.band.pat : p.beat.pat) : null; if (pat) strings(g, pat, { x: X + 24, y: 336, w: w - 48, h: 292 }, step, v.half); else { const every = [0, 1, 2, 3].map(r => v.players.reduce((a, q) => a | ((q.band && q.band.pat[r]) || 0), 0)); strings(g, every, { x: X + 24, y: 336, w: w - 48, h: 292 }, step, v.half); } } else this.say(g, 'Here it comes…', X + w / 2, 440, 60, C.gold, w - 50);
    v.players.forEach((q, n) => { const gap = Math.min(230, w / v.players.length); act(g, q.icon, colour(v, q), step < 0 ? 'idle' : now.rid === q.rid || now.rid === '*' || k >= f.bars - 4 || tops.includes(q) ? 'happy' : 'idle', X + w / 2 + (n - (v.players.length - 1) / 2) * gap, 985, v.players.length > 5 ? 260 : 330, i.now, n, tops.includes(q)); });
  }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658, m = v.settings.teams; this.say(g, 'Bauble Beats', 622, 150, 132, C.gold, 1140); this.say(g, 'Make a sound. Build a beat.', 622, 226, 48, C.snow, 1140);
    const list = (title: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) => {
      g.fillStyle = c; rr(g, x + w / 2 - 250, 268, 500, 64, 32); g.fill(); g.fillStyle = c === C.gold ? C.ink : '#fff'; g.textAlign = 'center'; g.font = `36px ${DISP}`; g.fillText(title, x + w / 2, 313, 460); if (!l.length) { g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 470); }
      const cw = w / cols; l.forEach((p, k) => { const px = x + cw * ((k % cols) + 0.5), y = 350 + Math.floor(k / cols) * 236; this.card(g, px - cw / 2 + 8, y, cw - 16, 222, C.panel, 26); badge(g, p.icon, colour(v, p), px, y + 92, 66, true); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(brief(g, p.name, cw - 34), px, y + 200, cw - 34); });
    };
    if (m === 'solo' || m === 'random') list(m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 4); else { v.sides.forEach((s, n) => list(s.name, SIDE[s.id], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 3)); const lost = v.players.filter(p => !p.side); if (lost.length) this.say(g, `Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1050, 34, C.snow, 1140); }
    this.card(g, Q, 24, QW, 1032, C.panel, 34);
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `86px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296); } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
