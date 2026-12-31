// Fool's Gold on the TV: everybody behind Madame Magpie's table with their baubles, then two of them alone in the light. Draws only from the view everyone may see.
import { brief, rr, wrap, qrCanvas, W, H, type G2 } from '../party/stage';
import { act as body, badge, type Mood } from '../party/cast';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import { AWARDS, CRACK, LASTFROM, SHOWN, T, lied, type Move, type PubRound, type View } from './engine';
import { cue } from './lines';
import { LEAD, NAME, lasts } from './race';
import { C, COL, DISP, SCENE, TEXT, bauble, coins, dread, magpie, ready, room, shine, tableFront, thing, type Lamp } from './scene';
import { air, beat, crack, drum, outcome, shown, soon, sounds, speak, tick, tune } from './sound';

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
const short = (s: string) => (s.length > 11 && s.indexOf(' ') > 1 ? s.split(' ')[0] : s);
/** where the two sit */
const SIT = [500, 1420];
const worth = (n: number) => (n === 0 ? 'coal' : String(n)), WORD: Record<Move, string> = { share: 'Share', snatch: 'Snatch' };

export class GoldTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; phoneFx = true; private before: View | null = null; private done = ''; private saying = 0; private beats = 0; private sec = -1; private fetched = false;
  /** on a phone with no TV: nothing while its player has something to do, and otherwise the part that matters */
  frame(_v: View, me: Watcher): Rect | null { return me.busy ? null : [0, 0, W, H]; }
  /** something that happens part of the way through a phase, once */
  private at(key: string, on: boolean, f: () => void) { if (on && this.done.indexOf('|' + key + '|') < 0) { this.done += '|' + key + '|'; f(); } }

  draw(g: G2, v: View, i: TvInfo) {
    if (!this.fetched) { this.fetched = true; ready(); } // not before: most phones never draw this, and have no use for its pictures
    const ph = v.phase, k = ph.k, now = i.now, t = 'at' in ph ? Math.max(0, now - ph.at) / v.sec : 0, r = v.round;
    if (this.before !== v) {
      const b = this.before; if (b) { sounds(v, b); if (b.phase.k !== k || ('at' in ph && 'at' in b.phase && ph.at !== b.phase.at)) { this.done = ''; this.beats = 0; this.sec = -1; const c = cue(v); if (c) { speak(v, false, !i.quiet); this.saying = now + 700 + c.t.length * 60; } if (k === 'open') soon(v); } } else this.done = t > 1.5 ? '|c0||c1||c2||c3||late||s0||s1||drum0||drum1||end|' + Array.from({ length: 8 }, (_, n) => `|l${n}|`).join('') : ''; this.before = v;
    }
    switch (k) {
      case 'lobby': this.lobby(g, v, i); return; case 'intro': this.intro(g, v, t, now); return; case 'race': case 'raced': this.race(g, v, t, now); return; case 'claim': case 'pick': this.row(g, v, r!, t, now); return; case 'open': this.open(g, v, r!, t, now, i); return; case 'talk': case 'choose': this.two(g, v, r!, t, now); return; case 'reveal': this.reveal(g, v, r!, t, now); return; case 'settle': this.settle(g, v, r!, t, now); return; case 'over': this.over(g, v, t, now); return; default: this.last(g, v, r!, t, now);
    }
  }

  // ---------- pieces ----------
  private title(g: G2, s: string, x: number, y: number, size: number, fill: string = C.gold, w = 1500) { g.textAlign = 'center'; fit(g, s, w, size, 30); g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = C.ink; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
  private say(g: G2, s: string, x: number, y: number, size: number, fill: string = C.cream, w = 1500, al: CanvasTextAlign = 'center') { g.textAlign = al; g.font = `800 ${size}px ${TEXT}`; g.fillStyle = fill; g.fillText(s, x, y, w); }
  private tag(g: G2, s: string, x: number, y: number, size: number, ink: string, bg: string = C.panel, w = 600) { g.font = `800 ${size}px ${TEXT}`; const m = Math.min(w, g.measureText(s).width + size * 1.1); g.fillStyle = bg; rr(g, x - m / 2, y - size * 0.8, m, size * 1.5, size * 0.45); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(s, x, y + size * 0.3, m - 10); }
  private card(g: G2, x: number, y: number, w: number, h: number, c: string = C.panel, r = 26) { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); }
  /** what somebody says. tip: where its tail points */
  private bubble(g: G2, s: string, x: number, y: number, w: number, size: number, tip: [number, number], bg: string = C.cream, ink: string = C.ink) { g.font = `800 ${size}px ${TEXT}`; const lines: string[] = ['']; for (const wd of s.split(' ')) { const l = lines[lines.length - 1], u = l ? l + ' ' + wd : wd; if (l && g.measureText(u).width > w - size) lines.push(wd); else lines[lines.length - 1] = u; } const m = Math.max(...lines.map(l => g.measureText(l).width)) + size * 1.2, h = lines.length * size * 1.2 + size * 0.7; g.fillStyle = bg; g.beginPath(); g.moveTo(x - 22, y - 8); g.lineTo(tip[0], tip[1]); g.lineTo(x + 22, y - 8); g.fill(); rr(g, x - m / 2, y - h, m, h, 24); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, x, y - h + size * 1.25 + i * size * 1.2)); return h; }
  /** shared and snatched so far, as little hearts and claws */
  private record(g: G2, v: View, i: number, x: number, y: number, s: number) { const p = v.players[i], l: ['heart' | 'claw', number][] = [['heart', p.shared], ['claw', p.snatched]]; g.font = `800 ${s * 0.72}px ${TEXT}`; l.forEach(([k, n], j) => { const X = x + (j ? s * 0.25 : -s * 1.75); thing(g, k, X + s * 0.5, y, s); this.say(g, String(n), X + s * 1.08, y + s * 0.26, s * 0.72, n ? (j ? C.red : C.gold) : C.dim, 60, 'left'); }); }
  private host(g: G2, v: View, now: number, x = 152, y = 132, h = 244) { magpie(g, x, y, h, now, now < this.saying && !!v.settings.voice); }
  private head(g: G2, v: View, s: string, sub: string, now: number, col: string = C.gold) { this.host(g, v, now); this.title(g, s, 960, 106, 84, col, 1300); if (sub) this.say(g, sub, 960, 166, 34, C.cream, 1300); }
  /** the time left, bottom of the top right corner */
  private clock(g: G2, v: View, now: number, x = 1800, y = 118) { const left = Math.max(0, Math.ceil((v.until - now) / v.sec)); if (left > 99) return; if (left <= 5 && left !== this.sec) { this.sec = left; tick(left <= 1); } g.fillStyle = C.panel; g.beginPath(); g.arc(x, y - 6, 70, 0, 7); g.fill(); this.title(g, String(left), x, y + 22, 78, left <= 5 ? C.red : C.cream, 130); }
  private who(g: G2, v: View, i: number, x: number, y: number, h: number, now: number, mood: Mood) { const p = v.players[i]; g.globalAlpha = p.online || p.bot ? 1 : 0.45; body(g, p.icon, COL[i], mood, x, y, h, now, i); g.globalAlpha = 1; }
  private name(g: G2, v: View, i: number, x: number, y: number, size: number, w: number) { g.font = `800 ${size}px ${TEXT}`; this.tag(g, brief(g, short(v.players[i].name), w - size), x, y, size, C.ink, COL[i], w); }

  // ---------- everybody behind the table: what are you hiding, and who do you trust? ----------
  private row(g: G2, v: View, r: PubRound, t: number, now: number) {
    const n = v.players.length, pick = v.phase.k === 'pick', mid = n > 4 ? 866 : 960, w = Math.min(420, (n > 4 ? 1700 : 1840) / n), x = (i: number) => mid + (i - (n - 1) / 2) * w, h = Math.min(400, w * 1.42), chair = v.players[r.chair], s = Math.min(170, w * 0.52), fs = w < 260 ? 25 : 32; room(g, 0.3, [[x(r.chair), 600, w * 1.1, 0.5]]);
    v.players.forEach((_, i) => this.who(g, v, i, x(i), 850 + Math.abs(x(i) - 960) * 0.04, h, now, pick ? (i === r.chair ? 'think' : 'idle') : r.claimed[i] ? 'idle' : 'think')); tableFront(g, 0.3);
    v.players.forEach((p, i) => {
      const X = x(i), u = pop((t - i * 0.12) / 0.5), gap = s * 0.5; if (u > 0) { bauble(g, X - gap, 898, s * u, String(r.open[i])); if (r.hid[i] === 0) thing(g, 'coal', X + gap, 902, s * u * 0.9); else bauble(g, X + gap, 898, s * u, '?', Math.sin(now / 300 + i) * 0.05); } this.name(g, v, i, X, 1000, fs, w - 10); this.record(g, v, i, X - (p.lies ? w * 0.1 : 0), 1048, fs * 1.25); if (p.lies) this.say(g, `Lies ${p.lies}`, X + w * 0.31, 1056, fs * 0.8, C.red, w * 0.36);
      const top = 850 - h - 12; if (i === r.chair) this.tag(g, pick ? 'Choosing' : 'Picks next', X, top, fs, C.ink, C.gold, w - 8); else if (pick) { const c = r.claim[i]; if (p.coal) this.bubble(g, 'Coal. I snatched.', X, top, w - 14, fs, [X, top + 26], '#4a3a4a', C.cream); else this.bubble(g, c === -2 ? 'I\'m not saying' : c === 0 ? 'It\'s coal' : `I have ${c}`, X, top - (c === 1000 ? Math.abs(Math.sin(now / 300)) * 8 : 0), w - 14, fs * 1.08, [X, top + 26]); } else if (r.claimed[i]) this.tag(g, 'Ready', X, top, fs, C.ink, C.good, w); else this.tag(g, '…', X, top, fs, C.cream);
    });
    if (pick) this.head(g, v, `${short(chair.name)}, who do you trust?`, 'One of them will share the pot with you. Is anybody lying?', now); else this.head(g, v, 'What are you hiding?', `Say what your other bauble holds. ${short(chair.name)} picks a partner next.`, now); this.clock(g, v, now); this.say(g, `Pot ${v.n + 1} of ${v.total}`, 1800, 226, 28, C.dim, 230); if (r.over) this.tag(g, `${r.over} left over from last time`, 960, 226, 30, C.ink, C.gold);
  }

  // ---------- the quick test that decides who picks ----------
  private race(g: G2, v: View, t: number, now: number) {
    const x = v.race!, q = x.test, done = v.phase.k === 'raced', n = v.players.length, mid = n > 4 ? 866 : 960, w = Math.min(420, (n > 4 ? 1700 : 1840) / n), X = (i: number) => mid + (i - (n - 1) / 2) * w, h = Math.min(330, w * 1.3), fs = w < 260 ? 25 : 32, s = t - LEAD, duo = n === 2, star = duo ? x.best : x.won, [name, how] = NAME[q.kind];
    room(g, 0.36, done && star >= 0 ? [[X(star), 640, w * 1.1, 0.6]] : []); v.players.forEach((_, i) => this.who(g, v, i, X(i), 850 + Math.abs(X(i) - 960) * 0.04, h, now, done ? (i === star || i === x.best ? 'happy' : 'idle') : x.done[i] ? 'idle' : 'think')); tableFront(g, 0.36);
    v.players.forEach((_, i) => {
      const a = X(i), top = 850 - h - 14, ms = x.ms[i]; this.name(g, v, i, a, 1000, fs, w - 10); if (!duo && !x.free[i]) this.say(g, 'Plays for gold', a, 1052, fs * 0.8, C.dim, w - 14);
      if (!done) { this.tag(g, x.done[i] ? 'Done' : '…', a, top, fs, x.done[i] ? C.ink : C.cream, x.done[i] ? C.good : C.panel, w - 8); return; }
      this.tag(g, ms > 0 ? `${(ms / 1000).toFixed(2)} s` : ms < 0 ? 'Wrong' : 'Too slow', a, 930, fs, i === x.best ? C.ink : ms > 0 ? C.cream : C.dim, i === x.best ? C.good : C.panel, w - 8); const gold = i === x.best && !x.free[i]; if (i === x.won && !duo) this.tag(g, 'Picks', a, top, fs * 1.2, C.ink, C.gold, w - 8); else if (gold) this.tag(g, `+${x.prize}`, a, top, fs * 1.2, C.ink, C.good, w - 8);
    });
    const nm = (i: number) => short(v.players[i].name), prize = duo ? `The quickest gets ${x.prize} gold` : 'The quickest picks a partner';
    if (!done) { this.head(g, v, name, s < 0 ? prize : how, now); if (s < 0) this.title(g, String(clamp(Math.ceil(-s), 1, 3)), 960, 380, 180, C.cream); else { this.say(g, q.q && (q.kind === 'ask' || q.kind === 'sum') ? '' : 'Look at your phone', 960, 330, 46, C.cream); if (s < lasts(q) && q.kind !== 'grab') this.clock(g, v, now); } if (s >= 0 && (q.kind === 'ask' || q.kind === 'sum')) { this.card(g, 260, 224, 1400, 140); this.say(g, q.q + (q.kind === 'sum' ? ' = ?' : ''), 960, 314, q.kind === 'sum' ? 72 : 56, C.cream, 1340); } }
    else { const ans = q.kind === 'ask' || q.kind === 'sum' ? `The answer: ${q.opts[x.right[0]]}` : ''; this.head(g, v, duo ? (x.best < 0 ? 'Nobody got it' : `${nm(x.best)} was quickest`) : x.lucky && x.best < 0 ? `Nobody got it. ${nm(x.won)} picks` : `${nm(x.won)} picks!`, x.lucky && !duo ? `${nm(x.won)} has picked least` : duo ? (x.best < 0 ? '' : `${x.prize} gold`) : x.best !== x.won ? `${nm(x.best)} was quickest of all, for ${x.prize} gold` : 'Quickest of all', now); if (ans) this.tag(g, ans, 960, 256, 44, C.cream, C.panel, 1300); }
    this.say(g, `Pot ${v.n + 1} of ${v.total}`, 1800, 226, 28, C.dim, 230);
  }

  // ---------- two of them ----------
  private pair(g: G2, v: View, r: PubRound, now: number, dark: number, mood: (side: number) => Mood, lit = -1) {
    room(g, dark, SIT.map((x, k): Lamp => [x, 560, 430, lit < 0 || lit === k ? 0.55 : 0.15])); [r.chair, r.mate].forEach((i, k) => this.who(g, v, i, SIT[k], 846, 460, now, mood(k))); tableFront(g, dark); [r.chair, r.mate].forEach((i, k) => { this.name(g, v, i, SIT[k], 1008, 40, 420); this.record(g, v, i, SIT[k], 1054, 40); });
  }
  private pot(g: G2, v: View, n: number, now: number, y = 380, word = 'In the pot') { void v; shine(g, 960, y - 30, 270, '#ffb83a', 0.5 + Math.sin(now / 400) * 0.1); this.say(g, word, 960, y - 92, 36, C.cream, 420); this.title(g, String(n), 960, y + 34, 140, C.gold, 440); }
  private open(g: G2, v: View, r: PubRound, t: number, now: number, info: TvInfo) {
    const two = [r.chair, r.mate], all: [number, boolean][] = [[1, false], [0, false], [1, true], [0, true]], done = CRACK.filter(c => t >= c).length; let sum = r.over, coals = 0; const lies = [0, 1].map(k => t > CRACK[k ? 2 : 3] && lied(r, two[k])), bad = [0, 1].map(k => r.hid[two[k]] === 0 && t > CRACK[k ? 2 : 3]);
    this.pair(g, v, r, now, 0.36, k => (lies[k] ? 'sad' : lies[1 - k] || bad[1 - k] ? 'think' : done > 2 ? 'happy' : 'idle'), done < 4 && t > CRACK[1] + 0.8 ? (done === 2 ? 1 : 0) : -1);
    all.forEach(([k, hid], n) => {
      const i = two[k], on = t >= CRACK[n], a = t - CRACK[n], x = SIT[k] + (hid ? 116 : -116), y = 888, val = hid ? r.hid[i] : r.open[i], near = !on && t > CRACK[n] - 1.1, shake = near && hid ? Math.sin(now / 28) * 7 : 0; if (on) { if (val) sum += val; else coals++; this.at('c' + n, true, () => crack(!val, hid && lied(r, i))); }
      if (on && val === 0) { shine(g, x, y, 170, '#ff4a1a', 0.6); thing(g, 'coal', x, y, 200 * (1 + 0.3 * (1 - ease(a / 0.4)))); } else { if (on) shine(g, x, y, 180, '#ffe08a', clamp(1 - a) * 0.9); bauble(g, x + shake, y, 210 * (on ? 1 + 0.25 * (1 - ease(a / 0.4)) : 1), !hid || on ? String(val) : '?', shake * 0.01); }
      if (hid) { const c = r.claim[i], said = c === -2 ? (i === r.chair ? '' : 'Would not say') : `Said ${worth(c)}`; if (said) { this.tag(g, said, SIT[k], 330, 38, on && lied(r, i) ? '#fff' : C.ink, on && lied(r, i) ? '#b01c2a' : C.cream, 400); if (on && lied(r, i)) { const u = ease(a / 0.25); g.save(); g.translate(SIT[k] + 150, 470); g.rotate(-0.24); g.globalAlpha = u; const z = 1 + (1 - u) * 1.6; g.scale(z, z); g.strokeStyle = '#ff3a3f'; g.lineWidth = 9; g.fillStyle = 'rgba(30,4,10,.8)'; rr(g, -120, -58, 240, 104, 16); g.fill(); g.stroke(); this.title(g, 'A lie!', 0, 22, 66, '#ff6a6f', 220); g.restore(); } else if (on && c > 0) this.tag(g, 'True', SIT[k] + 150, 400, 32, C.ink, C.good); } }
    });
    const cur = done === 4 ? r.pot : Math.round(sum / Math.pow(2, coals)); this.pot(g, v, cur, now); if (coals) this.tag(g, coals > 1 ? 'Coal halves it twice' : 'Coal halves it', 960, 466, 34, '#fff', '#b01c2a'); else if (r.over && !done) this.tag(g, `${r.over} left over`, 960, 466, 32, C.ink, C.gold);
    this.at('late', t > CRACK[3] + 1, () => { const c = cue(v, true); if (c) { speak(v, true, !info.quiet); this.saying = now + 700 + c.t.length * 60; } }); this.head(g, v, `${short(v.players[r.chair].name)} picks ${short(v.players[r.mate].name)}`, '', now);
  }
  /** talking, and then choosing */
  private two(g: G2, v: View, r: PubRound, t: number, now: number) {
    const talk = v.phase.k === 'talk', two = [r.chair, r.mate]; this.pair(g, v, r, now, talk ? 0.3 : 0.62, k => (talk ? 'idle' : r.in[two[k]] ? 'think' : 'idle')); this.pot(g, v, r.pot, now, talk ? 640 : 420, talk ? 'In the pot' : 'All of this');
    two.forEach((i, k) => {
      const said = [...r.chat].reverse().find(c => c.by === i), word = [...r.chat].reverse().find(c => c.by === i && c.k === 'promise'); if (talk && said) this.bubble(g, said.t, SIT[k] + (k ? -40 : 40), 366, 640, 40, [SIT[k], 404], said.k === 'warn' ? '#ffd3d3' : C.cream);
      if (!talk) { const inn = r.in[i], y = 900, sh = inn ? 0 : Math.sin(now / 90 + k * 2) * 2; if (inn) shine(g, SIT[k], y, 190, '#ffd98a', 0.6); bauble(g, SIT[k] + sh, y, 220, inn ? '!' : '?'); if (r.looked[i]) this.tag(g, `${short(v.players[i].name)} took a look`, SIT[k], 330, 38, '#fff', '#6a2a9a', 560); }
      if (word) { thing(g, 'heart', SIT[k] + 205, 560, 90); this.tag(g, 'Promised', SIT[k] + 205, 628, 26, C.ink, C.gold); }
    });
    if (!talk) { const left = (v.until - now) / v.sec, gap = left < 5 ? 0.62 : 1, b = Math.floor(t / gap); if (b !== this.beats) { this.beats = b; beat(left < 5 ? 1 : 0.7); } const u = 1 - ((t / gap) % 1); dread(g, u * 0.28); }
    const dull = v.players.map((_, i) => i).filter(i => !two.includes(i)); if (dull.length) { const w = Math.min(100, 460 / dull.length); dull.forEach((i, k) => { const X = 960 + (k - (dull.length - 1) / 2) * w; badge(g, v.players[i].icon, COL[i], X, 900, Math.min(36, w * 0.38)); this.tag(g, r.called[i] ? '✓' : '…', X, 958, 24, r.called[i] ? C.ink : C.cream, r.called[i] ? C.good : C.panel); }); this.say(g, dull.every(i => r.called[i]) ? 'Everybody has called it' : 'Everybody else: call it', 960, 1012, 30, C.cream, 480); if (r.whispers) this.say(g, r.whispers > 1 ? `${r.whispers} people have whispered` : 'Somebody has whispered', 960, 1052, 28, '#d8a8ff', 480); }
    if (talk) this.head(g, v, 'Can you trust each other?', 'Both share: half each. One snatches: they take it all.', now); else this.head(g, v, 'Share, or snatch?', r.looked.some(Boolean) ? 'You can still change your mind' : 'In secret, on your phones', now, C.red); this.clock(g, v, now);
  }
  private reveal(g: G2, v: View, r: PubRound, t: number, now: number) {
    const two = [r.chair, r.mate], order = [1, 0], m = two.map(i => r.move[i] as Move), at = [SHOWN[1], SHOWN[0]], on = [0, 1].map(k => t >= at[k]), end = t > SHOWN[1] + 1.4, bad = m.filter(x => x === 'snatch').length; [0, 1].forEach(n => { this.at('drum' + n, t > SHOWN[n] - 1.7, () => drum(1.6)); this.at('s' + n, t >= SHOWN[n], () => shown(m[order[n]])); }); this.at('end', end, () => outcome(bad));
    this.pair(g, v, r, now, 0.6, k => (!end ? (on[0] && on[1] ? 'think' : 'idle') : bad === 2 ? 'sad' : m[k] === 'snatch' || !bad ? 'happy' : 'sad'), !on[1] ? 1 : !on[0] ? 0 : -1);
    two.forEach((i, k) => {
      const a = t - at[k], x = SIT[k], y = 900; if (!on[k]) { const near = t > at[k] - 1.7; bauble(g, x + (near ? Math.sin(now / 24) * 9 : 0), y, 230 + (near ? 20 : 0), '!'); return; } const u = 1 + 0.5 * (1 - ease(a / 0.35)), sn = m[k] === 'snatch'; shine(g, x, 320, 270, sn ? '#ff1a34' : '#ffd24a', 0.7); thing(g, sn ? 'claw' : 'heart', x, 330, 330 * u, sn ? Math.sin(now / 130) * 0.05 : 0); this.title(g, sn ? 'Snatch!' : 'Share', x, y + 30, 120, sn ? C.red : C.gold, 560);
      const c = [...r.chat].reverse().find(q => q.by === i && q.k === 'promise'); if (c && sn && a > 0.7) this.tag(g, 'Broke a promise', x, 772, 38, '#fff', '#b01c2a');
    });
    if (t > SHOWN[1] && t < SHOWN[1] + 0.25 && bad) { g.fillStyle = 'rgba(255,40,50,.4)'; g.fillRect(0, 0, W, H); } if (end) { if (bad < 2) coins(g, bad ? SIT[m[0] === 'snatch' ? 0 : 1] : 960, 640, t - SHOWN[1] - 1.4); this.title(g, bad === 0 ? `Half each: ${r.pot / 2}` : bad === 2 ? 'Nobody gets a thing' : `${short(v.players[two[m[0] === 'snatch' ? 0 : 1]].name)} takes all ${r.pot}`, 960, 118, 104, bad ? C.red : C.gold, 1500); } else { this.title(g, `${short(v.players[two[on[1] ? 0 : 1]].name)}…`, 960, 118, 96, C.cream); }
    if (!end) this.pot(g, v, r.pot, now, 470); this.host(g, v, now);
  }
  private settle(g: G2, v: View, r: PubRound, t: number, now: number) {
    room(g, 0.55); const two = [r.chair, r.mate], n = v.players.length, l = v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts || a - b), h = Math.min(112, 800 / n), m = two.map(i => r.move[i]), bad = m.filter(x => x === 'snatch').length, c = cue(v);
    this.head(g, v, bad === 0 ? 'They shared' : bad === 1 ? `${short(v.players[two[m[0] === 'snatch' ? 0 : 1]].name)} snatched it` : 'They both snatched', c ? c.t : '', now, bad ? C.red : C.gold);
    l.forEach((i, k) => {
      const p = v.players[i], y = 212 + k * h, u = ease((t - k * 0.07) / 0.4), at = two.indexOf(i), H1 = h - 12, mid = y + H1 / 2, z = H1 * 0.42; g.globalAlpha = u; this.card(g, 250, y, 1420, H1, at >= 0 ? 'rgba(110,30,50,.94)' : C.panel, 22); badge(g, p.icon, COL[i], 320, mid + 6, H1 * 0.4); this.say(g, short(p.name), 396, mid + z * 0.36, z, COL[i], 300, 'left');
      if (at >= 0) { thing(g, m[at] === 'snatch' ? 'claw' : 'heart', 760, mid, H1 * 0.95); this.say(g, m[at] === 'snatch' ? 'Snatched. Coal next time' : m[1 - at] === 'snatch' ? 'Shared, and was robbed' : 'Shared', 820, mid + z * 0.32, z * 0.8, C.cream, 460, 'left'); } else [0, 1].forEach(q => { const w = r.calls[i] && r.calls[i][q]; if (!w) return; const X = 740 + q * 280, right = w === m[q]; this.say(g, `${short(v.players[two[q]].name)}: ${WORD[w]} ${right ? '✓' : '✗'}`, X, mid + z * 0.3, z * 0.68, right ? C.good : C.dim, 264, 'left'); });
      this.say(g, p.got ? `+${p.got}` : '', 1440, mid + z * 0.36, z, C.good, 180, 'right'); this.say(g, String(p.pts), 1640, mid + z * 0.4, z * 1.15, C.gold, 190, 'right'); g.globalAlpha = 1;
    });
    if (r.over) this.tag(g, `${r.over} stays on the table for the next pot`, 960, 1046, 34, C.ink, C.gold, 1100); else { const people = v.players.filter(p => !p.bot && p.online).length; if (people) this.say(g, `Tap Next on your phone. ${v.ready.length} of ${people} ready`, 960, 1052, 30, C.dim); }
  }

  // ---------- the last bauble: everybody at once ----------
  private last(g: G2, v: View, r: PubRound, t: number, now: number) {
    const k = v.phase.k, n = v.players.length, mid = n > 4 ? 866 : 960, w = Math.min(420, (n > 4 ? 1700 : 1840) / n), show = k === 'lastreveal', pickN = k === 'lastchoose', gap = T.lastgap / v.sec, end = show && t > LASTFROM + n * gap + 0.9, bad = r.move.filter(m => m === 'snatch').length, order = r.line, x = (q: number) => mid + (q - (n - 1) / 2) * w, h = Math.min(330, w * 1.35), fs = w < 260 ? 25 : 32, dark = show || pickN ? 0.6 : 0.34; room(g, dark);
    order.forEach((i, q) => { const on = show && t >= LASTFROM + q * gap, m = r.move[i]; if (show && !on && t >= LASTFROM + (q - 1) * gap) shine(g, x(q), 640, w, '#ffd98a', 0.7); this.who(g, v, i, x(q), 850 + Math.abs(x(q) - 960) * 0.04, h, now, end ? (r.gain[i] ? 'happy' : 'sad') : on ? (m === 'snatch' ? 'think' : 'idle') : 'idle'); }); tableFront(g, dark);
    order.forEach((i, q) => {
      const X = x(q), when = LASTFROM + q * gap, on = show && t >= when, a = t - when, s = Math.min(190, w * 0.8), m = r.move[i]; if (on) { this.at('l' + q, true, () => shown(m as Move)); shine(g, X, 895, s * 0.8, m === 'snatch' ? '#ff1a34' : '#ffd24a', 0.7); thing(g, m === 'snatch' ? 'claw' : 'heart', X, 890, s * (1 + 0.6 * (1 - ease(a / 0.3)))); } else bauble(g, X + (show && t > when - 0.9 ? Math.sin(now / 24) * 6 : 0), 890, s, pickN ? (r.in[i] ? '!' : '?') : show ? '!' : '');
      this.name(g, v, i, X, 1002, fs, w - 10); this.say(g, end && r.gain[i] ? `+${r.gain[i]}` : String(v.players[i].pts), X, 1054, fs * 1.15, end && r.gain[i] ? C.good : C.gold, w - 12); const c = [...r.chat].reverse().find(z => z.by === i); if (c && !show && !pickN) { const lift = n > 5 && q % 2 ? 96 : 0; this.bubble(g, c.t, clamp(X, w * 0.7, 1920 - w * 0.7), 842 - h - lift, Math.max(w * (n > 5 ? 1.5 : 1) - 14, 250), fs, [X, 868 - h]); }
    });
    this.at('end', end, () => outcome(bad)); if (end && bad < 2) coins(g, bad ? x(order.findIndex(i => r.move[i] === 'snatch')) : 960, 700, t - LASTFROM - n * gap - 0.9, 40);
    if (k === 'lastintro') { this.head(g, v, 'The last bauble', 'Everybody plays. Share it, or snatch it.', now); this.big(g, r.pot, 960, 370, 380 * pop(t / 0.8), now); return; }
    if (k === 'lasttalk') { this.head(g, v, `${r.pot} on the table`, 'All share: split it. One snatcher takes it all. Two or more get nothing, and the sharers split it.', now); this.clock(g, v, now); if (n < 6) this.big(g, r.pot, 960, 300, 200, now); return; }
    if (pickN) { const left = (v.until - now) / v.sec, gp = left < 5 ? 0.62 : 1, b = Math.floor(t / gp); if (b !== this.beats) { this.beats = b; beat(left < 5 ? 1 : 0.7); } dread(g, (1 - ((t / gp) % 1)) * 0.28); this.head(g, v, 'Share, or snatch?', 'Everybody, in secret', now, C.red); this.clock(g, v, now); this.big(g, r.pot, 960, 340, 260, now); return; }
    const lone = order.find(i => r.move[i] === 'snatch'); this.head(g, v, !end ? 'Who snatched?' : bad === 0 ? 'Everybody shared!' : bad === 1 ? `${short(v.players[lone!].name)} takes it all!` : bad === n ? 'Everybody snatched' : `${bad} snatchers get nothing`, !end ? '' : bad === 0 ? `${r.gain[0]} each` : bad === 1 ? `All ${r.pot}` : bad === n ? 'So nobody gets a thing' : 'Whoever shared splits the gold', now, bad && end ? C.red : C.gold); if (!end) this.big(g, r.pot, 960, 340, 260, now);
  }
  private big(g: G2, n: number, x: number, y: number, s: number, now: number) { shine(g, x, y, s * 0.95, '#ffb83a', 0.6); bauble(g, x, y, s, String(n), Math.sin(now / 900) * 0.04); }

  // ---------- before and after ----------
  private intro(g: G2, v: View, t: number, now: number) {
    room(g, 0.5); this.title(g, "Fool's Gold", 960, 130, 110); this.host(g, v, now, 172, 150, 280); const c = cue(v); if (c) this.say(g, c.t, 960, 200, 34, C.cream, 1300);
    SCENE.how.forEach(([a, b], i) => { const x = 36 + i * 466, u = ease((t - 0.4 - i * 0.35) / 0.5); g.globalAlpha = u; this.card(g, x, 290, 450, 610); if (i === 0) { bauble(g, x + 140, 410, 190, '300'); bauble(g, x + 310, 410, 190, '?'); } else if (i === 1) { bauble(g, x + 140, 410, 190, '500'); thing(g, 'coal', x + 310, 412, 170); } else if (i === 2) { thing(g, 'heart', x + 140, 410, 190); thing(g, 'claw', x + 310, 410, 190); } else v.players.slice(0, 3).forEach((p, k) => badge(g, p.icon, COL[k], x + 105 + k * 120, 420, 52)); if (i === 1 && !v.settings.earn) { a = 'Pick a partner'; b = 'Take turns to pick who opens baubles with you. The gold adds up. Coal halves it.'; } this.title(g, a, x + 225, 578, 50, C.gold, 420); g.font = `800 33px ${TEXT}`; g.fillStyle = C.cream; g.textAlign = 'center'; wrap(g, b, x + 225, 638, 400, 43, 6); g.globalAlpha = 1; });
    const people = v.players.filter(p => !p.bot && p.online).length; this.say(g, people ? `Tap Ready on your phone. ${v.ready.length} of ${people} ready` : 'Here we go', 960, 990, 40, C.gold);
  }
  private over(g: G2, v: View, t: number, now: number) {
    room(g, 0.5); const l = v.players.map((_, i) => i).sort((a, b) => v.players[b].pts - v.players[a].pts), top = v.players[l[0]], tie = l.length > 1 && v.players[l[1]].pts === top.pts, n = l.length, w = Math.min(330, 1800 / n); this.title(g, tie ? 'A dead heat!' : `${top.name} wins!`, 960, 140, 124, C.gold, 1400); this.host(g, v, now, 130, 170, 300);
    l.forEach((i, k) => { const p = v.players[i], a = AWARDS[p.award], x = 960 + (k - (n - 1) / 2) * w, u = ease((t - 0.3 - (n - k) * 0.12) / 0.5), y = 226 + (1 - u) * 60, m = w - 12; g.globalAlpha = u; this.card(g, x - m / 2, y, m, 620, k ? C.panel : 'rgba(138,92,16,.95)'); body(g, p.icon, COL[i], k ? 'idle' : 'happy', x, y + 310, Math.min(280, w * 1.15), now, i); this.say(g, short(p.name), x, y + 364, 36, COL[i], m - 16); this.title(g, String(p.pts), x, y + 446, 72, C.gold, m - 20); this.record(g, v, i, x, y + 486, 40); if (a) { g.textAlign = 'center'; g.fillStyle = C.cream; g.font = `800 29px ${TEXT}`; const z = wrap(g, a.name, x, y + 540, m - 14, 32, 2); g.fillStyle = C.dim; g.font = `700 23px ${TEXT}`; wrap(g, a.of, x, y + 542 + z * 28, m - 14, 26, 2); } g.globalAlpha = 1; });
    const f = v.facts; if (f) { const bits = [f.moves ? `${Math.round((f.shares / f.moves) * 100)}% of choices were to share` : '', f.plain ? `Promises kept: ${f.kept} of ${f.plain}` : '', f.vague ? `"Trust me" was true ${f.vagueTrue} ${f.vagueTrue === 1 ? 'time' : 'times'} in ${f.vague}` : ''].filter(Boolean); this.tag(g, bits.join('   •   '), 960, 902, 36, C.cream, C.panel, 1840); }
  }
  private lobby(g: G2, v: View, i: TvInfo) {
    room(g, 0.35); const Q = 1238, QW = 658, n = v.players.length; magpie(g, 160, 124, 236, i.now, false); this.title(g, "Fool's Gold", 700, 150, 116, C.gold, 900); this.say(g, 'Share the gold, or snatch it all.', 700, 220, 38, C.cream, 900); this.card(g, 48, 290, 1148, 740); this.title(g, 'At the table', 622, 362, 50); if (!n) this.say(g, 'Join in with your phone. One is enough: computers fill the chairs.', 622, 640, 36, C.dim, 1060); else if (n < 4 && v.settings.fill) this.say(g, `Computers will fill ${4 - n} more ${n === 3 ? 'chair' : 'chairs'}`, 622, 1004, 32, C.dim, 1060);
    v.players.forEach((p, k) => { const x = 48 + 1148 / 8 + (k % 4) * (1148 / 4), y = 620 + (k >> 2) * 312; body(g, p.icon, COL[k], 'idle', x, y - 6, 220, i.now, k); this.say(g, short(p.name), x, y + 30, 32, C.cream, 270); if (p.bot) this.say(g, ['trusting computer', 'wary computer', 'cunning computer'][p.level], x, y + 58, 25, C.dim, 270); });
    this.card(g, Q, 24, QW, 1032); if (i.joinUrl) { g.drawImage(qrCanvas(i.joinUrl), Q + 32, 56, 260, 260); this.say(g, 'Scan to join, or type', Q + 322, 96, 27, C.dim, 316, 'left'); this.say(g, i.code, Q + 318, 192, 82, C.gold, 320, 'left'); this.say(g, i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), Q + 322, 256, 21, C.dim, 316, 'left'); this.say(g, `${n} of 8 players`, Q + 322, 296, 26, C.dim, 316, 'left'); } else this.say(g, 'Opening a room…', Q + QW / 2, 190, 30, C.dim);
  }
}
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number) { let s = max; g.font = `${s}px ${DISP}`; const m = g.measureText(t).width; if (m > w) s = Math.max(min, Math.floor((s * w) / m)); g.font = `${s}px ${DISP}`; }
