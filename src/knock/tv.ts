// The TV: the fight, who is wobbling, and who is winning. One camera that never moves, because a room painted once and put down whole is what a TV's chip does best.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { put } from '../party/light';
import { sceneUrl } from '../party/start';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { ARENAS, arena } from './arena';
import { WHO } from './cast';
import { SIDES, type PubPlayer, type Shown, type View } from './engine';
import { portrait } from './look';
import { SCENE } from './scene';
import { DISP, Painter, TEXT, feed, forgetFeed, heat, moment, star, words } from './show';
import { air, beep, hearEvent, over, tock, tune } from './sound';

const C = { panel: 'rgba(38,20,48,.9)', gold: '#ffc84a', snow: '#fff6ea', dim: '#d6c3dc', ink: '#28142f' }, MID = W / 2, ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)), nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const teams = (v: View) => v.settings.sides === 'teams', TC = ['#ffcf40', '#45c96b'];
const faces = new Map<string, HTMLCanvasElement>();
export const face = (who: number, hue: string) => { const k = who + hue; let c = faces.get(k); if (!c) { if (faces.size > 40) faces.clear(); faces.set(k, (c = portrait(who, hue, 160))); } return c; };

export class KnockTv implements TvGame<View> {
  start = SCENE; air = air; paint = new Painter(e => hearEvent(e)); pic: HTMLImageElement | null = null; at = ''; beeped = 9; last: Shown | null = null; cards = new Map<string, { k: string; c: HTMLCanvasElement }>(); jolt: Record<string, { n: number; at: number }> = {};
  music = (v: View) => tune(v, !!this.last && (this.last.sudden || this.last.left < 30));
  live = feed;
  rate = () => (this.on ? 30 : 0); private on = false;
  /** phones have the fight in their own gamepad, and need their screens for everything else */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; return k === 'fight' || k === 'intro' || me.busy ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, id = ph.k + ('at' in ph ? ph.at : ''); if (id !== this.at) { this.at = id; this.beeped = 9; if (ph.k === 'over') over(true); else if (ph.k === 'result') over(false); if (ph.k === 'lobby') forgetFeed(); }
    this.on = ph.k === 'fight' || ph.k === 'intro'; if (ph.k === 'lobby') { this.last = null; this.lobby(g, v, i); return; } const s = moment(i.now) || this.last; this.last = s;
    if (g.canvas.width < 80) { if (s) this.paint.draw(g, v, s, i.now, i.dt, 0.5); this.count(v, i.now, s); return; } // a phone whose gamepad shows the fight: only the sounds are wanted here
    if (s) this.paint.draw(g, v, s, i.now, i.dt, 1); else { g.fillStyle = C.ink; g.fillRect(0, 0, W, H); } this.count(v, i.now, s);
    if (ph.k === 'result' || ph.k === 'over') { this.table(g, v, i.now - ph.at); return; }
    if (s) { hud(g, v, s, i.now, this); } if (ph.k === 'intro') intro(g, v, i.now); else banner(g, v, s, i.now);
  }
  /** three, two, one, and the last ten seconds */
  private count(v: View, now: number, s: Shown | null) { const ph = v.phase; let n = 9; if (ph.k === 'intro') { n = Math.ceil((v.until - now) / 1000); if (n <= 3 && n > 0 && n !== this.beeped) beep(n); } else if (ph.k === 'fight') { if (this.beeped === 9 && now - ph.at < 700) beep(0); n = 8; if (s && !s.sudden && s.left < 10) { n = -Math.ceil(s.left) - 20; if (n !== this.beeped) tock(); } } this.beeped = n; }

  // ---------- who won ----------
  table(g: G2, v: View, t: number) {
    const end = v.phase.k === 'over', tm = teams(v), l = v.players.slice().sort((a, b) => (end ? b.pts - a.pts || b.kos - a.kos : a.place - b.place || b.got - a.got)), sum = [0, 1].map(s => v.players.filter(p => p.side === s).reduce((a, p) => a + (end ? p.pts : p.got), 0)), hue = (p: PubPlayer) => this.paint.hue(v, p.rid);
    g.fillStyle = 'rgba(24,10,32,.74)'; g.fillRect(0, 0, W, H); const first = end ? (tm ? [] : l.filter(p => p.pts === l[0].pts)) : l.filter(p => p.place === 1), won = tm ? (end ? (sum[0] === sum[1] ? -1 : sum[0] > sum[1] ? 0 : 1) : first.length ? first[0].side : 0) : -2;
    const title = tm ? (won < 0 ? 'A draw!' : `${SIDES[won]} ${end ? 'win it all' : 'take the shelf'}!`) : `${first.map(p => p.name).join(' and ')} ${first.length > 1 ? 'win' : 'wins'}${end ? ' it all' : ''}!`; words(g, title, MID, 130, 86, tm ? (won < 0 ? C.snow : TC[won]) : hue(first[0] || l[0]));
    words(g, end ? (tm ? `${SIDES[0]} ${sum[0]}, ${SIDES[1]} ${sum[1]}` : `After ${v.rounds} fight${v.rounds > 1 ? 's' : ''}`) : `${arena(v.arena).name}, fight ${v.round + 1} of ${v.rounds}`, MID, 196, 36, C.snow, `800 36px ${TEXT}`);
    const x = 560, w = 1280, rh = Math.min(96, (end ? 690 : 740) / l.length), y0 = 236; g.fillStyle = C.panel; rr(g, x, y0, w, rh * l.length + 28, 26); g.fill(); const stars = (tm ? l.filter(p => won < 0 || p.side === won) : first).slice(0, 3); stars.forEach((p, i) => { const z = stars.length > 1 ? 330 : 460, c = face(p.who, hue(p)), b = Math.abs(Math.sin(t / 260 + i)) * 26; g.drawImage(c, 280 - z / 2, (stars.length > 1 ? 220 + i * 270 : 420) - b, z, z); });
    l.forEach((p, i) => { const a = ease((t - 150 - i * 90) / 350), y = y0 + 14 + rh * i, m = y + rh / 2, z = Math.min(84, rh - 6); g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = i ? C.snow : C.gold; g.font = `${rh * 0.46}px ${DISP}`; g.fillText(String(end ? l.filter(q => q.pts > p.pts).length + 1 : p.place), x + 56, m + rh * 0.17); put(g, face(p.who, hue(p)), x + 104, m - z / 2, z, z); g.textAlign = 'left'; g.fillStyle = hue(p); g.font = `800 37px ${TEXT}`; g.fillText(p.name, x + 206, m + 13, 330); g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `800 28px ${TEXT}`; const n = end ? p.kos : p.knocks; g.fillText(`${n} knocked off`, x + 800, m + 11); if (end) g.fillText(p.won ? `${p.won} fight${p.won > 1 ? 's' : ''} won` : '', x + 1040, m + 11); else { g.fillStyle = C.gold; g.fillText(`+${p.got}`, x + 1000, m + 11); } g.fillStyle = C.gold; g.font = `${Math.min(50, rh * 0.52)}px ${DISP}`; g.fillText(String(p.pts), x + w - 40, m + rh * 0.18); }); g.globalAlpha = 1;
    if (!end) words(g, v.round + 1 < v.rounds ? 'Change your fighter on your phone' : 'The final score is next', MID, 1050, 32, C.snow, `800 32px ${TEXT}`);
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    if (!this.pic) { this.pic = new Image(); this.pic.src = sceneUrl(SCENE); } if (this.pic.complete && this.pic.naturalWidth) put(g, this.pic, 0, 0, W, H); g.fillStyle = 'rgba(24,10,32,.62)'; g.fillRect(0, 0, W, H); const Q = 1238, QW = 658, n = v.players.length, tm = teams(v); words(g, 'Knock It Off!', 622, 150, 104, C.gold, undefined, 'center', 1140); words(g, 'The ornaments are fighting again.', 622, 214, 36, C.snow, `800 36px ${TEXT}`);
    g.fillStyle = C.panel; rr(g, 48, 250, 1148, 730, 26); g.fill(); if (!n) { g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 38px ${TEXT}`; wrap(g, 'Scan the code with your phone. It turns into your gamepad.', 622, 470, 900, 54); WHO.forEach((_, k) => put(g, face(k, '#ffc84a'), 90 + k * 133, 640, 130, 130)); }
    v.players.forEach((p, k) => { const px = 74 + Math.floor(k / 4) * 560, y = 268 + (k % 4) * 174, hue = this.paint.hue(v, p.rid); g.fillStyle = 'rgba(255,255,255,.07)'; rr(g, px, y, 536, 160, 22); g.fill(); g.fillStyle = hue; g.fillRect(px, y + 22, 8, 116); put(g, face(p.who, hue), px + 14, y + 5, 150, 150); g.textAlign = 'left'; g.fillStyle = hue; g.font = `800 38px ${TEXT}`; g.fillText(p.name, px + 178, y + 58, 340); g.fillStyle = C.snow; g.font = `27px ${DISP}`; g.fillText(WHO[p.who].name, px + 178, y + 98, 340); g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`; g.fillText((tm ? SIDES[p.side] + '. ' : '') + (p.bot ? ['Gentle', 'Handy', 'Fierce'][p.level] + ' computer' : p.help ? 'With a helping hand' : ''), px + 178, y + 134, 340); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill(); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `76px ${DISP}`; g.fillText(i.code, Q + 318, 190, 320); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 252, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${n} of 8 players`, Q + 322, 296); } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
// ---------- on top of the fight; phones use these too ----------
/** a card for everybody along the bottom, painted again only when something on it changes */
export function hud(g: G2, v: View, s: Shown, now: number, tv: KnockTv) {
  const l = s.figs.map(f => ({ f, p: v.players.find(p => p.rid === f.rid)! })).filter(x => x.p), n = l.length, w = Math.min(230, 1670 / n - 10), h = 104, x0 = Math.min(MID, 870 + (8 - n) * 15) - (n * (w + 10) - 10) / 2, z = (light1() || 1);
  l.sort((a, b) => (teams(v) ? a.f.side - b.f.side : 0) || v.players.indexOf(a.p) - v.players.indexOf(b.p)).forEach(({ f, p }, i) => {
    const hue = tv.paint.hue(v, f.rid), wob = Math.round(f.wob), out = f.bird || f.lives <= 0, k = [f.who, hue, wob, f.lives, out, p.name, Math.round(w), z, p.online].join(); let c = tv.cards.get(f.rid); const j = tv.jolt[f.rid] || (tv.jolt[f.rid] = { n: wob, at: 0 }); if (wob !== j.n) { if (wob > j.n) j.at = now; j.n = wob; }
    if (!c || c.k !== k) { const cv = c ? c.c : document.createElement('canvas'); cv.width = Math.ceil(w * z); cv.height = Math.ceil(h * z); const q = cv.getContext('2d')!; q.scale(z, z); q.globalAlpha = out ? 0.6 : 1; q.fillStyle = C.panel; rr(q, 1, 1, w - 2, h - 2, 18); q.fill(); q.fillStyle = hue; q.fillRect(12, 2, w - 24, 6); q.drawImage(face(f.who, hue), 4, 20, 66, 66); q.textAlign = 'left'; q.fillStyle = hue; q.font = `800 21px ${TEXT}`; q.fillText(p.name + (p.online ? '' : ' (away)'), 72, 33, w - 82); if (out) { q.fillStyle = C.dim; q.font = `800 22px ${TEXT}`; q.fillText(f.bird ? 'Robin' : 'Out', 74, 70, w - 84); } else { words(q, String(wob), 72, 77, 42, heat(wob), undefined, 'left', w - 84); for (let m = 0; m < Math.min(10, f.lives); m++) star(q, 80 + m * 17, 92, 7.5, C.gold); } c = { k, c: cv }; tv.cards.set(f.rid, c); }
    const t = (now - j.at) / 320, d = t < 1 ? Math.sin(t * 30) * 9 * (1 - t) : 0; g.drawImage(c.c, Math.round((x0 + i * (w + 10) + d) * z) / z, Math.round((960 - Math.abs(d)) * z) / z, c.c.width / z, c.c.height / z);
  });
  if (!s.done && v.phase.k === 'fight') { const m = Math.max(0, Math.ceil(s.left)); words(g, s.sudden ? 'Next one wins' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, MID, 66, 48, s.left < 10 || s.sudden ? '#ff7a6b' : C.snow); }
}
const light1 = () => { const st = (window as any).__stage; return st ? st.scale : 1; };
export function intro(g: G2, v: View, now: number) { const t = v.until - now, a = arena(v.arena), n = Math.ceil(t / 1000); if (n > 3) { g.fillStyle = 'rgba(24,10,32,.66)'; g.fillRect(0, 330, W, 250); words(g, v.rounds > 1 ? `Fight ${v.round + 1} of ${v.rounds}` : 'The fight', MID, 390, 38, C.snow, `800 38px ${TEXT}`); words(g, a.name, MID, 490, 100, C.gold); words(g, a.what, MID, 550, 36, C.snow, `800 36px ${TEXT}`); } else if (n > 0) { const k = 1 - (t / 1000 - (n - 1)); words(g, String(n), MID, 520, 230 + k * 50, ['#7de05a', '#ffc84a', '#ff5a4d'][n - 1]); } }
export function banner(g: G2, v: View, s: Shown | null, now: number) { const at = (v.phase as { at: number }).at; if (now - at < 900) words(g, 'FIGHT!', MID, 500, 210, '#7de05a'); if (s && s.done) words(g, 'DONE!', MID, 500, 210, C.gold); }
export { ARENAS, nth };
