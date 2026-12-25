// Quiz Race on the TV: a snowy night race course to the North Pole along the bottom, and the round
// (question, answers, results) above it. Drawn on a 1920x1080 stage scaled to fit any screen.
// Text is big on purpose: it has to be read from the back of the sofa.

import qrcode from 'qrcode-generator';
import { animate, light, pixels, still } from '../light';
import { dropped } from '../dropped';
import { State, Racer, racers, active, standings, places, courseLength, roundInfo, PACES, DEFAULT_PACE, correctAnswerText } from './engine';
import { QUIZ, GUESS, ORDER, CROWD, RACERS } from './content';
import { xMusic, xSfx, xSay } from './xmas-audio';
import { drawReindeerSleigh, fairyLights, christmasTree, snowCap, holly } from './xmas-art';
import { quizArt, drawCover } from './art';

const W = 1920, H = 1080;
const C = { bg: '#0E1A33', panel: 'rgba(28,42,74,.94)', gold: '#F2B441', snow: '#F4F1EA', dim: '#a9b3c9', good: '#7ee08a', line: 'rgba(244,241,234,.16)' };
const DISP = 'Fredoka, Nunito, system-ui, sans-serif';
const TEXT = 'Nunito, system-ui, sans-serif';
const LETTERS = 'ABCD';
// the course
const TRACK = { top: 650, bottom: 1050, start: 360, finish: 1720 };
const PW = 1660; // panels stop short of the North Pole tree on the right

interface View { s: State; code: string; joinUrl: string; netError: string; offset?: number }

export class QuizRenderer {
  ctx: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0;
  layer: HTMLCanvasElement | null = null; layerArt = false;
  snow = Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.6, v: 14 + Math.random() * 34, w: Math.random() * 6.28 }));
  last = performance.now();
  qr: { text: string; canvas: HTMLCanvasElement } | null = null;
  seen = ''; tickSeen = -1; answered = 0;
  toastText = ''; toastUntil = 0;
  shown = new Map<string, number>(); // where each sleigh is drawn, eased towards its score
  confetti: { x: number; y: number; vx: number; vy: number; c: string; r: number }[] = [];

  /** on a phone with no TV (src/party/older.ts) */
  place: DOMMatrix | null = null; quiet = false;
  constructor(public cv: HTMLCanvasElement, public view: () => View) {
    this.ctx = cv.getContext('2d')!;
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
  event(k: 'join' | 'start') { xSfx(k); }

  // ---------- the scenery, drawn once ----------
  buildLayer() {
    const pic = quizArt('Q5_scenery');
    if (this.layer && (this.layerArt || !pic)) return;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    if (pic) { drawCover(g, pic, W, H); if (light()) this.aurora(g, 0); this.layer = c; this.layerArt = true; return; } // Leonardo scenery replaces the drawn one
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#07102a'); sky.addColorStop(0.55, '#13254d'); sky.addColorStop(1, '#1d3463');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(244,241,234,${0.15 + rnd() * 0.55})`; g.beginPath(); g.arc(rnd() * W, rnd() * 560, rnd() * 1.5, 0, 7); g.fill(); }
    // moon
    g.save(); g.shadowColor = 'rgba(255,240,200,.7)'; g.shadowBlur = 60; g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(1640, 120, 46, 0, 7); g.fill(); g.restore();
    // far and near mountains
    const ridge = (base: number, amp: number, col: string, step: number, s0: number) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      let x = 0, sd = s0; const r = () => ((sd = (sd * 48271) % 2147483647) / 2147483647);
      g.lineTo(0, base);
      while (x < W + step) { x += step * (0.6 + r() * 0.8); g.lineTo(x, base - r() * amp); }
      g.lineTo(W, H); g.closePath(); g.fill();
    };
    ridge(560, 160, '#1a2c55', 90, 3);
    ridge(610, 110, '#223a6b', 70, 9);
    // snowfield
    const sf = g.createLinearGradient(0, 600, 0, H); sf.addColorStop(0, '#dfe8f5'); sf.addColorStop(1, '#b9c9e2');
    g.fillStyle = sf; g.beginPath(); g.moveTo(0, 640); g.bezierCurveTo(500, 600, 1300, 660, W, 615); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    // a row of pines behind the course
    for (let x = 10; x < W; x += 34 + rnd() * 40) tree(g, x, 642 + rnd() * 6 - (x > 1300 ? (x - 1300) * 0.04 : 0), 26 + rnd() * 26, rnd() < 0.5 ? '#1f5a3a' : '#2a6a44');
    // cottages with warm windows among the pines
    for (const [hx, hy, sc] of [[520, 628, 0.8], [1180, 622, 0.65], [1500, 616, 0.55]] as const) {
      g.save(); g.translate(hx, hy); g.scale(sc, sc);
      g.fillStyle = '#5a3a24'; g.fillRect(-40, -46, 80, 46);
      g.fillStyle = '#f4f7fb'; g.beginPath(); g.moveTo(-52, -42); g.lineTo(0, -82); g.lineTo(52, -42); g.closePath(); g.fill();
      g.fillStyle = '#3a2618'; g.fillRect(18, -86, 12, 26);
      g.save(); g.shadowColor = '#ffcf6a'; g.shadowBlur = 24; g.fillStyle = '#ffd98a'; g.fillRect(-28, -34, 18, 16); g.fillRect(10, -34, 18, 16); g.restore();
      g.restore();
    }
    if (light()) this.aurora(g, 0); // the light version's northern lights stand still
    this.layer = c;
  }

  // ---------- each frame ----------
  frame() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const v = this.view(), s = v.s, g = this.ctx, wall = Date.now() + (v.offset || 0);
    this.react(s, wall);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = C.bg; g.fillRect(0, 0, this.cv.width, this.cv.height);
    if (this.place) { g.setTransform(this.place); this.scale = Math.hypot(this.place.a, this.place.b); } else g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    this.buildLayer(); g.drawImage(this.layer!, 0, 0);
    if (!light()) this.aurora(g, now);
    christmasTree(g, 1800, 652, 470, now);
    this.course(g, s, wall, now, dt);
    switch (s.phase.k) {
      case 'lobby': this.lobby(g, v, now); break;
      case 'intro': this.intro(g, s, wall); break;
      case 'title': this.title(g, s, wall); break;
      case 'ask': this.ask(g, s, wall, now); break;
      case 'reveal': this.reveal(g, s, wall); break;
      case 'move': this.standingsPanel(g, s); break;
      case 'over': this.over(g, s, now, dt); break;
    }
    this.snowfall(g, dt);
    if (!v.netError) dropped(g, s.phase.k !== 'lobby' && s.phase.k !== 'over', Object.values(s.players), v.code);
    if (v.netError) pill(g, W / 2, 24, v.netError, '#5a1220', 22);
    if (now < this.toastUntil) pill(g, W / 2, 200, this.toastText, '#1C2A4A', 30);
    g.restore();
  }

  // sounds, music and reading aloud when things change
  react(s: State, wall: number) {
    const ph = s.phase, r = s.cur;
    const key = ph.k + (r ? r.n : '');
    if (this.quiet) { if (key !== this.seen) { this.seen = key; if (ph.k === 'over') this.burst(); } return; }
    if (key !== this.seen) {
      this.seen = key;
      switch (ph.k) {
        case 'lobby': xMusic('lobby', 'think'); break;
        case 'intro': xMusic('lobby', 'think'); xSay(`Ho ho ho! Welcome to the race to the North Pole! ${s.rounds} rounds. Take your time: speed never scores.`); break;
        case 'title': if (r) { xSfx('round'); xSay(`Round ${r.n + 1}. ${roundInfo(r).title}.${r.double ? ' Final round, double points!' : ''}`); } break;
        case 'ask': if (r) { this.answered = 0; xMusic('think', 'results'); xSay(askText(r)); } break;
        case 'reveal': if (r) { xMusic('results', s.round >= s.schedule.length - 1 ? 'victory' : 'think'); xSfx(r.kind === 'lucky' ? 'present' : 'reveal'); const t = correctAnswerText(r); if (t && r.kind !== 'order') xSay('The answer is ' + t); } break;
        case 'move': xSfx('sleighs'); break;
        case 'over': xMusic('victory'); xSfx('win'); { const w = standings(s)[0]; if (w) xSay(`${w.name} wins the race! Merry Christmas!`); } this.burst(); break;
      }
    }
    if (ph.k === 'ask' && r) { const n = Object.keys(r.answers).length; if (n > this.answered) { this.answered = n; xSfx('answer', n); } }
    if (ph.k === 'ask') { const left = Math.ceil((ph.until - wall) / 1000); if (left !== this.tickSeen && left <= 5 && left > 0) { this.tickSeen = left; xSfx(left <= 3 ? 'lastTick' : 'tick'); } }
  }

  aurora(g: CanvasRenderingContext2D, now: number) {
    const t = now / 1000;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      const gr = g.createLinearGradient(0, 40, 0, 420);
      gr.addColorStop(0, 'rgba(47,214,195,0)'); gr.addColorStop(0.5, `rgba(${k === 1 ? '120,110,230' : '47,214,195'},${0.07 + 0.03 * Math.sin(t + k)})`); gr.addColorStop(1, 'rgba(47,214,195,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 420);
      for (let x = 0; x <= W; x += 60) g.lineTo(x, 160 + k * 50 + Math.sin(x / 260 + t * 0.35 + k * 2) * 70);
      g.lineTo(W, 420); g.closePath(); g.fill();
    }
    g.restore();
  }

  snowfall(g: CanvasRenderingContext2D, dt: number) {
    g.fillStyle = 'rgba(255,255,255,.8)';
    if (light()) { // less than half the flakes, filled together
      g.beginPath();
      for (const f of this.snow.slice(0, 70)) { f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 0.6; if (f.y > H) { f.y = -5; f.x = Math.random() * W; } g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); }
      g.fill(); return;
    }
    for (const f of this.snow) {
      f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 0.3;
      if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
    }
  }

  // ---------- the race course: one lane per racer ----------
  course(g: CanvasRenderingContext2D, s: State, wall: number, now: number, dt: number) {
    const list = s.phase.k === 'lobby' ? racers(s) : racers(s).filter(p => p.online || p.bot || p.score > 0);
    const n = Math.max(list.length, 4);
    const laneH = Math.min(96, (TRACK.bottom - TRACK.top) / n);
    const len = courseLength(s), ph = s.phase, r = s.cur;
    // lanes
    for (let i = 0; i < n; i++) {
      const y = TRACK.top + i * laneH;
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(210,225,245,.28)'; g.fillRect(TRACK.start - 30, y, TRACK.finish - TRACK.start + 60, laneH);
      g.strokeStyle = 'rgba(30,50,90,.18)'; g.lineWidth = 2; g.setLineDash([18, 16]);
      g.beginPath(); g.moveTo(TRACK.start - 30, y + laneH); g.lineTo(TRACK.finish + 30, y + laneH); g.stroke(); g.setLineDash([]);
    }
    // distance markers and the finish
    g.font = `700 18px ${DISP}`; g.textAlign = 'center';
    for (let k = 1; k < 4; k++) { const x = TRACK.start + (TRACK.finish - TRACK.start) * k / 4; g.fillStyle = 'rgba(30,50,90,.15)'; g.fillRect(x - 1, TRACK.top, 2, n * laneH); }
    const fy = TRACK.top, fh = n * laneH;
    for (let y = 0; y < fh; y += 16) for (let x = 0; x < 2; x++) { g.fillStyle = ((y / 16 + x) % 2) < 1 ? '#0E1A33' : '#ffffff'; g.fillRect(TRACK.finish + x * 16 - 16, fy + y, 16, Math.min(16, fh - y)); }
    g.fillStyle = '#0E1A33'; g.font = `700 22px ${DISP}`; g.fillText('START', TRACK.start, TRACK.top - 10);
    g.fillStyle = C.gold; g.strokeStyle = '#0E1A33'; g.lineWidth = 6; g.strokeText('NORTH POLE', TRACK.finish, TRACK.top - 10); g.fillText('NORTH POLE', TRACK.finish, TRACK.top - 10);
    // racers
    const moving = ph.k === 'move';
    const pl = ph.k === 'over' || ph.k === 'move' ? places(s) : null;
    list.forEach((p, i) => {
      const y = TRACK.top + i * laneH + laneH / 2;
      const target = moving || ph.k === 'over' || ph.k === 'lobby' || ph.k === 'intro' ? p.score : p.prev;
      let at = this.shown.get(p.rid); if (at === undefined) at = target;
      at += (target - at) * Math.min(1, dt * (moving ? 1.6 : 6)); if (Math.abs(target - at) < 0.01) at = target;
      this.shown.set(p.rid, at);
      const x = TRACK.start + (TRACK.finish - TRACK.start) * Math.min(1, at / len);
      const col = RACERS[p.color].color;
      // name tag at the start of the lane
      const tagH = Math.min(laneH - 10, 64);
      g.fillStyle = col; roundRect(g, 14, y - tagH / 2, 280, tagH, tagH / 2); g.fill();
      g.fillStyle = luma(col) > 0.6 ? '#1a1300' : '#fff'; g.textAlign = 'left';
      g.font = `700 ${Math.min(34, tagH * 0.55)}px ${DISP}`;
      fitText(g, p.name, 34, y + tagH * 0.19, pl ? 170 : 200);
      g.textAlign = 'right'; g.fillText(String(p.score > p.prev && !moving && ph.k !== 'over' ? p.prev : p.score), 280, y + tagH * 0.19);
      if (!p.online && !p.bot) { g.globalAlpha = 0.6; }
      // trail
      if (at > 0.2) { const tg = g.createLinearGradient(x - 160, 0, x, 0); tg.addColorStop(0, 'rgba(255,255,255,0)'); tg.addColorStop(1, 'rgba(255,255,255,.75)'); g.fillStyle = tg; g.fillRect(Math.max(TRACK.start, x - 160), y + laneH * 0.3, Math.min(160, x - TRACK.start), 4); }
      const run = moving && Math.abs(target - at) > 0.05 ? 1 : 0, sc = Math.min(1.35, laneH / 64);
      const lead = ph.k !== 'lobby' && p.score > 0 && p.score === Math.max(...list.map(q => q.score));
      drawReindeerSleigh(g, x, y + laneH * 0.36, col, sc, now + i * 137, run, lead);
      g.globalAlpha = 1;
      // points just won
      if (r && (ph.k === 'reveal' || ph.k === 'move') && r.gains[p.rid] !== undefined) {
        const gain = r.gains[p.rid];
        const txt = gain > 0 ? '+' + gain : '+0';
        g.font = `700 ${Math.min(34, laneH * 0.5)}px ${DISP}`; g.textAlign = 'left';
        const gx = x + 104 * sc;
        g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#0E1A33'; g.strokeText(txt, gx, y + 10);
        g.fillStyle = gain > 0 ? C.gold : '#c7d0e2'; g.fillText(txt, gx, y + 10);
        if (r.tail.includes(p.rid) && gain > 0) { g.font = `700 ${Math.min(20, laneH * 0.3)}px ${TEXT}`; g.fillStyle = '#0E1A33'; g.fillText('incl. tailwind +1', gx + 70, y + 6); }
      }
      // ticks for who has answered
      if (ph.k === 'ask' && r && p.rid in r.answers) { g.fillStyle = C.good; g.beginPath(); g.arc(x - 70, y - 4, 15, 0, 7); g.fill(); g.strokeStyle = '#0E1A33'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 77, y - 4); g.lineTo(x - 71, y + 3); g.lineTo(x - 62, y - 11); g.stroke(); }
      if (pl && ph.k === 'over') { g.fillStyle = C.gold; g.font = `700 28px ${DISP}`; g.textAlign = 'center'; g.fillText(ordinal(pl[p.rid]), x - 80, y + 10); }
    });
  }

  // ---------- panels above the course ----------
  panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    const paint = (g: CanvasRenderingContext2D) => {
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 30; g.fillStyle = C.panel; roundRect(g, x, y, w, h, 30); g.fill(); g.restore();
      g.strokeStyle = C.line; g.lineWidth = 2; roundRect(g, x, y, w, h, 30); g.stroke();
      snowCap(g, x, y, w);
    };
    if (light()) g.drawImage(still(['panel', x, y, w, h].join('|'), w + 80, h + 80, c => { c.translate(40 - x, 40 - y); paint(c); }), x - 40, y - 40);
    else paint(g);
    fairyLights(g, x + 40, y + 8, x + w - 40, y + 8, 12, 64, performance.now(), 6);
  }

  lobby(g: CanvasRenderingContext2D, v: View, now: number) {
    const s = v.s;
    g.textAlign = 'left';
    g.fillStyle = C.gold; g.font = `700 104px ${DISP}`; g.fillText('Xmas Quiz', 90, 150);
    holly(g, 830, 82, 1.4);
    g.fillStyle = C.snow; g.font = `600 44px ${DISP}`; g.fillText('Race the reindeer to the North Pole', 96, 215);
    g.font = `600 30px ${TEXT}`; g.fillStyle = '#d5dcea';
    const lines = ['Up to 8 players. Answer on your own phone.', 'Quizzes, guesses and games move your sleigh.', s.speed ? 'Speed points are on: be quick for a bonus!' : 'Pick your own answer time. Speed doesn\'t score.'];
    lines.forEach((l, i) => { g.fillStyle = C.gold; g.beginPath(); g.arc(112, 270 + i * 46, 7, 0, 7); g.fill(); g.fillStyle = '#d5dcea'; g.fillText(l, 132, 281 + i * 46); });
    // join panel
    this.panel(g, 1090, 40, 590, 520);
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `600 36px ${DISP}`; g.fillText('Scan to join', 1385, 100);
    if (v.joinUrl) {
      const q = this.qrFor(v.joinUrl); const sz = 300;
      g.fillStyle = '#fff'; roundRect(g, 1385 - sz / 2 - 16, 124, sz + 32, sz + 32, 18); g.fill();
      g.imageSmoothingEnabled = false; g.drawImage(q, 1385 - sz / 2, 140, sz, sz); g.imageSmoothingEnabled = true;
      g.fillStyle = C.dim; g.font = `600 26px ${TEXT}`; g.fillText('or type the room code', 1385, 505);
      g.fillStyle = C.gold; g.font = `700 64px ${DISP}`; g.fillText(v.code.split('').join(' '), 1385, 555 - 4);
    } else {
      g.fillStyle = C.dim; g.font = `600 30px ${TEXT}`; g.fillText(v.netError ? 'Phones can\'t join yet' : 'Opening a room…', 1385, 300);
    }
    const n = racers(s).length;
    g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `600 34px ${DISP}`;
    g.fillText(n ? `${n} racer${n === 1 ? '' : 's'} ready` + (n < 8 ? ` · room for ${8 - n} more` : ' · full!') : 'Waiting for players…', 96, 448);
    // paces chosen, so everyone can see it's fine to take more time
    g.font = `600 24px ${TEXT}`; g.fillStyle = C.dim;
    const slow = racers(s).filter(p => p.pace !== DEFAULT_PACE);
    if (slow.length) g.fillText(slow.map(p => `${p.name}: ${PACES[p.pace].name.toLowerCase()}`).join(' · '), 96, 484);
    void now;
  }

  intro(g: CanvasRenderingContext2D, s: State, wall: number) {
    this.panel(g, 260, 60, 1400, 500);
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 90px ${DISP}`; g.fillText('Get ready!', 960, 190);
    g.fillStyle = C.snow; g.font = `600 36px ${TEXT}`;
    wrapLines(g, [`${s.rounds} rounds. Answer on your phone.`, s.speed ? 'Speed points are on: the fastest right answers get +2 and +1.' : 'Fast or slow, the points are the same.', 'Last place gets a tailwind. The final round is double points!'], 960, 280, 62);
    countdown(g, 960, 480, (s.phase as any).until - wall);
  }

  title(g: CanvasRenderingContext2D, s: State, wall: number) {
    const r = s.cur!; const info = roundInfo(r);
    this.panel(g, 260, 60, 1400, 500);
    g.textAlign = 'center';
    g.fillStyle = C.dim; g.font = `700 40px ${DISP}`; g.fillText(`Round ${r.n + 1} of ${s.rounds}`, 960, 150);
    g.fillStyle = C.gold; g.font = `700 110px ${DISP}`; g.fillText(info.title, 960, 280);
    g.fillStyle = C.snow; g.font = `600 38px ${TEXT}`; wrap(g, info.how, 960, 360, 1200, 50, 2, 'center');
    if (r.double) { g.fillStyle = '#E0343F'; roundRect(g, 760, 440, 400, 70, 35); g.fill(); g.fillStyle = '#fff'; g.font = `700 40px ${DISP}`; g.fillText('DOUBLE POINTS', 960, 489); }
    void wall;
  }

  ask(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    const r = s.cur!, ph = s.phase as { k: 'ask'; until: number };
    this.panel(g, 40, 30, PW, 580);
    const left = Math.max(0, ph.until - wall);
    timerRing(g, PW - 50, 120, 58, left, now);
    const a = active(s), done = a.filter(p => p.rid in r.answers).length;
    g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 28px ${DISP}`;
    g.fillText(`${roundInfo(r).title}${r.kind === 'quiz' && !r.style ? ' · ' + r.item.cat : ''}${r.level === 2 ? ' · hard' : r.level === 1 ? ' · normal' : ''}${r.double ? ' · double points' : ''}   ${done} of ${a.length} answered`, 90, 90);
    g.fillStyle = C.snow;
    switch (r.kind) {
      case 'quiz': case 'crowd': {
        const q = r.kind === 'quiz' ? r.item : r.item;
        g.font = `700 60px ${DISP}`; wrap(g, q.q, 90, 175, PW - 200, 70, 2);
        options(g, q.a, -1, null);
        break;
      }
      case 'guess': {
        const q = r.item;
        g.font = `700 64px ${DISP}`; wrap(g, q.q, 90, 190, PW - 200, 76, 2);
        g.fillStyle = C.gold; g.font = `700 46px ${DISP}`; g.textAlign = 'center'; g.fillText('Type your guess on your phone', 40 + PW / 2, 440);
        g.fillStyle = C.dim; g.font = `600 32px ${TEXT}`; g.fillText('Closest gets 4 steps, then 3, then 2. Everyone else 1. Spot on = +1 bonus!', 40 + PW / 2, 510);
        break;
      }
      case 'order': {
        const q = r.item;
        g.font = `700 60px ${DISP}`; g.fillText(`${q.q}`, 90, 180);
        g.fillStyle = C.dim; g.font = `600 34px ${TEXT}`; g.fillText(`Tap them on your phone: ${q.first.toLowerCase()} first, ${q.last.toLowerCase()} last.`, 90, 240);
        r.shown.forEach((it, i) => { chip(g, 90 + i * 392, 320, 370, 150, q.items[it], '#2a3d66'); });
        break;
      }
      case 'lucky': {
        g.font = `700 64px ${DISP}`; g.fillText('Pick a present on your phone!', 90, 190);
        g.fillStyle = C.dim; g.font = `600 34px ${TEXT}`; g.fillText('Each one hides 0 to 4 steps. Pure luck!', 90, 250);
        for (let i = 0; i < 6; i++) present(g, 240 + i * 260, 430, 90, RACERS[i].color, now / 400 + i, null);
        break;
      }
    }
  }

  reveal(g: CanvasRenderingContext2D, s: State, wall: number) {
    const r = s.cur!;
    this.panel(g, 40, 30, PW, 580);
    const who = (pred: (v: any) => boolean) => active(s).filter(p => p.rid in r.answers && pred(r.answers[p.rid]));
    g.textAlign = 'left'; g.fillStyle = C.snow;
    switch (r.kind) {
      case 'quiz': {
        const q = r.item;
        g.font = `700 52px ${DISP}`; wrap(g, q.q, 90, 120, PW - 120, 62, 2);
        options(g, q.a, q.ok, i => who(v => v === i));
        break;
      }
      case 'crowd': {
        const q = r.item, top = Math.max(...r.counts);
        g.font = `700 52px ${DISP}`; wrap(g, q.q, 90, 120, PW - 120, 62, 2);
        const tot = Math.max(1, r.counts.reduce((a, b) => a + b, 0));
        q.a.forEach((t, i) => {
          const y = 210 + i * 95, w = 1000 * r.counts[i] / tot;
          g.fillStyle = '#0b1428'; roundRect(g, 420, y, 1000, 74, 16); g.fill();
          g.fillStyle = r.counts[i] === top && top > 0 ? C.gold : '#4a5f8e'; roundRect(g, 420, y, Math.max(16, w), 74, 16); g.fill();
          g.fillStyle = C.snow; g.textAlign = 'right'; g.font = `700 38px ${DISP}`; fitText(g, t, 400, y + 50, 320);
          g.textAlign = 'left'; dots(g, who(v => v === i), 1450, y + 37);
        });
        g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.textAlign = 'left'; g.fillText('Picked the most popular = 3 steps, anything else = 1', 90, 595);
        break;
      }
      case 'guess': {
        const q = r.item;
        g.font = `700 46px ${DISP}`; wrap(g, q.q, 90, 110, PW - 120, 56, 2);
        g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 100px ${DISP}`; g.fillText(num(q.ans, q.unit) + (q.unit ? ' ' + q.unit : ''), 40 + PW / 2, 270);
        const rows = active(s).filter(p => p.rid in r.answers).sort((a, b) => Math.abs(r.answers[a.rid] - q.ans) - Math.abs(r.answers[b.rid] - q.ans)).slice(0, 8);
        rows.forEach((p, i) => {
          const col = i < 4 ? 0 : 1, row = i % 4, x = 150 + col * 790, y = 330 + row * 66;
          g.fillStyle = RACERS[p.color].color; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill();
          g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 36px ${DISP}`; fitText(g, p.name, x + 32, y + 13, 300);
          g.fillStyle = r.exact.includes(p.rid) ? C.good : '#d5dcea'; g.fillText(num(r.answers[p.rid], q.unit) + (r.exact.includes(p.rid) ? '  spot on!' : ''), x + 350, y + 13);
          g.fillStyle = C.gold; g.textAlign = 'right'; g.fillText('+' + (r.gains[p.rid] ?? 0), x + 690, y + 13);
        });
        break;
      }
      case 'order': {
        const q = r.item;
        g.font = `700 52px ${DISP}`; g.fillText(q.q, 90, 120);
        g.fillStyle = C.dim; g.font = `600 30px ${TEXT}`; g.fillText(`${q.first} → ${q.last}`, 90, 170);
        q.items.forEach((t, i) => {
          chip(g, 90 + i * 392, 220, 370, 150, t, '#1f5a2a', String(i + 1));
          dots(g, who(v => Array.isArray(v) && v[i] === i), 110 + i * 392, 410);
        });
        g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText('Dots show who had each one in the right place', 90, 500);
        break;
      }
      case 'lucky': {
        g.font = `700 64px ${DISP}`; g.fillText('What was in the presents?', 90, 130);
        for (let i = 0; i < 6; i++) {
          const x = 240 + i * 260;
          present(g, x, 330, 90, RACERS[i].color, 0, r.lucky[i]);
          dots(g, who(v => v === i), x - 60, 480);
        }
        break;
      }
    }
    void wall;
  }

  standingsPanel(g: CanvasRenderingContext2D, s: State) {
    const st = standings(s), pl = places(s), left = s.schedule.length - s.round - 1;
    this.panel(g, 460, 40, 1000, 560);
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 56px ${DISP}`;
    g.fillText(left > 0 ? `${left} round${left === 1 ? '' : 's'} to go` : 'Final positions…', 960, 115);
    st.slice(0, 8).forEach((p, i) => {
      const y = 175 + i * 52;
      g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 34px ${DISP}`; g.fillText(ordinal(pl[p.rid]), 540, y + 12);
      g.fillStyle = RACERS[p.color].color; g.beginPath(); g.arc(650, y, 16, 0, 7); g.fill();
      g.fillStyle = C.snow; fitText(g, p.name, 680, y + 12, 500);
      g.textAlign = 'right'; g.fillStyle = C.gold; g.fillText(String(p.score), 1380, y + 12);
    });
  }

  over(g: CanvasRenderingContext2D, s: State, now: number, dt: number) {
    const st = standings(s), pl = places(s), win = st.filter(p => pl[p.rid] === 1);
    this.panel(g, 360, 30, 1200, 580);
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 96px ${DISP}`;
    fitText(g, win.length > 1 ? `${win.map(p => p.name).join(' & ')} tie!` : `${win[0]?.name || ''} wins!`, 960, 140, 1100);
    // podium
    const pod = [st[1], st[0], st[2]], hs = [150, 210, 110], xs = [700, 960, 1220];
    pod.forEach((p, i) => {
      if (!p) return;
      const h = hs[i], x = xs[i], base = 560;
      g.fillStyle = RACERS[p.color].color; roundRect(g, x - 115, base - h, 230, h, 14); g.fill();
      g.fillStyle = '#fff'; g.font = `700 64px ${DISP}`; g.fillText(String(pl[p.rid]), x, base - h + 72);
      g.fillStyle = C.snow; g.font = `700 36px ${DISP}`; fitText(g, p.name, x, base - h - 60, 260);
      g.fillStyle = C.gold; g.font = `700 30px ${DISP}`; g.fillText(p.score + ' steps', x, base - h - 20);
    });
    // confetti
    if (Math.random() < 0.3) this.burst(4);
    for (const c of this.confetti) { c.vy += 400 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.fillStyle = c.c; g.fillRect(c.x, c.y, c.r, c.r * 0.6); }
    this.confetti = this.confetti.filter(c => c.y < H);
    void now;
  }
  burst(n = 120) { for (let i = 0; i < n; i++) this.confetti.push({ x: 960 + (Math.random() - 0.5) * 1400, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 200, vy: Math.random() * 200, c: RACERS[i % 8].color, r: 8 + Math.random() * 10 }); }

  qrFor(text: string) {
    if (this.qr && this.qr.text === text) return this.qr.canvas;
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = '#0E1A33';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(x, y, 1, 1);
    this.qr = { text, canvas: c }; return c;
  }
}

function askText(r: NonNullable<State['cur']>): string {
  switch (r.kind) {
    case 'quiz': { const q = r.item; return `${q.q} ${q.a.map((a, i) => LETTERS[i] + ', ' + a).join('. ')}.`; }
    case 'crowd': { const q = r.item; return `${q.q} ${q.a.join(', ')}?`; }
    case 'guess': return r.item.q;
    case 'order': { const q = r.item; return `${q.q}: ${q.first.toLowerCase()} first. ${r.shown.map(i => q.items[i]).join(', ')}.`; }
    case 'lucky': return 'Pick a present!';
  }
}

// four answers in a 2 by 2 grid; after the reveal the right one glows and dots show who picked what
function options(g: CanvasRenderingContext2D, a: string[], ok: number, pickers: ((i: number) => Racer[]) | null) {
  a.forEach((t, i) => {
    const x = 90 + (i % 2) * 790, y = 300 + Math.floor(i / 2) * 150, w = 760, h = 128;
    const right = ok === i, dim = ok >= 0 && !right;
    g.globalAlpha = dim ? 0.45 : 1;
    g.fillStyle = right ? '#1f6b30' : '#2a3d66'; roundRect(g, x, y, w, h, 24); g.fill();
    g.strokeStyle = right ? C.good : 'rgba(244,241,234,.25)'; g.lineWidth = right ? 6 : 2; roundRect(g, x, y, w, h, 24); g.stroke();
    g.fillStyle = C.gold; g.beginPath(); g.arc(x + 62, y + h / 2, 38, 0, 7); g.fill();
    g.fillStyle = '#2a1a00'; g.font = `700 44px ${DISP}`; g.textAlign = 'center'; g.fillText(LETTERS[i], x + 62, y + h / 2 + 15);
    g.fillStyle = C.snow; g.textAlign = 'left'; g.font = `700 50px ${DISP}`; fitText(g, t, x + 122, y + h / 2 + 17, pickers ? w - 330 : w - 150);
    g.globalAlpha = 1;
    if (pickers) dots(g, pickers(i), x + w - 190, y + h / 2);
  });
}
function dots(g: CanvasRenderingContext2D, ps: Racer[], x: number, y: number) {
  ps.forEach((p, k) => { const dx = x + (k % 6) * 32, dy = y + Math.floor(k / 6) * 32 - (ps.length > 6 ? 16 : 0); g.fillStyle = RACERS[p.color].color; g.beginPath(); g.arc(dx, dy, 14, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); });
}
function chip(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: string, bg: string, n?: string) {
  g.fillStyle = bg; roundRect(g, x, y, w, h, 22); g.fill();
  g.strokeStyle = 'rgba(244,241,234,.25)'; g.lineWidth = 2; roundRect(g, x, y, w, h, 22); g.stroke();
  g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `700 40px ${DISP}`;
  wrap(g, t, x + w / 2, y + (n ? 100 : h / 2 + 14), w - 40, 46, 2, 'center');
  if (n) { g.fillStyle = C.gold; g.font = `700 36px ${DISP}`; g.fillText(n, x + w / 2, y + 46); }
}
function present(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, wob: number, value: number | null) {
  g.save(); g.translate(x, y); if (value === null) g.rotate(Math.sin(wob) * 0.05);
  if (value !== null) {
    g.fillStyle = 'rgba(255,255,255,.08)'; roundRect(g, -r, -r * 0.8, r * 2, r * 1.6, 18); g.fill();
    g.fillStyle = value >= 3 ? C.gold : value === 0 ? '#8c97ad' : C.snow; g.font = `700 ${r * 1.1}px ${DISP}`; g.textAlign = 'center'; g.fillText('+' + value, 0, r * 0.38);
    g.restore(); return;
  }
  g.fillStyle = col; roundRect(g, -r * 0.85, -r * 0.55, r * 1.7, r * 1.35, 12); g.fill();
  g.fillStyle = shade(col); g.fillRect(-r * 0.95, -r * 0.75, r * 1.9, r * 0.35);
  g.fillStyle = C.gold; g.fillRect(-r * 0.12, -r * 0.75, r * 0.24, r * 1.55); g.fillRect(-r * 0.85, -r * 0.05, r * 1.7, r * 0.2);
  g.strokeStyle = C.gold; g.lineWidth = 8; g.beginPath(); g.ellipse(-r * 0.25, -r * 0.9, r * 0.25, r * 0.16, -0.4, 0, 7); g.ellipse(r * 0.25, -r * 0.9, r * 0.25, r * 0.16, 0.4, 0, 7); g.stroke();
  g.restore();
}
function timerRing(g: CanvasRenderingContext2D, x: number, y: number, r: number, leftMs: number, now: number) {
  const s = Math.ceil(leftMs / 1000);
  g.fillStyle = '#0b1428'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = s <= 5 ? '#E0343F' : C.gold; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r - 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, leftMs / 45000)); g.stroke();
  g.fillStyle = C.snow; g.font = `700 ${s >= 100 ? 40 : 50}px ${DISP}`; g.textAlign = 'center'; g.fillText(String(s), x, y + 17);
  void now;
}
function countdown(g: CanvasRenderingContext2D, x: number, y: number, leftMs: number) {
  g.fillStyle = C.gold; g.font = `700 60px ${DISP}`; g.textAlign = 'center'; g.fillText(String(Math.max(0, Math.ceil(leftMs / 1000))), x, y);
}
function tree(g: CanvasRenderingContext2D, x: number, y: number, h: number, col: string) {
  g.fillStyle = '#3b2a1a'; g.fillRect(x - 3, y - 6, 6, 8);
  g.fillStyle = col;
  for (let k = 0; k < 3; k++) { const w = h * (0.55 - k * 0.12), ty = y - 4 - k * h * 0.28; g.beginPath(); g.moveTo(x - w, ty); g.lineTo(x, ty - h * 0.5); g.lineTo(x + w, ty); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(x - h * 0.12, y - 4 - 2 * h * 0.28 - h * 0.3); g.lineTo(x, y - 4 - 2 * h * 0.28 - h * 0.5); g.lineTo(x + h * 0.12, y - 4 - 2 * h * 0.28 - h * 0.3); g.closePath(); g.fill();
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  g.save(); g.translate(x, y); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 25;
  g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
}
function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, size: number) {
  g.font = `700 ${size}px ${TEXT}`; const w = g.measureText(text).width + size * 1.4;
  g.fillStyle = bg; roundRect(g, x - w / 2, y - size * 0.1, w, size * 1.6, size * 0.8); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, x, y + size * 1.05);
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function fitText(g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number) {
  const w = g.measureText(t).width;
  if (w <= maxW) { g.fillText(t, x, y); return; }
  g.save(); const sx = maxW / w; g.translate(x, y); g.scale(sx, 1); g.fillText(t, 0, 0); g.restore();
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number, align: CanvasTextAlign = 'left') {
  g.textAlign = align;
  const words = text.split(' '); const lines: string[] = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  if (lines.length > maxLines) { // too long: shrink the font rather than cut the question
    const m = /(\d+)px/.exec(g.font); if (m && +m[1] > 24) { g.font = g.font.replace(/\d+px/, Math.round(+m[1] * 0.88) + 'px'); wrap(g, text, x, y, maxW, lh * 0.88, maxLines, align); return; }
  }
  lines.slice(0, maxLines).forEach((l, i) => g.fillText(l, x, y + i * lh));
}
function wrapLines(g: CanvasRenderingContext2D, lines: string[], x: number, y: number, lh: number) { lines.forEach((l, i) => g.fillText(l, x, y + i * lh)); }
function ordinal(n: number) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }
function luma(hex: string) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
function shade(hex: string) { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.round(v * 0.75); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function num(v: number, unit: string) { return unit ? v.toLocaleString('en-GB') : String(v); } // years without a comma
