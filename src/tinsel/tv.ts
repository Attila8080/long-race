// Tinsel Town on the TV: the town round the edge of the whole screen, who has what on the left, and what is going on in the middle.
// Draws only from the view everyone may see. Lettering is big and never sits on a busy picture, so that it can be read on a soft TV picture.
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { act, badge, type Mood } from '../party/cast';
import { T, treesWord, walk, cardOf, type PubPlayer, type View } from './engine';
import { SQUARES, QUARTERS, STOPS, N, WAGE, cell } from './town';
import { sounds, step, count, tune, air } from './sound';
import { C, CH, CW, DISP, SCENE, TEXT, X0, Y0, backdrop, coin, cracker, deed, die, middle, star, town, tree } from './scene';

export const SOLO = ['#d6303a', '#2673c9', '#2b9a55', '#8a4fc7', '#d97a12', '#c93f8c', '#14858f', '#7a5a3c'];
/** a player's colour: their side's, or their own when it's everyone for themselves */
export const colour = (v: { solo: boolean; players: { rid: string; side: string }[] }, p: { rid: string; side: string }) => (v.solo ? SOLO[Math.max(0, v.players.findIndex(q => q.rid === p.rid)) % SOLO.length] : p.side === 'A' ? SOLO[0] : p.side === 'B' ? SOLO[1] : '#8a86a0');
const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + Math.sin(x * Math.PI) * 0.18 - (1 - x) * (1 - x));
/** the room inside the squares: the players' list, then the stage */
const LX = X0 + CW + 14, LY = Y0 + CH + 12, LW = 414, IH = 5 * CH - 24, SX = LX + LW + 16, SW = X0 + 10 * CW - 14 - SX, SM = SX + SW / 2;

export class TinselTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; pos: Record<string, [number, number]> = {}; stepped = 0; told = 0; newsAt = 0; newsN = 0; bits: { x: number; y: number; v: number; r: number; s: number; k: number }[] = [];
  /** on a phone with no TV: the board where the mover is while they move, and the middle of the board the rest of the time */
  frame(v: View, me: Watcher): Rect | null {
    const ph = v.phase; if (me.busy) return null; if (ph.k === 'intro' || ph.k === 'last' || ph.k === 'over' || ph.k === 'count') return [X0 + CW, Y0 + CH, 9 * CW, 5 * CH];
    if (ph.k === 'move') { const [x, y] = this.pos[ph.by] || middle(ph.from); return [Math.max(0, Math.min(W - 860, x - 430)), Math.max(0, Math.min(H - 560, y - 280)), 860, 560]; }
    return [SX, LY, SW, IH];
  }
  draw(g: G2, v: View, i: TvInfo) {
    const now = i.now, ph = v.phase; if (this.before !== v) { const w = this.before; if (w) { sounds(v, w, ''); if (JSON.stringify(w.phase) !== JSON.stringify(ph)) { this.stepped = 0; this.told = 0; } } const l = v.news[v.news.length - 1]; if (l && l.n !== this.newsN) { this.newsN = l.n; this.newsAt = now; } else if (!l) this.newsN = 0; this.before = v; }
    if (ph.k === 'lobby') { this.pos = {}; this.lobby(g, v, i); return; }
    const t = now - ph.at; g.fillStyle = '#1b1642'; g.fillRect(0, 0, W, H); town(g, v.deeds, k => { const p = this.p(v, v.deeds[k].o); return p ? { name: p.name, c: colour(v, p) } : null; });
    if (ph.k === 'count' || ph.k === 'over') { this.tokens(g, v, now, i.dt); this.count(g, v, t, i.dt); return; } this.bits = [];
    if (ph.k === 'intro') { this.tokens(g, v, now, i.dt); this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Welcome to Tinsel Town', v.mins < 0 ? 'Last ones standing win. Your coins and your secret wish are on your phone.' : `${v.mins} minutes, then one last round. Your coins and your secret wish are on your phone.`); return; }
    if (ph.k === 'last') { this.tokens(g, v, now, i.dt); this.title(g, "Time's nearly up", 'The last round!', 'One more go each, then everything is counted: coins, deeds, trees and secret wishes.'); return; }
    this.people(g, v); this.stage(g, v, now, t); this.tokens(g, v, now, i.dt);
  }
  p(v: View, r: string): PubPlayer { return v.players.find(q => q.rid === r)!; }
  name(v: View, r: string) { const p = this.p(v, r); return p ? p.name : ''; }

  // ---------- on the board ----------
  tokens(g: G2, v: View, now: number, dt: number) {
    const ph = v.phase, by = 'by' in ph ? ph.by : '', on: Record<number, PubPlayer[]> = {}; v.players.forEach(p => { if (!p.out && !(ph.k === 'move' && p.rid === ph.by)) (on[p.at] = on[p.at] || []).push(p); });
    if (by && ph.k !== 'move' && ph.k !== 'sold') { const p = this.p(v, by); if (p && !p.out) this.ring(g, p.at, now, C.gold); } if (ph.k === 'auction' || ph.k === 'sold') this.ring(g, ph.sq, now, C.gold);
    if (ph.k === 'move' && ph.d && now - ph.at > T.dice) this.ring(g, (((ph.from + ph.steps) % N) + N) % N, now, '#fff');
    for (const k in on) on[k].forEach((p, n) => {
      const l = on[k].length, [mx, my] = middle(+k), cols = l > 4 ? 4 : l, r = l > 4 ? 19 : l > 2 ? 21 : 26, x = mx + ((n % 4) - (Math.min(cols, l - Math.floor(n / 4) * 4) - 1) / 2) * r * 2, y = my - 26 + (l > 4 ? (n < 4 ? -14 : 24) : 0), z = this.pos[p.rid] || [x, y], e = Math.min(1, dt * 6); z[0] += (x - z[0]) * e; z[1] += (y - z[1]) * e; this.pos[p.rid] = z;
      g.globalAlpha = p.online ? 1 : 0.5; badge(g, p.icon, colour(v, p), z[0], z[1], r); g.globalAlpha = 1;
    });
    if (ph.k === 'move') { // hop from square to square
      const p = this.p(v, ph.by), wait = ph.d ? T.dice : T.settle, t = now - ph.at - wait, all = walk(ph.steps), n = Math.abs(ph.steps), f = n ? clamp(t / all) * n : 0, a = Math.floor(f), s = Math.sign(ph.steps), at = (q: number) => middle((((ph.from + s * q) % N) + N) % N), [x0, y0] = at(a), [x1, y1] = at(Math.min(n, a + 1)), q = f - a, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q - 22;
      if (a > this.stepped) { this.stepped = a; step(a); } this.pos[p.rid] = [x, y]; badge(g, p.icon, colour(v, p), x, y - Math.sin(q * Math.PI) * 26, 36);
      const over = N - ph.from; if (ph.wage && a >= over) { const [hx, hy] = middle(0), u = clamp((t - (all * over) / n) / 1500); if (u < 1) { g.globalAlpha = 1 - u * u; this.money(g, `+${WAGE}`, hx + 60, hy + 130 + u * 50, 62, C.gold); g.globalAlpha = 1; } }
    }
  }
  ring(g: G2, sq: number, now: number, c: string) { const [a, b] = cell(sq); g.strokeStyle = c; g.globalAlpha = 0.65 + Math.sin(now / 180) * 0.35; g.lineWidth = 9; rr(g, X0 + a * CW + 1, Y0 + b * CH + 1, CW - 2, CH - 2, 16); g.stroke(); g.globalAlpha = 1; }
  /** an amount with a coin beside it, its middle at x */
  money(g: G2, t: string, x: number, y: number, size: number, c: string) { g.font = `${size}px ${DISP}`; g.textAlign = 'center'; const w = g.measureText(t).width, r = size * 0.36; g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,10,45,.85)'; g.strokeText(t, x + r, y); g.fillStyle = c; g.fillText(t, x + r, y); coin(g, x - w / 2 - r * 0.45, y - size * 0.35, r); }

  // ---------- who has what ----------
  people(g: G2, v: View) {
    const ph = v.phase, by = 'by' in ph ? ph.by : '', heads = v.solo ? 0 : 2, rh = Math.min(104, (IH - heads * 46) / v.players.length); let y = LY;
    const row = (p: PubPlayer) => {
      const c = colour(v, p), m = y + rh / 2, r = Math.min(34, rh / 2 - 8), on = p.rid === by; g.globalAlpha = p.out ? 0.45 : 1; g.fillStyle = on ? '#fff3cf' : C.panel; rr(g, LX, y + 3, LW, rh - 6, 16); g.fill(); g.fillStyle = c; rr(g, LX, y + 3, 11, rh - 6, 5); g.fill(); if (on) { g.strokeStyle = C.gold; g.lineWidth = 5; rr(g, LX + 1, y + 4, LW - 2, rh - 8, 16); g.stroke(); }
      badge(g, p.icon, c, LX + 58, m + 2, r); g.textAlign = 'left'; g.fillStyle = on ? C.ink : '#fff'; g.font = `34px ${DISP}`; const tag = p.out ? 'Out' : !p.online ? 'Away' : p.stuck ? 'Snowed in' : p.guest ? 'Guest' : ''; if (tag) { g.font = `800 25px ${TEXT}`; const tw = g.measureText(tag).width; this.fit(g, p.name, 282 - tw, 34, 24); g.fillText(p.name, LX + 104, m - 3, 282 - tw); } else g.fillText(p.name, LX + 104, m - 3, 296); if (tag) { g.textAlign = 'right'; g.font = `800 25px ${TEXT}`; g.fillStyle = on ? C.dim : '#c9c0ea'; g.fillText(tag, LX + LW - 14, m - 5); }
      // a light for every deed: three to a colour, then the four stops
      let x = LX + 106; const lit = (i: number, col: string) => { const d = v.deeds[i], has = d && d.o === p.rid; g.fillStyle = has ? col : on ? 'rgba(36,26,61,.14)' : 'rgba(255,255,255,.13)'; rr(g, x, m + 8, 11, 20, 3); g.fill(); if (has) { g.strokeStyle = on ? 'rgba(36,26,61,.55)' : 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.stroke(); } x += 12; };
      QUARTERS.forEach(q => { q.squares.forEach(i => lit(i, q.c)); x += 5; }); STOPS.forEach(i => lit(i, '#cfc6ff')); g.globalAlpha = 1; y += rh;
    };
    if (v.solo) v.players.forEach(row); else v.sides.forEach((s, k) => { g.fillStyle = SOLO[k]; rr(g, LX, y + 2, LW, 40, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `31px ${DISP}`; g.fillText(s.name, LX + LW / 2, y + 33); y += 46; v.players.filter(p => p.side === s.id).forEach(row); });
  }

  // ---------- what is going on ----------
  stage(g: G2, v: View, now: number, t: number) {
    const ph = v.phase, X = SX + 34, TX = SX + 500, TW = SW - 530; g.textAlign = 'left';
    // the time and the fireside pot
    const pill = (x: number, w: number, a: string) => { g.fillStyle = C.panel; rr(g, x, LY, w, 54, 27); g.fill(); g.fillStyle = '#fff'; g.font = `800 29px ${TEXT}`; g.textAlign = 'center'; g.fillText(a, x + w / 2, LY + 38, w - 30); };
    pill(SX, 560, v.last ? 'The last round' : v.mins < 0 ? `Round ${v.round}` : v.mins ? `Round ${v.round}. About ${v.mins} minute${v.mins === 1 ? '' : 's'} left` : `Round ${v.round}. Last round next`); pill(SX + SW - 440, 440, `Fireside pot: ${v.pot} coins`);
    const Y = LY + 66, HH = 566; g.fillStyle = ph.k === 'turn' || ph.k === 'move' || ph.k === 'card' ? 'rgba(28,20,62,.42)' : 'rgba(28,20,62,.8)'; rr(g, SX, Y, SW, HH, 30); g.fill(); g.strokeStyle = 'rgba(255,201,60,.55)'; g.lineWidth = 3; g.stroke(); this.ticker(g, v, now, LY + 644);
    let a = '', s = '', clock = false, n = 0, sq = -1, mood: Mood = 'idle'; const by = 'by' in ph ? ph.by : '', p = by ? this.p(v, by) : null, who = p ? p.name : '';
    switch (ph.k) {
      case 'turn': clock = true; if (p!.stuck) { a = `${who} is snowed in`; s = 'Throw a double, use a shovel, or pay 50 to be dug out'; mood = 'think'; } else if (ph.again) { a = 'A double!'; s = `Another go for ${who}`; mood = 'happy'; } else { a = `${who}, throw the dice`; s = 'Everyone else: trade and plant trees on your phones'; } break;
      case 'move': this.dice(g, v, now, t); return;
      case 'buy': sq = ph.sq; a = `Will ${who} buy it?`; s = 'Say no, and everyone can bid in secret'; clock = true; break;
      case 'auction': sq = ph.sq; a = 'Secret bids!'; s = 'Bid on your phone. The most coins wins'; clock = true; break;
      case 'sold': this.sold(g, v, t); return;
      case 'card': this.card(g, v, t); return;
      case 'debt': a = `${who} owes ${ph.owe}`; s = 'Selling trees and deeds, or making a deal, to find the coins'; clock = true; mood = 'think'; break;
      case 'broke': a = `${who} is broke!`; s = ph.out ? 'That was the second time, so the town has to say goodbye' : 'The town lends a hand: 300 coins, and no rent to pay until they reach Home'; mood = 'sad'; break;
      case 'note': { const q = SQUARES[ph.sq] ? SQUARES[ph.sq].name : '', o = ph.who && ph.who !== '*' ? this.name(v, ph.who) : ''; n = ph.n;
        switch (ph.what) {
          case 'bought': a = `${who} bought it!`; s = q; sq = ph.sq; break;
          case 'rent': { a = `${who} pays ${o}`; const d = v.deeds[ph.sq]; s = `Rent on ${q}${d && d.t ? `, with ${treesWord(d.t)}` : ''}`; if (d && ph.sq === p!.at) sq = ph.sq; mood = 'sad'; break; }
          case 'bill': a = `${who} pays up`; s = 'It goes in the fireside pot'; mood = 'sad'; break; case 'coins': a = `Lucky ${who}!`; mood = 'happy'; break;
          case 'each': a = n > 0 ? `Everyone pays ${who}` : `${who} pays everyone`; mood = n > 0 ? 'happy' : 'sad'; break;
          case 'home': a = `${who} is Home`; s = 'In time to be paid'; mood = 'happy'; break; case 'kitty': a = n ? `${who} scoops the pot!` : `${who} warms their toes`; s = n ? 'Every bill since the last visit' : 'The pot is empty for now'; mood = 'happy'; break;
          case 'visit': a = `${who} is just passing`; s = 'Only visiting the snowed in'; break; case 'own': a = 'Home from home'; s = `${q} is ${who}'s own`; sq = ph.sq; break; case 'friend': a = 'Friends stay for nothing'; s = `${q} is ${o}'s`; sq = ph.sq; break; case 'guest': a = `${who} is the town's guest`; s = 'No rent until they reach Home'; mood = 'happy'; break;
          case 'slide': a = 'Snowslide!'; s = n === 3 ? `Three doubles in a row. ${who} is snowed in` : `${who} is snowed in`; n = 0; mood = 'sad'; break; case 'still': a = 'Not a double'; s = `${who} is still snowed in`; mood = 'sad'; break;
          case 'shovel': a = 'A very good shovel'; s = `${who} keeps it for a snowy day`; mood = 'happy'; break; case 'tree': a = 'A tree for nothing!'; s = `It goes on ${q}`; sq = ph.sq; mood = 'happy'; break; case 'nothing': a = n ? 'Nowhere to plant it' : 'Nothing to sweep up'; s = n ? `${who} sells the tree instead` : `${who} has no trees`; break;
        } }
    }
    const k = ease(t / 350); if (sq >= 0) deed(g, sq, X + 14, Y + 32 + (1 - k) * 40, 1, v.deeds); else if (p) { g.save(); g.beginPath(); g.rect(SX, Y, SW, HH); g.clip(); act(g, p.icon, colour(v, p), mood, X + 215, Y + HH + 34, 500, now, 1); g.restore(); }
    if (sq >= 0 && p && ph.k !== 'auction') badge(g, p.icon, colour(v, p), TX + 46, Y + 92, 46); g.textAlign = 'left'; g.fillStyle = C.gold; g.shadowColor = 'rgba(12,6,34,.95)'; g.shadowBlur = 0; g.shadowOffsetY = 3 * (g.canvas.width / W); const top = Y + (sq >= 0 && ph.k !== 'auction' ? 210 : 120), size = this.fit(g, a, TW, 70, 44), lines = g.measureText(a).width > TW ? wrap(g, a, TX, top, TW, size + 4, 2) : (g.fillText(a, TX, top), 1);
    g.fillStyle = '#fff'; g.font = `800 34px ${TEXT}`; const ys = top + 56 + (lines - 1) * (size + 4), used = wrap(g, s, TX, ys, TW, 42, 3); g.shadowColor = 'transparent'; g.shadowOffsetY = 0; if (n) this.money(g, (n > 0 ? '+' : '−') + Math.abs(n), TX + 150, ys + used * 42 + 82, 100, n > 0 ? '#8df0a8' : '#ffb0a6');
    if (ph.k === 'buy') this.money(g, String(SQUARES[ph.sq].price), TX + 130, ys + used * 42 + 80, 92, C.gold);
    if (ph.k === 'auction') { const l = v.players.filter(q => !q.out); l.forEach((q, i) => { const x = TX + 52 + (i % 4) * 142, y = ys + used * 42 + 56 + Math.floor(i / 4) * 128, inn = v.bidders.includes(q.rid); g.globalAlpha = inn ? 1 : 0.45; badge(g, q.icon, colour(v, q), x, y, 42); g.globalAlpha = 1; g.textAlign = 'center'; g.font = `800 25px ${TEXT}`; g.fillStyle = inn ? '#8df0a8' : '#e3dcff'; g.fillText(inn ? 'In!' : brief(g, q.name, 138), x, y + 71, 138); }); }
    if (clock) { const left = Math.max(0, v.until - now) / 1000, cx = SX + SW - 78, cy = ph.k === 'auction' ? Y + 80 : Y + HH - 74; g.fillStyle = left < 6 ? C.red : '#46387f'; g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `52px ${DISP}`; g.fillText(String(Math.ceil(left)), cx, cy + 18, 90); }
  }
  ticker(g: G2, v: View, now: number, y: number) {
    const l = v.news[v.news.length - 1], t = now - this.newsAt; if (!l || t > 9000) return; const k = ease(t / 400); g.save(); g.globalAlpha = k * clamp((9000 - t) / 500); g.fillStyle = '#fff3cf'; rr(g, SX, y + (1 - k) * 20, SW, 60, 22); g.fill(); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 32px ${TEXT}`; if (l.k === 'star') star(g, SX + 40, y + 31, 22); else if (l.k === 'tree') tree(g, SX + 40, y + 56, 50); else coin(g, SX + 40, y + 30, 20); g.fillStyle = C.ink; for (let s = 32; s >= 26; s -= 2) { g.font = `800 ${s}px ${TEXT}`; if (g.measureText(l.t).width <= SW - 100) break; } g.fillText(l.t, SX + 76, y + 41, SW - 100); g.restore();
  }
  dice(g: G2, v: View, now: number, t: number) {
    const ph = v.phase; if (ph.k !== 'move') return; const p = this.p(v, ph.by), Y = LY + 66, tumble = T.dice * 0.72, n = ph.d ? ph.d[0] + ph.d[1] : 0, go = SQUARES[(((ph.from + ph.steps) % N) + N) % N].name; g.textAlign = 'center';
    if (ph.d) ph.d.forEach((d, i) => { const f = clamp(t / tumble), x = SM + (i ? 130 : -130) + (1 - ease(f)) * (i ? 260 : -260), y = Y + 205 - Math.abs(Math.sin(f * Math.PI * 2.5)) * 110 * (1 - f), spin = (1 - ease(f)) * (i ? 9 : -11) + (i ? 0.1 : -0.08); die(g, x, y, 190, f < 1 ? 1 + ((Math.floor(t / (T.dice * 0.05)) * 5 + i * 3) % 6) : d, spin); });
    else { badge(g, p.icon, colour(v, p), SM, Y + 220, 92); }
    if (ph.d && t < tumble) { g.fillStyle = '#fff'; g.font = `52px ${DISP}`; g.fillText(`${p.name} throws…`, SM, Y + 420, SW - 80); return; }
    g.fillStyle = C.gold; g.font = `84px ${DISP}`; g.fillText(!ph.d ? 'Off you go!' : ph.d[0] === ph.d[1] ? `${n}, a double!` : String(n), SM, Y + 420); g.fillStyle = '#fff'; this.fit(g, `${p.name} to ${go}`, SW - 100, 48, 30); if (ph.steps) g.fillText(`${p.name} to ${go}`, SM, Y + 492, SW - 80);
  }
  card(g: G2, v: View, t: number) {
    const ph = v.phase; if (ph.k !== 'card') return; const c = cardOf(ph.c), p = this.p(v, ph.by), Y = LY + 66, k = pop((t - 350) / 450), open = ease((t - 150) / 400); cracker(g, SM, Y + 110, 2.9, open); if (k <= 0) return;
    g.save(); g.translate(SM, Y + 350); g.scale(k, k); g.fillStyle = C.paper; rr(g, -470, -150, 940, 330, 26); g.fill(); g.strokeStyle = C.red; g.lineWidth = 6; rr(g, -458, -138, 916, 306, 20); g.stroke(); g.textAlign = 'center'; g.fillStyle = C.red; const s = this.fit(g, c.t, 800, 66, 40); g.fillText(c.t, 0, -88 + s * 0.6); g.fillStyle = C.ink; g.font = `800 40px ${TEXT}`; wrap(g, c.s, 0, 22, 830, 50, 3); badge(g, p.icon, colour(v, p), -410, -130, 44); g.restore();
  }
  sold(g: G2, v: View, t: number) {
    const ph = v.phase; if (ph.k !== 'sold') return; const Y = LY + 66, X = SX + 500, WW = SW - 530; deed(g, ph.sq, SX + 48, Y + 32, 1, v.deeds); g.textAlign = 'left';
    if (!ph.by) { g.fillStyle = C.gold; g.font = `64px ${DISP}`; g.fillText('No takers', X, Y + 150, WW); g.fillStyle = '#fff'; g.font = `800 34px ${TEXT}`; wrap(g, `${SQUARES[ph.sq].name} stays with the town.`, X, Y + 215, WW, 42, 3); return; }
    const a = `${this.name(v, ph.by)} gets it!`; g.fillStyle = C.gold; this.fit(g, a, WW, 66, 36); g.fillText(a, X, Y + 94, WW); const l = ph.bids, rh = Math.min(66, 420 / l.length), most = l[0].n;
    l.forEach((b, i) => { const y = Y + 128 + i * rh, m = y + rh / 2, p = this.p(v, b.rid), f = ease((t - 300 - i * 90) / 700); badge(g, p.icon, colour(v, p), X + 30, m, Math.min(28, rh / 2 - 3)); g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, X + 72, m - 23, WW - 80, 46, 14); g.fill(); const w = (WW - 80) * (b.n / most) * f; if (w > 30) { g.fillStyle = colour(v, p); rr(g, X + 72, m - 23, w, 46, 14); g.fill(); } g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 29px ${TEXT}`; g.fillText(p.name, X + 88, m + 10, 260); g.textAlign = 'right'; g.font = `35px ${DISP}`; g.fillText(String(b.n), X + WW - 22, m + 12); });
  }
  title(g: G2, over: string, big: string, below: string) {
    const x = X0 + CW + 90, y = Y0 + CH + 90, w = 9 * CW - 180, h = 5 * CH - 180; g.fillStyle = 'rgba(28,20,62,.92)'; rr(g, x, y, w, h, 40); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke(); tree(g, x + 150, y + h - 50, 330, true); tree(g, x + w - 150, y + h - 50, 330, true); g.textAlign = 'center'; g.fillStyle = '#ffd9d2'; g.font = `800 46px ${TEXT}`; g.fillText(over, W / 2, y + 112, 850);
    g.fillStyle = C.gold; const s = this.fit(g, big, 860, 104, 60); g.fillText(big, W / 2, y + 140 + s, 880); g.fillStyle = '#fff'; g.font = `800 38px ${TEXT}`; wrap(g, below, W / 2, y + 340, 800, 50, 4);
  }

  // ---------- the count ----------
  count(g: G2, v: View, t: number, dt: number) {
    const ph = v.phase, over = ph.k === 'over', X = X0 + CW + 14, WW = 9 * CW - 28, Y = LY, l = v.players.slice().sort((a, b) => b.final!.total - a.final!.total), n = l.length, best = l[0].final!.total, top = v.solo ? l.filter(p => p.final!.total === best).map(p => p.name) : v.sides.filter(s => s.total === Math.max(...v.sides.map(q => q.total))).map(s => s.name);
    g.fillStyle = 'rgba(24,17,56,.95)'; rr(g, X, Y, WW, IH, 34); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke(); g.textAlign = 'center';
    if (over) { if (!this.bits.length) for (let i = 0; i < 24; i++) this.bits.push({ x: X + 40 + Math.random() * (WW - 80), y: Y + Math.random() * IH, v: 60 + Math.random() * 120, r: Math.random() * 6, s: 11 + Math.random() * 12, k: i % 2 }); for (const b of this.bits) { b.y += b.v * dt; if (b.y > Y + IH - 24) b.y = Y + 24; g.globalAlpha = 0.22; if (b.k) star(g, b.x, b.y, b.s); else coin(g, b.x, b.y, b.s); g.globalAlpha = 1; } }
    const head = !over ? 'Counting up…' : !v.solo && top.length > 1 ? "It's a draw!" : `${top.join(' and ')} ${v.solo && top.length < 2 ? 'wins' : 'win'}!`; g.fillStyle = C.gold; this.fit(g, head, WW - 200, 82, 48); g.fillText(head, W / 2, Y + 88, WW - 100);
    g.font = `800 32px ${TEXT}`; g.fillStyle = '#fff'; g.fillText(over && !v.solo ? `${v.sides[0].name} ${v.sides[0].total}, ${v.sides[1].name} ${v.sides[1].total}. Richest of all: ${l[0].name}!` : over ? 'The richest in Tinsel Town' : 'Coins, deeds, trees and secret wishes', W / 2, Y + 134, WW - 100);
    const y0 = Y + 176, rh = Math.min(84, (IH - (over ? 280 : 190)) / n), col = [780, 920, 1060, 1290, 1490].map(x => X + x); g.font = `800 25px ${TEXT}`; g.fillStyle = '#cfc6ee'; g.textAlign = 'right'; ['Coins', 'Deeds', 'Trees', 'Secret wish', 'Total'].forEach((h, i) => g.fillText(h, col[i], y0));
    let shown = 0; l.forEach((p, i) => { const f = p.final!, m = y0 + 14 + rh * (i + 0.5), on = over ? 1 : ease((t - 1500 - (n - 1 - i) * T.each) / 500), c = colour(v, p); if (on <= 0) return; shown++; g.globalAlpha = on; g.fillStyle = i ? 'rgba(255,255,255,.09)' : 'rgba(255,201,60,.26)'; rr(g, X + 40, m - rh / 2 + 3, WW - 80, rh - 6, 16); g.fill(); badge(g, p.icon, c, X + 94, m + 2, Math.min(34, rh / 2 - 7), over && !i); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `36px ${DISP}`; g.fillText(p.name, X + 146, m + 12, 420);
      g.textAlign = 'right'; g.font = `800 31px ${TEXT}`; [f.cash, f.deeds, f.trees].forEach((k, j) => g.fillText(String(k), col[j], m + 11)); g.fillStyle = f.wish ? '#8df0a8' : '#cfc6ee'; g.fillText(f.wish ? '+' + f.wish : '0', col[3], m + 11); g.fillStyle = QUARTERS[f.colour].c; g.beginPath(); g.arc(col[3] - 104, m, 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = C.gold; g.font = `42px ${DISP}`; g.fillText(String(f.total), col[4], m + 14); g.globalAlpha = 1; });
    if (!over && shown > this.told) { this.told = shown; count(shown); }
  }

  // ---------- before the game ----------
  lobby(g: G2, v: View, i: TvInfo) {
    g.drawImage(backdrop(), 0, 0, W, H); const P = 1238, PW = 658, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = C.gold; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#2a1a55'; g.font = `140px ${DISP}`; g.strokeText('Tinsel Town', 622, 168); g.fillText('Tinsel Town', 622, 168); g.font = `800 40px ${TEXT}`; g.fillStyle = '#fff'; g.fillText('Buy the town. Trim the trees. Trade like mad.', 622, 238, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', '#46387f', v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `800 32px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1012, 1140); } }
    g.fillStyle = C.panel; rr(g, P, 24, PW, 1000, 26); g.fill();
    if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = '#e3dcff'; g.font = `800 28px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `92px ${DISP}`; g.fillText(i.code, P + 318, 196, 320); g.fillStyle = '#e3dcff'; g.font = `700 23px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 252, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 322, 292); }
    else { g.textAlign = 'center'; g.fillStyle = '#e3dcff'; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = C.panel; rr(g, x, 290, w, 660, 26); g.fill(); g.fillStyle = c; rr(g, x + 12, 302, w - 24, 84, 18); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `46px ${DISP}`; g.fillText(head, x + w / 2, 360, w - 50); if (!l.length) { g.font = `800 34px ${TEXT}`; g.fillStyle = '#cfc6ee'; g.fillText('Nobody yet', x + w / 2, 490); }
    const rows = Math.ceil(8 / cols), rh = Math.min(120, 545 / (cols === 1 ? Math.max(5, l.length) : rows)); l.forEach((p, k) => { const px = x + 30 + Math.floor(k / rows) * (w / cols), y = 398 + (k % rows) * rh, R = Math.min(42, rh / 2 - 8); badge(g, p.icon, colour(v, p), px + R, y + rh / 2 + 6, R); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `38px ${DISP}`; g.fillText(p.name, px + R * 2 + 22, y + rh / 2 + 16, w / cols - (p.bot ? 288 : 160)); if (p.bot) { g.fillStyle = '#cfc6ee'; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 52, y + rh / 2 + 14); } });
  }
  /** set the font to the largest size at which the text fits the width */
  fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
}
