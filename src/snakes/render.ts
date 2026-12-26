// Dad's Snakes and Ladders on the TV: the board on the left, whose turn and the players on the right,
// questions and surprises over the board, and Dad's 8-bit head popping up to react.
// Drawn on a 1920x1080 stage scaled to fit any screen.

import qrcode from 'qrcode-generator';
import { animate, pixels } from '../light';
import { dropped } from '../dropped';
import { State, list, current, wording, JOKERS, COLORS, walk, LADDERS, SNAKES, standings, T, TIMES, SIZE, type Joker } from './engine';
import { drawBoard, drawTokens, drawDie, cellXY, rr } from './board';
import { art, drawCover } from './art';
import { sfx, playMusic, JINGLES, hasAudio } from './audio';
import { lineFor, faceAt, faceLength, drawFace, faceImg, talkFor } from './dad';

const W = 1920, H = 1080, BX = 120, BY = 70, BS = 940, PX = 1110, PW = 770;
const C = { ink: '#0E1A33', panel: 'rgba(14,26,51,.88)', gold: '#F2B441', snow: '#F4F1EA', dim: '#a9b3c9', green: '#3FD06B', red: '#ff6b6b' };
const DISP = 'Fredoka, Nunito, system-ui, sans-serif', TEXT = 'Nunito, system-ui, sans-serif';

/** offset: the host's clock minus this screen's (a TV watching a phone-hosted game) */
export interface View { s: State; code: string; joinUrl: string; netError: string; offset?: number }

export class Renderer {
  g: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0;
  qr: { text: string; c: HTMLCanvasElement } | null = null;
  heard = ''; hops = 0; slid = ''; tick = -1; toastText = ''; toastUntil = 0;
  confetti: { x: number; y: number; vx: number; vy: number; c: string; r: number }[] = [];
  last = performance.now();
  bg: HTMLCanvasElement | null = null;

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
  start() { animate(() => this.frame(), () => this.resize()); }
  toast(t: string) { this.toastText = t; this.toastUntil = performance.now() + 3000; }

  frame() {
    const g = this.g, v = this.view(), s = v.s, now = Date.now() + (v.offset || 0), t = performance.now(), dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a1226'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    if (this.place) { g.setTransform(this.place); this.scale = Math.hypot(this.place.a, this.place.b); } else g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (!this.quiet) this.sounds(s, now);
    this.backdrop(t);
    drawBoard(g, BX, BY, BS, this.scale);
    const ph = s.phase;
    if (ph.k === 'rolled' && ph.canChange) this.target(s, now);
    if (ph.k !== 'lobby') drawTokens(g, s, BX, BY, BS, now);
    if (ph.k === 'lobby') this.lobby(v, t);
    else {
      this.panel(s, now, t);
      if (ph.k === 'intro') this.banner('🎲', "Dad's Snakes & Ladders", `${list(s).length} players · first to 100 wins`, now, ph.until - T.intro);
      if (ph.k === 'quiz' || ph.k === 'reveal') this.quiz(s, now);
      if (ph.k === 'note') this.banner(ph.icon, ph.text, '', now, ph.until - T.note);
      if (ph.k === 'over') this.over(s, dt);
    }
    this.dad(s, now);
    if (!v.netError) dropped(g, s.phase.k !== 'lobby' && s.phase.k !== 'over', Object.values(s.players), v.code);
    if (v.netError) { g.fillStyle = 'rgba(90,18,32,.92)'; rr(g, 660, 14, 600, 46, 23); g.fill(); g.fillStyle = '#fff'; g.font = `700 24px ${TEXT}`; g.textAlign = 'center'; g.fillText(v.netError, 960, 45); }
    if (t < this.toastUntil) { g.fillStyle = C.panel; rr(g, 560, 960, 800, 70, 35); g.fill(); g.fillStyle = C.snow; g.font = `700 30px ${TEXT}`; g.textAlign = 'center'; g.fillText(this.toastText, 960, 1006); }
  }

  backdrop(t: number) {
    const g = this.g, im = art('L1_backdrop');
    if (im) { drawCover(g, im, W, H); g.fillStyle = 'rgba(8,14,30,.35)'; g.fillRect(0, 0, W, H); return; }
    if (!this.bg) {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const b = c.getContext('2d')!;
      const gr = b.createRadialGradient(560, 520, 100, 760, 540, 1300); gr.addColorStop(0, '#1d4a3a'); gr.addColorStop(0.55, '#123028'); gr.addColorStop(1, '#0a1520');
      b.fillStyle = gr; b.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { b.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.08})`; b.beginPath(); b.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 0, 7); b.fill(); }
      // fairy lights along the top
      for (let i = 0; i < 26; i++) { const x = 40 + i * 75, y = 18 + Math.sin(i * 0.9) * 8; b.fillStyle = ['#ff5a5a', '#F2B441', '#3FD06B', '#2F9BFF', '#B566FF'][i % 5]; b.shadowColor = b.fillStyle; b.shadowBlur = 14; b.beginPath(); b.arc(x, y, 6, 0, 7); b.fill(); }
      this.bg = c;
    }
    g.drawImage(this.bg, 0, 0);
    // a soft glow under the board
    g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, BX - 8 + 10, BY - 8 + 14, BS + 16, BS + 16, 26); g.fill();
    void t;
  }

  /** where the throw would land, ringed on the board while the player decides whether to change it */
  target(s: State, now: number) {
    const ph = s.phase, p = current(s); if (ph.k !== 'rolled' || !p) return;
    const g = this.g, path = walk(p.pos, ph.total), end = path.length ? path[path.length - 1] : p.pos;
    const c = cellXY(end, BX, BY, BS), pulse = 0.5 + 0.5 * Math.sin(now / 160);
    g.strokeStyle = LADDERS[end] ? C.green : SNAKES[end] ? C.red : C.gold; g.lineWidth = 6 + pulse * 4;
    g.beginPath(); g.arc(c.x, c.y, 40 + pulse * 6, 0, Math.PI * 2); g.stroke();
  }

  lobby(v: View, t: number) {
    const g = this.g, s = v.s;
    drawTokens(g, s, BX, BY, BS, Date.now() + (v.offset || 0));
    g.fillStyle = C.panel; rr(g, PX, BY, PW, BS, 28); g.fill();
    const logo = art('L3_logo');
    if (logo) { const h = 150, w = Math.min(PW - 60, logo.naturalWidth * h / logo.naturalHeight); g.drawImage(logo, PX + (PW - w) / 2, BY + 20, w, h); }
    else {
      g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 64px ${DISP}`; g.fillText("Dad's Snakes", PX + PW / 2, BY + 82);
      g.fillStyle = C.snow; g.font = `600 50px ${DISP}`; g.fillText('& Ladders', PX + PW / 2, BY + 142);
    }
    // join
    if (v.joinUrl) {
      if (!this.qr || this.qr.text !== v.joinUrl) {
        const q = qrcode(0, 'M'); q.addData(v.joinUrl); q.make();
        const n = q.getModuleCount(), c = document.createElement('canvas'), px = 8; c.width = c.height = (n + 4) * px;
        const b = c.getContext('2d')!; b.fillStyle = '#fff'; b.fillRect(0, 0, c.width, c.height); b.fillStyle = '#000';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) b.fillRect((x + 2) * px, (y + 2) * px, px, px);
        this.qr = { text: v.joinUrl, c };
      }
      g.drawImage(this.qr.c, PX + 40, BY + 190, 230, 230);
      g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText('Scan to join, or type the code', PX + 300, BY + 225);
      g.fillStyle = C.gold; g.font = `700 96px ${DISP}`; g.fillText(v.code, PX + 300, BY + 320);
      g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText(v.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), PX + 300, BY + 376, PW - 330);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `700 30px ${TEXT}`; g.fillText('Opening a room…', PX + PW / 2, BY + 300); }
    // who's in
    const ps = list(s);
    g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 28px ${DISP}`; g.fillText(ps.length ? `Players (${ps.length} of 8)` : 'Waiting for players…', PX + 40, BY + 470);
    ps.forEach((p, i) => {
      const x = PX + 40 + (i % 2) * 350, y = BY + 500 + Math.floor(i / 2) * 58;
      g.fillStyle = COLORS[p.color]; g.beginPath(); g.arc(x + 20, y + 22, 18, 0, 7); g.fill();
      g.fillStyle = C.snow; g.font = `700 28px ${TEXT}`; g.fillText(p.name + (p.bot ? ' 🤖' : ''), x + 52, y + 32, 280);
    });
    if (!ps.length) { g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText('Up to 8 players. Phones are the dice.', PX + 40, BY + 520); }
    void t;
  }

  panel(s: State, now: number, t: number) {
    const g = this.g, ph = s.phase, p = current(s);
    g.fillStyle = C.panel; rr(g, PX, BY, PW, BS, 28); g.fill();
    g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `700 30px ${DISP}`; g.fillText("Dad's Snakes & Ladders", PX + 30, BY + 48);
    // whose turn, and the dice
    if (p && ph.k !== 'intro') {
      g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, PX + 20, BY + 70, PW - 40, 210, 22); g.fill();
      g.strokeStyle = COLORS[p.color]; g.lineWidth = 4; g.stroke();
      g.fillStyle = COLORS[p.color]; g.font = `700 46px ${DISP}`; g.fillText(ph.k === 'over' ? `${p.name} wins!` : `${p.name}'s turn`, PX + 44, BY + 128, 440);
      g.fillStyle = C.snow; g.font = `700 26px ${TEXT}`;
      const status = this.status(s, now);
      wrap(g, status, PX + 44, BY + 172, 430, 34, 3);
      this.dice(s, now, PX + PW - 230, BY + 95);
    }
    // the players, furthest first
    const rows = standings(s), y0 = BY + 324, rh = Math.min(64, 504 / Math.max(1, rows.length));
    rows.forEach((x, i) => {
      const y = y0 + i * rh, turn = x.rid === s.turn.pid;
      if (turn) { g.fillStyle = 'rgba(242,180,65,.15)'; rr(g, PX + 20, y, PW - 40, rh - 6, 14); g.fill(); }
      g.fillStyle = COLORS[x.color]; g.beginPath(); g.arc(PX + 50, y + rh / 2 - 3, rh * 0.28, 0, 7); g.fill();
      g.fillStyle = x.online || x.bot ? C.snow : C.dim; g.font = `700 ${Math.round(rh * 0.42)}px ${TEXT}`; g.textAlign = 'left';
      g.fillText(x.name + (x.online || x.bot ? '' : ' (away)'), PX + 80, y + rh * 0.62 - 3, 250);
      g.textAlign = 'right'; g.fillStyle = C.gold; g.font = `700 ${Math.round(rh * 0.48)}px ${DISP}`; g.fillText(x.pos ? String(x.pos) : 'start', PX + 420, y + rh * 0.64 - 3);
      g.textAlign = 'left'; g.font = `${Math.round(rh * 0.42)}px serif`;
      x.jokers.forEach((j, k) => this.jokerChip(j, PX + 450 + k * (rh * 0.75), y + 4, rh * 0.62));
      g.fillStyle = C.dim; g.font = `${Math.round(rh * 0.36)}px ${TEXT}`;
      for (let b = 0; b < 3; b++) { g.fillStyle = b < x.brains ? '#ff9ad5' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(PX + 690 + b * 22, y + rh / 2 - 3, 8, 0, 7); g.fill(); }
    });
    g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`;
    g.fillText('🧠 3 brains = a joker', PX + PW - 24, y0 - 12); g.textAlign = 'left';
    // the latest happenings
    const ly = BY + BS - 110;
    if (!this.dadShowing) s.log.slice(-3).forEach((l, i) => { g.fillStyle = i === Math.min(2, s.log.length - 1) ? C.snow : C.dim; g.font = `700 26px ${TEXT}`; g.fillText(l, PX + 30, ly + i * 34, PW - 60); });
    void t;
  }
  jokerChip(j: Joker, x: number, y: number, s: number) {
    const g = this.g; g.fillStyle = '#2a1f4a'; rr(g, x, y, s, s, s * 0.22); g.fill(); g.strokeStyle = '#B566FF'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(s * 0.6)}px ${j === 'nudge' ? DISP : 'serif'}`;
    g.fillText(JOKERS[j].icon, x + s / 2, y + s / 2 + 2); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  }

  status(s: State, now: number): string {
    const ph = s.phase, p = current(s)!;
    switch (ph.k) {
      case 'turn': return p.bot ? 'Thinking…' : !p.online ? 'Away: throwing for them…' : `Throw the die on your phone${p.jokers.some(j => JOKERS[j].when === 'before') ? ', or play a joker' : ''}`;
      case 'rolled': {
        const verb = ph.how === 'pick' ? 'chose' : 'threw';
        const base = `${p.name} ${verb} ${ph.dice.join(' + ')}${ph.dice.length > 1 ? ' = ' + ph.dice.reduce((a, b) => a + b, 0) : ''}`;
        const nudged = ph.changed === 'up' || ph.changed === 'down' ? `, nudged to ${ph.total}` : ph.changed === 'reroll' ? ' (thrown again)' : '';
        if (ph.over) return base + nudged + `. Needs exactly ${SIZE - p.pos}: stay put, or count on and back?`;
        return base + nudged + (ph.canChange ? '. Change it with a joker?' : '');
      }
      case 'move': return ph.slide?.kind === 'ladder' && now - ph.started > ph.path.length * T.hop ? 'Up the ladder!' : ph.slide?.kind === 'snake' && now - ph.started > ph.path.length * T.hop ? 'Down the snake!' : ph.shielded && now - ph.started > ph.path.length * T.hop ? 'Shield up!' : 'Moving…';
      case 'quiz': return 'Question time! Everyone answer on your phone';
      case 'reveal': return ph.ok ? 'Right! Forward 3' : 'Wrong! Back 3';
      case 'note': return ph.text;
      case 'over': return `First to 100. ${p.ladders} ladders, ${p.snakes} snakes, ${p.right} right answers.`;
      default: return '';
    }
  }

  dice(s: State, now: number, x: number, y: number) {
    const ph = s.phase, p = current(s)!, col = COLORS[p.color];
    const last = s.last && s.last.pid === s.turn.pid ? s.last : null;
    const shown = ph.k === 'rolled' ? ph : last ? { at: 0, how: 'die', dice: last.dice, total: last.total } : null;
    if (!shown) { drawDie(this.g, x + 40, y + 10, 130, 1 + (Math.floor(now / 700) % 6), 'rgba(255,255,255,.18)', 'rgba(255,255,255,.35)'); return; }
    const age = now - shown.at;
    const tumbling = age < 550 && shown.how !== 'pick';
    if (shown.dice.length === 2) shown.dice.forEach((d, i) => drawDie(this.g, x + i * 110, y + 20 + i * 30, 100, tumbling ? 1 + Math.floor(Math.random() * 6) : d, '#fff', '#1a1a1a', tumbling ? (Math.random() - 0.5) : (i ? 0.12 : -0.1)));
    else drawDie(this.g, x + 40, y + 10, 140, tumbling ? 1 + Math.floor(Math.random() * 6) : shown.dice[0], '#fff', '#1a1a1a', tumbling ? (Math.random() - 0.5) : 0.05);
    if (!tumbling && shown.total !== shown.dice.reduce((a, b) => a + b, 0)) { this.g.fillStyle = col; this.g.textAlign = 'center'; this.g.font = `700 40px ${DISP}`; this.g.fillText('→ ' + shown.total, x + 110, y + 190); }
  }

  banner(icon: string, text: string, sub: string, now: number, from: number) {
    const g = this.g, a = Math.min(1, (now - from) / 250), y = BY + BS / 2 - 110;
    g.globalAlpha = a; g.fillStyle = 'rgba(14,26,51,.93)'; rr(g, BX + 70, y, BS - 140, 220, 30); g.fill();
    g.strokeStyle = C.gold; g.lineWidth = 4; g.stroke();
    g.textAlign = 'center'; g.font = `90px serif`; g.fillStyle = '#fff'; g.fillText(icon, BX + BS / 2, y + 100);
    g.fillStyle = C.snow; g.font = `700 40px ${DISP}`; g.fillText(text, BX + BS / 2, y + 160, BS - 200);
    if (sub) { g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.fillText(sub, BX + BS / 2, y + 200); }
    g.globalAlpha = 1;
  }

  quiz(s: State, now: number) {
    const g = this.g, ph = s.phase; if (ph.k !== 'quiz' && ph.k !== 'reveal') return;
    const q = wording(s, ph.q), p = current(s)!, rev = ph.k === 'reveal';
    const x = BX + 40, y = BY + 120, w = BS - 80, h = 700;
    g.fillStyle = 'rgba(14,26,51,.95)'; rr(g, x, y, w, h, 30); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 4; g.stroke();
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 28px ${DISP}`;
    g.fillText(`❓ Question for everyone · ${q.cat}`, x + w / 2, y + 52);
    g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText(`${p.name}: right = on 3, wrong = back 3. Others: right = a brain`, x + w / 2, y + 86, w - 40);
    g.fillStyle = C.snow; g.font = `700 40px ${TEXT}`;
    const lines = wrap(g, q.q, x + w / 2, y + 150, w - 80, 50, 4, true);
    const oy = y + 170 + lines * 50;
    q.a.forEach((a, i) => {
      const bx = x + 40 + (i % 2) * ((w - 100) / 2 + 20), by = oy + Math.floor(i / 2) * 120, bw = (w - 100) / 2, bh = 100;
      const right = rev && i === q.ok, wrongPick = rev && ph.answers[p.rid]?.v === i && !right;
      g.fillStyle = right ? '#1f7a4a' : wrongPick ? '#7a1f2a' : 'rgba(255,255,255,.08)'; rr(g, bx, by, bw, bh, 20); g.fill();
      g.fillStyle = right ? '#fff' : C.gold; g.font = `700 34px ${DISP}`; g.textAlign = 'left'; g.fillText('ABCD'[i], bx + 22, by + 62);
      g.fillStyle = C.snow; g.font = `700 30px ${TEXT}`; wrap(g, a, bx + 70, by + (a.length > 26 ? 44 : 60), bw - 90, 34, 2);
      if (rev) { // who picked this one
        list(s).filter(x => ph.answers[x.rid]?.v === i).forEach((x, k) => { g.fillStyle = COLORS[x.color]; g.beginPath(); g.arc(bx + bw - 24 - k * 26, by + bh - 18, 10, 0, 7); g.fill(); });
      }
    });
    const fy = oy + 250;
    g.textAlign = 'center';
    if (!rev) {
      const left = Math.max(0, ph.until - now), total = TIMESOF(s);
      g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, x + 40, fy, w - 80, 16, 8); g.fill();
      g.fillStyle = left < 4000 ? C.red : C.gold; rr(g, x + 40, fy, (w - 80) * Math.min(1, left / total), 16, 8); g.fill();
      const ins = list(s).filter(x => ph.answers[x.rid]);
      g.fillStyle = C.dim; g.font = `600 24px ${TEXT}`; g.fillText(`${Math.ceil(left / 1000)}s · ${ins.length} of ${list(s).filter(x => x.online || x.bot).length} answered`, x + w / 2, fy + 60);
      ins.forEach((x2, k) => { g.fillStyle = COLORS[x2.color]; g.beginPath(); g.arc(x + w / 2 - (ins.length - 1) * 20 + k * 40, fy + 92, 13, 0, 7); g.fill(); });
    } else {
      g.fillStyle = ph.ok ? C.green : C.red; g.font = `700 40px ${DISP}`;
      g.fillText(ph.ok ? `${p.name} got it: forward 3!` : ph.answers[p.rid] ? `${p.name} got it wrong: back 3` : `${p.name} didn't answer: back 3`, x + w / 2, fy + 40);
      const others = ph.right.filter(r => r !== p.rid).map(r => s.players[r]?.name).filter(Boolean);
      g.fillStyle = C.dim; g.font = `600 24px ${TEXT}`;
      g.fillText(others.length ? `🧠 for ${others.join(', ')}${ph.earned.length ? ' · new joker for ' + ph.earned.map(r => s.players[r]?.name).join(', ') : ''}` : 'Nobody else got it', x + w / 2, fy + 84, w - 60);
    }
  }

  over(s: State, dt: number) {
    const g = this.g, ph = s.phase; if (ph.k !== 'over') return;
    if (this.confetti.length < 160) for (let i = 0; i < 4; i++) this.confetti.push({ x: Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 120, vy: 150 + Math.random() * 200, c: COLORS[Math.floor(Math.random() * 8)], r: 5 + Math.random() * 6 });
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > H + 20) { c.y = -20; c.x = Math.random() * W; } g.fillStyle = c.c; g.fillRect(c.x, c.y, c.r, c.r * 0.6); }
    const w = s.players[ph.winner]; if (!w) return;
    g.fillStyle = 'rgba(14,26,51,.93)'; rr(g, BX + 90, BY + 250, BS - 180, 420, 30); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke();
    g.textAlign = 'center'; g.font = '110px serif'; g.fillStyle = '#fff'; g.fillText('🏆', BX + BS / 2, BY + 380);
    g.fillStyle = COLORS[w.color]; g.font = `700 64px ${DISP}`; g.fillText(`${w.name} wins!`, BX + BS / 2, BY + 470, BS - 240);
    g.fillStyle = C.snow; g.font = `600 28px ${TEXT}`;
    standings(s).slice(1, 4).forEach((p, i) => g.fillText(`${['2nd', '3rd', '4th'][i]}: ${p.name} on ${p.pos}`, BX + BS / 2, BY + 530 + i * 40));
  }

  // ---------- Dad ----------
  dadShowing = false;
  dad(s: State, now: number) {
    this.dadShowing = false;
    const d = s.dad; if (!d) return;
    const rx = lineFor(d.mood, d.pid + ':' + d.n, hasAudio), talk = talkFor(rx.text) * 1000;
    const t = now - d.at; if (t > faceLength(talk) + 1200 || t < 0) return;
    const f = faceAt(t, talk); this.dadShowing = true;
    const g = this.g, x = PX + 20, y = BY + BS - 290, hw = 210, hh = 280;
    const fade = f.done ? Math.max(0, 1 - (t - faceLength(talk)) / 1200) : 1;
    g.globalAlpha = fade;
    if (rx.face) { const im = faceImg(rx.face); drawFace(g, im, x, y, hw, hh, f.size, f.res, f.talking ? Math.sin(now / 90) * 0.05 : 0); }
    else { g.font = `${Math.round(180 * f.size)}px serif`; g.textAlign = 'center'; g.fillText(rx.emoji, x + hw / 2, y + hh * 0.7); }
    if (f.size >= 0.9 || f.talking) {
      const bx = x + hw + 10, by = y + 40, bw = PW - hw - 50, bh = 170;
      g.fillStyle = '#fff'; rr(g, bx, by, bw, bh, 26); g.fill();
      g.beginPath(); g.moveTo(bx, by + 70); g.lineTo(bx - 26, by + 95); g.lineTo(bx, by + 105); g.fill();
      g.fillStyle = '#1a1a1a'; g.font = `700 28px ${TEXT}`; g.textAlign = 'left';
      wrap(g, rx.text, bx + 24, by + 48, bw - 48, 36, 4);
      const who = d.pid === '*' ? '' : s.players[d.pid]?.name;
      if (who) { g.fillStyle = '#666'; g.font = `700 24px ${TEXT}`; g.fillText('Dad, to ' + who, bx + 24, by + bh - 14); }
    }
    g.globalAlpha = 1;
  }

  // ---------- sound ----------
  sounds(s: State, now: number) {
    playMusic(JINGLES.find(hasAudio) || '');
    const ph = s.phase, key = ph.k + ':' + s.turn.pid + ':' + ((ph as any).until || '') + ':' + ((ph as any).n || '');
    if (ph.k === 'move') {
      const hops = Math.min(ph.path.length, Math.floor((now - ph.started) / T.hop) + 1);
      if (key !== this.heard) { this.heard = key; this.hops = 0; this.slid = ''; }
      while (this.hops < hops) { this.hops++; sfx('hop'); }
      if (now - ph.started > ph.path.length * T.hop && !this.slid) { this.slid = 'y'; if (ph.slide) sfx(ph.slide.kind === 'ladder' ? 'ladder' : 'snake'); else if (ph.shielded) sfx('shield'); }
      return;
    }
    if (key === this.heard) {
      if (ph.k === 'quiz') { const left = Math.ceil((ph.until - now) / 1000); if (left <= 3 && left > 0 && left !== this.tick) { this.tick = left; sfx('tick'); } }
      return;
    }
    const was = this.heard.split(':')[0]; this.heard = key;
    switch (ph.k) {
      case 'intro': sfx('start'); break;
      case 'turn': if (was !== 'turn') sfx('turn'); break;
      case 'rolled': if (was !== 'rolled' || (ph.changed === 'reroll')) sfx('roll'); break;
      case 'quiz': sfx('ask'); break;
      case 'reveal': sfx(ph.ok ? 'right' : 'wrong'); break;
      case 'note': sfx(ph.icon === '🛡️' ? 'shield' : 'joker'); break;
      case 'over': sfx('win'); break;
    }
  }
}
const TIMESOF = (s: State) => TIMES[s.settings.time].s * 1000;

/** wrapped text; returns how many lines it used */
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number, max: number, center = false): number {
  const words = text.split(/\s+/), lines: string[] = []; let line = '';
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { lines.push(line); line = wd; } else line = t; }
  if (line) lines.push(line);
  const out = lines.slice(0, max); if (lines.length > max) out[max - 1] += '…';
  const al = g.textAlign; if (center) g.textAlign = 'center';
  out.forEach((l, i) => g.fillText(l, x, y + i * lh, w));
  g.textAlign = al;
  return out.length;
}
