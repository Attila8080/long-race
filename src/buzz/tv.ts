// The TV shows the race as television would: one camera that cuts from drone to drone and spots round the room, with the order down the side and a map.
// One view rather than eight small ones, because that is what a TV's chip can draw, and because the pilots have their own on their phones.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { badge, act as figure } from '../party/cast';
import { low } from '../party/light';
import { sceneUrl } from '../party/start';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import type { V3 } from './model';
import type { Cam } from './draw';
import { course, type Course } from './course';
import { room } from './fly';
import { ITEMS, T, clock, type PubPlayer, type View } from './engine';
import { Bits, Tracks, behind, clockOf, flyer, hue, lookAt, nth, sceneOf, theWorld } from './show';
import { air, lights, sounds, tune } from './sound';
import { SCENE } from './scene';

const C = { panel: 'rgba(22,16,44,.84)', gold: '#ffc933', snow: '#fff8ee', dim: '#c9bfe2', ink: '#1a1230', red: '#ff5a4d' }, DISP = "'Bungee', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MID = W / 2;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
/** places in the room with a good view */
const SPOTS: V3[] = [[-1.55, 1.75, -1.5], [1.75, 1.9, 1.7], [-1.45, 1.85, 1.9], [0.3, 2.1, -2.1], [0, 2.25, 0.2], [-2.7, 1.8, 0.2], [0.9, 1.9, 3.2], [-0.4, 1.75, 3.4], [1.8, 2.1, -0.6], [-0.5, 1.3, -1.4]];

export class BuzzTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; tracks = new Tracks(300); bits = new Bits(); cam: Cam | null = null; shot = { who: '', kind: 0, spot: 0, till: 0 }; at = ''; pic: HTMLImageElement | null = null; turn = 0; notes = 0; toast: { t: string; c: string; at: number }[] = [];
  frame(_v: View, me: Watcher): Rect | null { return me.busy ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before); this.hear(v, i.now); this.before = v; } lights(v, i.now, v.until);
    if (g.canvas.width < 80) return; // a phone whose pilot is busy flying: only the sounds are wanted
    const ph = v.phase; if (ph.k === 'lobby') { this.lobby(g, v, i); return; } const t = i.now - ph.at;
    this.world(g, v, i.now, i.dt); if (ph.k === 'intro') this.intro(g, v, t); else if (ph.k === 'result' || ph.k === 'over') this.table(g, v, t, i.now); else this.race(g, v, i.now);
  }
  hear(v: View, now: number) {
    this.tracks.hear(v); const id = v.phase.k + v.race; if (id !== this.at) { this.at = id; this.shot.till = 0; this.cam = null; if (v.phase.k === 'intro') this.bits = new Bits(); } const top = v.notes.length ? v.notes[v.notes.length - 1].n : 0; if (!this.before || top < this.notes) this.notes = this.before ? 0 : top;
    for (const n of v.notes) { if (n.n <= this.notes) continue; this.notes = n.n; const nm = (r: string) => { const p = v.players.filter(q => q.rid === r)[0]; return p ? p.name : 'Somebody'; }, p = v.players.filter(q => q.rid === (n.on || n.by))[0]; const s = n.k === 'snow' ? `${ITEMS.snow.icon} ${nm(n.by)} snowballs ${nm(n.on)}!` : n.k === 'miss' ? `${ITEMS.shield.icon} ${nm(n.on)}'s bubble stops ${nm(n.by)}'s snowball` : n.k === 'fin' ? `🏁 ${nm(n.by)} is home, ${nth(p ? p.place : 1)}` : n.k === 'turbo' ? `${ITEMS.turbo.icon} ${nm(n.by)} lights the turbo` : ''; if (s) this.toast.push({ t: s, c: p ? hue(v, p) : C.gold, at: now }); if (this.toast.length > 3) this.toast.shift(); if (n.k === 'snow' && p) { this.shot = { who: p.rid, kind: 0, spot: 0, till: now + 3000 }; const q = this.tracks.at(p.rid, now); if (q) this.bits.burst([q[0], q[1], q[2]], 24, [[0.9, 0.95, 1]], 0.6, 0.022, 1.1); } }
  }

  // ---------- the camera ----------
  /** is there a clear line from here to there? */
  sees(a: V3, b: V3, t: number) { const S = room(), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); for (let q = 0.05; q < L - 0.08; ) { const m = S.at(a[0] + (d[0] / L) * q, a[1] + (d[1] / L) * q, a[2] + (d[2] / L) * q, t, 0.5); if (m < 0.015) return false; q += Math.max(0.03, m); } return true; }
  pick(v: View, now: number, t: number, fl: { rid: string; f: { p: V3 } }[]) {
    const up = v.players.filter(p => !p.fin).sort((a, b) => a.place - b.place), l = up.length ? up : v.players; this.turn++;
    // the leader every other time, otherwise each of the rest, people before computers
    const rest = l.slice(1).sort((a, b) => +a.bot - +b.bot), p = this.turn % 2 || !rest.length ? l[0] : rest[(this.turn >> 1) % Math.min(rest.length, 4)], f = fl.filter(x => x.rid === p.rid)[0]; let kind = [0, 2, 1, 0, 2][this.turn % 5], spot = 0;
    if (kind === 2 && f) { const c = course(v.course), q = c.on(p.d + 0.8).p, best = SPOTS.map((s, n) => ({ n, d: Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]) })).filter(x => x.d > 0.5 && x.d < 2.2 && this.sees(SPOTS[x.n], q, t) && this.sees(SPOTS[x.n], f.f.p, t)).sort((a, b) => a.d - b.d)[0]; if (best) spot = best.n; else kind = 0; }
    this.shot = { who: p.rid, kind, spot, till: now + (kind === 2 ? 3600 : 5600) }; this.cam = null;
  }
  world(g: G2, v: View, now: number, dt: number) {
    const Wd = theWorld(), c = course(v.course), t = clockOf(v, now), ph = v.phase, small = low() ? 960 : 1280, wide = Math.min(small, g.canvas.width); if (Wd.cv.parentNode) Wd.cv.parentNode.removeChild(Wd.cv); if (Wd.cv.width !== wide || Wd.cv.height !== Math.round(wide * 0.5625)) { Wd.cv.width = wide; Wd.cv.height = Math.round(wide * 0.5625); }
    if (!Wd.ready) { const im = this.still(); if (im) g.drawImage(im, 0, 0, W, H); else { g.fillStyle = '#1b1433'; g.fillRect(0, 0, W, H); } if (Wd.failed) { g.fillStyle = 'rgba(12,8,26,.6)'; g.fillRect(0, 0, W, H); this.map(g, v, now, c, 610, 190, 700, 720); } return; }
    const fl = v.players.map(p => { const s = this.tracks.at(p.rid, now); return s ? { rid: p.rid, f: flyer(v, p, s, now) } : null; }).filter((x): x is NonNullable<typeof x> => !!x); this.bits.move(dt, fl); let cam: Cam, who = v.players.slice().sort((a, b) => a.place - b.place)[0];
    if (ph.k === 'intro') { const k = Math.min(1, (now - ph.at) / T.intro), a = c.on(c.len * k), b = c.on(c.len * k + 0.75); cam = lookAt([a.p[0], a.p[1] + 0.16, a.p[2]], b.p, 0.95); }
    else if (ph.k === 'result' || ph.k === 'over') { const a = now / 9000, e: V3 = [-0.35 + Math.sin(a) * 1.0, 1.95 + Math.sin(a * 0.7) * 0.12, -1.75 + Math.cos(a) * 0.2]; cam = lookAt(e, [0.1, 1.0, 0.5], 0.9); }
    else if (ph.k === 'grid') { const k = Math.min(1, (now - ph.at) / T.grid), s = c.on(0), q = c.on(-0.45).p, r: V3 = [s.dir[2], 0, -s.dir[0]]; cam = lookAt([q[0] + r[0] * (0.42 - k * 0.3) + s.dir[0] * 0.55, q[1] + 0.16, q[2] + r[2] * (0.42 - k * 0.3) + s.dir[2] * 0.55], [q[0], q[1] + 0.01, q[2]], 0.8); }
    else {
      const shown = v.players.filter(p => p.rid === this.shot.who)[0]; if (now > this.shot.till || !shown || (shown.fin && this.shot.till - now > 1500 && v.players.some(p => !p.fin))) this.pick(v, now, t, fl);
      who = v.players.filter(p => p.rid === this.shot.who)[0] || who; const f = fl.filter(x => x.rid === who.rid)[0].f, last = this.cam, e = Math.min(1, dt * 5), mix = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * e;
      if (this.shot.kind === 2) { const s = SPOTS[this.shot.spot], far = Math.hypot(s[0] - f.p[0], s[1] - f.p[1], s[2] - f.p[2]); cam = lookAt(s, f.p, Math.max(0.3, Math.min(0.95, 0.75 / Math.max(0.6, far)))); if (last) cam = { ...cam, yaw: mix(last.yaw, cam.yaw), pitch: mix(last.pitch, cam.pitch) }; if (far > 3.2 || (this.shot.till - now < 2600 && !this.sees(s, f.p, t))) this.shot.till = 0; }
      else { const y = last ? mix(last.yaw, f.yaw) : f.yaw, front = this.shot.kind === 1; if (front) { const q = f.yaw + 0.5, b = behind(f.p, q + Math.PI, 0.1, 0.42, 0.06, t, 0.8); cam = lookAt(b.p, [f.p[0], f.p[1] + 0.01, f.p[2]], 0.8); if (last) for (let n = 0; n < 3; n++) cam.p[n] = last.p[n] + (cam.p[n] - last.p[n]) * Math.min(1, dt * 9); cam = lookAt(cam.p, f.p, 0.8); } else cam = behind(f.p, y, 0.2, 0.42, 0.14, t, 0.92, -f.roll * 0.12); }
      this.cam = cam;
    }
    const lead = fl.filter(x => x.rid === who.rid)[0]; Wd.draw(cam, sceneOf(v, c, t, fl, ph.k === 'race' || ph.k === 'grid' ? who.g : 0, this.bits), lead ? lead.f.p : null); g.drawImage(Wd.cv, 0, 0, W, H);
    if (ph.k === 'race' || ph.k === 'grid') for (const x of fl) { const p = v.players.filter(q => q.rid === x.rid)[0], q = Wd.on([x.f.p[0], x.f.p[1] + 0.075, x.f.p[2]]); if (q.w < 0.12 || q.w > 4.5 || q.x < 0.02 || q.x > 0.98 || q.y < 0.04 || q.y > 0.97) continue; const s = Math.max(24, Math.min(44, 30 / Math.sqrt(q.w))); this.out(g, p.name, q.x * W, q.y * H, s, hue(v, p), `800 ${s}px ${TEXT}`); }
  }
  still() { if (!this.pic) { this.pic = new Image(); this.pic.src = sceneUrl(SCENE); } return this.pic.complete && this.pic.naturalWidth ? this.pic : null; }

  // ---------- words ----------
  out(g: G2, s: string, x: number, y: number, px: number, c: string, font = `${px}px ${DISP}`, al: CanvasTextAlign = 'center', most = 1700) { g.font = font; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(5, px * 0.17); g.strokeStyle = 'rgba(16,10,34,.8)'; g.strokeText(s, x, y, most); g.fillStyle = c; g.fillText(s, x, y, most); }
  intro(g: G2, v: View, t: number) {
    const a = ease(t / 500), c = course(v.course); g.globalAlpha = a; g.fillStyle = 'rgba(16,10,34,.62)'; g.fillRect(0, 700, W, 270); this.out(g, v.races > 1 ? `Race ${v.race + 1} of ${v.races}` : 'The race', MID, 762, 40, C.snow, `800 40px ${TEXT}`); this.out(g, c.name, MID, 870, 110, C.gold); this.out(g, `${v.laps} lap${v.laps > 1 ? 's' : ''}. ${c.what}.`, MID, 936, 38, C.snow, `800 38px ${TEXT}`); g.globalAlpha = 1;
    if (v.players.some(p => !p.bot)) this.out(g, 'Pilots, look at your phones', MID, 90, 50, C.snow);
  }
  race(g: G2, v: View, now: number) {
    const ph = v.phase as { k: string; at: number }, l = v.players.slice().sort((a, b) => a.place - b.place), c = course(v.course), rh = 70; g.fillStyle = C.panel; rr(g, 26, 26, 400, l.length * rh + 90, 26); g.fill(); g.textAlign = 'left'; g.fillStyle = C.gold; g.font = `34px ${DISP}`; const top = l[0], lap = Math.min(v.laps, 1 + Math.floor(Math.max(0, top.g - 1) / c.rings.length)); g.fillText(`Lap ${lap} of ${v.laps}`, 50, 76, 230); g.textAlign = 'right'; g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(ph.k === 'race' ? clock(Math.max(0, now - ph.at)) : '0.0', 402, 76);
    l.forEach((p, i) => { const y = 100 + i * rh, m = y + rh / 2, on = this.shot.who === p.rid && ph.k === 'race'; if (on) { g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, 34, y + 2, 384, rh - 4, 16); g.fill(); } g.textAlign = 'center'; g.fillStyle = i ? C.snow : C.gold; g.font = `34px ${DISP}`; g.fillText(String(p.place), 64, m + 12); g.globalAlpha = p.online ? 1 : 0.45; badge(g, p.icon, hue(v, p), 120, m + 4, 25); g.globalAlpha = 1; g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 29px ${TEXT}`; g.fillText(p.name, 160, m + 10, p.fin || p.snow > now || p.shield > now || p.turbo > now || p.elf ? 150 : 240); g.textAlign = 'right'; g.font = `800 26px ${TEXT}`; g.fillStyle = C.gold; const s = p.fin ? clock(p.fin) : p.snow > now ? ITEMS.snow.icon : p.turbo > now ? ITEMS.turbo.icon : p.shield > now ? ITEMS.shield.icon : p.elf ? 'elf flying' : ''; if (s) g.fillText(s, 404, m + 10, 92); });
    this.map(g, v, now, c, W - 356, 26, 330, 380);
    if (ph.k === 'grid') { const n = Math.ceil((v.until - now) / 1000); if (n <= 3 && n > 0) { const k = 1 - ((v.until - now) / 1000 - (n - 1)); this.out(g, String(n), MID, 600, 260 + k * 60, ['#7de05a', '#ffb21e', '#ff5a4d'][n - 1]); } else this.out(g, 'On the line…', MID, 980, 70, C.snow); } else if (now - ph.at < 1100) this.out(g, 'GO!', MID, 600, 330, '#7de05a');
    if (v.until && ph.k === 'race') this.out(g, `${Math.max(0, Math.ceil((v.until - now) / 1000))} seconds left`, MID, 76, 46, C.gold);
    const w = v.players.filter(p => p.rid === this.shot.who)[0]; if (w && ph.k === 'race') { g.fillStyle = C.panel; rr(g, 26, 950, 430, 96, 26); g.fill(); badge(g, w.icon, hue(v, w), 84, 1003, 34); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `34px ${DISP}`; g.fillText(w.name, 136, 996, 300); g.fillStyle = hue(v, w); g.font = `800 26px ${TEXT}`; g.fillText(w.fin ? `Home in ${clock(w.fin)}` : `${nth(w.place)} place`, 136, 1030, 300); }
    this.toast = this.toast.filter(x => now - x.at < 3400 && now >= x.at - 1000); this.toast.forEach((x, i) => { const a = Math.min(ease((now - x.at) / 250), (3400 - (now - x.at)) / 400), y = 130 + i * 68 + (v.until ? 0 : -60); g.globalAlpha = Math.max(0, Math.min(1, a)); g.font = `800 34px ${TEXT}`; const tw = Math.min(900, g.measureText(x.t).width); g.fillStyle = C.panel; rr(g, MID - tw / 2 - 30, y - 42, tw + 60, 58, 29); g.fill(); g.textAlign = 'center'; g.fillStyle = x.c; g.fillText(x.t, MID, y, 900); g.globalAlpha = 1; });
  }
  map(g: G2, v: View, now: number, c: Course, x: number, y: number, w: number, h: number) {
    g.fillStyle = C.panel; rr(g, x, y, w, h, 26); g.fill(); let x0 = 9, x1 = -9, z0 = 9, z1 = -9; const pts: V3[] = []; for (let d = 0; d < c.len; d += 0.12) { const p = c.on(d).p; pts.push(p); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const k = Math.min((w - 60) / (x1 - x0), (h - 60) / (z1 - z0)), at = (p: ArrayLike<number>): [number, number] => [x + w / 2 + (p[0] - (x0 + x1) / 2) * k, y + h / 2 + (p[2] - (z0 + z1) / 2) * k]; g.save(); g.beginPath(); g.rect(x + 8, y + 8, w - 16, h - 16); g.clip(); const a = at([-0.55, 0, -1.6]), b = at([0.55, 0, 1.2]); g.fillStyle = 'rgba(255,255,255,.13)'; rr(g, a[0], a[1], b[0] - a[0], b[1] - a[1], 0.3 * k); g.fill(); const tr = at([1.45, 0, -2]); g.fillStyle = 'rgba(80,190,100,.5)'; g.beginPath(); g.arc(tr[0], tr[1], 0.42 * k, 0, 7); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,248,238,.75)'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => { const q = at(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke(); const s = at(c.rings[0].p); g.fillStyle = C.gold; g.fillRect(s[0] - 12, s[1] - 4, 24, 8);
    v.players.slice().sort((p, q) => q.place - p.place).forEach(p => { const f = this.tracks.at(p.rid, now); if (!f) return; const q = at(f); g.fillStyle = hue(v, p); g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.arc(q[0], q[1], p.place === 1 ? 15 : 12, 0, 7); g.fill(); g.stroke(); });
  }
  table(g: G2, v: View, t: number, now: number) {
    const over = v.phase.k === 'over', l = v.players.slice().sort((a, b) => (over ? b.pts - a.pts || a.place - b.place : a.place - b.place)), top = over ? l.filter(p => p.pts === l[0].pts) : l.slice(0, 1), cup = v.races > 1, names = top.map(p => p.name).join(' and '); g.fillStyle = 'rgba(16,10,34,.55)'; g.fillRect(0, 0, W, H);
    this.out(g, !top[0].fin && !over ? "Time's up!" : `${names} ${top.length > 1 ? 'win' : 'wins'}!`, MID, 140, 100, hue(v, top[0])); this.out(g, over ? (cup ? 'Champion of all three courses' : `${course(v.course).name}, ${v.laps} laps`) : `${course(v.course).name}${cup ? `, race ${v.race + 1} of ${v.races}` : ''}`, MID, 204, 38, C.snow, `800 38px ${TEXT}`);
    const x = 560, w = 1280, rh = Math.min(94, 690 / l.length), y0 = 240; g.fillStyle = C.panel; rr(g, x, y0, w, rh * l.length + 28, 28); g.fill(); top.slice(0, 2).forEach((p, i) => figure(g, p.icon, hue(v, p), 'happy', 290 - i * 60 + (top.length > 1 ? 60 : 0), 900, 560, now, i, true));
    l.forEach((p, i) => { const a = ease((t - 200 - i * 110) / 400), y = y0 + 14 + rh * i, m = y + rh / 2; g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = i ? C.snow : C.gold; g.font = `${rh * 0.5}px ${DISP}`; g.fillText(String(over ? l.filter(q => q.pts > p.pts).length + 1 : i + 1), x + 60, m + rh * 0.18); badge(g, p.icon, hue(v, p), x + 150, m + 4, Math.min(36, rh / 2 - 8)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(p.name, x + 215, m + 13, 440); g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText(over ? (p.won ? `${p.won} race${p.won > 1 ? 's' : ''} won` : '') : p.fin ? clock(p.fin) : 'still flying', x + 890, m + 12); if (!over) { g.fillStyle = C.gold; g.fillText(p.got ? `+${p.got}` : '', x + 1030, m + 12); } g.fillStyle = C.gold; g.font = `${Math.min(52, rh * 0.56)}px ${DISP}`; g.fillText(String(p.pts), x + w - 40, m + rh * 0.18); g.globalAlpha = 1; });
    if (!over && v.race + 1 < v.races) this.out(g, 'Fewest points starts at the front of the next grid', MID + 240, 1000, 32, C.dim, `800 32px ${TEXT}`);
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    theWorld(); const im = this.still(); if (im) g.drawImage(im, 0, 0, W, H); g.fillStyle = 'rgba(16,10,34,.5)'; g.fillRect(0, 0, W, H); const Q = 1238, QW = 658; this.out(g, 'Buzz the Table', 622, 150, 104, C.gold, undefined, 'center', 1140); this.out(g, 'Tiny drones. Giant relatives. Mind the elbows.', 622, 220, 36, C.snow, `800 36px ${TEXT}`);
    g.fillStyle = C.panel; rr(g, 48, 260, 1148, 720, 26); g.fill(); g.fillStyle = C.gold; rr(g, 60, 272, 1124, 84, 18); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `42px ${DISP}`; g.fillText(v.players.length ? 'Pilots' : 'Pilots wanted', 622, 330);
    if (!v.players.length) { g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; wrap(g, 'Scan the code with your phone. Your phone becomes the window of your own drone, and one thumb flies it.', 622, 500, 900, 52); }
    v.players.forEach((p, k) => { const px = 84 + Math.floor(k / 4) * 560, y = 384 + (k % 4) * 142; badge(g, p.icon, hue(v, p), px + 52, y + 70, 50); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(p.name, px + 122, y + 66, 400); g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText(p.bot ? 'Computer' : ['No autopilot', 'A nudge from the autopilot', 'Autopilot flying along'][p.help], px + 122, y + 102, 400); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', Q + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, Q + 318, 196, 320); g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, Q + 322, 296); }
    else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', Q + QW / 2, 190); }
  }
}
export type { PubPlayer };
