// Snap Crackers on the TV: players down each edge, the pictures in the middle as instant photos. Draws only from the view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { ICONS, T, span, worth, type PubPlayer, type View } from './engine';
import { Fx, lights } from '../champions/fx';
import { C, DISP, TEXT, PAPERS, card, cracker, wall } from './art';
import { SCENE, backdrop } from './scene';
import { sounds, tune, tick } from './sound';
import { ROUND, how, nameOf, poss, theme, icon, getPic, fetchPics, landAt, bangAt, lit } from './words';
import { colour } from './phone';

const MID = W / 2, MW = 1290, TOP = 158, LOW = 1044;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
/** columns, and how wide each picture is, by how many there are */
const GRID: Record<number, [number, number]> = { 1: [1, 1000], 4: [2, 460], 5: [3, 406], 6: [3, 406], 12: [4, 298] };

export class SnapTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; fx = new Fx(); ticked = '';
  /** on a phone with no TV: phones that show the pictures themselves only need the board in between */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k, st = v.step, x = MID - MW / 2, own = v.settings.pics === 'both'; if (me.busy && (own || k === 'pick')) return null;
    if (own && st && (k === 'play' || (k === 'show' && (st.kind === 'streak' || st.kind === 'frost')))) return null;
    return k === 'over' || k === 'ready' || k === 'round' ? [0, 60, W, 1000] : [x, 0, MW, H];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; if (v.step) fetchPics(v.step.pics.map(p => p.id).concat(v.load)); }
    this.scene(g, v, i); this.fx.draw(g, i.now, i.dt);
  }
  scene(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, now = i.now, wide = ph.k === 'lobby' || ph.k === 'over';
    g.drawImage(wide ? backdrop() : wall(), 0, 0, W, H); if (wide) this.glitter(g, now, i.dt); else if (ph.k !== 'play' && ph.k !== 'show') this.fx.snow(g, now, i.dt);
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    const t = now - ph.at; if (ph.k === 'over') { this.over(g, v, t); return; }
    if (ph.k === 'intro') { this.intro(g, v, t); return; }
    this.wings(g, v, now);
    if (ph.k === 'round') this.round(g, v, t); else if (ph.k === 'pick') this.pick(g, v, now, t); else if (ph.k === 'ready') this.ready(g, v, t);
    else { this.head(g, v, now, t); this.pictures(g, v, now, t); if (ph.k === 'show') this.bang(g, v, t); }
    // the last few seconds of a clock
    const st = v.step!, left = Math.ceil((v.until - now) / 1000), n = ph.k === 'pick' ? 3 : ph.k === 'play' ? (st.kind === 'final' ? 10 : 5) : 0;
    if (left > 0 && left <= n && this.ticked !== ph.at + '/' + left) { this.ticked = ph.at + '/' + left; tick(left); }
  }

  /** gold paper still coming down after the cracker in the picture */
  glitter(g: G2, now: number, dt: number) { for (const f of this.fx.flakes) { f.y += (34 + f.r * 22) * dt; f.x += Math.sin(now / 900 + f.w) * 24 * dt; if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; } g.fillStyle = f.w > 3.5 ? C.gold : '#e8a13a'; g.fillRect(f.x, f.y, f.r * 3.4, f.r * 3.4 * Math.abs(Math.sin(now / 260 + f.w * 3)) + 1); } }

  // ---------- the sides ----------
  wings(g: G2, v: View, now: number) {
    const half = Math.ceil(v.players.length / 2), st = v.step!, show = v.phase.k === 'show', landed = show && now - (v.phase as { at: number }).at > landAt(st.pics.length);
    [0, 1].forEach(n => {
      const x = n ? W - 300 : 16, s = v.sides[n], list = s ? v.players.filter(p => p.side === s.id) : v.players.slice(n ? half : 0, n ? undefined : half); let y = 16;
      if (s) {
        g.fillStyle = n ? C.B : C.A; rr(g, x, 16, 284, 178, 24); g.fill(); g.textAlign = 'center'; g.fillStyle = C.ink; fit(g, s.name, 256, 38, 24); g.fillText(s.name, x + 142, 62);
        g.font = `78px ${DISP}`; g.fillText(String(s.score - (show && !landed ? st.gotSide[s.id] || 0 : 0)), x + 142, 138);
        if (st.kind === 'streak') this.snap(g, x + 142 - 74, 168, s.run, C.ink); else if (landed) { g.font = `800 28px ${TEXT}`; g.fillText('+' + (st.gotSide[s.id] || 0), x + 142, 178); }
        lights(g, x + 8, 194, 268, now, landed && st.full.includes(s.id)); y = 226;
      }
      const rh = Math.min(132, (H - 16 - y) / Math.max(1, list.length)); list.forEach((p, k) => this.person(g, v, p, x, y + k * rh, rh - 10, landed));
    });
  }
  snap(g: G2, x: number, y: number, run: number, off: string) { const n = lit(run); 'SNAP'.split('').forEach((l, i) => { const on = i < n; g.fillStyle = on ? C.red : off; g.globalAlpha *= on ? 1 : 0.22; rr(g, x + i * 38, y - 15, 33, 33, 8); g.fill(); g.globalAlpha /= on ? 1 : 0.22; g.fillStyle = on ? '#fff' : C.cream; g.font = `21px ${DISP}`; g.textAlign = 'center'; g.fillText(l, x + i * 38 + 16, y + 9); }); }
  person(g: G2, v: View, p: PubPlayer, x: number, y: number, h: number, landed: boolean) {
    const st = v.step!, ph = v.phase, c = colour(v, p), turn = st.kind === 'board' && (st.control === p.rid || (ph.k === 'pick' && st.picker === p.rid)), m = y + h / 2, R = Math.min(36, h / 2 - 6), show = ph.k === 'show', got = show ? st.got[p.rid] || 0 : 0;
    g.globalAlpha = p.online ? 1 : 0.5; g.fillStyle = turn ? C.cream : C.panel; rr(g, x, y, 284, h, 20); g.fill(); badge(g, p, c, x + 12 + R, m, R);
    const tx = x + 24 + R * 2, tw = 284 - (tx - x) - 12, ink = turn ? C.ink : C.cream; g.textAlign = 'left'; g.fillStyle = ink; g.font = `800 26px ${TEXT}`; g.fillText(p.name, tx, m - 10, tw);
    g.font = `28px ${DISP}`; const pts = String(p.pts - (landed ? 0 : got)); g.fillText(pts, tx, m + 26); const px = tx + g.measureText(pts).width + 12;
    if (!p.online) { g.font = `800 20px ${TEXT}`; g.fillText('Away', px, m + 25); }
    else if (landed && got) { g.fillStyle = C.gold; g.font = `800 22px ${TEXT}`; const w = g.measureText('+' + got).width + 20; rr(g, px, m + 2, w, 30, 15); g.fill(); g.fillStyle = C.ink; g.textAlign = 'left'; g.fillText('+' + got, px + 10, m + 25); }
    else if (ph.k === 'play' || show) {
      const n = st.count[p.rid] || 0, of = st.pics.length;
      if (st.kind === 'streak' && v.solo) { g.save(); g.translate(px - 2, m + 16); g.scale(0.66, 0.66); this.snap(g, 0, 0, p.run, turn ? C.ink : '#000'); g.restore(); if (n) { g.fillStyle = C.mint; g.font = `800 28px ${TEXT}`; g.textAlign = 'right'; g.fillText('✓', x + 274, m - 8); } }
      else if (of === 1) { if (n) { g.fillStyle = C.mint; g.font = `800 32px ${TEXT}`; g.fillText('✓', px, m + 27); } }
      else if (of < 7) for (let i = 0; i < of; i++) { g.fillStyle = i < n ? (turn ? C.red : C.gold) : turn ? '#cfc6ae' : C.dark; rr(g, px + i * 18, m + 6, 14, 20, 3); g.fill(); }
      else { g.fillStyle = turn ? C.red : C.gold; g.font = `800 24px ${TEXT}`; g.fillText(`${n} of ${of}`, px, m + 25); }
      if (ph.k === 'play' && st.done.includes(p.rid) && of > 1) { g.textAlign = 'right'; g.fillStyle = C.mint; g.font = `800 28px ${TEXT}`; g.fillText('✓', x + 274, m - 8); }
    }
    g.globalAlpha = 1;
  }

  // ---------- the pictures ----------
  head(g: G2, v: View, now: number, t: number) {
    const st = v.step!, show = v.phase.k === 'show', n = st.pics.length, long = span(v, st); let big = ROUND[st.kind].go, sub = '';
    if (st.kind === 'warm') sub = n > 4 ? 'Five this time' : 'Type what you see on your phone';
    if (st.kind === 'streak') sub = `Picture ${st.part + 1} of ${st.parts}`;
    if (st.kind === 'board') { big = theme(st.theme); sub = show ? '' : `${poss(nameOf(v, st.control))} pictures. Everyone else, grab what they miss!`; }
    if (st.kind === 'frost') sub = show ? `Picture ${st.part + 1} of ${st.parts}` : `Worth ${worth(t, long)} right now`;
    if (st.kind === 'final') sub = v.solo ? '8 for 200 more, 10 for 400, all 12 for 1000' : 'First side to name it keeps it';
    if (show) {
      const every = v.solo ? Math.max(...v.players.map(p => st.count[p.rid] || 0)) : 0, none = st.pics.filter(p => !(p.by || []).length).length, stolen = Object.keys(st.stole).length;
      big = n === 1 ? (none ? 'Nobody got it!' : 'It was…') : 'Time to look'; if (n === 1 && t > 300) big = none ? 'Nobody got it!' : `${st.pics[0].by!.length} got it`;
      if (t > landAt(n) && n > 1) { big = st.full.length ? 'Full set!' : st.kind === 'board' ? `${poss(nameOf(v, st.control))} board` : v.solo ? `${every} is the best score` : 'All counted'; sub = st.kind === 'board' ? (stolen ? `${stolen} taken by the others` : none ? 'And nobody took the rest' : 'All six named') : none ? `${none} that nobody got` : 'Every one was named by somebody'; }
    }
    g.textAlign = 'center'; g.fillStyle = C.cream; const s = fit(g, big, MW - 60, 62, 36); g.fillText(big, MID, 52 + s * 0.2); g.fillStyle = C.gold; g.font = `800 30px ${TEXT}`; g.fillText(sub, MID, 108, MW - 40);
    if (show) return;
    // the clock is a candy cane being eaten
    const f = Math.max(0, 1 - t / long), x = MID - 470, w = 860; g.fillStyle = C.dark; rr(g, x, 122, w, 24, 12); g.fill();
    if (f > 0.01) { g.save(); rr(g, x, 122, Math.max(24, w * f), 24, 12); g.clip(); g.fillStyle = C.cream; g.fillRect(x, 122, w, 24); g.fillStyle = C.red; for (let k = -1; k < w / 34 + 1; k++) { g.beginPath(); g.moveTo(x + k * 34, 146); g.lineTo(x + k * 34 + 17, 146); g.lineTo(x + k * 34 + 34, 122); g.lineTo(x + k * 34 + 17, 122); g.fill(); } g.restore(); }
    const left = Math.max(0, Math.ceil((v.until - now) / 1000)); g.fillStyle = left < 6 ? '#ffb1a6' : C.cream; g.font = `44px ${DISP}`; g.textAlign = 'left'; g.fillText(String(left), x + w + 20, 150);
  }
  /** where the nth of these photos goes: the middle of the card, and its slight tilt */
  spot(n: number, i: number) {
    const [cols, w] = GRID[n] || GRID[6], k = card(w), rows = Math.ceil(n / cols), row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), gx = (MW - cols * k.w) / (cols + 1), gy = Math.min(26, (LOW - TOP - rows * k.h) / (rows + 1)), high = rows * k.h + (rows - 1) * gy;
    return { w, k, x: MID + (i - row * cols - (inRow - 1) / 2) * (k.w + Math.min(gx, 34)), y: TOP + (LOW - TOP - high) / 2 + k.h / 2 + row * (k.h + gy), tilt: n === 1 ? -0.008 : (((i * 7) % 5) - 2) * 0.006 };
  }
  pictures(g: G2, v: View, now: number, t: number) {
    const st = v.step!, n = st.pics.length, show = v.phase.k === 'show', long = span(v, st);
    st.pics.forEach((p, i) => {
      const { w, k, x, y, tilt } = this.spot(n, i), h = w * 0.75, a = show ? 1 : ease((t - i * 70) / 320); if (a <= 0) return;
      const said = show && t > i * T.each + (n === 1 ? 250 : 200), pop = said ? 1 + 0.05 * Math.max(0, 1 - (t - i * T.each - 200) / 260) : 1, side = p.side ? v.sides.findIndex(s => s.id === p.side) : -1, by = p.by || [];
      g.save(); g.translate(x, y + (1 - a) * 60); g.rotate(tilt + (1 - a) * 0.12); g.scale(pop, pop); g.globalAlpha = a;
      const L = -k.w / 2, U = -k.h / 2; g.fillStyle = 'rgba(0,16,18,.4)'; g.fillRect(L + 6, U + 9, k.w, k.h); g.fillStyle = side >= 0 ? (side ? C.B : C.A) : C.cream; g.fillRect(L, U, k.w, k.h);
      const im = getPic(p.id), ready = im.complete && im.naturalWidth > 0;
      if (!ready) { g.fillStyle = C.slot; g.fillRect(-w / 2, U + k.b, w, h); } else if (st.kind === 'frost' && !show) this.ice(g, im, -w / 2, U + k.b, w, h, t / (long * 0.85)); else g.drawImage(im, -w / 2, U + k.b, w, h);
      const fy = U + k.b + h + k.foot / 2, R = Math.max(17, Math.min(34, k.foot * 0.36));
      if (n > 1) { g.fillStyle = C.red; g.beginPath(); g.arc(L + R * 0.75, U + R * 0.75, R, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `${R * 1.05}px ${DISP}`; g.fillText(String(i + 1), L + R * 0.75, U + R * 1.12); }
      if (said) {
        g.fillStyle = C.ink; g.textAlign = 'center'; const s = fit(g, p.ans!, w - 12, k.foot * 0.62, 16); g.fillText(p.ans!, 0, fy + s * 0.34);
        const r = n === 1 ? 40 : n > 6 ? 20 : 25; by.forEach((id, z) => { const q = v.players.find(o => o.rid === id)!; badge(g, q, colour(v, q), w / 2 - r - 6 - z * r * 1.75, U + k.b + h - r - 6, r); });
        if (!by.length) this.stamp(g, 'Nobody!', 0, U + k.b + h / 2, w); else if (st.stole[i]) this.stamp(g, 'Taken!', 0, U + k.b + h / 2, w);
      } else if (side >= 0) { g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `${k.foot * 0.6}px ${DISP}`; g.fillText(v.sides[side].name, 0, fy + k.foot * 0.2); }
      g.restore();
      if (said) this.fx.once(st.round + '/' + st.part + '/' + i + (v.phase as { at: number }).at, () => { if (by.length) this.fx.burst(x, y, n === 1 ? 20 : 7, 0.8); });
    });
  }
  stamp(g: G2, text: string, x: number, y: number, w: number) { g.save(); g.translate(x, y); g.rotate(-0.16); g.font = `${w * 0.13}px ${DISP}`; const tw = g.measureText(text).width + w * 0.1; g.fillStyle = C.red; rr(g, -tw / 2, -w * 0.1, tw, w * 0.18, w * 0.03); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 0, w * 0.035); g.restore(); }
  /** the picture seen through ice: a few big smears at first, sharper as f goes from 0 to 1 */
  small = document.createElement('canvas'); mid = document.createElement('canvas'); rime: HTMLCanvasElement | null = null; iced = '';
  ice(g: G2, im: HTMLImageElement, x: number, y: number, w: number, h: number, f: number) {
    f = Math.min(1, f); if (f >= 1) { g.drawImage(im, x, y, w, h); return; }
    const c = Math.max(6, Math.round(6 * Math.pow(60, Math.floor(f * 60) / 60))), key = im.src + c;
    if (this.iced !== key) { this.iced = key; const m = this.mid, s = this.small; let from: CanvasImageSource = im; if (c < 200) { m.width = Math.max(c, 100); m.height = m.width * 0.75; m.getContext('2d')!.drawImage(im, 0, 0, m.width, m.height); from = m; if (c < 34) { const m2 = document.createElement('canvas'); m2.width = 34; m2.height = 26; m2.getContext('2d')!.drawImage(m, 0, 0, 34, 26); from = m2; } } s.width = c; s.height = Math.max(4, Math.round(c * 0.75)); s.getContext('2d')!.drawImage(from, 0, 0, s.width, s.height); }
    g.imageSmoothingEnabled = true; g.drawImage(this.small, x, y, w, h);
    if (!this.rime) { const r = (this.rime = document.createElement('canvas')); r.width = 520; r.height = 390; const q = r.getContext('2d')!, e = q.createRadialGradient(260, 195, 90, 260, 195, 330); e.addColorStop(0, 'rgba(225,246,255,.25)'); e.addColorStop(1, 'rgba(240,251,255,.97)'); q.fillStyle = e; q.fillRect(0, 0, 520, 390); q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 1.4; for (let i = 0; i < 64; i++) { const a = Math.random() * 6.3, d = 230 + Math.random() * 110; this.fern(q, 260 + Math.cos(a) * d, 195 + Math.sin(a) * d * 0.75, a + Math.PI + (Math.random() - 0.5), 34 + Math.random() * 46, 3); } }
    const was = g.globalAlpha; g.globalAlpha = was * Math.pow(1 - f, 0.8) * 0.95; g.drawImage(this.rime, x, y, w, h); g.globalAlpha = was;
  }
  fern(g: G2, x: number, y: number, a: number, l: number, n: number) { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (n) for (const k of [0.35, 0.65, 0.95]) for (const s of [-1, 1]) this.fern(g, x + (X - x) * k, y + (Y - y) * k, a + s * 1.05, l * 0.34, n - 2 < 0 ? 0 : n - 2); }
  /** somebody has a full set: the giant cracker */
  bang(g: G2, v: View, t: number) {
    const st = v.step!, ph = v.phase as { at: number }, at = bangAt(st.pics.length); if (!st.full.length || t < at - 1500) return; const q = t - at;
    if (q > T.bang * 0.95) return; const come = ease((q + 1500) / 500), pull = q < 0 ? 0.03 + 0.03 * Math.sin(q / 28) + 0.05 * Math.max(0, (q + 900) / 900) : 0.12 + ease(q / 500) * 0.8, y = 610 + (1 - come) * 700;
    g.fillStyle = `rgba(4,30,33,${0.6 * come})`; g.fillRect(0, 0, W, H);
    if (q > 0) { const b = g.createRadialGradient(MID, y, 10, MID, y, 620); b.addColorStop(0, 'rgba(255,248,214,.95)'); b.addColorStop(0.3, 'rgba(255,207,90,.55)'); b.addColorStop(1, 'rgba(255,207,90,0)'); g.globalAlpha = Math.max(0, 1 - q / 2200); g.fillStyle = b; g.fillRect(MID - 620, y - 620, 1240, 1240); g.globalAlpha = 1; }
    cracker(g, MID, y, 1180, 270, PAPERS[st.part % PAPERS.length], pull, -0.05);
    const names = st.full.map(x => nameOf(v, x)).join(' and '), who = st.kind === 'streak' ? `SNAP! ${names}` : st.kind === 'final' && !v.solo ? `${names} got the most!` : `Full set! ${names}`, plus = st.kind === 'board' ? 200 : st.kind === 'final' ? (v.solo ? 1000 : 500) : 100;
    g.textAlign = 'center'; g.fillStyle = C.cream; g.strokeStyle = C.dark; g.lineJoin = 'round'; g.lineWidth = 18; const s = fit(g, who, 1500, 110, 50); g.strokeText(who, MID, 330 - (1 - come) * 300 + s * 0.2); g.fillText(who, MID, 330 - (1 - come) * 300 + s * 0.2); if (q > 150) { const z = ease((q - 150) / 300); g.fillStyle = C.red; g.strokeStyle = C.cream; g.lineWidth = 22; g.font = `${170 * z + 1}px ${DISP}`; g.strokeText('+' + plus, MID, y + 50); g.fillText('+' + plus, MID, y + 50); }
    if (q > 0) this.fx.once('bang' + ph.at, () => { this.fx.flash = 1; this.fx.burst(MID, y, 90, 1.9); });
  }

  // ---------- between the pictures ----------
  intro(g: G2, v: View, t: number) {
    const a = ease(t / 500), pop = t > 1400; g.textAlign = 'center'; cracker(g, MID, 470, 1240, 280, PAPERS[0], pop ? 0.1 + ease((t - 1400) / 500) * 0.9 : 0.02 + 0.02 * Math.sin(t / 30), -0.05);
    if (pop) { this.fx.once('intro', () => { this.fx.flash = 1; this.fx.burst(MID, 470, 90, 1.9); }); const z = ease((t - 1400) / 350); g.fillStyle = C.cream; g.font = `${Math.round(150 * z) + 1}px ${DISP}`; g.fillText('Snap', MID, 440); g.fillText('Crackers', MID, 590); }
    g.globalAlpha = a; g.fillStyle = C.cream; g.font = `64px ${DISP}`; g.fillText(v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, MID, 840); g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText(v.solo ? 'See it, name it, on your phone' : 'If one of you knows it, your side scores. Your own points count too.', MID, 910);
    v.players.forEach((p, i) => badge(g, p, colour(v, p), MID + (i - (v.players.length - 1) / 2) * 110, 1000, 44)); g.globalAlpha = 1;
  }
  round(g: G2, v: View, t: number) {
    const st = v.step!, a = ease(t / 450), r = ROUND[st.kind]; g.textAlign = 'center'; g.globalAlpha = a; g.fillStyle = C.gold; g.font = `800 42px ${TEXT}`; g.fillText(`Round ${st.round + 1} of ${st.rounds}`, MID, 250);
    cracker(g, MID, 460 + (1 - a) * 60, 1240, 250, PAPERS[st.round % PAPERS.length], 0, 0); g.fillStyle = C.cream; rr(g, MID - 520, 390 + (1 - a) * 60, 1040, 140, 26); g.fill(); g.fillStyle = C.ink; const s = fit(g, r.name, 980, 92, 40); g.fillText(r.name, MID, 460 + s * 0.34 + (1 - a) * 60);
    g.fillStyle = C.cream; g.font = `800 44px ${TEXT}`; wrap(g, how(v), MID, 700, 1120, 60, 4); g.globalAlpha = 1;
  }
  pick(g: G2, v: View, now: number, t: number) {
    const st = v.step!, who = nameOf(v, st.picker); g.textAlign = 'center'; g.fillStyle = C.cream; const s = fit(g, `${who}, pick a cracker`, MW - 40, 76, 40); g.fillText(`${who}, pick a cracker`, MID, 110 + s * 0.2); g.fillStyle = C.gold; g.font = `800 34px ${TEXT}`; g.fillText(v.solo ? 'Choose on your phone. What do you know best?' : `Choose on your phone for ${nameOf(v, st.control)}`, MID, 180);
    st.offers.forEach((o, i) => {
      const a = ease((t - i * 120) / 400), x = MID + (i % 2 ? 325 : -325), y = 400 + Math.floor(i / 2) * 320 + Math.sin(now / 500 + i * 1.7) * 7 + (1 - a) * 90; g.globalAlpha = a; cracker(g, x, y, 620, 190, PAPERS[i % 4]);
      g.fillStyle = C.cream; rr(g, x - 165, y - 74, 330, 148, 18); g.fill(); emoji(g, icon(o), x, y - 28, 62); g.fillStyle = C.ink; g.textAlign = 'center'; const z = fit(g, theme(o), 306, 38, 20); g.fillText(theme(o), x, y + 40 + z * 0.3); g.globalAlpha = 1;
    });
    const left = Math.max(0, Math.ceil((v.until - now) / 1000)); if (left < 60) { g.fillStyle = left < 4 ? '#ffb1a6' : C.gold; g.font = `80px ${DISP}`; g.fillText(String(left), MID, 1000); }
  }
  ready(g: G2, v: View, t: number) {
    const st = v.step!, p = ease((t - 350) / 500); g.textAlign = 'center'; cracker(g, MID, 440, 1100, 250, PAPERS[st.part % 4], p * 0.95, -0.04); if (t > 350) this.fx.once('ready' + (v.phase as { at: number }).at, () => this.fx.burst(MID, 440, 40, 1.3));
    if (p > 0) { emoji(g, icon(st.theme), MID, 400, 150 * p + 1); g.fillStyle = C.cream; g.textAlign = 'center'; g.globalAlpha = p; fit(g, theme(st.theme), MW - 40, 110, 50); g.fillText(theme(st.theme), MID, 760); g.fillStyle = C.gold; g.font = `800 40px ${TEXT}`; g.fillText(`Six pictures for ${nameOf(v, st.control)}. Everyone else can take the ones they miss.`, MID, 840, MW); g.globalAlpha = 1; }
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, mid = P + PW / 2, m = v.settings.teams; g.textAlign = 'center';
    g.fillStyle = C.gold; g.font = `124px ${DISP}`; g.fillText('Snap Crackers', 622, 170, 1130); g.font = `800 38px ${TEXT}`; g.fillStyle = C.cream; g.fillText('Name the pictures. Pull the cracker.', 622, 246, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2);
    else {
      v.sides.forEach((s, n) => this.list(g, v, s.name, n ? C.B : C.A, v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side);
      if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.cream; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1016, 1140); }
    }
    g.fillStyle = C.panel; rr(g, P, 24, PW, 1032, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `90px ${DISP}`; g.fillText(i.code, P + 318, 204, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 256, 316); g.fillText(`${v.players.length} of 8 players`, P + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', mid, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = C.panel; rr(g, x, 310, w, 650, 26); g.fill(); g.fillStyle = c; rr(g, x, 310, w, 96, 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `46px ${DISP}`; g.fillText(head, x + w / 2, 374, w - 40);
    if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 500); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 426 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - 230); if (p.bot) { g.fillStyle = C.dim; g.font = `700 22px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, t: number) {
    const l = v.players.slice().sort((a, b) => b.pts - a.pts), best = l[0].pts, stars = l.filter(p => p.pts === best).map(p => p.name).join(' and '), tell = t > 2600, at = (v.phase as { at: number }).at;
    if (tell) { for (let k = 0; k < 16; k++) if (t > 2600 + k * 620) this.fx.once('fw' + at + '/' + k, () => this.fx.firework(180 + Math.random() * (W - 360), 120 + Math.random() * 330)); this.fx.once('end' + at, () => { this.fx.flash = 1; this.fx.burst(MID, 180, 80, 1.8); }); }
    const top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); g.textAlign = 'center';
    if (!tell) cracker(g, MID, 180, 760, 170, PAPERS[0], 0.03 + 0.03 * Math.sin(t / 28), -0.04);
    else { const head = v.solo ? `${stars} ${/ and /.test(stars) ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.fillStyle = v.solo || win.length > 1 ? C.gold : win[0].id === 'B' ? C.B : C.A; fit(g, head, 1500, 130, 60); g.fillText(head, MID, 180, 1700);
      g.fillStyle = C.cream; g.font = `800 38px ${TEXT}`; g.fillText(v.solo ? 'A cracking result' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Star player: ${stars}!`, MID, 246, 1700); }
    const w = 1240, x = MID - w / 2, rh = Math.min(92, 600 / l.length), f = ease((t - 400) / 2200);
    l.forEach((p, k) => {
      const m = 300 + rh * k + rh / 2, R = Math.min(36, rh / 2 - 4), c = colour(v, p), bw = 600; badge(g, p, c, x + 40, m, R); g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `800 34px ${TEXT}`; g.fillText(p.name, x + 92, m + 12, 330);
      g.fillStyle = C.slot; rr(g, x + 440, m - 24, bw, 48, 12); g.fill(); g.fillStyle = c; const one = (p.pts / Math.max(1, best)) * bw * f; if (one > 24) { rr(g, x + 440, m - 24, one, 48, 12); g.fill(); } g.fillStyle = C.cream; g.font = `42px ${DISP}`; g.fillText(String(Math.round(p.pts * f)), x + 440 + bw + 24, m + 15);
      if (p.pts === best && tell) emoji(g, '🏆', x + w - 10, m, 54);
    });
  }
}

/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
function emoji(g: G2, e: string, x: number, y: number, s: number) { const f = g.font, a = g.textAlign, c = g.fillStyle; g.fillStyle = '#000'; g.font = `${s}px sans-serif`; g.textAlign = 'center'; g.fillText(e, x, y + s * 0.36); g.font = f; g.textAlign = a; g.fillStyle = c; }
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number) { g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.fill(); emoji(g, ICONS[p.icon], x, y, r * 1.15); }
