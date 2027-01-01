// The TV: the room, the machine being played, and the tickets.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { dots, light, put } from '../party/light';
import { sceneUrl } from '../party/start';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { LEVELS, type PubPlayer, type View } from './engine';
import { feed, forget, moment } from './feed';
import { HUES, LIST, info } from './list';
import type { Ev } from './machine';
import { SCENE, cabinet, icon, ready, room } from './room';
import { SHOWS } from './shows';
import { TUNES, coin, count, record, ticket, won } from './sound';
import { C, num, pix, txt } from './ui';
const MID = W / 2, ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)), places = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const box = (g: G2, x: number, y: number, w: number, h: number, c = C.line) => { g.fillStyle = C.panel; rr(g, x, y, w, h, 18); g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); };
/** a paper ticket */
export function stub(g: G2, x: number, y: number, w: number, c = C.gold) { const h = w * 0.55; g.fillStyle = c; rr(g, x - w / 2, y - h / 2, w, h, h * 0.16); g.fill(); g.fillStyle = 'rgba(18,10,42,.8)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * w / 2, y, h * 0.17, 0, 7); g.fill(); } g.fillRect(x - w * 0.2, y - h * 0.22, w * 0.4, h * 0.09); g.fillRect(x - w * 0.2, y + h * 0.08, w * 0.4, h * 0.09); }

/** plays a machine's sounds once each, whoever is drawing it. Phones that show the game use one of these too */
export class Ear { private n = 0; private id = ''; private was: any = null;
  listen(key: string, id: string, s: any, each?: (e: Ev) => void) { const S = SHOWS[id], l = s.ev as Ev[]; if (key !== this.id || (l.length && l[l.length - 1].n < this.n)) { this.id = key; S.reset(); this.was = null; this.n = l.length && s.t > 1 ? l[l.length - 1].n : 0; } for (const e of l) if (e.n > this.n) { this.n = e.n; S.hear(e, s); each?.(e); } if (S.tick) S.tick(s, this.was); this.was = s; } }

export class ArcadeTv implements TvGame<View> {
  start = SCENE; live = feed; ear = new Ear(); private at = ''; private n = 9; private people = 0; private tix = 0; private back: HTMLCanvasElement | null = null; private last: any = null; private on = false;
  music = (v: View) => (v.phase.k === 'play' && v.machine ? [...SHOWS[v.machine].tune, ...TUNES.room] : TUNES.room);
  rate = () => (this.on ? 30 : 0);
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; return k === 'play' || k === 'intro' || me.busy ? null : [0, 0, W, H]; }
  /** the room, painted once and put down whole */
  private room(g: G2) { const w = dots(W); if (!this.back || this.back.width !== w) { const c = this.back = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); const q = c.getContext('2d')!; q.scale(w / W, w / W); room(q); q.fillStyle = 'rgba(11,6,38,.45)'; q.fillRect(0, 0, W, H); } g.drawImage(this.back, 0, 0, W, H); }

  draw(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, id = ph.k + ('at' in ph ? ph.at : ''); if (id !== this.at) { this.at = id; this.n = 9; this.tix = 0; this.last = null; if (ph.k === 'lobby') forget(); if (ph.k === 'intro') coin(); const solo = v.solo && v.players.length === 1; if (ph.k === 'over' && !solo) won(true); if (ph.k === 'result' || (ph.k === 'over' && solo)) { won(false); if (v.players.some(p => p.best)) record(); } }
    this.on = ph.k === 'play'; if (ph.k === 'lobby') { if (v.players.length > this.people) coin(); this.people = v.players.length; this.lobby(g, v, i); return; } this.people = v.players.length;
    if (ph.k === 'play') { const s = moment(v.machine, i.now) || this.last; this.last = s; if (!s) { this.room(g); return; } this.ear.listen(v.round + v.machine, v.machine, s); if (g.canvas.width < 80) return; // a phone that shows the game behind its buttons: only the sounds are wanted here
      this.room(g); const S = SHOWS[v.machine], name = (k: number) => { const p = v.players.find(q => q.i === k); return p ? p.name : ''; }, c = { me: -1, now: i.now, dt: i.dt, name }; S.draw(g, s, c); S.hud(g, s, c); return; }
    this.room(g); if (ph.k === 'intro') this.intro(g, v, i.now); else if (ph.k === 'over' && v.solo && v.players.length === 1) this.score(g, v, i.now - ph.at); else this.table(g, v, i.now - ph.at);
  }
  /** somebody playing alone: their score, and the one to beat */
  private score(g: G2, v: View, t: number) {
    const p = v.players[0], m = info(v.machine), top = v.tops[v.machine], cw = 380, n = Math.round(p.pts * ease(t / 1200)); put(g, cabinet(m, cw), 130, 200, cw, cw * 1.7);
    pix(g, p.best ? 'New high score!' : 'Game over', 1180, 190, 72, p.best ? C.pink : HUES[p.i], 'center', 1300); txt(g, m.name, 1180, 262, 42, C.dim, 'center'); box(g, 620, 320, 1120, 430, p.best ? C.pink : m.hue); txt(g, p.name, 1180, 410, 50, HUES[p.i], 'center', 1000); pix(g, num(n), 1180, 570, 120, C.snow, 'center', 1040);
    if (!p.best) txt(g, `To beat: ${num(top.pts)}, ${top.name}`, 1180, 690, 44, C.gold, 'center', 1040); else txt(g, 'The best ever on this machine', 1180, 690, 44, C.gold, 'center', 1040);
  }
  private intro(g: G2, v: View, now: number) {
    const m = info(v.machine), left = v.until - now, t = now - (v.phase as { at: number }).at, n = Math.ceil(left / 1000); if (n <= 3 && n > 0 && n !== this.n) count(n); this.n = n;
    const a = ease(t / 500), cw = 430; g.save(); g.translate(150 - (1 - a) * 700, 190); g.drawImage(cabinet(m, cw), 0, 0, cw, cw * 1.7); g.restore(); if (v.tour.length > 1) txt(g, `Go ${v.round + 1} of ${v.tour.length}`, 1250, 118, 38, C.dim, 'center'); pix(g, m.name, 1250, 220, 72, m.hue, 'center', 1220);
    m.how.forEach((h, k) => { const b = ease((t - 300 - k * 250) / 350), y = 280 + k * 172; g.globalAlpha = b; box(g, 660, y, 1180, 150, m.hue); pix(g, h[0], 700, y + 60, 32, C.snow, 'left', 1100); g.textAlign = 'left'; g.font = '700 32px Nunito, sans-serif'; g.fillStyle = C.dim; wrap(g, h[1], 700, y + 108, 1100, 38, 1); g.globalAlpha = 1; });
    const top = v.tops[v.machine]; if (top) { txt(g, 'Score to beat', 960, 870, 32, C.dim, 'center'); pix(g, num(top.pts), 960, 930, 44, C.gold); txt(g, top.name, 960, 976, 32, C.snow, 'center'); } if (n > 0) { pix(g, n > 3 ? 'Get ready' : String(n), 1540, n > 3 ? 930 : 970, n > 3 ? 40 : 110, n > 3 ? C.cyan : C.pink); }
  }
  private table(g: G2, v: View, t: number) {
    const end = v.phase.k === 'over', l = v.players.slice().sort((a, b) => (end ? b.tickets - a.tickets || b.wins - a.wins : a.place - b.place)), one = l.length === 1, rank = (p: PubPlayer) => (end ? l.filter(q => q.tickets > p.tickets).length + 1 : p.place), first = l.filter(p => rank(p) === 1), m = info(v.machine);
    pix(g, one ? (end ? 'Well played!' : l[0].best ? 'New high score!' : 'Game over') : first.length > 2 ? 'What a tie!' : `${first.map(p => p.name).join(' and ')} ${first.length > 1 ? 'win' : 'wins'}!`, MID, 128, 66, first.length === 1 ? HUES[first[0].i] : C.gold); txt(g, end ? 'The tickets are counted' : v.tour.length > 1 ? `${m.name}, go ${v.round + 1} of ${v.tour.length}` : m.name, MID, 190, 38, C.dim, 'center');
    const x = 500, w = 1340, rh = Math.min(100, 700 / l.length), y0 = 232; box(g, x, y0, w, rh * l.length + 28); const lit = end && first.length === 1; const cw = 300; put(g, cabinet(m, cw), 110, 300, cw, cw * 1.7); if (lit) { for (let k = 0; k < 7; k++) stub(g, 260 + Math.sin(t / 700 + k * 2) * 120, 250 + ((t / 5 + k * 130) % 760), 60, HUES[(k * 3) % 8]); }
    let shown = 0; l.forEach((p, k) => {
      const a = ease((t - 200 - k * 110) / 350), y = y0 + 14 + rh * k, mid = y + rh / 2, n = end ? p.tickets : p.got, up = Math.min(n, Math.floor(Math.max(0, t - 900 - k * 150) / 90)); shown += up; g.globalAlpha = a; if (k % 2) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x + 6, y, w - 12, rh); } g.fillStyle = HUES[p.i]; g.fillRect(x + 10, y + 8, 10, rh - 16);
      pix(g, places[rank(p) - 1], x + 90, mid + 12, 26, rank(p) === 1 ? C.gold : C.dim); txt(g, p.name, x + 170, mid + 14, 42, HUES[p.i], 'left', 330); if (!end) { pix(g, num(p.pts), x + 760, mid + 13, 30, C.snow, 'right', 250); if (p.best) pix(g, 'Best!', x + 790, mid + 11, 20, C.pink, 'left', 110); } else if (p.wins) txt(g, `${p.wins} win${p.wins > 1 ? 's' : ''}`, x + 760, mid + 12, 34, C.dim, 'right');
      if (up) { stub(g, x + 960, mid, 62); pix(g, '+' + up, x + 1004, mid + 12, 26, C.gold, 'left'); } if (!end) pix(g, String(p.tickets - p.got + up), x + w - 40, mid + 14, 34, C.snow, 'right'); g.globalAlpha = 1;
    }); if (shown > this.tix && shown < 60) ticket(shown); this.tix = shown; if (!end) txt(g, v.round + 1 < v.tour.length ? `Next: ${info(v.tour[v.round + 1]).name}` : 'The final count is next', MID, 1046, 34, C.snow, 'center');
  }
  private pic: HTMLImageElement | null = null;
  private lobby(g: G2, v: View, i: TvInfo) {
    this.room(g); const n = v.players.length, pick = String(v.settings.machine); pix(g, 'Arcade Cabinet', 622, 128, 66, C.gold, 'center', 1130); txt(g, pick === 'night' ? 'Arcade night: a different machine each time' : `Next: ${info(pick).name}`, 622, 186, 36, C.snow, 'center');
    LIST.forEach((m, k) => { const x = 58 + (k % 7) * 163 + (k > 13 ? 81 : 0), y = 210 + Math.floor(k / 7) * 184, w = 100, on = ready(m) && (pick === 'night' || pick === m.id), up = on ? Math.abs(Math.sin(i.now / 420 + k)) * 7 : 0; if (on) { g.fillStyle = m.hue; g.globalAlpha = 0.28; g.beginPath(); g.ellipse(x + 82, y + 165, 66, 11, 0, 0, 7); g.fill(); g.globalAlpha = 1; } put(g, cabinet(m, w), x + 32, Math.round(y - up), w, w * 1.7); });
    for (let k = 0; k < 8; k++) { const p = v.players[k], x = 50 + (k % 4) * 288, y = 778 + (k >> 2) * 116; g.globalAlpha = p ? 1 : 0.45; box(g, x, y, 274, 100, p ? HUES[k] : C.line); g.globalAlpha = 1; if (!p) { txt(g, 'Free', x + 137, y + 62, 30, C.dim, 'center'); continue; } g.fillStyle = HUES[k]; g.beginPath(); g.arc(x + 42, y + 50, 21, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x + 35, y + 42, 7, 0, 7); g.fill(); txt(g, p.name, x + 78, y + (p.bot ? 48 : 62), 33, HUES[k], 'left', 186); if (p.bot) txt(g, LEVELS[p.level], x + 78, y + 80, 23, C.dim, 'left', 186); }
    const Q = 1238, QW = 658; box(g, Q, 24, QW, 1032); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); txt(g, 'Scan to join, or type', Q + 322, 96, 28, C.dim); pix(g, i.code, Q + 322, 184, 62, C.gold, 'left', 310); txt(g, i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 244, 22, C.dim, 'left', 316); txt(g, `${n} of 8 players`, Q + 322, 296, 28, C.snow); } else txt(g, 'Opening a room…', Q + QW / 2, 190, 32, C.dim, 'center');
  }
}
export { icon, light, sceneUrl };
