// Cold Hearts on the TV: the hall with Sir Antlers over the fire, the castle's bedrooms, the round table, and the yard where hearts are shown.
// Draws only from the view everyone may see.
import { rr, wrap, brief, qrCanvas, W, H, type G2 } from '../party/stage';
import type { Rect, TvGame, TvInfo, Watcher } from '../party/types';
import type { Mood } from '../party/cast';
import { FULL, OPENS, ROOMS, T, showAt, type PubPlayer, type Truth, type View } from './engine';
import { clueText } from './jobs';
import { cue, lasts, leadOf } from './lines';
import { air, flip, hush, revealCold, revealWarm, said, soon, sounds, speak, splash, thud, tick, truth, tune } from './sound';
import { C, DISP, SCENE, TEXT, backdrop, bed, bedroom, colour, flames, globe, gold, guest, head, heart, hole, lake, mist, pic, ready, sack, sign, stag, vault } from './scene';

const MID = 960, ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3)), pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
const font = (g: G2, s: number, f = DISP) => { g.font = f === DISP ? `700 ${s}px ${DISP}` : `800 ${s}px ${TEXT}`; };
/** set the font to the largest size at which the text fits the width */
function fit(g: G2, t: string, w: number, max: number, min: number, f = DISP) { font(g, max, f); const m = g.measureText(t).width, s = m > w ? Math.max(min, Math.floor((max * w) / m)) : max; font(g, s, f); return s; }
function card(g: G2, x: number, y: number, w: number, h: number, c: string = 'rgba(17,23,62,.9)', r = 24, edge = '') { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 4; g.stroke(); } }
function tag(g: G2, t: string, x: number, y: number, w: number, c: string, ink = '#fff', s = 28) { fit(g, t, w - 22, s, 18, TEXT); const n = brief(g, t, w - 22), tw = Math.min(w, g.measureText(n).width + 28); g.fillStyle = c; rr(g, x - tw / 2, y - s * 0.72, tw, s * 1.42, 10); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(n, x, y + s * 0.34, w - 14); }
/** how far into a moment he speaks, at the speed the game is running */
const lead = (v: View) => leadOf(v) * (T.sec / 1000);
const JOBS = { hunt: { t: 'Treasure hunt', how: `Open ${OPENS} boxes each on your phones. Then say how much gold you'll share.` }, vault: { t: 'The vault', how: 'Put the four signs in order. You each have a clue, and one is wrong by accident.' }, ice: { t: 'The ice crossing', how: 'Choose who carries the gold across the lake. Each of them could drop it and keep it.' } };

export class ColdTv implements TvGame<View> {
  start = SCENE; music = tune; air = air; private before: View | null = null; private sec = -1; private done = ''; private saying = 0; private fetched = false;
  /** on a phone with no TV: the whole scene, unless that player has something to do */
  frame(v: View, me: Watcher): Rect | null { const k = v.phase.k; if (me.busy) return null; if (v.job && v.job.k !== 'hunt' && k !== 'jobintro') return [20, 0, 1880, H]; return k === 'talk' || k === 'votes' || k === 'tie' ? [230, 0, 1460, H] : k === 'bed' || k === 'told' || k === 'dawn' ? [40, 0, 1840, 960] : [160, 0, 1600, H]; }
  /** something that happens part of the way through a phase, once */
  private at(key: string, on: boolean, f: () => void) { if (on && this.done.indexOf('|' + key) < 0) { this.done += '|' + key; f(); } }

  draw(g: G2, v: View, i: TvInfo) {
    if (!this.fetched) { this.fetched = true; ready(); } // not before: most phones never draw this, and have no use for its pictures
    if (v.phase.k === 'bed' || v.phase.k === 'heart') pic('S9_cold_yard');
    const ph = v.phase, now = i.now, k = ph.k, t = 'at' in ph ? now - ph.at : 0;
    if (this.before !== v) {
      const b = this.before; if (b) { sounds(v, b, ''); if (b.phase.k !== k || ('at' in ph && 'at' in b.phase && ph.at !== b.phase.at)) { this.done = ''; this.saying = 0; } } else this.done = '|say|heart|truth|last';
      this.before = v; soon(v);
    }
    this.at('say', t >= lead(v), () => this.say(v, now, i));
    if (k === 'lobby') { this.lobby(g, v, i); return; }
    const hall = k === 'talk' || k === 'vote' || k === 'votes' || k === 'tie' ? 0.18 : k === 'job' || k === 'share' || k === 'crack' || k === 'jobshow' ? 0.4 : 0, sleep = ['bed', 'night', 'whisper', 'dawn', 'say', 'told'].includes(k), ice = !!v.job && v.job.k === 'ice' && k !== 'jobintro', yard = k === 'out' || ice;
    g.drawImage(backdrop(sleep ? 'S9_cold' : yard ? 'S9_cold_yard' : 'S9_cold_hall', sleep ? 0.62 : yard ? 0 : hall, k === 'fire' || k === 'fireshow' ? 1.25 : 1), 0, 0, W, H);
    switch (k) {
      case 'intro': this.hall(g, v, now, 'Cold Hearts', `${v.players.length} guests. ${v.colds} have a heart of ice.`); return;
      case 'heart': this.hall(g, v, now, 'Warm, or cold?', 'It is on your phone. Show nobody.', v.waiting ? `Waiting for ${v.waiting}` : ''); return;
      case 'jobintro': { const j = JOBS[v.job!.k]; this.hall(g, v, now, j.t, j.how, v.job!.last ? 'The last job' : `Day ${v.day}`); return; }
      case 'job': case 'share': if (ice) this.choose(g, v, now); else if (v.job!.k === 'vault') this.clues(g, v, now); else this.job(g, v, now); return;
      case 'crack': this.crack(g, v, now); return;
      case 'carry': this.crossing(g, v, now, t); return;
      case 'jobshow': if (ice) this.landed(g, v, now, t); else if (v.job!.k === 'vault') this.opened(g, v, now, t); else this.jobshow(g, v, now, t); return;
      case 'bed': case 'night': case 'whisper': case 'dawn': case 'say': case 'told': this.rooms(g, v, now, t); return;
      case 'talk': this.talk(g, v, now); return;
      case 'vote': case 'votes': case 'tie': this.vote(g, v, now, t); return;
      case 'out': this.out(g, v, now, t, i); return;
      case 'fireintro': this.hall(g, v, now, 'The fire', 'Four are left. Hearts stay hidden now.', 'Vote people out until everybody is content, or two are left'); return;
      case 'fire': case 'fireshow': this.fire(g, v, now, t); return;
      case 'over': this.over(g, v, now, t, i); return;
    }
  }
  /** he speaks, and his mouth moves for as long as the recording lasts */
  private say(v: View, now: number, i: TvInfo, late = false) { speak(v, late, !i.quiet); this.saying = now + lasts(v, late) * (T.sec / 1000); }
  p(v: View, r: string): PubPlayer { return v.players.find(q => q.rid === r) || v.players[0]; }

  // ---------- pieces ----------
  /** everybody in a row with their feet at y */
  row(g: G2, v: View, l: PubPlayer[], now: number, x0: number, x1: number, y: number, h: number, mood: (p: PubPlayer) => Mood) {
    if (!l.length) return; const w = Math.min((x1 - x0) / l.length, h * 0.86), a = (x0 + x1) / 2 - (w * (l.length - 1)) / 2; l.forEach((p, n) => { const x = a + w * n; g.globalAlpha = p.online ? 1 : 0.45; guest(g, p, x, y, Math.min(h, w * 1.3), now, mood(p), n); g.globalAlpha = 1; tag(g, p.name, x, y + 16, w - 8, p.out ? '#4a5586' : colour(p), '#fff', 28); }); return { a, w };
  }
  /** what Sir Antlers is saying, on a scroll */
  caption(g: G2, v: View, now: number, x: number, y: number, w: number, late = false) { const c = cue(v, late); if (!c || ('at' in v.phase && now < v.phase.at + lead(v))) return; font(g, 34, TEXT); const two = g.measureText(c.t).width > w - 60; card(g, x - w / 2, y, w, two ? 118 : 76, C.cream, 20); g.fillStyle = C.ink; g.textAlign = 'center'; wrap(g, c.t, x, y + 50, w - 60, 42, 2); }
  hall(g: G2, v: View, now: number, title: string, under: string, small = '') {
    stag(g, MID, 300, 560, now, now < this.saying); const y = 560; card(g, 330, y, 1260, small ? 196 : 158, 'rgba(17,23,62,.93)', 26, C.gold); g.textAlign = 'center'; g.fillStyle = C.gold; fit(g, title, 1180, 76, 44); g.fillText(title, MID, y + 78); g.fillStyle = '#fff'; fit(g, under, 1180, 36, 26, TEXT); g.fillText(under, MID, y + 128); if (small) { g.fillStyle = C.dim; fit(g, small, 1180, 30, 24, TEXT); g.fillText(small, MID, y + 172); }
    this.caption(g, v, now, MID, small ? 764 : 728, 1500); this.row(g, v, v.players, now, 60, 1860, 1000, 170, () => 'idle');
  }
  clock(g: G2, v: View, now: number, x: number, y: number, r: number) {
    const s = Math.max(0, Math.ceil((v.until - now) / 1000)), low = s <= 10; if (low && s !== this.sec && s > 0) tick(s <= 3); this.sec = s; g.fillStyle = 'rgba(12,16,48,.95)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = low ? C.red : C.gold; g.lineWidth = 7; g.stroke(); g.fillStyle = low ? '#ffb3bd' : '#fff'; g.textAlign = 'center'; const m = Math.floor(s / 60), txt = m ? `${m}:${String(s % 60).padStart(2, '0')}` : String(s); fit(g, txt, r * 1.5, r * 0.95, 20, TEXT); g.fillText(txt, x, y + r * 0.33);
  }
  /** the strip along the top: what's going on, the pot, how many are still cold */
  top(g: G2, v: View, title: string, under: string) {
    card(g, 40, 26, 1300, 112); g.textAlign = 'left'; g.fillStyle = C.gold; fit(g, title, 1130, 54, 30); g.fillText(title, 72, 84); g.fillStyle = '#fff'; fit(g, under, 1130, 30, 22, TEXT); g.fillText(under, 72, 122);
    card(g, 1360, 26, 250, 112); gold(g, 1420, 100, 120); g.fillStyle = C.gold; font(g, 46, TEXT); g.textAlign = 'right'; g.fillText(String(v.pot), 1590, 98); card(g, 1630, 26, 250, 112); if (v.final) { g.textAlign = 'center'; g.fillStyle = C.ice; font(g, 27, TEXT); g.fillText('Cold left: ?', 1755, 92); } else for (let n = 0; n < v.colds; n++) { g.globalAlpha = n < v.left ? 1 : 0.2; heart(g, 'cold', 1755 + (n - (v.colds - 1) / 2) * 72, 82, 92); g.globalAlpha = 1; }
  }

  // ---------- the job ----------
  job(g: G2, v: View, now: number) {
    const j = v.job!, up = v.players.filter(p => !p.out), share = v.phase.k === 'share'; this.top(g, v, share ? 'How much will you share?' : JOBS[j.k].t, share ? 'Put it in the pot, or keep some back. Nobody will know who.' : JOBS[j.k].how);
    const cw = 150, ch = 140, x0 = MID - 4 * cw - 20, y0 = 196; card(g, x0 - 30, 164, 8 * cw + 100, 3 * ch + 60, 'rgba(17,23,62,.72)'); j.opened.forEach((by, n) => { const x = x0 + (n % 8) * cw + 95, y = y0 + Math.floor(n / 8) * ch + 74; this.box(g, x, y, !!by, n); if (by) head(g, this.p(v, by), x, y - 26, 34); });
    this.row(g, v, up, now, 60, 1860, 990, 260, p => ((j.got[p.rid] || 0) >= OPENS ? 'happy' : 'think')); if (share) tag(g, v.waiting ? `Waiting for ${v.waiting}` : 'Counting…', MID, 700, 700, C.gold, C.ink, 40);
    this.clock(g, v, now, 1240, 82, 46);
  }
  private box(g: G2, x: number, y: number, open: boolean, n: number) {
    const c = ['#b23a4e', '#2f7d63', '#c08a2e', '#4a5fb8'][n % 4]; if (open) { g.globalAlpha = 0.5; g.fillStyle = '#2a1d2e'; rr(g, x - 46, y - 4, 92, 46, 6); g.fill(); g.fillStyle = c; rr(g, x - 46, y + 8, 92, 40, 6); g.fill(); g.globalAlpha = 1; return; }
    g.fillStyle = c; rr(g, x - 46, y - 26, 92, 74, 8); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 46, y + 24, 92, 24); g.fillStyle = C.gold; g.fillRect(x - 8, y - 26, 16, 74); g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, x - 52, y - 36, 104, 22, 6); g.fill(); g.fillStyle = C.gold; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(x + s * 15, y - 42, 16, 9, s * 0.5, 0, 7); g.fill(); });
  }
  // ---------- the vault ----------
  /** the four dials in a row, or blanks before anybody may touch them */
  private dials(g: G2, l: number[], x: number, y: number, s: number, right = false) {
    card(g, x - s * 2.36, y - s * 0.66, s * 4.72, s * 1.62, 'rgba(12,16,48,.94)', 26, right ? C.win : C.gold); for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * s * 1.12; if (l.length) sign(g, l[i], cx, y, s); else { g.fillStyle = '#39426a'; g.beginPath(); g.arc(cx, y, s * 0.48, 0, 7); g.fill(); g.fillStyle = C.dim; g.textAlign = 'center'; font(g, s * 0.5, TEXT); g.fillText('?', cx, y + s * 0.18); } g.fillStyle = C.gold; g.textAlign = 'center'; font(g, s * 0.28, TEXT); g.fillText(String(i + 1), cx, y + s * 0.8); }
  }
  /** everybody is choosing what to say */
  clues(g: G2, v: View, now: number) {
    const j = v.job!, up = v.players.filter(p => !p.out); this.top(g, v, 'Pass on your clue', `The truth, or something else. It is on your phone.${v.waiting ? ` Waiting for ${v.waiting}.` : ''}`); this.clock(g, v, now, 1270, 82, 46); vault(g, MID, 370, 420, 0); this.dials(g, [], MID, 620, 104); this.row(g, v, up, now, 60, 1860, 990, 240, p => (j.got[p.rid] ? 'happy' : 'think'));
  }
  /** what everybody says, each with the faces of those who don't believe it. shown: whose clues have been marked wrong so far */
  private said(g: G2, v: View, x: number, y0: number, w: number, high: number, wrong: string[], done: boolean) {
    const l = v.job!.posts, cols = l.length > 4 ? 2 : 1, rows = Math.ceil(l.length / cols), cw = (w - (cols - 1) * 14) / cols, h = Math.min(150, high / rows - 12); l.forEach((q, n) => {
      const cx = x + (n % cols) * (cw + 14), cy = y0 + Math.floor(n / cols) * (h + 12), p = this.p(v, q.by), bad = wrong.includes(q.by), who = Object.keys(v.job!.doubts).filter(r => v.job!.doubts[r] === q.by); g.globalAlpha = done && !bad ? 0.62 : 1; card(g, cx, cy, cw, h, bad ? '#ffd3d0' : C.cream, 18, bad ? C.red : ''); head(g, p, cx + 54, cy + h / 2 + 2, 38); g.textAlign = 'left'; g.fillStyle = '#6a5a78'; font(g, 25, TEXT); g.fillText(p.name, cx + 106, cy + 32, cw - 116 - who.length * 40);
      g.fillStyle = C.ink; const two = cw < 700; font(g, two ? 30 : 36, TEXT); wrap(g, clueText(q.c), cx + 106, cy + (two ? 74 : 88), cw - 120, 36, 2); g.globalAlpha = 1; if (bad) tag(g, 'Wrong', cx + cw - 66, cy + 26, 120, C.red, '#fff', 26); else if (!done) who.forEach((r, i) => { const a = cx + cw - 30 - i * 40; g.fillStyle = C.red; g.beginPath(); g.arc(a, cy + 26, 21, 0, 7); g.fill(); head(g, this.p(v, r), a, cy + 27, 16); });
    });
  }
  crack(g: G2, v: View, now: number) {
    const j = v.job!, p = this.p(v, j.key), last = j.tried[j.tried.length - 1]; this.top(g, v, `${p.name} has the key`, 'Tell them the order. On your phone, tap a clue you do not believe.'); this.clock(g, v, now, 1270, 82, 48); vault(g, 390, 380, 420, 0); this.dials(g, j.dials, 390, 580, 128);
    if (last) { card(g, 90, 716, 600, 76, 'rgba(12,16,48,.94)', 18, C.red); last.code.forEach((x, i) => sign(g, x, 134 + i * 58, 754, 52)); g.textAlign = 'left'; g.fillStyle = '#fff'; font(g, 32, TEXT); g.fillText(`${last.right} of 4 were right`, 372, 765, 300); tag(g, 'One go left', 390, 830, 300, C.red, '#fff', 30); } else tag(g, 'Two goes with the key', 390, 736, 500, C.panel, C.gold, 30);
    guest(g, p, 190, 1046, 200, now, 'think', 1); tag(g, `${p.name} turns the dials`, 500, 970, 440, colour(p), '#fff', 30); this.said(g, v, 770, 166, 1110, 760, [], false); if (now < this.saying) this.caption(g, v, now, 1240, 940, 940);
  }
  opened(g: G2, v: View, now: number, t: number) {
    const j = v.job!, u = T.sec, f = j.open ? ease((t - 0.7 * u) / (1.1 * u)) : 0, bad = j.wrong.filter((_, i) => t > (3.4 + i * 0.7) * u); if (j.open) j.wrong.forEach((_, i) => this.at('w' + i, t > (3.4 + i * 0.7) * u, flip)); this.top(g, v, j.open ? 'The vault is open!' : 'The vault stays shut', j.open ? (j.wrong.length > 1 ? `${j.wrong.length} clues were wrong. Only one of them was an accident.` : j.wrong.length ? 'One clue was wrong. That could be the accident.' : 'Every clue was right. Somebody put the wrong one straight.') : `${this.p(v, j.key).name} had the key. Whose clues were wrong? Nobody knows.`);
    const shake = !j.open && t < 0.6 * u ? Math.sin(t / 18) * 7 : 0; vault(g, 390 + shake, 380, 420, f); this.dials(g, j.dials, 390, 600, 128, j.open); if (j.open) { gold(g, 390, 850, j.pot); g.textAlign = 'center'; g.fillStyle = C.gold; font(g, 60, TEXT); g.fillText(`${j.pot} gold`, 390, 785); } else { const r = j.tried[j.tried.length - 1]; if (r) tag(g, `${r.right} of 4 were right`, 390, 756, 500, C.red, '#fff', 34); }
    this.said(g, v, 770, 166, 1110, 690, bad, j.open && t > 3.4 * u); this.after(g, v, now, t, 894); this.caption(g, v, now, 1240, 940, 940);
  }
  /** what a job leaves behind it: no candles, or something useful */
  private after(g: G2, v: View, now: number, t: number, y: number) {
    const j = v.job!, b = pop((t - 4.2 * T.sec) / 400); void now; if (b <= 0) return; const m = j.spoiled ? (j.last ? '' : 'The candles are out. Tonight nobody will see an empty bed.') : j.lantern ? 'Somebody has the lantern tonight' : j.bottle ? 'Somebody has the hot water bottle tonight' : ''; if (!m) return; g.save(); g.translate(1325, y); g.scale(b, b); tag(g, m, 0, 0, 1080, j.spoiled ? '#0c1030' : C.gold, j.spoiled ? C.ice : C.ink, 36); g.restore();
  }

  // ---------- the ice crossing ----------
  choose(g: G2, v: View, now: number) {
    const j = v.job!, up = v.players.filter(p => !p.out), by = (r: string) => Object.keys(j.noms).filter(q => j.noms[q].includes(r)), y = 800; lake(g, 560); this.top(g, v, `Who carries the gold? Choose ${j.size}`, `Talk about it, then choose on your phones.${v.waiting ? ` Waiting for ${v.waiting}.` : ''}`); this.clock(g, v, now, 1270, 82, 46); const first = up.slice().sort((a, b) => by(b.rid).length - by(a.rid).length).slice(0, j.size).filter(p => by(p.rid).length).map(p => p.rid);
    const r = this.row(g, v, up, now, 60, 1860, y, 300, p => (first.includes(p.rid) ? 'happy' : 'think')); if (r) up.forEach((p, n) => { const x = r.a + r.w * n, l = by(p.rid), tall = Math.min(300, r.w * 1.3), per = Math.max(2, Math.floor((r.w - 6) / 50)); if (first.includes(p.rid)) sack(g, x + r.w * 0.34, y + 4, 84); l.forEach((q, i) => { const row = Math.floor(i / per), on = Math.min(per, l.length - row * per), a = x + ((i % per) - (on - 1) / 2) * 50, b = y - tall - 42 - row * 54; g.fillStyle = C.gold; g.beginPath(); g.arc(a, b, 26, 0, 7); g.fill(); head(g, this.p(v, q), a, b + 1, 21); }); });
    for (let i = 0; i < j.size; i++) sack(g, MID + (i - (j.size - 1) / 2) * 130, 1000, 120); tag(g, `${Math.round(300 / j.size)} gold in each sack`, MID, 1040, 600, C.navy, C.gold, 30);
  }
  crossing(g: G2, v: View, now: number, t: number) {
    const j = v.job!, u = T.sec, far = Math.min(1, t / (T.carry * 0.8)); lake(g, 380); j.crew.forEach((r, n) => { const p = this.p(v, r), x = 330 + (n - (j.crew.length - 1) / 2) * 170 + far * 620, y = 760 - Math.abs(Math.sin(now / 260 + n)) * 12; guest(g, p, x, y, 300, now, 'think', n); sack(g, x + 62, y + 6, 110); }); mist(g, 620, now, 0.35 + 0.5 * ease(t / (3 * u)), 330 + far * 620); j.crew.forEach((r, n) => { const p = this.p(v, r); tag(g, p.name, MID + (n - (j.crew.length - 1) / 2) * 330, 420, 310, colour(p), '#fff', 40); });
    this.top(g, v, 'On the ice', `They can carry the gold across, or drop it and keep some.${v.waiting ? ` Waiting for ${v.waiting}.` : ''}`); this.clock(g, v, now, 1270, 82, 46); if (now < this.saying) this.caption(g, v, now, MID, 190, 1300); else tag(g, 'Everybody else: will every sack get across?', MID, 240, 1000, C.navy, C.gold, 36); this.row(g, v, v.players.filter(p => !j.crew.includes(p.rid)), now, 60, 1860, 1000, 170, () => 'think');
  }
  /** the sacks turn up one at a time, and the ones that don't leave a hole. Nobody can tell whose was whose */
  landed(g: G2, v: View, now: number, t: number) {
    const j = v.job!, u = T.sec, got = j.size - j.lost, all = t > 3 * u; lake(g, 380); for (let i = 0; i < j.size; i++) { const at = (0.5 + i * 0.75) * u, x = MID + (i - (j.size - 1) / 2) * 420, ok = i < got; this.at('s' + i, t > at, ok ? thud : splash); if (t < at) continue; const f = Math.min(1, (t - at) / 320); if (ok) { sack(g, x, 700 - Math.sin(f * Math.PI) * 90, 210); tag(g, `${Math.round(300 / j.size)} gold`, x, 740, 260, C.gold, C.ink, 34); } else { hole(g, x, 660, 110 * f); tag(g, 'Lost', x, 740, 200, C.red, '#fff', 34); } }
    this.top(g, v, !all ? 'Did it get across?' : j.lost ? `${j.lost} of ${j.size} sacks went through the ice` : 'Every sack got across!', !all ? 'Watch the far bank.' : j.lost ? `${j.lost > 1 ? 'Some of them kept' : 'One of them kept'} the gold. They all say it was the ice.` : `${j.pot} gold in the pot.`); if (all) { const b = pop((t - 4.2 * u) / 400), m = j.spoiled ? (j.last ? '' : 'The candles are out. Tonight nobody will see an empty bed.') : j.lantern ? 'Somebody has the lantern tonight' : j.bottle ? 'Somebody has the hot water bottle tonight' : ''; if (m && b > 0) { g.save(); g.translate(MID, 330); g.scale(b, b); tag(g, m, 0, 0, 1200, j.spoiled ? '#0c1030' : C.gold, j.spoiled ? C.ice : C.ink, 40); g.restore(); } }
    this.caption(g, v, now, MID, 170, 1400); const l = [...j.crew.map(r => this.p(v, r)), ...v.players.filter(p => !j.crew.includes(p.rid))]; this.row(g, v, l, now, 60, 1860, 1000, 210, p => (!all ? 'think' : j.lost ? (j.crew.includes(p.rid) ? 'sad' : 'think') : 'happy'));
  }
  jobshow(g: G2, v: View, now: number, t: number) {
    const j = v.job!, n = Math.round(j.pot * ease((t - 300) / 1600)), a = pop((t - 2100) / 400), b = pop((t - 3300) / 400); card(g, 360, 90, 1200, 560, 'rgba(17,23,62,.93)', 30, C.gold); g.textAlign = 'center'; g.fillStyle = C.gold; font(g, 54); g.fillText('Into the pot', MID, 176); g.fillStyle = '#fff'; font(g, 150, TEXT); g.fillText(String(n), MID, 330); gold(g, MID, 408, n); g.fillStyle = C.dim; font(g, 32, TEXT); g.fillText(`${v.pot} gold altogether`, MID, 462);
    if (j.kept && a) { g.save(); g.translate(MID, 528); g.scale(a, a); tag(g, `${j.kept} gold never made it to the pot. Whose pocket is it in?`, 0, 0, 1120, C.red, '#fff', 36); g.restore(); } const f = j.lantern && j.bottle ? 'Somebody found the lantern, and somebody the hot water bottle' : j.lantern ? 'Somebody has the lantern tonight' : j.bottle ? 'Somebody has the hot water bottle tonight' : ''; if (f && b) { g.save(); g.translate(MID, 604); g.scale(b, b); tag(g, f, 0, 0, 1120, C.gold, C.ink, 34); g.restore(); }
    this.row(g, v, v.players, now, 60, 1860, 990, 280, () => (j.kept ? 'think' : 'happy'));
  }

  // ---------- the bedrooms ----------
  rooms(g: G2, v: View, now: number, t: number) {
    const k = v.phase.k, n = v.nights[v.nights.length - 1], dawn = k === 'dawn' || k === 'say' || k === 'told', fr = n.frozen ? this.p(v, n.frozen) : null, shown = k === 'told' ? Math.floor((t - T.told * 0.45) / T.tell) + 1 : 0;
    const head1 = k === 'bed' ? `Night ${n.n}` : k === 'night' ? 'Somebody is awake' : k === 'whisper' ? 'A whisper in the dark' : k === 'dawn' ? (t < 1200 ? 'Morning' : fr ? `${fr.name} froze in the night` : 'Nobody froze!') : k === 'say' ? 'What did you see?' : 'What they say they saw', wait = v.waiting ? ` Waiting for ${v.waiting}.` : '';
    const sub = k === 'bed' ? (n.dark ? 'No candles tonight. Nobody will see an empty bed.' : 'Remember who is in your room.') : k === 'night' ? `${n.dark ? 'It is too dark to see an empty bed. ' : ''}Everybody has something to do on their phone.${wait}` : k === 'whisper' ? `Somebody has been asked to turn cold.${wait}` : k === 'dawn' ? (n.heard && t > 1200 ? `The snowmen listened at the ${ROOMS[n.heard.room]} door. ${n.heard.creak ? 'It opened in the night!' : 'It stayed shut.'}` : fr && t > 1200 ? `In the ${ROOMS[n.rooms.find(r => r.who.includes(fr.rid))!.room]}.${n.dark ? ' It was too dark to see who got up.' : ''}` : n.dark && t > 1200 ? 'It was too dark to see who got up.' : '') : k === 'say' ? `If you shared a room, say on your phone if they were in bed.${wait}` : 'They may not all be telling the truth.';
    this.top(g, v, head1, sub); if (k === 'night' || k === 'say' || k === 'whisper') this.clock(g, v, now, 1270, 82, 46); if (k === 'told') for (let q = 0; q < Math.min(shown, n.says.length); q++) this.at('s' + q, true, () => said(n.says[q].empty));
    const l = n.rooms, cols = l.length > 4 ? 3 : l.length > 2 ? 2 : l.length, rows = Math.ceil(l.length / cols), gw = 20, w = Math.min(760, (1840 - gw * (cols - 1)) / cols), h = Math.min(370, 760 / rows - gw), y0 = 160 + (780 - rows * (h + gw)) / 2;
    l.forEach((r, i) => {
      const row = Math.floor(i / cols), on = row === rows - 1 ? l.length - row * cols : cols, x = Math.round(MID - (on * w + (on - 1) * gw) / 2 + (i % cols) * (w + gw)), y = Math.round(y0 + row * (h + gw)); g.save(); rr(g, x, y, w, h, 20); g.clip(); g.drawImage(bedroom(r.room, w, h, dawn), x, y); g.restore();
      if (n.heard && n.heard.creak && n.heard.room === r.room && dawn) { g.strokeStyle = C.gold; g.lineWidth = 8; rr(g, x, y, w, h, 20); g.stroke(); tag(g, 'This door opened', x + w - 170, y + 30, 300, C.gold, C.ink, 26); } else { g.strokeStyle = '#0d1236'; g.lineWidth = 8; rr(g, x, y, w, h, 20); g.stroke(); }
      card(g, x + 12, y + 10, 200, 44, 'rgba(10,14,44,.85)', 12); g.fillStyle = C.gold; g.textAlign = 'center'; fit(g, ROOMS[r.room], 184, 28, 20, TEXT); g.fillText(ROOMS[r.room], x + 112, y + 42);
      const m = r.who.length, bw = Math.min(190, (w - 40) / m - 14), bh = h * 0.6; r.who.forEach((q, z) => {
        const p = this.p(v, q), bx = x + w / 2 + (z - (m - 1) / 2) * (bw + 18), by = y + h - 40, cold = q === n.frozen && (k !== 'dawn' || t > 900); bed(g, p, bx, by, bw, bh, now, z + i, dawn, cold); tag(g, p.name, bx, by + 14, bw + 14, colour(p), '#fff', 27);
        if (k === 'told') { const s = n.says.map((a, c) => ({ a, c })).filter(a => a.a.about === q && a.c < shown); s.forEach(({ a, c }, e) => { const f = pop((t - T.told * 0.45 - c * T.tell) / 260), yy = by - bh - 22 - (s.length - 1 - e) * 46; g.save(); g.translate(bx, yy); g.scale(f, f); card(g, -104, -22, 208, 44, a.empty ? C.red : '#2f6b58', 22); head(g, this.p(v, a.by), -80, 2, 18); g.fillStyle = '#fff'; font(g, 25, TEXT); g.textAlign = 'center'; g.fillText(a.empty ? 'Bed empty!' : 'In bed', 22, 9); g.restore(); }); }
      });
    });
    if (n.dark && !dawn) { g.fillStyle = 'rgba(3,5,22,.42)'; g.fillRect(0, 150, W, H - 150); }
    const away = v.players.filter(p => p.out && p.rid !== n.frozen); if (away.length && k !== 'told') { away.forEach((p, i) => { guest(g, p, 90 + i * 92, 1062, 116, now, 'idle', i); }); if (k === 'night' && now >= this.saying) tag(g, 'The snowmen are choosing a door to listen at', 90 + away.length * 92 + 300, 1024, 620, C.panel, C.ice, 27); }
    const x0 = away.length && k !== 'told' ? 70 + away.length * 92 : 210; if (now < this.saying || (x0 === 210 && k !== 'say' && k !== 'night')) this.caption(g, v, now, (x0 + 1710) / 2, 950, 1710 - x0);
  }

  // ---------- the round table ----------
  /** last night in short: every room, who said whose bed was empty, and who is known to have been what */
  strip(g: G2, v: View, y: number) {
    const n = v.nights[v.nights.length - 1]; if (!n) return; const m = n.rooms.length, w = Math.min(420, (1840 - (m - 1) * 12) / m), x0 = MID - (m * w + (m - 1) * 12) / 2; n.rooms.forEach((r, i) => {
      const x = x0 + i * (w + 12), creak = !!n.heard && n.heard.creak && n.heard.room === r.room; card(g, x, y, w, 196, 'rgba(17,23,62,.9)', 16, creak ? C.gold : ''); g.textAlign = 'center'; g.fillStyle = creak ? C.gold : C.dim; fit(g, creak ? `${ROOMS[r.room]}: door opened` : ROOMS[r.room], w - 16, 26, 18, TEXT); g.fillText(creak ? `${ROOMS[r.room]}: door opened` : ROOMS[r.room], x + w / 2, y + 32);
      const c = r.who.length, cw = (w - 12) / c; r.who.forEach((q, z) => { const p = this.p(v, q), cx = x + 6 + cw * (z + 0.5), cy = y + 88, bad = n.says.filter(s => s.about === q && s.empty); if (q === n.frozen) { g.fillStyle = 'rgba(150,215,255,.5)'; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); } if (bad.length) { g.strokeStyle = C.red; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.stroke(); } head(g, p, cx, cy, 36); font(g, 23, TEXT); g.fillStyle = '#fff'; g.fillText(brief(g, p.name, cw - 6), cx, y + 150, cw - 6); font(g, 22, TEXT); g.fillStyle = q === n.frozen ? C.ice : bad.length ? '#ff9aa8' : C.dim; const by = bad.map(s => this.p(v, s.by).name).join(', '); g.fillText(q === n.frozen ? 'frozen' : bad.length ? `out, says ${by}` : c === 1 ? 'alone' : '', cx, y + 180, cw - 6); });
    });
  }
  /** the guests along the bottom, behind the table, with the faces of whoever has accused them over their heads */
  seats(g: G2, v: View, now: number, marks: (r: string) => string[], mood: (p: PubPlayer) => Mood) {
    const l = [...v.players.filter(p => !p.out), ...v.players.filter(p => p.out)], y = 986, r = this.row(g, v, l, now, 40, 1880, y, 224, mood); if (!r) return; const tall = Math.min(224, r.w * 1.3);
    l.forEach((p, n) => { const x = r.a + r.w * n, by = marks(p.rid); if (p.heart) heart(g, p.heart, x + r.w * 0.3, y - 34, 62); if (!by.length) return; const c = by.length > 4 ? r.w / by.length : 38; by.forEach((q, i) => { const cx = x + (i - (by.length - 1) / 2) * c; g.fillStyle = C.red; g.beginPath(); g.arc(cx, y - tall - 22, 23, 0, 7); g.fill(); if (q === 'snow') { g.fillStyle = '#fff'; font(g, 28, TEXT); g.textAlign = 'center'; g.fillText('⛄', cx, y - tall - 12); } else head(g, this.p(v, q), cx, y - tall - 21, 18); }); });
  }
  talk(g: G2, v: View, now: number) {
    const n = v.nights.length, l = v.chat.filter(c => c.night === n).slice(-4), last = l[l.length - 1]; this.top(g, v, v.final ? 'By the fire' : 'The round table', `Who is cold? Talk out loud, or point on your phone.${v.waiting ? ` ${v.waiting} not ready to vote.` : ''}`); this.clock(g, v, now, 1270, 82, 48); this.strip(g, v, 154);
    stag(g, 190, 550, 380, now, now < this.saying); 
    l.forEach((c, i) => { const p = this.p(v, c.by), y = 364 + i * 84 + (4 - l.length) * 26, new1 = c === last, col = c.k === 'accuse' ? '#ffd9d3' : c.k === 'claim' ? '#ffe9b0' : c.k === 'trust' ? '#d5f2dd' : C.cream; g.globalAlpha = new1 ? 1 : 0.82; card(g, 430, y, 1420, 76, col, 20); head(g, p, 482, y + 41, 32); g.textAlign = 'left'; g.fillStyle = '#6a5a78'; font(g, 24, TEXT); g.fillText(p.name + (p.out ? ' (snowman)' : ''), 534, y + 27); g.fillStyle = C.ink; const s = fit(g, c.t, 1280, 34, 24, TEXT); g.fillText(c.t, 534, y + 29 + s, 1290); g.globalAlpha = 1; });
    if (!l.length || now < this.saying) this.caption(g, v, now, 1140, l.length ? 644 : 480, 1420);
    this.seats(g, v, now, r => v.chat.filter(c => c.night === n && c.k === 'accuse' && c.about === r).map(c => c.by).filter((x, i, a) => a.indexOf(x) === i), p => (last && last.about === p.rid ? 'sad' : last && last.by === p.rid ? 'happy' : 'idle'));
  }
  vote(g: G2, v: View, now: number, t: number) {
    const k = v.phase.k, two = v.tied.map(r => this.p(v, r).name); this.top(g, v, k === 'vote' ? (two.length ? 'Vote again' : 'Who goes out in the snow?') : k === 'votes' ? 'The votes' : v.spin ? 'The snow globe decides' : "It's a tie", k === 'vote' ? (two.length ? `Only for ${two.join(' or ')}.` : v.final ? 'Vote on your phones.' : 'Vote on your phones. The snowmen share one vote.') + (v.waiting ? ` Waiting for ${v.waiting}.` : '') : k === 'tie' ? two.join(' or ') : 'One at a time.');
    if (k === 'vote') { stag(g, MID, 440, 520, now, now < this.saying); this.clock(g, v, now, MID + 420, 420, 110); this.caption(g, v, now, MID, 676, 1300); }
    else if (k === 'tie') { if (v.spin) globe(g, MID, 400, 190, now); else stag(g, MID, 420, 520, now, now < this.saying); this.caption(g, v, now, MID, 676, 1300); }
    else { const n = Math.max(1, v.of), cols = n > 8 ? 4 : n > 4 ? 3 : 2, w = Math.min(560, (1840 - (cols - 1) * 18) / cols), h = Math.min(150, 540 / Math.ceil(n / cols) - 16), x0 = MID - (cols * w + (cols - 1) * 18) / 2; v.cards.forEach((c, i) => { const x = x0 + (i % cols) * (w + 18), y = 166 + Math.floor(i / cols) * (h + 16), last = i === v.cards.length - 1, f = last ? pop(t / 380) : 1, to = this.p(v, c.to); g.save(); g.translate(x + w / 2, y + h / 2); g.scale(Math.max(0.03, f), 1); card(g, -w / 2, -h / 2, w, h, C.cream, 18); g.fillStyle = colour(to); rr(g, -w / 2, -h / 2, 14, h, 7); g.fill(); head(g, to, w / 2 - 62, 6, Math.min(44, h * 0.36)); g.textAlign = 'left'; g.fillStyle = '#6a5a78'; font(g, 27, TEXT); g.fillText(c.by === 'snow' ? 'The snowmen say' : `${this.p(v, c.by).name} says`, -w / 2 + 34, -h * 0.12, w - 160); g.fillStyle = C.ink; fit(g, to.name, w - 170, 46, 24, TEXT); g.fillText(to.name, -w / 2 + 34, h * 0.3); g.restore(); }); }
    this.seats(g, v, now, r => v.cards.filter(c => c.to === r).map(c => c.by), p => (v.tied.includes(p.rid) || v.cards.filter(c => c.to === p.rid).length > 1 ? 'sad' : 'think'));
  }
  /** out into the yard, and the heart */
  out(g: G2, v: View, now: number, t: number, i: TvInfo) {
    const b = v.bans[v.bans.length - 1], p = this.p(v, b.who), at = showAt(v), show = t > at, f = pop((t - at) / 450); this.at('heart', show, () => { if (b.heart === 'cold') revealCold(); else if (b.heart === 'warm') revealWarm(); else hush(); }); this.at('verdict', t > at + 0.7 * T.sec, () => this.say(v, now, i, true));
    guest(g, { ...p, out: '' }, MID, 990 - 320 * (1 - ease(t / 2200)), 430 - 230 * (1 - ease(t / 2200)), now, show ? (b.heart === 'cold' ? 'happy' : 'sad') : 'think', 1); stag(g, 250, 330, 440, now, now < this.saying); tag(g, p.name, MID, 1036, 500, colour(p), '#fff', 44);
    if (!show) { card(g, 480, 60, 960, 130, 'rgba(17,23,62,.93)', 26, C.gold); g.textAlign = 'center'; g.fillStyle = C.gold; const m = `${p.name}, show us your heart`; fit(g, m, 900, 62, 34); g.fillText(m, MID, 146); this.caption(g, v, now, 1120, 214, 1100); return; }
    if (b.heart) { const s = 330 * f; const q = g.createRadialGradient(MID, 530, 20, MID, 530, 420); q.addColorStop(0, b.heart === 'cold' ? 'rgba(130,210,255,.75)' : 'rgba(255,150,70,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(MID - 420, 110, 840, 840); heart(g, b.heart, MID, 520 + Math.sin(now / 280) * 5, s * 1.35); }
    card(g, 400, 40, 1120, 150, b.heart === 'cold' ? 'rgba(20,70,130,.95)' : b.heart ? 'rgba(130,35,30,.95)' : 'rgba(17,23,62,.95)', 26, b.heart === 'cold' ? C.ice : C.gold); g.textAlign = 'center'; g.fillStyle = '#fff'; const m = b.heart === 'cold' ? `${p.name} was cold!` : b.heart ? `${p.name} was warm` : `${p.name} is gone`; fit(g, m, 1040, 84, 40); g.fillText(m, MID, 142); this.caption(g, v, now, 1120, 206, 1100, true);
  }

  // ---------- the end ----------
  fire(g: G2, v: View, now: number, t: number) {
    const up = v.players.filter(p => !p.out), f = v.fires, on = !!f && t > 1400, red = on && !!f!.again; stag(g, MID, 260, 470, now, now < this.saying); flames(g, MID - 10, 906, on ? 380 : 330, on ? 260 : 210, now, red);
    card(g, 330, 480, 1260, 150, 'rgba(17,23,62,.93)', 26, C.gold); g.textAlign = 'center'; g.fillStyle = C.gold; const m = !f ? 'Is it over?' : !on ? 'The fire says…' : red ? 'Somebody wants to go on' : 'Everybody is content'; fit(g, m, 1180, 66, 40); g.fillText(m, MID, 552); g.fillStyle = '#fff'; font(g, 34, TEXT); g.fillText(!f ? `End it, or vote again? Choose on your phones.${v.waiting ? ` Waiting for ${v.waiting}.` : ''}` : !on ? '' : red ? `${f!.again} of ${up.length} said vote again` : 'The hearts are about to be shown', MID, 606, 1180); if (!f) this.clock(g, v, now, 1700, 556, 80);
    const L1 = up.slice(0, Math.ceil(up.length / 2)), R1 = up.slice(L1.length); this.row(g, v, L1, now, 60, 640, 990, 225, () => 'think'); this.row(g, v, R1, now, 1280, 1860, 990, 225, () => 'think'); if (now < this.saying) this.caption(g, v, now, MID, 640, 1260);
  }
  tale(v: View, t: Truth) {
    const n = (r: string) => this.p(v, r).name, N = v.nights.find(x => x.n === t.n), room = (r: string) => { const x = N && N.rooms.find(q => q.who.includes(r)); return x ? ROOMS[x.room] : 'room'; }; if (!t.by) return 'the Cold Hearts overslept'; if (t.offer) return `${n(t.by)} asked ${n(t.to)} to turn cold. ${t.yes ? 'The answer was yes!' : 'The answer was no.'}`; if (t.saved) return `${n(t.by)} came for ${n(t.to)}, but the hot water bottle saved them`;
    return t.left ? `${n(t.by)} crept out of the ${room(t.by)} and froze ${n(t.to)}` : `${n(t.by)} froze ${n(t.to)} in the next bed`;
  }
  over(g: G2, v: View, now: number, t: number, i: TvInfo) {
    const l = v.players, each = 420, all = 1200 + l.length * each, done = t > all, cold = v.winner === 'cold'; l.forEach((p, n) => this.at('h' + n, t > 1200 + n * each && t < all + 500, () => (v.hearts[p.rid] === 'cold' ? truth() : flip()))); this.at('last', done, () => { revealCold(); this.say(v, now, i, true); });
    card(g, 260, 24, 1400, 150, done ? (cold ? 'rgba(20,70,130,.95)' : 'rgba(140,60,20,.95)') : 'rgba(17,23,62,.95)', 26, done && cold ? C.ice : C.gold); g.textAlign = 'center'; g.fillStyle = '#fff'; const m = done ? (cold ? 'The Cold Hearts win!' : 'The warm hearts win!') : 'And now, the hearts'; fit(g, m, 1300, 80, 44); g.fillText(m, MID, done ? 106 : 126); if (done) { font(g, 32, TEXT); const why = v.why === 'caught' ? 'Every Cold Heart was found.' : v.why === 'outnumbered' ? 'There were as many cold as warm.' : cold ? 'There was ice at the fire.' : 'There was no ice left at the fire.'; const c = cue(v, true)!, m2 = now < this.saying ? c.t : `${why} ${v.pot} gold in the pot.`; fit(g, m2, 1340, 32, 24, TEXT); g.fillText(m2, MID, 154); }
    const w = Math.min(230, 1800 / l.length), a = MID - (w * (l.length - 1)) / 2, y = 526; l.forEach((p, n) => {
      const x = a + w * n, f = pop((t - 1200 - n * each) / 350), h = v.hearts[p.rid], won = done && (h === 'cold') === cold, gain = v.gains[p.rid], sum = gain ? gain.share + gain.pocket + gain.hunch : 0; guest(g, { ...p, out: '' }, x, y, Math.min(270, w * 1.35), now, won ? 'happy' : done ? 'sad' : 'think', n); if (f) heart(g, h, x + w * 0.27, y - 60, 104 * f); tag(g, p.name, x, y + 18, w - 8, colour(p), '#fff', 29);
      if (done) { card(g, x - w / 2 + 6, y + 42, w - 12, 80, 'rgba(12,16,48,.8)', 14); g.textAlign = 'center'; g.fillStyle = won ? C.gold : C.dim; font(g, 44, TEXT); g.fillText(String(sum), x, y + 84); font(g, 22, TEXT); const bits = [gain.pocket ? `${gain.pocket} kept` : '', gain.hunch ? `${gain.hunch} for hunches` : ''].filter(Boolean).join(', '); g.fillText(bits || (!won ? '' : p.out ? 'half share' : 'gold'), x, y + 112, w - 6); }
    });
    if (done) { const r = v.truth, cols = r.length > 2 ? 2 : 1, cw = cols > 1 ? 900 : 1300, rowsN = Math.ceil(r.length / cols), hh = rowsN > 2 ? 38 : 52; card(g, MID - (cols * cw) / 2 - 10, 660, cols * cw + 20, 62 + rowsN * hh, 'rgba(17,23,62,.93)', 22); g.fillStyle = C.gold; g.textAlign = 'center'; font(g, 30, TEXT); g.fillText('What really happened', MID, 700); r.forEach((x, n) => { const cx = MID - (cols * cw) / 2 + Math.floor(n / rowsN) * cw + 24, cy = 746 + (n % rowsN) * hh; g.textAlign = 'left'; g.fillStyle = '#fff'; const s = `Night ${x.n}: ${this.tale(v, x)}`; fit(g, s, cw - 40, 30, 21, TEXT); g.fillText(s, cx, cy, cw - 36); });
      const fw = 600, fy = 660 + 62 + rowsN * hh + 12; v.facts.forEach((q, n) => { const f = pop((t - all - 1800 - n * 700) / 350); if (f <= 0) return; const x = MID + (n - (v.facts.length - 1) / 2) * (fw + 14); g.save(); g.translate(x, fy + 56); g.scale(f, f); card(g, -fw / 2, -56, fw, 112, C.cream, 18); g.textAlign = 'center'; g.fillStyle = '#8a2f45'; font(g, 27, TEXT); g.fillText(q.h, 0, -22); g.fillStyle = C.ink; font(g, 24, TEXT); wrap(g, q.t, 0, 10, fw - 36, 30, 2); g.restore(); }); }
  }

  // ---------- the lobby ----------
  lobby(g: G2, v: View, i: TvInfo) {
    const PX = 1238, PW = 658, now = i.now, want = Math.max(+v.settings.guests, v.players.length); g.drawImage(backdrop('S9_cold', 0.3), 0, 0, W, H); g.textAlign = 'center'; g.fillStyle = C.cream; g.shadowColor = '#0a0e2c'; g.shadowBlur = 16; fit(g, 'Cold Hearts', 1100, 122, 60); g.fillText('Cold Hearts', 622, 160); g.shadowBlur = 0; font(g, 38, TEXT); g.fillStyle = '#fff'; g.fillText(`${v.colds} of the guests will have a heart of ice.`, 622, 226);
    const l = v.players, top = l.slice(0, l.length > 5 ? Math.ceil(l.length / 2) : 5), low = l.slice(top.length); this.row(g, v, top, now, 50, 1200, low.length ? 620 : 800, low.length ? 320 : 400, () => 'happy'); this.row(g, v, low, now, 50, 1200, 960, 300, () => 'happy');
    if (!l.length) { font(g, 42, TEXT); g.fillText('Nobody here yet. Scan the code to join.', 622, 600); } else if (want > l.length) { const n = want - l.length; tag(g, `${n} ${n === 1 ? 'chair' : 'chairs'} for the computers`, 622, 1036, 700, C.panel, C.dim, 30); }
    card(g, PX, 24, PW, 1030, 'rgba(17,23,62,.94)', 34);
    if (i.joinUrl) {
      g.drawImage(qrCanvas(i.joinUrl), PX + 32, 56, 240, 240); g.textAlign = 'left'; g.fillStyle = C.dim; font(g, 28, TEXT); g.fillText('Scan to join, or type', PX + 302, 92); g.fillStyle = C.gold; fit(g, i.code, 330, 92, 40, TEXT); g.fillText(i.code, PX + 298, 190); g.fillStyle = C.dim; font(g, 22, TEXT); g.fillText(i.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), PX + 302, 246, 330); font(g, 26, TEXT); g.fillText(`${v.players.length} of ${FULL} players`, PX + 302, 284);
    } else { g.textAlign = 'center'; g.fillStyle = C.dim; font(g, 32, TEXT); g.fillText('Getting a code…', PX + PW / 2, 180); }
  }
}
