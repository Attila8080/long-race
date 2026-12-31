// The TV: a window for each player, side by side, because a race this fast can't be watched through one. Cells left over show who is in front.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { put } from '../party/light';
import { sceneUrl } from '../party/start';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { WHO } from './cast';
import { LEVELS, NAMES, here, zones, type Ev, type PubPlayer, type View } from './engine';
import { face, sprite } from './look';
import { PLACES, SCENE } from './scene';
import { DISP, Eye, Feed, TEXT, hueOf, words } from './show';
import { count, hear, tune, turn } from './sound';
import type { Runner } from './sim';

const C = { panel: 'rgba(28,18,48,.9)', gold: '#ffc84a', snow: '#fff6ea', dim: '#cbbfe0', ink: '#1c1230' }, MID = W / 2, ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)), TC = ['#ff5a4d', '#4cc36a'];
export const nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
export const WHAT: Record<string, string> = { downs: 'Hills, loops and hedge clippers', pier: 'Cannons, bumpers and fans', pass: 'It is slippery', works: 'She wants your fur' };
/** who is in front: home first, then by how far */
export const order = (l: { p: PubPlayer; r: Runner }[]) => l.slice().sort((a, b) => (a.p.time || 1e6 - a.r.x / 1e3) - (b.p.time || 1e6 - b.r.x / 1e3));
/** words painted once and kept */
export function label(g: G2, s: string, x: number, y: number, px: number, c: string, al: 'left' | 'center' | 'right', z: number, font = `${px}px ${DISP}`) { g.font = font; const w = Math.ceil(g.measureText(s).width) + px * 0.5, x0 = al === 'left' ? -px * 0.25 : al === 'right' ? -w + px * 0.25 : -w / 2; g.save(); g.translate(Math.round(x * z) / z, Math.round(y * z) / z); sprite(g, 'w' + s + '|' + font + c + al, x0, -px * 1.1, w, px * 1.5, z, a => words(a, s, 0, 0, px, c, al, 1700, font)); g.restore(); }
export const badge = (g: G2, who: number, hue: string, x: number, y: number, s: number, z: number) => { g.save(); g.translate(Math.round(x * z) / z, Math.round(y * z) / z); sprite(g, 'f' + who + hue + s, 0, 0, s, s, z, a => face(a, who, hue, s)); g.restore(); };
/** a line from start to finish with everybody on it */
export function track(g: G2, v: View, l: { p: PubPlayer; r: Runner }[], x: number, y: number, w: number, s: number, z: number, me = '') {
  const Z = zones()[v.zone]; rr(g, x - 6, y - 7, w + 12, 14, 7); g.fillStyle = C.ink; g.fill(); rr(g, x - 3, y - 4, w + 6, 8, 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.fillStyle = C.gold; g.fillRect(x + w - 3, y - 13, 6, 26);
  for (const o of order(l).reverse().sort((a, b) => +(a.p.rid === me) - +(b.p.rid === me))) badge(g, o.p.who, hueOf(v, o.p), x + w * Math.max(0, Math.min(1, (o.r.x - Z.start[0]) / (Z.finish - Z.start[0]))) - s / 2, y - s / 2, s, z);
}
export type Cell = [number, number, number, number, number];
/** what each player's window is: x, y, width, height, zoom */
export function cells(n: number): Cell[] {
  if (n <= 1) return [[0, 0, W, H, 0.8]]; if (n === 2) return [0, 1].map(i => [0, i * 540, W, 540, 0.64] as Cell); const c = n <= 4 ? 2 : n <= 6 ? 3 : 4, w = W / c, z = [0, 0, 0.52, 0.46, 0.4][c]; return Array.from({ length: c * 2 }, (_, i) => [(i % c) * w, Math.floor(i / c) * 540, w, 540, z] as Cell);
}

export class PeltTv implements TvGame<View> {
  start = SCENE; eyes: Record<string, Eye> = {}; pic: HTMLImageElement | null = null; was: View | null = null; evn = -1; at = ''; private on = false; private boss = false; private left = 99;
  constructor(public feed: Feed) {}
  music = (v: View) => tune(v, this.boss || (v.ending && v.phase.k === 'run'));
  live(d: any, at: number) { this.feed.hear(d, at); }
  rate = () => (this.on ? 30 : 0);
  /** phones have the race behind their own gamepad, and need their screens for everything else */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; return k === 'run' || k === 'intro' || me.busy ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    const k = v.phase.k; if (this.was && this.was !== v) turn(v, this.was); this.was = v; this.on = k === 'run' || k === 'intro'; if (k === 'lobby') { this.feed.forget(); this.eyes = {}; this.evn = -1; }
    const hid = g.canvas.width < 80, id = v.stop + k; if (id !== this.at) { this.at = id; if (k === 'intro') for (const e of Object.keys(this.eyes)) this.eyes[e].reset(); }
    const s = here(i.now), Z = zones()[v.zone]; if (this.on) this.left = s && s.w ? s.w.left : this.feed.last ? this.feed.last.l : 99; count(v, i.now, this.left); if (hid) return; // a phone with the race behind its gamepad: it draws and plays that itself
    const S = g.getTransform().a || 1; if (k === 'lobby') { this.lobby(g, v, i, S); return; } if (k === 'result' || k === 'over') { this.table(g, v, i.now - (v.phase as { at: number }).at, S); return; }
    // who is where, and what has happened to them
    const rs: Record<string, Runner> = {}; let n = 0, evs: Ev[] = []; if (s) { for (const r of Object.keys(s.players)) rs[r] = s.players[r].r; n = s.n; if (this.evn < 0) this.evn = s.ev; evs = s.evs.filter(e => e.n > this.evn); this.evn = s.ev; } else { Object.assign(rs, this.feed.at(Z, i.now, true)); n = Math.round(this.feed.step(i.now)); evs = this.feed.fresh.splice(0); }
    const all = v.players.filter(p => rs[p.rid]).map(p => ({ p, r: rs[p.rid] })), rank = order(all); let seen = all.filter(o => !o.p.bot); if (!seen.length) seen = rank.slice(0, 1); const cs = cells(seen.length); this.boss = all.some(o => !!o.r.boss && o.r.hp > 0); g.fillStyle = C.ink; g.fillRect(0, 0, W, H); if (!all.length) return;
    for (const e of evs) { const o = seen.filter(q => q.p.rid === e.r)[0]; if (!o) continue; (this.eyes[e.r] || (this.eyes[e.r] = new Eye())).hear(e, Z); hear(e, seen.length > 4 && ['jump', 'land', 'roll', 'skid', 'bell', 'wind'].indexOf(e.k) >= 0); }
    const snapTo = (x: number) => Math.round(x * S) / S, two = seen.length > 1;
    seen.forEach((o, j) => {
      const [cx, cy, cw, ch, zoom] = cs[j], x = snapTo(cx), y = snapTo(cy), w = snapTo(cx + cw) - x, h = snapTo(cy + ch) - y, eye = this.eyes[o.p.rid] || (this.eyes[o.p.rid] = new Eye()), hue = hueOf(v, o.p); eye.draw(g, v.zone, v, o.r, all, n, i.dt, x, y, w, h, zoom, S, o.p.rid);
      const wide = cw > 700, b = two ? (wide ? 64 : 54) : 84, tx = x + 16, ty = y + (y ? 34 : two ? 12 : 16); badge(g, o.p.who, hue, tx, ty, b, S); label(g, o.p.name, tx + b + 10, ty + b * 0.42, b * 0.44, hue, 'left', S, `800 ${Math.round(b * 0.44)}px ${TEXT}`); label(g, `${o.r.bells} bell${o.r.bells === 1 ? '' : 's'}${o.r.gold ? `, ${o.r.gold} gold` : ''}`, tx + b + 10, ty + b * 0.92, Math.round(b * 0.42), C.gold, 'left', S); label(g, nth(rank.indexOf(o) + 1), x + w - 22, ty + b * 0.78, Math.round(b * 0.86), rank.indexOf(o) ? C.snow : C.gold, 'right', S);
      if (o.p.time) label(g, 'Home!', x + w / 2, y + h * 0.4, wide ? 78 : 58, '#8df07f', 'center', S); else eye.shout(g, x + w / 2, y + h * 0.3, two ? (wide ? 46 : 36) : 66, w - 30); if (!o.p.online && !o.p.bot) label(g, 'Computer is playing until you are back', x + w / 2, y + h - 40, 24, C.snow, 'center', S, `800 24px ${TEXT}`);
    });
    // the lines between, everybody's progress, and the places in a cell nobody needs
    if (two) { g.fillStyle = C.ink; const c = cs.length > 2 ? cs.length / 2 : 1; for (let q = 1; q < c; q++) g.fillRect(snapTo((W / c) * q) - 3, 0, 6, H); g.fillRect(0, 512, W, 56); track(g, v, all, 70, 540, W - 140, 48, S); } else track(g, v, all, 560, 54, 800, 54, S, seen[0].p.rid);
    if (cs.length - seen.length > 0) this.places(g, v, rank, cs[seen.length], S); const left = Math.max(0, Math.ceil(this.left)); if (k === 'run' && (v.ending || left <= 30)) label(g, `${left} seconds left`, MID, two ? 488 : 146, 46, left <= 10 ? '#ff8f7a' : C.snow, 'center', S);
    if (k === 'intro') this.intro(g, v, v.begin - i.now); else if (i.now - v.begin < 900) words(g, 'GO!', MID, 590, 210, '#8df07f');
  }
  private places(g: G2, v: View, l: { p: PubPlayer; r: Runner }[], [x, y, w, h]: Cell, S: number) { const t = y ? 34 : 6, rh = Math.min(66, (h - t - 70) / l.length); g.fillStyle = C.ink; g.fillRect(x + 3, y + t, w - 3, h - t); label(g, NAMES[v.zone], x + w / 2, y + t + 42, 32, C.gold, 'center', S); l.forEach((o, i) => { const q = y + t + 62 + i * rh, m = q + rh / 2, z = Math.min(54, rh - 6); label(g, String(i + 1), x + 44, m + 11, 30, i ? C.snow : C.gold, 'center', S); badge(g, o.p.who, hueOf(v, o.p), x + 74, m - z / 2, z, S); g.textAlign = 'left'; g.fillStyle = hueOf(v, o.p); g.font = `800 28px ${TEXT}`; g.fillText(o.p.name, x + 142, m + 10, w - 300); g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `800 25px ${TEXT}`; g.fillText(o.p.time ? o.p.time.toFixed(1) + 's' : '', x + w - 24, m + 9); }); }
  private intro(g: G2, v: View, t: number) { const n = Math.ceil(t / 1000), id = zones()[v.zone].id; if (n > 3) { g.fillStyle = 'rgba(28,18,48,.8)'; g.fillRect(0, 390, W, 270); words(g, v.stops.length > 1 ? `Zone ${v.stop + 1} of ${v.stops.length}` : 'Ready?', MID, 452, 38, C.snow, 'center', 1700, `800 38px ${TEXT}`); words(g, NAMES[v.zone], MID, 556, 110, C.gold); const b = v.best[id]; words(g, WHAT[id] + (b ? `. Best: ${b.who}, ${b.t.toFixed(1)}s` : ''), MID, 624, 36, C.snow, 'center', 1700, `800 36px ${TEXT}`); } else if (n > 0) words(g, String(n), MID, 610, 230 + (1 - (t / 1000 - (n - 1))) * 50, ['#8df07f', C.gold, '#ff7a6b'][n - 1]); }

  // ---------- how it went ----------
  private table(g: G2, v: View, t: number, S: number) {
    const end = v.phase.k === 'over', tm = v.sides, l = v.players.slice().sort((a, b) => (end ? b.pts - a.pts : b.got - a.got)), sum = [0, 1].map(s => v.players.filter(p => p.side === s).reduce((a, p) => a + (end ? p.pts : p.got), 0)), top = l.filter(p => (end ? p.pts : p.got) === (end ? l[0].pts : l[0].got)), won = !tm ? -2 : sum[0] === sum[1] ? -1 : sum[0] > sum[1] ? 0 : 1; this.back(g, 0.7);
    words(g, won > -1 ? `${tm![won as 0 | 1]} ${end ? 'win it all' : 'win the zone'}!` : won === -1 ? 'A draw!' : `${top.map(p => p.name).join(' and ')} ${top.length > 1 ? 'win' : 'wins'}${end ? ' it all' : ''}!`, MID, 126, 86, won >= 0 ? TC[won] : won === -1 ? C.snow : hueOf(v, top[0])); words(g, end ? (tm ? `${tm[0]} ${sum[0]}, ${tm[1]} ${sum[1]}` : 'The final scores') : `${NAMES[v.zone]}${tm ? `: ${tm[0]} ${sum[0]}, ${tm[1]} ${sum[1]}` : ''}`, MID, 190, 36, C.snow, 'center', 1700, `800 36px ${TEXT}`);
    const x = 540, w = 1310, rh = Math.min(98, 740 / l.length), y0 = 230; g.fillStyle = C.panel; rr(g, x, y0, w, rh * l.length + 28, 26); g.fill(); const stars = (tm ? l.filter(p => won < 0 || p.side === won) : top).slice(0, 3); stars.forEach((p, i) => { const z = stars.length > 1 ? 300 : 430; badge(g, p.who, hueOf(v, p), 270 - z / 2, (stars.length > 1 ? 215 + i * 275 : 420) - Math.abs(Math.sin(t / 260 + i)) * 24, z, S); });
    l.forEach((p, i) => { const m = y0 + 14 + rh * (i + 0.5), z = Math.min(82, rh - 8); g.globalAlpha = ease((t - 150 - i * 90) / 350); const val = (q: PubPlayer) => (end ? q.pts : q.got); g.textAlign = 'center'; g.fillStyle = i ? C.snow : C.gold; g.font = `${rh * 0.46}px ${DISP}`; g.fillText(String(l.filter(q => val(q) > val(p)).length + 1), x + 54, m + rh * 0.17); badge(g, p.who, hueOf(v, p), x + 100, m - z / 2, z, S); g.textAlign = 'left'; g.fillStyle = hueOf(v, p); g.font = `800 37px ${TEXT}`; g.fillText(p.name, x + 200, m + 13, 320); g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `800 28px ${TEXT}`;
      if (end) g.fillText(p.won ? `${p.won} zone${p.won > 1 ? 's' : ''} won` : '', x + 900, m + 11); else { g.fillText(p.time ? `${nth(p.place)}, ${p.time.toFixed(1)}s` : 'Not home', x + 720, m + 11); g.fillText(`${p.bells} bell${p.bells === 1 ? '' : 's'}${p.gold ? `, ${p.gold} gold` : ''}`, x + 965, m + 11); g.fillStyle = C.gold; g.fillText(`+${p.got}`, x + 1100, m + 11); } g.fillStyle = C.gold; g.font = `${Math.min(50, rh * 0.52)}px ${DISP}`; g.fillText(String(p.pts), x + w - 36, m + rh * 0.18); }); g.globalAlpha = 1; if (!end) words(g, v.stop + 1 < v.stops.length ? `Next: ${NAMES[v.stops[v.stop + 1]]}. Change your animal on your phone` : 'The final scores are next', MID, 1046, 32, C.snow, 'center', 1700, `800 32px ${TEXT}`);
  }
  private back(g: G2, dark: number) { if (!this.pic) { this.pic = new Image(); this.pic.src = sceneUrl(SCENE); } g.fillStyle = PLACES.downs.dark; g.fillRect(0, 0, W, H); if (this.pic.complete && this.pic.naturalWidth) put(g, this.pic, 0, 0, W, H); g.fillStyle = `rgba(28,18,48,${dark})`; g.fillRect(0, 0, W, H); }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo, S: number) {
    this.back(g, 0.52); const Q = 1238, QW = 658, n = v.players.length; words(g, 'Full Pelt!', 622, 150, 116, C.gold, 'center', 1140); words(g, 'Run. Roll. Don’t look down.', 622, 214, 36, C.snow, 'center', 1140, `800 36px ${TEXT}`);
    g.fillStyle = C.panel; rr(g, 48, 250, 1148, 730, 26); g.fill(); if (!n) { g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 38px ${TEXT}`; wrap(g, 'Scan the code with your phone. It turns into your gamepad.', 622, 470, 900, 54); WHO.forEach((_, k) => badge(g, k, '#ffc84a', 90 + k * 135, 660, 120, S)); }
    v.players.forEach((p, k) => { const px = 74 + Math.floor(k / 4) * 560, y = 268 + (k % 4) * 174, hue = hueOf(v, p); g.fillStyle = 'rgba(255,255,255,.07)'; rr(g, px, y, 536, 160, 22); g.fill(); g.fillStyle = hue; g.fillRect(px, y + 22, 8, 116); badge(g, p.who, hue, px + 22, y + 14, 132, S); g.textAlign = 'left'; g.fillStyle = hue; g.font = `800 38px ${TEXT}`; g.fillText(p.name, px + 178, y + 58, 340); g.fillStyle = C.snow; g.font = `800 25px ${TEXT}`; g.fillText(`${WHO[p.who].name} ${WHO[p.who].kind}`, px + 178, y + 97, 344); g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`; g.fillText((v.sides ? v.sides[p.side] + '. ' : '') + (p.bot ? LEVELS[p.level] + ' computer' : p.help ? 'With a helping hand' : ''), px + 178, y + 134, 340); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill(); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `76px ${DISP}`; g.fillText(i.code, Q + 318, 190, 320); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 252, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${n} of 8 players`, Q + 322, 296); } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
