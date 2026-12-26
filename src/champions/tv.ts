// Champions on the TV: a side down each edge, the question on top and the board in the middle. Draws only from the view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { FINAL_N, T, DUEL, type PubPlayer, type View } from './engine';
import { colour, SOLO } from './phone';
import { sounds, tune, tick, LAND, REVEAL, air } from './sound';
import { Fx, lights, snowballHit, candyCross } from './fx';
import { act, face, type Mood } from '../party/cast';
import { trophy } from './props';
import { line, path, shade, glow, once } from '../party/brush';
import { SCENE, backdrop } from './scene';

const C = { bg: '#0e0c2b', dark: '#07061a', panel: '#1a1742', slot: '#2a2560', gold: '#ffc95c', snow: '#fff8ec', dim: '#b9b4dc', ink: '#0e0c2b', red: '#e8321f', A: SOLO[0], B: SOLO[1] };
const DISP = "'Bowlby One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const MX = 432, MW = 1056, MID = 960, BY = 222, SH = 132, SG = 12, SW = (MW - SG) / 2;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const cap = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);

/** when the star of the show is named at the end, and how long a snowball is in the air */
const STAR = 5200, FLY = 420;

export class ChampionsTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; bits: { x: number; y: number; v: number; c: string; r: number }[] = []; fx = new Fx(); ticked = ''; held: { pts: Record<string, number>; pot: number } | null = null;
  /** on a phone with no TV: the board without the question, which the phone has in bigger letters */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (k === 'picked' || k === 'over') return [0, 0, W, H];
    if ((k === 'ready' || k === 'buzz') && v.round!.champs.includes(me.rid)) return null; // a thumb on the buzzer, and nothing in the way
    if (me.busy && ['vote', 'bet', 'final'].includes(k)) return null;
    return k === 'bet' || k === 'ready' ? [0, 0, W, H] : ['intro', 'round', 'vote', 'finalintro', 'final'].includes(k) ? [MX, 290, MW, 640] : [MX - 8, BY - 12, MW + 16, 806];
  }
  draw(g: G2, v: View, i: TvInfo) {
    const f = this.fx, s = f.shake; g.save(); if (s > 0) { g.translate((Math.random() - 0.5) * 44 * s, (Math.random() - 0.5) * 34 * s); f.shake = Math.max(0, s - i.dt * 2.6); }
    this.scene(g, v, i); f.draw(g, i.now, i.dt); g.restore();
  }
  scene(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { const was = this.before; if (was) sounds(v, was, '');
      // points an answer has just earned stay out of sight until the answer lands
      const same = was && 'at' in was.phase && 'at' in v.phase && was.phase.at === v.phase.at;
      if (v.phase.k !== 'said' && v.phase.k !== 'steals') this.held = null; else if (!same) { this.held = was && was.round && v.round && was.round.n === v.round.n ? { pts: {}, pot: was.round.pot } : null; if (this.held) was!.players.forEach(p => { this.held!.pts[p.rid] = p.pts; }); }
      this.before = v; }
    if (this.held && 'at' in v.phase && i.now - v.phase.at > LAND) this.held = null;
    const ph = v.phase, now = i.now, show = ph.k === 'picked' || ph.k === 'bet' || ph.k === 'ready';
    g.drawImage(backdrop(show ? 'duel' : ['intro', 'round', 'vote', 'finalintro'].includes(ph.k) ? 'round' : ph.k === 'lobby' ? 'start' : 'board'), 0, 0, W, H);
    this.fx.beams(g, now, i.dt, show ? 0.5 : ['board', 'answer', 'buzz', 'final'].includes(ph.k) ? 0.4 : 0.62, show ? [[389, 420], [1505, 420]] : ph.k === 'over' && now - ph.at > STAR && now - ph.at < STAR + 3800 ? [[MID, 560]] : undefined);
    if (ph.k !== 'final' && (show || ['lobby', 'intro', 'round', 'vote', 'finalintro', 'over'].includes(ph.k))) this.fx.snow(g, now, i.dt);
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    if (ph.k === 'over') { this.over(g, v, now, i.dt); return; }
    this.trims(v, now); this.bits = []; if (!show) this.wings(g, v, now);
    const t = now - ph.at;
    switch (ph.k) {
      case 'intro': this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Champions', 'One side wins. So does one star. Watch your teammates.', t); break;
      case 'round': {
        const r = v.round!, sw = r.swap.map(x => v.players.find(p => p.rid === x)!);
        this.title(g, r.cat, `Round ${r.n + 1} of ${r.of}${r.mult > 1 ? '. Double points!' : ''}`, sw.length ? `Swap! ${sw[0].name} and ${sw[1].name} swap sides for this round, and bank for each other.` : v.solo ? 'Who should go up?' : 'Who is your champion?', t); break;
      }
      case 'vote': this.title(g, v.round!.cat, 'Secret vote', v.solo ? 'Vote on your phone for who goes up. The top two play.' : 'Vote on your phone for who goes up from your side.', 9e9); this.clock(g, v, now); break;
      case 'picked': case 'bet': case 'ready': this.versus(g, v, now); break;
      case 'finalintro': this.title(g, v.round!.cat, 'The final', `Everyone for themselves. One question, ${FINAL_N} answers each, one minute.${v.solo ? ' Double points!' : ''}`, t); break;
      case 'final': this.question(g, v, now); this.final(g, v, now); break;
      default: this.question(g, v, now); this.board(g, v, now); this.story(g, v, now);
    }
  }

  /** the moments that call for presents, a snowball or a sleigh, and the last seconds of a clock */
  trims(v: View, now: number) {
    const ph = v.phase, r = v.round, f = this.fx; if (!('at' in ph)) return; const t = now - ph.at, key = ph.k + ph.at, at = (i: number) => this.slot(r!.slots.length, i);
    const pop = (i: number, n: number, p = 1) => { const b = at(i); f.burst(b.x + SW / 2, b.y + b.h / 2, n, p); };
    if (ph.k === 'said' && ph.hit >= 0 && t > LAND) f.once(key, () => { pop(ph.hit, ph.hit ? 26 : 60, ph.hit ? 1 : 1.5); if (!ph.hit) f.flash = 1; });
    if (ph.k === 'steal') f.once(key, () => f.fly(now + 500, false));
    if (ph.k === 'steals' && r!.stole.length && t > LAND) f.once(key, () => { ph.list.forEach(x => { if (x.hit >= 0) pop(x.hit, 40, 1.3); }); f.flash = 1; f.fly(now, true); });
    if (ph.k === 'picked') { const u = this.beat(v, now); [REVEAL.a, REVEAL.b].forEach((q, n) => { if (u > q + 130) f.once(key + n, () => { f.shake = Math.max(f.shake, 0.4); }); }); if (u > REVEAL.v + 120) f.once(key + 'v', () => { f.shake = 1; f.flash = 1; f.burst(MID, 520, 60, 1.7); }); }
    if (ph.k === 'won') f.once(key, () => f.burst(MID, 860, 34, 1.2));
    if (ph.k === 'round' && r!.swap.length) f.once(key, () => f.fly(now + 600, false));
    if (ph.k === 'finalshow') r!.slots.forEach((x, i) => { if (x && x.who && x.who.length && t > i * 700 + 200) f.once(key + '/' + i, () => pop(i, 14)); });
    const left = Math.ceil((v.until - now) / 1000), n = ph.k === 'final' ? 10 : ['answer', 'board', 'steal', 'vote', 'bet'].includes(ph.k) ? 5 : 0;
    if (left > 0 && left <= n && this.ticked !== key + left) { this.ticked = key + left; tick(left); }
  }
  slot(n: number, i: number) { const rows = Math.ceil(n / 2), h = n > 8 ? 104 : SH; return { x: MX + (i >= rows ? SW + SG : 0), y: BY + (i % rows) * (h + SG), h }; }

  // ---------- the sides ----------
  wings(g: G2, v: View, now: number) {
    const half = Math.ceil(v.players.length / 2);
    [0, 1].forEach(n => {
      const x = n ? 1512 : 24, s = v.sides[n], list = s ? v.players.filter(p => p.side === s.id) : v.players.slice(n ? half : 0, n ? undefined : half), c = s ? SOLO[n] : C.gold;
      g.fillStyle = C.panel; rr(g, x, 24, 384, 976, 26); g.fill(); g.textAlign = 'center'; let y = 60;
      if (s) {
        g.fillStyle = c; rr(g, x, 24, 384, 186, 26); g.fill(); g.fillStyle = C.ink; g.font = `36px ${DISP}`; g.fillText(s.name, x + 192, 84, 350); g.font = `84px ${DISP}`; g.fillText(String(s.score), x + 192, 184); lights(g, x + 14, 208, 356, now, !!v.round && v.round.winner === s.id && (v.phase.k === 'reveal' || v.phase.k === 'score')); y = 246;
      }
      const rh = Math.min(92, 740 / Math.max(1, list.length));
      list.forEach((p, k) => this.person(g, v, p, x + 14, y + k * rh, rh - 8, now));
      this.stand(g, v, list, x, y + list.length * rh + 6, c, now, n);
    });
  }
  /** the foot of a side's panel: whoever is up from that side, or the whole gang, taking it well or badly */
  stand(g: G2, v: View, list: PubPlayer[], x: number, top: number, c: string, now: number, n: number) {
    const ph = v.phase, r = v.round, room = 1000 - top; if (room < 190 || !list.length) return;
    const t = 'at' in ph ? now - ph.at : 0, landed = t > LAND, by = 'by' in ph ? ph.by : '', duel = ph.k === 'buzz' || ph.k === 'answer' || ph.k === 'won' || (ph.k === 'said' && !!ph.duel);
    let who = r && !r.final && !['round', 'vote', 'reveal', 'score'].includes(ph.k) ? list.filter(p => (by && p.rid === by) || (r.champs.includes(p.rid) && (duel || !by || !list.some(q => q.rid === by)))) : [];
    if (!who.length) who = list; who = who.slice(0, 4);
    const mine = (p: PubPlayer) => (v.solo ? p.rid === (r && r.control) : !!r && p.side === r.control), won = (p: PubPlayer) => (v.solo ? !!r && (r.stole.length ? r.stole.includes(p.rid) : p.rid === r.winner) : !!r && p.side === r.winner);
    const mood = (p: PubPlayer): Mood => {
      switch (ph.k) {
        case 'intro': case 'round': return t < 2600 ? 'happy' : 'idle';
        case 'vote': case 'finalintro': case 'buzz': case 'final': return 'think';
        case 'answer': case 'board': return p.rid === by ? 'think' : 'idle';
        case 'said': return !landed ? (p.rid === by ? 'think' : 'idle') : (ph.hit >= 0) === (p.rid === by || (!duel && !v.solo && mine(p))) ? 'happy' : ph.hit >= 0 ? 'idle' : 'sad';
        case 'won': return p.rid === by ? 'happy' : 'sad';
        case 'steal': return mine(p) ? 'sad' : 'think';
        case 'steals': return !landed ? 'think' : r!.stole.length ? ((v.solo ? r!.stole.includes(p.rid) : !mine(p)) ? 'happy' : 'sad') : mine(p) ? 'happy' : 'sad';
        case 'reveal': case 'score': return won(p) ? 'happy' : v.solo ? 'idle' : 'sad';
        case 'finalshow': return r && r.got[p.rid] ? 'happy' : 'idle';
      }
      return 'idle';
    };
    g.save(); rr(g, x, 24, 384, 976, 26); g.clip(); g.fillStyle = glow(g, x + 192, 1000, 20, 330, c, 'rgba(26,23,66,0)'); g.globalAlpha = 0.5; g.fillRect(x, top, 384, room); g.globalAlpha = 1;
    const k = who.length, h = Math.min(k > 2 ? 270 : k > 1 ? 330 : 430, room + 24), gap = k > 1 ? Math.min(150, 236 / (k - 1)) : 0;
    who.forEach((p, z) => { g.globalAlpha = p.online ? 1 : 0.45; act(g, p.icon, colour(v, p), mood(p), x + 192 + (z - (k - 1) / 2) * gap, 1006 + (z % 2 ? 0 : 14), h, now, z + n * 3, !!r && !r.final && r.champs.includes(p.rid) && ph.k !== 'round' && ph.k !== 'vote'); }); g.restore(); g.globalAlpha = 1;
  }
  person(g: G2, v: View, p: PubPlayer, x: number, y: number, h: number, now: number) {
    const ph = v.phase, r = v.round, act = (ph.k === 'answer' || ph.k === 'board' || ph.k === 'said') && ph.by === p.rid, m = y + h / 2, R = Math.min(38, h / 2 - 4), c = colour(v, p);
    if (act) { g.fillStyle = C.snow; rr(g, x, y, 356, h, 18); g.fill(); }
    g.globalAlpha = p.online ? 1 : 0.45; badge(g, p, c, x + 12 + R, m, R, !!r && r.champs.includes(p.rid) && !r.final);
    const tx = x + 24 + R * 2, tw = 356 - (tx - x) - 100; g.textAlign = 'left'; g.fillStyle = act ? C.ink : C.snow; g.font = `800 29px ${TEXT}`;
    const tag = !p.online ? 'Away' : r && r.champs.includes(p.rid) && ph.k !== 'finalintro' && ph.k !== 'final' && ph.k !== 'finalshow' ? 'Champion' : p.loan ? 'On loan' : '';
    g.fillText(p.name, tx, m + (tag && h > 70 ? 2 : 10), tw); if (tag && h > 70) { g.fillStyle = act ? '#5b4bb0' : C.gold; g.font = `800 25px ${TEXT}`; g.fillText(tag, tx, m + 28); }
    g.textAlign = 'right';
    if (r && ['vote', 'bet', 'final'].includes(ph.k)) {
      const need = ph.k === 'final' || (ph.k === 'bet' && !r.champs.includes(p.rid)) || ph.k === 'vote', done = r.done.includes(p.rid);
      if (need && p.online) { g.fillStyle = done ? C.gold : C.dim; g.font = `800 ${done ? 36 : 30}px ${TEXT}`; g.fillText(done ? '✓' : '.'.repeat(1 + (Math.floor(now / 400) % 3)), x + 340, m + 11); }
    } else { g.fillStyle = act ? C.ink : C.snow; g.font = `30px ${DISP}`; g.fillText(String(this.held ? this.held.pts[p.rid] : p.pts), x + 342, m + 11); }
    g.globalAlpha = 1;
  }

  // ---------- the middle ----------
  title(g: G2, big: string, over: string, under: string, t: number) {
    const a = ease(t / 500); g.textAlign = 'center'; g.globalAlpha = a;
    g.fillStyle = C.gold; g.font = `800 46px ${TEXT}`; g.fillText(over, MID, 360, MW);
    g.fillStyle = C.snow; const s = fit(g, big, MW - 40, 118, 60); wrap(g, big, MID, 500 + (1 - a) * 40, MW - 40, s * 1.08, 2);
    g.fillStyle = C.snow; g.font = `700 38px ${TEXT}`; wrap(g, under, MID, 720, MW - 160, 50, 3); g.globalAlpha = 1;
  }
  clock(g: G2, v: View, now: number, y = 900) {
    const left = Math.max(0, v.until - now) / 1000; if (left > 99) return;
    g.textAlign = 'center'; g.fillStyle = left < 6 ? '#ff9d85' : C.gold; g.font = `60px ${DISP}`; g.fillText(String(Math.ceil(left)), MID, y);
  }
  /** how far into the reveal we are, in the same ms as REVEAL whatever the speed of the game */
  beat(v: View, now: number) { const at = 'at' in v.phase ? v.phase.at : 0; return ((now - at) / Math.max(1, v.until - at)) * 6500; }
  /** the two champions stand behind the podiums in the picture, so this one fills the screen */
  versus(g: G2, v: View, now: number) {
    const ph = v.phase, r = v.round!, at = 'at' in ph ? ph.at : 0, X = [389, 1505], who = r.champs.map(id => v.players.find(q => q.rid === id)!), u = ph.k === 'picked' ? this.beat(v, now) : 9e9, up = ease((u - REVEAL.out - 250) / 700);
    if (u < REVEAL.out) { this.reveal(g, v, who, u, now); return; } // the stage is out of sight until the halves part
    const mood: Mood = ph.k === 'picked' ? 'happy' : ph.k === 'ready' ? 'think' : 'idle';
    g.textAlign = 'center'; g.fillStyle = C.gold; const cs = fit(g, r.cat, 1000, 76, 44); g.fillText(r.cat, MID, 96 + cs * 0.3, 1000);
    who.forEach((p, n) => {
      const x = X[n], c = colour(v, p), s = v.sides.find(z => z.id === p.side);
      g.fillStyle = glow(g, x, 330, 20, 330, c, 'rgba(0,0,0,0)'); g.globalAlpha = 0.45; g.fillRect(x - 330, 0, 660, 660); g.globalAlpha = 1;
      act(g, p.icon, c, mood, x, 508 + (1 - up) * 300, 390, now, n, true);
      const px = n ? 1399 : 287; g.save(); g.beginPath(); g.moveTo(px, 481); g.lineTo(px + 207, 481); g.lineTo(px + 180, 545); g.lineTo(px + 180, 780); g.lineTo(px + 27, 780); g.lineTo(px + 27, 545); g.closePath(); g.clip(); g.drawImage(backdrop('duel'), 0, 0, W, H); g.restore(); // the podium stands in front
      g.fillStyle = line(g, 0, 770, 0, 898, shade(c, 0.25), c, shade(c, -0.18)); rr(g, x - 270, 770, 540, s ? 128 : 96, 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; const z = fit(g, p.name, 500, 58, 34); g.fillText(p.name, x, 818 + z * 0.35, 500); if (s) { g.font = `800 28px ${TEXT}`; g.fillText(s.name, x, 880); }
    });
    if (ph.k === 'picked') { this.reveal(g, v, who, u, now); return; }
    g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `150px ${DISP}`; g.fillText('v', MID, 440);
    const say = (t: string, y = 640) => { g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 46px ${TEXT}`; g.fillText(t, MID, y, 640); };
    if (ph.k === 'ready') { g.fillStyle = C.gold; g.font = `190px ${DISP}`; g.fillText(String(Math.max(1, 3 - Math.floor((now - at) / (T.ready / 3)))), MID, 760); }
    if (ph.k === 'bet') {
      say('Secret bets, please.'); say('Who wins this?', 700); this.clock(g, v, now, 850);
      const l = v.players.filter(p => !r.champs.includes(p.rid)); l.forEach((p, k) => { const x = MID + (k - (l.length - 1) / 2) * 104, done = r.done.includes(p.rid); g.globalAlpha = done ? 1 : 0.4; badge(g, p, colour(v, p), x, 972, 42); g.globalAlpha = 1; if (done) { g.fillStyle = C.gold; g.beginPath(); g.arc(x + 32, 942, 17, 0, 7); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 25px ${TEXT}`; g.fillText('✓', x + 32, 951); } });
    }
  }
  /** the big moment: darkness, a searchlight, then each champion slams in on their own half of the screen */
  reveal(g: G2, v: View, who: PubPlayer[], u: number, now: number) {
    const out = Math.pow(Math.max(0, Math.min(1, (u - REVEAL.out) / 700)), 2); if (out >= 1) return;
    if (u < REVEAL.b + 400) { // before the halves meet
      g.fillStyle = '#05041a'; g.fillRect(-40, -40, W + 80, H + 80); const q = now / 420;
      [0, 1].forEach(n => { const x = MID + Math.sin(q + n * 2.6) * 640, y = 560 + Math.cos(q * 0.8 + n) * 210; g.fillStyle = glow(g, x, y, 10, 230, 'rgba(255,240,200,.5)', 'rgba(255,240,200,.16)', 'rgba(255,240,200,0)'); g.fillRect(x - 230, y - 230, 460, 460); });
      if (u < REVEAL.a) { g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `96px ${DISP}`; g.fillText(v.solo ? 'Going up…' : 'The votes are in…', MID, 575, 1700); }
    }
    who.forEach((p, n) => {
      const s = u - (n ? REVEAL.b : REVEAL.a); if (s < 0) return; const e = Math.min(1, s / 170), dir = n ? 1 : -1, off = dir * ((1 - e) * 1200 + out * 1300), c = colour(v, p), team = v.sides.find(z => z.id === p.side), cx = n ? 1450 : 470;
      g.save(); g.translate(off, 0); g.beginPath(); if (n) { g.moveTo(1090, 0); g.lineTo(W + 60, 0); g.lineTo(W + 60, H); g.lineTo(830, H); } else { g.moveTo(-60, 0); g.lineTo(1090, 0); g.lineTo(830, H); g.lineTo(-60, H); } g.closePath(); g.save(); g.clip();
      g.drawImage(rays(c, cx, 470), -60, -40, W + 120, H + 80);
      const pop = 1 + 0.16 * Math.max(0, 1 - (s - 170) / 260) * (s > 170 ? 1 : 0); act(g, p.icon, c, u > REVEAL.v ? 'happy' : 'idle', cx, 1010, 900 * pop, now, n, true);
      g.fillStyle = line(g, 0, 760, 0, H, 'rgba(8,6,30,0)', 'rgba(8,6,30,.9)'); g.fillRect(-60, 740, W + 120, 340); g.restore();
      g.strokeStyle = C.gold; g.lineWidth = 14; g.beginPath(); g.moveTo(1090, -10); g.lineTo(830, H + 10); g.stroke();
      g.textAlign = 'center'; const tx = n ? 1440 : 420, z = fit(g, p.name, 720, 118, 56); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = C.dark; g.strokeText(p.name, tx, 940, 760); g.fillStyle = C.snow; g.fillText(p.name, tx, 940, 760); if (team) { g.fillStyle = C.gold; g.font = `800 46px ${TEXT}`; g.fillText(team.name, tx, 1004 + z * 0.05); }
      g.restore();
    });
    const s = u - REVEAL.v; if (s > 0 && out < 1) {
      const k = (s < 160 ? 3.4 - 2.4 * (s / 160) : 1 + Math.sin(now / 170) * 0.03) * (1 - out); g.save(); g.translate(MID, 500); g.scale(k, k); g.rotate(-0.06);
      g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, q = i % 2 ? 142 : 196; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = glow(g, -30, -40, 10, 210, '#fff6c8', C.gold, '#d97a14'); g.fill(); g.lineWidth = 10; g.strokeStyle = C.dark; g.stroke();
      g.textAlign = 'center'; g.font = `190px ${DISP}`; g.lineWidth = 18; g.strokeStyle = C.snow; g.strokeText('v', 0, 58); g.fillStyle = C.red; g.fillText('v', 0, 58); g.restore();
    }
  }
  question(g: G2, v: View, now: number) {
    const r = v.round!; g.fillStyle = C.snow; rr(g, MX, 24, MW, 174, 26); g.fill(); g.textAlign = 'center'; g.fillStyle = '#5b4bb0'; g.font = `800 25px ${TEXT}`;
    g.fillText(r.final ? 'The final' : `Round ${r.n + 1} of ${r.of}${r.mult > 1 ? ', double points' : ''}`, MID, 62); g.fillStyle = C.ink; g.font = `800 45px ${TEXT}`;
    const two = g.measureText(r.q).width > MW - 80; if (two) g.font = `800 41px ${TEXT}`; wrap(g, r.q, MID, two ? 112 : 136, MW - 80, 50, 2);
    const ph = v.phase; lights(g, MX + 20, 194, MW - 40, now, (ph.k === 'said' && ph.hit >= 0 && now - ph.at > LAND) || (ph.k === 'steals' && r.stole.length > 0));
  }
  board(g: G2, v: View, now: number) {
    const r = v.round!, ph = v.phase, n = r.slots.length;
    r.slots.forEach((s, i) => {
      const { x, y, h } = this.slot(n, i); let turn = s ? 1 : 0;
      // an answer hangs in the air before it lands; at the end the rest turn over one at a time
      if (s && (ph.k === 'said') && ph.hit === i) turn = ease((now - ph.at - LAND) / 350);
      if (s && ph.k === 'steals' && ph.list.some(z => z.hit === i)) turn = ease((now - ph.at - LAND) / 350);
      if (s && ph.k === 'reveal' && ph.list.includes(i)) turn = ease((now - ph.at - ph.list.indexOf(i) * T.reveal) / 350);
      if (s && ph.k === 'finalshow') turn = ease((now - ph.at - i * 700) / 350);
      const open = turn > 0.5, k = Math.abs(turn * 2 - 1), hh = Math.max(4, h * k), yy = y + (h - hh) / 2, by = s ? v.players.find(p => p.rid === s.by) : undefined;
      const late = !!s && !s.by && !r.final; // nobody found it
      g.drawImage(tile(open ? (late ? 'late' : 'open') : i % 2 ? 'b' : 'a', h), x - 6, yy - 6 * k, SW + 12, hh + 14 * k); if (k < 0.55) return;
      if (!open) { g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `38px ${DISP}`; g.fillText(String(i + 1), x + SW / 2, y + h / 2 + 18); return; }
      g.fillStyle = late ? C.snow : C.ink; g.textAlign = 'left'; const w = SW - 130, size = fit(g, s!.t, w, 38, 27, TEXT, '800 '), who = s!.who || [];
      const lines = g.measureText(s!.t).width > w ? 2 : 1, has = !!by || who.length > 0, ty = y + h / 2 + size * 0.35 - (lines - 1) * size * 0.55 - (has ? 20 : 0);
      wrap(g, s!.t, x + 26, ty, w, size * 1.1, 2);
      if (by) { g.font = `800 25px ${TEXT}`; badge(g, by, colour(v, by), x + 42, y + h - 30, 20); g.textAlign = 'left'; g.fillStyle = C.ink; g.fillText(by.name, x + 70, y + h - 22, 300); }
      who.forEach((id, z) => { const p = v.players.find(q => q.rid === id)!; badge(g, p, colour(v, p), x + 44 + z * 46, y + h - 32, 19); });
      g.fillStyle = late ? C.dark : C.ink; rr(g, x + SW - 96, y + h / 2 - 36, 78, 72, 14); g.fill(); g.fillStyle = late ? C.dim : C.gold; g.textAlign = 'center'; g.font = `38px ${DISP}`; g.fillText(String(s!.p), x + SW - 57, y + h / 2 + 14);
    });
  }
  /** under the board: the pot, the strikes, and what is happening */
  story(g: G2, v: View, now: number) {
    const ph = v.phase, r = v.round!, t = 'at' in ph ? now - ph.at : 0, name = (id: string) => (v.players.find(p => p.rid === id) || { name: '' }).name, side = (id: string) => (v.sides.find(s => s.id === id) || { name: name(id) }).name;
    const poss = (n: string) => n + (/s$/.test(n) ? "'" : "'s");
    let head = '', sub = '', landed = t > LAND;
    switch (ph.k) {
      case 'buzz': head = `${name(r.champs[0])} or ${name(r.champs[1])}. First to buzz!`; break;
      case 'answer': head = `${name(ph.by)}?`; sub = r.pot ? 'Can you beat that?' : r.slots.every(s => !s) && t < 1200 ? 'Buzzed in!' : 'Answer on your phone'; break;
      case 'said': head = ph.text ? `“${cap(ph.text)}”` : 'Out of time!'; sub = !landed ? '' : ph.hit === 0 ? 'Top answer!' : ph.hit > 0 ? "It's up there!" : ph.text ? 'Not on the board' : ''; break;
      case 'won': head = ph.toss ? 'Nobody got one, so we tossed a coin' : `${name(ph.by)} wins the head to head`; sub = ph.toss ? `${side(r.control)} ${v.solo ? 'plays' : 'play'} the board. All bets are off.` : r.gossip || (v.solo ? `+${DUEL}, and the board to play for` : `+${DUEL} for ${name(ph.by)}. ${side(r.control)} have the board.`); break;
      case 'board': head = `${poss(name(ph.by))} go`; sub = v.solo ? 'Everyone else: get your steal ready' : `${side(r.control)} have the board. Other side: get your steal ready`; break;
      case 'steal': head = v.solo ? 'Everyone else can steal!' : `${side(v.sides.find(s => s.id !== r.control)!.id)} can steal!`; sub = v.solo ? 'One answer each, on your phone' : 'One answer. Teammates, whisper ideas by phone'; break;
      case 'steals': head = !ph.list.length ? 'No answer!' : ph.list.length === 1 ? `“${cap(ph.list[0].text)}”` : ph.list.map(x => cap(x.text)).filter((x, n, l) => l.indexOf(x) === n).slice(0, 4).join(', '); sub = !landed ? '' : r.stole.length ? (v.solo ? `Stolen by ${r.stole.map(name).join(' and ')}!` : 'Stolen!') : 'No steal. The points are safe.'; break;
      case 'reveal': case 'score': head = v.solo ? (r.stole.length ? `${r.stole.map(name).join(' and ')} ${r.stole.length > 1 ? 'share' : 'takes'} ${r.pot * r.mult}` : `${name(r.winner)} takes ${r.pot * r.mult}`) : `${side(r.winner)} take ${r.pot * r.mult}`; sub = r.mult > 1 ? `${r.pot}, doubled` : ph.k === 'score' ? 'Next round coming up' : 'And the rest…'; break;
      case 'finalshow': head = 'Who found what?'; sub = v.solo ? 'Double points for every answer found' : 'Every answer you found counts for your side'; break;
    }
    const strikes = r.strikes + (ph.k === 'said' && !ph.duel && ph.hit < 0 && landed ? 1 : 0), playing = !!r.control && !r.final, y = 826;
    g.textAlign = 'center'; g.fillStyle = C.snow; const s = fit(g, head, playing ? MW - 330 : MW, 56, 32); g.fillText(head, MID, y + 40 + s * 0.2, playing ? MW - 330 : MW); g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText(sub, MID, y + 104, playing ? MW - 330 : MW);
    if (playing) {
      g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 24px ${TEXT}`; g.fillText('In the pot', MX + 6, y + 14); g.fillStyle = C.gold; g.font = `60px ${DISP}`; g.fillText(String(this.held ? this.held.pot : r.pot), MX + 4, y + 78);
      for (let i = 0; i < 3; i++) if (i < strikes) candyCross(g, MX + MW - 134 + i * 50, y + 46, 19); else cross(g, MX + MW - 134 + i * 50, y + 46, 16, C.slot);
    }
    if (['buzz', 'answer', 'board', 'steal'].includes(ph.k)) this.clock(g, v, now, 1002);
    if (ph.k === 'said' && ph.hit < 0 && t > LAND - FLY && t < T.said) { // the newest snowball is thrown; the earlier ones are already on the glass
      const n = ph.duel ? 1 : Math.min(3, r.strikes + 1), z = 1.25 - 0.25 * ease((t - LAND) / 200);
      for (let i = 0; i < n; i++) { const cx = MID + (i - (n - 1) / 2) * 330, last = i === n - 1, q = last ? (landed ? (t - LAND) / 1800 : (t - LAND) / FLY) : Math.max(0, (t - LAND) / 1800) + 0.12; if (!last && !landed) continue; snowballHit(g, cx, 500, 172, q, i); if (landed) candyCross(g, cx, 500, 88 * (last ? z : 1)); }
    }
  }
  final(g: G2, v: View, now: number) {
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `66px ${DISP}`; wrap(g, `${FINAL_N} answers each. Go!`, MID, 400, MW, 80, 2); g.font = `700 36px ${TEXT}`; g.fillStyle = C.gold; g.fillText('All on your phone, and no conferring', MID, 470, MW);
    const left = Math.max(0, v.until - now), f = left / T.final; g.lineWidth = 26; g.strokeStyle = C.slot; g.beginPath(); g.arc(MID, 700, 160, 0, 7); g.stroke(); g.strokeStyle = left < 11000 ? C.red : C.gold; g.beginPath(); g.arc(MID, 700, 160, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); g.stroke();
    g.fillStyle = C.snow; g.font = `120px ${DISP}`; g.fillText(String(Math.ceil(left / 1000)), MID, 742);
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, mid = P + PW / 2, m = v.settings.teams; g.textAlign = 'center';
    g.fillStyle = C.snow; g.font = `132px ${DISP}`; g.fillText('Champions', 622, 190, 1130); g.font = `800 36px ${TEXT}`; g.fillStyle = C.gold; g.fillText('Pick your champion. Win the board. Trust no teammate.', 622, 256, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2, i.now);
    else {
      v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1, i.now)); const lost = v.players.filter(p => !p.side);
      if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1016, 1140); }
    }
    g.fillStyle = C.panel; rr(g, P, 24, PW, 1000, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `90px ${DISP}`; g.fillText(i.code, P + 318, 204, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', mid, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number, now: number) {
    g.fillStyle = C.panel; rr(g, x, 310, w, 650, 26); g.fill(); g.fillStyle = c; rr(g, x, 310, w, 96, 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `46px ${DISP}`; g.fillText(head, x + w / 2, 376, w - 40);
    if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 500); }
    // whoever has arrived stands along the bottom, with a cheer now and then
    const room = 960 - 426 - Math.min(8 / cols, l.length) * 100, show = l.slice(0, cols === 1 ? 4 : 8), gap = Math.min(150, (w - 190) / Math.max(1, show.length - 1));
    if (room > 120) { g.save(); rr(g, x, 310, w, 650, 26); g.clip(); show.forEach((p, k) => act(g, p.icon, colour(v, p), now % 9000 < 1800 ? 'happy' : 'idle', x + w / 2 + (k - (show.length - 1) / 2) * gap, 975, Math.min(240, room + 40), now, k)); g.restore(); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 426 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - (p.bot ? 268 : 160)); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, now: number, dt: number) {
    const at = 'at' in v.phase ? v.phase.at : 0, t = now - at, sum = (p: PubPlayer) => p.total || 0, l = v.players.slice().sort((a, b) => sum(b) - sum(a)), stars = l.filter(p => sum(p) === sum(l[0])).map(p => p.name).join(' and ');
    if (t > STAR) for (let k = 0; k < 14; k++) if (t > STAR + k * 650) this.fx.once('fw' + at + '/' + k, () => this.fx.firework(180 + Math.random() * (W - 360), 120 + Math.random() * 330));
    const top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); g.textAlign = 'center';
    const head = v.solo ? (t > STAR ? `${stars}!` : 'And the champion is…') : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`;
    g.fillStyle = v.solo || win.length > 1 ? C.gold : colour(v, { side: win[0].id } as PubPlayer); fit(g, head, 1500, 120, 60); g.fillText(head, MID, 160, 1700);
    g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(v.solo ? 'Points, plus what is left in the secret purses' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. ${t > STAR ? `Star of the show: ${stars}!` : 'Secret purses included. And the star of the show is…'}`, MID, 226, 1700);
    const w = 1240, x = MID - w / 2, rh = Math.min(92, 600 / l.length), most = Math.max(1, sum(l[0]));
    // the purses open after a moment, and the order settles
    const f = ease((t - 2200) / 2200), a = v.players.slice().sort((p, q) => q.pts - p.pts);
    l.forEach((p, k) => {
      const y = 270 + rh * (a.indexOf(p) + (k - a.indexOf(p)) * f), c = colour(v, p), bw = 560, m = y + rh / 2; const R = Math.min(36, rh / 2 - 4); badge(g, p, c, x + 40, m, R, sum(p) === sum(l[0]) && t > STAR); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, x + 92, m + 12, 330);
      g.fillStyle = C.slot; rr(g, x + 440, m - 24, bw, 48, 12); g.fill(); const one = (p.pts / most) * bw, two = (((p.purse || 0) * f) / most) * bw; g.fillStyle = c; if (one + two > 1) { g.fillRect(x + 440, m - 24, one, 48); g.fillStyle = C.gold; g.fillRect(x + 440 + one, m - 24, two, 48); }
      g.fillStyle = C.snow; g.font = `42px ${DISP}`; g.fillText(String(Math.round(p.pts + (p.purse || 0) * f)), x + 440 + bw + 24, m + 15); if (sum(p) === sum(l[0]) && t > STAR) g.drawImage(trophy(), x + w - 42, m - 34, 60, 69);
    });
    // the sides stand and cheer (or don't) until the star is named; after that the star has the left and the runners-up the right
    const happy = (p: PubPlayer) => (v.solo ? t > STAR : win.length > 1 || p.side === win[0].id), stars_ = l.filter(p => sum(p) === sum(l[0])), half = Math.ceil(l.length / 2);
    const left = t > STAR ? stars_.slice(0, 2) : v.solo ? v.players.slice(0, half) : v.players.filter(p => p.side === v.sides[0].id), right = t > STAR ? l.filter(p => !stars_.includes(p)).slice(0, 2) : v.solo ? v.players.slice(half) : v.players.filter(p => p.side === v.sides[1].id);
    [left, right].forEach((q, n) => q.slice(0, 4).forEach((p, z, all) => { const m = all.length, big = t > STAR && !n && m === 1; act(g, p.icon, colour(v, p), t > STAR || happy(p) ? 'happy' : v.solo ? 'think' : 'sad', (n ? 1752 : 168) + (m === 1 || (m === 3 && z === 0) ? 0 : (z + (m === 3 ? 1 : 0)) % 2 ? 72 : -72), m > 2 && z < m - 2 ? 975 : 1092, big ? 440 : 310, now, z + n * 4, t > STAR && !n); }));
    if (t > STAR && stars_.length === 1) g.drawImage(trophy(), 232, 850, 150, 172);
    g.fillStyle = C.gold; g.fillRect(MID - 170, 884, 26, 26); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText('Secret purse, after the bets', MID - 132, 906);
    if (t > STAR) { if (!this.bits.length) for (let i = 0; i < 90; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 160 + Math.random() * 240, c: SOLO[i % 5], r: Math.random() * 6 }); for (const b of this.bits) { b.y += b.v * dt; b.r += dt * 3; if (b.y > H + 20) b.y = -20; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-9, -5, 18, 10); g.restore(); } }
    this.crown(g, v, stars_, t - STAR, now);
  }
  /** the star of the show, as big as the screen allows, before the table comes back */
  crown(g: G2, v: View, stars: PubPlayer[], t: number, now: number) {
    if (t < 0 || t > 3800) return; const a = Math.min(1, t / 200) * Math.min(1, (3800 - t) / 400), n = stars.length, c = n > 1 ? C.gold : colour(v, stars[0]); g.globalAlpha = a;
    g.drawImage(rays(c, MID, 520), -60, -40, W + 120, H + 80);
    const k = ease(t / 380), show = stars.slice(0, 4); show.forEach((p, z) => act(g, p.icon, colour(v, p), 'happy', MID + (z - (show.length - 1) / 2) * 420 - (n === 1 ? 90 : 0), 960 + (1 - k) * 500, n > 2 ? 560 : 760, now, z, true)); if (n === 1) g.drawImage(trophy(), MID + 170, 440 + (1 - k) * 500, 330, 380);
    g.fillStyle = line(g, 0, 760, 0, H, 'rgba(8,6,30,0)', 'rgba(8,6,30,.92)'); g.fillRect(-40, 740, W + 80, 380);
    const say = n === 1 ? stars[0].name : stars.map(p => p.name).join(' and '); g.fillStyle = line(g, 0, 0, 0, 210, 'rgba(8,6,30,.85)', 'rgba(8,6,30,0)'); g.fillRect(-40, -40, W + 80, 250); g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `60px ${DISP}`; g.fillText(v.solo ? 'The champion!' : 'Star of the show!', MID, 110); fit(g, say, 1500, 140, 60); g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = C.dark; g.strokeText(say, MID, 960, 1700); g.fillStyle = C.snow; g.fillText(say, MID, 960, 1700); g.globalAlpha = 1;
  }
}

/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, face = DISP, weight = '') { let s = max; g.font = `${weight}${s}px ${face}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${weight}${s}px ${face}`; return s; }
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number, hat = false) { const k = r * 1.3, im = face(p.icon, c, r * 2, hat); g.drawImage(im, x - k, y - r * 1.96, k * 2, r * 3.2); }
const tiles = new Map<string, HTMLCanvasElement>();
/** a sunburst in one colour behind somebody at cx, cy; painted half size, it is only a backdrop */
function rays(c: string, cx: number, cy: number) {
  return once(tiles, ['rays', c, cx].join(), 1020, 580, g => {
    g.scale(0.5, 0.5); g.translate(60, 40); g.fillStyle = glow(g, cx, cy, 60, 1150, shade(c, 0.34), c, shade(c, -0.55), shade(c, -0.82)); g.fillRect(-60, -40, W + 120, H + 80); g.fillStyle = 'rgba(255,245,210,.13)'; g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 2200, cy + Math.sin(a) * 2200); g.lineTo(cx + Math.cos(a + 0.19) * 2200, cy + Math.sin(a + 0.19) * 2200); } g.fill();
  });
}
/** the board's boxes: wrapped presents until they are opened. a and b are the two papers */
function tile(kind: 'a' | 'b' | 'open' | 'late', h: number) {
  return once(tiles, kind + h, SW + 12, h + 14, g => {
    const x = 6, y = 6, m = x + SW / 2, cy = y + h / 2; g.shadowColor = 'rgba(4,2,24,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 4; rr(g, x, y, SW, h, 20);
    g.fillStyle = kind === 'open' ? line(g, 0, y, 0, y + h, '#ffe9a6', '#ffcf63', '#f0a92f') : kind === 'late' ? line(g, 0, y, 0, y + h, '#5a51a6', '#443c86') : kind === 'a' ? line(g, x, y, x + SW, y + h, '#4a3fa8', '#2c2570', '#211b58') : line(g, x, y, x + SW, y + h, '#7a2560', '#4d1a4c', '#371240'); g.fill(); g.shadowColor = 'transparent';
    g.save(); rr(g, x, y, SW, h, 20); g.clip();
    if (kind === 'a' || kind === 'b') {
      g.fillStyle = 'rgba(255,255,255,.1)'; for (let r = 0; r < h / 30; r++) for (let q = 0; q < SW / 44; q++) { g.beginPath(); g.arc(x + 16 + q * 44 + (r % 2) * 22, y + 14 + r * 30, 4, 0, 7); g.fill(); }
      g.fillStyle = line(g, m - 24, 0, m + 24, 0, '#ffe08a', '#d9921e'); g.fillRect(m - 22, y, 44, h); g.fillStyle = line(g, 0, cy - 14, 0, cy + 14, '#ffe08a', '#d9921e'); g.fillRect(x, cy - 13, SW, 26);
      const loop = (s: number, d: string, f: string | CanvasGradient) => { g.save(); g.translate(m, cy); g.scale(s, 1); path(g, d, f); g.restore(); };
      [-1, 1].forEach(s => { loop(s, 'M10 6 C34 14 58 30 70 52 L52 48 L42 62 C34 40 20 22 6 14Z', line(g, 0, 0, 0, 60, '#e0a02c', '#a8640e')); loop(s, 'M14 0 C34 -52 84 -62 100 -38 C112 -16 84 14 14 6Z', line(g, 0, -52, 60, 14, '#fff0b4', '#f2b338', '#b8720f')); loop(s, 'M34 -8 C48 -34 76 -42 84 -30 C88 -18 68 -4 34 -8Z', 'rgba(110,55,0,.5)'); });
      g.fillStyle = glow(g, m - 12, cy - 16, 3, 50, '#ffffff', '#fff8ec', '#d9cfe0'); g.beginPath(); g.arc(m, cy, 38, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#d9921e'; g.stroke();
    } else { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, SW, 5); }
    g.restore(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; rr(g, x + 1, y + 1, SW - 2, h - 2, 19); g.stroke();
  });
}
function cross(g: G2, x: number, y: number, r: number, c: string) { g.lineCap = 'round'; for (const [w, col] of [[r * 0.62, C.dark], [r * 0.44, c]] as [number, string][]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } g.lineCap = 'butt'; }
