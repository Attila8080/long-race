// 1000 to 1 on the TV: an ornate West End theatre with exactly 1,000 seats.
// Two views: the Stage (the puzzle on a panel in front of the curtain, the ladder on the left) and the
// House (turned round to face the audience: at the reveal the right number of seats light up gold).
// Players sit among the 1,000 as big coloured dots. Drawn on a 1920x1080 stage scaled to fit any screen.

import qrcode from 'qrcode-generator';
import { animate, light, pixels, still } from '../light';
import { dropped } from '../dropped';
import { State, list, inPlay, standings, COLORS, SEATS, SAVE_FROM, SUDDEN_FROM, STAGES, stageOf, timeFor, T } from './engine';
import { inputFor, type Puzzle } from './check';
import { art, drawCover } from './art';
import { sfx, say, bed } from './audio';
/** the drum roll before the seats light up (ms) */
const REVEAL_ROLL = 1100;
import type { Board } from './board';

const W = 1920, H = 1080;
const C = { ink: '#120509', velvet: '#7a0f1c', velvet2: '#4a0710', gold: '#E8B54A', gold2: '#8a6420', cream: '#F6EBD9', dim: '#c9b79c', teal: '#2FE0C8', red: '#ff5a5a', panel: 'rgba(22,8,12,.9)' };
const DISP = '"Playfair Display", Georgia, serif';
const TEXT = 'Nunito, system-ui, sans-serif';

/** the Hall of Fame as the renderer needs it: the TV's own Board, or a copy sent by a phone host */
export type BoardView = Pick<Board, 'group' | 'top'>;
/** offset: the host's clock minus this screen's (a TV watching a phone-hosted show) */
export interface View { s: State; code: string; joinUrl: string; netError: string; board: BoardView; offset?: number }

/** where the 1,000 seats sit in the House view: upper circle 200, dress circle 300, stalls 500 */
export const SEAT_POS: { x: number; y: number; r: number }[] = (() => {
  const out: { x: number; y: number; r: number }[] = [];
  const tier = (rows: number, cols: number, y0: number, y1: number, w0: number, w1: number, sag: number, r0: number, r1: number) => {
    for (let i = 0; i < rows; i++) {
      const f = rows === 1 ? 0 : i / (rows - 1), y = y0 + (y1 - y0) * f, w = w0 + (w1 - w0) * f, r = r0 + (r1 - r0) * f;
      for (let j = 0; j < cols; j++) {
        const t = cols === 1 ? 0.5 : j / (cols - 1);
        out.push({ x: 960 + (t - 0.5) * w, y: y + sag * (1 - (2 * t - 1) ** 2), r });
      }
    }
  };
  tier(8, 25, 175, 290, 820, 980, 26, 4.2, 5.2);    // upper circle
  tier(10, 30, 375, 520, 1080, 1300, 34, 5.4, 6.6); // dress circle
  tier(20, 25, 610, 1000, 1100, 1560, 44, 6.6, 10);  // stalls
  return out;
})();

export class Renderer {
  g: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0;
  house: HTMLCanvasElement | null = null; houseArt = false;
  stage: HTMLCanvasElement | null = null; stageArt = false;
  qr: { text: string; c: HTMLCanvasElement } | null = null;
  heard = ''; lastTick = -1; litStart = 0; answered = 0; twinkled = -1; pending: any[] = []; inPlayBefore = 0; lastStanding = 0; lastName = ''; toastText = ''; toastUntil = 0;
  confetti: { x: number; y: number; vx: number; vy: number; c: string; r: number }[] = [];
  last = performance.now();

  /** on a phone with no TV (src/party/older.ts) */
  place: DOMMatrix | null = null; quiet = false;
  constructor(public cv: HTMLCanvasElement, public view: () => View) {
    this.g = cv.getContext('2d')!;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    if (this.place) return;
    const dpr = pixels();
    this.cv.width = Math.round(innerWidth * dpr); this.cv.height = Math.round(innerHeight * dpr);
    this.scale = Math.min(this.cv.width / W, this.cv.height / H);
    this.ox = (this.cv.width - W * this.scale) / 2; this.oy = (this.cv.height - H * this.scale) / 2;
  }
  start() {
    // one bad frame must never freeze the TV: log it and carry on drawing
    let errs = 0;
    animate(() => { try { this.frame(); } catch (e) { if (errs++ < 5) console.error(e); } }, () => this.resize());
  }
  toast(t: string) { this.toastText = t; this.toastUntil = performance.now() + 3000; }

  frame() {
    const g = this.g, v = this.view(), s = v.s, now = Date.now() + (v.offset || 0), t = performance.now(), dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    if (this.place) { g.setTransform(this.place); this.scale = Math.hypot(this.place.a, this.place.b); } else g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (!this.quiet) this.sounds(s, now);
    const ph = s.phase.k;
    if (ph === 'lobby') this.lobby(v, t);
    else if (ph === 'intro') this.intro(s, now, t);
    else if (ph === 'decide') this.decide(s, now);
    else if (ph === 'ask') this.ask(s, now);
    else if (ph === 'reveal') this.reveal(s, now, t);
    else this.over(v, dt);
    if (!v.netError) dropped(g, s.phase.k !== 'lobby' && s.phase.k !== 'over', Object.values(s.players), v.code);
    if (v.netError) { g.fillStyle = 'rgba(90,18,32,.9)'; rr(g, 660, 14, 600, 46, 23); g.fill(); g.fillStyle = '#fff'; g.font = `700 24px ${TEXT}`; g.fillText(v.netError, 960, 45); }
    if (this.lastStanding && t > this.lastStanding && t < this.lastStanding + 5000 && ph !== 'lobby') {
      g.fillStyle = 'rgba(18,5,9,.92)'; rr(g, 560, 440, 800, 170, 30); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 4; rr(g, 560, 440, 800, 170, 30); g.stroke();
      g.fillStyle = C.gold; g.font = `700 56px ${DISP}`; g.fillText('Last one standing!', 960, 515);
      g.fillStyle = C.cream; g.font = `700 36px ${TEXT}`; fit(g, `${this.lastName} plays on alone`, 960, 572, 740);
    }
    if (t < this.toastUntil) { g.fillStyle = C.panel; rr(g, 560, 960, 800, 70, 35); g.fill(); g.fillStyle = C.cream; g.font = `700 30px ${TEXT}`; g.fillText(this.toastText, 960, 1006); }
  }

  sounds(s: State, now: number) {
    const ph = s.phase, r = s.cur, key = ph.k + (r ? r.n : '') + s.step;
    if (key !== this.heard) {
      this.heard = key; this.answered = 0; this.twinkled = -1;
      for (const id of this.pending) clearTimeout(id); this.pending = [];
      const later = (ms: number, f: () => void) => { this.pending.push(setTimeout(f, ms)); };
      const level = (rung: number) => (rung <= 10 ? 2 : stageOf(rung)), rungNow = s.step >= 0 ? s.ladder[Math.min(s.step, s.ladder.length - 1)] : 900;
      bed(ph.k === 'lobby' ? 'murmur' : ph.k === 'over' ? 'house' : ph.k === 'decide' ? 'heart' : ph.k === 'ask' && r ? 'think' : null, level(rungNow), ph.k === 'decide' || ph.k === 'reveal');
      // last one standing: the moment only one player is left, once the show is into the last ten rungs
      const still = inPlay(s).length;
      if (still === 1 && this.inPlayBefore > 1 && list(s).length > 1 && ph.k !== 'over' && rungNow <= SUDDEN_FROM) { // only counts in the last ten
        later(ph.k === 'reveal' ? REVEAL_ROLL + 3200 : 0, () => sfx('last')); this.lastStanding = performance.now() + (ph.k === 'reveal' ? REVEAL_ROLL + 3200 : 0); this.lastName = inPlay(s)[0].name; }
      this.inPlayBefore = ph.k === 'lobby' ? 0 : still;
      if (ph.k === 'intro') { sfx('curtain'); later(600, () => sfx('start')); later(3200, () => say('Welcome to 1000 to 1. Every question has been put to a thousand people. Who will be the one?')); }
      if (ph.k === 'decide') { const rung = s.ladder[s.step]; if (rung === SAVE_FROM || rung <= SUDDEN_FROM) sfx('threshold', rung); else sfx('decide'); if (rung === SUDDEN_FROM) say('From here, you only have one life. One wrong answer and you are out. Are you sure you don\'t want to save?'); else if (rung === SAVE_FROM) say('From now on, you can save your score before every puzzle. Save, or play on?'); else say(`Next: only ${rung} in a thousand. Save or play on?`); }
      if (ph.k === 'ask' && r) {
        const newStage = s.step === 0 || stageOf(s.ladder[s.step - 1]) !== stageOf(r.rung);
        sfx(newStage ? 'stage' : 'ask'); if (r.rung === 1) sfx('final');
        say(`Only ${r.rung} in a thousand. ${spoken(r.puzzle)}`);
      }
      if (ph.k === 'reveal' && r) {
        // a drum roll, a cymbal, the seats light up one by one, then the room reacts
        this.litStart = performance.now() + REVEAL_ROLL;
        sfx('drumroll'); later(REVEAL_ROLL, () => sfx('reveal'));
        const res = Object.entries(r.results), players = res.filter(([, v]) => v === 'right' || v === 'wrong' || v === 'none' || v === 'pass');
        const rights = res.filter(([, v]) => v === 'right').length, wrongs = res.filter(([, v]) => v === 'wrong' || v === 'none').length;
        const outs = res.filter(([id, v]) => (v === 'wrong' || v === 'none') && s.players[id]?.status === 'out').length;
        later(REVEAL_ROLL + 2300, () => {
          if (rights) { sfx('right'); sfx('cheer', players.length ? rights / players.length : 1); if ((r.k ?? r.rung) <= 30) sfx('ooh'); }
          if (outs) setTimeout(() => sfx('out'), rights ? 700 : 0);
          else if (wrongs) setTimeout(() => sfx(rights ? 'gasp' : 'aww'), rights ? 900 : 0);
        });
        later(REVEAL_ROLL + 400, () => say(`The answer: ${r.puzzle.a}.`));
      }
      if (ph.k === 'over') { sfx('applause'); this.burst(); }
    }
    if (ph.k === 'ask' && r) {
      const left = Math.ceil((r.ends - now) / 1000); if (left <= 5 && left >= 1 && left !== this.lastTick) { this.lastTick = left; sfx('tick'); }
      const n = Object.keys(r.answers).length; if (n > this.answered) { const passed = Object.values(r.answers).some(a => a.pass) && n === this.answered + 1 && Object.values(r.answers)[n - 1]?.pass; sfx(passed ? 'pass' : 'lock'); this.answered = n; }
    }
    if (ph.k === 'reveal' && r) { // the seats twinkle as they light
      const f = (performance.now() - this.litStart) / 2200;
      if (f >= 0 && f <= 1) { const step = Math.floor(f * 16); if (step !== this.twinkled) { this.twinkled = step; sfx('twinkle', f); } }
    }
  }

  // ---------- the theatre, drawn once (or Leonardo's pictures) ----------
  houseLayer(): HTMLCanvasElement {
    const pic = art('T1_house');
    if (this.house && (this.houseArt || !pic)) return this.house;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
    if (pic) { drawCover(g, pic, W, H); g.fillStyle = 'rgba(10,2,4,.35)'; g.fillRect(0, 0, W, H); this.house = c; this.houseArt = true; return c; }
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1c0508'); bg.addColorStop(0.5, '#3a0a12'); bg.addColorStop(1, '#14040a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // painted dome and chandelier
    const dome = g.createRadialGradient(960, -120, 80, 960, -120, 720); dome.addColorStop(0, '#6b4a2a'); dome.addColorStop(0.6, '#3a1f14'); dome.addColorStop(1, 'rgba(30,8,10,0)');
    g.fillStyle = dome; g.fillRect(0, 0, W, 360);
    g.strokeStyle = 'rgba(232,181,74,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const a = Math.PI * (i / 15); g.beginPath(); g.moveTo(960, -120); g.lineTo(960 + Math.cos(a) * 900, -120 + Math.sin(a) * 480); g.stroke(); }
    const ch = g.createRadialGradient(960, 70, 4, 960, 70, 150); ch.addColorStop(0, 'rgba(255,240,200,.95)'); ch.addColorStop(0.25, 'rgba(255,210,130,.5)'); ch.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = ch; g.beginPath(); g.arc(960, 70, 150, 0, 7); g.fill();
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.fillStyle = 'rgba(255,236,190,.9)'; g.beginPath(); g.arc(960 + Math.cos(a) * 46, 80 + Math.sin(a) * 14, 3, 0, 7); g.fill(); }
    // boxes on each side
    // theatre boxes on each side: an arched opening, curtains drawn back, a gilded rail with people behind it
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
      const x = 960 + side * (760 + k * 40) - 70, y = 200 + k * 190, w = 140, h = 150;
      g.fillStyle = '#12030a'; rr(g, x, y, w, h, 70); g.fill(); // the dark inside
      // two or three people sitting in the box
      for (let q = 0; q < 3; q++) { if ((k + q + (side > 0 ? 1 : 0)) % 4 === 3) continue; const px = x + 34 + q * 36;
        g.fillStyle = 'rgba(120,40,50,.9)'; g.beginPath(); g.arc(px, y + 92, 11, 0, 7); g.fill(); g.beginPath(); g.ellipse(px, y + 116, 16, 12, 0, Math.PI, 0); g.fill(); }
      // curtains swagged to each side
      g.fillStyle = C.velvet;
      g.beginPath(); g.moveTo(x + 6, y + 40); g.quadraticCurveTo(x + 50, y + 34, x + 64, y + 22); g.quadraticCurveTo(x + 30, y + 70, x + 22, y + h - 8); g.lineTo(x + 6, y + h - 8); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x + w - 6, y + 40); g.quadraticCurveTo(x + w - 50, y + 34, x + w - 64, y + 22); g.quadraticCurveTo(x + w - 30, y + 70, x + w - 22, y + h - 8); g.lineTo(x + w - 6, y + h - 8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(232,181,74,.8)'; g.beginPath(); g.arc(x + 22, y + 74, 4, 0, 7); g.arc(x + w - 22, y + 74, 4, 0, 7); g.fill(); // tie-backs
      // the gilded front rail with little balusters
      g.fillStyle = '#3a0d14'; g.fillRect(x + 4, y + h - 34, w - 8, 30);
      g.strokeStyle = C.gold2; g.lineWidth = 2; for (let q = 0; q < 9; q++) { const bx = x + 14 + q * 14; g.beginPath(); g.moveTo(bx, y + h - 30); g.lineTo(bx, y + h - 8); g.stroke(); }
      g.fillStyle = C.gold; g.fillRect(x + 2, y + h - 38, w - 4, 6);
      g.strokeStyle = C.gold; g.lineWidth = 5; rr(g, x, y, w, h, 70); g.stroke();
    }
    // balcony fronts (gilded curves) under each circle
    const front = (y: number, w: number, sag: number) => {
      g.strokeStyle = C.gold; g.lineWidth = 10; g.beginPath();
      for (let i = 0; i <= 40; i++) { const t = i / 40; const x = 960 + (t - 0.5) * w, yy = y + sag * (1 - (2 * t - 1) ** 2); i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
      g.strokeStyle = C.gold2; g.lineWidth = 3; g.beginPath();
      for (let i = 0; i <= 40; i++) { const t = i / 40; const x = 960 + (t - 0.5) * w, yy = y + 14 + sag * (1 - (2 * t - 1) ** 2); i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
      for (let i = 1; i < 20; i++) { const t = i / 20; const x = 960 + (t - 0.5) * w, yy = y + 7 + sag * (1 - (2 * t - 1) ** 2); g.fillStyle = C.gold; g.beginPath(); g.arc(x, yy, 4, 0, 7); g.fill(); }
    };
    // seat rows in shadow
    g.fillStyle = 'rgba(80,10,20,.55)';
    for (const p of SEAT_POS) { g.beginPath(); g.arc(p.x, p.y, p.r + 1.5, 0, 7); g.fill(); }
    front(320, 1060, 30); front(560, 1380, 40);
    this.house = c; this.houseArt = false; return c;
  }

  stageLayer(): HTMLCanvasElement {
    const pic = art('T2_stage');
    if (this.stage && (this.stageArt || !pic)) return this.stage;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
    if (pic) { drawCover(g, pic, W, H); g.fillStyle = 'rgba(10,2,4,.25)'; g.fillRect(0, 0, W, H); this.stage = c; this.stageArt = true; return c; }
    g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
    // the curtain: velvet folds
    for (let x = 0; x < W; x += 6) {
      const k = 0.5 + 0.5 * Math.sin(x / 38) * Math.sin(x / 13 + 1);
      g.fillStyle = `rgb(${Math.round(70 + 70 * k)},${Math.round(6 + 10 * k)},${Math.round(14 + 14 * k)})`; g.fillRect(x, 0, 6, H);
    }
    const shade = g.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, 'rgba(0,0,0,.55)'); shade.addColorStop(0.3, 'rgba(0,0,0,0)'); shade.addColorStop(0.85, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = shade; g.fillRect(0, 0, W, H);
    // gold fringe and footlights
    g.fillStyle = C.gold2; g.fillRect(0, 990, W, 14);
    for (let x = 4; x < W; x += 10) { g.fillStyle = C.gold; g.fillRect(x, 1004, 4, 18); }
    const foot = g.createLinearGradient(0, H, 0, 820); foot.addColorStop(0, 'rgba(255,200,120,.35)'); foot.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = foot; g.fillRect(0, 820, W, 260);
    // proscenium arch
    g.strokeStyle = C.gold; g.lineWidth = 26; g.beginPath(); g.moveTo(14, H); g.lineTo(14, 160); g.quadraticCurveTo(960, -70, 1906, 160); g.lineTo(1906, H); g.stroke();
    g.strokeStyle = C.gold2; g.lineWidth = 6; g.beginPath(); g.moveTo(44, H); g.lineTo(44, 180); g.quadraticCurveTo(960, -30, 1876, 180); g.lineTo(1876, H); g.stroke();
    g.fillStyle = C.gold; g.beginPath(); g.ellipse(960, 52, 70, 34, 0, 0, 7); g.fill(); g.fillStyle = C.velvet2; g.font = `700 34px ${DISP}`; g.fillText('M', 960, 64);
    this.stage = c; this.stageArt = false; return c;
  }

  // ---------- views ----------
  lobby(v: View, t: number) {
    const g = this.g, s = v.s;
    const key = art('T3_keyart') || art('S0_thousand');
    if (key && light()) g.drawImage(still('foyer|' + key.src, W, H, c => { drawCover(c, key, W, H); c.fillStyle = 'rgba(10,2,4,.3)'; c.fillRect(0, 0, W, H); }), 0, 0);
    else if (key) { drawCover(g, key, W, H); g.fillStyle = 'rgba(10,2,4,.3)'; g.fillRect(0, 0, W, H); } else { g.drawImage(this.houseLayer(), 0, 0); this.seats(s, null, t); }
    // title
    const logo = art('T5_logo');
    if (logo) { const h = 230, w = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, 960 - w / 2, 20, w, h); }
    else sign(g, 960, 150, 150);
    g.fillStyle = 'rgba(18,5,9,.82)'; rr(g, 400, 182, 1120, 56, 28); g.fill();
    g.fillStyle = C.cream; g.font = `italic 600 34px ${DISP}`; g.fillText('Every puzzle has been put to 1,000 people. How many got it right?', 960, 221);
    // join box
    const bx = 70, by = 300;
    g.fillStyle = C.panel; rr(g, bx, by, 420, 560, 28); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; rr(g, bx, by, 420, 560, 28); g.stroke();
    g.fillStyle = C.cream; g.font = `700 34px ${DISP}`; g.fillText('Join on your phone', bx + 210, by + 60);
    if (v.joinUrl) {
      const q = this.qrFor(v.joinUrl); g.imageSmoothingEnabled = false; g.fillStyle = '#fff'; rr(g, bx + 70, by + 90, 280, 280, 16); g.fill();
      g.drawImage(q, bx + 82, by + 102, 256, 256); g.imageSmoothingEnabled = true;
      g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.fillText('Scan, or go to the game and type', bx + 210, by + 420);
      g.fillStyle = C.gold; g.font = `700 92px ${DISP}`; g.fillText(v.code, bx + 210, by + 520);
    } else { g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.fillText('Opening the theatre…', bx + 210, by + 260); }
    // players
    const ps = list(s), px = 1430, py = 300;
    g.fillStyle = C.panel; rr(g, px, py, 420, 560, 28); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; rr(g, px, py, 420, 560, 28); g.stroke();
    g.fillStyle = C.cream; g.font = `700 34px ${DISP}`; g.fillText(`Tonight's players (${ps.length}/8)`, px + 210, py + 60);
    g.textAlign = 'left';
    ps.forEach((p, i) => {
      const y = py + 120 + i * 54;
      dot(g, px + 50, y - 10, 18, COLORS[p.color]);
      g.fillStyle = p.online ? C.cream : C.dim; g.font = `700 32px ${TEXT}`; fit(g, p.name + (p.bot ? '  (computer)' : ''), px + 84, y, 320);
    });
    if (!ps.length) { g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.textAlign = 'center'; g.fillText('Waiting for the first player…', px + 210, py + 260); }
    g.textAlign = 'center';
    // the hall of fame
    const top = v.board.top(5);
    if (top.length) {
      g.fillStyle = C.panel; rr(g, 560, 300, 800, 300, 28); g.fill(); g.strokeStyle = C.gold2; g.lineWidth = 2; rr(g, 560, 300, 800, 300, 28); g.stroke();
      g.fillStyle = C.gold; g.font = `700 32px ${DISP}`; g.fillText(`Hall of Fame · ${v.board.group}`, 960, 348);
      g.font = `700 28px ${TEXT}`;
      top.forEach((e, i) => {
        const y = 398 + i * 42; g.textAlign = 'left'; g.fillStyle = C.cream; fit(g, `${i + 1}. ${e.name}`, 600, y, 420);
        g.textAlign = 'right'; g.fillStyle = C.dim; g.fillText(e.rung ? `reached ${e.rung}` : '', 1180, y); g.fillStyle = C.gold; g.fillText(e.score + ' pts', 1320, y);
      });
      g.textAlign = 'center';
    }
  }

  intro(s: State, now: number, t: number) {
    const g = this.g; g.drawImage(this.houseLayer(), 0, 0); this.seats(s, null, t);
    banner(g, 'Tonight, 1,000 people fill this theatre', `Every puzzle has been put to them. ${s.ladder.length} rungs, from 900 in 1,000 down to 1.`);
    void now;
  }

  decide(s: State, now: number) {
    const g = this.g, ph = s.phase; if (ph.k !== 'decide') return;
    g.drawImage(this.stageLayer(), 0, 0); this.ladder(s, s.ladder[s.step]);
    const rung = s.ladder[s.step];
    g.fillStyle = C.panel; rr(g, 420, 170, 1400, 680, 34); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 4; rr(g, 420, 170, 1400, 680, 34); g.stroke();
    const sudden = rung === SUDDEN_FROM;
    if (sudden) { // the big warning: lives are gone from here
      g.fillStyle = 'rgba(160,20,40,.35)'; rr(g, 440, 186, 1360, 200, 26); g.fill();
      g.fillStyle = '#ff5a6e'; g.font = `700 64px ${DISP}`; g.fillText('Only ONE life from here', 1120, 262);
      g.fillStyle = C.cream; g.font = `700 34px ${TEXT}`; g.fillText('One wrong answer and you\u2019re out, with your score halved.', 1120, 316);
      g.fillStyle = C.gold; g.font = `italic 700 34px ${DISP}`; g.fillText('Are you sure you don\u2019t want to save?', 1120, 366);
    } else {
      g.fillStyle = C.gold; g.font = `700 84px ${DISP}`; g.fillText('Save or play on?', 1120, 290);
      g.fillStyle = C.cream; g.font = `600 36px ${TEXT}`;
      g.fillText(rung === SAVE_FROM ? 'From now on you can bank your score before every puzzle.' : `Next: only ${rung} in 1,000, worth about ${plural(s.worth[s.step] ?? 1, 'point')}.`, 1120, 360);
    }
    const ps = inPlay(s);
    ps.forEach((p, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 560 + col * 640, y = 450 + row * 90;
      dot(g, x, y - 12, 22, COLORS[p.color]);
      g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `700 34px ${TEXT}`; fit(g, p.name, x + 40, y, 230);
      g.fillStyle = C.gold; g.font = `700 28px ${TEXT}`; g.fillText(plural(p.score, 'pt'), x + 285, y);
      g.fillStyle = '#ff5a6e'; g.font = `600 24px ${TEXT}`; g.fillText('\u2665'.repeat(Math.max(0, p.lives)), x + 285, y + 30);
      g.fillStyle = ph.choice[p.rid] ? C.teal : C.dim; g.font = `600 26px ${TEXT}`; g.fillText(ph.choice[p.rid] ? 'decided ✓' : 'thinking…', x + 430, y);
      g.textAlign = 'center';
    });
    timer(g, 420, 870, 1400, Math.max(0, (ph.until - now) / T.decide));
  }

  ask(s: State, now: number) {
    const g = this.g, r = s.cur; if (!r) return;
    g.drawImage(this.stageLayer(), 0, 0); this.ladder(s, r.rung);
    const p = r.puzzle, how = inputFor(p);
    // rung chip
    g.fillStyle = C.gold; rr(g, 720, 120, 800, 80, 40); g.fill();
    g.fillStyle = C.ink; g.font = `700 44px ${DISP}`; g.fillText(r.rung === 1 ? 'Only 1 in 1,000 gets this right' : `Only ${r.rung.toLocaleString('en-GB')} in 1,000 get this right`, 1120, 176);
    g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText(`${STAGES[stageOf(r.rung)]} · worth about ${plural(s.worth[r.n] ?? 1, 'point')} · ${p.cat}`, 1120, 232);
    // the panel
    const top = 260, hasRebus = !!p.rebus, hasChoices = how === 'choice';
    g.fillStyle = C.panel; rr(g, 400, top, 1440, 640, 34); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 4; rr(g, 400, top, 1440, 640, 34); g.stroke();
    g.fillStyle = C.cream; const size = p.q.length > 160 ? 40 : p.q.length > 90 ? 48 : 58;
    g.font = `700 ${size}px ${TEXT}`;
    let y = wrap(g, p.q, 1120, top + 80, 1320, size * 1.22);
    if (hasRebus) y = rebus(g, p.rebus!, 1120, y + 30) + 10;
    if (hasChoices) {
      const ch = p.choices!, two = ch.length <= 2 ? 1 : 2, bw = two === 1 ? 1300 : 640, rows = Math.ceil(ch.length / two);
      const by = Math.max(y + 30, top + 640 - rows * 96 - 24);
      ch.forEach((c, i) => {
        const x = 470 + (i % two) * (bw + 20), yy = by + Math.floor(i / two) * 96;
        g.fillStyle = 'rgba(232,181,74,.12)'; rr(g, x, yy, bw, 80, 18); g.fill(); g.strokeStyle = C.gold2; g.lineWidth = 2; rr(g, x, yy, bw, 80, 18); g.stroke();
        g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `700 38px ${DISP}`; g.fillText('ABCD'[i], x + 26, yy + 54);
        g.fillStyle = C.cream; g.font = `700 34px ${TEXT}`; fit(g, c, x + 80, yy + 52, bw - 100); g.textAlign = 'center';
      });
    } else {
      g.fillStyle = C.dim; g.font = `italic 600 32px ${TEXT}`;
      g.fillText(how === 'number' ? 'Type a number on your phone' : how === 'tiles' ? 'Tap the letters on your phone' : 'Type your answer on your phone', 1120, top + 600);
    }
    timer(g, 400, 912, 1440, Math.max(0, (r.ends - now) / timeFor(s, r.rung)));
    this.chips(s, rid => (r.answers[rid] ? (r.answers[rid].pass ? 'pass' : 'in') : ''), 1004, false, 1120, 1440);
  }

  reveal(s: State, now: number, t: number) {
    const g = this.g, r = s.cur; if (!r) return;
    g.drawImage(this.houseLayer(), 0, 0);
    this.seats(s, r, t);
    // answer card on top
    g.fillStyle = 'rgba(18,5,9,.88)'; rr(g, 260, 20, 1400, 150, 28); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; rr(g, 260, 20, 1400, 150, 28); g.stroke();
    g.fillStyle = C.gold; g.font = `700 50px ${DISP}`; fit(g, 'Answer: ' + r.puzzle.a, 960, 82, 1340);
    g.fillStyle = C.cream; g.font = `600 26px ${TEXT}`; wrap(g, r.puzzle.explain, 960, 124, 1340, 30, 2);
    // results row
    const ps = list(s), n = Math.min(SEATS, r.k ?? r.rung);
    const lit = Math.max(0, Math.min(n, Math.floor(n * Math.min(1, (t - this.litStart) / 2200))));
    g.fillStyle = 'rgba(18,5,9,.88)'; rr(g, 410, 868, 1100, 60, 30); g.fill();
    g.fillStyle = C.gold; g.font = `700 34px ${DISP}`;
    fit(g, t < this.litStart ? 'How many got it right tonight…?' : `Tonight ${lit.toLocaleString('en-GB')} in 1,000 got it right` + (lit === n && r.pts ? ` · worth ${plural(r.pts, 'point')}` : ''), 960, 910, 1060);
    this.chips(s, rid => r.results[rid] || '', 1004, true);
    void ps; void now;
  }

  over(v: View, dt: number) {
    const g = this.g, s = v.s;
    g.drawImage(this.stageLayer(), 0, 0);
    sign(g, 960, 195, 96);
    const st = standings(s);
    g.fillStyle = C.panel; rr(g, 260, 230, 860, 680, 30); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; rr(g, 260, 230, 860, 680, 30); g.stroke();
    g.fillStyle = C.gold; g.font = `700 44px ${DISP}`; g.fillText('Tonight', 690, 290);
    st.forEach((p, i) => {
      const y = 360 + i * 70; g.textAlign = 'left';
      g.fillStyle = i === 0 ? C.gold : C.cream; g.font = `700 40px ${DISP}`; g.fillText(String(i + 1), 300, y);
      dot(g, 370, y - 13, 20, COLORS[p.color]);
      g.font = `700 36px ${TEXT}`; g.fillStyle = C.cream; fit(g, p.name, 404, y, 330);
      g.fillStyle = C.dim; g.font = `600 25px ${TEXT}`; g.fillText(p.status === 'out' ? `out at ${p.endedAt} (score halved)` : p.best === 1 ? 'cleared all the way to 1!' : `saved at ${p.endedAt}`, 404, y + 26);
      g.textAlign = 'right'; g.fillStyle = C.gold; g.font = `700 40px ${TEXT}`; g.fillText(String(p.score), 1080, y);
      g.textAlign = 'center';
    });
    const top = v.board.top(10);
    g.fillStyle = C.panel; rr(g, 1160, 230, 600, 680, 30); g.fill(); g.strokeStyle = C.gold2; g.lineWidth = 2; rr(g, 1160, 230, 600, 680, 30); g.stroke();
    g.fillStyle = C.gold; g.font = `700 40px ${DISP}`; g.fillText('Hall of Fame', 1460, 290);
    g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.fillText(v.board.group, 1460, 320);
    top.forEach((e, i) => {
      const y = 375 + i * 52; g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `700 30px ${TEXT}`; fit(g, `${i + 1}. ${e.name}`, 1200, y, 330);
      g.textAlign = 'right'; g.fillStyle = C.gold; g.fillText(String(e.score), 1720, y); g.textAlign = 'center';
    });
    if (Math.random() < 0.25) this.burst(3);
    for (const c of this.confetti) { c.vy += 380 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.fillStyle = c.c; g.fillRect(c.x, c.y, c.r, c.r * 0.6); }
    this.confetti = this.confetti.filter(c => c.y < H);
  }
  burst(n = 120) { for (let i = 0; i < n; i++) this.confetti.push({ x: 960 + (Math.random() - 0.5) * 1600, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 200, vy: Math.random() * 200, c: i % 3 ? C.gold : COLORS[i % 8], r: 8 + Math.random() * 10 }); }

  // ---------- pieces ----------
  /** the 1,000 seats: dim, lit gold at a reveal, and the players as big coloured dots */
  seats(s: State, r: State['cur'], t: number) {
    const g = this.g;
    const lit = new Set<number>();
    if (r) { const k = Math.max(0, Math.floor(r.lit.length * Math.min(1, (t - this.litStart) / 2200))); for (let i = 0; i < k; i++) lit.add(r.lit[i]); }
    const mood = r ? stageOf(r.rung) : 0;
    if (light()) this.seatsStill(r, lit.size, mood);
    else for (let i = 0; i < SEATS; i++) {
      const p = SEAT_POS[i];
      g.fillStyle = lit.has(i) ? C.gold : mood === 2 ? 'rgba(120,40,50,.35)' : mood === 1 ? 'rgba(150,50,60,.55)' : 'rgba(190,70,80,.7)';
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      if (lit.has(i)) { g.fillStyle = 'rgba(255,220,140,.25)'; g.beginPath(); g.arc(p.x, p.y, p.r * 2.2, 0, 7); g.fill(); }
    }
    for (const p of list(s)) {
      const at = SEAT_POS[p.seat] || SEAT_POS[0], res = r ? r.results[p.rid] : '';
      const pulse = 1 + 0.08 * Math.sin(t / 300 + p.seat);
      if (res === 'right' || res === 'crowd-right') { g.fillStyle = 'rgba(47,224,200,.35)'; g.beginPath(); g.arc(at.x, at.y, 46, 0, 7); g.fill(); }
      if (res === 'wrong' || res === 'none') { g.fillStyle = 'rgba(255,90,90,.3)'; g.beginPath(); g.arc(at.x, at.y, 46, 0, 7); g.fill(); }
      dot(g, at.x, at.y, 22 * pulse, COLORS[p.color], p.status === 'in' ? 1 : 0.55);
      g.font = `800 24px ${TEXT}`; const w = g.measureText(p.name).width + 24;
      g.fillStyle = 'rgba(18,5,9,.85)'; rr(g, at.x - w / 2, at.y - 66, w, 34, 17); g.fill();
      g.fillStyle = COLORS[p.color]; g.fillText(p.name, at.x, at.y - 41);
    }
  }

  /** the light version's seats: kept on a picture of their own, where only the newly lit ones are painted */
  lamps: { key: string; n: number; c: HTMLCanvasElement } | null = null;
  seatsStill(r: State['cur'], n: number, mood: number) {
    const key = mood + '|' + (r ? r.n + '|' + this.litStart : '');
    if (!this.lamps || this.lamps.key !== key || this.lamps.n > n) {
      const c = this.lamps ? this.lamps.c : document.createElement('canvas'), g = c.getContext('2d')!;
      if (c.width !== W) { c.width = W; c.height = H; } else g.clearRect(0, 0, W, H);
      g.fillStyle = mood === 2 ? 'rgba(120,40,50,.35)' : mood === 1 ? 'rgba(150,50,60,.55)' : 'rgba(190,70,80,.7)';
      g.beginPath(); for (const p of SEAT_POS) { g.moveTo(p.x + p.r, p.y); g.arc(p.x, p.y, p.r, 0, 7); } g.fill();
      this.lamps = { key, n: 0, c };
    }
    const L = this.lamps, g = L.c.getContext('2d')!;
    if (r) for (; L.n < n; L.n++) {
      const p = SEAT_POS[r.lit[L.n]]; if (!p) continue;
      g.fillStyle = C.gold; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,140,.25)'; g.beginPath(); g.arc(p.x, p.y, p.r * 2.2, 0, 7); g.fill();
    }
    this.g.drawImage(L.c, 0, 0);
  }

  /** the 27 rungs down the left of the stage */
  ladder(s: State, cur: number) {
    const g = this.g, L = s.ladder, h = Math.min(36, 940 / L.length), y0 = 1024 - h * L.length;
    g.fillStyle = 'rgba(18,5,9,.82)'; rr(g, 70, y0 - 16, 300, h * L.length + 32, 22); g.fill();
    L.forEach((rung, i) => {
      const y = 1024 - (i + 1) * h + h * 0.72, idx = L.indexOf(cur);
      const isCur = rung === cur, past = i < idx;
      if (isCur) { g.fillStyle = C.gold; rr(g, 80, y - h * 0.72, 280, h - 4, 10); g.fill(); }
      g.textAlign = 'left'; g.font = `700 ${Math.round(h * 0.62)}px ${DISP}`;
      g.fillStyle = isCur ? C.ink : past ? 'rgba(246,235,217,.35)' : stageOf(rung) === 2 ? '#ffd27a' : C.cream;
      g.fillText(rung.toLocaleString('en-GB'), 100, y);
      g.textAlign = 'right'; g.font = `600 ${Math.round(h * 0.6)}px ${TEXT}`; const done = s.history[i] || (s.cur && s.cur.n === i && s.phase.k === 'reveal' ? s.cur : null), pts = done?.pts ?? s.worth[i] ?? 1;
      g.fillText(pts + ' pt' + (pts > 1 ? 's' : ''), 345, y);
      if (rung === SUDDEN_FROM) { g.strokeStyle = '#ff5a6e'; g.lineWidth = 3; g.beginPath(); g.moveTo(84, y + h * 0.28 - 1); g.lineTo(356, y + h * 0.28 - 1); g.stroke(); }
      if (rung === SAVE_FROM) { g.strokeStyle = C.teal; g.lineWidth = 2; g.beginPath(); g.moveTo(84, y + h * 0.28 - 1); g.lineTo(356, y + h * 0.28 - 1); g.stroke(); }
    });
    g.textAlign = 'center';
  }

  /** a row of player chips along the bottom */
  /** a panel per player: name, score, what they did this rung, and their lives as hearts */
  chips(s: State, mark: (rid: string) => string, y: number, scores = false, cx = 960, span = 1820) {
    const g = this.g, ps = list(s); if (!ps.length) return;
    const w = Math.min(250, span / ps.length), x0 = cx - (w * ps.length) / 2, top = y - 58, h = 106;
    const maxLives = Math.max(s.settings.lives, ...ps.map(p => p.lives));
    ps.forEach((p, i) => {
      const x = x0 + i * w + w / 2, m = mark(p.rid), left = x - w / 2 + 6;
      g.globalAlpha = p.status === 'in' ? 1 : 0.7;
      g.fillStyle = 'rgba(18,5,9,.9)'; rr(g, left, top, w - 12, h, 20); g.fill();
      g.strokeStyle = m === 'right' || m === 'crowd-right' ? C.teal : m === 'wrong' || m === 'none' ? C.red : m === 'in' ? C.gold : 'rgba(246,235,217,.2)'; g.lineWidth = 4;
      rr(g, left, top, w - 12, h, 20); g.stroke();
      dot(g, left + 24, top + 28, 13, COLORS[p.color]);
      g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 27px ${TEXT}`; fit(g, p.name, left + 44, top + 37, w - 64);
      // line 2: score, and what they did this rung
      const did = scores ? '' : m === 'in' ? ' · answered' : m === 'pass' ? ' · passed' : p.status === 'in' ? ' · thinking…' : '';
      g.font = `700 24px ${TEXT}`; g.fillStyle = C.gold; fit(g, plural(p.score, 'pt') + did, left + 14, top + 66, w - 36);
      // line 3: lives as hearts (always shown while playing), or how their game ended
      g.font = `700 23px ${TEXT}`;
      if (p.status === 'in') {
        const hx = left + 14;
        for (let k = 0; k < maxLives; k++) { g.fillStyle = k < p.lives ? '#ff5a6e' : 'rgba(246,235,217,.22)'; g.fillText('\u2665', hx + k * 24, top + 92); }
        if (s.step >= 0 && s.ladder[Math.min(s.step, s.ladder.length - 1)] <= SUDDEN_FROM) { g.fillStyle = '#ff8a9a'; g.fillText('last life', hx + maxLives * 24 + 6, top + 92); }
      } else { g.fillStyle = C.dim; fit(g, p.status === 'saved' ? `saved at ${p.endedAt}` : m && !scores ? 'playing along' : `out at ${p.endedAt}`, left + 14, top + 92, w - 36); }
      g.textAlign = 'center'; g.globalAlpha = 1;
    });
  }

  qrFor(text: string) {
    if (this.qr && this.qr.text === text) return this.qr.c;
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = '#120509';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(x, y, 1, 1);
    this.qr = { text, c }; return c;
  }
}

/** what the TV says when it reads a puzzle */
function spoken(p: Puzzle): string {
  const how = inputFor(p);
  let t = p.q;
  if (p.rebus) t += ' Look at the picture.';
  if (how === 'choice') t += ' ' + p.choices!.map((c, i) => 'ABCD'[i] + ', ' + c).join('. ') + '.';
  return t;
}

// ---------- drawing helpers ----------
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, a = 1) {
  g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r / 6); g.stroke(); g.globalAlpha = 1;
}
function fit(g: CanvasRenderingContext2D, t: string, x: number, y: number, max: number) {
  const w = g.measureText(t).width;
  if (w <= max) { g.fillText(t, x, y); return; }
  g.save(); const k = max / w; g.translate(x, y); g.scale(k, 1);
  g.fillText(t, 0, 0); g.restore();
}
/** wrap text centred on x; returns the y below the last line */
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, maxLines = 9): number {
  const words = text.split(/\s+/); let line = '', n = 0;
  for (const w of words) {
    const tryLine = line ? line + ' ' + w : w;
    if (g.measureText(tryLine).width > max && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { line = words.slice(words.indexOf(w)).join(' '); break; } }
    else line = tryLine;
  }
  if (line) { fit(g, line, x, y, max); y += lh; }
  return y;
}
/** a picture puzzle: lines split by /, ___ is a bar; letters separated by | get lines between them */
function rebus(g: CanvasRenderingContext2D, spec: string, x: number, y: number): number {
  const lines = spec.split('/');
  const size = lines.length > 3 ? 54 : 72;
  g.save();
  const boxH = lines.length * size * 1.25 + 40, boxW = 1000;
  g.fillStyle = '#F6EBD9'; rr(g, x - boxW / 2, y, boxW, boxH, 20); g.fill();
  g.fillStyle = '#120509'; g.font = `800 ${size}px "Courier New", monospace`;
  let yy = y + 20 + size;
  for (const l of lines) {
    if (l.trim() === '___') { g.fillRect(x - 260, yy - size * 0.45, 520, 8); }
    else if (l.includes('|')) {
      const parts = l.split('|'), step = size * 1.1, x0 = x - (parts.length - 1) * step / 2;
      parts.forEach((ch, i) => { g.fillText(ch, x0 + i * step, yy); if (i) g.fillRect(x0 + (i - 0.5) * step - 2, yy - size * 0.85, 4, size); });
    } else { g.font = `800 ${l.length > 20 ? size * 0.6 : size}px "Courier New", monospace`; g.fillText(l.replace(/ {3}/g, '\u2003\u2003'), x, yy); g.font = `800 ${size}px "Courier New", monospace`; }
    yy += size * 1.25;
  }
  g.restore();
  return y + boxH;
}
function timer(g: CanvasRenderingContext2D, x: number, y: number, w: number, f: number) {
  g.fillStyle = 'rgba(18,5,9,.85)'; rr(g, x, y, w, 26, 13); g.fill();
  f = Math.min(1, f); g.fillStyle = f < 0.25 ? C.red : C.gold; rr(g, x + 4, y + 4, Math.max(18, (w - 8) * f), 18, 9); g.fill();
}
function banner(g: CanvasRenderingContext2D, a: string, b: string) {
  g.fillStyle = 'rgba(18,5,9,.88)'; rr(g, 260, 380, 1400, 220, 30); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; rr(g, 260, 380, 1400, 220, 30); g.stroke();
  g.fillStyle = C.gold; g.font = `700 64px ${DISP}`; fit(g, a, 960, 475, 1320);
  g.fillStyle = C.cream; g.font = `600 34px ${TEXT}`; fit(g, b, 960, 545, 1320);
}
/** the title. The light version paints it once the letters have arrived, and copies it from then on */
function sign(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const fonts = document.fonts;
  if (!light() || (fonts && !fonts.check(`900 ${size}px "Playfair Display"`))) { title(g, x, y, size); return; }
  const w = size * 7, h = size * 1.8; g.drawImage(still('title|' + size, w, h, c => { c.textAlign = 'center'; title(c, w / 2, size * 1.2, size); }), x - w / 2, y - size * 1.2);
}
export function title(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.save(); g.font = `900 ${size}px ${DISP}`;
  const grad = g.createLinearGradient(0, y - size, 0, y); grad.addColorStop(0, '#fff3c4'); grad.addColorStop(0.5, '#E8B54A'); grad.addColorStop(1, '#8a6420');
  // a dark outline and a soft dark shadow, so the gold stays crisp over the bright stage lights
  g.lineJoin = 'round'; g.miterLimit = 2; g.strokeStyle = '#1a0508'; g.lineWidth = Math.max(4, size * 0.12);
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = size * 0.12; g.shadowOffsetY = size * 0.04; g.strokeText('1000 to 1', x, y);
  g.shadowColor = 'transparent'; g.fillStyle = grad; g.fillText('1000 to 1', x, y);
  g.lineWidth = Math.max(1, size * 0.015); g.strokeStyle = 'rgba(60,30,0,.9)'; g.strokeText('1000 to 1', x, y);
  g.restore();
}

function plural(n: number, w: string) { return `${n} ${w}${n === 1 ? '' : 's'}`; }
