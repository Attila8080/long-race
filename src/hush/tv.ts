// Ho Ho Hush! on the TV: seven little stages, one for each round, with the team's stars and noise along the top and everybody along the bottom.
// Draws only from the view everyone may see. Kept light for a TV's small chip: every picture is made once, and a few hundred plain shapes make up a frame.
import { put } from '../party/light';
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { act as figure, badge } from '../party/cast';
import { deer, sleigh } from '../champions/props';
import { star as fiveStar } from '../tree/scene';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { AWARDS, LONG, LOUD, rank, ROUNDS, type PubRound, type View } from './engine';
import { WISHES } from './wishes';
import { GRACE, PACE, SLEIGH, STEPS, TOP, ahead, apart, brick, flight, stirring, wind } from './night';
import { COL, infoOf } from './info';
import { air, listening, slam,  nap, sounds, tune } from './sound';
import { fetchLetters, lands, stamp } from '../party/stamp';
import { drawIcon, fetchIcons } from './icons';
import { duck } from '../party/audio';
import { tick } from './sound';
import { BED_H, BED_W, CHAIR_H, CHAIR_W, LOW_H, LOW_W, SCENE, STORM_H, STORM_W, TREE, backdrop, bedBack, chair, chimney, elf, gift, kid, knob, low, nod, quilt, ridge, rnd, shaft, spark, storm, type Kid, type Nap } from './scene';

const C = { panel: 'rgba(12,16,48,.88)', box: '#223066', gold: '#ffd76a', snow: '#f6f8ff', dim: '#b9c4ea', ink: '#141633', good: '#7de0a0', bad: '#ff7f73', red: '#d8262f' };
const DISP = "'Sniglet', 'Baloo 2', Nunito, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = 960, EMO = "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif";
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3), pop = (x: number) => { const k = clamp(x); return k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); };
/** the players are below this, along the bottom */
const FOOT = 948;
const begun = (v: View) => ('at' in v.phase ? v.phase.at : 0);
type R<K> = Extract<PubRound, { g: K }>;

export class HushTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; phoneFx = true;
  private before: View | null = null; private at = -1; private near = new Map<string, number>(); private breath = 0; private woke = 0; private soft = 0; private slams = 0; private ticks = 0;
  private flakes = Array.from({ length: 54 }, (_, i) => ({ x: rnd(i, 1) * W, y: rnd(i, 2) * H, r: 1.4 + rnd(i, 3) * 3 }));
  /** on a phone with no TV: some rounds are all on the phone, and for the others the part that matters */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (k === 'card') return null; if (k !== 'play') return [0, 0, W, H]; if (me.busy) return null;
    return v.now === 'fly' ? [0, 108, W, 840] : v.now === 'creep' ? [200, 118, 1620, 830] : v.now === 'shush' ? [330, 118, 1560, 830] : [220, 118, 1480, 830];
  }

  draw(g: G2, v: View, i: TvInfo) {
    fetchIcons(); fetchLetters();
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; } const ph = v.phase, at = 'at' in ph ? ph.at : 0; if (at !== this.at) { this.at = at; this.near.clear(); this.slams = this.ticks = 0; this.woke = this.breath = 0; }
    const ms = Math.max(0, i.now - at), t = ms / v.sec, look = v.houses[v.house] ? v.houses[v.house].look : 0;
    switch (ph.k) {
      case 'lobby': g.drawImage(backdrop('sky', 0, 0.35), 0, 0, W, H); this.snow(g, i.dt); this.lobby(g, v, i); return;
      case 'intro': this.intro(g, v, i.now, t, i.dt); return;
      case 'card': g.drawImage(this.behind(v, 0.55), 0, 0, W, H); this.card(g, v, t, i.now); return;
      case 'done': g.drawImage(this.behind(v, 0.6), 0, 0, W, H); this.done(g, v, t, i.now); return;
      case 'over': g.drawImage(backdrop('sky', 1, 0.4), 0, 0, W, H); this.snow(g, i.dt); this.over(g, v, t, i.now); return;
    }
    const r = v.r; if (!r) return; if (listening(v) && i.now > this.soft) { this.soft = i.now + 1500; duck(0.4, 3); } g.save(); g.beginPath(); g.rect(0, 0, W, FOOT); g.clip();
    switch (r.g) { case 'fly': this.fly(g, v, r, t, i.now, i.dt, look); break; case 'roof': this.roof(g, v, r, t, i.now, i.dt, look); break; case 'elf': this.elf(g, v, r, t, i.now, look); break; case 'sort': this.sort(g, v, r, t, look); break; case 'creep': this.creep(g, v, r, t, i.now, i.dt, look); break; case 'shush': this.shush(g, v, r, t, i.now, i.dt, look); break; case 'climb': this.climb(g, v, r, t, i.now, i.dt, look); break; }
    g.restore(); this.bar(g, v, t); this.strip(g, v, r, t);
  }

  // ---------- pieces ----------
  /** news comes ten times a second; this is what is in between */
  private glide(k: string, to: number, dt: number, rate = 12) { const x = this.near.has(k) ? this.near.get(k)! : to, y = x + (to - x) * Math.min(1, dt * rate); this.near.set(k, y); return y; }
  private behind(v: View, dim: number) { const look = v.houses[v.house].look, g = v.now; return backdrop(g === 'fly' || g === 'roof' || g === 'climb' || !g ? 'sky' : g === 'shush' ? 'bed' : 'room', look, dim); }
  private snow(g: G2, dt: number, side = 0) { g.fillStyle = 'rgba(255,255,255,.75)'; const t = performance.now(); for (const f of this.flakes) { f.y += (24 + f.r * 26) * dt; f.x += (Math.sin(t / 1500 + f.r * 9) * 14 + side) * dt; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } if (f.x < -6) f.x = W + 5; if (f.x > W + 6) f.x = -5; g.fillRect(f.x, f.y, f.r * 1.7, f.r * 1.7); } }
  private emoji(g: G2, e: string, x: number, y: number, size: number) { if (drawIcon(g, e, x, y, size)) return; g.font = `${size}px ${EMO}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(e, x, y + size * 0.36); }
  /** words that stand out on any picture */
  private shout(g: G2, s: string, x: number, y: number, size: number, fill: string, w = 1700) { g.textAlign = 'center'; fit(g, s, w, size, 30); g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = C.ink; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
  private bar(g: G2, v: View, t: number) {
    const inf = infoOf(v.now || 'fly', v.house), left = Math.max(0, Math.ceil((v.until - begun(v)) / v.sec - t)); g.fillStyle = C.panel; rr(g, 20, 14, 640, 88, 26); g.fill(); rr(g, 850, 14, 220, 88, 26); g.fill(); rr(g, 1150, 14, 750, 88, 26); g.fill();
    this.emoji(g, inf.icon, 74, 58, 52); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `40px ${DISP}`; g.fillText(inf.name, 118, 56, 520); g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText(`House ${v.house + 1} of ${v.houses.length}, round ${(v.n % ROUNDS.length) + 1} of ${ROUNDS.length}`, 118, 88, 520);
    g.textAlign = 'center'; g.fillStyle = left <= 5 ? C.bad : C.gold; g.font = `60px ${DISP}`; g.fillText(String(left), MID, 80);
    // the noisier the team has been, the harder the child will be to settle
    const n = this.glide('noise', v.noise, 0.05, 3) / 100; g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText('Noise', 1180, 67); for (let k = 0; k < 10; k++) { g.fillStyle = n * 10 > k + 0.05 ? (k < 4 ? C.good : k < 7 ? C.gold : C.bad) : '#2b386f'; const h = 20 + k * 3; g.fillRect(1262 + k * 30, 80 - h, 22, h); }
    g.fillStyle = C.gold; fiveStar(g, 1650, 58, 30, C.gold); g.font = `52px ${DISP}`; g.fillText(`${v.stars.reduce((a, x) => a + x, 0)}`, 1694, 77); g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('stars', 1880, 68, 100);
  }
  /** everybody along the bottom, and how they are doing */
  private strip(g: G2, v: View, r: PubRound, t: number) {
    g.fillStyle = 'rgba(8,10,34,.94)'; g.fillRect(0, FOOT, W, H - FOOT); const n = v.players.length, w = Math.min(420, 1712 / n), x0 = Math.max(14, Math.min(MID - (w * n) / 2, 1400 - w * n)); // the Settings button has the bottom right corner
    v.players.forEach((p, i) => {
      const x = x0 + i * w, R2 = Math.min(44, w * 0.175); let s = '', c = C.gold;
      switch (r.g) {
        case 'fly': s = `★ ${r.caught[i]}`; break; case 'roof': s = r.home[i] ? 'Across!' : r.down[i] > t ? 'Slipped!' : `${r.n[i]} of ${STEPS}`; c = r.home[i] ? C.good : r.down[i] > t ? C.bad : C.gold; break;
        case 'elf': s = r.stage === 'show' ? (r.picks[i] === r.ok ? 'Right' : r.picks[i] < 0 ? 'No answer' : 'Wrong') : r.in[i] ? 'Ready' : 'Thinking'; c = r.stage === 'show' ? (r.picks[i] === r.ok ? C.good : C.bad) : r.in[i] ? C.good : C.dim; break;
        case 'sort': s = r.right.length ? `${r.right[i]} of 4` : r.sent[i] ? 'Sent' : 'Thinking'; c = r.right.length || r.sent[i] ? C.good : C.dim; break;
        case 'creep': s = `${r.placed[i]} placed`; if (r.frozen[i] > t) { s = 'Caught!'; c = C.bad; } break;
        case 'shush': s = r.shh ? (r.holding[i] ? 'Shhh' : 'Hold!') : ''; c = r.holding[i] ? C.good : C.bad; if (!s && r.last && r.last.who === i && t - r.last.t < 2) { s = r.last.k === 'ok' ? 'Well done!' : r.last.k === 'late' ? 'Too slow' : 'Not that'; c = r.last.k === 'ok' ? C.good : C.bad; } break;
        case 'climb': s = r.h[i] >= TOP ? 'At the top' : `${Math.floor(r.h[i])} of ${TOP}`; c = r.h[i] >= TOP ? C.good : C.gold; break;
      }
      g.globalAlpha = p.online || p.bot ? 1 : 0.4; badge(g, p.icon, COL[i], x + R2 + 10, FOOT + 72, R2); g.textAlign = 'left'; g.fillStyle = COL[i]; g.font = `800 ${w < 260 ? 26 : 32}px ${TEXT}`; g.fillText(brief(g, p.name, w - R2 * 2 - 28), x + R2 * 2 + 20, FOOT + 60, w - R2 * 2 - 28); g.fillStyle = c; g.font = `800 ${w < 260 ? 26 : 30}px ${TEXT}`; g.fillText(s, x + R2 * 2 + 20, FOOT + 98, w - R2 * 2 - 28); g.globalAlpha = 1;
    });
  }

  // ---------- 1: the flight ----------
  private pull(g: G2, x: number, y: number, now: number, w = 270) { const h = (w * 330) / 430; g.save(); g.translate(x, y); g.scale(-1, 1); g.rotate(Math.sin(now / 300) * 0.03); put(g, sleigh(Math.floor(now / 260) % 2), -w / 2, -h / 2, w, h); g.restore(); }
  private reindeer(g: G2, x: number, y: number, w: number, now: number, i: number, lead: boolean) { const h = (w * 225) / 290; g.save(); g.translate(x, y); g.scale(-1, 1); put(g, deer(Math.floor(now / 85 + i * 2) % 6, lead), -w / 2, -h / 2, w, h); g.restore(); }
  private fly(g: G2, v: View, r: R<'fly'>, t: number, now: number, dt: number, look: number) {
    const f = flight(r.seed, v.lvl), n = v.players.length, Y = (h: number) => 880 - h * 720, X = (at: number) => SLEIGH + (at - t) * PACE; put(g, backdrop('sky', look, 0), Math.round(-clamp(t / 42) * W * 0.22), -110, W * 1.22, H * 1.1);
    f.blocks.forEach((b, i) => { const x = X(b.t); if (x < -240 || x > W + 240) return; if (b.low) g.drawImage(low(b.look), x - LOW_W / 2, Y(b.h), LOW_W, LOW_H); if (!b.low || b.top) { const y = Y(b.top || b.h); const s = Math.sin(now / 500 + i) * 6; g.drawImage(storm(b.look), x - STORM_W / 2 + s, y - STORM_H, STORM_W, STORM_H); if (Math.floor(now / 90 + i * 7) % 23 === 0) { g.drawImage(spark(), x - 150, y - 130, 130, 170); g.drawImage(spark(), x + 20, y - 130, 130, 170); } } });
    // the snow going by underneath
    g.fillStyle = '#dce9fb'; g.beginPath(); g.moveTo(0, FOOT); for (let x = 0; x <= W; x += 48) g.lineTo(x, 912 + Math.sin((x + t * PACE) / 170) * 11 + Math.sin((x + t * PACE) / 71) * 5); g.lineTo(W, FOOT); g.fill();
    const y = Y(this.glide('y', r.y, dt)), hs = r.h.map((h, i) => Y(this.glide('h' + i, h, dt))), at = (i: number) => SLEIGH + ahead(i, n) * PACE, dw = clamp(apart(n) * 1.2, 116, 190);
    for (const s of f.stars) { const x = X(s.t); if (x > SLEIGH + 90 && x < W + 40) { const q = 58 + Math.sin(now / 160 + s.t * 5) * 7; g.drawImage(spark(), x - q / 2, Y(s.y) - q / 2, q, q); } }
    f.gifts.forEach((s, i) => { const x = X(s.t); if (i >= r.gift && x > SLEIGH - 60 && x < W + 60) g.drawImage(gift(i), x - 40, Y(s.y) - 44, 80, 88); });
    g.lineWidth = 5; g.strokeStyle = '#ffd76a'; g.beginPath(); g.moveTo(SLEIGH + 90, y + 14); for (let i = n - 1; i >= 0; i--) g.lineTo(at(i) - 6, hs[i] + 8); g.stroke();
    for (let i = n - 1; i >= 0; i--) { this.reindeer(g, at(i), hs[i], dw, now, i, i === 0); badge(g, v.players[i].icon, COL[i], at(i) - dw * 0.1, hs[i] - dw * 0.27, clamp(dw * 0.19, 24, 32), true); }
    const hit = f.blocks[r.block] && r.hit.includes(r.block); this.pull(g, SLEIGH + (hit ? Math.sin(now / 24) * 9 : 0), y, now); if (hit) this.shout(g, 'BUMP!', SLEIGH + 20, y - 130, 74, C.bad); if (t < 4) this.shout(g, 'Slide up and down on your phone to fly!', MID, 250, 60, C.gold);
    g.textAlign = 'left'; g.drawImage(gift(0), 28, 122, 54, 59); g.fillStyle = C.snow; g.lineWidth = 8; g.strokeStyle = C.ink; g.font = `46px ${DISP}`; g.strokeText(`${r.gifts} caught`, 94, 168); g.fillText(`${r.gifts} caught`, 94, 168);
  }

  // ---------- 2: the roof ----------
  private roof(g: G2, v: View, r: R<'roof'>, t: number, now: number, dt: number, look: number) {
    const n = v.players.length, rh = Math.min(230, 800 / n), y0 = FOOT - rh * n - (n < 4 ? 40 : 0), w = wind(r.seed, v.lvl, t), fh = Math.min(200, rh * 0.98), up = fh * 0.98; g.drawImage(backdrop('sky', look, 0.1), 0, 0, W, H); this.snow(g, dt, w * 420);
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 4; g.lineCap = 'round'; const gusts = Math.round(Math.abs(w) * 14), d = w < 0 ? -1 : 1; for (let k = 0; k < gusts; k++) { const u = ((now / 1100 + rnd(k)) % 1) * 1.3 - 0.15, x = d > 0 ? u * W : W - u * W, y = 130 + rnd(k, 2) * 780; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * 60, y - 14, x + d * 140, y); g.stroke(); }
    v.players.forEach((p, i) => {
      const y = y0 + rh * i + up * 0.86, X = (k: number) => 300 + (k / STEPS) * 1230; put(g, ridge(rh, i), 210, y - 22, 1500, rh + 30); const ch = fh * 1.02; put(g, chimney(), 1590, y - ch * 0.78, ch * 0.765, ch);
      const s = this.glide('n' + i, r.n[i], dt, 8), x = X(s), lean = this.glide('x' + i, r.x[i], dt, 14), home = r.home[i] > 0, down = r.down[i] > t;
      if (!home && r.home.some(q => q > 0)) { g.strokeStyle = C.gold; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - fh * 0.4); g.quadraticCurveTo((x + 1600) / 2, y - fh * 0.15, 1605, y - fh * 0.5); g.stroke(); }
      badge(g, p.icon, COL[i], 130, y - fh * 0.32, Math.min(52, rh * 0.36)); g.save(); g.translate(home ? 1548 : x, y + (down ? fh * 0.16 : 4)); if (down) g.rotate(1.35); else if (!home) g.rotate(lean * 0.62); figure(g, p.icon, COL[i], home ? 'happy' : down || Math.abs(lean) > 0.7 ? 'sad' : 'idle', 0, 0, fh * 0.92, now, i, true); g.restore();
      if (down) this.shout(g, 'Whoops!', x + 30, y - fh * 0.62, Math.min(54, fh * 0.42), C.bad, 400);
    });
    g.fillStyle = C.panel; rr(g, 760, 116, 400, 56, 28); g.fill(); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; const a = Math.abs(w); g.fillText(a < 0.2 ? 'The wind has dropped' : `${w < 0 ? '◀ ' : ''}${a > 0.75 ? 'Big gust!' : 'Wind'}${w > 0 ? ' ▶' : ''}`, MID, 155);
  }

  // ---------- 3: the elf ----------
  private elf(g: G2, v: View, r: R<'elf'>, t: number, now: number, look: number) {
    g.drawImage(backdrop('room', look, 0.5), 0, 0, W, H); const show = r.stage === 'show', ok = show && r.passed[r.passed.length - 1], m = show ? (ok ? 'cross' : 'won') : 'sly', bob = Math.sin(now / 420) * 5;
    g.save(); g.translate(300, 772); g.rotate(show ? Math.sin(now / 90) * 0.02 : Math.sin(now / 900) * 0.025); g.drawImage(elf(m), -219, -430 + bob, 420, 620); g.restore(); g.fillStyle = '#7a4a30'; rr(g, 40, 756, 520, 34, 8); g.fill(); g.fillStyle = 'rgba(255,230,200,.35)'; g.fillRect(48, 758, 504, 7); g.save(); g.beginPath(); g.rect(40, 790, 520, 158); g.clip(); g.translate(300, 772); g.drawImage(elf(m), -219, -430 + bob, 420, 620); g.restore();
    g.fillStyle = C.panel; rr(g, 600, 126, 1280, 300, 34); g.fill(); g.fillStyle = C.gold; g.textAlign = 'left'; g.font = `800 32px ${TEXT}`; g.fillText(`Question ${r.i + 1} of ${r.of}`, 640, 180); r.passed.forEach((x, k) => { g.fillStyle = x ? C.good : C.bad; g.font = `44px ${DISP}`; g.fillText(x ? '✓' : '✗', 1720 + k * 50, 184); }); g.fillStyle = C.snow; g.textAlign = 'left'; g.font = `52px ${DISP}`; wrap(g, r.q, 640, 258, 1200, 62, 3);
    r.a.forEach((a, k) => {
      const x = 600 + (k % 2) * 650, y = 450 + (k >> 1) * 190, good = show && k === r.ok; g.fillStyle = good ? '#2f9e62' : show ? 'rgba(30,38,84,.8)' : C.box; rr(g, x, y, 630, 170, 26); g.fill(); g.fillStyle = good ? '#fff' : show ? C.dim : C.snow; g.textAlign = 'left'; g.font = `44px ${DISP}`; const two = g.measureText(a).width > 560; if (two) { g.font = `38px ${DISP}`; wrap(g, a, x + 34, y + 58, 570, 44, 2); } else g.fillText(a, x + 34, y + 70);
      if (show) v.players.filter((_, i) => r.picks[i] === k).forEach((p, j) => badge(g, p.icon, COL[v.players.indexOf(p)], x + 56 + j * 66, y + 132, 28));
    });
    if (show) this.shout(g, ok ? (r.why || 'The elf looks the other way.') : (r.why || 'The elf is telling. More noise!'), 1240, 892, 46, ok ? C.good : C.bad, 1240); else { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; g.fillText('Half the team must be right. Talk it over!', 1240, 890); }
  }

  // ---------- 4: the puzzle ----------
  /** the time burning away, with a star where three stars turn into two */
  private fuse(g: G2, r: R<'sort'>, t: number) {
    const x = 190, w = 1540, y = 176, left = clamp(1 - t / r.long), mark = 1 - r.fast / r.long, hot = left < 0.18, quick = left > mark; g.fillStyle = '#0a0d2c'; rr(g, x, y, w, 24, 12); g.fill(); g.fillStyle = hot ? C.bad : quick ? C.good : C.gold; if (left > 0.01) { rr(g, x, y, Math.max(24, w * left), 24, 12); g.fill(); g.drawImage(spark(), x + w * left - 34, y + 12 - 34 - Math.sin(t * 20) * 2, 68, 68); }
    fiveStar(g, x + w * mark, y + 12, 25, quick ? C.gold : '#4a5590'); if (left > 0) { const s = Math.ceil(r.long - t); if (s <= 10 && s !== this.ticks) { this.ticks = s; tick(s <= 5); } }
  }
  private sort(g: G2, v: View, r: R<'sort'>, t: number, look: number) {
    g.drawImage(backdrop('room', look, 0.62), 0, 0, W, H); const show = r.ans.length > 0, at0 = (v.until - begun(v)) / v.sec - LONG.reveal, u = show ? t - at0 : -1;
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `50px ${DISP}`; g.fillText(show ? 'And the answer is…' : r.skin === 'gifts' ? 'Which present is for whom?' : 'Which plug goes in which socket?', MID, show ? 178 : 158, 1700);
    r.slots.forEach((s, k) => {
      const w = 420, x = MID - 2 * (w + 20) + 10 + k * (w + 20), y = 210, seen = u > 0.4 + k * 0.45, ok = seen && r.team[k] === r.ans[k]; g.fillStyle = seen ? (ok ? '#2f9e62' : '#a8323c') : C.box; rr(g, x, y, w, 330, 30); g.fill();
      if (r.skin === 'gifts') { this.emoji(g, s.icon, x + 90, y + 72, 76); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `48px ${DISP}`; g.fillText(s.name, x + 156, y + 88, 240); } else { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `48px ${DISP}`; g.fillText(s.name, x + w / 2, y + 88, 380); }
      g.fillStyle = 'rgba(8,10,34,.45)'; rr(g, x + 26, y + 130, w - 52, 176, 22); g.fill(); if (seen) { this.emoji(g, r.items[r.ans[k]].icon, x + w / 2, y + 196, 90); g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(r.items[r.ans[k]].name, x + w / 2, y + 290, w - 60); } else { g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.4)'; g.font = `110px ${DISP}`; g.fillText('?', x + w / 2, y + 258); }
    });
    if (!show) this.fuse(g, r, t);
    if (show) { const n = r.team.filter((x, k) => x === r.ans[k]).length; if (u > 2.4) this.shout(g, n === 4 ? 'All four! Brilliant!' : `Together you got ${n} of 4`, MID, 700, 90, n === 4 ? C.good : C.gold); return; }
    r.items.forEach((q, k) => { const w = 300, x = MID - 2 * w + k * w; this.emoji(g, q.icon, x + w / 2, 610, 84); g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(q.name, x + w / 2, 694, w - 16); });
    const l = r.said; g.fillStyle = C.panel; rr(g, 60, 716, 1800, 214, 26); g.fill(); if (!l.length) { g.fillStyle = C.gold; g.font = `46px ${DISP}`; g.fillText('Every phone has different clues.', MID, 806); g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText('Read yours out loud!', MID, 868); return; }
    const cols = l.length > 3 ? 2 : 1, rows = Math.ceil(l.length / cols), rh = Math.min(62, 194 / rows); l.forEach((c, k) => { const x = 84 + Math.floor(k / rows) * 890, y = 726 + (k % rows) * rh + rh / 2; badge(g, v.players[c.who].icon, COL[c.who], x + 26, y + 3, Math.min(23, rh / 2 - 3)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 ${rh < 48 ? 28 : 32}px ${TEXT}`; g.fillText(c.text, x + 64, y + 11, (cols === 2 ? 880 : 1750) - 74); });
  }

  // ---------- 5: to the tree ----------
  private sleeper(g: G2, v: View, k: Nap, x: number, y: number, s: number, now: number) {
    const who = v.houses[v.house].sleeper; g.save(); g.translate(x, y); g.scale(s, s); g.drawImage(chair(who), -CHAIR_W / 2, -CHAIR_H); const breath = Math.sin(now / 700); g.translate(0, who === 'dog' ? -226 : -262); g.rotate(k === 'asleep' ? 0.26 + breath * 0.04 : k === 'stir' ? 0.1 + Math.sin(now / 70) * 0.05 : 0); g.drawImage(nod(who, k), -100, -186 + (k === 'asleep' ? breath * 4 : k === 'awake' ? -8 : 0), 200, 200); g.restore();
    if (k === 'asleep') { g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const u = (now / 2600 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = '#fff'; g.font = `${34 + u * 40}px ${DISP}`; g.fillText('z', x + 90 * s + u * 90, y - 440 * s - u * 130); } g.globalAlpha = 1; } else if (k === 'stir') this.shout(g, '?', x + 110 * s, y - 440 * s, 90, C.gold); else this.shout(g, '!', x + 110 * s, y - 440 * s, 110, C.bad);
  }
  private creep(g: G2, v: View, r: R<'creep'>, t: number, now: number, dt: number, look: number) {
    const s = stirring(r.seed, v.lvl, t, r.extra), loud = !!s && r.extra.some(e => e[0] === s[0]), k: Nap = !s ? 'asleep' : t < s[0] + GRACE[v.lvl] ? 'stir' : 'awake', who = v.houses[v.house].sleeper, tree = TREE[look], n = v.players.length; g.drawImage(backdrop('room', look, 0), 0, 0, W, H);
    if (s) { if (this.woke !== s[0]) { this.woke = s[0]; nap(who, 'stir'); } this.breath = now + 900; } else if (now > this.breath) { this.breath = now + 3400; nap(who, 'breath', r.mics > 0); }
    const put = Math.min(26, r.placed.reduce((a, x) => a + x, 0)); for (let i = 0; i < put; i++) { const row = i % 13, q = 62; g.drawImage(gift(i), tree.x - 230 + row * 36 + (i > 12 ? 18 : 0) - q / 2, tree.y - 26 + (i > 12 ? 44 : 0) + rnd(i) * 14 - q / 2, q, q * 1.1); }
    this.hearing(g, 230, 262, r, LOUD.creep, dt, r.din); this.sleeper(g, v, k, look === 1 ? 1620 : 1560, 916, 0.98, now); const fh = n > 5 ? 150 : 190;
    v.players.map((_, i) => i).forEach(i => {
      const x = this.near.get('x' + i), q = r.x[i] < (x || 0) - 0.3 ? (this.near.set('x' + i, 0), 0) : this.glide('x' + i, r.x[i], dt, 9), y0 = n > 1 ? 800 + (i * 126) / (n - 1) : 880, X = 300 + q * (tree.x - 90 - 300), Y = y0 + (tree.y + 70 + i * 6 - y0) * q * 0.62, walk = r.on[i], hit = r.frozen[i] > t; g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(X, Y - 2, fh * 0.27, fh * 0.07, 0, 0, 7); g.fill();
      const bob = walk ? Math.abs(Math.sin(now / 130 + i)) * 10 : 0; figure(g, v.players[i].icon, COL[i], hit ? 'sad' : 'idle', X + (walk ? Math.sin(now / 130 + i) * 4 : 0), Y - bob, fh, now, i, true); if (!hit) g.drawImage(gift(i), X + fh * 0.1, Y - fh * 0.42 - bob, fh * 0.34, fh * 0.37);
    });
    const done = r.placed.reduce((a, x) => a + x, 0); if (k === 'awake') { g.fillStyle = 'rgba(200,20,40,.16)'; g.fillRect(0, 0, W, FOOT); } if (k === 'stir') this.shout(g, loud ? 'Too loud! Stop!' : 'Shh… stop!', MID, 220, 104, C.gold); else if (k === 'awake') this.shout(g, "FREEZE! Don't move", MID, 220, 104, C.bad); else { g.fillStyle = C.panel; rr(g, MID - 250, 126, 500, 70, 35); g.fill(); g.textAlign = 'center'; g.fillStyle = done >= r.goal ? C.good : C.snow; g.font = `42px ${DISP}`; g.fillText(`${done} of ${r.goal} presents`, MID, 176); }
  }

  /** what the phones hear. at: how loud counts */
  private hearing(g: G2, x: number, y: number, r: { mics: number; room: number }, at: number, dt: number, din = 0) {
    if (!r.mics) return; const k = this.glide('room', Math.max(r.room, din), dt, 10), bad = r.room > at; g.fillStyle = C.panel; rr(g, x, y, 380, 76, 38); g.fill(); this.emoji(g, '👂', x + 44, y + 37, 42); g.fillStyle = '#2b386f'; rr(g, x + 82, y + 45, 270, 16, 8); g.fill(); g.fillStyle = bad ? C.bad : k > at * 0.6 ? C.gold : C.good; rr(g, x + 82, y + 45, Math.max(16, 270 * k), 16, 8); g.fill();
    g.textAlign = 'left'; g.fillStyle = bad ? C.bad : C.snow; g.font = `800 26px ${TEXT}`; g.fillText(bad ? 'Too loud!' : 'Your room is quiet', x + 82, y + 34, 270);
  }

  // ---------- 6: the child ----------
  private shush(g: G2, v: View, r: R<'shush'>, t: number, now: number, dt: number, look: number) {
    const h = v.houses[v.house], calm = this.glide('calm', r.calm, dt, 4), since = r.last ? t - r.last.t : 99, bad = since < 1.3 && (r.last!.k === 'wrong' || r.last!.k === 'late'), good = since < 1.4 && (r.last!.k === 'ok' || r.last!.k === 'shh'); g.drawImage(backdrop('bed', look, 0.1), 0, 0, W, H);
    const k: Kid = r.end === 'asleep' ? 'asleep' : r.end === 'cried' ? 'cry' : bad ? (calm < 25 ? 'cry' : 'upset') : good || calm > 72 ? 'drowsy' : calm > 38 ? 'awake' : 'upset', down = k === 'asleep', x = 960, y = 300, f = Math.floor(now / (k === 'cry' ? 160 : 420)) % 2; g.drawImage(bedBack(look), x - BED_W / 2, y); if (!down) g.drawImage(quilt(look, false), x - BED_W / 2, y);
    const sob = k === 'cry' ? Math.sin(now / 45) * 5 : 0, tilt = down ? 0.3 + Math.sin(now / 900) * 0.02 : k === 'drowsy' ? Math.sin(now / 1100) * 0.13 : k === 'upset' ? Math.sin(now / 380) * 0.05 : Math.sin(now / 800) * 0.04; g.save(); g.translate(x, y + (down ? 332 : 322) + sob); g.rotate(tilt); g.drawImage(kid(look, h.girl, k, f), -150, -270 + (k === 'awake' ? Math.sin(now / 300) * 3 : 0), 300, 300); g.restore(); if (down) g.drawImage(quilt(look, true), x - BED_W / 2, y);
    if (k === 'cry' || (k === 'upset' && calm < 30)) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (now / 700 + i / 3 + (d > 0 ? 0.15 : 0)) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#8fdcff'; g.beginPath(); g.ellipse(x + d * (56 + u * (k === 'cry' ? 90 : 14)), y + 226 + u * u * 150, 9, 13, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (good) for (let i = 0; i < 6; i++) { const u = clamp(since / 1.4 + i * 0.04); g.globalAlpha = 1 - u; this.emoji(g, '💛', x - 170 + i * 68, y + 100 - u * 190 - (i % 2) * 30, 44); } g.globalAlpha = 1; if (down) { g.fillStyle = '#fff'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const u = (now / 2600 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = `${36 + u * 40}px ${DISP}`; g.fillText('z', x + 170 + u * 90, y + 130 - u * 130); } g.globalAlpha = 1; }
    // how nearly asleep, from tears at the bottom to sleep at the top
    const mx = 420, my = 208, mh = 590; g.fillStyle = C.panel; rr(g, mx - 58, my - 88, 116, mh + 176, 40); g.fill(); this.emoji(g, '😴', mx, my - 40, 70); this.emoji(g, '😭', mx, my + mh + 42, 70); g.fillStyle = '#2b386f'; rr(g, mx - 24, my, 48, mh, 24); g.fill(); const lit = Math.max(48, (mh * calm) / 100); g.fillStyle = calm > 60 ? C.good : calm > 30 ? C.gold : C.bad; rr(g, mx - 24, my + mh - lit, 48, lit, 24); g.fill();
    if (r.end) { this.shout(g, r.end === 'asleep' ? `${h.child} is fast asleep!` : r.end === 'cried' ? `Oh no, ${h.child} is crying!` : `${h.child} is still awake`, 1180, 230, 96, r.end === 'asleep' ? C.good : C.bad, 1360); return; }
    if (!r.shh) this.hearing(g, 500, 126, r, LOUD.shush, dt); if (r.shh) { this.shout(g, 'SHHH! Everybody hold!', 1180, 214, 92, C.gold, 1360); g.fillStyle = '#2b386f'; rr(g, 820, 246, 720, 28, 14); g.fill(); g.fillStyle = C.good; rr(g, 820, 246, Math.max(28, 720 * clamp(r.hush / 1.5)), 28, 14); g.fill(); }
    else if (r.till) {
      const bx = 1360, by = 330, u = ease((t - r.from) / 0.25), left = clamp((r.till - t) / (r.till - r.from)); g.save(); g.translate(bx, by + 120); g.scale(u, u); g.fillStyle = '#fff'; rr(g, 0, -150, 500, 300, 50); g.fill(); g.beginPath(); g.moveTo(14, 20); g.lineTo(-90, 74); g.lineTo(30, 82); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `44px ${DISP}`; const hint = r.hint >= 0; wrap(g, r.says, 250, hint ? -92 : -34, 450, 52, hint ? 2 : 3); if (hint) this.emoji(g, WISHES[r.hint].icon, 250, 62, 84); g.restore();
      g.fillStyle = 'rgba(8,10,34,.6)'; rr(g, bx + 20, by + 286, 460, 24, 12); g.fill(); g.fillStyle = left < 0.3 ? C.bad : C.gold; rr(g, bx + 20, by + 286, Math.max(24, 460 * left), 24, 12); g.fill(); this.shout(g, 'Who has it?', bx + 250, by + 380, 56, C.gold, 460);
    }
  }

  // ---------- 7: the chimney ----------
  private climb(g: G2, v: View, r: R<'climb'>, t: number, now: number, dt: number, look: number) {
    const n = v.players.length, hs = r.h.map((h, i) => this.glide('h' + i, h, dt, 10)), avg = hs.reduce((a, x) => a + x, 0) / n, least = Math.min(...hs), px = this.glide('px', clamp(600 / (Math.max(...hs) - least + 3), 44, 74), dt, 3), cam = this.glide('cam', Math.min(TOP - 4, avg * 0.35 + least * 0.65), dt, 4), Y = (h: number) => 790 - (h - cam) * px, top = Y(TOP) - 6; g.fillStyle = '#140a10'; g.fillRect(0, 0, W, H);
    const sh = 720, off = (((cam * px) % sh) + sh) % sh; for (let y = off - sh; y < FOOT; y += sh) g.drawImage(shaft(), 240, y, 1440, sh); if (top > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); g.drawImage(backdrop('sky', look, 0), 0, 0, W, H); g.restore(); g.fillStyle = '#eef5ff'; rr(g, 200, top - 24, 1520, 44, 20); g.fill(); } if (cam < 4) { g.fillStyle = `rgba(255,150,50,${0.2 * (1 - cam / 4)})`; g.fillRect(240, 600, 1440, 348); }
    const X = (i: number) => (n > 1 ? 360 + (i * 1200) / (n - 1) : MID), fh = n > 5 ? 140 : 176; g.strokeStyle = C.gold; g.lineWidth = 6; v.players.forEach((_, i) => { if (i < n - 1) { const a = Y(hs[i]) - fh * 0.35, b = Y(hs[i + 1]) - fh * 0.35; g.beginPath(); g.moveTo(X(i), a); g.quadraticCurveTo((X(i) + X(i + 1)) / 2, Math.max(a, b) + 46, X(i + 1), b); g.stroke(); } g.beginPath(); g.moveTo(X(i), Math.max(0, top)); g.lineTo(X(i), Y(hs[i]) - fh * 0.5); g.stroke(); });
    v.players.forEach((p, i) => {
      const y = Y(hs[i]), home = r.h[i] >= TOP, slip = r.slip[i] > t; if (!home) { const s = brick(r.seed, i, r.i[i]); g.drawImage(knob(), X(i) + (s ? 30 : -30 - 92), y - fh * 0.86, 92, 47); }
      figure(g, p.icon, COL[i], home ? 'happy' : slip ? 'sad' : 'idle', X(i) + (slip ? Math.sin(now / 22) * 8 : 0), y - (home ? 8 : 0), fh, now, i, true);
    });
    if (r.up) this.shout(g, 'Everybody is up!', MID, 330, 130, C.good); else if (t < 4) this.shout(g, 'Tap the side with the brick!', MID, 200, 74, C.gold);
  }

  // ---------- between rounds ----------
  private intro(g: G2, v: View, now: number, t: number, dt: number) {
    g.drawImage(backdrop('sky', 0, 0.15), 0, 0, W, H); this.snow(g, dt); const x = -500 + t * 330, n = Math.min(4, v.players.length); for (let i = 0; i < n; i++) this.reindeer(g, x + 300 + i * 170, 330 + Math.sin(now / 210 - i) * 14, 200, now, i, i === n - 1); this.pull(g, x, 320 + Math.sin(now / 260) * 10, now, 340);
    const k = v.houses.length, a = ease(t / 0.6); g.globalAlpha = a; g.fillStyle = 'rgba(10,14,44,.8)'; rr(g, 160, 510, 1600, 470, 44); g.fill(); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `84px ${DISP}`; g.fillText(k > 1 ? `${k} houses to do tonight` : 'One house to do tonight', MID, 620); g.fillStyle = C.snow; g.font = `800 40px ${TEXT}`; g.fillText('One team. Up to three stars a round. And nobody must wake!', MID, 690, 1500);
    v.houses.forEach((h, i) => { const w = 480, X = MID + (i - (k - 1) / 2) * (w + 20); g.fillStyle = C.box; rr(g, X - w / 2, 740, w, 200, 28); g.fill(); g.drawImage(kid(h.look, h.girl, 'asleep'), X - w / 2 + 16, 752, 176, 176); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `48px ${DISP}`; g.fillText(h.child, X - 30, 820, 250); g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('In the armchair:', X - 30, 866, 260); g.fillText(h.sleeper === 'dog' ? 'the dog' : h.sleeper === 'gran' ? 'Gran' : 'Dad', X - 30, 904, 250); }); g.globalAlpha = 1;
  }
  private card(g: G2, v: View, t: number, now: number) {
    const inf = infoOf(v.now || 'fly', v.house), a = pop(t / 0.5), h = v.houses[v.house]; g.save(); g.translate(MID, 540); g.scale(0.9 + a * 0.1, 0.9 + a * 0.1); g.translate(-MID, -540);
    g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 36px ${TEXT}`; g.fillText(`${v.houses.length > 1 ? `House ${v.house + 1}: ${h.child}'s. ` : ''}Round ${(v.n % ROUNDS.length) + 1} of ${ROUNDS.length}`, MID, 96); this.shout(g, inf.name, MID, 214, 128, C.gold, 1700); g.fillStyle = C.snow; g.font = `800 44px ${TEXT}`; g.fillText(v.now === 'shush' ? `${h.child} has woken up. Don't let ${h.girl ? 'her' : 'him'} cry.` : v.now === 'creep' ? `${h.sleeper === 'dog' ? 'The dog' : h.sleeper === 'gran' ? 'Gran' : 'Dad'} is asleep in the armchair.${v.settings.mic !== 0 ? ' The phones can hear you, so whisper!' : ''}` : inf.what, MID, 296, 1700);
    inf.how.forEach(([e, s], i) => { const w = 540, x = MID + (i - 1) * (w + 30) - w / 2; g.fillStyle = C.panel; rr(g, x, 350, w, 390, 40); g.fill(); this.emoji(g, e, x + w / 2, 462, 130); g.fillStyle = C.snow; g.font = `46px ${DISP}`; g.textAlign = 'center'; wrap(g, s, x + w / 2, 606, w - 60, 56, 3); }); g.restore();
    const left = Math.max(0, Math.ceil((v.until - now) / v.sec)), n = v.players.length, w = Math.min(200, 1800 / n), all = v.players.some(p => !p.bot); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `46px ${DISP}`; g.fillText(all ? `Tap Ready on your phone. Starting in ${left}` : `Starting in ${left}`, MID, 822);
    v.players.forEach((p, i) => { const x = MID + (i - (n - 1) / 2) * w, ok = p.bot || v.ready.includes(i); g.globalAlpha = ok ? 1 : 0.55; badge(g, p.icon, COL[i], x, 926, 48, true); g.globalAlpha = 1; if (ok) { g.fillStyle = C.good; g.beginPath(); g.arc(x + 42, 958, 21, 0, 7); g.fill(); g.fillStyle = C.ink; g.font = `800 30px ${TEXT}`; g.fillText('✓', x + 42, 969); } g.fillStyle = C.snow; g.font = `800 28px ${TEXT}`; g.fillText(brief(g, p.name, w - 14), x, 1020, w - 14); });
  }
  private stars(g: G2, n: number, t: number, y: number, r: number) { for (let i = 0; i < 3; i++) { const x = MID + (i - 1) * r * 2.3, yy = y + (i === 1 ? -r * 0.25 : 0); fiveStar(g, x, yy, r, 'rgba(255,255,255,.14)'); const u = pop((t - 0.5 - i * 0.55) / 0.45); if (i < n && t > 0.5 + i * 0.55) { fiveStar(g, x, yy, r * u + 10, '#a8640e'); fiveStar(g, x, yy, r * u, C.gold); fiveStar(g, x - r * 0.04, yy - r * 0.06, r * u * 0.62, '#fff0b8'); } } }
  private done(g: G2, v: View, t: number, now: number) {
    const n = v.stars[v.stars.length - 1] || 0, inf = infoOf(v.now || 'fly', v.house); this.shout(g, n === 3 ? 'Perfect!' : n === 2 ? 'Good work!' : n === 1 ? 'Just about!' : 'Oh dear!', MID, 150, 120, n ? C.gold : C.bad); g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 40px ${TEXT}`; g.fillText(`${inf.name}: ${n} ${n === 1 ? 'star' : 'stars'} for the team`, MID, 216); this.stars(g, n, t, 390, 118);
    this.crew(g, v, t, now, 516, 1.9, v.players.map((p, i) => ({ i, grade: p.grade, big: `+${p.got} points`, small: `${p.pts} altogether`, mood: p.got >= 60 ? 'happy' : p.got >= 25 ? 'idle' : 'sad' })));
  }
  /** everyone on a stage, with what they scored */
  private crew(g: G2, v: View, t: number, now: number, y: number, from: number, l: { i: number; grade: string; big: string; small: string; mood: 'happy' | 'idle' | 'sad'; award?: string; of?: string }[]) {
    const n = l.length, w = Math.min(330, 1860 / n); l.forEach((q, k) => { const p = v.players[q.i], x = MID + (k - (n - 1) / 2) * w; g.fillStyle = C.panel; rr(g, x - w / 2 + 7, y, w - 14, H - y - 24, 28); g.fill(); stamp(g, q.grade, x, y + 322, Math.min(122, w * 0.58), t - lands(k, n, from), k, 'light'); figure(g, p.icon, COL[q.i], q.mood, x, y + 196, Math.min(186, w * 0.95), now, q.i, true); g.textAlign = 'center'; g.fillStyle = COL[q.i]; g.font = `800 34px ${TEXT}`; g.fillText(brief(g, p.name, w - 34), x, y + 238, w - 30); g.fillStyle = C.gold; g.font = `40px ${DISP}`; g.fillText(q.big, x, y + 446, w - 30); g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; if (q.award) { g.fillStyle = C.snow; g.font = `32px ${DISP}`; wrap(g, q.award, x, y + 486, w - 30, 34, 2); g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; wrap(g, q.of || '', x, y + 546, w - 34, 28, 2); } else g.fillText(q.small, x, y + 488, w - 30); });
    // the grades come down one after another, over everything
    l.forEach((q, k) => { const at = t - lands(k, n, from), x = MID + (k - (n - 1) / 2) * w; stamp(g, q.grade, x, y + 322, Math.min(122, w * 0.58), at, k, 'letter'); if (at > 0.14 && k >= this.slams) { this.slams = k + 1; if (at < 1) slam(q.grade); } });
  }
  private over(g: G2, v: View, t: number, now: number) {
    const sum = v.stars.reduce((a, x) => a + x, 0), most = v.stars.length * 3, l = v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 44px ${TEXT}`; g.fillText('Every present delivered. Santa says you are', MID, 96); this.shout(g, rank(sum, most), MID, 214, 130, C.gold, 1760);
    const w = Math.min(62, 1700 / most); for (let i = 0; i < most; i++) fiveStar(g, MID + (i - (most - 1) / 2) * w, 288, w * 0.44, i < sum && t > 0.4 + i * 0.05 ? C.gold : 'rgba(255,255,255,.16)'); g.fillStyle = C.snow; g.font = `46px ${DISP}`; g.fillText(`${sum} of ${most} stars together`, MID, 380);
    this.crew(g, v, t, now, 410, 1.6, l.map(i => { const p = v.players[i], a = AWARDS[p.award]; return { i, grade: p.overall, big: `${p.pts} points`, small: '', mood: 'happy' as const, award: a ? a.name : '', of: a ? a.of : '' }; }));
  }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658; this.shout(g, 'Ho Ho Hush!', 622, 168, 140, C.gold, 1140); g.font = `800 38px ${TEXT}`; g.fillStyle = C.snow; g.fillText('One team. One sleigh. Nobody must wake.', 622, 240, 1130);
    g.fillStyle = C.panel; rr(g, 48, 280, 1148, 750, 30); g.fill(); g.fillStyle = C.gold; g.font = `46px ${DISP}`; g.fillText("Santa's helpers", 622, 350); const n = v.players.length; if (!n) { g.fillStyle = C.dim; g.font = `800 36px ${TEXT}`; g.fillText('Join in with your phone. Two or more is best, up to eight.', 622, 640, 1060); }
    v.players.forEach((p, k) => { const x = 48 + 1148 / 8 + (k % 4) * (1148 / 4), y = 622 + (k >> 2) * 322; figure(g, p.icon, COL[k], 'idle', x, y - 6, 232, i.now, k, true); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(brief(g, p.name, 264), x, y + 32, 270); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText('computer', x, y + 60); } });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${n} of 8 players`, Q + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; }
