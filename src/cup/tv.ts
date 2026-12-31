// The TV between the games: the vote, the draw, what everybody earned, the table, the swaps and the winner.
import { W, H, rr, qrCanvas, brief, type G2 } from '../party/stage';
import { put } from '../party/light';
import { act, badge, figure } from '../party/cast';
import { siteRoot } from '../tvlock';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { TEAMS, heading, playOf, table, type News, type Play, type PubPlayer, type View } from './engine';
import { C, COLOURS, DISP, SCENE, SIDE, TEXT, backdrop, cupPic, stageLit } from './scene';
import { air, count, drop, moment, tick, tune } from './sound';

const MID = W / 2, ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2));
export const nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
/** a player's colour: the team's, or their own */
export const hue = (v: { sides: number }, p: { side: number; icon: number }) => (v.sides ? SIDE[p.side % 4] : COLOURS[p.icon % 12]);
const say = (g: G2, t: string, x: number, y: number, px: number, col = C.snow, al: CanvasTextAlign = 'center', w = 9999, f = TEXT) => { g.textAlign = al; g.fillStyle = col; g.font = `${f === TEXT ? '800 ' : ''}${px}px ${f}`; g.fillText(t, x, y, w); };
const big = (g: G2, t: string, x: number, y: number, px: number, col = C.gold, al: CanvasTextAlign = 'center', w = 1840) => { g.textAlign = al; g.font = `${px}px ${DISP}`; g.lineJoin = 'round'; g.lineWidth = px * 0.16; g.strokeStyle = '#0a0d30'; g.strokeText(t, x, y, w); g.fillStyle = col; g.fillText(t, x, y, w); };
const box = (g: G2, x: number, y: number, w: number, h: number, col = C.panel, r = 24) => { g.fillStyle = col; rr(g, x, y, w, h, r); g.fill(); };
export function heart(g: G2, x: number, y: number, r: number, col: string) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.5, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r); g.fill(); }
function shield(g: G2, x: number, y: number, r: number) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * 0.5, y - r * 0.7, x + r * 0.86, y - r * 0.7); g.bezierCurveTo(x + r * 0.9, y + r * 0.3, x + r * 0.45, y + r * 0.85, x, y + r * 1.12); g.bezierCurveTo(x - r * 0.45, y + r * 0.85, x - r * 0.9, y + r * 0.3, x - r * 0.86, y - r * 0.7); g.quadraticCurveTo(x - r * 0.5, y - r * 0.7, x, y - r); g.closePath(); g.fillStyle = C.cyan; g.fill(); g.lineWidth = 7; g.strokeStyle = C.snow; g.stroke(); }
const pics = new Map<string, HTMLImageElement>();
/** a game's own picture from the menu, cropped to fit */
function picture(g: G2, p: Play, x: number, y: number, w: number, h: number, r = 22) {
  g.save(); rr(g, x, y, w, h, r); g.clip(); g.fillStyle = '#2a2f7a'; g.fillRect(x, y, w, h); if (p.pic) { let im = pics.get(p.pic); if (!im) { im = new Image(); im.src = siteRoot() + p.pic; pics.set(p.pic, im); } if (im.complete && im.naturalWidth) { const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; g.drawImage(im, x + (w - a) / 2, y + (h - b) / 2, a, b); } } else say(g, p.icon, x + w / 2, y + h * 0.66, h * 0.5); g.restore();
}
const bits = Array.from({ length: 70 }, (_, i) => ({ x: (i * 397) % W, s: 90 + ((i * 53) % 130), p: (i * 211) % H, c: COLOURS[i % 12], r: i }));

export class CupTv implements TvGame<View> {
  start = SCENE; air = air; music = tune; phoneFx = true; private at = ''; private beep = -1; private dropped = 0;
  frame(v: View, me: Watcher): Rect | null { return me.busy || !v ? null : [0, 0, W, H]; }

  draw(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, id = ph.k + ('at' in ph ? ph.at : ''), fresh = id !== this.at; if (fresh) { this.at = id; this.beep = -1; this.dropped = 0; moment(v); } const t = 'at' in ph ? i.now - ph.at : 0;
    put(g, ph.k === 'over' || ph.k === 'intro' ? stageLit() : backdrop(), 0, 0, W, H);
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    switch (ph.k) { case 'intro': this.intro(g, v, t); break; case 'vote': this.vote(g, v, t); break; case 'ready': case 'away': this.ready(g, v, t); break; case 'result': this.result(g, v, t); break; case 'table': this.table(g, v, t); break; case 'swap': case 'swapped': this.swap(g, v, t); break; case 'over': this.over(g, v, t, i.now); break; }
    if (v.until && (ph.k === 'vote' || ph.k === 'ready' || ph.k === 'swap')) { const n = Math.max(0, Math.ceil((v.until - i.now) / 1000)); box(g, 1744, 28, 140, 108, n <= 5 ? '#c4283a' : C.panel, 26); big(g, String(n), 1814, 106, 70, C.snow, 'center', 120); if (n !== this.beep) { if (n <= 5 && n > 0 && this.beep >= 0) tick(n === 1); this.beep = n; } }
  }
  private who(v: View, r: string) { return v.players.filter(p => p.rid === r)[0]; }
  private title(g: G2, small: string, large: string, col = C.gold) { say(g, small, MID, 66, 34, C.dim); big(g, large, MID, 142, 72, col, 'center', 1500); }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const Q = 1238, QW = 658, n = v.players.length; put(g, cupPic(), 60, 24, 170, 204); big(g, 'Tournament Night', 250, 142, 78, C.gold, 'left', 950); say(g, v.knock ? 'Lose your match, lose a life. Nobody goes home.' : 'Everyone plays everyone. Nobody sits still.', 252, 200, 34, C.snow, 'left', 940);
    box(g, 48, 250, 1148, 780); if (!n) { say(g, 'Scan the code with your phone to join.', 622, 520, 40); say(g, 'Two to twelve players. Add computers to fill up.', 622, 584, 32, C.dim); for (let k = 0; k < 6; k++) put(g, figure(k, COLOURS[k], 'happy', { scale: 0.7 }), 150 + k * 165, 700, 150, 208); }
    const cell = (p: PubPlayer, x: number, y: number, w: number, h: number) => { const c = hue(v, p); box(g, x, y, w, h, C.card, 20); g.fillStyle = c; g.fillRect(x, y + 14, 7, h - 28); badge(g, p.icon, c, x + 70, y + h / 2 + 8, Math.min(44, h * 0.4)); g.font = `800 34px ${TEXT}`; say(g, brief(g, p.name, w - 150), x + 134, y + h / 2 + (p.bot ? 0 : 12), 34, C.snow, 'left', w - 146); if (p.bot) say(g, ['Beginner', 'Regular', 'Champion'][p.level], x + 134, y + h / 2 + 32, 24, C.dim, 'left', w - 146); };
    if (v.sides) for (let s = 0; s < v.sides; s++) { const w = 1124 / v.sides, x = 60 + s * w, l = v.players.filter(p => p.side === s), h = Math.min(104, 640 / Math.max(6, l.length)); big(g, TEAMS[s], x + w / 2, 316, v.sides > 3 ? 32 : 42, SIDE[s], 'center', w - 20); l.forEach((p, k) => cell(p, x + 6, 346 + k * (h + 8), w - 12, h)); }
    else v.players.forEach((p, k) => cell(p, 66 + (k % 3) * 372, 270 + Math.floor(k / 3) * 188, 360, 172));
    box(g, Q, 24, QW, 1032, C.panel, 26); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); say(g, 'Scan to join, or type', Q + 322, 96, 27, C.dim, 'left', 316); big(g, i.code, Q + 318, 190, 74, C.gold, 'left', 320); say(g, i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 252, 21, C.dim, 'left', 316); say(g, `${n} of 12 players`, Q + 322, 298, 26, C.dim, 'left', 316); } else say(g, 'Opening a room…', Q + QW / 2, 190, 30, C.dim);
  }
  // ---------- how it works, in a few seconds ----------
  intro(g: G2, v: View, t: number) {
    const k = pop(t / 600); put(g, cupPic(), 90, 190 - (1 - k) * 700, 580, 696); big(g, v.knock ? 'Knockout!' : 'Everyone plays everyone!', 1240, 170, v.knock ? 120 : 84, C.gold, 'center', 1220);
    const l: [string, string][] = v.knock ? [['♥', v.sides ? 'The lowest team in each game loses a life' : 'Lose your match, lose a life'], ['↺', v.sides ? 'A team that is out joins the others' : 'Out? Play on. The best can come back'], ['shield', v.sides ? 'One shield a team, to save a life' : 'One shield each, to save a life']] : [['+2', 'for everybody you beat'], ['+1', 'more if they were above you'], ['+3', 'for beating the leader'], ['×2', 'your star, once. And the last game']];
    l.forEach(([a, b], i) => { const q = ease((t - 700 - i * 600) / 400); g.globalAlpha = q; box(g, 720 + (1 - q) * 200, 240 + i * 180, 1080, 156); if (a === 'shield') shield(g, 840 + (1 - q) * 200, 318 + i * 180, 38); else if (a === '♥') heart(g, 840 + (1 - q) * 200, 320 + i * 180, 34, C.red); else big(g, a, 840 + (1 - q) * 200, 344 + i * 180, 70, C.cyan, 'center', 190); say(g, b, 960 + (1 - q) * 200, 336 + i * 180, 46, C.snow, 'left', 820); }); g.globalAlpha = 1;
  }
  // ---------- which game next ----------
  vote(g: G2, v: View, t: number) {
    this.title(g, v.lost ? "That game didn't finish, so it doesn't count" : heading(v.n, v.total, v.knock, v.gold) + (v.gold ? ': everything counts double' : ''), 'Pick the next game'); const n = v.offer.length, w = 570, x0 = MID - (n * (w + 30) - 30) / 2, sum = v.offer.map((_, i) => Object.keys(v.votes).filter(r => v.votes[r] === i).reduce((a, r) => a + (r === v.boss ? 3 : 1), 0)), top = Math.max(1, ...sum);
    v.offer.forEach((k, i) => {
      const p = playOf(k), q = pop((t - i * 180) / 500), x = x0 + i * (w + 30), y = 190 + (1 - q) * 900, lead = sum[i] === top; if (!p) return; box(g, x, y, w, 660, lead ? 'rgba(255,204,61,.24)' : C.panel); picture(g, p, x + 16, y + 16, w - 32, 303); big(g, p.name, x + w / 2, y + 388, p.name.length > 15 ? 36 : 46, C.snow, 'center', w - 40); say(g, `${p.group === 'quiz' ? 'Quiz' : 'Arcade'}, about ${p.mins} minutes`, x + w / 2, y + 434, 28, C.dim);
      const l = Object.keys(v.votes).filter(r => v.votes[r] === i).map(r => this.who(v, r)).filter(Boolean); l.forEach((o, j) => { const per = 6, bx = x + w / 2 + ((j % per) - (Math.min(per, l.length - Math.floor(j / per) * per) - 1) / 2) * 84, by = y + 512 + Math.floor(j / per) * 88; badge(g, o.icon, hue(v, o), bx, by, 34); if (o.rid === v.boss) big(g, '×3', bx + 24, by + 34, 30, C.gold); });
    });
    const b = v.boss ? this.who(v, v.boss) : null; box(g, 260, 886, 1400, 120); say(g, b ? `${b.name} is last, so ${b.name}'s vote counts three times` : 'Vote on your phone. If it is close, luck decides', MID, 962, 42, b ? C.gold : C.snow, 'center', 1340);
  }
  // ---------- the draw, and who is ready ----------
  ready(g: G2, v: View, t: number) {
    const p = playOf(v.pick), k = pop(t / 500), x = 60 - (1 - k) * 800; if (!p) return; this.title(g, heading(v.n, v.total, v.knock, v.gold), p.name, v.gold ? C.cyan : C.gold); box(g, x, 190, 700, 820); picture(g, p, x + 20, 210, 660, 371); say(g, p.sub, x + 350, 640, 32, C.snow, 'center', 650);
    const lead = v.leader ? this.who(v, v.leader) : null; if (lead) { badge(g, lead.icon, hue(v, lead), x + 100, 762, 46); say(g, `${lead.name} is the leader`, x + 170, 746, 36, C.gold, 'left', 500); say(g, 'Three points for whoever tops them', x + 170, 790, 28, C.dim, 'left', 500); }
    say(g, v.phase.k === 'away' ? 'Here we go!' : v.knock ? 'On your phone: shield, and who will win?' : 'On your phone: star, and who will win?', x + 350, 880, 32, C.snow, 'center', 650); if (v.bench.length) say(g, `Bench: ${v.bench.map(r => this.who(v, r)).filter(Boolean).map(o => o.name).join(', ')}`, x + 350, 950, 28, C.cyan, 'center', 650);
    const X = 800, Wd = 1060; box(g, X, 190, Wd, 820);
    const chip = (r: string, cx: number, cy: number, w: number, flip = false) => { const o = this.who(v, r); if (!o) return; const c = hue(v, o); box(g, cx, cy, w, 92, C.card, 18); const bx = flip ? cx + w - 58 : cx + 58; badge(g, o.icon, c, bx, cy + 52, 36); g.font = `800 34px ${TEXT}`; say(g, brief(g, o.name, w - 190), flip ? cx + w - 112 : cx + 112, cy + 58, 34, C.snow, flip ? 'right' : 'left', w - 180); if (o.ready || o.bot) say(g, '✓', flip ? cx + 32 : cx + w - 32, cy + 60, 40, C.green); if (v.knock && !v.sides && !o.ghost) for (let h = 0; h < o.lives; h++) heart(g, (flip ? cx + w - 124 - h * 26 : cx + 124 + h * 26), cy + 80, 8, C.red); };
    if (v.duels.length) { const l = v.duels, n = l.length, gh = l.filter(d => this.who(v, d[0])?.ghost).length, step = Math.min(150, 760 / Math.max(n + (gh ? 0.5 : 0), 1)); l.forEach((d, i) => { const g0 = this.who(v, d[0])?.ghost, y = 214 + i * step + (g0 ? step * 0.4 : 0), q = ease((t - 400 - i * 200) / 400); g.globalAlpha = q * (g0 ? 0.62 : 1); chip(d[0], X + 24 - (1 - q) * 300, y, 440); chip(d[1], X + Wd - 464 + (1 - q) * 300, y, 440, true); big(g, 'V', X + Wd / 2, y + 70, 56, C.red); g.globalAlpha = 1; }); if (gh) say(g, 'Below the gap: already out, playing for a way back', X + Wd / 2, 992, 26, C.dim); const lone = v.line.filter(r => !l.some(d => d.indexOf(r) >= 0)).map(r => this.who(v, r)).filter(o => o && !o.ghost)[0]; if (lone && !gh) say(g, `${lone.name} has no match this time, and is safe`, X + Wd / 2, 992, 28, C.dim); }
    else if (v.sides) { const w = (Wd - 20) / v.sides; for (let s = 0; s < v.sides; s++) { const tm = v.teams[s]; if (tm && tm.out) { g.globalAlpha = 0.4; } big(g, TEAMS[s], X + 10 + s * w + w / 2, 256, v.sides > 3 ? 28 : 40, SIDE[s], 'center', w - 20); if (tm && tm.out) say(g, 'Out', X + 10 + s * w + w / 2, 320, 34); g.globalAlpha = 1; const l = v.line.filter(r => (this.who(v, r) || { side: -1 }).side === s); l.forEach((r, i) => { g.globalAlpha = ease((t - 300 - i * 120) / 300); chip(r, X + 16 + s * w, 286 + i * Math.min(104, 690 / Math.max(1, l.length)), w - 12); }); g.globalAlpha = 1; } }
    else v.line.forEach((r, i) => { g.globalAlpha = ease((t - 300 - i * 100) / 300); chip(r, X + 24 + (i % 2) * 514, 226 + Math.floor(i / 2) * 124, 498); g.globalAlpha = 1; });
    if (v.phase.k === 'away') { g.fillStyle = `rgba(6,8,30,${Math.min(0.75, t / 400)})`; g.fillRect(0, 0, W, H); big(g, p.name, MID, 590, 130, C.gold, 'center', 1700); }
  }
  // ---------- what the game brought: last place first ----------
  result(g: G2, v: View, t: number) {
    const p = playOf(v.pick), l = v.players.filter(o => o.last).sort((a, b) => (a.last!.sat ? 99 : a.last!.place) - (b.last!.sat ? 99 : b.last!.place) || b.last!.total - a.last!.total), n = l.length, rh = Math.min(104, 836 / Math.max(1, n)); this.title(g, `${p ? p.name : ''}: what it was worth`, v.gold ? 'Golden game: double points' : 'The points', v.gold ? C.cyan : C.gold);
    const shown = Math.floor((t - 300) / 650); if (shown > this.dropped && shown <= n) { this.dropped = shown; drop(shown); }
    l.forEach((o, i) => {
      const a = o.last!, q = ease((t - 300 - (n - 1 - i) * 650) / 350), y = 186 + i * rh, c = hue(v, o); if (q <= 0) return; g.globalAlpha = q; const dx = (1 - q) * 500; box(g, 80 + dx, y, 1760, rh - 8, a.place === 1 ? 'rgba(255,204,61,.25)' : C.panel, 18);
      if (a.sat) say(g, 'Bench', 150 + dx, y + rh / 2 + 6, 28, C.cyan); else big(g, nth(a.place), 150 + dx, y + rh / 2 + 10, rh * 0.36, a.place === 1 ? C.gold : C.snow, 'center', 110); badge(g, o.icon, c, 262 + dx, y + rh / 2 + 2, rh * 0.36); say(g, o.name, 330 + dx, y + rh / 2 + 9, Math.min(38, rh * 0.42), C.snow, 'left', 260);
      let x = 620 + dx; const chip = (s: string, col: string) => { g.font = `800 ${Math.min(28, rh * 0.34)}px ${TEXT}`; const w = g.measureText(s).width + 34; box(g, x, y + rh * 0.18, w, rh * 0.56, 'rgba(255,255,255,.1)', 14); g.textAlign = 'left'; g.fillStyle = col; g.fillText(s, x + 17, y + rh * 0.18 + rh * 0.38); x += w + 10; };
      const drew = a.duel - 2 * a.beat; if (a.duel) chip(`+${a.duel} ${[a.beat ? `beat ${a.beat}` : '', drew ? `drew with ${drew}` : ''].filter(Boolean).join(', ')}`, C.snow); else if (!a.sat) chip('Beat nobody', C.dim); if (a.giant) chip(`+${a.giant} giant${a.giant > 1 ? 's' : ''}`, C.green); if (a.crown) chip(`+3 ${o.rid === v.leader ? 'still on top' : 'beat the leader'}`, C.gold); if (a.x > 1) chip(`×${a.x}${a.x === (v.gold ? 4 : 2) ? ' star' : ''}`, C.cyan); if (a.back) chip(`+${a.back} backed well`, C.cyan); if (a.call) chip('+2 called it', '#ff9ed8'); if (a.warm) chip(`+${a.warm} warm-up`, '#ffb877');
      big(g, '+' + a.total, 1810 + dx, y + rh / 2 + 14, rh * 0.5, C.gold, 'right', 200); g.globalAlpha = 1;
    });
  }
  // ---------- the table ----------
  private news(v: View, n: News) { const o = n.rid ? this.who(v, n.rid) : null, name = o ? o.name : `The ${TEAMS[n.team]}`, one = !!o; return n.k === 'saved' ? `${name} used a shield and lost nothing!` : n.k === 'life' ? `${name} lost a life` : n.k === 'back' ? `${name} is back in!` : one ? `${name} is knocked out, but plays on` : v.champTeam >= 0 ? `${name} are out!` : `${name} are out, and join the others`; }
  table(g: G2, v: View, t: number) {
    const solo = !v.sides || v.shuffle, l = v.players, ko = v.knock && !v.sides; this.title(g, v.knock ? 'Who is still in it' : v.n + 1 < v.total ? `After ${v.n + 1} of ${v.total} games` : 'After the last game', 'The table'); const before = l.slice().sort((a, b) => b.was - a.was), after = table(l, ko), m = ease((t - 1500) / 1600), X = solo ? 360 : 960, w = solo ? 1200 : 900, rh = Math.min(88, 740 / Math.max(1, l.length));
    if (m > 0 && m < 1) { const n = Math.floor(t / 90); if (n !== this.dropped) { this.dropped = n; count(n); } }
    after.forEach((o, i) => {
      const j = ko ? i : before.indexOf(o), y = 190 + (j + (i - j) * m) * rh, c = hue(v, o); g.globalAlpha = o.ghost && ko ? 0.55 : 1; box(g, X, y, w, rh - 8, i === 0 && m > 0.9 ? 'rgba(255,204,61,.28)' : C.panel, 18); big(g, String(Math.round(j + (i - j) * m) + 1), X + 52, y + rh / 2 + 10, rh * 0.4, C.dim, 'center', 70); badge(g, o.icon, c, X + 132, y + rh / 2 + 3, rh * 0.38); say(g, o.name, X + 200, y + rh / 2 + 9, Math.min(38, rh * 0.46), C.snow, 'left', w - 460);
      if (ko) { if (o.ghost) say(g, 'Out, playing on', X + w - 210, y + rh / 2 + 8, 26, C.dim, 'right'); else for (let h = 0; h < o.lives; h++) heart(g, X + w - 230 - h * 48, y + rh / 2 - 2, 17, C.red); }
      big(g, String(Math.round(o.was + (o.pts - o.was) * m)), X + w - 30, y + rh / 2 + 13, rh * 0.48, C.gold, 'right', 170); g.globalAlpha = 1;
    });
    if (!solo) { const T0 = v.teams.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (v.knock ? b.lives - a.lives : b.pts - a.pts)), h = Math.min(250, 790 / T0.length); T0.forEach((q, i) => { const y = 190 + i * h; g.globalAlpha = q.out ? 0.45 : 1; box(g, 60, y, 860, h - 16); g.fillStyle = SIDE[q.id]; g.fillRect(60, y + 20, 12, h - 56); big(g, TEAMS[q.id], 104, y + h * 0.42, 58, SIDE[q.id], 'left', 480); if (v.knock) { if (q.out) say(g, 'Out', 860, y + h * 0.5, 44, C.dim, 'right'); else for (let k = 0; k < q.lives; k++) heart(g, 850 - k * 84, y + h * 0.4, 30, C.red); say(g, `${l.filter(p => p.side === q.id).length} players`, 104, y + h * 0.7, 32, C.dim, 'left'); } else { big(g, String(Math.round(q.was + (q.pts - q.was) * m)), 890, y + h * 0.55, 96, C.gold, 'right', 300); say(g, `+${q.got} this game`, 104, y + h * 0.7, 32, C.dim, 'left'); } g.globalAlpha = 1; }); }
    if (v.news.length) { const i = Math.min(v.news.length - 1, Math.max(0, Math.floor((t - 600) / Math.max(1200, 8600 / v.news.length)))), n = v.news[i]; box(g, 260, 960, 1400, 96, n.k === 'out' || n.k === 'life' ? '#a3243a' : '#1f8a55'); say(g, this.news(v, n), MID, 1023, 44, C.snow, 'center', 1340); }
  }
  // ---------- the swap ----------
  swap(g: G2, v: View, t: number) {
    const a = v.players.filter(p => p.side === v.from), b = v.players.filter(p => p.side === v.to), d = v.phase.k === 'swapped' ? v.deal : null, lose = TEAMS[v.to], win = TEAMS[v.from]; this.title(g, d ? 'The swap' : 'Between games', d ? (d.saved ? 'Guarded!' : 'Got them!') : `The ${lose} may grab a player`, d && d.saved ? C.green : C.gold);
    [[a, v.from, 60], [b, v.to, 1000]].forEach(([l, s, x]) => { const L0 = l as PubPlayer[], S = s as number, X = x as number; box(g, X, 190, 860, 640); big(g, TEAMS[S], X + 430, 262, 54, SIDE[S]); const per = Math.min(4, Math.max(2, Math.ceil(L0.length / 2))); L0.forEach((p, i) => { const cx = X + 430 + ((i % per) - (Math.min(per, L0.length - Math.floor(i / per) * per) - 1) / 2) * 205, cy = 420 + Math.floor(i / per) * 210, hot = !!d && !d.saved && t > 900 && (p.rid === d.take || p.rid === d.give); if (hot) { g.fillStyle = 'rgba(255,204,61,.3)'; g.beginPath(); g.arc(cx, cy, 92, 0, 7); g.fill(); } badge(g, p.icon, SIDE[S], cx, cy, 62); say(g, p.name, cx, cy + 106, 30, C.snow, 'center', 196); if (!d && v.acted.indexOf(p.rid) >= 0) say(g, '✓', cx + 60, cy - 44, 44, C.green); }); });
    const tk = d ? this.who(v, d.take) : null, gv = d ? this.who(v, d.give) : null; box(g, 160, 866, 1600, 130); say(g, d ? (tk && gv ? (d.saved ? `The ${lose} went for ${tk.name}, but the ${win} guarded them` : `${tk.name} joins the ${lose}, and ${gv.name} goes to the ${win}`) : '') : `${lose}: vote for who to grab. ${win}: vote for who to guard`, MID, 946, 42, C.snow, 'center', 1540);
  }
  // ---------- the winner ----------
  over(g: G2, v: View, t: number, now: number) {
    const team = v.champTeam >= 0, w = v.champ ? this.who(v, v.champ) : null, l = team ? v.players.filter(p => p.side === v.champTeam) : table(v.players, v.knock && !v.sides).slice(0, 3); big(g, team ? `The ${TEAMS[v.champTeam]} win!` : w ? `${w.name} wins!` : 'A shared win!', MID, 150, 118, team ? SIDE[v.champTeam] : C.gold, 'center', 1760);
    if (team) { put(g, cupPic(), MID - 150, 190, 300, 360); l.slice(0, 6).forEach((p, i, a) => act(g, p.icon, SIDE[p.side], 'happy', MID + (i - (a.length - 1) / 2) * Math.min(270, 1300 / a.length), 880, 380, now, i, true)); }
    else ([[1, 560, 270, 300], [0, 960, 340, 350], [2, 1360, 215, 270]] as number[][]).forEach(([i, x, h, z]) => { const p = l[i]; if (!p) return; const q = pop((t - (2 - i) * 700) / 600), top = 905 - h * q; box(g, x - 170, top, 340, h + 20, i ? '#4a3fa8' : '#d69a1e', 16); big(g, String(i + 1), x, top + 86, 74, C.snow); say(g, `${p.pts} points`, x, top + 132, 34, C.snow); act(g, p.icon, hue(v, p), i ? 'idle' : 'happy', x, top + 12, z, now, i, i === 0); if (i === 0) put(g, cupPic(), x + 130, top - 260, 200, 240); say(g, p.name, x, top + 180, 40, C.snow, 'center', 320); });
    box(g, 120, 910, 1680, 68); const aw = v.awards.map(a => { const o = this.who(v, a.rid); return o ? `${a.t}: ${o.name}, ${a.n}` : ''; }).filter(Boolean); say(g, aw.join('     ') || 'What a night!', MID, 956, 34, C.snow, 'center', 1620);
    bits.forEach(b => { const y = ((now / 1000) * b.s + b.p) % (H + 40) - 20; g.save(); g.translate(b.x + Math.sin(now / 700 + b.r) * 30, y); g.rotate(now / 400 + b.r); g.fillStyle = b.c; g.fillRect(-9, -5, 18, 10); g.restore(); });
  }
}
