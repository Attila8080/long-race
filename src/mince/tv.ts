// Mince Words on the TV: a side down each edge and the word in the middle, in iced letters. Draws only from the view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { badge } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { FIN_PIES, GOES, T, type PubPlayer, type View } from './engine';
import { colour, LENGTHS, SOLO } from './phone';
import { sounds, tune, air } from './sound';
import { SCENE, backdrop, pie, tile, TILE } from './scene';

const C = { panel: '#5a1629', deep: '#2b0812', gold: '#ffc95c', snow: '#fff6e6', dim: '#e0b3ab', ink: '#2b0a12' };
const DISP = "'Lilita One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif', MX = 432, MW = 1056, MID = 960;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const cap = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);
const poss = (n: string) => n + (/s$/.test(n) ? "'" : "'s");

export class MinceTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; before: View | null = null; bits: { x: number; y: number; v: number; r: number; s: number }[] = [];
  /** on a phone with no TV: the word, without the sides */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k, all: Rect = [0, 0, W, H];
    if (k === 'ready' || (k === 'puzzle' && me.busy)) return [MX, 430, MW, 150]; // the letters so far, over the buzzer, which must not move at "go"
    if (me.busy) return null; if (['race', 'raced', 'final', 'finalshow', 'over'].includes(k)) return all;
    return ['turn', 'shown', 'pass', 'done'].includes(k) ? [MX, 30, MW, 975] : ['puzzle', 'buzzed', 'wrong', 'solved'].includes(k) ? [MX, 420, MW, 560] : [MX, 280, MW, 520];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; }
    const ph = v.phase, now = i.now; g.drawImage(backdrop(), 0, 0, W, H);
    if (ph.k === 'lobby') { this.lobby(g, v, i); return; }
    if (ph.k === 'over') { this.over(g, v, now, i.dt); return; }
    this.bits = []; const t = now - ph.at;
    switch (ph.k) {
      case 'race': case 'raced': this.race(g, v, now); return;
      case 'final': case 'finalshow': this.final(g, v, now); return;
      case 'finalintro': this.title(g, 'The final', 'Phones close to your chest', 'Everyone alone, with the same words: four, five and six letters. Then stop, or risk the lot in secret on a seven.', t); return;
    }
    this.wings(g, v);
    switch (ph.k) {
      case 'intro': this.title(g, v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Mince Words', v.solo ? 'Spell your guesses on your phone, and keep it hidden.' : 'Take turns to guess, on your phone. Teammates, whisper your ideas there too.', t); break;
      case 'round': {
        const [a, b] = v.sides, who = !a || a.score === b.score ? '' : `${a.score < b.score ? a.name : b.name} are behind, so they start.`;
        this.title(g, `${cap(LENGTHS[v.len])}-letter words`, `Round ${v.round + 1} of ${v.rounds}`, v.solo ? 'Same word for everyone, five goes each. Fewer guesses, more pies.' : who || 'Five goes, then the other side can steal.', t); break;
      }
      case 'turn': case 'shown': case 'pass': case 'done': this.word(g, v, now); break;
      case 'ready': case 'puzzle': case 'buzzed': case 'wrong': case 'solved': this.puzzle(g, v, now); break;
      case 'score': this.score(g, v, t); break;
    }
  }
  name(v: View, r: string) { const p = v.players.find(q => q.rid === r); return p ? p.name : ''; }
  side(v: View, id: string) { const s = v.sides.find(x => x.id === id); return s ? s.name : this.name(v, id); }

  // ---------- the sides ----------
  wings(g: G2, v: View) {
    const half = Math.ceil(v.players.length / 2), ph = v.phase, act = ph.k === 'turn' || ph.k === 'buzzed' || ph.k === 'wrong' ? ph.by : ph.k === 'shown' ? v.word!.rows[v.word!.rows.length - 1].by : '';
    [0, 1].forEach(n => {
      const x = n ? 1512 : 24, s = v.sides[n], list = s ? v.players.filter(p => p.side === s.id) : v.players.slice(n ? half : 0, n ? undefined : half), c = SOLO[n];
      const has = !!s && !!v.word && v.word.side === s.id && ph.k !== 'round'; panel(g, x, 24, 384, 976); if (has) { g.strokeStyle = C.gold; g.lineWidth = 7; rr(g, x + 3, 27, 378, 970, 24); g.stroke(); }
      let y = 48; if (s) { g.fillStyle = c; rr(g, x + 12, 36, 360, 176, 20); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `40px ${DISP}`; g.fillText(s.name, x + 192, 88, 330); g.font = `88px ${DISP}`; const w = g.measureText(String(s.score)).width; g.fillText(String(s.score), x + 160, 184); pie(g, x + 160 + w / 2 + 48, 154, 32); y = 232; }
      const rh = Math.min(112, (984 - y) / Math.max(1, list.length));
      list.forEach((p, k) => {
        const yy = y + k * rh, h = rh - 8, m = yy + h / 2, R = Math.min(38, h / 2 - 4), on = act === p.rid, out = !!v.puzzle && v.puzzle.out.includes(p.side) && !v.puzzle.answer;
        if (on) { g.fillStyle = C.snow; rr(g, x + 14, yy, 356, h, 18); g.fill(); } g.globalAlpha = p.online && !out ? 1 : 0.45; badge(g, p.icon, colour(v, p), x + 26 + R, m, R);
        g.textAlign = 'left'; g.fillStyle = on ? C.ink : C.snow; g.font = `800 30px ${TEXT}`; const tag = !p.online ? 'Away' : out && v.solo ? 'Out' : ''; g.fillText(p.name, x + 40 + R * 2, m + (tag && h > 70 ? 2 : 11), 228 - R * 2 + 38); if (tag && h > 70) { g.font = `800 25px ${TEXT}`; g.fillText(tag, x + 40 + R * 2, m + 28); }
        g.textAlign = 'right'; g.font = `34px ${DISP}`; g.fillText(String(p.pies), x + 356, m + 12); g.globalAlpha = 1;
      });
    });
  }
  title(g: G2, big: string, over: string, under: string, t: number) {
    const a = ease(t / 500); g.textAlign = 'center'; g.globalAlpha = a; g.fillStyle = C.gold; g.font = `800 46px ${TEXT}`; g.fillText(over, MID, 350, MW);
    g.fillStyle = C.snow; const s = fit(g, big, MW - 40, 136, 70); g.fillText(big, MID, 490 + (1 - a) * 40, MW); g.font = `700 40px ${TEXT}`; wrap(g, under, MID, 490 + s * 0.5 + 40, MW - 160, 54, 4); g.globalAlpha = 1;
  }
  clock(g: G2, v: View, now: number, x: number, y: number, size = 60) { const left = Math.max(0, v.until - now) / 1000; g.textAlign = 'center'; g.fillStyle = left < 6 ? '#ff9d85' : C.gold; g.font = `${size}px ${DISP}`; g.fillText(String(Math.ceil(left)), x, y); }

  // ---------- a team's word ----------
  word(g: G2, v: View, now: number) {
    const w = v.word!, ph = v.phase, t = 'at' in ph ? now - ph.at : 0, S = Math.min(116, (MW - 90) / w.len - 10), G = 10, x0 = MID - (w.len * (S + G) - G) / 2, y0 = 118, last = w.rows.length - 1, extra = w.steal || w.rows.length > GOES;
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; const head = `Word ${v.nth + 1} of ${v.of}, for ${w.value}`; g.fillText(head, MID - 24, 78); pie(g, MID + g.measureText(head).width / 2 + 8, 66, 24);
    for (let r = 0; r < GOES + (extra ? 1 : 0); r++) {
      const row = w.rows[r], y = y0 + r * (S + G) + (r === GOES ? 14 : 0), next = r === w.rows.length && (ph.k === 'turn' || ph.k === 'pass');
      if (r === GOES) { g.strokeStyle = colour(v, { side: w.side } as PubPlayer); g.lineWidth = 6; rr(g, x0 - 12, y - 12, w.len * (S + G) - G + 24, S + 24, 26); g.stroke(); }
      for (let i = 0; i < w.len; i++) {
        const x = x0 + i * (S + G);
        if (row && row.w) {
          // the letters turn over one at a time
          const f = ph.k === 'shown' && r === last ? (t - 150 - i * T.flip) / 260 : 9, open = f > 0.5; tile(g, row.w[i], open ? row.m[i] : '', x, y, S, f <= 0 || f >= 1 ? 1 : Math.abs(f * 2 - 1));
        } else { tile(g, '', ' ', x, y, S); if (next && w.known[i]) { const fresh = ph.k === 'pass' && w.known[i] ? 0.6 + 0.4 * Math.sin(now / 140) : 1; g.globalAlpha = ph.k === 'pass' ? fresh : 0.75; g.fillStyle = '#8fe0ab'; g.textAlign = 'center'; g.font = `${S * 0.68}px ${DISP}`; g.fillText(w.known[i].toUpperCase(), x + S / 2, y + S * 0.73); g.globalAlpha = 1; } }
      }
      if (row && !row.w) { g.fillStyle = C.dim; g.textAlign = 'center'; g.font = `800 32px ${TEXT}`; g.fillText('Out of time', MID, y + S / 2 + 11); }
    }
    let a = '', b = ''; const landed = t > w.len * T.flip + 150, row = w.rows[last];
    if (ph.k === 'turn') { a = `${poss(this.name(v, ph.by))} go`; b = w.steal ? `One go to steal ${w.value} pies` : last + 2 === GOES ? 'Last go before the other side can steal' : 'Teammates, whisper by phone'; }
    if (ph.k === 'shown') { a = !row.w ? 'Too slow!' : !landed ? row.w.toUpperCase() : w.won ? `${row.w.toUpperCase()} is right!` : row.m.includes('2') || row.m.includes('1') ? cap(tally(row.m)) : 'Not a crumb'; }
    if (ph.k === 'pass') { a = `${this.side(v, w.side)} can steal it!`; b = 'One extra letter, one go'; }
    if (ph.k === 'done') {
      a = w.won ? `${w.value} pies to ${this.side(v, w.won)}` : 'Nobody got it'; b = w.won && w.steal ? 'Stolen, crumbs and all!' : w.won ? 'And ten for every letter placed' : '';
      if (!w.won) { g.fillStyle = 'rgba(43,8,18,.97)'; rr(g, x0 - 30, 330, w.len * (S + G) + 50, 260, 30); g.fill(); g.fillStyle = C.snow; g.textAlign = 'center'; g.font = `800 34px ${TEXT}`; g.fillText('It was', MID, 390); w.answer.split('').forEach((c, i) => tile(g, c, '2', x0 + i * (S + G), 424, S, Math.min(1, Math.max(0.05, ease((t - i * 120) / 300))))); }
    }
    g.textAlign = 'center'; g.fillStyle = C.snow; const s = fit(g, a, MW - 260, 58, 32), y = extra ? 948 : 860; g.fillText(a, MID, y, MW - 260); g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText(b, MID, y + 44, MW - 260); void s; if (ph.k === 'turn') this.clock(g, v, now, MX + MW - 66, y + 14, 84);
  }

  // ---------- the puzzle word ----------
  puzzle(g: G2, v: View, now: number) {
    const z = v.puzzle!, ph = v.phase, t = 'at' in ph ? now - ph.at : 0, n = z.letters.length, S = Math.min(104, (MW - 20) / n - 8), x0 = MID - (n * (S + 8) - 8) / 2, solved = ph.k === 'solved';
    g.fillStyle = C.gold; g.textAlign = 'center'; g.font = `800 36px ${TEXT}`; g.fillText('The puzzle word', MID, 100); g.fillStyle = TILE.cream; rr(g, MX + 10, 150, MW - 20, 230, 30); g.fill(); g.fillStyle = C.ink; g.font = `800 52px ${TEXT}`;
    const two = g.measureText(z.clue).width > MW - 100; wrap(g, z.clue, MID, two ? 250 : 284, MW - 100, 64, 2);
    z.letters.forEach((c, i) => { const y = 450; if (c) tile(g, c, solved && z.won ? '2' : '', x0 + i * (S + 8), y, S, solved ? Math.max(0.05, ease((t - i * 70) / 260)) : 1); else tile(g, '', ' ', x0 + i * (S + 8), y, S); });
    let a = 'Know it? Buzz!', b = 'Fewer letters, more pies';
    if (ph.k === 'ready') {
      const left = Math.max(1, Math.ceil((v.until - now) / 1000)); a = ph.again ? 'Buzzers open again in' : 'Read the clue'; b = ph.again ? 'Fingers ready' : 'Buzzers open in';
      g.textAlign = 'center'; g.fillStyle = left <= 3 ? C.gold : C.snow; g.font = `190px ${DISP}`; g.fillText(String(left), MID, 950);
    }
    if (ph.k === 'buzzed') { a = `${this.name(v, ph.by)}?`; b = 'Spell it on your phone'; this.clock(g, v, now, MID, 960, 84); }
    if (ph.k === 'wrong') { a = ph.text ? `Not ${ph.text.toUpperCase()}` : 'Too slow!'; b = v.solo ? `${this.name(v, ph.by)} is out of this one` : `${this.side(v, v.players.find(p => p.rid === ph.by)!.side)} are out of this one`; }
    if (solved) { a = z.won ? `${this.name(v, z.won)} has it!` : 'Nobody got it'; b = z.won ? `${z.value} pies${v.solo ? '' : ` to ${this.side(v, v.players.find(p => p.rid === z.won)!.side)}`}` : 'The pies go back in the tin'; }
    g.textAlign = 'center'; g.fillStyle = C.snow; fit(g, a, MW - 40, 76, 40); g.fillText(a, MID, 690, MW - 40); g.fillStyle = C.gold; g.font = `800 36px ${TEXT}`; g.fillText(b, MID, 750, MW - 40);
    if (ph.k === 'puzzle') { g.fillStyle = C.snow; g.font = `120px ${DISP}`; g.fillText(String(z.value), MID - 50, 912); pie(g, MID + g.measureText(String(z.value)).width / 2 + 20, 872, 50); this.clock(g, { ...v, until: z.closes }, now, MX + MW - 120, 912, 84); g.fillStyle = C.dim; g.font = `800 28px ${TEXT}`; g.fillText('Time to buzz', MX + MW - 120, 826); }
  }
  score(g: G2, v: View, t: number) {
    const [a, b] = v.sides, l = v.players.slice().sort((x, y) => y.pies - x.pies), gap = a ? Math.abs(a.score - b.score) : l[0].pies - l[1].pies, lead = a ? (a.score > b.score ? a.name : b.name) : l[0].name;
    this.title(g, !gap ? 'Neck and neck' : `${lead} ${a ? 'lead' : 'leads'}`, v.round + 1 < v.rounds ? `After round ${v.round + 1}` : 'One round to go: the final', !gap ? 'Not a pie between them.' : `By ${gap} ${gap === 1 ? 'pie' : 'pies'}. ${v.round + 1 < v.rounds ? 'Longer words next.' : 'It can all still change.'}`, t);
  }

  // ---------- solo: everyone at once ----------
  race(g: G2, v: View, now: number) {
    const w = v.word!, n = v.players.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2, done = v.phase.k === 'raced';
    g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `54px ${DISP}`; g.fillText(`Word ${v.nth + 1} of ${v.of}`, 48, 92); g.font = `800 32px ${TEXT}`; g.fillStyle = C.dim; g.fillText(done ? 'The word was' : 'Same word for everyone. No peeking!', 48, 140);
    const S = 104, x0 = MID - (w.len * 114 - 10) / 2 + 100; for (let i = 0; i < w.len; i++) { const c = done ? w.answer[i] : w.known[i]; tile(g, c, c ? '2' : ' ', x0 + i * 114, 40, S); } if (!done) this.clock(g, v, now, 1800, 124, 100);
    const cw = Math.min(450, 1840 / cols), ch = rows === 1 ? 700 : 405, left = MID - (cw * cols) / 2;
    v.players.forEach((p, k) => {
      const r = v.runs![p.rid], row = Math.floor(k / cols), inRow = row ? n - cols : cols, x = left + (k % cols) * cw + (row ? ((cols - inRow) * cw) / 2 : 0) + 8, y = (rows === 1 ? 230 : 176) + row * (ch + 12), pw = cw - 16; panel(g, x, y, pw, ch);
      if (r.pies) { g.strokeStyle = '#59d68a'; g.lineWidth = 7; rr(g, x + 3, y + 3, pw - 6, ch - 6, 24); g.stroke(); } g.globalAlpha = p.online ? 1 : 0.5; badge(g, p.icon, colour(v, p), x + 52, y + 52, 34); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 32px ${TEXT}`; g.fillText(p.name, x + 98, y + 63, pw - 200);
      g.textAlign = 'right'; g.fillStyle = C.gold; g.font = `38px ${DISP}`; g.fillText(String(p.pies), x + pw - 22, y + 65); const top = y + 100, s = Math.min((ch - 170) / GOES - 6, (pw - 50) / w.len - 6, 92), gx = x + pw / 2 - (w.len * (s + 6) - 6) / 2;
      for (let q = 0; q < GOES; q++) for (let i = 0; i < w.len; i++) tile(g, '', r.marks[q] ? r.marks[q][i] : ' ', gx + i * (s + 6), top + q * (s + 6), s);
      g.textAlign = 'center'; g.font = `800 28px ${TEXT}`; g.fillStyle = r.pies ? '#8fe0ab' : C.dim; g.fillText(r.pies ? `Got it! +${r.pies}` : r.done ? 'Not this time' : r.marks.length ? `${GOES - r.marks.length} ${r.marks.length === GOES - 1 ? 'go' : 'goes'} left` : 'Thinking…', x + pw / 2, y + ch - 24); g.globalAlpha = 1;
    });
  }

  // ---------- the final ----------
  final(g: G2, v: View, now: number) {
    const show = v.phase.k === 'finalshow', t = 'at' in v.phase ? now - v.phase.at : 0, n = v.players.length, rh = Math.min(118, 740 / n), y0 = 200, X = 70, WW = 1780, told = show && t > 3200;
    g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `84px ${DISP}`; g.fillText('The final', X, 120); g.font = `800 32px ${TEXT}`; g.fillStyle = C.dim; g.fillText(show ? (told ? `The seven-letter word was ${v.finWords[3].toUpperCase()}` : 'And who took the risk?') : 'Three words each, then a secret choice', X + 4, 168);
    if (!show) this.clock(g, v, now, 1760, 140, 130); else if (!v.solo) { g.textAlign = 'right'; g.fillStyle = C.gold; g.font = `800 32px ${TEXT}`; g.fillText('Everything you win here goes to your side', X + WW, 150); }
    v.players.forEach((p, k) => {
      const f = v.final![p.rid], y = y0 + k * rh, h = rh - 10, m = y + h / 2; panel(g, X, y, WW, h); badge(g, p.icon, colour(v, p), X + 60, m, Math.min(42, h / 2 - 5)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 38px ${TEXT}`; g.fillText(p.name, X + 124, m + 13, 330);
      FIN_PIES.forEach((q, i) => { const x = X + 520 + i * 190, got = f.step > i, r = Math.min(38, h / 2 - 5); if (got) pie(g, x, m, r); else { g.strokeStyle = f.busy && f.step === i ? C.gold : 'rgba(255,246,230,.3)'; g.lineWidth = 5; g.setLineDash([10, 9]); g.beginPath(); g.arc(x, m, r - 3, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = f.busy && f.step === i ? C.gold : C.dim; g.textAlign = 'center'; g.font = `36px ${DISP}`; g.fillText(String(i + 4), x, m + 13); } g.textAlign = 'left'; g.font = `800 28px ${TEXT}`; g.fillStyle = got ? C.gold : C.dim; g.fillText(`+${q}`, x + 48, m + 10); });
      g.textAlign = 'right'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`;
      if (!show) g.fillText(f.busy ? `On word ${f.step + 1}` : 'Safe, or risking it?', X + WW - 30, m + 13, 480);
      else if (!told) g.fillText(f.step > 2 ? '…' : '', X + WW - 30, m + 13);
      else { const a = f.state === 'won' ? 'Risked it and doubled!' : f.state === 'lost' ? 'Risked it and lost the lot!' : f.state === 'stopped' ? 'Played it safe' : 'Out of time'; g.fillStyle = f.state === 'won' ? '#8fe0ab' : f.state === 'lost' ? '#ff9d85' : C.dim; g.fillText(a, X + WW - 170, m + 13, 470); g.fillStyle = C.gold; g.font = `50px ${DISP}`; g.fillText('+' + f.pies, X + WW - 30, m + 17); }
    });
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `160px ${DISP}`; g.fillText('Mince Words', 622, 186, 1130); g.font = `800 38px ${TEXT}`; g.fillStyle = C.snow; g.fillText('Crack the word. Nick the pies.', 622, 252, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1016, 1140); } }
    panel(g, P, 24, PW, 1000);
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `100px ${DISP}`; g.fillText(i.code, P + 318, 204, 320);
      g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 256, 316); g.font = `800 26px ${TEXT}`; g.fillText(`${v.players.length} of 8 players`, P + 322, 296);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 190); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    panel(g, x, 300, w, 660); g.fillStyle = c; rr(g, x + 12, 312, w - 24, 88, 18); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `50px ${DISP}`; g.fillText(head, x + w / 2, 374, w - 50); if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 500); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 420 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); badge(g, p.icon, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - (p.bot ? 268 : 160)); if (p.bot) { g.fillStyle = C.dim; g.font = `700 25px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, now: number, dt: number) {
    const l = v.players.slice().sort((a, b) => b.pies - a.pies), stars = l.filter(p => p.pies === l[0].pies).map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), t = now - ('at' in v.phase ? v.phase.at : 0);
    if (!this.bits.length) for (let i = 0; i < 26; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 120 + Math.random() * 180, r: Math.random() * 6, s: 18 + Math.random() * 24 });
    g.globalAlpha = 0.55; for (const b of this.bits) { b.y += b.v * dt; b.r += dt; if (b.y > H + 50) b.y = -50; g.save(); g.translate(b.x, b.y); g.rotate(b.r); pie(g, 0, 0, b.s); g.restore(); } g.globalAlpha = 1;
    g.textAlign = 'center'; const head = v.solo ? `${stars} ${l.filter(p => p.pies === l[0].pies).length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.fillStyle = v.solo || win.length > 1 ? C.gold : colour(v, { side: win[0].id } as PubPlayer); fit(g, head, 1500, 140, 60); g.fillText(head, MID, 170, 1700);
    g.fillStyle = C.snow; g.font = `800 40px ${TEXT}`; g.fillText(v.solo ? 'What a tray of pies' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Star baker: ${stars}!`, MID, 238, 1700);
    const w = 1240, x = MID - w / 2, rh = Math.min(92, 600 / l.length), most = Math.max(1, l[0].pies), f = ease(t / 1800); panel(g, x - 30, 270, w + 60, rh * l.length + 24);
    l.forEach((p, k) => { const m = 282 + rh * (k + 0.5); badge(g, p.icon, colour(v, p), x + 40, m, Math.min(36, rh / 2 - 4)); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 36px ${TEXT}`; g.fillText(p.name, x + 92, m + 12, 330); g.fillStyle = C.deep; rr(g, x + 440, m - 22, 620, 44, 14); g.fill(); const bw = (p.pies / most) * 620 * f; if (bw > 28) { g.fillStyle = colour(v, p); rr(g, x + 440, m - 22, bw, 44, 14); g.fill(); } g.fillStyle = C.snow; g.font = `44px ${DISP}`; g.fillText(String(Math.round(p.pies * f)), x + 1084, m + 15); pie(g, x + w - 30, m, 24); });
  }
}
function tally(m: string) { const n = m.split('2').length - 1, k = m.split('1').length - 1, N = ['', 'one', 'two', 'three', 'four', 'five', 'six']; return [n ? `${N[n]} in place` : '', k ? `${N[k]} to move` : ''].filter(Boolean).join(', '); }
function panel(g: G2, x: number, y: number, w: number, h: number) { g.fillStyle = C.panel; rr(g, x, y, w, h, Math.min(26, h / 2)); g.fill(); }
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; return s; }
