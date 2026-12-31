// The TV: one camera on the whole crew, the scores along the top, and what happens between worlds. It draws the game this page is running straight from the
// rules, so that a press shows on the next picture; watching somebody else's game, it draws what it is told.
import { rr, wrap, qrCanvas, brief, W, H, type G2 } from '../party/stage';
import { badge, act as figure } from '../party/cast';
import { sceneUrl } from '../party/start';
import { put } from '../party/light';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { here, type PubPlayer, type Snap, type View } from './engine';
import { WORLDS, type Power } from './world';
import { Bits, SIDE, Told, hueOf, paint, sceneOf, type Scene } from './show';
import { LOOKS, U, jumperArt, light, setRes, stand } from './art';
import { count, hear, tune, turn } from './sound';
import { SCENE } from './scene';

const C = { panel: 'rgba(36,22,58,.86)', gold: '#ffd24f', snow: '#fff6ea', dim: '#d5c8e6', ink: '#24163a' }, DISP = "'Titan One', 'Arial Black', sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = W / 2;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
export const total = (p: PubPlayer, v: View) => p.pts + (v.phase.k === 'play' ? p.got.pts : 0);
export const star = (g: G2, x: number, y: number, r: number, on: boolean) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = on ? C.gold : 'rgba(255,255,255,.14)'; g.fill(); g.lineWidth = 5; g.strokeStyle = on ? '#8a5206' : 'rgba(255,255,255,.3)'; g.stroke(); };

export class WoollyTv implements TvGame<View> {
  start = SCENE; told = new Told(); before: View | null = null; bits = new Bits(); pic: HTMLImageElement | null = null; eye = 0; boss = false; watching = false;
  music = (v: View) => tune(v, this.boss);
  live(d: Snap) { this.told.snap(d); }
  rate() { const k = this.before && this.before.phase.k; return k === 'play' || k === 'intro' ? 30 : 0; }
  frame(v: View, _me: Watcher): Rect | null { return v.phase.k === 'play' || v.phase.k === 'intro' ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) turn(v, this.before); this.told.hear(v); this.before = v; } count(v, i.now); this.boss = !!this.told.V.boss && this.told.V.boss.hp > 0;
    if (g.canvas.width < 80) return; const ph = v.phase; if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    const s = i.rid ? null : here(i.now), sc: Scene = s && s.phase.k === ph.k ? sceneOf(s, v) : this.told.scene(v, i.now), world = WORLDS[v.world]; if (s) { this.boss = !!s.w.boss && s.w.boss.hp > 0; v = { ...v, players: v.players.map(p => (s.players[p.rid] ? { ...p, got: s.players[p.rid].got, home: s.players[p.rid].home } : p)), until: ph.k === 'play' && s.end ? v.until : v.until }; }
    if (ph.k === 'result' || ph.k === 'over') { this.table(g, v, i.now - ph.at, i.now); return; }
    setRes(light.on ? light.scale : i.rid ? g.canvas.width / W : 1);
    let cam = sc.cam; if (cam < 0) { const l = v.players.map(p => sc.poses[p.rid]).filter(a => !!a && !a.fin), x = l.length ? Math.max(...l.map(a => a.x)) : world.finish; this.eye += (x - 13.3 - this.eye) * Math.min(1, i.dt * 4); cam = Math.max(0, Math.min(world.w - W / U, this.eye)); }
    const name = (r: string) => (v.players.filter(p => p.rid === r)[0] || { name: '' }).name, hue = (r: string) => { const p = v.players.filter(q => q.rid === r)[0]; return p ? hueOf(v, p) : '#fff'; };
    for (const e of this.bits.hear(sc.evs, world, name, hue)) hear(e, world); this.bits.move(i.dt);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); paint(g, sc, v, { x: cam, y: 0, w: W, h: H }, this.bits); g.restore();
    this.scores(g, v, sc); if (ph.k === 'intro') this.intro(g, v, i.now); else { const q = i.now - ph.at; if (q < 900) this.out(g, 'GO!', MID, 560, 260, '#8df07f'); if (v.until) this.out(g, `${Math.max(0, Math.ceil((v.until - i.now) / 1000))} seconds left`, MID, 160, 46, C.gold); }
  }
  still() { if (!this.pic) { this.pic = new Image(); this.pic.src = sceneUrl(SCENE); } return this.pic.complete && this.pic.naturalWidth ? this.pic : null; }
  back(g: G2, dark: number) { const im = this.still(); if (im) put(g, im, 0, 0, W, H); else { g.fillStyle = '#4a2f63'; g.fillRect(0, 0, W, H); } g.fillStyle = `rgba(26,14,44,${dark})`; g.fillRect(0, 0, W, H); }
  out(g: G2, s: string, x: number, y: number, px: number, c: string, font = `${px}px ${DISP}`, al: CanvasTextAlign = 'center', most = 1760) { g.font = font; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(6, px * 0.18); g.strokeStyle = 'rgba(36,20,56,.85)'; g.strokeText(s, x, y, most); g.fillStyle = c; g.fillText(s, x, y, most); }

  scores(g: G2, v: View, sc: Scene) {
    const n = v.players.length, tm = v.teams, all = v.settings.mode === 'all', side = tm ? 190 : all ? 380 : 0, w = Math.min(300, (W - 40 - side * (tm ? 2 : 1)) / n - 8), x0 = MID - ((w + 8) * n) / 2 + (all ? side / 2 : 0), l = tm ? v.players.slice().sort((a, b) => a.team - b.team) : v.players, best = Math.max(...v.players.map(p => total(p, v)));
    l.forEach((p, k) => { const x = x0 + k * (w + 8), c = hueOf(v, p), a = sc.poses[p.rid]; g.fillStyle = C.panel; rr(g, x, 12, w, 74, 24); g.fill(); g.fillStyle = c; g.fillRect(x + 24, 80, w - 48, 6); g.globalAlpha = p.online || p.bot ? 1 : 0.5; badge(g, p.icon, c, x + 42, 54, 27); g.globalAlpha = 1; g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText(brief(g, p.name, w - 92), x + 78, 40, w - 88); g.fillStyle = !tm && !all && total(p, v) === best && best > 0 ? C.gold : C.snow; g.font = `32px ${DISP}`; g.fillText(String(total(p, v)), x + 78, 73, w - 130); if (a && a.pw) stand(g, jumperArt(a.pw as Power), x + w - 30, 78, 0.62, 0.62); if (p.home) this.out(g, '✓', x + w - 26, 74, 34, '#8df07f'); });
    if (tm) [0, 1].forEach(q => { const x = q ? W - side - 4 : 12; g.fillStyle = SIDE[q]; rr(g, x, 12, side - 8, 74, 24); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 25px ${TEXT}`; g.fillText(tm[q], x + side / 2 - 4, 40, side - 24); g.font = `34px ${DISP}`; g.fillText(String(v.players.filter(p => p.team === q).reduce((a, p) => a + total(p, v), 0)), x + side / 2 - 4, 74, side - 24); });
    if (all) { const c = v.players.reduce((a, p) => a + p.got.wool + p.got.gold * 10 + p.got.bops * 2, 0), m = v.need[2]; g.fillStyle = C.panel; rr(g, 12, 12, side - 12, 74, 24); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, 34, 56, side - 60, 16, 8); g.fill(); g.fillStyle = C.gold; rr(g, 34, 56, Math.max(16, (side - 60) * Math.min(1, c / m)), 16, 8); g.fill(); v.need.forEach(q => star(g, 34 + (side - 60) * (q / m) - (q === m ? 10 : 0), 38, 17, c >= q)); }
  }
  intro(g: G2, v: View, now: number) {
    const left = (v.begin - now) / 1000, L = WORLDS[v.world], a = left > 3.1 ? ease((6 - left) * 2) : Math.max(0, 1 - (3.1 - left) * 4); if (a > 0) { g.globalAlpha = a; g.fillStyle = 'rgba(36,20,56,.74)'; g.fillRect(0, 330, W, 330); this.out(g, `World ${v.stop + 1} of ${v.stops.length}`, MID, 408, 42, C.snow, `800 42px ${TEXT}`); this.out(g, L.name, MID, 530, 118, LOOKS[L.id].wool[1]); this.out(g, L.what, MID, 614, 42, C.snow, `800 42px ${TEXT}`); g.globalAlpha = 1; }
    const n = Math.ceil(left); if (n > 0 && n <= 3) this.out(g, String(n), MID, 560, 230 + (n - left) * 60, ['#8df07f', C.gold, '#ff6f61'][n - 1]);
  }
  table(g: G2, v: View, t: number, now: number) {
    const over = v.phase.k === 'over', tm = v.teams, all = v.settings.mode === 'all', val = (p: PubPlayer) => (over ? p.pts : p.got.pts), l = v.players.slice().sort((a, b) => val(b) - val(a)), sum = (q: number) => v.players.filter(p => p.team === q).reduce((a, p) => a + p.pts, 0), sc = [sum(0), sum(1)]; this.back(g, 0.62);
    let head = '', col: string = C.gold, sub = over ? 'After ' + v.stops.length + ' worlds' : `${WORLDS[v.world].name}, world ${v.stop + 1} of ${v.stops.length}`; const top = l.filter(p => val(p) === val(l[0])), stars = v.stars.reduce((a, b) => a + b, 0);
    if (over && all) head = `${stars} stars out of ${v.stops.length * 3}`; else if (over && tm) { head = sc[0] === sc[1] ? 'A draw!' : `${tm[sc[0] > sc[1] ? 0 : 1]} win!`; col = sc[0] === sc[1] ? C.gold : SIDE[sc[0] > sc[1] ? 0 : 1]; } else if (over) { head = `${top.map(p => p.name).join(' and ')} ${top.length > 1 ? 'win' : 'wins'}!`; col = hueOf(v, l[0]); } else { head = v.players.some(p => p.home) ? 'World finished!' : "Time's up!"; }
    this.out(g, head, MID, 130, 96, col); this.out(g, sub, MID, 190, 38, C.snow, `800 38px ${TEXT}`); let y0 = 226;
    if (tm) { [0, 1].forEach(q => { const x = MID + (q ? 20 : -420); g.fillStyle = SIDE[q]; rr(g, x, 212, 400, 70, 24); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `38px ${DISP}`; g.fillText(tm[q], x + 26, 260, 220); g.textAlign = 'right'; g.fillText(String(sc[q]), x + 376, 260); }); y0 = 300; }
    if (all) { const n = over ? v.stars : [v.stars[v.stop] || 0]; n.forEach((s, k) => [0, 1, 2].forEach(q => star(g, MID + (k - (n.length - 1) / 2) * 210 + (q - 1) * 62, 246, over ? 28 : 34 * (q < s ? ease((t - 400 - q * 400) / 300) || 0.01 : 1), q < s))); y0 = 300; }
    const x = 520, w = 1330, rh = Math.min(92, (1000 - y0 - 20) / l.length); g.fillStyle = C.panel; rr(g, x, y0, w, rh * l.length + 60, 28); g.fill(); g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.textAlign = 'right'; (over ? [['worlds won', 1000], ['points', 1290]] : [['wool', 700], ['buttons', 830], ['beasts', 950], ['home', 1080], ['points', 1290]] as [string, number][]).forEach(([s, a]) => g.fillText(s as string, x + (a as number), y0 + 38));
    const champ = over && tm && sc[0] !== sc[1] ? l.filter(p => p.team === (sc[0] > sc[1] ? 0 : 1)) : over && all ? l : top; champ.slice(0, 3).forEach((p, k) => figure(g, p.icon, hueOf(v, p), 'happy', champ.length > 1 ? 150 + k * 110 : 260, 980 - (k % 2) * 40, champ.length > 1 ? 430 : 560, now, k, true));
    l.forEach((p, k) => { const a = ease((t - 200 - k * 100) / 400), y = y0 + 48 + rh * k, m = y + rh / 2; g.globalAlpha = a; badge(g, p.icon, hueOf(v, p), x + 62, m + 4, Math.min(34, rh / 2 - 6)); g.textAlign = 'left'; g.fillStyle = hueOf(v, p); g.font = `800 36px ${TEXT}`; g.fillText(p.name, x + 116, m + 13, over ? 600 : 420); g.textAlign = 'right'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; if (over) g.fillText(p.won ? String(p.won) : '', x + 1000, m + 12); else { g.fillText(String(p.got.wool), x + 700, m + 12); g.fillText(String(p.got.gold), x + 830, m + 12); g.fillText(String(p.got.bops), x + 950, m + 12); g.fillText(p.home ? (p.home / 1000).toFixed(1) + 's' : 'not yet', x + 1080, m + 12); } g.fillStyle = C.gold; g.font = `${Math.min(46, rh * 0.52)}px ${DISP}`; g.fillText((over ? '' : '+') + val(p), x + 1290, m + 15); g.globalAlpha = 1; });
  }

  lobby(g: G2, v: View, i: TvInfo) {
    this.back(g, 0.42); const Q = 1238, QW = 658; this.out(g, 'Woolly Jumpers', 622, 150, 112, C.gold, undefined, 'center', 1140); this.out(g, 'Run. Jump. Mind the moths.', 622, 216, 38, C.snow, `800 38px ${TEXT}`);
    g.fillStyle = C.panel; rr(g, 48, 250, 1148, 740, 26); g.fill(); const tm = v.teams;
    if (!v.players.length) { g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 38px ${TEXT}`; wrap(g, 'Scan the code with your phone. It becomes your gamepad: left thumb to run, right thumb to jump.', 622, 520, 900, 54); }
    const cell = (p: PubPlayer, px: number, y: number) => { badge(g, p.icon, hueOf(v, p), px + 52, y + 70, 48); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(p.name, px + 122, y + 66, 390); g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText(p.bot ? 'Computer' : 'Ready to run', px + 122, y + 102, 390); };
    if (tm) [0, 1].forEach(q => { const x = 66 + q * 560, l = v.players.filter(p => p.team === q), h = Math.min(142, 600 / Math.max(4, l.length)); g.fillStyle = SIDE[q]; rr(g, x, 268, 550, 72, 18); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `42px ${DISP}`; g.fillText(tm[q], x + 275, 319); l.forEach((p, k) => { g.save(); g.translate(x + 16, 352 + k * h); g.scale(h / 142, h / 142); cell(p, 0, 0); g.restore(); }); });
    else v.players.forEach((p, k) => cell(p, 84 + Math.floor(k / 4) * 560, 300 + (k % 4) * 160));
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320); g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296); }
    else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
