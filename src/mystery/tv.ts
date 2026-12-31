// Mistletoe Manor on the TV: the floor plan on the left, whose turn and the detectives on the right, and the theory being
// put to the table laid over the plan. Draws only from the view everyone may see, so it cannot show a secret.
import { dots, light, low } from '../party/light';
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { SUSPECTS, ROOMS, MIDDLE, cardName, kindOf, KIND_NAMES, xy, R0, MOTIVES, HAUNTS, ways, trail, type Way, type Pt } from './board';
import { T, type View } from './engine';
import { SCENE } from './scene';
import { Scares, CALM } from './scares';
import { paintPlan, picture, thing, envelope, S, BX, BY, BW, BH } from './art';

const PX = 1228, PW = 664;
const C = { night: '#1a0f20', wall: '#0f0814', panel: '#26172e', line: 'rgba(224,178,92,.35)', brass: '#e0b25c', paper: '#f4ead2', ink: '#2a1a24', dim: '#b9a7b8', snow: '#fbf5ea', red: '#ff8080', green: '#7fd69a' };
const DISP = "'Abril Fatface', Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif';
/** how long the dice take to come to rest */
const TUMBLE = 1000;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export class ManorTv implements TvGame<View> {
  start = SCENE; phoneFx = true;
  // the start theme carries on through the lobby and comes back for the ending
  music(v: View) { return v.phase.k === 'lobby' || v.phase.k === 'over' ? SCENE.music! : ['V2_manor_play', 'J3_jazz']; }
  scares = new Scares();
  page: { id: string; cv: HTMLCanvasElement } | null = null; plain = false; plan: HTMLCanvasElement | null = null; small: HTMLCanvasElement | null = null; before: View | null = null; confetti: { x: number; y: number; v: number; c: string; r: number }[] = [];
  cam = { x: BX + BW / 2, y: BY + BH / 2, z: 1 };
  /** on a phone with no TV: the house. Whose turn it is and the theories are on the phone already */
  frame(_: View, me: Watcher): Rect | null { return me.busy ? null : [BX - 10, BY - 10, BW + 20, BH + 20]; }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) this.scares.event(v, this.before); this.before = v; }
    const plain = low(); if (!this.plan || this.plain !== plain) { this.plain = plain; this.small = null; this.plan = paintPlan(W, H, plain ? 1 : Math.max(1.5, Math.min(2, innerWidth * (devicePixelRatio || 1) / W))); } // painted once, with some to spare for close-ups
    // and once more at the size it is normally seen, which old TVs copy much faster
    const m = g.getTransform ? g.getTransform() : null, wide = m ? Math.min(W, Math.max(480, Math.round(Math.hypot(m.a, m.b) * W))) : g.canvas.width;
    if (!this.small || this.small.width !== wide) { const s = this.small = document.createElement('canvas'), k = wide / W; s.width = wide; s.height = Math.round(H * k); s.getContext('2d')!.drawImage(this.plan, 0, 0, s.width, s.height); }
    const c = this.look(v, i, v.phase.k === 'lobby' || v.phase.k === 'over' || v.phase.k === 'intro' ? null : this.where(v, i.now)); g.drawImage(this.small, 0, 0, W, H);
    const carrier = v.phase.k === 'lobby' || v.phase.k === 'over' || v.phase.k === 'intro' ? null : this.where(v, i.now);
    const e = c.z > 1.002 ? 0 : 10; // room for the pieces that stand at the very edge
    g.save(); g.beginPath(); g.rect(BX - e, BY - e, BW + e * 2, BH + e * 2); g.clip();
    const jolt = this.scares.shake(); if (jolt) g.translate(jolt, 0);
    if (c.z > 1.002) { g.translate(BX + BW / 2, BY + BH / 2); g.scale(c.z, c.z); g.translate(-c.x, -c.y); if (!plain) g.drawImage(this.plan, 0, 0, W, H); }
    this.scares.light(g, v, i.now, i.dt, carrier, plain ? this.small : null); this.routes(g, v, i.now); this.pieces(g, v, i.now); if (v.phase.k !== 'lobby') this.scares.haunt(g); this.labels(g); this.throw(g, v, i.now);
    g.restore(); this.banner(g, v, i.now);
    g.fillStyle = C.panel; rr(g, PX, BY, PW, BH - 24, 22); g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
    if (v.phase.k === 'lobby') { this.lobby(g, v, i); return; }
    this.panel(g, v, i.now);
    this.story(g, v, i);
    this.scares.over(g, v, W, H, i.now);
  }
  /** the camera follows a walk and leans in when a room is chosen; the whole house is back for every decision */
  look(v: View, i: TvInfo, at: { x: number; y: number } | null) {
    const k = v.phase.k, z = CALM || !at ? 1 : k === 'move' ? 1.28 : k === 'theory' ? 1.5 : 1, c = this.cam, e = Math.min(1, i.dt * 2.4), hx = BW / 2 / z, hy = BH / 2 / z;
    const x = at && z > 1 ? Math.max(BX + hx, Math.min(BX + BW - hx, at.x)) : BX + BW / 2, y = at && z > 1 ? Math.max(BY + hy, Math.min(BY + BH - hy, at.y)) : BY + BH / 2;
    c.x += (x - c.x) * e; c.y += (y - c.y) * e; c.z += (z - c.z) * e; if (Math.abs(c.z - 1) < 0.002 && z === 1) c.z = 1; return c;
  }
  /** where the detective whose turn it is stands, also half way along a walk */
  where(v: View, now: number) {
    const ph = v.phase; if (ph.k !== 'move') return point(v.places[v.players[v.turn].suspect]);
    const stops = [ph.from, ...ph.path], t = Math.max(0, Math.min(ph.path.length, (now - ph.at) / T.hop)), k = Math.min(ph.path.length - 1, Math.floor(t)), f = ph.tunnel ? ease(t) : t - k, a = point(stops[k]), b = point(stops[k + 1]);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - Math.sin(Math.min(1, f) * Math.PI) * 9 };
  }
  /** across the house: whose turn it is, when that is a person, and what a ghost is up to */
  banner(g: G2, v: View, now: number) {
    const ph = v.phase, p = v.players[v.turn], mid = BX + BW / 2;
    if (ph.k === 'turn' && !p.bot && p.online && now - ph.at < 2600) {
      const s = now - ph.at, a = ease(s / 300) * (1 - ease((s - 2200) / 400)), y = BY + BH / 2, x = CALM ? 0 : (1 - ease(s / 380)) * -160; g.save(); g.globalAlpha = a; const q = g.createLinearGradient(BX, 0, BX + BW, 0); q.addColorStop(0, 'rgba(20,8,26,0)'); q.addColorStop(0.2, 'rgba(20,8,26,.95)'); q.addColorStop(0.8, 'rgba(20,8,26,.95)'); q.addColorStop(1, 'rgba(20,8,26,0)'); g.fillStyle = q; g.fillRect(BX, y - 105, BW, 210); g.fillStyle = C.brass; g.fillRect(BX + 160, y - 105, BW - 320, 3); g.fillRect(BX + 160, y + 102, BW - 320, 3);
      g.font = `66px ${DISP}`; const w = Math.min(560, g.measureText(p.name).width), l = mid - (w + 190) / 2 + x; head(g, p.suspect, l + 80, y, 82); g.textAlign = 'left'; g.fillStyle = C.snow; g.fillText(p.name, l + 190, y + 8, 560); g.fillStyle = C.brass; g.font = `800 32px ${TEXT}`; g.fillText('It\'s your turn', l + 192, y + 58); g.restore();
    }
    const h = v.haunt, s = h ? now - h.at : -1; if (!h || s < 0 || s > 4500 || ph.k === 'over') return;
    const t = `${v.players[h.by].name}'s ghost ${HAUNTS[h.what][1]}`, a = ease(s / 400) * (1 - ease((s - 3900) / 600)); g.save(); g.globalAlpha = a; g.font = `800 30px ${TEXT}`; const w = g.measureText(t).width + 120, y = BY + BH - 78; g.fillStyle = 'rgba(16,24,48,.94)'; rr(g, mid - w / 2, y, w, 60, 30); g.fill(); g.strokeStyle = '#a9d0ff'; g.lineWidth = 2; g.stroke(); g.globalAlpha = a * 0.75; head(g, v.players[h.by].suspect, mid - w / 2 + 38, y + 30, 25); g.globalAlpha = a; g.fillStyle = '#dcebff'; g.textAlign = 'left'; g.fillText(t, mid - w / 2 + 80, y + 41); g.restore();
  }
  labels(g: G2) { g.textAlign = 'center'; g.font = `25px ${DISP}`; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,5,16,.8)'; g.fillStyle = C.snow; ROOMS.forEach(r => { const x = BX + (r.x + r.w / 2) * S, y = BY + r.y * S + 58; g.strokeText(r.name, x, y); g.fillText(r.name, x, y); }); }

  // ---------- the roll and the way there ----------
  found: { key: string; ways: Way[] } = { key: '', ways: [] };
  /** where you can walk with this roll, and during a walk the rest of the way */
  routes(g: G2, v: View, now: number) {
    const ph = v.phase; if (ph.k !== 'rolled' && ph.k !== 'move') return; g.save(); g.translate(BX, BY); g.scale(S, S); g.lineJoin = g.lineCap = 'round';
    if (ph.k === 'move') { if (!ph.tunnel) this.arrow(g, trail(ph.from, ph.path), true, now, SUSPECTS[v.players[v.turn].suspect].color); g.restore(); return; }
    const from = v.places[v.players[v.turn].suspect], key = from + ':' + ph.steps, a = ph.dice.length ? ease((now - ph.at - TUMBLE) / 350) : 1; if (this.found.key !== key) this.found = { key, ways: ways(from, ph.steps) }; if (a <= 0) { g.restore(); return; }
    const all = this.found.ways, glow = 0.16 + 0.08 * Math.sin(now / 260); g.globalAlpha = a;
    all.filter(w => w.ok).forEach(w => { const r = ROOMS[w.r]; g.fillStyle = `rgba(255,200,100,${glow})`; g.fillRect(r.x, r.y, r.w, r.h); g.strokeStyle = '#ffd88a'; g.lineWidth = 0.12; g.strokeRect(r.x + 0.12, r.y + 0.12, r.w - 0.24, r.h - 0.24); });
    if (ph.dice.length) { all.filter(w => !w.ok).forEach(w => this.arrow(g, w.line, false, now)); all.filter(w => w.ok).forEach(w => this.arrow(g, w.line, true, now)); }
    g.restore(); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.font = `800 25px ${TEXT}`;
    all.forEach(w => { const r = ROOMS[w.r], t = w.ok && ph.dice.length ? `${w.d} step${w.d === 1 ? '' : 's'}` : w.note, x = BX + (r.x + r.w / 2) * S, y = BY + r.y * S + 86, l = g.measureText(t).width + 24; g.fillStyle = w.ok ? C.brass : 'rgba(12,5,16,.85)'; rr(g, x - l / 2, y - 17, l, 35, 9); g.fill(); g.fillStyle = w.ok ? C.ink : C.snow; g.fillText(t, x, y + 8); }); g.restore();
  }
  /** a line of moving dashes with a head on it. Drawn in squares */
  arrow(g: G2, l: Pt[], ok: boolean, now: number, c = '') {
    if (l.length < 2) return; const e = l[l.length - 1], b = l[l.length - 2], t = Math.atan2(e.y - b.y, e.x - b.x), z = ok ? 0.42 : 0.3, path = () => { g.beginPath(); l.forEach(p => g.lineTo(p.x, p.y)); g.stroke(); };
    g.setLineDash([]); g.strokeStyle = 'rgba(12,5,16,.7)'; g.lineWidth = ok ? 0.34 : 0.22; path(); g.setLineDash(ok ? [0.42, 0.34] : [0.06, 0.36]); g.lineDashOffset = CALM ? 0 : -now / 420; g.strokeStyle = c && c !== '#f1ece2' ? C.snow : ok ? '#ffd88a' : 'rgba(251,245,234,.85)'; g.lineWidth = ok ? 0.2 : 0.14; path(); g.setLineDash([]);
    g.save(); g.translate(e.x, e.y); g.rotate(t); g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * 0.7, z * 0.85); g.lineTo(-z * 0.3, 0); g.lineTo(-z * 0.7, -z * 0.85); g.closePath(); g.strokeStyle = 'rgba(12,5,16,.8)'; g.lineWidth = 0.14; g.stroke(); g.fillStyle = ok ? '#ffd88a' : C.snow; g.fill(); g.restore();
  }
  /** the dice, thrown from the detective's hand onto the rug by the tree, then how many steps are left */
  throw(g: G2, v: View, now: number) {
    const ph = v.phase;
    if (ph.k === 'move' && !ph.tunnel) { const n = ph.path.length - Math.floor(Math.max(0, now - ph.at) / T.hop); if (n > 0) { const p = this.where(v, now); g.fillStyle = C.brass; g.beginPath(); g.arc(p.x, p.y - 42, 17, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 22px ${TEXT}`; g.fillText(String(n), p.x, p.y - 34); } return; }
    if (ph.k !== 'rolled' || !ph.dice.length) return;
    const s = CALM ? 1 : Math.min(1, (now - ph.at) / TUMBLE), f = 1 - (1 - s) * (1 - s), a = point(v.places[v.players[v.turn].suspect]), cx = BX + (MIDDLE.x + MIDDLE.w / 2) * S, cy = BY + (MIDDLE.y + MIDDLE.h / 2) * S;
    ph.dice.forEach((d, n) => { const x = a.x + (cx + (n ? 54 : -54) - a.x) * f, y = a.y + (cy - 20 + (n ? 10 : -8) - a.y) * f - Math.abs(Math.sin(s * Math.PI * 2.5)) * 90 * (1 - s), r = (1 - f) * (n ? 11 : -13) + (n ? 0.16 : -0.12); g.save(); g.translate(x, y); g.rotate(r); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 10; die(g, -44, -44, 88, s < 0.85 ? 1 + (Math.floor(now / 70 + n * 3) % 6) : d); g.restore(); });
    if (s >= 1) { const z = CALM ? 1 : 1 + 0.5 * (1 - ease((now - ph.at - TUMBLE) / 250)); g.save(); g.translate(cx, cy + 84); g.scale(z, z); g.fillStyle = C.brass; rr(g, -92, -28, 184, 56, 28); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 32px ${TEXT}`; g.fillText(`${ph.steps} steps`, 0, 11); g.restore(); }
  }

  // ---------- pieces ----------
  pieces(g: G2, v: View, now: number) {
    const ph = v.phase, mover = ph.k === 'move' ? v.players[v.turn].suspect : -1;
    ROOMS.forEach((_, r) => v.weapons.map((at, w) => ({ at, w })).filter(x => x.at === r).forEach((x, n, all) => { const p = spot(r, n, all.length, 1); g.fillStyle = 'rgba(12,5,16,.62)'; g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.5; g.stroke(); g.drawImage(thing(x.w), p.x - 17, p.y - 17, 34, 34); }));
    const here = new Map<number, number[]>(); v.places.forEach((p, s) => { if (s !== mover) here.set(p, (here.get(p) || []).concat(s)); });
    const lit = v.phase.k === 'lobby' || v.phase.k === 'over' ? -1 : v.players[v.turn]?.suspect ?? -1;
    here.forEach((who, p) => who.forEach((s, n) => { const c = p < 100 ? spot(p, n, who.length, 0) : square(p, n); this.pawn(g, v, s, c.x, c.y, s === lit, now); }));
    if (ph.k === 'move') { const c = this.where(v, now); this.pawn(g, v, mover, c.x, c.y, true, now); }
  }
  pawn(g: G2, v: View, s: number, x: number, y: number, lit: boolean, now: number) {
    const p = v.players.find(q => q.suspect === s), u = SUSPECTS[s];
    g.globalAlpha = p || v.phase.k === 'lobby' ? 1 : 0.5;
    if (lit) { g.strokeStyle = C.snow; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 26 + Math.sin(now / 220) * 3, 0, 7); g.stroke(); }
    head(g, s, x, y, 21); g.globalAlpha = 1;
    if (p) { g.fillStyle = u.color; g.beginPath(); g.arc(x + 15, y + 15, 10, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke(); g.fillStyle = u.ink; g.textAlign = 'center'; g.font = `800 14px ${TEXT}`; g.fillText(p.name.slice(0, 1).toUpperCase(), x + 15, y + 20); }
  }

  // ---------- lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const mid = PX + PW / 2; g.textAlign = 'center';
    g.fillStyle = C.brass; g.font = `62px ${DISP}`; g.fillText('Mistletoe Manor', mid, BY + 82);
    g.fillStyle = C.dim; g.font = `600 24px ${TEXT}`; g.fillText('Lord Mistletoe is dead under his own tree. One of you did it.', mid, BY + 122, PW - 50);
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), PX + 36, BY + 150, 216, 216); g.textAlign = 'left';
      g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.fillText('Scan to join, or type the code', PX + 280, BY + 190);
      g.fillStyle = C.snow; g.font = `800 100px ${TEXT}`; g.fillText(i.code, PX + 276, BY + 290);
      g.fillStyle = C.dim; g.font = `600 20px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), PX + 280, BY + 334, PW - 310);
    } else { g.fillStyle = C.dim; g.font = `700 28px ${TEXT}`; g.fillText('Opening a room…', mid, BY + 260); }
    g.textAlign = 'left'; g.fillStyle = C.brass; g.font = `800 26px ${TEXT}`; g.fillText(v.players.length ? `Detectives, ${v.players.length} of 8` : 'Waiting for detectives', PX + 36, BY + 418);
    v.players.forEach((p, n) => {
      const x = PX + 36 + (n % 2) * 306, y = BY + 430 + (n >> 1) * 48, u = SUSPECTS[p.suspect];
      head(g, p.suspect, x + 18, y + 20, 21); g.textAlign = 'left';
      g.fillStyle = C.snow; g.font = `800 25px ${TEXT}`; g.fillText(p.name, x + 46, y + 18, 246); g.fillStyle = C.dim; g.font = `600 21px ${TEXT}`; g.fillText(p.bot ? u.name + ', computer' : u.name, x + 46, y + 40, 246);
    });
  }

  // ---------- the right-hand panel ----------
  panel(g: G2, v: View, now: number) {
    const ph = v.phase, p = v.players[v.turn];
    g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`; g.fillText(ph.k === 'over' ? 'Case closed' : `Turn ${v.turns}`, PX + 32, BY + 46);
    g.fillStyle = C.snow; g.font = `50px ${DISP}`; g.fillText(p.name, PX + 32, BY + 102, 430);
    g.fillStyle = C.snow; g.font = `700 26px ${TEXT}`; wrap(g, this.status(v, now), PX + 32, BY + 144, PW - 64, 33, 2);
    if (v.until && (ph.k === 'turn' || ph.k === 'rolled' || ph.k === 'theory' || ph.k === 'end' || ph.k === 'show')) {
      const left = Math.max(0, v.until - now), a = v.players[ph.k === 'show' ? v.players.findIndex(q => q.rid === ph.by) : v.turn];
      if (!a.bot && a.online && left < 31000) { g.textAlign = 'right'; g.fillStyle = left < 11000 ? C.red : C.dim; g.font = `800 26px ${TEXT}`; g.fillText(`${Math.ceil(left / 1000)}s`, PX + PW - 32, BY + 46); g.textAlign = 'left'; }
    }
    const y0 = BY + 204, few = v.players.length < 7, rh = few ? 66 : 57;
    v.players.forEach((q, n) => {
      const y = y0 + n * rh, w = SUSPECTS[q.suspect];
      if (n === v.turn && ph.k !== 'over') { g.fillStyle = 'rgba(224,178,92,.16)'; rr(g, PX + 18, y, PW - 36, rh - 5, 12); g.fill(); }
      g.globalAlpha = q.out ? 0.5 : 1;
      const cy = y + (rh - 5) / 2; head(g, q.suspect, PX + 52, cy, few ? 26 : 23);
      g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 ${few ? 30 : 27}px ${TEXT}`; g.fillText(q.name, PX + 88, cy + 10, 246);
      g.fillStyle = q.out ? C.red : C.dim; g.font = `700 25px ${TEXT}`; g.fillText(q.out ? 'Out of the hunt' : !q.online ? 'Away' : w.name, PX + 346, cy + 9, 196);
      for (let c = 0; c < Math.min(q.cards, 11); c++) { g.fillStyle = '#7a2438'; rr(g, PX + PW - 48 - c * 9, cy - 13, 18, 26, 3); g.fill(); g.strokeStyle = C.paper; g.lineWidth = 1.5; g.stroke(); }
      g.globalAlpha = 1;
    });
    // the latest theories, as many as there is room for: who asked, the three cards, and what came of it
    const live = ph.k === 'ask' || ph.k === 'show', top = y0 + v.players.length * rh + 40, high = 76, fit = Math.floor((BY + BH - 50 - top) / high), all = live ? v.theories.slice(0, -1) : v.theories;
    g.fillStyle = C.brass; g.font = `800 27px ${TEXT}`; g.fillText('Theories so far', PX + 32, top); if (all.length > fit) { g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`; g.fillText(`latest ${fit} of ${all.length}`, PX + PW - 32, top); g.textAlign = 'left'; }
    if (!all.length) { g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText('None yet. Walk to a room to start one.', PX + 32, top + 40, PW - 64); }
    all.slice(-fit).reverse().forEach((t, n) => {
      const y = top + 16 + n * high; head(g, v.players[t.who].suspect, PX + 52, y + 30, 21);
      t.cards.forEach((c, k) => { const x = PX + 84 + k * 58; g.save(); rr(g, x, y + 3, 56, 56, 8); g.clip(); g.drawImage(picture(c) as CanvasImageSource, x, y + 3, 56, 56); g.restore(); g.strokeStyle = '#b0843c'; g.lineWidth = 1.5; rr(g, x, y + 3, 56, 56, 8); g.stroke(); });
      g.fillStyle = C.snow; g.font = `800 25px ${TEXT}`; g.fillText(t.cards.map((c, k) => (k ? cardName(c) : SUSPECTS[c].short)).join(', '), PX + 268, y + 27, PW - 290);
      g.fillStyle = t.by >= 0 ? C.dim : C.red; g.font = `700 24px ${TEXT}`; g.fillText(t.by < 0 ? 'Nobody could show a card!' : `${v.players[t.by].name} showed a card`, PX + 268, y + 56, PW - 290);
    });
  }
  status(v: View, now: number): string {
    const ph = v.phase, p = v.players[v.turn], at = v.places[p.suspect];
    switch (ph.k) {
      case 'intro': return 'goes first.';
      case 'turn': return p.bot ? 'Thinking it over…' : !p.online ? 'Away. Their turn will be skipped.' : v.settings.walk === 'any' ? 'Your turn. Look at your phone.' : 'Your turn. Roll the dice on your phone.';
      case 'rolled': return ph.dice.length ? now - ph.at < TUMBLE ? 'Rolling…' : `Rolled ${ph.steps}. Where to?` : 'Where to?';
      case 'move': return ph.tunnel ? 'Down the secret tunnel…' : 'On the move…';
      case 'theory': return `In the ${ROOMS[at].name}, forming a theory…`;
      case 'ask': return 'Can anyone prove it wrong?';
      case 'show': return `${v.players.find(q => q.rid === ph.by)!.name} is choosing a card to show.`;
      case 'end': return 'Taking notes…';
      case 'accuse': return 'Makes an accusation!';
      case 'wrong': return 'Got it wrong, and is out.';
      case 'over': return ph.why === 'escaped' ? 'The murderer got away.' : 'The case is over.';
      default: return '';
    }
  }

  // ---------- over the plan ----------
  /** room: its picture fills the back of the sheet, half in shadow */
  sheet(g: G2, h: number, a: number, room = -1) {
    const w = 860, x = BX + (BW - w) / 2, y = BY + (BH - h) / 2 + (1 - a) * 30; g.globalAlpha = a;
    g.fillStyle = 'rgba(10,5,14,.55)'; g.fillRect(BX, BY, BW, BH);
    g.fillStyle = '#221329'; rr(g, x, y, w, h, 24); g.fill();
    if (room >= 0 && this.plan) { const plan = this.plan, o = ROOMS[room], k = plan.width / W, rw = o.w * S, rh = o.h * S - 36, z = Math.max(w / rw, h / rh), sw = w / z, sh = h / z, view = (g: G2, x: number, y: number, a: number) => { g.save(); rr(g, x, y, w, h, 24); g.clip(); g.globalAlpha = a * 0.62; g.drawImage(plan, (BX + o.x * S + (rw - sw) / 2) * k, (BY + o.y * S + 34 + (rh - sh) / 2) * k, sw * k, sh * k, x, y, w, h); g.globalAlpha = a; const q = g.createRadialGradient(x + w / 2, y + h * 0.38, 60, x + w / 2, y + h * 0.45, w * 0.62); q.addColorStop(0, 'rgba(34,14,34,.35)'); q.addColorStop(1, 'rgba(16,6,22,.94)'); g.fillStyle = q; g.fillRect(x, y, w, h); g.restore(); };
      // a TV paints it once and keeps it for as long as this sheet is up
      if (light.on) { const id = [room, h, plan.width, light.scale].join(); let c = this.page; if (!c || c.id !== id) { const cv = c ? c.cv : document.createElement('canvas'); cv.width = dots(w); cv.height = dots(h); const q = cv.getContext('2d')!; q.scale(cv.width / w, cv.height / h); q.fillStyle = '#221329'; rr(q, 0, 0, w, h, 24); q.fill(); view(q, 0, 0, 1); c = this.page = { id, cv }; } g.drawImage(c.cv, x, Math.round(y), w, h); } else view(g, x, y, a);
      rr(g, x, y, w, h, 24); }
    g.strokeStyle = C.brass; g.lineWidth = 3; g.stroke(); g.textAlign = 'center';
    return { x, y, w, mid: x + w / 2 };
  }
  /** the story, then the three secret cards go into the envelope and the rest are dealt. s runs 0 to 1 */
  opening(g: G2, v: View, s: number, a: number) {
    const b = this.sheet(g, 620, a);
    if (s < 0.52) {
      g.globalAlpha = a * (1 - ease((s - 0.48) / 0.04)); g.fillStyle = C.brass; g.font = `76px ${DISP}`; g.fillText('Mistletoe Manor', b.mid, b.y + 150);
      g.fillStyle = C.snow; g.font = `700 36px ${TEXT}`; wrap(g, 'Lord Mistletoe was found under the Christmas tree, and he was not wrapped. Someone in this house did it, with something, somewhere.', b.mid, b.y + 250, b.w - 120, 52, 5); g.globalAlpha = 1; return;
    }
    const y = b.y + 330, sealed = s > 0.75, hit = sealed ? Math.max(0, 1 - (s - 0.75) / 0.03) : 0; g.fillStyle = C.brass; g.font = `50px ${DISP}`; g.fillText(s < 0.76 ? 'Who, with what, and where?' : 'The rest are yours', b.mid, b.y + 80);
    // dealt cards fly out from behind the envelope to everyone's portrait
    const n = v.players.length, gap = Math.min(130, 800 / n), total = v.players.reduce((m, p) => m + p.cards, 0), px = (k: number) => b.mid + (k - (n - 1) / 2) * gap, py = b.y + 510;
    if (s > 0.74) { g.globalAlpha = ease((s - 0.74) / 0.04); v.players.forEach((p, k) => { head(g, p.suspect, px(k), py, 34); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 24px ${TEXT}`; g.fillText(p.name, px(k), py + 64, gap - 8); }); g.globalAlpha = 1; }
    for (let k = 0; k < total; k++) { const f = ease((s - 0.79 - k * 0.0072) / 0.03); if (f <= 0 || f >= 1) continue; const w = k % n; mini(g, b.mid + (px(w) - b.mid) * f, y + (py - y) * f, f * 5 + k); }
    // the three go in from left, middle and right
    ['Who', 'What with', 'Where'].forEach((name, k) => { const f = ease((s - 0.54 - k * 0.06) / 0.05), x = b.mid + (k - 1) * 240; if (f >= 1) return; g.save(); g.globalAlpha = Math.min(1, (s - 0.52) / 0.02) * (1 - Math.max(0, f - 0.85) / 0.15); g.translate(x + (b.mid - x) * f, b.y + 200 + (y - b.y - 200) * f); g.rotate(f * (k - 1) * -0.5); g.scale(1 - f * 0.45, 1 - f * 0.45); back(g, -60, -80, 120, 160); if (!f) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 24px ${TEXT}`; g.fillText(name, 0, 112); } g.restore(); });
    envelope(g, null, b.mid, y, (sealed ? 2.3 : 2.2) + hit * 0.45); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 28px ${TEXT}`; if (s < 0.74) g.fillText('Three cards are sealed in the envelope', b.mid, b.y + 560); else g.fillText('Look at your phone. Nothing you hold is in the envelope.', b.mid, b.y + 126);
  }
  story(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, now = i.now; if (!('at' in ph)) return;
    const a = ease((now - ph.at) / 350), who = v.players[v.turn].name;
    if (ph.k === 'intro') { this.opening(g, v, (now - ph.at) / T.intro, a); return; }
    if (ph.k === 'ask' || ph.k === 'show' || ph.k === 'end') {
      const t = v.theories[v.theories.length - 1]; if (!t) return;
      const n = v.players.length, b = this.sheet(g, 640, t.passed.length || ph.k !== 'ask' ? 1 : a, t.cards[2] - R0);
      g.fillStyle = C.snow; g.font = `44px ${DISP}`; g.fillText(`${who}'s theory`, b.mid, b.y + 72, b.w - 240); head(g, v.players[t.who].suspect, b.x + 72, b.y + 66, 42);
      t.cards.forEach((c, k) => card(g, c, b.mid - 285 + k * 200, b.y + 106, 170, 226));
      const gap = Math.min(150, 780 / Math.max(1, n - 1)), asking = ph.k === 'ask' ? (t.who + ph.i) % n : ph.k === 'show' ? v.players.findIndex(q => q.rid === ph.by) : t.by;
      for (let k = 1; k < n; k++) {
        const q = (t.who + k) % n, p = v.players[q], x = b.mid + (k - n / 2) * gap, y = b.y + 408, passed = t.passed.includes(q);
        g.globalAlpha = passed || (q === asking && !(ph.k === 'ask' && ph.i >= n)) ? 1 : 0.35;
        head(g, p.suspect, x, y, 34);
        if (q === asking && ph.k !== 'end') { g.strokeStyle = C.snow; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 38 + Math.sin(now / 150) * 3, 0, 7); g.stroke(); }
        g.fillStyle = C.snow; g.font = `700 24px ${TEXT}`; const two = p.name.length > 9 && gap < 140 && p.name.indexOf(' ') > 0, low = two ? 22 : 0; if (two) { const c = p.name.lastIndexOf(' '); g.fillText(p.name.slice(0, c), x, y + 60, gap - 8); g.fillText(p.name.slice(c + 1), x, y + 82, gap - 8); } else g.fillText(p.name, x, y + 60, gap - 8);
        g.fillStyle = passed ? C.dim : C.green; g.font = `800 24px ${TEXT}`; if (passed) g.fillText('nothing', x, y + 87 + low, gap - 8); else if (t.by === q) g.fillText('a card!', x, y + 87 + low, gap - 8);
      }
      g.globalAlpha = 1; g.fillStyle = ph.k === 'end' && t.by < 0 ? C.red : C.snow; g.font = `800 32px ${TEXT}`;
      g.fillText(ph.k === 'end' ? (t.by >= 0 ? `${v.players[t.by].name} secretly showed ${who} a card.` : 'Nobody could show a card. Interesting…') : ph.k === 'show' ? `${v.players[asking].name} has something to show…` : ph.i < n ? `Can ${v.players[asking].name} prove it wrong?` : 'Nobody?', b.mid, b.y + 584, b.w - 60);
      // the card itself goes across the table, face down
      if (ph.k === 'end' && t.by >= 0) { const f = ease((now - ph.at - 150) / 800), k = (t.by - t.who + n) % n, x = b.mid + (k - n / 2) * gap; if (f > 0 && f < 1) mini(g, x + (b.x + 72 - x) * f, b.y + 408 + (66 - 408) * f - Math.sin(f * Math.PI) * 50, f * 6.28, 1.5); }
      return;
    }
    if (ph.k === 'accuse' || ph.k === 'wrong') {
      const wrong = ph.k === 'wrong', s = (now - ph.at) / T.drum, k = wrong ? 1 : Math.min(1, s / 0.88), hush = !wrong && s > 0.88, beat = this.scares.pulse(v, now);
      g.save(); if (!CALM && !hush && !wrong) { const z = 1 + beat * 0.012 * k; g.translate(BX + BW / 2, BY + BH / 2); g.scale(z, z); g.translate(-(BX + BW / 2), -(BY + BH / 2)); }
      const b = this.sheet(g, 690, wrong ? 1 : a, ph.cards[2] - R0);
      g.fillStyle = C.brass; g.font = `50px ${DISP}`; g.fillText(`${who} accuses!`, b.mid, b.y + 76, b.w - 80);
      // each card turns over on a stroke of the clock
      ph.cards.forEach((c, n) => { const f = wrong ? 1 : Math.max(0, Math.min(1, (s - 0.12 - n * 0.16) / 0.05)), x = b.mid - 220 + n * 220, q = Math.abs(Math.cos(f * Math.PI)); g.save(); g.globalAlpha *= wrong ? 0.55 : 1; g.translate(x, 0); g.scale(Math.max(0.02, q), 1); if (f < 0.5) back(g, -95, b.y + 106, 190, 252); else card(g, c, -95, b.y + 106, 190, 252); g.restore(); });
      if (!wrong) {
        // the envelope strains at its seal, and light gets out
        const y = b.y + 500, j = CALM || hush ? 0 : k * k * 5, x = b.mid + Math.sin(now / 23) * j, e = Math.max(0, (k - 0.35) / 0.65); g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(b.mid, y, 10, b.mid, y, 260); q.addColorStop(0, `rgba(255,190,90,${hush ? 0.12 : e * 0.75 + beat * 0.15})`); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(b.mid - 260, y - 130, 520, 260); g.restore();
        envelope(g, null, x, y + Math.cos(now / 19) * j, 1.7 + beat * 0.06); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 30px ${TEXT}`; g.fillText(hush ? '' : s < 0.12 ? 'The envelope, please' : s < 0.55 ? cardLine(ph.cards, Math.floor((s - 0.12) / 0.16)) : 'Is it true?', b.mid, b.y + 648, b.w - 60);
      } else { const z = ease((now - ph.at) / 220); g.save(); g.translate(b.mid, b.y + 490); g.scale(2.4 - 1.4 * z, 2.4 - 1.4 * z); g.globalAlpha = z; g.fillStyle = C.red; g.font = `110px ${DISP}`; g.fillText('Wrong!', 0, 0); g.restore(); g.fillStyle = C.snow; g.font = `700 28px ${TEXT}`; wrap(g, `At least one of those is innocent. ${who} is out, but still has to show cards.`, b.mid, b.y + 570, b.w - 120, 38, 2); }
      g.restore(); return;
    }
    if (ph.k === 'over' && ph.why === 'solved' && now < ph.at + T.howl) { moonrise(g, (now - ph.at) / T.howl); return; }
    if (ph.k === 'over' && v.envelope) {
      const since = now - ph.at - (ph.why === 'solved' ? T.howl : 0), b = this.sheet(g, 900, ease(since / 350), v.envelope[2] - R0), w = v.players.find(p => p.rid === ph.winner), soon = (n: number) => { g.globalAlpha = ease((since - n) / 450); };
      g.fillStyle = C.brass; g.font = `62px ${DISP}`; g.fillText(w ? `${w.name} ${ph.why === 'solved' ? 'solved it!' : 'wins!'}` : 'The murderer got away!', b.mid, b.y + 88, b.w - 80);
      g.fillStyle = C.snow; g.font = `700 27px ${TEXT}`; g.fillText(ph.why === 'last' ? 'The last detective still on the case.' : ph.why === 'escaped' ? 'Every detective accused the wrong person.' : `It took ${v.turns} turn${v.turns === 1 ? '' : 's'} and ${v.theories.length} ${v.theories.length === 1 ? 'theory' : 'theories'}.`, b.mid, b.y + 130);
      v.envelope.forEach((c, k) => { soon(500 + k * 350); card(g, c, b.mid - 315 + k * 220, b.y + 158, 190, 252); }); soon(1700);
      g.fillStyle = C.snow; g.font = `700 30px ${TEXT}`; g.fillText(`It was ${cardName(v.envelope[0])}, in the ${cardName(v.envelope[2])}, with the ${cardName(v.envelope[1])}.`, b.mid, b.y + 462, b.w - 70); soon(2500);
      g.fillStyle = C.brass; g.font = `700 28px ${TEXT}`; g.fillText('Why?', b.mid, b.y + 516); g.fillStyle = C.snow; g.font = `italic 600 26px ${TEXT}`; wrap(g, MOTIVES[v.envelope[0]], b.mid, b.y + 554, b.w - 60, 36, 2);
      honours(v).forEach((h, k, all) => { soon(3400 + k * 300); const x = b.mid + (k - (all.length - 1) / 2) * 268; g.fillStyle = 'rgba(12,5,16,.72)'; rr(g, x - 126, b.y + 626, 252, 156, 16); g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke(); head(g, h.suspect, x, b.y + 668, 30); g.fillStyle = C.brass; g.font = `800 25px ${TEXT}`; g.fillText(h.title, x, b.y + 722, 236); g.fillStyle = C.snow; g.font = `700 24px ${TEXT}`; g.fillText(h.who, x, b.y + 748, 236); g.fillStyle = C.dim; g.font = `600 21px ${TEXT}`; g.fillText(h.why, x, b.y + 772, 236); }); g.globalAlpha = 1;
      if (w) { while (this.confetti.length < 120) this.confetti.push({ x: BX + Math.random() * BW, y: -Math.random() * H, v: 130 + Math.random() * 170, c: SUSPECTS[this.confetti.length % 8].color, r: 6 + Math.random() * 7 });
        this.confetti.forEach(c => { c.y += c.v * i.dt; if (c.y > H) c.y = -20; g.save(); g.translate(c.x, c.y); g.rotate(c.y / 60); g.scale(1, Math.cos(c.y / 23)); g.fillStyle = c.c; g.fillRect(-c.r / 2, -c.r * 0.3, c.r, c.r * 0.6); g.restore(); }); }
    }
  }
}
const names = (v: View, a: number[]) => { const n = a.map(i => v.players[i].name); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };

// ---------- where things stand ----------
const mid = (r: number) => ({ x: BX + (ROOMS[r].x + ROOMS[r].w / 2) * S, y: BY + (ROOMS[r].y + ROOMS[r].h / 2) * S });
function point(p: number) { return p < 100 ? mid(p) : square(p, 0); }
function square(p: number, n: number) { const c = xy(p); return { x: BX + (c.x + 0.5) * S + n * 8, y: BY + (c.y + 0.5) * S - n * 8 }; }
/** a tidy row in a room: people in the middle, weapons along the bottom */
function spot(r: number, n: number, of: number, row: number) { const m = mid(r), gap = Math.min(44, (ROOMS[r].w * S - 60) / of); return { x: m.x + (n - (of - 1) / 2) * gap, y: row ? BY + (ROOMS[r].y + ROOMS[r].h) * S - 30 : m.y + 6 }; }
/** a suspect's portrait in a ring of their colour */
const heads = new Map<number, { of: unknown; cv: HTMLCanvasElement }>();
function head(g: G2, s: number, x: number, y: number, r: number) {
  const of = picture(s); let h = heads.get(s);
  if (!h || h.of !== of) { const cv = document.createElement('canvas'); cv.width = cv.height = 160; const c = cv.getContext('2d')!; c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(83, 86, 70, 0, 7); c.fill(); c.fillStyle = SUSPECTS[s].color; c.beginPath(); c.arc(80, 80, 70, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(80, 80, 60, 0, 7); c.clip(); c.drawImage(of as CanvasImageSource, 10, 14, 140, 140); c.restore(); c.strokeStyle = 'rgba(20,8,20,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(80, 80, 60, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(80, 80, 68, 3.4, 5.2); c.stroke(); h = { of, cv }; heads.set(s, h); }
  const z = r / 70 * 80; g.drawImage(h.cv, x - z, y - z, z * 2, z * 2);
}
const cardLine = (cs: number[], n: number) => (n <= 0 ? `${cardName(cs[0])}…` : n === 1 ? `…with the ${cardName(cs[1])}…` : `…in the ${cardName(cs[2])}!`);
function card(g: G2, c: number, x: number, y: number, w: number, h: number) {
  const k = kindOf(c), p = w - 20, q = h * 0.62;
  g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, x + 5, y + 9, w, h, 14); g.fill(); g.fillStyle = C.paper; rr(g, x, y, w, h, 14); g.fill();
  g.save(); rr(g, x + 10, y + 10, p, q, 9); g.clip(); const z = Math.max(p, q); g.drawImage(picture(c) as CanvasImageSource, x + 10 + (p - z) / 2, y + 10 + (q - z) / 2, z, z); g.restore(); g.strokeStyle = '#b0843c'; g.lineWidth = 2.5; rr(g, x + 10, y + 10, p, q, 9); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#7a6470'; g.font = `700 ${Math.round(w * 0.1)}px ${TEXT}`; g.fillText(KIND_NAMES[k], x + w / 2, y + h * 0.77);
  g.fillStyle = C.ink; g.font = `800 ${Math.round(w * 0.128)}px ${TEXT}`; g.fillText(cardName(c), x + w / 2, y + h * 0.89, w - 16);
}
/** a small card face down, in the air */
function mini(g: G2, x: number, y: number, turn: number, z = 1) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(z, z); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.fillStyle = C.paper; rr(g, -17, -24, 34, 48, 5); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#7a2438'; rr(g, -13, -20, 26, 40, 3); g.fill(); g.strokeStyle = C.brass; g.lineWidth = 1.2; rr(g, -9, -16, 18, 32, 2); g.stroke(); g.restore(); }
/** up to three small awards for the end, from what everybody saw */
function honours(v: View): { title: string; suspect: number; who: string; why: string }[] {
  const out: { title: string; suspect: number; who: string; why: string }[] = [], env = v.envelope!, times = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const top = (f: (i: number) => number) => { let b = -1, m = 0, tie = false; v.players.forEach((_, i) => { const n = f(i); if (n > m) { m = n; b = i; tie = false; } else if (n === m) tie = true; }); return b < 0 || tie ? null : { p: v.players[b], n: m }; };
  const near = v.theories.map((t, i) => ({ t, i, hits: t.cards.filter(c => env.includes(c)).length })).filter(x => x.hits > 1).sort((a, b) => b.hits - a.hits || a.i - b.i)[0];
  if (near) { const p = v.players[near.t.who]; out.push({ title: 'First on the scent', suspect: p.suspect, who: p.name, why: `${near.hits === 3 ? 'all three' : 'two of three'} in theory ${near.i + 1}` }); }
  const busy = top(i => v.theories.filter(t => t.who === i).length); if (busy) out.push({ title: 'Busiest mind', suspect: busy.p.suspect, who: busy.p.name, why: times(busy.n, 'theor').replace(/theors?$/, busy.n === 1 ? 'theory' : 'theories') });
  const spoil = top(i => v.theories.filter(t => t.by === i).length); if (spoil) out.push({ title: 'Chief spoilsport', suspect: spoil.p.suspect, who: spoil.p.name, why: `showed ${times(spoil.n, 'card')}` });
  const named = SUSPECTS.map((u, i) => ({ u, i, n: v.theories.filter(t => t.cards[0] === i).length })).filter(x => x.i !== env[0]).sort((a, b) => b.n - a.n)[0];
  if (named.n > 1) out.push({ title: 'Wrongly suspected', suspect: named.i, who: named.u.name, why: times(named.n, 'time') });
  return out.slice(0, 3);
}
/** a card face down */
function back(g: G2, x: number, y: number, w: number, h: number) {
  g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, x + 5, y + 9, w, h, 14); g.fill(); g.fillStyle = C.paper; rr(g, x, y, w, h, 14); g.fill(); g.fillStyle = '#5c1428'; rr(g, x + 9, y + 9, w - 18, h - 18, 9); g.fill(); g.strokeStyle = C.brass; g.lineWidth = 2; rr(g, x + 16, y + 16, w - 32, h - 32, 6); g.stroke();
  g.textAlign = 'center'; g.fillStyle = C.brass; g.font = `${Math.round(w * 0.5)}px ${DISP}`; g.fillText('?', x + w / 2, y + h * 0.6);
}
/** a right answer, before anyone is told: the moon comes up and a wolf calls */
function moonrise(g: G2, s: number) {
  g.save(); g.beginPath(); g.rect(BX, BY, BW, BH); g.clip(); g.globalAlpha = ease(s * 6); const q = g.createLinearGradient(0, BY, 0, BY + BH); q.addColorStop(0, '#04051a'); q.addColorStop(1, '#1f2c5c'); g.fillStyle = q; g.fillRect(BX, BY, BW, BH);
  const cx = BX + BW * 0.56, cy = BY + BH * (0.62 - 0.2 * ease(s * 1.2)), m = g.createRadialGradient(cx, cy, 150, cx, cy, 620); m.addColorStop(0, 'rgba(225,232,255,.55)'); m.addColorStop(1, 'rgba(120,150,255,0)');
  for (let n = 0; n < 90; n++) { g.fillStyle = `rgba(255,255,255,${0.25 + (n % 5) * 0.12})`; g.fillRect(BX + (n * 397) % BW, BY + (n * 211) % (BH * 0.7), 2 + n % 2, 2 + n % 2); }
  g.fillStyle = m; g.fillRect(BX, BY, BW, BH); const f = g.createRadialGradient(cx - 60, cy - 60, 20, cx, cy, 215); f.addColorStop(0, '#fffef2'); f.addColorStop(1, '#c9d2ec'); g.fillStyle = f; g.beginPath(); g.arc(cx, cy, 210, 0, 7); g.fill(); g.fillStyle = 'rgba(140,150,190,.28)'; [[-80, -60, 46], [60, 20, 60], [-30, 90, 34], [90, -100, 26], [-120, 50, 24]].forEach(([a, b, r]) => { g.beginPath(); g.arc(cx + a, cy + b, r, 0, 7); g.fill(); });
  g.fillStyle = '#060614'; g.beginPath(); g.moveTo(BX, BY + BH); g.lineTo(BX, BY + BH * 0.86); g.bezierCurveTo(BX + BW * 0.25, BY + BH * 0.8, BX + BW * 0.36, BY + BH * 0.72, BX + BW * 0.52, BY + BH * 0.715); g.bezierCurveTo(BX + BW * 0.7, BY + BH * 0.71, BX + BW * 0.78, BY + BH * 0.88, BX + BW, BY + BH * 0.84); g.lineTo(BX + BW, BY + BH); g.fill();
  g.save(); g.translate(BX + BW * 0.52, BY + BH * 0.722); g.scale(1.9, 1.9); g.fill(new Path2D(WOLF)); g.restore(); g.restore();
}
/** sitting, facing right, head thrown back. The ground is at 0 */
const WOLF = 'M-34 2 C-52 2 -62 -4 -66 -14 C-56 -8 -46 -8 -38 -12 C-42 -34 -30 -54 -14 -68 C-8 -76 -6 -84 -4 -92 L-14 -104 L0 -102 C4 -108 10 -112 18 -120 L38 -142 L43 -139 L36 -126 L45 -132 L46 -127 L32 -110 C28 -102 26 -94 26 -86 C28 -72 26 -60 22 -50 C22 -34 24 -18 26 -4 L34 -1 L34 2 L14 2 C12 -10 10 -20 6 -28 C4 -18 4 -10 8 -4 L16 -1 L16 2 Z';
function die(g: G2, x: number, y: number, s: number, n: number) {
  g.fillStyle = C.paper; rr(g, x, y, s, s, 13); g.fill(); g.fillStyle = '#8c1f30';
  const d = s * 0.26, P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][n];
  P.forEach(([a, b]) => { g.shadowColor = 'transparent'; g.beginPath(); g.arc(x + s / 2 + a * d, y + s / 2 + b * d, s * 0.09, 0, 7); g.fill(); });
}
