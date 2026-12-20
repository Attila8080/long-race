// A little theatre for the phone, used when there is no TV (a phone hosts the show and nobody
// watches on a big screen). The same 1,000 seats as the TV's House view, drawn small: the house
// dims as the show gets harder, the right number of seats light gold at a reveal, and every
// player sits in their seat as a big coloured dot: bright while still in, gold-ringed once saved,
// greyed with a cross once out. A line underneath says who is still in.
import { State, list, COLORS, stageOf, SEATS } from './engine';
import { SEAT_POS } from './render';

const GOLD = '#E8B54A', CREAM = '#F6EBD9', TEAL = '#2FE0C8', RED = '#ff5a5a';
const TEXT = 'Nunito, system-ui, sans-serif';
/** the drum roll before the seats light, as on the TV */
const ROLL = 1100, LIGHT = 2200;
// the seats span x 170..1750, y 160..1050 in TV coordinates
const X0 = 150, X1 = 1770, Y0 = 130, Y1 = 1060, VW = X1 - X0, VH = Y1 - Y0;

export class MiniHouse {
  readonly el: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private base: HTMLCanvasElement | null = null; private baseKey = '';
  private litStart = 0; private revealKey = '';
  private s: State | null = null; private me = '';
  private w = 0; private h = 0; private dpr = 1;

  constructor() {
    this.el = document.createElement('canvas'); this.el.className = 'minihouse';
    this.el.setAttribute('aria-label', 'The theatre: who is still in');
    this.g = this.el.getContext('2d')!;
    const loop = () => { try { this.frame(); } catch { /* never stop drawing */ } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  set(s: State | null, me: string) {
    this.s = s; this.me = me;
    const r = s?.cur, key = s && s.phase.k === 'reveal' && r ? 'r' + r.n + ':' + r.pid : '';
    if (key && key !== this.revealKey) this.litStart = performance.now() + ROLL;
    this.revealKey = key;
  }

  private size() {
    const w = Math.round(this.el.clientWidth), dpr = Math.min(2, devicePixelRatio || 1);
    if (!w) return false;
    const h = Math.round(w * 0.68);
    if (w !== this.w || dpr !== this.dpr) { this.w = w; this.h = h; this.dpr = dpr; this.el.width = w * dpr; this.el.height = h * dpr; this.el.style.height = h + 'px'; this.base = null; }
    return true;
  }
  private sx(x: number) { return ((x - X0) / VW) * this.w; }
  private sy(y: number) { return ((y - Y0) / VH) * (this.h - 26); }

  /** the house and its empty seats, drawn once per size and mood */
  private house(mood: number) {
    const key = this.w + 'x' + this.h + ':' + mood;
    if (this.base && this.baseKey === key) return this.base;
    const c = document.createElement('canvas'); c.width = this.w * this.dpr; c.height = this.h * this.dpr;
    const g = c.getContext('2d')!; g.scale(this.dpr, this.dpr);
    const w = this.w, h = this.h;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a0710'); bg.addColorStop(1, '#14040a');
    g.fillStyle = bg; rr(g, 0, 0, w, h, 14); g.fill();
    // the gilded fronts of the upper and dress circles
    g.strokeStyle = 'rgba(232,181,74,.55)'; g.lineWidth = 1.5;
    for (const [y, half, sag] of [[312, 520, 26], [552, 680, 34]] as const) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) { const t = i / 24, x = 960 + (t - 0.5) * half * 2; const yy = y + sag * (1 - (2 * t - 1) ** 2); if (i) g.lineTo(this.sx(x), this.sy(yy)); else g.moveTo(this.sx(x), this.sy(yy)); }
      g.stroke();
    }
    // the seats, dimmer as the show gets harder
    g.fillStyle = mood === 2 ? 'rgba(120,40,50,.45)' : mood === 1 ? 'rgba(150,50,60,.65)' : 'rgba(190,70,80,.8)';
    const k = w / VW;
    for (let i = 0; i < SEATS; i++) { const p = SEAT_POS[i]; g.beginPath(); g.arc(this.sx(p.x), this.sy(p.y), Math.max(0.9, p.r * k * 0.9), 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(232,181,74,.35)'; g.lineWidth = 1; rr(g, 0.5, 0.5, w - 1, h - 1, 14); g.stroke();
    this.base = c; this.baseKey = key; return c;
  }

  frame() {
    const s = this.s;
    if (!s || !this.el.isConnected || document.hidden || !this.size()) return;
    const g = this.g, w = this.w, h = this.h, t = performance.now(), r = s.cur;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.drawImage(this.house(r ? stageOf(r.rung) : 0), 0, 0, w, h);
    const k = w / VW;
    // tonight's figure, seat by seat
    if (s.phase.k === 'reveal' && r && r.lit.length) {
      const n = Math.max(0, Math.floor(r.lit.length * Math.min(1, (t - this.litStart) / LIGHT)));
      g.fillStyle = GOLD;
      for (let i = 0; i < n; i++) { const p = SEAT_POS[r.lit[i]]; if (!p) continue; g.beginPath(); g.arc(this.sx(p.x), this.sy(p.y), Math.max(1.1, p.r * k * 1.1), 0, 7); g.fill(); }
    }
    // the players in their seats
    const players = list(s).filter(p => p.seat >= 0);
    const R = Math.max(6, w / 46);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const p of players) {
      const at = SEAT_POS[p.seat] || SEAT_POS[0], x = this.sx(at.x), y = this.sy(at.y), col = COLORS[p.color];
      const res = s.phase.k === 'reveal' && r && t > this.litStart + LIGHT ? r.results[p.rid] : '';
      const out = p.status === 'out', saved = p.status === 'saved', mine = p.rid === this.me;
      if (res === 'right' || res === 'crowd-right') halo(g, x, y, R * 2, 'rgba(47,224,200,.4)');
      else if (res === 'wrong' || res === 'none') halo(g, x, y, R * 2, 'rgba(255,90,90,.38)');
      if (mine) { g.strokeStyle = CREAM; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R * (1.45 + 0.12 * Math.sin(t / 260)), 0, 7); g.stroke(); }
      g.globalAlpha = out ? 0.4 : 1;
      g.fillStyle = col; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
      g.strokeStyle = saved ? GOLD : 'rgba(0,0,0,.5)'; g.lineWidth = saved ? 2.5 : 1; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
      g.globalAlpha = 1;
      if (out) { g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.moveTo(x - R * 0.6, y - R * 0.6); g.lineTo(x + R * 0.6, y + R * 0.6); g.moveTo(x + R * 0.6, y - R * 0.6); g.lineTo(x - R * 0.6, y + R * 0.6); g.stroke(); }
      // a name tag above the dot
      g.font = `800 ${Math.round(R * 1.15)}px ${TEXT}`;
      const label = p.name.length > 9 ? p.name.slice(0, 8) + '…' : p.name, tw = g.measureText(label).width + 8, ty = y - R - 4;
      g.fillStyle = 'rgba(18,5,9,.82)'; rr(g, x - tw / 2, ty - R * 1.25, tw, R * 1.5, R * 0.7); g.fill();
      g.fillStyle = out ? 'rgba(246,235,217,.55)' : col; g.fillText(label, x, ty - R * 0.05);
    }
    // who is still in
    const still = players.filter(p => p.status === 'in').length, saved = players.filter(p => p.status === 'saved').length, out = players.filter(p => p.status === 'out').length;
    const line = s.phase.k === 'lobby' ? `${players.length} in their seats` : [`${still} still in`, saved ? `${saved} saved` : '', out ? `${out} out` : ''].filter(Boolean).join(' · ');
    g.font = `700 13px ${TEXT}`; g.fillStyle = still ? TEAL : CREAM; g.fillText(line, w / 2, h - 9);
  }
}

function halo(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
