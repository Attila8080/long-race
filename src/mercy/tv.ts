// The TV: the range, everybody's aim, who has what, and the screens between worlds.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { badge, act as figure } from '../party/cast';
import { once } from '../party/brush';
import { dots, put } from '../party/light';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { GUNS, POWERS, SIDES, T, here, sides, teams, times, together, type PubPlayer, type Tally, type View } from './engine';
import { world } from './worlds';
import { C, DISP, Range, SCENE, TEXT, backdrop, hue, pic, ready, text, thing } from './scene';
import { clicks, sounds, tune } from './sound';

const MID = W / 2, ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
export const rate = (t: Tally) => (t.shots ? Math.round((100 * t.hits) / t.shots) : 0);
/** a prize for everybody, the most telling first */
export function prizes(v: View): Record<string, string> {
  const out: Record<string, string> = {}, l = v.players.filter(p => p.sum.shots), give = (t: string, f: (p: PubPlayer) => number, min = 1) => { const q = l.filter(p => !out[p.rid] && f(p) >= min).sort((a, b) => f(b) - f(a))[0]; if (q) out[q.rid] = t; };
  give('Eagle eye', p => rate(p.sum), 60); give('Bullseye champion', p => p.sum.bulls, 3); give('Longest run', p => p.sum.best, 6); give('Most knocked down', p => p.sum.kills); give('Busiest finger', p => p.sum.shots); give('No friend of robins', p => p.sum.robins); l.forEach(p => { if (!out[p.rid]) out[p.rid] = 'Brave shot'; }); return out;
}

export class MercyTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; range = new Range(); cards = new Map<string, HTMLCanvasElement>();
  frame(_v: View, me: Watcher): Rect | null { return me.busy ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before); this.before = v; } clicks(v, i.now);
    if (g.canvas.width < 80) return; // a phone whose player is busy: only the sounds are wanted
    const ph = v.phase; if (ph.k === 'lobby') { this.lobby(g, v, i); return; } const t = i.now - ph.at;
    if (ph.k === 'play') { this.range.hear(v, i.now, r => this.slot(v, r)); this.range.draw(g, v, i.now); this.range.aims(g, v, i.dt, (p, x, y) => badge(g, p.icon, hue(v, p), x + 44, y + 40, 17)); this.top(g, v, i.now, t); this.bottom(g, v, i.now); if (t < 900) text(g, 'Fire!', MID, 560, 190, C.gold); if (v.beaten) text(g, 'The giant is beaten!', MID, 520, 150, C.gold); }
    else if (ph.k === 'intro') this.intro(g, v, t, i.now); else this.table(g, v, t, i.now);
  }
  /** where across the bottom somebody's card is */
  slot(v: View, rid: string) { const l = this.row(v), n = Math.max(0, l.findIndex(p => p.rid === rid)), w = this.wide(l.length); return (l.length > 5 ? 846 : MID) + (n - (l.length - 1) / 2) * w; }
  /** a full row leaves room for the Settings button */
  wide(n: number) { return Math.min(300, 1660 / n); }
  row(v: View) { return teams(v) ? v.players.slice().sort((a, b) => a.side - b.side) : v.players; }

  // ---------- while shooting ----------
  bottom(g: G2, v: View, now: number) {
    const l = this.row(v), w = this.wide(l.length), best = Math.max(...l.map(p => p.pts), 1);
    for (const p of l) {
      const x = this.slot(v, p.rid), n = times(p.streak), lead = !teams(v) && !together(v) && p.pts === best, key = [p.rid, p.name, p.icon, p.pts, n, lead, p.online, Math.round(w), hue(v, p), dots(1920)].join(), k = dots(1920) / 1920; if (!this.cards.has(key) && this.cards.size > 40) this.cards.delete(this.cards.keys().next().value!);
      const c = once(this.cards, key, w * k, 104 * k, q => { q.scale(k, k); q.globalAlpha = p.online ? 1 : 0.45; q.fillStyle = C.panel; rr(q, 5, 8, w - 10, 90, 20); q.fill(); q.lineWidth = 4; q.strokeStyle = lead ? C.gold : hue(v, p); q.stroke(); badge(q, p.icon, hue(v, p), 52, 58, 33); q.textAlign = 'left'; q.fillStyle = C.snow; q.font = `800 25px ${TEXT}`; q.fillText(p.name, 96, 42, w - 116); text(q, String(p.pts), 96, 86, 46, lead ? C.gold : C.snow, 'left', DISP, w - 170, 0.1); if (n > 1) text(q, '×' + n, w - 18, 86, 38, ['', '', '#8fe3ff', '#7df0a0', '#ffd24a', '#ff8a5a'][n], 'right', DISP, 70, 0.1); });
      g.drawImage(c, Math.round(x - w / 2), 974, w, 104); if (p.power && p.until > now) { const q = POWERS[p.power]; g.fillStyle = C.gold; rr(g, x - w / 2 + 14, 942, w - 28, 34, 17); g.fill(); g.fillStyle = C.ink; g.font = `800 22px ${TEXT}`; g.textAlign = 'center'; g.fillText(`${q.icon} ${q.name}`, x, 967, w - 44); }
    }
  }
  top(g: G2, v: View, now: number, t: number) {
    const left = Math.max(0, Math.ceil((v.until - now) / 1000)), w = here(v), low = left <= 10; g.fillStyle = C.panel; rr(g, MID - 95, 14, 190, 84, 42); g.fill(); text(g, String(left), MID, 80, low ? 74 + (now % 1000 < 300 ? 8 : 0) : 66, low ? C.red : C.snow, 'center', DISP, 170, 0.1);
    text(g, w.name, 40, 66, 46, C.snow, 'left', DISP, 560); if (teams(v)) { const s = sides(v); [0, 1].forEach(k => { const x = MID + (k ? 1 : -1) * 270; g.fillStyle = k ? '#1f7a44' : '#a32834'; rr(g, x - 155, 16, 310, 78, 24); g.fill(); g.fillStyle = C.snow; g.font = `800 26px ${TEXT}`; g.textAlign = k ? 'right' : 'left'; g.fillText(SIDES[k], x + (k ? 138 : -138), 64, 100); text(g, String(s[k]), x + (k ? -138 : 138), 74, 54, s[k] >= s[1 - k] ? C.gold : C.snow, k ? 'left' : 'right', DISP, 170, 0.1); }); }
    if (together(v)) { for (let k = 0; k < v.most; k++) this.heart(g, 1870 - k * 62, 54, k < v.hearts); const x = MID + 130, q = Math.min(1, v.got / Math.max(1, v.goal)), wide = 1870 - v.most * 62 - x + 10; g.fillStyle = C.panel; rr(g, x, 34, wide, 40, 20); g.fill(); g.fillStyle = q >= 1 ? C.good : C.gold; if (q > 0.04) { rr(g, x + 5, 39, (wide - 10) * q, 30, 15); g.fill(); } g.fillStyle = q > 0.45 ? C.ink : C.snow; g.font = `800 24px ${TEXT}`; g.textAlign = 'center'; g.fillText(q >= 1 ? 'Target reached!' : `${v.got} of ${v.goal}`, x + wide / 2, 63, wide - 20); }
    if (t < 4500 && t > 900) text(g, w.line, MID, 180, 50, C.gold);
  }
  heart(g: G2, x: number, y: number, on: boolean) { g.save(); g.translate(x, y); g.fillStyle = on ? '#ff4a5e' : 'rgba(255,255,255,.18)'; g.strokeStyle = 'rgba(10,12,34,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 24); g.bezierCurveTo(-40, -4, -24, -32, 0, -12); g.bezierCurveTo(24, -32, 40, -4, 0, 24); g.stroke(); g.fill(); g.restore(); }

  // ---------- between worlds ----------
  intro(g: G2, v: View, t: number, now: number) {
    const w = here(v), a = ease(t / 500); ready(w.id); g.drawImage(backdrop(w.id), 0, 0, W, H); const left = (T.intro - t) / T.sec;
    text(g, v.tour.length > 1 ? `World ${v.stop + 1} of ${v.tour.length}` : 'Get ready', MID, 150, 48, C.snow); text(g, w.name, MID, 290 - (1 - a) * 60, 150, w.tint); text(g, w.line, MID, 366, 48, C.snow, 'center', TEXT);
    const show = [...new Set(w.mix.map(m => m[1](Math.random).k as string).concat(w.big[0][1](Math.random).k))]; if (this.showFor !== v.stop + w.id) { this.showFor = v.stop + w.id; this.cast = show.filter(k => k !== 'gift').slice(0, 5); }
    this.cast.forEach((k, n) => { const i = thing(k), b = ease((t - 300 - n * 130) / 400), h = k === 'boss' || k === 'brute' || k === 'captain' ? 300 : 210; if (i && b > 0) { const x = MID + (n - (this.cast.length - 1) / 2) * 270, wd = (h * i.naturalWidth) / i.naturalHeight; put(g, i, Math.round(x - wd / 2), Math.round(690 - h * b + Math.sin(now / 300 + n) * 6), wd, h); } });
    g.fillStyle = C.panel; rr(g, 330, 720, 1260, 226, 28); g.fill(); w.tips.forEach((s, n) => { g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `800 40px ${TEXT}`; g.fillText('•', 380, 784 + n * 62); g.fillStyle = C.snow; g.fillText(s, 416, 784 + n * 62, 1130); });
    if (left <= 3 && left > 0) { const n = Math.ceil(left), k = 1 - (left - Math.floor(left)); text(g, String(n), MID, 640, 300 + k * 60, ['#7df0a0', '#ffd24a', '#ff6a5a'][n - 1]); } else { g.globalAlpha = 1; text(g, 'Change your blaster on your phone now', MID, 1020, 40, C.snow, 'center', TEXT); }
  }
  showFor = ''; cast: string[] = [];
  star(g: G2, x: number, y: number, h: number, on: boolean) { const i = thing('star'); if (!i) return; const w = (h * i.naturalWidth) / i.naturalHeight; g.globalAlpha = on ? 1 : 0.22; g.drawImage(i, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; }
  table(g: G2, v: View, t: number, now: number) {
    const over = v.phase.k === 'over', w = here(v), tm = teams(v), tg = together(v), s = sides(v), l = v.players.slice().sort((a, b) => (tm ? s[b.side] - s[a.side] || a.side - b.side : 0) || b.pts - a.pts), all = v.stars.reduce((a, b) => a + b, 0), top = l.length ? l.filter(p => (tm ? p.side === l[0].side : p.pts === l[0].pts)) : []; g.drawImage(backdrop(w.id, 0.45), 0, 0, W, H);
    const tie = tm && s[0] === s[1], names = top.slice(0, 3).map(p => p.name).join(' and '), lost = tg && !over && !v.stars[v.stop];
    text(g, tg ? (over ? `${all} star${all === 1 ? '' : 's'} out of ${v.tour.length * 3}` : lost ? 'They got past you!' : `${w.name} cleared!`) : over ? (tm ? (tie ? "It's a draw!" : `${SIDES[l[0].side]} win!`) : `${names} ${top.length > 1 ? 'win' : 'wins'}!`) : `${w.name}: the scores`, MID, 130, 110, tm && over && !tie ? hue(v, l[0]) : C.gold);
    if (tm) text(g, `${SIDES[0]} ${s[0]}    ${SIDES[1]} ${s[1]}`, MID, 206, 58, C.snow); else if (tg) { const n = over ? Math.min(18, v.tour.length * 3) : 3; for (let k = 0; k < n; k++) { const on = k < (over ? all : v.stars[v.stop] || 0), a = ease((t - 400 - k * (over ? 90 : 350)) / 300); if (a > 0) this.star(g, MID + (k - (n - 1) / 2) * (over ? 78 : 130), 196, (over ? 76 : 120) * (on ? a : 1), on); } } else if (!over) text(g, v.stop + 1 < v.tour.length ? `Next: ${world(v.tour[v.stop + 1]).name}` : 'That was the last one', MID, 200, 44, C.snow, 'center', TEXT);
    const pr = over ? prizes(v) : {}, x = over ? 560 : 260, wd = over ? 1290 : 1400, y0 = 266, rh = Math.min(92, 620 / Math.max(1, l.length)); g.fillStyle = C.panel; rr(g, x, y0, wd, rh * l.length + 26, 28); g.fill();
    if (over) (tie ? l.slice(0, 1) : top).slice(0, 2).forEach((p, n) => figure(g, p.icon, hue(v, p), 'happy', 290 + (top.length > 1 ? 40 - n * 130 : 0), 960, 560, now, n, true));
    l.forEach((p, n) => { const a = ease((t - 250 - n * 90) / 350), m = y0 + 13 + rh * n + rh / 2, r = over ? p.sum : p.round; g.globalAlpha = a; text(g, String(tm ? n + 1 : l.filter(q => q.pts > p.pts).length + 1), x + 52, m + rh * 0.17, rh * 0.5, n ? C.snow : C.gold, 'center', DISP, 80, 0); badge(g, p.icon, hue(v, p), x + 134, m + 5, Math.min(35, rh / 2 - 8)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 37px ${TEXT}`; g.fillText(p.name, x + 192, m + 13, 330); g.fillStyle = C.dim; g.font = `700 28px ${TEXT}`; g.fillText(over ? pr[p.rid] || '' : `${GUNS[p.gun].name}`, x + 545, m + 11, 300); g.textAlign = 'right'; g.fillText(`${rate(r)}% on target`, x + (over ? 1070 : 1000), m + 11, 220); if (!over) { g.fillStyle = C.good; g.font = `800 34px ${TEXT}`; g.fillText((r.pts >= 0 ? '+' : '') + r.pts, x + 1150, m + 12); } text(g, String(p.pts), x + wd - 40, m + rh * 0.18, Math.min(54, rh * 0.58), C.gold, 'right', DISP, 200, 0); g.globalAlpha = 1; });
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const im = pic(SCENE.art) || pic('S1_dawn_fair'); g.fillStyle = '#131a44'; g.fillRect(0, 0, W, H); if (im) put(g, im, 0, 0, W, H); g.fillStyle = 'rgba(10,14,40,.5)'; g.fillRect(0, 0, W, H); ready(world(String(v.settings.tour)).id); const Q = 1238, QW = 658, tm = teams(v);
    text(g, 'Snow Mercy', 622, 156, 136, C.gold); text(g, 'Aim. Fire. Try not to hit the robin.', 622, 222, 38, C.snow, 'center', TEXT);
    g.fillStyle = C.panel; rr(g, 48, 260, 1148, 720, 26); g.fill(); text(g, v.players.length ? (tm ? `${SIDES[0]} v ${SIDES[1]}` : together(v) ? 'All together' : 'Snowballers') : 'Snowballers wanted', 622, 330, 54, C.gold);
    if (!v.players.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; wrap(g, 'Scan the code with your phone. Your phone becomes a snowball blaster, and the targets come up here.', 622, 500, 900, 54); }
    const l = this.row(v), at = [0, 0]; l.forEach((p, k) => { const col = tm ? p.side : Math.floor(k / 4), n = tm ? at[p.side]++ : k % 4, step = tm && Math.max(...[0, 1].map(s => l.filter(q => q.side === s).length)) > 4 ? 76 : 146, px = 84 + col * 560, y = 366 + n * step, r = step < 100 ? 32 : 50; badge(g, p.icon, hue(v, p), px + 52, y + step / 2 + 4, r); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 ${step < 100 ? 32 : 38}px ${TEXT}`; g.fillText(p.name, px + 122, y + step / 2 + (step < 100 ? 10 : 0), step < 100 ? 210 : 270); g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; if (step > 99) g.fillText(p.bot ? 'Computer' : GUNS[p.gun].name, px + 122, y + step / 2 + 36, 270); const q = thing(p.gun), h = step < 100 ? 66 : 120; if (q) put(g, q, px + 410, y + (step - h) / 2, (h * q.naturalWidth) / q.naturalHeight, h); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `92px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296); }
    else text(g, 'Opening a room…', Q + QW / 2, 190, 30, C.dim, 'center', TEXT);
  }
}
