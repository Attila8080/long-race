// Stocking Fillers on the TV: the line on a big card above the mantelpiece, and everybody's stocking hanging under it. Draws only from the
// view everyone may see.
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { DAFTVOTE, ICONS, LAUGH, SLOTS, type PubAnswer, type PubPlayer, type View } from './engine';
import { colour } from './phone';
import { sounds, speak, tune } from './sound';
import { C, COLOURS, DISP, GOODIES, SCENE, SHELF, TEXT, backdrop, emoji, room, satsuma, stocking } from './scene';

const MID = 960, ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class StockingTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; bits: { x: number; y: number; v: number; s: number; e: string }[] = [];
  /** on a phone with no TV: the stockings, with the line above them */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (me.busy) return null; if (['intro', 'daftintro', 'finalintro', 'pairintro'].includes(k)) return [200, 210, 1520, 620];
    return [0, 30, W, 1040];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) { sounds(v, this.before, ''); speak(v, this.before); } this.before = v; }
    const ph = v.phase, now = i.now; if (ph.k !== 'over') this.bits = [];
    if (ph.k === 'lobby') { g.drawImage(room(), 0, 0); this.lobby(g, v, i); return; }
    const t = now - ph.at, r = v.round, big = !r || ['intro', 'daftintro', 'finalintro', 'pairintro', 'score', 'over', 'vote', 'votes'].includes(ph.k); g.drawImage(big ? room() : backdrop(), 0, 0);
    switch (ph.k) {
      case 'intro': this.title(g, 'Stockings up!', v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, v.solo ? 'Say what the big chair says, or say something that makes us laugh. Both pay.' : 'Match your own side to score. Match the other side, and you pinch it.', t); return;
      case 'daftintro': this.title(g, 'The daft round', 'Nothing to match here', `No right answers, and no names until you have voted. Every vote is worth ${DAFTVOTE} satsumas.`, t); return;
      case 'finalintro': this.title(g, 'The big board', 'Here comes the final', `What would most people say? The top three are worth ${SLOTS.join(', ').replace(/, (\d+)$/, ' and $1')}. Next door will help.`, t); return;
      case 'pairintro': this.title(g, 'Double up', 'The last line', 'Secretly pick one person. If you both say the same thing, you double what the big board gave you.', t); return;
      case 'score': this.standings(g, v, t, false); return;
      case 'over': this.over(g, v, t, i.dt); return;
      case 'choose': this.choose(g, v, now, t); return;
      case 'vote': case 'votes': this.vote(g, v, now, t); return;
    }
    this.play(g, v, now, t);
  }
  p(v: View, r: string) { return v.players.find(q => q.rid === r)!; }

  // ---------- pieces ----------
  title(g: G2, head: string, over: string, under: string, t: number) {
    const a = ease(t / 450); g.globalAlpha = a; panel(g, 210, 220, 1500, 600, C.green); g.textAlign = 'center'; g.fillStyle = '#ffd98c'; g.font = `800 44px ${TEXT}`; g.fillText(over, MID, 330, 1400);
    g.fillStyle = C.paper; const s = fit(g, head, 1360, 150, 70); g.fillText(head, MID, 350 + s + (1 - a) * 40); g.font = `800 42px ${TEXT}`; wrap(g, under, MID, 430 + s, 1240, 58, 4); g.globalAlpha = 1;
    [0, 1, 2, 3].forEach(k => { const x = [70, 1700, 20, 1760][k], y = [90, 110, 640, 660][k]; g.save(); g.translate(x + 80, y); g.rotate(Math.sin(t / 700 + k * 2) * (calm ? 0 : 0.07)); emoji(g, GOODIES[k * 2], 0, 10, 100); stocking(g, -80, 0, 0.95, COLOURS[k * 2 % 8], k); g.restore(); });
  }
  clock(g: G2, v: View, now: number, x: number, y: number, size = 84) { const left = Math.max(0, v.until - now) / 1000; g.textAlign = 'center'; g.fillStyle = left < 10 ? '#c62f22' : C.ink; g.font = `700 ${size}px ${DISP}`; g.fillText(String(Math.ceil(left)), x, y); }
  /** the strip along the top: what this is, and the score of each side */
  head(g: G2, v: View, left: string) {
    g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 36px ${TEXT}`; g.fillText(left, 60, 82, 700);
    v.sides.forEach((s, n) => { const x = 1150 + n * 300; g.fillStyle = colour(v, { side: s.id } as PubPlayer); rr(g, x, 36, 284, 62, 31); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 32px ${TEXT}`; g.fillText(s.name, x + 24, 78, 170); g.textAlign = 'right'; g.font = `700 42px ${DISP}`; g.fillText(String(s.score), x + 260, 82); });
  }
  /** the line, with its blank empty or filled in. Returns nothing; shrinks until it fits the box */
  line(g: G2, text: string, fill: string, x: number, y: number, w: number, h: number, max = 82, grow = 1) {
    const words = text.replace('_', '\u0001').split(' '); let s = max, rows: { t: string; w: number }[][] = [], blank = 0;
    for (; s >= 34; s -= 4) {
      g.font = `700 ${s}px ${DISP}`; blank = Math.min(w, Math.max(s * 3.2, fill ? g.measureText(fill).width + s * 0.5 : 0)); const sp = g.measureText(' ').width; rows = [[]]; let at = 0;
      for (const wd of words) { const i = wd.indexOf('\u0001'), ww = i < 0 ? g.measureText(wd).width : g.measureText(wd.replace('\u0001', '')).width + blank; if (at && at + sp + ww > w) { rows.push([]); at = 0; } rows[rows.length - 1].push({ t: wd, w: ww }); at += (at ? sp : 0) + ww; }
      if (rows.length * s * 1.3 <= h) break;
    }
    const sp = g.measureText(' ').width, lh = s * 1.3; let yy = y + (h - rows.length * lh) / 2 + s * 0.98; g.textAlign = 'left';
    for (const row of rows) {
      let xx = x + (w - row.reduce((n, q) => n + q.w + sp, -sp)) / 2;
      for (const q of row) {
        const i = q.t.indexOf('\u0001'); g.fillStyle = C.ink; if (i < 0) { g.fillText(q.t, xx, yy); xx += q.w + sp; continue; }
        const a = q.t.slice(0, i), b = q.t.slice(i + 1), aw = g.measureText(a).width; g.fillText(a, xx, yy);
        if (fill) { g.save(); g.translate(xx + aw + blank / 2, yy - s * 0.34); g.scale(grow, grow); g.fillStyle = '#ffe3b8'; rr(g, -blank / 2 + 3, -s * 0.62, blank - 6, s * 1.2, s * 0.24); g.fill(); g.fillStyle = '#c4500a'; g.textAlign = 'center'; g.fillText(fill, 0, s * 0.34, blank - s * 0.25); g.restore(); g.textAlign = 'left'; }
        else { g.strokeStyle = C.orange; g.lineWidth = 6; g.setLineDash([16, 12]); rr(g, xx + aw + 6, yy - s * 0.86, blank - 12, s * 1.06, s * 0.24); g.stroke(); g.setLineDash([]); }
        g.fillStyle = C.ink; g.fillText(b, xx + aw + blank, yy); xx += q.w + sp;
      }
      yy += lh;
    }
  }
  /** everyone's stockings in a row, with their answers coming out of the top */
  row(g: G2, v: View, list: PubAnswer[], now: number, t: number, fresh: string) {
    const n = list.length, sw = Math.min(330, 1880 / n), S = Math.min(1.36, sw / 178), x0 = MID - (sw * n) / 2;
    list.forEach((a, k) => {
      const p = this.p(v, a.rid), c = colour(v, p), cx = x0 + sw * (k + 0.5), x = cx - 92 * S, y = SHELF + 36, late = a.rid === fresh ? t / 420 : 9;
      if (a.done && !a.open) { const b = calm ? 0 : Math.sin(now / 420 + k * 1.7) * 4; emoji(g, GOODIES[(k * 3 + v.nth) % 8], x + 36 * S, y - 30 * S + b, 84 * S); emoji(g, GOODIES[(k * 3 + v.nth + 4) % 8], x + 78 * S, y - 22 * S - b, 66 * S); }
      g.globalAlpha = p.online ? 1 : 0.5; g.save(); g.translate(cx, y); g.rotate(a.rid === fresh && !calm ? Math.sin(t / 60) * 0.06 * Math.max(0, 1 - t / 700) : 0); stocking(g, -92 * S, 0, S, c, v.players.indexOf(p)); g.restore();
      g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 ${Math.round(26 * S)}px ${TEXT}`; g.fillText(p.name, x + 56 * S, y + 37 * S, 100 * S); g.globalAlpha = 1;
      if (a.open) {
        const cw = sw - 14, ch = 178, f = pop(late), yy = y + 78 * S - (1 - Math.min(1, f)) * 60, won = a.hit && !(v.phase.k === 'pairshow' && a.rid === fresh && t < 900); // the TV hasn't said yet
        g.save(); g.translate(cx, yy + ch / 2); g.scale(Math.max(0.02, f), Math.max(0.02, f)); g.rotate((k % 2 ? 1 : -1) * 0.018);
        g.fillStyle = 'rgba(0,0,0,.28)'; rr(g, -cw / 2 + 4, -ch / 2 + 7, cw, ch, 18); g.fill(); g.fillStyle = won ? C.win : a.t ? C.paper : '#c9c3ae'; rr(g, -cw / 2, -ch / 2, cw, ch, 18); g.fill();
        g.fillStyle = won ? '#fff' : C.ink; g.textAlign = 'center'; this.fitText(g, a.t || 'Empty!', cw - 22, ch - 24, 54); g.restore();
      }
      const q = this.p(v, a.rid); g.globalAlpha = q.online ? 1 : 0.5; badge(g, q, c, cx - sw * 0.27, 978, 25); g.globalAlpha = 1;
      const extra = a.laughs ? `😂 ${a.laughs}` : ''; g.textAlign = 'left'; g.fillStyle = C.paper; g.font = `800 32px ${TEXT}`;
      const got = v.phase.k === 'pairshow' && a.rid === fresh && t < 900 ? 0 : a.got; if (got || extra) { if (got) { satsuma(g, cx - 4, 978, 17); g.fillText(`+${got}`, cx + 20, 989); } if (extra) g.fillText(extra, cx + (got ? 76 : -20), 989, 90); } else if (!q.online) g.fillText('Away', cx - 20, 989, 90); else g.fillText(String(q.total), cx - 20, 989, 90);
    });
  }
  /** centred text, in as many lines as it needs, as big as fits */
  fitText(g: G2, t: string, w: number, h: number, max: number) {
    let s = max, rows: string[] = []; for (; s >= 18; s -= 2) { g.font = `700 ${s}px ${DISP}`; rows = []; let l = ''; for (const wd of t.split(' ')) { const n = l ? l + ' ' + wd : wd; if (l && g.measureText(n).width > w) { rows.push(l); l = wd; } else l = n; } rows.push(l); if (rows.length * s * 1.12 <= h && rows.every(q => g.measureText(q).width <= w)) break; }
    rows.forEach((q, i) => g.fillText(q, 0, (i - (rows.length - 1) / 2) * s * 1.12 + s * 0.35, w));
  }

  // ---------- the rounds ----------
  choose(g: G2, v: View, now: number, t: number) {
    const p = this.p(v, v.round!.by), a = ease(t / 400); this.head(g, v, `Line ${v.nth} of ${v.of}`); badge(g, p, colour(v, p), MID, 178, 66 * a); g.textAlign = 'center'; g.fillStyle = C.ink; const s = fit(g, `${p.name}, you're in the big chair`, 1700, 92, 50); g.fillText(`${p.name}, you're in the big chair`, MID, 300 + s * 0.4, 1700); g.font = `800 42px ${TEXT}`; g.fillText('Pick a stocking on your phone. No peeking.', MID, 418);
    [['#d8392c', 'Red', 640], ['#2f9a57', 'Green', 1280]].forEach(([c, n, x], k) => { g.save(); g.translate(+x, SHELF + 40); g.rotate(calm ? 0 : Math.sin(now / 480 + k * 2.4) * 0.05); emoji(g, GOODIES[(v.nth + k * 3) % 8], -26, -6, 130); stocking(g, -140, 0, 1.55, c as string, 3); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `700 42px ${DISP}`; g.fillText(n as string, -54, 58); g.restore(); });
  }
  play(g: G2, v: View, now: number, t: number) {
    const r = v.round!, ph = v.phase, k = ph.k, chair = r.kind === 'chair', by = chair ? this.p(v, r.by) : null, list = chair ? r.answers.filter(a => a.rid !== r.by) : r.answers, star = r.answers.find(a => a.rid === r.by), opened = r.answers.filter(a => a.open), fresh = k === 'show' || k === 'pairshow' ? (opened.length ? opened[opened.length - 1] : null) : null;
    this.head(g, v, chair ? `Line ${v.nth} of ${v.of}` : r.kind === 'daft' ? 'The daft round' : r.kind === 'board' ? 'The final: the big board' : 'The final: double up');
    if (k === 'boardshow') this.board(g, v, t);
    else if (k === 'pairshow') this.pair(g, v, fresh, t);
    else {
      panel(g, 50, 112, 1820, 350, C.paper); const fill = star && star.open ? star.t || '…' : ''; this.line(g, r.line, fill, 110, r.tips.length ? 126 : 130, by || k === 'write' ? 1500 : 1700, r.tips.length ? 220 : 314, r.line.length < 22 ? 130 : 82, fresh === star && star ? pop(t / 450) : 1);
      if (r.tips.length) { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 38px ${TEXT}`; g.fillText('Next door reckon:', 370, 412); g.fillStyle = '#c4500a'; g.font = `700 46px ${DISP}`; g.fillText(r.tips.join('    '), 1010, 414, 960); }
      if (by) { g.fillStyle = colour(v, by); rr(g, 1640, 262, 206, 176, 24); g.fill(); badge(g, by, colour(v, by), 1743, 306, 36); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 32px ${TEXT}`; g.fillText(by.name, 1743, 380, 190); g.font = `800 24px ${TEXT}`; g.fillText(k === 'write' ? (star && star.done ? 'Ready!' : 'Thinking…') : k === 'tally' && star && star.got + star.laughs ? `+${star.got + star.laughs * LAUGH}` : 'Big chair', 1743, 416, 190); }
      if (k === 'write') this.clock(g, v, now, 1743, by ? 226 : 310, by ? 96 : 130);
      if (k === 'laugh' || k === 'tally') { const best = Math.max(0, ...r.answers.map(a => a.laughs)), who = r.answers.filter(a => best && a.laughs === best).map(a => this.p(v, a.rid).name).join(' and '), n = r.answers.filter(a => a.hit).length, said = k === 'laugh' ? 'Who made you laugh? Give them a chuckle on your phone' : who ? `Biggest laugh: ${who}` : n ? `${n} ${n === 1 ? 'match' : 'matches'} for ${by!.name}` : 'Tough crowd'; g.fillStyle = C.orange; rr(g, 330, 408, 1260, 76, 38); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 42px ${TEXT}`; g.fillText(said, MID, 461, 1200); }
    }
    this.row(g, v, list, now, t, fresh && fresh !== star ? fresh.rid : '');
  }
  board(g: G2, v: View, t: number) {
    const r = v.round!, n = r.board.filter(b => b.t).length; panel(g, 50, 112, 1820, 140, C.paper); this.line(g, r.line, '', 110, 114, 1700, 136, 92);
    r.board.forEach((b, i) => { const x = 50 + [1, 0, 2][i] * 615, up = i === 3 - n && n > 0 ? pop(t / 450) : 1, y = i ? 280 : 266, h = i ? 172 : 196; g.save(); g.translate(x + 295, y + h / 2); g.scale(1, b.t ? Math.max(0.05, up) : 1); g.fillStyle = b.t ? C.orange : C.green; rr(g, -295, -h / 2, 590, h, 26); g.fill(); g.fillStyle = b.t ? C.ink : '#ffd98c'; g.textAlign = 'center'; if (b.t) this.fitText(g, b.t, 400, h - 40, 74); else { g.font = `700 84px ${DISP}`; g.fillText('?', 0, 30); } g.font = `700 44px ${DISP}`; satsuma(g, -250, 0, 24); g.textAlign = 'right'; g.fillText(String(b.n), 275, 15); g.restore(); });
  }
  pair(g: G2, v: View, a: PubAnswer | null, t: number) {
    const r = v.round!; panel(g, 50, 112, 1820, 350, C.paper); this.line(g, r.line, '', 80, 116, 800, 340, 92); g.textAlign = 'center'; const X = 1370;
    if (!a) { g.fillStyle = C.ink; g.font = `700 60px ${DISP}`; g.fillText('Who picked who?', X, 300); return; }
    const p = this.p(v, a.rid), q = a.pick ? this.p(v, a.pick) : null, told = t > 900, other = r.answers.find(x => x.rid === a.pick); g.fillStyle = C.ink;
    if (!q) { fit(g, `${p.name} ran out of time`, 880, 66, 36); g.fillText(`${p.name} ran out of time`, X, 300); return; }
    fit(g, `${p.name} picked ${q.name}`, 900, 64, 36); g.fillText(`${p.name} picked ${q.name}`, X, 192); g.font = `800 44px ${TEXT}`; g.fillText(`${a.t}  ${told ? (a.hit ? '=' : '≠') : '…'}  ${told ? (other && other.t) || 'nothing' : '?'}`, X, 280, 900);
    if (told) { g.fillStyle = a.hit ? C.win : C.dim; fit(g, a.hit ? `Same! Doubled: +${a.got}` : 'Not the same', 880, 80, 40); g.fillText(a.hit ? `Same! Doubled: +${a.got}` : 'Not the same', X, 398); }
  }
  vote(g: G2, v: View, now: number, t: number) {
    const r = v.round!, done = v.phase.k === 'votes', n = r.groups.length, cols = n > 3 ? 2 : 1, rows = Math.ceil(n / cols), top = 330, h = Math.min(190, 690 / rows), w = cols === 2 ? 890 : 1300, x0 = MID - (cols * (w + 20) - 20) / 2, most = Math.max(1, ...r.groups.map(q => q.votes));
    panel(g, 50, 40, 1820, 210, C.paper); this.line(g, r.line, '', 90, 44, done ? 1740 : 1480, 202, 64); if (!done) this.clock(g, v, now, 1740, 180, 110);
    g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `800 42px ${TEXT}`; g.fillText(done ? (r.groups.some(q => q.votes) ? 'So who wrote what?' : n ? 'Not a single vote!' : 'Nobody wrote a thing!') : `Vote for the funniest on your phone. ${r.voted.length} of ${v.players.length} in`, MID, 304);
    r.groups.forEach((q, i) => {
      const x = x0 + (i % cols) * (w + 20), y = top + Math.floor(i / cols) * h, f = pop((t - i * 160) / 380), best = done && q.votes === most; if (f <= 0) return; g.save(); g.translate(x + w / 2, y + (h - 16) / 2); g.scale(f, f); g.fillStyle = best ? C.orange : C.paper; rr(g, -w / 2, -(h - 16) / 2, w, h - 16, 24); g.fill(); g.strokeStyle = COLOURS[i % 8]; g.lineWidth = 8; g.stroke();
      g.fillStyle = C.ink; g.textAlign = 'center'; if (!done) this.fitText(g, q.t, w - 60, h - 50, 60);
      else { g.save(); g.translate(q.votes ? -90 : 0, -h * 0.13); this.fitText(g, q.t, w - (q.votes ? 260 : 60), h * 0.5, 50); g.restore(); g.textAlign = 'center'; g.font = `800 32px ${TEXT}`; g.fillText(q.who.map(z => this.p(v, z).name).join(' and '), q.votes ? -90 : 0, h * 0.32, w - 240); if (q.votes) { satsuma(g, w / 2 - 155, 2, 30); g.textAlign = 'left'; g.font = `700 56px ${DISP}`; g.fillText('+' + q.votes * DAFTVOTE, w / 2 - 118, 20, 105); } } g.restore();
    });
  }

  // ---------- scores ----------
  standings(g: G2, v: View, t: number, end: boolean) {
    const l = v.players.slice().sort((a, b) => b.total - a.total), rh = Math.min(92, (end ? 610 : 700) / l.length), w = 1400, x = MID - w / 2, y0 = end ? 318 : 300, f = ease(t / 1500), most = Math.max(1, l[0].total);
    if (!end) { const [a, b] = v.sides, gap = a ? Math.abs(a.score - b.score) : l[0].total - (l[1] ? l[1].total : 0), lead = a ? (a.score > b.score ? a.name : b.name) : l[0].name, s = !gap ? 'Neck and neck' : `${lead} ${a ? 'lead' : 'leads'} by ${gap}`; g.textAlign = 'center'; g.fillStyle = C.ink; fit(g, s, 1500, 110, 60); g.fillText(s, MID, 180); g.font = `800 38px ${TEXT}`; g.fillText(a ? `${a.name} ${a.score}, ${b.name} ${b.score}. Each side's score is its players' average.` : 'Satsumas so far', MID, 244, 1700); }
    panel(g, x - 40, y0 - 14, w + 80, rh * l.length + 28, C.green);
    l.forEach((p, k) => { const m = y0 + rh * (k + 0.5), c = colour(v, p); badge(g, p, c, x + 34, m, Math.min(36, rh / 2 - 4)); g.textAlign = 'left'; g.fillStyle = C.paper; g.font = `800 38px ${TEXT}`; g.fillText(p.name, x + 90, m + 13, 330); g.fillStyle = C.deep; rr(g, x + 440, m - 22, 580, 44, 22); g.fill(); const bw = (p.total / most) * 580 * f; if (bw > 44) { g.fillStyle = c; rr(g, x + 440, m - 22, bw, 44, 22); g.fill(); } g.fillStyle = C.paper; g.font = `700 46px ${DISP}`; g.textAlign = 'right'; g.fillText(String(Math.round(p.total * f)), x + 1140, m + 16); satsuma(g, x + 1180, m, 22); g.textAlign = 'left'; g.font = `800 32px ${TEXT}`; if (p.laughs) g.fillText(`😂 ${p.laughs}`, x + 1250, m + 12, 150); });
  }
  over(g: G2, v: View, t: number, dt: number) {
    if (!this.bits.length) for (let i = 0; i < 28; i++) this.bits.push({ x: Math.random() * W, y: -Math.random() * H, v: 130 + Math.random() * 200, s: 26 + Math.random() * 26, e: i % 3 ? '' : GOODIES[i % 8] });
    for (const b of this.bits) { if (!calm) { b.y += b.v * dt; if (b.y > H + 60) b.y = -60; } if (b.e) emoji(g, b.e, b.x, b.y, b.s * 2.2); else satsuma(g, b.x, b.y, b.s); }
    const l = v.players.slice().sort((a, b) => b.total - a.total), stars = l.filter(p => p.total === l[0].total), names = stars.map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), fun = Math.max(...l.map(p => p.laughs)), clown = l.filter(p => fun && p.laughs === fun).map(p => p.name).join(' and ');
    const head = v.solo ? `${names} ${stars.length > 1 ? 'win' : 'wins'}!` : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; panel(g, 220, 40, 1480, 236, C.paper); g.textAlign = 'center'; g.fillStyle = '#c4500a'; fit(g, head, 1380, 118, 54); g.fillText(head, MID, 160); g.fillStyle = C.ink; g.font = `800 38px ${TEXT}`; g.fillText([v.solo ? '' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. Top player: ${names}`, clown ? `Biggest clown: ${clown}` : ''].filter(Boolean).join('. '), MID, 234, 1400);
    this.standings(g, v, t, true);
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, PW = 658, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = '#c4500a'; g.font = `700 140px ${DISP}`; g.fillText('Stocking Fillers', 622, 196, 1130); g.font = `800 40px ${TEXT}`; g.fillStyle = C.ink; g.fillText('Fill in the blank. The dafter the better.', 622, 262, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.orange, v.players, 48, 1148, 2);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, colour(v, { side: s.id } as PubPlayer), v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `800 32px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1020, 1140); } }
    panel(g, P, 24, PW, 1000, C.green);
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 240, 240); g.textAlign = 'left'; g.fillStyle = '#d9e5cf'; g.font = `800 28px ${TEXT}`; g.fillText('Scan to join, or type', P + 302, 92); g.fillStyle = '#ffd98c'; g.font = `700 98px ${DISP}`; g.fillText(i.code, P + 298, 196, 330);
      g.fillStyle = '#d9e5cf'; g.font = `800 22px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 302, 246, 330); g.fillText(`${v.players.length} of 8 players`, P + 302, 284);
    } else { g.textAlign = 'center'; g.fillStyle = '#d9e5cf'; g.font = `800 32px ${TEXT}`; g.fillText('Opening a room…', P + PW / 2, 180); }
  }
  list(g: G2, v: View, head: string, c: string, l: PubPlayer[], x: number, w: number, cols: number) {
    panel(g, x, 306, w, 660, C.paper); g.fillStyle = c; rr(g, x + 14, 320, w - 28, 86, 22); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `700 48px ${DISP}`; g.fillText(head, x + w / 2, 380, w - 60); if (!l.length) { g.fillStyle = C.dim; g.font = `800 34px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 520); }
    const rows = Math.ceil(8 / cols), rh = Math.min(108, 540 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 30 + Math.floor(k / rows) * (w / cols), y = 420 + (k % rows) * rh, R = Math.min(40, rh / 2 - 5); badge(g, p, colour(v, p), px + R, y + rh / 2, R); g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 36px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 12, w / cols - 250); if (p.bot) { g.fillStyle = C.dim; g.font = `800 24px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 52, y + rh / 2 + 9); } });
  }
}
function panel(g: G2, x: number, y: number, w: number, h: number, c: string) { g.fillStyle = 'rgba(70,40,10,.22)'; rr(g, x + 4, y + 9, w, h, 34); g.fill(); g.fillStyle = c; rr(g, x, y, w, h, 34); g.fill(); g.strokeStyle = c === C.paper ? '#d8bd86' : 'rgba(255,250,240,.35)'; g.lineWidth = 4; g.setLineDash([15, 11]); rr(g, x + 13, y + 13, w - 26, h - 26, 24); g.stroke(); g.setLineDash([]); }
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `700 ${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `700 ${s}px ${DISP}`; return s; }
function badge(g: G2, p: PubPlayer, c: string, x: number, y: number, r: number) { if (r < 4) return; g.fillStyle = C.paper; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = `${r * 1.15}px sans-serif`; g.textAlign = 'center'; g.fillText(ICONS[p.icon], x, y + r * 0.41); }
