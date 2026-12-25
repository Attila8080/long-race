// Champions on the TV: a side down each edge, the question on top and the board in the middle. Draws only from the view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { TvGame, TvInfo } from '../party/types';
import { playMusic } from '../party/audio';
import { FINAL_N, ICONS, T, DUEL, type PubPlayer, type View } from './engine';
import { colour, SOLO } from './phone';
import { sounds, LAND } from './sound';

const C = { bg: '#24110c', dark: '#150906', panel: '#361d14', slot: '#4a2a1e', gold: '#ffc53d', snow: '#fff3dc', dim: '#d3b7a0', ink: '#24110c', red: '#e8321f', A: SOLO[0], B: SOLO[1] };
const DISP = "'Bowlby One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const MX = 432, MW = 1056, MID = 960, BY = 222, SH = 132, SG = 12, SW = (MW - SG) / 2;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const cap = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);

export class ChampionsTv implements TvGame<View> {
  set: HTMLCanvasElement | null = null; before: View | null = null; bits: { x: number; y: number; v: number; c: string; r: number }[] = [];
  draw(g: G2, v: View, i: TvInfo) {
    playMusic('J2_lofi');
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; }
    if (!this.set) this.set = studio(); g.drawImage(this.set, 0, 0, W, H);
    const ph = v.phase, now = i.now;
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    if (ph.k === 'over') { this.over(g, v, now, i.dt); return; }
    this.bits = []; this.wings(g, v, now);
    const t = now - ph.at;
    switch (ph.k) {
      case 'intro': this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Champions', 'One side wins. So does one star. Watch your teammates.', t); break;
      case 'round': {
        const r = v.round!, sw = r.swap.map(x => v.players.find(p => p.rid === x)!);
        this.title(g, r.cat, `Round ${r.n + 1} of ${r.of}${r.mult > 1 ? '. Double points!' : ''}`, sw.length ? `Swap! ${sw[0].name} and ${sw[1].name} change sides for this round.` : v.solo ? 'Who should go up?' : 'Who is your champion?', t); break;
      }
      case 'vote': this.title(g, v.round!.cat, 'Secret vote', v.solo ? 'Vote on your phone for who goes up. The top two play.' : 'Vote on your phone for who goes up from your side.', 9e9); this.clock(g, v, now); break;
      case 'picked': case 'bet': case 'ready': this.versus(g, v, now); break;
      case 'finalintro': this.title(g, v.round!.cat, 'The final', `Everyone for themselves. One question, ${FINAL_N} answers each, one minute.${v.solo ? ' Double points!' : ''}`, t); break;
      case 'final': this.question(g, v); this.final(g, v, now); break;
      default: this.question(g, v); this.board(g, v, now); this.story(g, v, now);
    }
  }

  // ---------- the sides ----------
  wings(g: G2, v: View, now: number) {
    const half = Math.ceil(v.players.length / 2);
    [0, 1].forEach(n => {
      const x = n ? 1512 : 24, s = v.sides[n], list = s ? v.players.filter(p => p.side === s.id) : v.players.slice(n ? half : 0, n ? undefined : half), c = s ? SOLO[n] : C.gold;
      g.fillStyle = C.panel; rr(g, x, 24, 384, 976, 26); g.fill(); g.textAlign = 'center'; let y = 60;
      if (s) {
        g.fillStyle = c; rr(g, x, 24, 384, 186, 26); g.fill(); g.fillStyle = C.ink; g.font = `36px ${DISP}`; g.fillText(s.name, x + 192, 84, 350); g.font = `84px ${DISP}`; g.fillText(String(s.score), x + 192, 184); y = 234;
      }
      const rh = Math.min(118, 740 / Math.max(1, list.length));
      list.forEach((p, k) => this.person(g, v, p, x + 14, y + k * rh, rh - 8, now));
    });
  }
  person(g: G2, v: View, p: PubPlayer, x: number, y: number, h: number, now: number) {
    const ph = v.phase, r = v.round, act = (ph.k === 'answer' || ph.k === 'board' || ph.k === 'said') && ph.by === p.rid, m = y + h / 2, R = Math.min(38, h / 2 - 4), c = colour(v, p);
    if (act) { g.fillStyle = C.snow; rr(g, x, y, 356, h, 18); g.fill(); }
    g.globalAlpha = p.online ? 1 : 0.45; badge(g, p, c, x + 12 + R, m, R);
    const tx = x + 24 + R * 2, tw = 356 - (tx - x) - 86; g.textAlign = 'left'; g.fillStyle = act ? C.ink : C.snow; g.font = `800 29px ${TEXT}`;
    const tag = !p.online ? 'Away' : r && r.champs.includes(p.rid) && ph.k !== 'finalintro' && ph.k !== 'final' && ph.k !== 'finalshow' ? 'Champion' : p.loan ? 'On loan' : '';
    g.fillText(p.name, tx, m + (tag && h > 70 ? 2 : 10), tw); if (tag && h > 70) { g.fillStyle = act ? '#7a4a2a' : C.gold; g.font = `800 21px ${TEXT}`; g.fillText(tag, tx, m + 28); }
    g.textAlign = 'right';
    if (r && ['vote', 'bet', 'final'].includes(ph.k)) {
      const need = ph.k === 'final' || (ph.k === 'bet' && !r.champs.includes(p.rid)) || ph.k === 'vote', done = r.done.includes(p.rid);
      if (need && p.online) { g.fillStyle = done ? C.gold : C.dim; g.font = `800 ${done ? 36 : 30}px ${TEXT}`; g.fillText(done ? '✓' : '.'.repeat(1 + (Math.floor(now / 400) % 3)), x + 340, m + 11); }
    } else { g.fillStyle = act ? C.ink : C.snow; g.font = `30px ${DISP}`; g.fillText(String(p.pts), x + 342, m + 11); }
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
  versus(g: G2, v: View, now: number) {
    const ph = v.phase, r = v.round!, at = 'at' in ph ? ph.at : 0, a = ph.k === 'picked' ? ease((now - at) / 600) : 1;
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `800 44px ${TEXT}`; g.fillText(r.cat, MID, 120, MW);
    r.champs.forEach((id, n) => {
      const p = v.players.find(q => q.rid === id)!, x = n ? MX + MW - 262 + (1 - a) * 900 : MX + 262 - (1 - a) * 900, c = colour(v, p); g.save(); g.beginPath(); g.rect(MX - 12, 0, MW + 24, H); g.clip();
      g.fillStyle = c; rr(g, x - 240, 190, 480, 500, 34); g.fill(); g.fillStyle = 'rgba(36,17,12,.16)'; g.beginPath(); g.arc(x, 390, 168, 0, 7); g.fill(); emoji(g, ICONS[p.icon], x, 390, 210);
      g.fillStyle = C.ink; g.textAlign = 'center'; const s = fit(g, p.name, 430, 62, 34); g.fillText(p.name, x, 632 + s * 0.2, 440); g.restore();
    });
    g.fillStyle = C.snow; g.beginPath(); g.arc(MID, 440, 70 * a, 0, 7); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `62px ${DISP}`; if (a > 0.6) g.fillText('v', MID, 458);
    if (ph.k === 'bet') { g.fillStyle = C.snow; g.font = `800 42px ${TEXT}`; g.fillText('Secret bets, please. Who wins this?', MID, 784, MW); this.clock(g, v, now, 890); }
    if (ph.k === 'ready') { const n = 3 - Math.floor((now - at) / (T.ready / 3)); g.fillStyle = C.gold; g.font = `130px ${DISP}`; g.fillText(String(Math.max(1, n)), MID, 880); }
    if (ph.k === 'picked') { g.fillStyle = C.snow; g.font = `800 42px ${TEXT}`; g.fillText('The votes are in', MID, 784, MW); }
  }
  question(g: G2, v: View) {
    const r = v.round!; g.fillStyle = C.snow; rr(g, MX, 24, MW, 174, 26); g.fill(); g.textAlign = 'center'; g.fillStyle = '#8a4a1c'; g.font = `800 25px ${TEXT}`;
    g.fillText(r.final ? 'The final' : `Round ${r.n + 1} of ${r.of}${r.mult > 1 ? ', double points' : ''}`, MID, 62); g.fillStyle = C.ink; g.font = `800 45px ${TEXT}`;
    const two = g.measureText(r.q).width > MW - 80; if (two) g.font = `800 41px ${TEXT}`; wrap(g, r.q, MID, two ? 112 : 136, MW - 80, 50, 2);
  }
  board(g: G2, v: View, now: number) {
    const r = v.round!, ph = v.phase, n = r.slots.length, rows = Math.ceil(n / 2), h = n > 8 ? 104 : SH;
    r.slots.forEach((s, i) => {
      const x = MX + (i >= rows ? SW + SG : 0), y = BY + (i % rows) * (h + SG); let turn = s ? 1 : 0;
      // an answer hangs in the air before it lands; at the end the rest turn over one at a time
      if (s && (ph.k === 'said') && ph.hit === i) turn = ease((now - ph.at - LAND) / 350);
      if (s && ph.k === 'steals' && ph.list.some(z => z.hit === i)) turn = ease((now - ph.at - LAND) / 350);
      if (s && ph.k === 'reveal' && ph.list.includes(i)) turn = ease((now - ph.at - ph.list.indexOf(i) * T.reveal) / 350);
      if (s && ph.k === 'finalshow') turn = ease((now - ph.at - i * 700) / 350);
      const open = turn > 0.5, k = Math.abs(turn * 2 - 1), hh = Math.max(4, h * k), yy = y + (h - hh) / 2, by = s ? v.players.find(p => p.rid === s.by) : undefined;
      const late = !!s && !s.by && !r.final; // nobody found it
      g.fillStyle = open ? (late ? '#6b4534' : C.gold) : C.slot; rr(g, x, yy, SW, hh, Math.min(20, hh / 2)); g.fill(); if (k < 0.55) return;
      if (!open) { g.fillStyle = C.dark; g.beginPath(); g.arc(x + SW / 2, y + h / 2, 36, 0, 7); g.fill(); g.fillStyle = C.dim; g.textAlign = 'center'; g.font = `38px ${DISP}`; g.fillText(String(i + 1), x + SW / 2, y + h / 2 + 14); return; }
      g.fillStyle = late ? C.snow : C.ink; g.textAlign = 'left'; const w = SW - 130, size = fit(g, s!.t, w, 38, 27, TEXT, '800 '), who = s!.who || [];
      const lines = g.measureText(s!.t).width > w ? 2 : 1, has = !!by || who.length > 0, ty = y + h / 2 + size * 0.35 - (lines - 1) * size * 0.55 - (has ? 20 : 0);
      wrap(g, s!.t, x + 26, ty, w, size * 1.1, 2);
      if (by) { g.font = `800 23px ${TEXT}`; emoji(g, ICONS[by.icon], x + 39, y + h - 28, 25); g.textAlign = 'left'; g.fillText(by.name, x + 60, y + h - 20, 300); }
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
      case 'steals': head = !ph.list.length ? 'No answer!' : ph.list.length === 1 ? `“${cap(ph.list[0].text)}”` : ph.list.slice(0, 4).map(x => cap(x.text)).join(', '); sub = !landed ? '' : r.stole.length ? (v.solo ? `Stolen by ${r.stole.map(name).join(' and ')}!` : 'Stolen!') : 'No steal. The points are safe.'; break;
      case 'reveal': case 'score': head = v.solo ? (r.stole.length ? `${r.stole.map(name).join(' and ')} ${r.stole.length > 1 ? 'share' : 'takes'} ${r.pot * r.mult}` : `${name(r.winner)} takes ${r.pot * r.mult}`) : `${side(r.winner)} take ${r.pot * r.mult}`; sub = r.mult > 1 ? `${r.pot}, doubled` : ph.k === 'score' ? 'Next round coming up' : 'And the rest…'; break;
      case 'finalshow': head = 'Who found what?'; sub = v.solo ? 'Double points for every answer found' : "Each side adds double its players' average"; break;
    }
    const strikes = r.strikes + (ph.k === 'said' && !ph.duel && ph.hit < 0 && landed ? 1 : 0), playing = !!r.control && !r.final, y = 826;
    g.textAlign = 'center'; g.fillStyle = C.snow; const s = fit(g, head, playing ? MW - 330 : MW, 56, 32); g.fillText(head, MID, y + 40 + s * 0.2, playing ? MW - 330 : MW); g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText(sub, MID, y + 104, playing ? MW - 330 : MW);
    if (playing) {
      g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 24px ${TEXT}`; g.fillText('In the pot', MX + 6, y + 14); g.fillStyle = C.gold; g.font = `60px ${DISP}`; g.fillText(String(r.pot), MX + 4, y + 78);
      for (let i = 0; i < 3; i++) cross(g, MX + MW - 134 + i * 50, y + 46, 18, i < strikes ? C.red : C.slot);
    }
    if (['buzz', 'answer', 'board', 'steal'].includes(ph.k)) this.clock(g, v, now, 1002);
    if (ph.k === 'said' && ph.hit < 0 && landed && t < T.said) { const z = 1.25 - 0.25 * ease((t - LAND) / 200), n = ph.duel ? 1 : Math.min(3, strikes); g.globalAlpha = 0.94; for (let i = 0; i < n; i++) cross(g, MID + (i - (n - 1) / 2) * 290, 500, 110 * z, C.red); g.globalAlpha = 1; }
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
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2);
    else {
      v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side);
      if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1016, 1140); }
    }
    g.fillStyle = C.panel; rr(g, P, 24, PW, 1000, 26); g.fill();
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `90px ${DISP}`; g.fillText(i.code, P + 318, 204, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 256, 316); g.fillText(`${v.players.length} of 8 players`, P + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', mid, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    g.fillStyle = C.panel; rr(g, x, 310, w, 650, 26); g.fill(); g.fillStyle = c; rr(g, x, 310, w, 96, 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `46px ${DISP}`; g.fillText(head, x + w / 2, 376, w - 40);
    if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 500); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 426 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - 230); if (p.bot) { g.fillStyle = C.dim; g.font = `700 22px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, now: number, dt: number) {
    const at = 'at' in v.phase ? v.phase.at : 0, t = now - at, sum = (p: PubPlayer) => p.total || 0, l = v.players.slice().sort((a, b) => sum(b) - sum(a)), stars = l.filter(p => sum(p) === sum(l[0])).map(p => p.name).join(' and ');
    const top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top); g.textAlign = 'center';
    const head = v.solo ? (t > 5200 ? `${stars}!` : 'And the champion is…') : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`;
    g.fillStyle = v.solo || win.length > 1 ? C.gold : colour(v, { side: win[0].id } as PubPlayer); fit(g, head, 1500, 120, 60); g.fillText(head, MID, 160, 1700);
    g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(v.solo ? 'Points, plus what is left in the secret purses' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. ${t > 5200 ? `Star of the show: ${stars}!` : 'And the star of the show is…'}`, MID, 226, 1700);
    const w = 1240, x = MID - w / 2, rh = Math.min(92, 640 / l.length), most = Math.max(1, sum(l[0]));
    // the purses open after a moment, and the order settles
    const f = ease((t - 2600) / 2200), a = v.players.slice().sort((p, q) => q.pts - p.pts);
    l.forEach((p, k) => {
      const y = 270 + rh * (a.indexOf(p) + (k - a.indexOf(p)) * f), c = colour(v, p), bw = 560, m = y + rh / 2; badge(g, p, c, x + 40, m, Math.min(36, rh / 2 - 4)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, x + 92, m + 12, 330);
      g.fillStyle = C.slot; rr(g, x + 440, m - 24, bw, 48, 12); g.fill(); const one = (p.pts / most) * bw, two = (((p.purse || 0) * f) / most) * bw; g.fillStyle = c; if (one + two > 1) { g.fillRect(x + 440, m - 24, one, 48); g.fillStyle = C.gold; g.fillRect(x + 440 + one, m - 24, two, 48); }
      g.fillStyle = C.snow; g.font = `42px ${DISP}`; g.fillText(String(Math.round(p.pts + (p.purse || 0) * f)), x + 440 + bw + 24, m + 15); if (k === 0 && t > 5200) emoji(g, '🏆', x + w - 10, m, 54);
    });
    g.fillStyle = C.gold; g.fillRect(MID - 150, 934, 26, 26); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `700 26px ${TEXT}`; g.fillText('Secret purse, after the bets', MID - 112, 956);
    if (t > 5200) { if (!this.bits.length) for (let i = 0; i < 90; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 160 + Math.random() * 240, c: SOLO[i % 5], r: Math.random() * 6 }); for (const b of this.bits) { b.y += b.v * dt; b.r += dt * 3; if (b.y > H + 20) b.y = -20; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-9, -5, 18, 10); g.restore(); } }
  }
}

/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, face = DISP, weight = '') { let s = max; g.font = `${weight}${s}px ${face}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${weight}${s}px ${face}`; return s; }
function emoji(g: G2, e: string, x: number, y: number, s: number) { const f = g.font, a = g.textAlign; g.font = `${s}px sans-serif`; g.textAlign = 'center'; g.fillText(e, x, y + s * 0.36); g.font = f; g.textAlign = a; }
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number) { g.fillStyle = C.snow; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.fill(); g.fillStyle = '#000'; emoji(g, ICONS[p.icon], x, y, r * 1.15); }
function cross(g: G2, x: number, y: number, r: number, c: string) { g.lineCap = 'round'; for (const [w, col] of [[r * 0.62, C.dark], [r * 0.44, c]] as [number, string][]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } g.lineCap = 'butt'; }
/** the studio wall: 1970s stripes sweeping round the set, drawn once */
function studio() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  ['#3d1c12', '#5c2a16', '#7a3a1a', '#5c2a16', '#3d1c12'].forEach((col, i) => { g.strokeStyle = col; g.lineWidth = 46; g.beginPath(); g.moveTo(-50, 1010 - i * 46); g.lineTo(560, 1010 - i * 46); g.arcTo(960 + i * 18, 1010 - i * 46, 960 + i * 18, 500, 330 - i * 40); g.lineTo(960 + i * 18, 420); g.arcTo(960 + i * 18, 240 - i * 46, 1500, 240 - i * 46, 260 + i * 20); g.lineTo(2000, 240 - i * 46); g.stroke(); });
  return c;
}
