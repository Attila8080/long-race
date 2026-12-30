// Last One Out on the TV: a dark room, everybody's torch in it, and the house making its noises. What is lit is what people are looking at.
// Draws only from the view everyone may see. Kept light for a TV's small chip: rooms are painted once, and a torch is one small picture cut out of one.
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { act as body, badge } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { AWARDS, BOXES, FEE, PAYS, TRAPS, type PubRound, type View } from './engine';
import { die, look, prize, squeeze } from './house';
import { COL, FRIGHT, INFO, NOISE, TREASURE, money } from './info';
import { air, boxNote, sounds, tune, turning } from './sound';
import { DOLL_H, DOLL_W, FIG_H, FIG_W, SCENE, doll, edge, figure, fog, fright, place, rnd, torch, treasure } from './scene';

const C = { panel: 'rgba(14,10,18,.88)', gold: '#f0b04a', bone: '#f0e8d8', dim: '#b8a8b4', red: '#ff5a4a', good: '#8fdc9c', ink: '#0b0910' };
const DISP = "'Creepster', Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif', EMO = "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif", MID = 960, FOOT = 948;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** where a spot in the room is on the stage. sq: how much of it the lift's walls have taken */
const X = (x: number, sq = 0) => MID + (x - 0.5) * 1700 * (1 - sq), Y = (y: number) => 170 + y * 690;
const DOLLS: [number, number][] = [[150, 182], [310, 182], [470, 182], [630, 182], [230, 452], [400, 452], [570, 452]];

export class LastOutTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; phoneFx = true;
  private before: View | null = null; private at = -1; private near = new Map<string, number>(); private heard = new Map<number, number>(); private left: { i: number; t: number }[] = []; private note = -1; private stare = 0; private opened = 0;
  /** on a phone with no TV: nothing while its player is searching, because their own screen is the room */
  frame(v: View, me: Watcher): Rect | null { return v.phase.k === 'play' ? (me.busy ? null : [200, 110, 1520, 838]) : v.phase.k === 'card' ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) { sounds(v, this.before, ''); this.news(v, this.before, i.now); } this.before = v; } const ph = v.phase, at = 'at' in ph ? ph.at : 0; if (at !== this.at) { this.at = at; this.near.clear(); this.note = -1; this.stare = 0; if (ph.k !== 'play') { this.heard.clear(); this.left = []; } }
    const t = Math.max(0, i.now - at) / v.sec;
    switch (ph.k) {
      case 'lobby': this.back(g, v, 'hall', 0.4, i.now); this.lobby(g, v, i); return;
      case 'intro': this.intro(g, v, t, i.now); return;
      case 'card': this.back(g, v, v.room || 'hall', 0.62, i.now); this.card(g, v, t, i.now); return;
      case 'play': if (v.r) this.room(g, v, v.r, t, i.now, i.dt); return;
      case 'slam': this.slam(g, v, t, i.now); return;
      case 'count': this.back(g, v, 'hall', 0.62, i.now); this.count(g, v, t); return;
      case 'over': this.back(g, v, 'hall', 0.5, i.now); this.over(g, v, t, i.now); return;
      default: this.vault(g, v, t, i.now);
    }
  }
  /** what this screen has to remember for a moment: noises, and people going */
  private news(v: View, was: View, now: number) { const r = v.r, q = was.r; if (!r || !q || r.seed !== q.seed) return; for (const s of r.signs) if (!q.signs.some(x => x.id === s.id) && !this.heard.has(s.id)) this.heard.set(s.id, now); r.out.forEach((x, i) => { if (x && !q.out[i]) this.left.push({ i, t: now }); }); if (v.vault && was.vault && v.vault.opened > was.vault.opened) this.opened = now; }

  // ---------- pieces ----------
  private glide(k: string, to: number, dt: number, rate = 9) { const x = this.near.has(k) ? this.near.get(k)! : to, y = x + (to - x) * Math.min(1, dt * rate); this.near.set(k, y); return y; }
  private back(g: G2, v: View, k: Parameters<typeof place>[0], dark: number, now: number) { g.drawImage(place(k, dark), 0, 0, W, H); this.mist(g, now, 0.7); }
  private mist(g: G2, now: number, a: number) { const f = fog(); g.globalAlpha = a; for (let k = 0; k < 2; k++) { const x = (((now / (60 - k * 22)) % 2600) + 2600) % 2600; g.drawImage(f, x - 1300, 700 - k * 40, 1300, 420); g.drawImage(f, x, 720 - k * 40, 1300, 420); } g.globalAlpha = 1; }
  private title(g: G2, s: string, x: number, y: number, size: number, fill: string, w = 1700) { g.textAlign = 'center'; fit(g, s, w, size, 30); g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = C.ink; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
  private say(g: G2, s: string, x: number, y: number, size: number, fill: string, w = 1600, al: CanvasTextAlign = 'center') { g.textAlign = al; g.font = `800 ${size}px ${TEXT}`; g.fillStyle = fill; g.fillText(s, x, y, w); }
  private emoji(g: G2, e: string, x: number, y: number, size: number) { g.font = `${size}px ${EMO}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(e, x, y + size * 0.36); }

  // ---------- a room in the dark ----------
  private room(g: G2, v: View, r: PubRound, t: number, now: number, dt: number) {
    const inside = r.out.map((x, i) => (x ? -1 : i)).filter(i => i >= 0), scares = Number(v.settings.scares), sq = this.glide('sq', r.room === 'lift' ? squeeze(t, r.taken, v.players.length) : 0, dt, 2), lit = place(r.room), eyes = r.room === 'nursery' ? look(r.seed, t) : null, stare = !!eyes && eyes.stare;
    const age = (k: number) => { let a = 99; r.signs.forEach(s => { if (s.k === k && this.heard.has(s.id)) a = Math.min(a, (now - this.heard.get(s.id)!) / 1000); }); return a; }, creak = age(0), breath = age(1), dip = age(2), heart = age(3);
    const dimmed = dip < 1.4 ? (Math.sin(dip * 47) > 0.2 || dip < 0.5 ? 0.12 : 0.8) : 1, jolt = creak < 0.5 ? Math.sin(creak * 46) * 6 * (1 - creak * 2) : 0;
    // the music box, and the dolls turning
    if (r.room === 'nursery') { const n = Math.floor(t * v.sec / 380); if (!eyes && n !== this.note) { this.note = n; boxNote(n); } const s = eyes ? (stare ? 2 : 1) : 0; if (s !== this.stare) { this.stare = s; if (s) turning(s === 2); } }
    g.save(); g.beginPath(); g.rect(0, 0, W, FOOT); g.clip(); g.translate(jolt, 0); g.fillStyle = C.ink; g.fillRect(-20, 0, W + 40, FOOT); g.globalAlpha = dimmed; g.drawImage(place(r.room, 0.83), -10, 0, W + 20, H); g.globalAlpha = 1;
    const turn = eyes ? (stare ? 2 : 1) : 0, dolls = (q: G2) => DOLLS.forEach(([x, y], i) => q.drawImage(doll(i, turn as 0 | 1 | 2), x, y, DOLL_W, DOLL_H));
    // whoever lives here stands somewhere else every few seconds, and nearer each time. Only a torch shows them
    const beat = Math.floor(t / 8), hx = 0.12 + die(r.seed, 90, beat) * 0.76, hs = 0.55 + Math.min(1, t / 60) * 0.75, them = scares > 0 && t > 9 && die(r.seed, 91, beat) < 0.75;
    const scene = (q: G2) => { q.drawImage(lit, 0, 0, W, H); if (r.room === 'nursery') dolls(q); if (them) q.drawImage(figure(), X(hx, sq) - (FIG_W * hs) / 2, 930 - FIG_H * hs, FIG_W * hs, FIG_H * hs); };
    if (r.room === 'nursery') { g.globalAlpha = stare ? 0.4 : 0.13; dolls(g); g.globalAlpha = 1; if (stare) DOLLS.forEach(([x, y]) => { g.fillStyle = '#ff2a2a'; for (const d of [68, 102]) { g.beginPath(); g.arc(x + d, y + 82, 5 + Math.sin(now / 90) * 1.5, 0, 7); g.fill(); } }); }
    // treasure catches what light there is, so anyone watching the TV can say where to look
    r.prizes.forEach((by, k) => { if (by >= 0) return; const p = prize(r.seed, k), x = X(p.x, sq), y = Y(p.y), s = Math.pow(Math.max(0, Math.sin(now / 700 + k * 2.1)), 6) * 26 + 5; g.fillStyle = '#ffe6a0'; g.globalAlpha = dimmed * 0.9; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.16, y - s * 0.16); g.lineTo(x + s, y); g.lineTo(x + s * 0.16, y + s * 0.16); g.lineTo(x, y + s); g.lineTo(x - s * 0.16, y + s * 0.16); g.lineTo(x - s, y); g.lineTo(x - s * 0.16, y - s * 0.16); g.fill(); g.globalAlpha = 1; });
    const spots = inside.map(i => ({ i, x: X(this.glide('x' + i, r.x[i], dt), sq), y: Y(this.glide('y' + i, r.y[i], dt)), a: this.glide('a' + i, r.on[i] && !(stare && v.players[i].bot) ? 1 : 0, dt, 10) }));
    for (const s of spots) if (s.a > 0.03) torch(g, s.x, s.y, 168 + Math.sin(now / 130 + s.i * 2) * 4, q => { scene(q); r.prizes.forEach((by, k) => { if (by >= 0) return; const p = prize(r.seed, k); q.drawImage(treasure(k), X(p.x, sq) - 60, Y(p.y) - 60, 120, 120); }); }, s.a * dimmed);
    const wants: (() => void)[] = []; for (const s of spots) { const bx = clamp(s.x + 118, 50, W - 50), by = clamp(s.y + 112, 150, FOOT - 44); g.globalAlpha = s.a > 0.4 ? 1 : 0.5; badge(g, v.players[s.i].icon, COL[s.i], bx, by, 33); g.globalAlpha = 1; const w = r.reach[s.i]; if (w >= 100) { const p = prize(r.seed, w - 100); g.strokeStyle = COL[s.i]; g.lineWidth = 7; g.setLineDash([26, 14]); g.lineDashOffset = -now / 14; g.beginPath(); g.arc(X(p.x, sq), Y(p.y), 82, 0, 7); g.stroke(); g.setLineDash([]); wants.push(() => this.label(g, `${brief2(v.players[s.i].name)} wants the ${TREASURE[w - 100]}`, s.x, s.y - 190 < 150 ? s.y + 200 : s.y - 178, COL[s.i])); } } wants.forEach(f => f());
    if (r.said && t - r.said.t < 3.6 && !r.out[r.said.who]) { const s = spots.filter(x => x.i === r.said!.who)[0]; if (s) this.bubble(g, r.said.text, clamp(s.x + 118, 330, W - 330), clamp(s.y + 34, 190, 850)); }
    // the walls
    if (sq > 0.005) for (const d of [-1, 1]) { const w = 960 - 850 * (1 - sq) - 110 * (1 - sq * 1.4), x = d < 0 ? 0 : W - w; g.fillStyle = '#17120e'; g.fillRect(x, 0, w, FOOT); g.fillStyle = '#6a4c2c'; g.fillRect(d < 0 ? w - 18 : x, 0, 18, FOOT); g.fillStyle = '#2c2118'; for (let y = 40; y < FOOT; y += 110) { g.beginPath(); g.arc(d < 0 ? w - 44 : x + 44, y, 9, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(d < 0 ? w : x - 60, 0, 60, FOOT); }
    this.mist(g, now, 0.55 + (breath < 2.5 ? 0.45 * Math.sin((breath / 2.5) * Math.PI) : 0)); if (breath < 2.6) { const f = fog(), u = breath / 2.6; g.globalAlpha = Math.sin(u * Math.PI); g.drawImage(f, MID - 1100 - u * 300, 240 - u * 80, 2200 + u * 600, 700); g.globalAlpha = 1; }
    if (heart < 2.9) { const p = Math.max(0, Math.sin(((heart % 0.72) / 0.72) * Math.PI)); g.globalAlpha = p * 0.8 * (1 - heart / 3.2); g.drawImage(edge('#a00818'), 0, 0, W, FOOT); g.globalAlpha = 1; } if (stare) { g.globalAlpha = 0.55; g.drawImage(edge('#a00818'), 0, 0, W, FOOT); g.globalAlpha = 1; }
    g.restore();
    // words
    g.fillStyle = C.panel; rr(g, 20, 16, 560, 88, 24); g.fill(); rr(g, 1380, 16, 520, 88, 24); g.fill(); g.textAlign = 'left'; g.font = `50px ${DISP}`; g.fillStyle = C.gold; g.fillText(INFO[r.room].name, 48, 76, 330); this.say(g, `Room ${v.n + 1} of ${v.total}`, 556, 72, 28, C.dim, 190, 'right'); const n = inside.length;
    this.say(g, n === 1 ? `Only ${brief2(v.players[inside[0]].name)} left inside` : `${n} still inside`, 1640, 72, 36, n === 1 ? C.red : C.bone, 480);
    const s = r.signs[r.signs.length - 1], sa = s && this.heard.has(s.id) ? (now - this.heard.get(s.id)!) / 1000 : 99; if (eyes) this.title(g, stare ? "Don't move!" : 'The music has stopped', MID, 90, 78, stare ? C.red : C.gold, 760); else if (sa < 3) { g.globalAlpha = clamp((3 - sa) * 2) * clamp(sa * 5); this.title(g, NOISE[s.k][1], MID, 884, 62, C.bone); g.globalAlpha = 1; }
    this.left = this.left.filter(x => now - x.t < 3000); this.left.forEach((x, k) => { const u = (now - x.t) / 3000; g.globalAlpha = clamp((1 - u) * 4); this.label(g, `${brief2(v.players[x.i].name)} got out!`, 1640, 164 + k * 74, C.good, 44); g.globalAlpha = 1; }); this.strip(g, v, r);
  }
  private label(g: G2, s: string, x: number, y: number, c: string, size = 32) { g.font = `800 ${size}px ${TEXT}`; const w = g.measureText(s).width + 44, X0 = clamp(x - w / 2, 12, W - 12 - w); g.fillStyle = C.panel; rr(g, X0, y - size * 0.8, w, size * 1.6, size * 0.8); g.fill(); g.fillStyle = c; g.textAlign = 'left'; g.fillText(s, X0 + 22, y + size * 0.34); }
  private bubble(g: G2, s: string, x: number, y: number) { g.font = `800 30px ${TEXT}`; const w = g.measureText(s).width + 48; g.fillStyle = C.bone; rr(g, x - w / 2, y - 34, w, 62, 26); g.fill(); g.beginPath(); g.moveTo(x - 10, y + 26); g.lineTo(x + 4, y + 50); g.lineTo(x + 20, y + 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(s, x, y + 8); }
  /** everybody along the bottom */
  private strip(g: G2, v: View, r: PubRound | null, say?: (i: number) => [string, string]) {
    g.fillStyle = 'rgba(8,6,12,.95)'; g.fillRect(0, FOOT, W, H - FOOT); const n = v.players.length, w = Math.min(340, 1712 / n), x0 = Math.max(14, Math.min(MID - (w * n) / 2, 1400 - w * n)); // the Settings button has the bottom right corner
    v.players.forEach((p, i) => { const x = x0 + i * w, R = Math.min(44, w * 0.175), [s, c] = say ? say(i) : r && r.out[i] ? ['Out', C.good] : ['Inside', C.red]; g.globalAlpha = p.online || p.bot ? 1 : 0.4; badge(g, p.icon, COL[i], x + R + 10, FOOT + 72, R); this.say(g, brief(g, p.name, w - R * 2 - 28), x + R * 2 + 20, FOOT + 60, w < 260 ? 26 : 32, COL[i], w - R * 2 - 28, 'left'); this.say(g, s, x + R * 2 + 20, FOOT + 98, w < 260 ? 26 : 30, c, w - R * 2 - 28, 'left'); g.globalAlpha = 1; });
  }

  // ---------- before and after a room ----------
  private intro(g: G2, v: View, t: number, now: number) {
    this.back(g, v, 'hall', 0.35, now); const s = 0.5 + ease(t / 9) * 0.55, a = clamp((t - 0.8) / 2.5); if (Number(v.settings.scares)) { g.globalAlpha = a; g.drawImage(figure(), MID - (FIG_W * s) / 2, 1000 - FIG_H * s, FIG_W * s, FIG_H * s); g.globalAlpha = 1; }
    const l: [number, number, string][] = [[0.3, 3.6, 'Good evening. Do come in.'], [3.8, 7.1, 'There is money in every room. Take all you like.'], [7.3, 20, 'But do be out before the door shuts.']]; for (const [p, q, x] of l) if (t >= p && t < q) { g.globalAlpha = clamp((t - p) * 3); this.title(g, x, MID, 200, 92, C.bone); g.globalAlpha = 1; }
    this.say(g, `${v.total} rooms, and then the vault`, MID, 1030, 38, C.gold);
  }
  private card(g: G2, v: View, t: number, now: number) {
    const f = INFO[v.room || 'cellar']; this.say(g, `Room ${v.n + 1} of ${v.total}`, MID, 92, 36, C.dim); this.title(g, f.name, MID, 220, 150, C.gold); this.say(g, f.fear, MID, 298, 44, C.bone);
    f.how.forEach(([e, s], i) => { const w = 540, x = MID + (i - 1) * (w + 30) - w / 2; g.globalAlpha = ease((t - i * 0.18) / 0.5); g.fillStyle = C.panel; rr(g, x, 350, w, 390, 36); g.fill(); this.emoji(g, e, x + w / 2, 460, 120); g.fillStyle = C.bone; g.font = `800 40px ${TEXT}`; g.textAlign = 'center'; wrap(g, s, x + w / 2, 592, w - 56, 50, 3); g.globalAlpha = 1; }); this.waiting(g, v, now);
  }
  private waiting(g: G2, v: View, now: number) {
    const left = Math.max(0, Math.ceil((v.until - now) / v.sec)), n = v.players.length, w = Math.min(200, 1800 / n), all = v.players.some(p => !p.bot); this.say(g, all ? `Tap Ready on your phone. Going in ${left}` : `Going in ${left}`, MID, 822, 42, C.gold);
    v.players.forEach((p, i) => { const x = MID + (i - (n - 1) / 2) * w, ok = p.bot || v.ready.includes(i); g.globalAlpha = ok ? 1 : 0.5; badge(g, p.icon, COL[i], x, 926, 48); g.globalAlpha = 1; if (ok) { g.fillStyle = C.good; g.beginPath(); g.arc(x + 42, 958, 21, 0, 7); g.fill(); this.say(g, '✓', x + 42, 969, 30, C.ink); } this.say(g, brief(g, p.name, w - 14), x, 1020, 28, C.bone, w - 14); });
  }
  private slam(g: G2, v: View, t: number, now: number) {
    const l = v.res.map((x, i) => (x.trapped ? i : -1)).filter(i => i >= 0), n = l.length, k = t < 0.8 && n ? Math.sin(t * 70) * 26 * (1 - t / 0.8) : 0; g.fillStyle = C.ink; g.fillRect(0, 0, W, H); if (!n) { this.back(g, v, 'hall', 0.5, now); this.title(g, 'Everybody got out!', MID, 420, 170, C.good); this.say(g, 'But who came out with the least?', MID, 520, 50, C.bone); return; }
    g.save(); g.translate(k, k * 0.4); g.drawImage(place('hall', 0.45), -30, -20, W + 60, H + 40); g.globalAlpha = 0.8; g.drawImage(edge('#a00818'), 0, 0, W, H); g.globalAlpha = 1; if (t < 0.14) { g.fillStyle = '#f0e8d8'; g.fillRect(-40, -40, W + 80, H + 80); } const z = 1 + Math.max(0, 0.35 - t) * 4; g.save(); g.translate(MID, 260); g.scale(z, z); this.title(g, 'SLAM!', 0, 0, 300, C.red); g.restore();
    if (t > 0.8) { g.globalAlpha = clamp((t - 0.8) * 3); const w = Math.min(330, 1700 / n), h = Math.min(420, w * 1.3), y = 420; l.forEach((i, q) => { const x = MID + (q - (n - 1) / 2) * w; g.fillStyle = '#050408'; rr(g, x - w / 2 + 10, y, w - 20, h, 14); g.fill(); g.save(); g.clip(); body(g, v.players[i].icon, COL[i], 'sad', x + Math.sin(now / 45 + q) * 3, y + h + 10, h * 0.98, now, i); g.fillStyle = '#5a5860'; for (let b = 0; b < 5; b++) g.fillRect(x - w / 2 + 10 + ((b + 0.5) * (w - 20)) / 5 - 6, y, 12, h); g.fillRect(x - w / 2, y + h * 0.18, w, 12); g.restore(); this.say(g, brief2(v.players[i].name), x, y + h + 48, 40, COL[i], w - 10); }); this.title(g, n === v.players.length ? 'Nobody got out.' : 'Trapped. Everything they found stays here.', MID, 990, 66, C.bone); g.globalAlpha = 1; } g.restore();
  }
  private count(g: G2, v: View, t: number) {
    this.title(g, 'What did you carry out?', MID, 122, 96, C.gold); const n = v.players.length, h = Math.min(104, 730 / n), y0 = 176; v.players.forEach((p, i) => {
      const x = v.res[i], y = y0 + i * h, u = clamp((t - 0.5 - i * 0.6) * 3), end = t > 1.4 + n * 0.6; if (!x) return; g.fillStyle = x.trapped && u >= 1 ? 'rgba(80,10,18,.88)' : C.panel; rr(g, 130, y, 1660, h - 10, 22); g.fill(); badge(g, p.icon, COL[i], 192, y + h * 0.52, h * 0.34); this.say(g, brief2(p.name), 250, y + h * 0.58, 40, COL[i], 330, 'left'); if (u < 1) return;
      this.say(g, x.trapped ? 'Trapped' : money(x.haul), 780, y + h * 0.58, 44, x.trapped ? C.red : C.bone, 220, 'right'); const note = x.trapped ? `lost ${money(x.haul)}` : end && x.least ? 'The least: loses half' : ''; this.say(g, note + (x.fee && end ? `${note ? ', ' : ''}+${money(x.fee)} for frights` : ''), 820, y + h * 0.57, 32, x.least ? C.gold : C.dim, 560, 'left'); if (end) this.say(g, `${money(p.pts)}`, 1750, y + h * 0.58, 48, C.gold, 260, 'right');
    });
    const by = v.r ? v.r.signs.filter(s => s.by >= 0) : [], w = by.length && v.r ? `${by.length} of the ${v.r.signs.length} noises were not the house. ${Array.from(new Set(by.map(s => v.players[s.by].name))).join(' and ')} made them.` : ''; if (w) this.say(g, w, MID, 960, 38, C.bone, 1700); if (v.teams.length) this.say(g, v.teams.map(x => `${x.name} ${money(x.pts)}`).join('     '), MID, 1030, 46, C.gold);
  }

  // ---------- the vault ----------
  private vault(g: G2, v: View, t: number, now: number) {
    const q = v.vault!, k = v.phase.k, last = k === 'open' && q.boxes[q.box] !== 0, bad = last && q.boxes[q.box] === 2, u = last ? (now - this.opened) / 1000 : 0; g.drawImage(place('vault', bad ? 0.7 : 0.45), 0, 0, W, H); if (bad) { g.globalAlpha = 0.9; g.drawImage(edge('#a00818'), 0, 0, W, H); g.globalAlpha = 1; }
    const inn = q.in.map((x, i) => (x ? i : -1)).filter(i => i >= 0), who = q.who >= 0 ? v.players[q.who] : null; this.title(g, 'The Vault', MID, 108, 100, C.gold);
    const line = k === 'stake' ? `Ten boxes. ${TRAPS} are traps. Bet what you dare: each safe box pays ${PAYS * 100}% of your bet.` : k === 'pick' ? `${who!.name}, choose a box on your phone` : k === 'open' ? (bad ? `A trap! ${inn.length > 1 ? 'Everybody still in loses their bet.' : 'The bet is gone.'}` : last ? `Safe! ${inn.length > 1 ? 'Everybody still in wins' : 'That wins'} half as much again.` : 'Opening it…') : `Stay in, or walk away with what you have? ${TRAPS} traps in ${BOXES - q.opened} boxes.`;
    this.say(g, line, MID, 176, 44, bad ? C.red : last ? C.good : C.bone, 1760);
    for (let i = 0; i < BOXES; i++) {
      const w = 300, h = 290, x = MID + ((i % 5) - 2) * 330 - w / 2, y = 226 + (i > 4 ? 320 : 0), s = q.boxes[i], on = q.box === i && k === 'open', wob = on && !last ? Math.sin(t * 40) * (2 + t * 3) : 0; g.save(); g.translate(x + w / 2 + wob, y + h / 2); if (on && !last) { const z = 1 + t * 0.03; g.scale(z, z); } g.translate(-w / 2, -h / 2);
      g.fillStyle = on ? '#f0b04a' : '#12161c'; rr(g, -8, -8, w + 16, h + 16, 20); g.fill(); g.fillStyle = s ? '#07080b' : i % 2 ? '#7c8894' : '#74808c'; rr(g, 0, 0, w, h, 14); g.fill(); if (!s) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 4; rr(g, 14, 14, w - 28, h - 28, 10); g.stroke(); g.fillStyle = '#2a323a'; g.beginPath(); g.arc(w / 2, h * 0.7, 22, 0, 7); g.fill(); g.fillStyle = '#c8a050'; g.fillRect(w / 2 - 4, h * 0.7 - 34, 8, 68); g.fillRect(w / 2 - 34, h * 0.7 - 4, 68, 8); this.say(g, String(i + 1), w / 2, h * 0.42, 92, '#14181e'); } else if (s === 2) { const z = on ? 1 + ease(u / 0.35) * 0.9 : 1; g.drawImage(fright(), w / 2 - 150 * z, h / 2 - 150 * z, 300 * z, 300 * z); } else { g.drawImage(treasure(i % 3), w / 2 - 80, 28, 160, 160); this.say(g, 'Safe', w / 2, 252, 48, C.good); } g.restore();
    }
    if (bad && u < 1.2 && Number(v.settings.scares)) { const z = 700 + ease(u / 0.5) * 700; g.globalAlpha = clamp((1.2 - u) * 2); g.drawImage(fright(), MID - z / 2, 540 - z / 2, z, z); g.globalAlpha = 1; }
    this.say(g, k === 'open' ? '' : `${Math.max(0, Math.ceil((v.until - now) / v.sec))}`, 1840, 104, 64, C.gold);
    this.strip(g, v, null, i => (k === 'stake' ? (q.stake[i] >= 0 ? ['Bet is in', C.good] : ['Thinking', C.dim]) : q.lost[i] ? [`Lost ${money(q.stake[i])}`, C.red] : q.in[i] ? (k === 'dare' && q.chosen[i] ? ['Decided', C.good] : [q.win[i] ? `Up ${money(q.win[i])}` : `Bet ${money(q.stake[i])}`, C.gold]) : [q.win[i] ? `Kept +${money(q.win[i])}` : q.stake[i] ? 'Walked' : 'Not betting', C.dim]));
  }
  private over(g: G2, v: View, t: number, now: number) {
    const l = v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts), top = v.players[l[0]], tie = l.length > 1 && v.players[l[1]].pts === top.pts, side = v.teams.length ? v.teams.slice().sort((a, b) => b.pts - a.pts) : null;
    this.say(g, side ? side.map(x => `${x.name} ${money(x.pts)}`).join('     ') : 'The house thanks you for coming.', MID, 84, 46, C.bone); this.title(g, side ? (side[0].pts === side[1].pts ? 'A dead heat!' : `The ${side[0].name} win!`) : tie ? 'A dead heat!' : `${top.name} wins!`, MID, 218, 150, C.gold);
    const n = l.length, w = Math.min(340, 1760 / n); l.forEach((i, k) => { const p = v.players[i], a = AWARDS[p.award], x = MID + (k - (n - 1) / 2) * w, u = ease((t - 0.3 - (n - k) * 0.12) / 0.5), y = 300 + (1 - u) * 60, m = w - 14; g.globalAlpha = u; g.fillStyle = k ? C.panel : 'rgba(110,60,14,.9)'; rr(g, x - m / 2, y, m, 650, 26); g.fill(); body(g, p.icon, COL[i], k ? 'idle' : 'happy', x, y + 340, Math.min(300, w * 1.15), now, i); this.say(g, brief2(p.name), x, y + 400, 38, COL[i], m - 16); g.font = `72px ${DISP}`; g.fillStyle = C.gold; g.fillText(money(p.pts), x, y + 478, m - 20); if (a) { g.fillStyle = C.bone; g.font = `800 32px ${TEXT}`; const q = wrap(g, a.name, x, y + 540, m - 18, 36, 2); g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; wrap(g, a.of, x, y + 540 + q * 36, m - 18, 30, 2); } g.globalAlpha = 1; });
  }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658; this.title(g, 'Last One Out', 622, 168, 150, C.gold, 1140); this.say(g, 'Grab what you dare. Get out before the door slams.', 622, 240, 38, C.bone, 1130); g.fillStyle = C.panel; rr(g, 48, 280, 1148, 750, 30); g.fill(); g.font = `50px ${DISP}`; g.fillStyle = C.gold; g.textAlign = 'center'; g.fillText("Tonight's guests", 622, 350); const n = v.players.length; if (!n) this.say(g, 'Join in with your phone. One is enough, with computer guests.', 622, 640, 36, C.dim, 1060);
    v.players.forEach((p, k) => { const x = 48 + 1148 / 8 + (k % 4) * (1148 / 4), y = 622 + (k >> 2) * 322; body(g, p.icon, COL[k], 'idle', x, y - 6, 232, i.now, k); this.say(g, brief(g, p.name, 264), x, y + 32, 32, C.bone, 270); const s = [v.teams.length ? v.teams[p.side].name : '', p.bot ? ['nervous guest', 'greedy guest', 'cunning guest'][p.level] : ''].filter(q => q).join(', '); if (s) this.say(g, s, x, y + 60, 25, C.dim, 270); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); this.say(g, 'Scan to join, or type', Q + 322, 96, 27, C.dim, 316, 'left'); this.say(g, i.code, Q + 318, 192, 82, C.gold, 320, 'left'); this.say(g, i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 21, C.dim, 316, 'left'); this.say(g, `${n} of 8 players`, Q + 322, 296, 26, C.dim, 316, 'left'); } else this.say(g, 'Opening a room…', Q + QW / 2, 190, 30, C.dim);
  }
}
const brief2 = (s: string) => (s.length > 12 && s.indexOf(' ') > 1 ? s.split(' ')[0] : s);
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; }
