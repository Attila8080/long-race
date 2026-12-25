// Top of the Tree on the TV: the tree with its ten answers on the left, the climber and the scores on the right.
// Draws only from the view everyone may see. A verdict is in the view as soon as the light sets off, so nothing here may show it
// (the answer, the count, a slip) before the light arrives: see landed().
import { rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { Fx } from '../champions/fx';
import { FINAL, ICONS, LADDER, SAFE, STANDING, T, land, type PubPlayer, type View } from './engine';
import { colour, SOLO } from './phone';
import { sounds, tick, tune } from './sound';
import { SCENE, BULBS, backdrop, ball, fir, hat, star } from './scene';

const C = { ink: '#0a1a3a', panel: 'rgba(16,36,72,.94)', slot: '#1d3c6c', deep: '#081633', gold: '#ffd15c', snow: '#f7fbff', dim: '#b4c9e8', red: '#ff5a4d', green: '#1f6b4a' };
const DISP = "'Chango', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
const CX = 232, TOP = 196, ROW = 85, BX = 470, BW = 800, PX = 1296, PW = 600, PM = PX + PW / 2;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const cap = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);
const spot = (i: number): [number, number] => [CX + (i ? (i % 2 ? 1 : -1) * (6 + i * 13) : 0), TOP + ROW * i + 42];
const WIDE = ['lobby', 'intro', 'round', 'vote', 'choose', 'picked', 'guess', 'finalintro', 'over'];

export class TreeTv implements TvGame<View> {
  start = SCENE; music = tune; before: View | null = null; fx = new Fx(); tree: HTMLCanvasElement | null = null; ticked = 0;
  /** on a phone with no TV: the tree and its answers. The question and the climber are on the phone */
  frame(v: View, me: Watcher): Rect | null {
    const k = v.phase.k; if (me.busy && ['vote', 'guess', 'choose', 'said'].includes(k)) return null;
    return k === 'over' ? [0, 0, W, H] : WIDE.includes(k) ? [60, 200, 1800, 800] : [120, TOP - 16, 1160, ROW * 10 + 32];
  }
  draw(g: G2, v: View, i: TvInfo) {
    if (this.before !== v) { if (this.before) sounds(v, this.before, ''); this.before = v; }
    const ph = v.phase, now = i.now, t = 'at' in ph ? now - ph.at : 0; g.drawImage(backdrop(WIDE.includes(ph.k) ? 'wide' : 'board'), 0, 0, W, H);
    if (WIDE.includes(ph.k)) this.fx.snow(g, now, i.dt);
    if (['climb', 'turn', 'ask', 'boss', 'poach'].includes(ph.k)) { const left = Math.ceil((v.until - now) / 1000); if (left > 0 && left <= 5 && left !== this.ticked) tick(left); this.ticked = left; }
    switch (ph.k) {
      case 'lobby': this.lobby(g, v, i); break;
      case 'over': this.over(g, v, now); break;
      case 'intro': this.title(g, 'Top of the Tree', v.solo ? 'Everyone for themselves' : `${v.sides[0].name} v ${v.sides[1].name}`, 'Ten answers on every tree. Get five and you score. Slip twice and you lose the lot.', t); break;
      case 'round': case 'vote': case 'choose': case 'picked': case 'guess': case 'finalintro': this.between(g, v, now, t); break;
      default: this.board(g, v, now); this.side(g, v, now); this.moments(g, v, t);
    }
    this.fx.draw(g, now, i.dt);
  }

  // ---------- between lists ----------
  title(g: G2, big: string, over: string, under: string, t: number, y = 470) {
    const a = ease(t / 500); g.textAlign = 'center'; g.globalAlpha = a; g.fillStyle = C.gold; g.font = `800 48px ${TEXT}`; g.fillText(over, 960, y - 150, 1600);
    g.fillStyle = C.snow; const s = fit(g, big, 1560, 124, 64); wrap(g, big, 960, y + (1 - a) * 40, 1560, s * 1.1, 2); g.font = `800 40px ${TEXT}`; wrap(g, under, 960, y + 150, 1500, 54, 2); g.globalAlpha = 1;
  }
  between(g: G2, v: View, now: number, t: number) {
    const r = v.round!, ph = v.phase, team = v.sides.find(s => s.id === r.side), who = v.players.find(p => p.rid === r.by), over = `Climb ${r.n + 1} of ${r.of}`;
    if (ph.k === 'round') this.title(g, v.solo ? `${who!.name} climbs next` : `${team!.name} climb next`, over, who ? `${who.name} can choose from two lists` : 'Your side picks a climber in secret', t);
    if (ph.k === 'vote') { this.title(g, r.cat, `${team!.name}: who should climb?`, 'Vote on your phone', 9e9); this.waiting(g, v, v.players.filter(p => p.side === r.side), now); }
    if (ph.k === 'choose') { this.title(g, `${who!.name} is choosing`, over, '', 9e9, 400); r.cats.forEach((c, i) => { const x = 250 + i * 740; g.fillStyle = i ? C.green : '#7a2430'; rr(g, x, 520, 680, 200, 30); g.fill(); g.fillStyle = C.snow; g.font = `800 46px ${TEXT}`; g.textAlign = 'center'; const two = g.measureText(c).width > 620; wrap(g, c, x + 340, two ? 608 : 636, 620, 58, 2); }); this.clock(g, v, now, 960, 880, 74); }
    if (ph.k === 'picked' || ph.k === 'guess') {
      const a = ph.k === 'picked' ? ease(t / 600) : 1, y = 330; this.head(g, v, who!, 960, y + (1 - a) * 500, 150, now); g.textAlign = 'center'; g.globalAlpha = a; g.fillStyle = C.snow; fit(g, who!.name, 1100, 92, 48); g.fillText(who!.name, 960, 590, 1100); g.fillStyle = C.gold; g.font = `800 54px ${TEXT}`; g.fillText(r.cat, 960, 670, 1500); g.globalAlpha = 1;
      if (ph.k === 'guess') { g.fillStyle = C.snow; g.font = `800 42px ${TEXT}`; g.fillText(`How many will ${who!.name} get? Predict in secret on your phone.`, 960, 758, 1600); this.waiting(g, v, v.players.filter(p => p.rid !== r.by), now); }
    }
    if (ph.k === 'finalintro') { this.title(g, r.cat, 'The final', `One list, everyone in turn, ${FINAL} points an answer. Miss and you're out. Reach five in a climb and you get a spare life.`, t, 420); this.row(g, v, v.players, 830, 58, now, p => (p.lives > 1 ? '2 lives' : '1 life')); }
  }
  waiting(g: G2, v: View, l: PubPlayer[], now: number) { this.row(g, v, l, 880, 50, now, p => (v.round!.done.includes(p.rid) ? '✓' : p.online ? '…' : 'Away')); this.clock(g, v, now, 960, 1040, 56); }
  row(g: G2, v: View, l: PubPlayer[], y: number, r: number, now: number, tag: (p: PubPlayer) => string) {
    l.forEach((p, i) => { const x = 960 + (i - (l.length - 1) / 2) * Math.min(220, 1700 / l.length), t = tag(p); this.head(g, v, p, x, y, r, now); g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 25px ${TEXT}`; g.fillText(p.name, x, y + r + 32, 200); if (t === '✓') { g.fillStyle = C.gold; g.beginPath(); g.arc(x + r * 0.8, y - r * 0.6, 21, 0, 7); g.fill(); g.fillStyle = C.ink; g.font = `800 28px ${TEXT}`; g.fillText('✓', x + r * 0.8, y - r * 0.6 + 10); } else if (t.length > 1) { g.fillStyle = C.gold; g.font = `800 24px ${TEXT}`; g.fillText(t, x, y + r + 62, 200); } });
  }
  head(g: G2, v: View, p: PubPlayer, x: number, y: number, r: number, now: number, bob = true) {
    const dy = bob ? Math.sin(now / 420 + x) * r * 0.04 : 0; g.globalAlpha *= p.online ? 1 : 0.45; g.fillStyle = C.snow; g.beginPath(); g.arc(x, y + dy, r, 0, 7); g.fill(); g.fillStyle = colour(v, p); g.beginPath(); g.arc(x, y + dy, r * 0.92, 0, 7); g.fill(); emoji(g, ICONS[p.icon], x, y + dy, r * 1.15); if (r > 45) hat(g, x, y + dy, r * 0.95); g.globalAlpha = 1;
  }

  // ---------- the tree and its ten answers ----------
  board(g: G2, v: View, now: number) {
    const r = v.round!, ph = v.phase, t = 'at' in ph ? now - ph.at : 0, judging = 'hit' in ph, hit = 'hit' in ph ? ph.hit : -9, at = judging ? land(hit) : 0;
    g.fillStyle = C.snow; rr(g, 24, 24, 1246, 146, 26); g.fill(); g.textAlign = 'center'; g.fillStyle = C.ink; g.font = `800 46px ${TEXT}`; const two = g.measureText(r.q).width > 1190; if (two) g.font = `800 40px ${TEXT}`; wrap(g, r.q, 647, two ? 72 : 90, 1190, 46, 2);
    g.fillStyle = '#3f5f92'; g.font = `700 23px ${TEXT}`; g.fillText(r.src, 647, two ? 154 : 140, 1190);
    if (!this.tree) { this.tree = document.createElement('canvas'); this.tree.width = 440; this.tree.height = 900; fir(this.tree.getContext('2d')!, 220, 34, 850, 420, 5); }
    g.drawImage(this.tree, CX - 220, TOP - 12);
    // where the running light is: a branch for every step, past the star if the answer isn't there
    const pos = judging && t < at ? 9 - Math.floor(t / T.step) : -9, dead = ph.k === 'thrown';
    for (let i = 9; i >= 0; i--) {
      const s = r.slots[i], [x, y] = spot(i), by = s ? v.players.find(p => p.rid === s.by) : undefined; let turn = s ? 1 : 0;
      if (s && judging && hit === i) turn = ease((t - at) / 350);
      if (s && ph.k === 'poached' && ph.list.some(z => z.hit === i)) turn = ease((t - 900) / 350);
      if (s && (ph.k === 'reveal' || ph.k === 'finalshow') && ph.list.includes(i)) turn = ease((t - ph.list.indexOf(i) * T.reveal) / 350);
      const on = turn > 0.5, got = on && !!by, run = pos === i, lit = got || run, c = run ? '#fff2c0' : got ? BULBS[i] : '';
      g.strokeStyle = lit ? 'rgba(255,221,140,.9)' : 'rgba(180,201,232,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(BX, y); g.stroke();
      if (lit) { const q = g.createRadialGradient(x, y, 4, x, y, run ? 110 : 74); q.addColorStop(0, run ? 'rgba(255,240,180,.95)' : BULBS[i]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = run ? 0.95 : 0.55 + 0.15 * Math.sin(now / 500 + i); g.fillStyle = q; g.fillRect(x - 110, y - 110, 220, 220); g.globalAlpha = 1; }
      if (i) ball(g, x, y, 25, c); else { star(g, x, y - 4, 46, lit ? '#ffe08a' : '#5a6f96'); star(g, x, y - 4, 27, lit ? '#fff6d8' : '#7488ad'); }
      const h = 74, k = Math.abs(turn * 2 - 1), hh = Math.max(4, h * k), yy = y - hh / 2; g.fillStyle = run ? '#4f78b5' : !on ? C.slot : s!.lost ? '#5b2a35' : got ? (i ? C.snow : C.gold) : '#48618d'; rr(g, BX, yy, BW, hh, Math.min(18, hh / 2)); g.fill(); if (k < 0.55) continue;
      g.fillStyle = on ? (got ? C.ink : C.deep) : C.deep; rr(g, BX + 10, y - 27, 62, 54, 12); g.fill(); g.fillStyle = on ? C.gold : C.dim; g.textAlign = 'center'; g.font = `30px ${DISP}`; g.fillText(String(i + 1), BX + 41, y + 11);
      if (!on) continue; const dark = got; g.fillStyle = dark ? C.ink : C.snow; g.textAlign = 'right'; g.font = `800 27px ${TEXT}`; const fw = Math.min(230, g.measureText(s!.f).width); g.fillText(s!.f, BX + BW - 20 - (by ? 58 : 0), y + 10, 230);
      g.textAlign = 'left'; const tw = BW - 130 - fw - (by ? 58 : 0); fit(g, s!.t, tw, 38, 22, TEXT, '800 '); g.fillText(s!.t, BX + 90, y + 13, tw); if (s!.lost) { g.strokeStyle = C.snow; g.lineWidth = 4; g.beginPath(); g.moveTo(BX + 88, y + 1); g.lineTo(BX + 92 + Math.min(tw, g.measureText(s!.t).width), y + 1); g.stroke(); }
      if (by) this.head(g, v, by, BX + BW - 40, y, 27, now, false);
    }
    // sparks where the light lands, and a tumble of snow when it doesn't
    if (judging && t >= at) this.fx.once('land' + ('at' in ph ? ph.at : 0), () => { if (hit >= 0 && !dead) { const [x, y] = spot(hit); this.fx.burst(x, y, hit ? 26 : 70, hit ? 0.7 : 1.3); if (!r.final && r.right === SAFE) this.fx.burst(PM, 330, 60); } });
  }
  /** has the light arrived yet? Until then the count and the lives are shown as they were */
  landed(v: View, now: number) { const p = v.phase; return !('hit' in p) || now - p.at >= land(p.hit); }

  // ---------- the right-hand side ----------
  side(g: G2, v: View, now: number) {
    const r = v.round!, ph = v.phase, t = 'at' in ph ? now - ph.at : 0, there = this.landed(v, now); let y = 24;
    if (v.sides.length) { v.sides.forEach((s, i) => { const x = PX + i * 304; g.fillStyle = SOLO[i]; rr(g, x, y, 296, 116, 24); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 28px ${TEXT}`; g.fillText(s.name, x + 148, y + 36, 270); g.font = `56px ${DISP}`; g.fillText(String(s.score), x + 148, y + 98); }); y += 128; }
    const listH = Math.ceil(v.players.length / 2) * 66 + 16, listY = H - 66 - listH, storyH = 218, storyY = listY - 12 - storyH;
    // the climber, or whoever's turn it is in the final
    const id = r.final ? ('by' in ph ? ph.by : '') : r.by, p = v.players.find(q => q.rid === id); g.fillStyle = C.panel; rr(g, PX, y, PW, storyY - 12 - y, 26); g.fill(); const mid = (y + storyY - 12) / 2;
    if (p) {
      const count = r.right - (!r.final && ph.k === 'judge' && ph.hit >= 0 && !there ? 1 : 0), R = Math.min(78, (storyY - y) * 0.2); this.head(g, v, p, PX + 28 + R, mid - 40, R, now); g.textAlign = 'left'; g.fillStyle = C.snow; const tx = PX + 56 + R * 2, tw = PW - 80 - R * 2; fit(g, p.name, tw, 46, 26); g.fillText(p.name, tx, mid - 62, tw);
      if (r.final) { g.fillStyle = C.gold; g.font = `800 34px ${TEXT}`; g.fillText(p.lives > 1 ? 'Two lives' : p.lives === 1 ? 'Last life' : 'Out', tx, mid - 12); g.fillStyle = C.dim; g.font = `800 28px ${TEXT}`; g.fillText(`${r.right - ('hit' in ph && ph.hit >= 0 && !there ? 1 : 0)} of 10 found`, tx, mid + 30); }
      else {
        const spare = r.spare && !(ph.k === 'judge' && ph.hit < 0 && there), out = r.end === 'fall' || (ph.k === 'judge' && ph.fatal && there);
        g.fillStyle = C.gold; g.font = `62px ${DISP}`; g.fillText(String(count), tx, mid + 14); const nw = g.measureText(String(count)).width; g.font = `800 30px ${TEXT}`; g.fillStyle = C.snow; g.fillText(out ? 'Fell! Worth nothing' : LADDER[count] ? `right, worth ${LADDER[count]}` : 'right', tx + nw + 14, mid - 8, tw - nw); g.fillStyle = out || !spare ? '#ff9d85' : C.dim; g.font = `800 25px ${TEXT}`; g.fillText(out ? '' : spare ? 'One slip forgiven' : 'No slips left', tx + nw + 14, mid + 24, tw - nw);
        // the ladder: what each step from five is worth
        const lw = (PW - 40) / 6; for (let n = SAFE; n <= 10; n++) { const x = PX + 20 + (n - SAFE) * lw, on = count >= n && !out, ly = mid + 62; g.fillStyle = on ? C.gold : C.deep; rr(g, x + 4, ly, lw - 8, 66, 12); g.fill(); g.textAlign = 'center'; g.fillStyle = on ? C.ink : C.dim; g.font = `800 20px ${TEXT}`; g.fillText(`${n} right`, x + lw / 2, ly + 23, lw - 14); g.font = `28px ${DISP}`; g.fillText(String(LADDER[n]), x + lw / 2, ly + 55); }
      }
    } else if (r.final) { g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `60px ${DISP}`; g.fillText('The final', PM, mid + 20); }
    g.fillStyle = C.panel; rr(g, PX, storyY, PW, storyH, 26); g.fill(); this.story(g, v, now, t, storyY, there);
    // everybody
    g.fillStyle = C.panel; rr(g, PX, listY, PW, listH, 26); g.fill();
    v.players.forEach((q, i) => { const x = PX + 14 + (i % 2) * 290, yy = listY + 8 + Math.floor(i / 2) * 66 + 33, act = q.rid === id; if (act) { g.fillStyle = 'rgba(255,209,92,.22)'; rr(g, x - 4, yy - 31, 284, 62, 16); g.fill(); } g.globalAlpha = r.final && q.out ? 0.4 : 1; this.head(g, v, q, x + 30, yy, 26, now, false); g.globalAlpha = r.final && q.out ? 0.5 : 1; g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 26px ${TEXT}`; g.fillText(q.name, x + 66, yy + 9, 130);
      g.textAlign = 'right'; const done = ph.k === 'poach' && q.side !== r.side; g.fillStyle = C.gold; g.font = done ? `800 30px ${TEXT}` : `26px ${DISP}`; g.fillText(done ? (r.done.includes(q.rid) ? '✓' : '…') : !q.online ? 'Away' : r.final && q.out ? 'Out' : String(q.pts), x + 272, yy + 10, 80); g.globalAlpha = 1; });
  }
  /** what is happening, in a line or two */
  story(g: G2, v: View, now: number, t: number, y: number, there: boolean) {
    const ph = v.phase, r = v.round!, nm = (id: string) => (v.players.find(p => p.rid === id) || { name: '' }).name, slot = 'hit' in ph && ph.hit >= 0 ? r.slots[ph.hit] : null; let head = '', sub = '', timer = false, warm = false;
    switch (ph.k) {
      case 'climb': timer = true; head = r.right ? `${nm(ph.by)}, what else?` : `${nm(ph.by)}, start climbing`; sub = r.clue || (r.right >= SAFE ? 'Climb on, or stop and keep it?' : `${SAFE - r.right} more to score`); break;
      case 'turn': timer = true; head = `${nm(ph.by)}, your turn`; sub = 'Miss and you lose a life'; break;
      case 'ask': timer = true; head = `Asking ${nm(ph.who)}…`; sub = 'Will the climber trust the answer?'; break;
      case 'said': head = `“${cap(ph.text)}”`; sub = ph.risk ? 'Teammates: overrule it, or let it stand?' : ''; timer = ph.risk; break;
      case 'boss': timer = true; head = 'Overruled!'; sub = `${nm(ph.who)} has a better idea than “${cap(ph.text)}”`; warm = true; break;
      case 'thrown': head = `“${cap(ph.text)}”`; sub = !there ? `Was ${nm(ph.by)} right all along?` : slot ? `It was right! And now it's lost.` : `Good call, ${nm(ph.who)}. It wasn't there.`; warm = there && !!slot; break;
      case 'judge': case 'tried': head = ph.text ? `“${cap(ph.text)}”` : 'Out of time'; sub = !there ? '' : slot ? (ph.hit ? `Number ${ph.hit + 1}!` : 'The star! Number one!') : ph.k === 'tried' ? (ph.fatal ? `${nm(ph.by)} is out` : 'Not there. One life left') : ph.fatal ? 'Not there. Down you go!' : 'Not there. That was your one slip'; warm = there && !slot; break;
      case 'ended': head = r.end === 'fall' ? `${nm(r.by)} fell from ${r.right}` : r.end === 'full' ? 'The whole tree!' : `${nm(r.by)} stops at ${r.right}`; sub = r.won ? `${r.won} points${v.solo ? '' : ` for ${v.sides.find(s => s.id === r.side)!.name}`}` : 'No points this time'; warm = !r.won; break;
      case 'poach': timer = true; head = 'Poaching time'; sub = v.solo ? 'Everyone else: name one that was missed' : `${v.sides.find(s => s.id !== r.side)!.name}: name one that was missed`; break;
      case 'poached': { const w = ph.list.filter(x => x.hit >= 0); head = t < 900 ? 'And the poachers say…' : w.length ? `Poached by ${w.map(x => nm(x.rid)).join(', ')}` : ph.list.length ? 'Nothing poached' : 'Nobody had a go'; sub = t < 900 ? '' : ph.list.filter(x => x.hit < 0).map(x => `“${cap(x.text)}”`).slice(0, 3).join(', ') + (ph.list.some(x => x.hit < 0) ? ' not there' : ''); break; }
      case 'reveal': head = 'The ones nobody got'; break;
      case 'score': { const s = Object.keys(r.guesses).filter(k => r.guesses[k] === r.right); head = s.length ? `${s.map(nm).join(', ')} predicted ${r.right}. Spot on!` : `Nobody predicted ${r.right}`; sub = r.n + 1 < r.of ? 'Next climb coming up' : 'The final is next'; break; }
      case 'finalshow': head = r.kept.length ? `Still standing: ${r.kept.map(nm).join(', ')}` : 'Nobody left standing'; sub = r.kept.length ? `${STANDING} points each` : ''; break;
    }
    const w = PW - (timer ? 170 : 50), x = PX + 26; g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 42px ${TEXT}`; let two = g.measureText(head).width > w; if (two) g.font = `800 34px ${TEXT}`; const lines = wrap(g, head, x, y + (two ? 58 : 82), w, 40, 2);
    g.fillStyle = warm ? '#ff9d85' : C.gold; g.font = `800 29px ${TEXT}`; if (sub) wrap(g, sub, x, y + (two ? 58 : 82) + lines * 40 + 14, w, 34, 2);
    if (timer) this.clock(g, v, now, PX + PW - 78, y + 128, 62);
  }
  clock(g: G2, v: View, now: number, x: number, y: number, s: number) { const left = Math.max(0, v.until - now) / 1000; if (left > 99) return; g.textAlign = 'center'; g.fillStyle = left < 6 ? '#ff9d85' : C.gold; g.font = `${s}px ${DISP}`; g.fillText(String(Math.ceil(left)), x, y); }
  /** the big moments: an overrule, a fall, all ten */
  moments(g: G2, v: View, t: number) {
    const ph = v.phase, r = v.round!, big = (a: string, c: string, k: number) => { const z = 1.25 - 0.25 * ease(k / 250); g.save(); g.translate(870, 560); g.rotate(-0.06); g.scale(z, z); g.font = `130px ${DISP}`; const w = g.measureText(a).width + 90; g.fillStyle = c; rr(g, -w / 2, -110, w, 190, 40); g.fill(); g.fillStyle = C.snow; g.textAlign = 'center'; g.fillText(a, 0, 34); g.restore(); };
    if (ph.k === 'boss' && t < 1500) big('Overruled!', '#e8321f', t);
    if (ph.k === 'ended') { if (r.end === 'fall' && t < 2200) big('Timber!', '#e8321f', t); else if (r.end !== 'fall') this.fx.once('end' + ph.at, () => { this.fx.burst(640, 520, 90, 1.4); this.fx.fly(ph.at + 300, r.end === 'full'); }); }
  }

  // ---------- before and after ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const P = 1238, w = 658, mid = P + w / 2, m = v.settings.teams; g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `96px ${DISP}`; g.fillText('Top of the Tree', 622, 166, 1130); g.font = `800 38px ${TEXT}`; g.fillStyle = C.snow; g.fillText('Ten answers. One star. How high dare you climb?', 622, 236, 1130);
    if (m === 'solo' || m === 'random') this.list(g, v, m === 'solo' ? 'Everyone for themselves' : 'Sides are drawn at the start', C.gold, v.players, 48, 1148, 2, i.now);
    else { v.sides.forEach((s, n) => this.list(g, v, s.name, SOLO[n], v.players.filter(p => p.side === s.id), 48 + n * 590, 558, 1, i.now)); const lost = v.players.filter(p => !p.side); if (lost.length) { g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `800 30px ${TEXT}`; g.fillText(`Pick a side on your phone: ${lost.map(p => p.name).join(', ')}`, 622, 1006, 1140); } }
    g.fillStyle = C.panel; rr(g, P, 24, w, 1000, 26); g.fill();
    if (!i.joinUrl) { g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 30px ${TEXT}`; g.fillText('Opening a room…', mid, 190); return; }
    g.drawImage(qrCanvas(i.joinUrl), P + 32, 56, 260, 260); g.textAlign = 'left'; g.fillStyle = C.dim; g.font = `800 27px ${TEXT}`; g.fillText('Scan to join, or type', P + 322, 96); g.fillStyle = C.gold; g.font = `82px ${DISP}`; g.fillText(i.code, P + 318, 200, 320);
    g.fillStyle = C.dim; g.font = `700 21px ${TEXT}`; g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), P + 322, 256, 316); g.fillText(`${v.players.length} of 8 players`, P + 322, 296);
  }
  list(g: G2, v: View, headline: string, c: string, l: PubPlayer[], x: number, w: number, cols: number, now: number) {
    g.fillStyle = C.panel; rr(g, x, 300, w, 650, 26); g.fill(); g.fillStyle = c; rr(g, x, 300, w, 92, 26); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `40px ${DISP}`; g.fillText(headline, x + w / 2, 361, w - 40);
    if (!l.length) { g.fillStyle = C.dim; g.font = `800 32px ${TEXT}`; g.fillText('Nobody yet', x + w / 2, 490); }
    const rows = Math.ceil(8 / cols), rh = Math.min(100, 530 / (cols === 1 ? Math.max(5, l.length) : rows));
    l.forEach((p, k) => { const px = x + 24 + Math.floor(k / rows) * (w / cols), y = 416 + (k % rows) * rh, R = Math.min(38, rh / 2 - 4); this.head(g, v, p, px + R, y + rh / 2, R, now); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, px + R * 2 + 18, y + rh / 2 + 11, w / cols - 230); if (p.bot) { g.fillStyle = C.dim; g.font = `700 22px ${TEXT}`; g.textAlign = 'right'; g.fillText('computer', px + w / cols - 46, y + rh / 2 + 9); } });
  }
  over(g: G2, v: View, now: number) {
    const at = 'at' in v.phase ? v.phase.at : 0, t = now - at, l = v.players.slice().sort((a, b) => b.pts - a.pts), best = l[0].pts, stars = l.filter(p => p.pts === best).map(p => p.name).join(' and '), top = Math.max(0, ...v.sides.map(s => s.score)), win = v.sides.filter(s => s.score === top), show = t > 3000;
    const headline = v.solo ? (show ? `${stars}!` : 'Top of the tree is…') : win.length > 1 ? "It's a draw!" : `${win[0].name} win!`; g.textAlign = 'center'; g.fillStyle = C.gold; fit(g, headline, 1500, 112, 60); g.fillText(headline, 960, 160, 1700);
    g.fillStyle = C.snow; g.font = `800 40px ${TEXT}`; g.fillText(v.solo ? '' : `${v.sides[0].name} ${v.sides[0].score}, ${v.sides[1].name} ${v.sides[1].score}. ${show ? `Star of the tree: ${stars}!` : 'And the star of the tree is…'}`, 960, 230, 1700);
    const rh = Math.min(84, 610 / l.length); l.forEach((p, k) => { const y = 280 + k * rh + rh / 2, x = 420, R = rh / 2 - 6, seen = show || k > 0; g.fillStyle = C.panel; rr(g, x, y - rh / 2 + 4, 1080, rh - 8, 20); g.fill(); if (!seen) return; const bw = Math.max(0, (p.pts / Math.max(1, best)) * 560 * ease(t / 1500)); this.head(g, v, p, x + 50, y, R, now, false); g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `800 34px ${TEXT}`; g.fillText(p.name, x + 106, y + 12, 230); if (bw > 24) { g.fillStyle = colour(v, p); rr(g, x + 350, y - 20, bw, 40, 12); g.fill(); } g.fillStyle = C.snow; g.textAlign = 'right'; g.font = `38px ${DISP}`; g.fillText(String(p.pts), x + 1050, y + 14); if (k === 0) star(g, x - 44, y, 38, '#ffe08a'); });
    if (show) for (let n = 0; n < 8; n++) if (t > 3000 + n * 800) this.fx.once('fire' + at + n, () => this.fx.firework(260 + Math.random() * 1400, 160 + Math.random() * 380));
  }
}

/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, face = DISP, weight = '') { let s = max; g.font = `${weight}${s}px ${face}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${weight}${s}px ${face}`; return s; }
function emoji(g: G2, e: string, x: number, y: number, s: number) { g.fillStyle = '#000'; g.font = `${s}px sans-serif`; g.textAlign = 'center'; g.fillText(e, x, y + s * 0.36); }
