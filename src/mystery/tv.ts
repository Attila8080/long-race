// Mistletoe Manor on the TV: the floor plan on the left, whose turn and the detectives on the right, and the theory being
// put to the table laid over the plan. Draws only from the view everyone may see, so it cannot show a secret.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { TvGame, TvInfo } from '../party/types';
import { SUSPECTS, WEAPONS, ROOMS, COLS, ROWS, MIDDLE, cardName, cardIcon, kindOf, KIND_NAMES, xy, isCorridor, R0 } from './board';
import { T, type View } from './engine';
import { SCENE } from './scene';
import { Scares } from './scares';

const S = 42, BX = 24, BY = 36, BW = COLS * S, BH = ROWS * S, PX = 1228, PW = 664;
const C = { night: '#1a0f20', wall: '#0f0814', panel: '#26172e', line: 'rgba(224,178,92,.35)', brass: '#e0b25c', paper: '#f4ead2', ink: '#2a1a24', dim: '#b9a7b8', snow: '#fbf5ea', red: '#ff8080', green: '#7fd69a' };
const DISP = "'Abril Fatface', Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif';
const FLOOR = ['#26345c', '#5b2f49', '#6b5a3c', '#5a3a22', '#5c2630', '#2f4a36', '#43384e', '#7a3329', '#2c5257'];
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export class ManorTv implements TvGame<View> {
  start = SCENE;
  // the start theme carries on through the lobby and comes back for the ending
  music(v: View) { return v.phase.k === 'lobby' || v.phase.k === 'over' ? SCENE.music! : ['V2_manor_play', 'J3_jazz']; }
  scares = new Scares();
  plan: HTMLCanvasElement | null = null; lettered = false; before: View | null = null; confetti: { x: number; y: number; v: number; c: string; r: number }[] = [];
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) this.scares.event(v, this.before); this.before = v; }
    // drawn once, and once more when the lettering has arrived
    const font = !document.fonts || document.fonts.check("27px 'Abril Fatface'");
    if (!this.plan || (font && !this.lettered)) { this.plan = drawPlan(); this.lettered = font; }
    g.drawImage(this.plan, 0, 0, W, H);
    this.pieces(g, v, i.now);
    if (v.phase.k !== 'lobby') { const u = v.places[v.players[v.turn].suspect]; this.scares.gloom(g, v, { x: BX - 4, y: BY - 4, w: BW + 8, h: BH + 8 }, v.phase.k === 'over' || v.phase.k === 'intro' ? null : point(u)); }
    g.fillStyle = C.panel; rr(g, PX, BY, PW, BH - 24, 22); g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
    if (v.phase.k === 'lobby') { this.lobby(g, v, i); return; }
    this.panel(g, v, i.now);
    this.story(g, v, i);
    this.scares.over(g, v, W, H, i.now);
  }

  // ---------- pieces ----------
  pieces(g: G2, v: View, now: number) {
    const ph = v.phase, mover = ph.k === 'move' ? v.players[v.turn].suspect : -1;
    ROOMS.forEach((_, r) => v.weapons.map((at, w) => ({ at, w })).filter(x => x.at === r).forEach((x, n, all) => {
      const p = spot(r, n, all.length, 1); g.fillStyle = 'rgba(15,8,20,.6)'; g.beginPath(); g.arc(p.x, p.y, 17, 0, 7); g.fill(); emoji(g, WEAPONS[x.w].icon, p.x, p.y, 22);
    }));
    const here = new Map<number, number[]>(); v.places.forEach((p, s) => { if (s !== mover) here.set(p, (here.get(p) || []).concat(s)); });
    const lit = v.phase.k === 'lobby' || v.phase.k === 'over' ? -1 : v.players[v.turn]?.suspect ?? -1;
    here.forEach((who, p) => who.forEach((s, n) => { const c = p < 100 ? spot(p, n, who.length, 0) : square(p, n); this.pawn(g, v, s, c.x, c.y, s === lit, now); }));
    if (ph.k === 'move') {
      const stops = [ph.from, ...ph.path], t = Math.max(0, Math.min(ph.path.length, (now - ph.at) / T.hop)), k = Math.min(ph.path.length - 1, Math.floor(t)), f = ph.tunnel ? ease(t) : t - k;
      const a = point(stops[k]), b = point(stops[k + 1]);
      this.pawn(g, v, mover, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - Math.sin(Math.min(1, f) * Math.PI) * 9, true, now);
    }
  }
  pawn(g: G2, v: View, s: number, x: number, y: number, lit: boolean, now: number) {
    const p = v.players.find(q => q.suspect === s), u = SUSPECTS[s];
    g.globalAlpha = p || v.phase.k === 'lobby' ? 1 : 0.5;
    if (lit) { g.strokeStyle = C.snow; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 23 + Math.sin(now / 220) * 3, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x + 2, y + 4, 17, 0, 7); g.fill();
    g.fillStyle = u.color; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
    g.fillStyle = u.ink; g.textAlign = 'center'; g.font = `800 19px ${TEXT}`; g.fillText((p ? p.name : u.short).slice(0, 1).toUpperCase(), x, y + 7);
    g.globalAlpha = 1;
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
      g.fillStyle = u.color; g.beginPath(); g.arc(x + 18, y + 20, 18, 0, 7); g.fill(); emoji(g, u.icon, x + 18, y + 20, 20); g.textAlign = 'left';
      g.fillStyle = C.snow; g.font = `800 23px ${TEXT}`; g.fillText(p.name, x + 46, y + 18, 240); g.fillStyle = C.dim; g.font = `600 18px ${TEXT}`; g.fillText(p.bot ? u.name + ', computer' : u.name, x + 46, y + 39, 240);
    });
  }

  // ---------- the right-hand panel ----------
  panel(g: G2, v: View, now: number) {
    const ph = v.phase, p = v.players[v.turn];
    if (ph.k === 'rolled' && ph.dice.length) ph.dice.forEach((d, n) => die(g, PX + PW - 178 + n * 82, BY + 58, 68, now - ph.at < 600 ? 1 + (Math.floor(now / 70 + n * 3) % 6) : d));
    g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 24px ${TEXT}`; g.fillText(ph.k === 'over' ? 'Case closed' : `Turn ${v.turns}`, PX + 32, BY + 46);
    g.fillStyle = C.snow; g.font = `50px ${DISP}`; g.fillText(p.name, PX + 32, BY + 102, 430);
    g.fillStyle = C.snow; g.font = `700 26px ${TEXT}`; wrap(g, this.status(v), PX + 32, BY + 144, ph.k === 'rolled' ? 430 : PW - 64, 33, 2);
    if (v.until && (ph.k === 'turn' || ph.k === 'rolled' || ph.k === 'theory' || ph.k === 'end' || ph.k === 'show')) {
      const left = Math.max(0, v.until - now), a = v.players[ph.k === 'show' ? v.players.findIndex(q => q.rid === ph.by) : v.turn];
      if (!a.bot && a.online && left < 31000) { g.textAlign = 'right'; g.fillStyle = left < 11000 ? C.red : C.dim; g.font = `800 26px ${TEXT}`; g.fillText(`${Math.ceil(left / 1000)}s`, PX + PW - 32, BY + 46); g.textAlign = 'left'; }
    }
    const y0 = BY + 204, rh = 57;
    v.players.forEach((q, n) => {
      const y = y0 + n * rh, w = SUSPECTS[q.suspect];
      if (n === v.turn && ph.k !== 'over') { g.fillStyle = 'rgba(224,178,92,.16)'; rr(g, PX + 18, y, PW - 36, rh - 5, 12); g.fill(); }
      g.globalAlpha = q.out ? 0.5 : 1;
      g.fillStyle = w.color; g.beginPath(); g.arc(PX + 52, y + 26, 19, 0, 7); g.fill(); emoji(g, w.icon, PX + 52, y + 26, 21);
      g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 26px ${TEXT}`; g.fillText(q.name, PX + 84, y + 35, 250);
      g.fillStyle = C.dim; g.font = `600 21px ${TEXT}`; g.fillText(q.out ? 'Out: wrong accusation' : !q.online ? 'Away' : w.name, PX + 346, y + 34, 190);
      for (let c = 0; c < Math.min(q.cards, 11); c++) { g.fillStyle = '#7a2438'; rr(g, PX + PW - 48 - c * 10, y + 13, 18, 26, 3); g.fill(); g.strokeStyle = C.paper; g.lineWidth = 1.5; g.stroke(); }
      g.globalAlpha = 1;
    });
    const top = y0 + 8 * rh + 34, rows = v.theories.slice(ph.k === 'ask' || ph.k === 'show' ? -5 : -4, ph.k === 'ask' || ph.k === 'show' ? -1 : undefined).reverse();
    g.fillStyle = C.brass; g.font = `800 23px ${TEXT}`; g.fillText('Theories so far', PX + 32, top);
    if (!rows.length) { g.fillStyle = C.dim; g.font = `600 22px ${TEXT}`; g.fillText('None yet.', PX + 32, top + 36); }
    rows.forEach((t, n) => {
      const y = top + 36 + n * 66; g.fillStyle = C.snow; g.font = `700 22px ${TEXT}`; g.fillText(`${v.players[t.who].name}: ${t.cards.map(cardName).join(', ')}`, PX + 32, y, PW - 64);
      g.fillStyle = C.dim; g.font = `600 20px ${TEXT}`; g.fillText((t.passed.length ? `${names(v, t.passed)} had nothing. ` : '') + (t.by >= 0 ? `${v.players[t.by].name} showed a card.` : 'Nobody could show a card!'), PX + 32, y + 26, PW - 64);
    });
  }
  status(v: View): string {
    const ph = v.phase, p = v.players[v.turn], at = v.places[p.suspect];
    switch (ph.k) {
      case 'intro': return 'goes first.';
      case 'turn': return p.bot ? 'Thinking it over…' : !p.online ? 'Away. Their turn will be skipped.' : v.settings.walk === 'any' ? 'Your turn. Look at your phone.' : 'Your turn. Roll the dice on your phone.';
      case 'rolled': return ph.dice.length ? `Rolled ${ph.steps}. Where to?` : 'Where to?';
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
  sheet(g: G2, h: number, a: number) {
    const w = 860, x = BX + (BW - w) / 2, y = BY + (BH - h) / 2 + (1 - a) * 30; g.globalAlpha = a;
    g.fillStyle = 'rgba(10,5,14,.55)'; g.fillRect(BX, BY, BW, BH);
    g.fillStyle = '#221329'; rr(g, x, y, w, h, 24); g.fill(); g.strokeStyle = C.brass; g.lineWidth = 3; g.stroke(); g.textAlign = 'center';
    return { x, y, w, mid: x + w / 2 };
  }
  story(g: G2, v: View, i: TvInfo) {
    const ph = v.phase, now = i.now; if (!('at' in ph)) return;
    const a = ease((now - ph.at) / 350), who = v.players[v.turn].name;
    if (ph.k === 'intro') {
      const b = this.sheet(g, 430, a); g.fillStyle = C.brass; g.font = `64px ${DISP}`; g.fillText('Mistletoe Manor', b.mid, b.y + 96);
      g.fillStyle = C.snow; g.font = `700 32px ${TEXT}`;
      wrap(g, 'Lord Mistletoe was found under the Christmas tree, and he was not wrapped. Someone in this house did it, with something, somewhere.', b.mid, b.y + 164, b.w - 120, 44, 4);
      g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText('Your cards are on your phone. Whoever you see there is innocent.', b.mid, b.y + 370, b.w - 80); g.globalAlpha = 1; return;
    }
    if (ph.k === 'ask' || ph.k === 'show' || ph.k === 'end') {
      const t = v.theories[v.theories.length - 1]; if (!t) return;
      const n = v.players.length, b = this.sheet(g, 640, t.passed.length || ph.k !== 'ask' ? 1 : a);
      g.fillStyle = C.snow; g.font = `44px ${DISP}`; g.fillText(`${who}'s theory`, b.mid, b.y + 72, b.w - 80);
      t.cards.forEach((c, k) => card(g, c, b.mid - 285 + k * 200, b.y + 106, 170, 226));
      const gap = Math.min(150, 780 / Math.max(1, n - 1)), asking = ph.k === 'ask' ? (t.who + ph.i) % n : ph.k === 'show' ? v.players.findIndex(q => q.rid === ph.by) : t.by;
      for (let k = 1; k < n; k++) {
        const q = (t.who + k) % n, p = v.players[q], u = SUSPECTS[p.suspect], x = b.mid + (k - n / 2) * gap, y = b.y + 408, passed = t.passed.includes(q);
        g.globalAlpha = passed || (q === asking && !(ph.k === 'ask' && ph.i >= n)) ? 1 : 0.35;
        g.fillStyle = u.color; g.beginPath(); g.arc(x, y, 32, 0, 7); g.fill(); emoji(g, u.icon, x, y, 34);
        if (q === asking && ph.k !== 'end') { g.strokeStyle = C.snow; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 38 + Math.sin(now / 150) * 3, 0, 7); g.stroke(); }
        g.fillStyle = C.snow; g.font = `700 21px ${TEXT}`; g.fillText(p.name, x, y + 60, gap - 8);
        g.fillStyle = passed ? C.dim : C.green; g.font = `700 19px ${TEXT}`; if (passed) g.fillText('nothing', x, y + 85, gap - 8); else if (t.by === q) g.fillText('a card!', x, y + 85, gap - 8);
      }
      g.globalAlpha = 1; g.fillStyle = ph.k === 'end' && t.by < 0 ? C.red : C.snow; g.font = `800 32px ${TEXT}`;
      g.fillText(ph.k === 'end' ? (t.by >= 0 ? `${v.players[t.by].name} secretly showed ${who} a card.` : 'Nobody could show a card. Interesting…') : ph.k === 'show' ? `${v.players[asking].name} has something to show…` : ph.i < n ? `Can ${v.players[asking].name} prove it wrong?` : 'Nobody?', b.mid, b.y + 584, b.w - 60);
      return;
    }
    if (ph.k === 'accuse' || ph.k === 'wrong') {
      const b = this.sheet(g, 560, ph.k === 'accuse' ? a : 1);
      g.fillStyle = C.brass; g.font = `50px ${DISP}`; g.fillText(`${who} accuses!`, b.mid, b.y + 80, b.w - 80);
      ph.cards.forEach((c, k) => { g.globalAlpha = ph.k === 'wrong' ? 0.6 : ease((now - ph.at - 500 - k * 900) / 300); card(g, c, b.mid - 315 + k * 220, b.y + 116, 190, 252); }); g.globalAlpha = 1;
      if (ph.k === 'accuse') { const n = Math.floor((now - ph.at) / 400) % 4; g.fillStyle = C.dim; g.font = `700 32px ${TEXT}`; g.fillText('Opening the envelope' + '.'.repeat(n), b.mid, b.y + 450); }
      else { g.fillStyle = C.red; g.font = `54px ${DISP}`; g.fillText('Wrong!', b.mid, b.y + 440); g.fillStyle = C.snow; g.font = `700 27px ${TEXT}`; g.fillText(`At least one of those is innocent. ${who} is out, but still has to show cards.`, b.mid, b.y + 496, b.w - 60); }
      return;
    }
    if (ph.k === 'over' && v.envelope) {
      const b = this.sheet(g, 700, a), w = v.players.find(p => p.rid === ph.winner);
      g.fillStyle = C.brass; g.font = `62px ${DISP}`; g.fillText(w ? `${w.name} ${ph.why === 'solved' ? 'solved it!' : 'wins!'}` : 'The murderer got away!', b.mid, b.y + 94, b.w - 80);
      g.fillStyle = C.snow; g.font = `700 28px ${TEXT}`; g.fillText(ph.why === 'last' ? 'The last detective still on the case.' : ph.why === 'escaped' ? 'Every detective accused the wrong person.' : `It took ${v.turns} turns and ${v.theories.length} theories.`, b.mid, b.y + 140);
      v.envelope.forEach((c, k) => card(g, c, b.mid - 315 + k * 220, b.y + 172, 190, 252));
      g.fillStyle = C.snow; g.font = `700 31px ${TEXT}`; wrap(g, `It was ${cardName(v.envelope[0])}, in the ${cardName(v.envelope[2])}, with the ${cardName(v.envelope[1])}.`, b.mid, b.y + 484, b.w - 100, 42, 2);
      if (w) { while (this.confetti.length < 120) this.confetti.push({ x: BX + Math.random() * BW, y: -Math.random() * H, v: 130 + Math.random() * 170, c: SUSPECTS[this.confetti.length % 8].color, r: 6 + Math.random() * 7 });
        this.confetti.forEach(c => { c.y += c.v * i.dt; if (c.y > H) c.y = -20; g.fillStyle = c.c; g.fillRect(c.x, c.y, c.r, c.r * 0.6); }); }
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
function emoji(g: G2, e: string, x: number, y: number, size: number) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `${size}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; g.fillText(e, x, y + size * 0.06); g.textBaseline = 'alphabetic'; }
function card(g: G2, c: number, x: number, y: number, w: number, h: number) {
  const k = kindOf(c);
  g.fillStyle = 'rgba(0,0,0,.4)'; rr(g, x + 4, y + 7, w, h, 14); g.fill(); g.fillStyle = C.paper; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = k === 0 ? SUSPECTS[c].color : k === 2 ? FLOOR[c - R0] : '#3a2a40'; rr(g, x + 10, y + 10, w - 20, h * 0.6, 9); g.fill(); emoji(g, cardIcon(c), x + w / 2, y + 10 + h * 0.3, w * 0.42);
  g.textAlign = 'center'; g.fillStyle = '#7a6470'; g.font = `700 ${Math.round(w * 0.1)}px ${TEXT}`; g.fillText(KIND_NAMES[k], x + w / 2, y + h * 0.75);
  g.fillStyle = C.ink; g.font = `800 ${Math.round(w * 0.128)}px ${TEXT}`; g.fillText(cardName(c), x + w / 2, y + h * 0.88, w - 16);
}
function die(g: G2, x: number, y: number, s: number, n: number) {
  g.fillStyle = C.paper; rr(g, x, y, s, s, 13); g.fill(); g.fillStyle = '#8c1f30';
  const d = s * 0.26, P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][n];
  P.forEach(([a, b]) => { g.beginPath(); g.arc(x + s / 2 + a * d, y + s / 2 + b * d, s * 0.09, 0, 7); g.fill(); });
}

// ---------- the floor plan, drawn once ----------
function drawPlan(): HTMLCanvasElement {
  const cv = document.createElement('canvas'), k = Math.max(1, Math.min(2, innerWidth * (devicePixelRatio || 1) / W)); cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d')!; g.scale(k, k);
  g.fillStyle = C.night; g.fillRect(0, 0, W, H);
  g.fillStyle = C.wall; rr(g, BX - 12, BY - 12, BW + 24, BH + 24, 14); g.fill();
  // corridor: black and cream tiles, dimmed
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isCorridor(x, y)) { g.fillStyle = (x + y) % 2 ? '#cdbb98' : '#bfa981'; g.fillRect(BX + x * S, BY + y * S, S, S); g.strokeStyle = 'rgba(70,45,30,.28)'; g.lineWidth = 1; g.strokeRect(BX + x * S + 0.5, BY + y * S + 0.5, S - 1, S - 1); }
  ROOMS.forEach((r, i) => {
    const x = BX + r.x * S, y = BY + r.y * S, w = r.w * S, h = r.h * S;
    g.fillStyle = FLOOR[i]; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = 'rgba(255,255,255,.055)'; g.lineWidth = 2;
    if (i === 2 || i === 6) for (let a = 0; a < w + h; a += 28) { g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + a - h, y + h); g.moveTo(x + a - h, y); g.lineTo(x + a, y + h); g.stroke(); }
    else for (let a = 0; a < h; a += 21) { g.beginPath(); g.moveTo(x, y + a); g.lineTo(x + w, y + a); g.stroke(); for (let b = (a / 21) % 2 ? 50 : 0; b < w; b += 100) { g.beginPath(); g.moveTo(x + b, y + a); g.lineTo(x + b, y + a + 21); g.stroke(); } }
    g.fillStyle = 'rgba(255,255,255,.07)'; rr(g, x + w * 0.14, y + h * 0.3, w * 0.72, h * 0.42, 14); g.fill(); g.strokeStyle = 'rgba(224,178,92,.3)'; g.stroke(); // a rug
    furniture(g, i, x, y, w, h); g.restore();
    g.strokeStyle = C.wall; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
    r.doors.forEach(d => { // a gap in the wall with a lit doorstep
      const side = d.x < r.x ? [0, 1] : d.x >= r.x + r.w ? [2, 1] : d.y < r.y ? [1, 0] : [1, 2], dx = BX + d.x * S, dy = BY + d.y * S;
      g.fillStyle = C.brass;
      if (side[1] === 1) g.fillRect(side[0] === 0 ? x - 1 : x + w - 9, dy + 5, 10, S - 10); else g.fillRect(dx + 5, side[1] === 0 ? y - 1 : y + h - 9, S - 10, 10);
    });
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `27px ${DISP}`; g.fillText(r.name, x + w / 2, y + 40, w - 70);
    if (r.tunnel !== undefined) { const tx = r.x ? x + 32 : x + w - 32, ty = r.y ? y + h - 32 : y + 34; g.fillStyle = C.wall; g.beginPath(); g.arc(tx, ty, 17, 0, 7); g.fill(); g.strokeStyle = C.brass; g.lineWidth = 2; g.stroke(); for (let n = 0; n < 3; n++) { g.beginPath(); g.moveTo(tx - 9 + n * 3, ty + 7 - n * 6); g.lineTo(tx + 9 - n * 3, ty + 7 - n * 6); g.stroke(); } }
  });
  // the middle: the tree, and the envelope
  const mx = BX + MIDDLE.x * S, my = BY + MIDDLE.y * S, mw = MIDDLE.w * S, mh = MIDDLE.h * S, cx = mx + mw / 2;
  g.fillStyle = '#3b1f2e'; g.fillRect(mx, my, mw, mh); g.strokeStyle = C.wall; g.lineWidth = 8; g.strokeRect(mx + 4, my + 4, mw - 8, mh - 8);
  [[70, 128], [88, 168], [104, 212]].forEach(([w, b], n) => { g.fillStyle = ['#2f7d4b', '#27693f', '#1f5834'][n]; g.beginPath(); g.moveTo(cx, my + 20 + n * 36); g.lineTo(cx + w * 0.8, my + b - 20); g.lineTo(cx - w * 0.8, my + b - 20); g.closePath(); g.fill(); });
  [[-16, 88], [18, 100], [-36, 130], [6, 136], [40, 146], [-52, 176], [-14, 172], [28, 180], [62, 180]].forEach(([a, b], n) => { g.fillStyle = SUSPECTS[n % 8].color; g.beginPath(); g.arc(cx + a, my + b, 6, 0, 7); g.fill(); });
  emoji(g, '⭐', cx, my + 24, 28);
  g.fillStyle = C.paper; rr(g, cx - 58, my + 206, 116, 66, 5); g.fill(); g.strokeStyle = '#b89c6a'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(cx - 58, my + 208); g.lineTo(cx, my + 244); g.lineTo(cx + 58, my + 208); g.stroke();
  g.fillStyle = '#a3243a'; g.beginPath(); g.arc(cx, my + 244, 12, 0, 7); g.fill();
  return cv;
}
/** a little furniture seen from above, along the walls so the pieces have room */
function furniture(g: G2, i: number, x: number, y: number, w: number, h: number) {
  const box = (c: string, a: number, b: number, p: number, q: number, r = 4) => { g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, x + a + 3, y + b + 4, p, q, r); g.fill(); g.fillStyle = c; rr(g, x + a, y + b, p, q, r); g.fill(); };
  const dot = (c: string, a: number, b: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); };
  switch (i) {
    case 0: for (let n = 0; n < 22; n++) dot('rgba(255,255,255,.5)', (n * 83) % w, (n * 47) % h, 1 + (n % 3) * 0.6); box('#8a6a3a', 22, h - 70, 40, 40, 20); box('#c9a35a', 34, h - 92, 14, 52, 7); break;
    case 1: box('#17101a', w - 92, 62, 66, 74, 26); box('#f4ead2', w - 88, 128, 58, 11, 2); box('#17101a', w - 74, 146, 30, 14, 5); [0, 1, 2].forEach(n => box('#a3243a', 24, 62 + n * 34, 24, 24, 6)); break;
    case 2: box('#cfc6b8', 20, 58, 34, 130); [0, 1].forEach(n => { dot('#443a40', 37, 82 + n * 34, 12); dot('#d8643a', 37, 82 + n * 34, 6); }); box('#9b7b4d', w - 56, 62, 34, 90); break;
    case 3: [0, 1].forEach(n => { box('#3a2212', n ? w - 42 : 16, 18, 26, h - 40); for (let b = 0; b < 9; b++) { g.fillStyle = SUSPECTS[(b * 3 + n) % 8].color; g.fillRect(x + (n ? w - 38 : 20), y + 24 + b * 13, 18, 9); } }); break;
    case 4: for (let n = 0; n < 5; n++) { dot('#3a1820', w / 2 - 110 + n * 55, 104, 15); dot('#3a1820', w / 2 - 110 + n * 55, 262, 15); } box('#f1e6d0', w / 2 - 140, 112, 280, 142, 16); for (let n = 0; n < 5; n++) { dot('#cfbf9f', w / 2 - 110 + n * 55, 134, 11); dot('#cfbf9f', w / 2 - 110 + n * 55, 232, 11); } break;
    case 5: [0, 1].forEach(n => { box('#6b4a22', n ? w - 48 : 18, 26, 30, 44, 8); dot('#e0b25c', n ? w - 33 : 33, 48, 9); box('#6b4a22', n ? w - 48 : 18, 92, 30, 44, 8); dot('#c9cfd6', n ? w - 33 : 33, 114, 9); }); break;
    case 6: [0, 1, 2].forEach(n => { box('#7a4a26', 16, 56 + n * 44, 42, 36, 12); g.strokeStyle = '#33200f'; g.lineWidth = 3; g.strokeRect(x + 26, y + 57 + n * 44, 1, 34); g.strokeRect(x + 48, y + 57 + n * 44, 1, 34); }); break;
    case 7: [0, 1].forEach(n => { box('#c9b48c', n ? w - 62 : 18, 56, 44, 96); for (let b = 1; b < 6; b++) { g.fillStyle = 'rgba(60,40,30,.35)'; g.fillRect(x + (n ? w - 62 : 18), y + 56 + b * 16, 44, 2); } }); break;
    case 8: box('#a3563f', 20, 60, 36, 92, 12); box('#bf6c52', 27, 70, 22, 72, 8); box('#3a2212', w - 60, h - 118, 40, 76); dot('#f29a3a', w - 40, h - 80, 11); break;
  }
}
