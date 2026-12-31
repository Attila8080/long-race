// Hide Till Dawn on the TV: the town from above while everybody chooses, then the rooms being searched, side by side, lit only by the hunters' torches.
// Draws only from the view everyone may see. Kept light for a TV's small chip: the town and the rooms are painted once, and a torch is one small picture.
import { put } from '../party/light';
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { act as body, badge } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { AWARDS, SEARCH, T, type Clue, type PubNight, type View } from './engine';
import { AT, PLACES, ROADS, clock, route } from './town';
import { best, clueLoud, clueText, storyText } from './info';
import { air, clueSound, pulse, sounds, tune } from './sound';
import { BH, BW, COL, MX, MY, SCENE, along, bag, bend, building, early, edge, forget, room, size, torch, town, van } from './scene';

const C = { panel: 'rgba(6,12,30,.9)', card: '#13214a', gold: '#ffd76a', snow: '#eaf3ff', dim: '#a9bfe6', red: '#ff6a5a', good: '#8fe6a4', ink: '#060b18' };
const DISP = "'Special Elite', 'Courier New', monospace", TEXT = 'Nunito, system-ui, sans-serif', EMO = "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif", FOOT = 948, SIDE = 1400;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** where each room is shown, by how many are being searched */
const FEEDS: [number, number, number, number][][] = [[], [[250, 104, 1420, 830]], [[20, 170, 930, 640], [970, 170, 930, 640]], [[20, 110, 930, 408], [970, 110, 930, 408], [495, 530, 930, 408]], [[20, 110, 930, 408], [970, 110, 930, 408], [20, 530, 930, 408], [970, 530, 930, 408]]];
const SMALL = Array.from({ length: 8 }, (_, i): [number, number, number, number] => [14 + (i % 3) * 634, 104 + Math.floor(i / 3) * 281, 624, 272]);

export class DawnTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; phoneFx = true;
  private before: View | null = null; private at = -1; private near = new Map<string, number>(); private told = -1; private beats = 0; private came = new Map<string, number>();
  /** on a phone with no TV: nothing while its player has something to do, because their own screen has the map or the room */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; if (k === 'choose') return me.busy ? null : [0, 0, SIDE, FOOT]; if (k === 'search') return me.busy ? null : [0, 96, W, 850]; if (k === 'after') return [0, 96, W, 850]; if (k === 'go') return [0, 0, SIDE, FOOT]; return [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) { sounds(v, this.before); this.news(v, this.before, i.now); } this.before = v; } const ph = v.phase, at = 'at' in ph ? ph.at : 0; if (at !== this.at) { this.at = at; this.near.clear(); this.told = -1; this.beats = 0; if (ph.k !== 'after') this.came.clear(); }
    const t = Math.max(0, i.now - at) / v.sec, q = v.night;
    if (ph.k === 'lobby' || !q) { this.lobby(g, v, i); return; }
    switch (ph.k) {
      case 'brief': this.brief(g, v, q, t, i.now); return; case 'choose': case 'go': this.plan(g, v, q, t, i.now); return; case 'search': case 'after': this.search(g, v, q, t, i.now, i.dt); return; case 'dawn': this.dawn(g, v, q, t, i.now); return; default: this.over(g, v, t, i.now);
    }
  }
  /** what this screen has to time for itself: breaths, and doors coming open */
  private news(v: View, was: View, now: number) { const q = v.night, z = was.night; if (!q || !z || q.hour !== z.hour) return; q.puffs.forEach(p => { if (!z.puffs.some(x => x.id === p.id)) this.came.set('p' + p.id, now); }); q.opens.forEach(o => { if (!z.opens.some(x => x.id === o.id)) this.came.set('o' + o.id, now); }); }
  private since(k: string, now: number) { const x = this.came.get(k); return x === undefined ? 99 : (now - x) / 1000; }

  // ---------- pieces ----------
  private glide(k: string, to: number, dt: number, rate = 12) { const x = this.near.has(k) ? this.near.get(k)! : to, y = x + (to - x) * Math.min(1, dt * rate); this.near.set(k, y); return y; }
  private title(g: G2, s: string, x: number, y: number, size: number, fill: string, w = 1700) { g.textAlign = 'center'; fit(g, s, w, size, 30); g.lineJoin = 'round'; g.lineWidth = size * 0.17; g.strokeStyle = C.ink; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
  private say(g: G2, s: string, x: number, y: number, size: number, fill: string, w = 1600, al: CanvasTextAlign = 'center') { g.textAlign = al; g.font = `800 ${size}px ${TEXT}`; g.fillStyle = fill; g.fillText(s, x, y, w); }
  private emoji(g: G2, e: string, x: number, y: number, size: number) { g.font = `${size}px ${EMO}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(e, x, y + size * 0.36); }
  private label(g: G2, s: string, x: number, y: number, size: number, c: string, bg = C.panel) { g.font = `800 ${size}px ${TEXT}`; const w = g.measureText(s).width + size * 1.1; g.fillStyle = bg; rr(g, x - w / 2, y - size * 0.82, w, size * 1.55, size * 0.5); g.fill(); g.fillStyle = c; g.textAlign = 'center'; g.fillText(s, x, y + size * 0.3); }
  private snow(g: G2, now: number, n = 60) { g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < n; i++) { const x = (i * 197 + Math.sin(now / 1600 + i) * 26) % SIDE, y = (i * 113 + (now / (22 + (i % 5) * 7))) % FOOT, r = 1.3 + (i % 4) * 0.7; g.fillRect(x, y, r * 2, r * 2); } }

  // ---------- the town ----------
  private map(g: G2, v: View, q: PubNight, now: number, dark = 0) {
    g.drawImage(town(), 0, 0); const end = v.phase.k === 'dawn';
    q.cams.forEach(c => { const [a, b, m] = bend(ROADS[c]), x = (a[0] + b[0]) / 4 + m[0] / 2, y = (a[1] + b[1]) / 4 + m[1] / 2; g.fillStyle = '#eaf3ff'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); g.strokeStyle = '#ff6a5a'; g.lineWidth = 5; g.stroke(); this.emoji(g, '📷', x, y, 29); });
    PLACES.forEach((p, i) => { const x = MX(p.x), y = MY(p.y); if (p.gate) { const on = end && q.gate === i; g.strokeStyle = on ? C.good : C.gold; g.lineWidth = on ? 8 : 4; g.setLineDash([16, 12]); g.lineDashOffset = -now / 60; g.beginPath(); g.ellipse(x, y + 8, 122, 98, 0, 0, 7); g.stroke(); g.setLineDash([]); } put(g, building(i), x - BW * 0.5, y - BH * 0.6, BW, BH); this.label(g, p.gate ? (end ? (q.gate === i ? `${p.name}: way out` : p.name) : `${p.name}: way out?`) : p.name, x, y + 86, 25, p.gate ? C.gold : C.snow); });
    q.bags.forEach(b => { const x = MX(PLACES[b.p].x) - 82, y = MY(PLACES[b.p].y) + 26; g.drawImage(bag(), x - 27, y - 32, 54, 60); this.say(g, String(b.val), x, y + 18, 25, '#4a2606'); });
    if (dark) { g.fillStyle = `rgba(4,8,24,${dark})`; g.fillRect(0, 0, SIDE, FOOT); }
  }
  private plan(g: G2, v: View, q: PubNight, t: number, now: number) {
    const go = v.phase.k === 'go', drive = clamp(t / (T.go / T.sec) - 0.02, 0, 1); this.map(g, v, q, now); this.snow(g, now);
    const one = q.role.filter(r => r === 0).length === 1 ? q.role.indexOf(0) : -1, hs = q.role.map((r, i) => (r === 1 ? i : -1)).filter(i => i >= 0), stacks = new Map<number, number>();
    hs.forEach(i => { const way = go ? route(q.from[i] < 0 ? q.at[i] : q.from[i], q.at[i]) : [q.at[i]], legs = way.length - 1, u = Math.min(0.999, ease(drive)) * legs, k = Math.floor(u), [x, y] = legs > 0 ? along(way[k], way[k + 1], u - k) : [MX(PLACES[q.at[i]].x), MY(PLACES[q.at[i]].y)], n = stacks.get(q.at[i]) || 0; stacks.set(q.at[i], n + 1); this.van(g, v, i, x + 62 + (n % 2) * 74 * (x > 1100 ? -1 : 1), y + 18 - Math.floor(n / 2) * 60 - (n % 2) * 14, now, go && drive < 1); });
    if (go) hs.forEach(i => early(q.at[i]));
    // what the town gives away, one thing at a time
    if (go) { const k = Math.floor((t * T.sec - T.go) / T.clue), n = Math.min(4, q.clues.length); if (k >= 0) { const s = Math.min(k, n - 1); if (s !== this.told) { this.told = s; clueSound(q.clues[s].k); } for (let j = 0; j <= s; j++) this.ping(g, q.clues[j], now, j === s); this.title(g, clueLoud(q.clues[s]), 700, 60, 58, C.gold, 1300); } else this.title(g, 'The hunters are moving', 700, 60, 58, C.snow, 1300); }
    else { q.old.forEach(c => this.ping(g, c, now, false)); this.title(g, one >= 0 ? `Only ${short(v.players[one].name)} is still hiding` : q.hour ? 'Move, or stay. Then hide' : 'Find a hiding place', 700, 60, 58, C.snow, 1300); }
    this.side(g, v, q, now, go); this.strip(g, v, q, i => (go ? '' : q.in[i] ? 'Ready' : 'Choosing'));
  }
  private van(g: G2, v: View, i: number, x: number, y: number, now: number, moving: boolean) { const flash = Math.floor(now / 260) % 2; if (moving || flash) { g.globalAlpha = 0.35; g.fillStyle = flash ? '#ff4a3a' : '#5a9aff'; g.beginPath(); g.arc(x, y - 22, 36, 0, 7); g.fill(); g.globalAlpha = 1; } g.drawImage(van(COL[i]), x - 54, y - 44 + (moving ? Math.sin(now / 50) * 2 : 0), 108, 81); badge(g, v.players[i].icon, COL[i], x, y - 46, 25); }
  /** something happened here */
  private ping(g: G2, c: Clue, now: number, fresh: boolean) {
    const pt = (i: number): [number, number] => [MX(PLACES[i].x), MY(PLACES[i].y)], u = (now / 900) % 1, col = c.k === 'gone' ? C.gold : C.red; g.lineWidth = fresh ? 9 : 5; g.strokeStyle = col;
    if (c.k === 'prints') { for (let k = 0; k < 9; k++) { const [x, y] = along(c.a, c.b, 0.12 + k * 0.095), on = (Math.floor(now / 170) % 9) === k; g.fillStyle = on && fresh ? '#fff' : '#ff8a5a'; g.beginPath(); g.ellipse(x, y + (k % 2 ? 9 : -9), 10, 6, 0, 0, 7); g.fill(); } return; }
    const [x, y] = c.k === 'cam' ? (() => { const [a, b, m] = bend(ROADS[c.a]); return [(a[0] + b[0]) / 4 + m[0] / 2, (a[1] + b[1]) / 4 + m[1] / 2]; })() : pt(c.a), R = c.k === 'cam' ? 26 : 84; g.globalAlpha = 1 - u; g.beginPath(); g.arc(x, y, R + u * (fresh ? 70 : 26), 0, 7); g.stroke(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); if (c.k !== 'cam') { g.fillStyle = C.snow; g.beginPath(); g.arc(x + 58, y - 66, 29, 0, 7); g.fill(); this.emoji(g, clueText(c)[0], x + 58, y - 66, 34); }
  }
  /** the right-hand side: the time, the clock, and what the hunters have to go on */
  private side(g: G2, v: View, q: PubNight, now: number, go: boolean) {
    g.fillStyle = '#0a1330'; g.fillRect(SIDE, 0, W - SIDE, FOOT); const x = SIDE + 260; this.title(g, clock(q.hour, q.hours), x, 108, 104, C.gold, 480); this.say(g, `Night ${v.n + 1} of ${v.total}`, x, 156, 30, C.dim, 480);
    for (let i = 0; i < q.hours; i++) { const X = x + (i - (q.hours - 1) / 2) * 62; g.fillStyle = i < q.hour ? '#ffd76a' : i === q.hour ? '#fff' : '#223462'; g.beginPath(); g.arc(X, 200, i === q.hour ? 17 : 12, 0, 7); g.fill(); } const last = q.hours - 1 - q.hour; this.say(g, last ? `${last + 1} hours till dawn` : 'The last hour', x, 262, 34, last > 1 ? C.snow : C.red, 480);
    if (!go) { const left = Math.max(0, Math.ceil((v.until - now) / v.sec)); g.fillStyle = C.card; rr(g, SIDE + 30, 290, 460, 122, 26); g.fill(); this.title(g, String(left), x, 384, 92, left <= 5 ? C.red : C.snow); }
    const l = go ? q.clues.slice(0, Math.max(0, Math.floor(((now - this.at) / v.sec) * (T.sec / T.clue) - T.go / T.clue) + 1)) : q.old, y0 = go ? 340 : 470; this.say(g, go ? 'Just now' : 'Last hour', x, y0, 32, C.dim, 480);
    l.slice(0, 5).forEach((c, i) => { const [e, s] = clueText(c), y = y0 + 24 + i * 72; g.fillStyle = C.card; rr(g, SIDE + 24, y, 472, 62, 18); g.fill(); g.fillStyle = C.snow; g.beginPath(); g.arc(SIDE + 60, y + 31, 24, 0, 7); g.fill(); this.emoji(g, e, SIDE + 60, y + 31, 30); this.say(g, s, SIDE + 100, y + 43, 32, C.snow, 384, 'left'); }); if (!l.length && !go) this.say(g, q.hour ? 'Nothing' : 'Nobody has seen a thing', x, y0 + 64, 32, C.snow, 470);
    if (q.told) { g.fillStyle = '#7a1c26'; rr(g, SIDE + 24, 858, 472, 74, 20); g.fill(); this.say(g, 'The hunters know the way out', x, 906, 32, '#fff', 450); } else if (q.hour >= 3) this.say(g, 'Whoever is hiding knows the way out', x, 906, 28, C.gold, 480);
  }
  /** everybody along the bottom */
  private strip(g: G2, v: View, q: PubNight, say: (i: number) => string) {
    g.fillStyle = 'rgba(5,9,24,.97)'; g.fillRect(0, FOOT, W, H - FOOT); const n = v.players.length, w = Math.min(330, 1700 / n), x0 = 14;
    v.players.forEach((p, i) => { const x = x0 + i * w, R = Math.min(42, w * 0.18), hunts = q.role[i] === 1, tw = w - R * 2 - 26; g.globalAlpha = p.online || p.bot ? 1 : 0.45; badge(g, p.icon, COL[i], x + R + 8, FOOT + 74, R); this.say(g, brief(g, p.name, tw), x + R * 2 + 18, FOOT + 58, w < 260 ? 26 : 32, COL[i], tw, 'left'); const s = say(i); this.say(g, hunts ? 'Hunting' : 'Hiding', x + R * 2 + 18, FOOT + 92, w < 260 ? 25 : 28, hunts ? C.red : C.snow, tw, 'left'); if (s) this.say(g, s, x + R * 2 + 18, FOOT + 121, 23, s === 'Ready' ? C.good : C.dim, tw, 'left'); g.globalAlpha = 1; });
  }

  // ---------- the search ----------
  private search(g: G2, v: View, q: PubNight, t: number, now: number, dt: number) {
    g.fillStyle = C.ink; g.fillRect(0, 0, W, H); const after = v.phase.k === 'after', ps = Array.from(new Set(q.torch.map(x => q.at[x[0]]))), feeds = ps.length < 5 ? FEEDS[ps.length] : SMALL, shapes = feeds.map(f => `${f[2]}/${f[3]}`); forget(ps, shapes);
    ps.forEach((p, k) => this.feed(g, v, q, p, feeds[k], now, dt, ps.length === 1)); const got = q.opens.filter(o => o.found.length), new1 = got.filter(o => this.since('o' + o.id, now) < 0.5).length > 0; if (new1) { g.fillStyle = 'rgba(255,244,200,.55)'; g.fillRect(0, 0, W, FOOT); }
    const left = clamp(1 - t / SEARCH); if (!after) { const late = left < 0.35, gap = late ? 0.62 : 1.05, n = Math.floor(t / gap); if (n !== this.beats) { this.beats = n; pulse(n, late); } const u = 1 - ((t / gap) % 1); g.globalAlpha = u * (late ? 0.75 : 0.35); g.drawImage(edge('#a00818'), 0, 0, W, FOOT); g.globalAlpha = 1; }
    this.title(g, after ? (got.length ? `${got.map(o => o.found.map(i => short(v.players[i].name)).join(' and ')).join(' and ')} ${got.reduce((a, o) => a + o.found.length, 0) > 1 ? 'are' : 'is'} found!` : 'They found nobody') : 'Not a sound', 960, 74, 66, after && got.length ? C.red : C.snow, 1100); this.say(g, clock(q.hour, q.hours), 130, 66, 44, C.gold, 220); if (!after) { g.fillStyle = '#1b2a55'; rr(g, 1590, 38, 300, 26, 13); g.fill(); g.fillStyle = left < 0.35 ? C.red : C.gold; rr(g, 1590, 38, Math.max(26, 300 * left), 26, 13); g.fill(); } this.strip(g, v, q, () => '');
  }
  private feed(g: G2, v: View, q: PubNight, p: number, [fx, fy, fw, fh]: [number, number, number, number], now: number, dt: number, one: boolean) {
    const lit = room(p, fw, fh), hs = q.torch.filter(x => q.at[x[0]] === p); g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip(); g.translate(fx, fy); g.fillStyle = '#04070f'; g.fillRect(0, 0, fw, fh); g.globalAlpha = 0.13; g.drawImage(lit, 0, 0); g.globalAlpha = 1;
    hs.forEach(([i, x, y]) => torch(g, lit, fw, fh, this.glide('x' + i, x, dt) * fw, this.glide('y' + i, y, dt) * fh, fh * 0.31, 1)); const o = q.opens.filter(x => x.p === p);
    q.bags.filter(b => b.p === p).forEach(b => { const s = fh * 0.12, x = AT[b.k][0] * fw + size(fw, fh, b.k) * 0.36, y = AT[b.k][1] * fh + size(fw, fh, b.k) * 0.3; g.drawImage(bag(), x - s / 2, y - s * 0.55, s, s * 1.1); this.say(g, String(b.val), x, y + s * 0.32, s * 0.42, '#4a2606'); });
    [...o].sort((a, b) => a.found.length - b.found.length).forEach(d => { const a = this.since('o' + d.id, now), z = size(fw, fh, d.k), x = AT[d.k][0] * fw, y = AT[d.k][1] * fh; if (d.found.length) { torch(g, lit, fw, fh, x, y, z * 0.8, 1); d.found.forEach((j, n) => { const s = z * (1.05 + ease(a / 0.25) * 0.25); g.save(); g.beginPath(); g.rect(x - z * 1.4, y - z * 1.6, z * 2.8, z * 2.08); g.clip(); body(g, v.players[j].icon, COL[j], 'sad', x + (n - (d.found.length - 1) / 2) * z * 0.6 + Math.sin(now / 40) * (a < 1.5 ? 5 : 1), y + z * 0.62, s, now, j); g.restore(); }); this.label(g, 'Found!', x, y - z * 0.62, fh * 0.085, '#fff', '#b01c2a'); } else { g.fillStyle = 'rgba(2,4,12,.72)'; g.beginPath(); g.ellipse(x, y, z * 0.42, z * 0.46, 0, 0, 7); g.fill(); this.label(g, 'Empty', x, y, fh * 0.07, C.dim); } });
    // breath, white in the cold air
    q.puffs.filter(x => x.p === p).forEach(x => { const a = this.since('p' + x.id, now); if (a > 2.2) return; const u = a / 2.2, X = AT[x.k][0] * fw, Y = AT[x.k][1] * fh; g.globalAlpha = (1 - u) * 0.9; g.fillStyle = '#e8f4ff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(X + (k - 2.5) * fh * 0.035 * (1 + u), Y - fh * 0.1 - u * fh * (0.12 + (k % 3) * 0.03), fh * (0.02 + u * 0.05), 0, 7); g.fill(); } g.globalAlpha = 1; });
    hs.forEach(([i, x, y], k) => { const X = this.glide('x' + i, x, 0) * fw, Y = this.glide('y' + i, y, 0) * fh; badge(g, v.players[i].icon, COL[i], clamp(X + fh * 0.24, 30, fw - 34), clamp(Y + fh * 0.24, 40, fh - 40) + k * 4, one ? 34 : 26); });
    g.restore(); g.strokeStyle = '#39508c'; g.lineWidth = 4; g.strokeRect(fx, fy, fw, fh); this.label(g, PLACES[p].name, fx + (one ? 120 : 92), fy + (one ? 42 : 32), one ? 40 : 30, C.gold);
  }

  // ---------- before and after a night ----------
  private brief(g: G2, v: View, q: PubNight, t: number, now: number) {
    put(g, town(), 0, 0, W, H); g.fillStyle = 'rgba(4,8,24,.62)'; g.fillRect(0, 0, W, H); const hs = q.role.map((r, i) => (r === 1 ? i : -1)).filter(i => i >= 0), fs = q.role.map((r, i) => (r === 0 ? i : -1)).filter(i => i >= 0), first = v.n === 0;
    this.say(g, `Night ${v.n + 1} of ${v.total}`, 960, 74, 38, C.dim); this.title(g, `${hs.map(i => short(v.players[i].name)).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${hs.length > 1 ? 'are' : 'is'} hunting`, 960, 170, 100, C.red); const y = first ? 560 : 800, h = first ? 330 : 470, all: [number, boolean][] = [...hs.map(i => [i, true] as [number, boolean]), ...fs.map(i => [i, false] as [number, boolean])], w = Math.min(300, 1760 / all.length);
    all.forEach(([i, hunt], k) => { const x = 960 + (k - (all.length - 1) / 2) * w, z = Math.min(h, w * 1.3), u = ease((t - k * 0.12) / 0.5); g.globalAlpha = u; if (hunt) { g.globalAlpha = u * 0.85; g.fillStyle = '#8a1f2a'; rr(g, x - w / 2 + 6, y - z * 1.02, w - 12, z * 1.02 + 92, 26); g.fill(); g.globalAlpha = u; } body(g, v.players[i].icon, COL[i], hunt ? 'idle' : 'think', x, y, z, now, i); this.say(g, brief(g, v.players[i].name, w - 10), x, y + 40, 34, COL[i], w - 10); this.say(g, hunt ? 'Hunting' : 'Hiding', x, y + 76, 28, C.snow, w - 10); g.globalAlpha = 1; });
    if (first) SCENE.how.forEach(([a, b], i) => { const x = 40 + i * 465; g.globalAlpha = ease((t - 0.5 - i * 0.25) / 0.5); g.fillStyle = C.panel; rr(g, x, 672, 445, 262, 26); g.fill(); g.font = `44px ${DISP}`; g.fillStyle = C.gold; g.textAlign = 'center'; g.fillText(a, x + 222, 732, 410); g.font = `800 29px ${TEXT}`; g.fillStyle = C.snow; wrap(g, b, x + 222, 780, 405, 37, 4); g.globalAlpha = 1; });
    const n = v.ready.length, people = v.players.filter(p => !p.bot && p.online).length; this.say(g, people ? `Tap Ready on your phone. ${n} of ${people} ready` : 'Lights out', 960, 1010, 40, C.gold);
  }
  private dawn(g: G2, v: View, q: PubNight, t: number, now: number) {
    this.map(g, v, q, now, 0.42); const u = clamp((t - 0.8) / 8) * q.hours; q.path.forEach((l, i) => { const end = q.out[i] >= 0 ? q.out[i] + 1 : l.length; if (q.path[i].length && q.first.includes(i)) return; g.strokeStyle = COL[i]; g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.beginPath(); let px = 0, py = 0; const off = (i - v.players.length / 2) * 9; for (let h = 0; h < end && h <= u; h++) { const x = MX(PLACES[l[h]].x) + off, y = MY(PLACES[l[h]].y) + off * 0.6; if (!h) { g.moveTo(x, y); px = x; py = y; } else { const k = clamp(u - h + 1 - 0.2); for (let z = 1; z <= 6; z++) { const [a, b] = l[h] === l[h - 1] ? [x - off, y - off * 0.6] : along(l[h - 1], l[h], (z / 6) * k); g.lineTo(a + off, b + off * 0.6); px = a + off; py = b + off * 0.6; } } } g.stroke(); badge(g, v.players[i].icon, COL[i], px, py, 27); if (q.out[i] >= 0 && u >= end) this.label(g, 'Found', px, py + 44, 24, '#fff', '#b01c2a'); });
    const free = q.role.map((r, i) => (r === 0 ? i : -1)).filter(i => i >= 0); this.title(g, free.length ? `${free.map(i => short(v.players[i].name)).join(', ')} made it` : 'Nobody made it to dawn', 700, 64, 62, free.length ? C.good : C.red, 1340);
    g.fillStyle = '#0a1330'; g.fillRect(SIDE, 0, W - SIDE, FOOT); this.title(g, 'What you missed', SIDE + 260, 76, 54, C.gold, 480); best(q.stories, 4).forEach((x, i) => { const y = 112 + i * 204; g.globalAlpha = clamp((t - 2 - i * 1.6) * 2); g.fillStyle = C.card; rr(g, SIDE + 20, y, 480, 190, 22); g.fill(); g.font = `40px ${DISP}`; g.fillStyle = C.gold; g.textAlign = 'left'; g.fillText(clock(x.hour, q.hours), SIDE + 44, y + 48); badge(g, v.players[x.who].icon, COL[x.who], SIDE + 456, y + 42, 26); g.font = `800 29px ${TEXT}`; g.fillStyle = C.snow; wrap(g, storyText(x, j => short(v.players[j].name)), SIDE + 44, y + 88, 436, 35, 3); g.globalAlpha = 1; });
    g.fillStyle = 'rgba(5,9,24,.97)'; g.fillRect(0, FOOT, W, H - FOOT); const n = v.players.length, w = Math.min(330, 1700 / n); v.players.forEach((p, i) => { const x = 14 + i * w, R = Math.min(42, w * 0.18), tw = w - R * 2 - 26; badge(g, p.icon, COL[i], x + R + 8, FOOT + 74, R); this.say(g, brief(g, p.name, tw), x + R * 2 + 18, FOOT + 56, w < 260 ? 26 : 32, COL[i], tw, 'left'); this.say(g, `${p.pts}`, x + R * 2 + 18, FOOT + 104, 44, C.gold, tw * 0.55, 'left'); this.say(g, `+${p.got}`, x + w - 12, FOOT + 102, 28, C.good, tw * 0.45, 'right'); });
  }
  private over(g: G2, v: View, t: number, now: number) {
    put(g, town(), 0, 0, W, H); g.fillStyle = 'rgba(4,8,24,.6)'; g.fillRect(0, 0, W, H); const l = v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts), top = v.players[l[0]], tie = l.length > 1 && v.players[l[1]].pts === top.pts; this.say(g, 'The sun is up', 960, 78, 44, C.snow); this.title(g, tie ? 'A dead heat!' : `${top.name} wins!`, 960, 212, 140, C.gold);
    const n = l.length, w = Math.min(340, 1760 / n); l.forEach((i, k) => { const p = v.players[i], a = AWARDS[p.award], x = 960 + (k - (n - 1) / 2) * w, u = ease((t - 0.3 - (n - k) * 0.12) / 0.5), y = 290 + (1 - u) * 60, m = w - 14; g.globalAlpha = u; g.fillStyle = k ? C.panel : 'rgba(120,84,16,.94)'; rr(g, x - m / 2, y, m, 650, 26); g.fill(); body(g, p.icon, COL[i], k ? 'idle' : 'happy', x, y + 340, Math.min(300, w * 1.15), now, i); this.say(g, short(p.name), x, y + 400, 38, COL[i], m - 16); g.font = `76px ${DISP}`; g.fillStyle = C.gold; g.fillText(String(p.pts), x, y + 484, m - 20); if (a) { g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; const z = wrap(g, a.name, x, y + 540, m - 18, 36, 2); g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; wrap(g, a.of, x, y + 540 + z * 36, m - 18, 30, 2); } g.globalAlpha = 1; });
  }

  // ---------- the lobby ----------
  private lobby(g: G2, v: View, i: TvInfo) {
    put(g, town(), 0, 0, W, H); PLACES.forEach((p, k) => put(g, building(k), MX(p.x) * (W / SIDE) - 130, MY(p.y) * (H / FOOT) - 140, 260, 234)); g.fillStyle = 'rgba(4,8,24,.66)'; g.fillRect(0, 0, W, H); const Q = 1238, QW = 658, n = v.players.length; this.title(g, 'Hide Till Dawn', 622, 160, 130, C.gold, 1140); this.say(g, 'Everybody hides. Whoever is found joins the hunt.', 622, 234, 38, C.snow, 1130); g.fillStyle = C.panel; rr(g, 48, 270, 1148, 760, 30); g.fill(); g.font = `48px ${DISP}`; g.fillStyle = C.gold; g.textAlign = 'center'; g.fillText('In town tonight', 622, 340); if (!n) this.say(g, 'Join in with your phone. One is enough: computers fill the chairs.', 622, 640, 36, C.dim, 1060); else if (n < 4) this.say(g, `Computers will fill ${4 - n} more ${n === 3 ? 'chair' : 'chairs'}`, 622, 1000, 32, C.dim, 1060);
    v.players.forEach((p, k) => { const x = 48 + 1148 / 8 + (k % 4) * (1148 / 4), y = 616 + (k >> 2) * 322; body(g, p.icon, COL[k], 'idle', x, y - 6, 232, i.now, k); this.say(g, brief(g, p.name, 264), x, y + 30, 32, C.snow, 270); if (p.bot) this.say(g, ['jumpy computer', 'careful computer', 'cunning computer'][p.level], x, y + 58, 25, C.dim, 270); });
    g.fillStyle = C.panel; rr(g, Q, 24, QW, 1032, 26); g.fill(); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); this.say(g, 'Scan to join, or type', Q + 322, 96, 27, C.dim, 316, 'left'); this.say(g, i.code, Q + 318, 192, 82, C.gold, 320, 'left'); this.say(g, i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 21, C.dim, 316, 'left'); this.say(g, `${n} of 8 players`, Q + 322, 296, 26, C.dim, 316, 'left'); } else this.say(g, 'Opening a room…', Q + QW / 2, 190, 30, C.dim);
  }
}
const short = (s: string) => (s.length > 12 && s.indexOf(' ') > 1 ? s.split(' ')[0] : s);
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; }
