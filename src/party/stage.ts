// The TV's canvas: a 1920x1080 stage scaled to fit any screen, the join block with its QR code, and small drawing helpers.
import qrcode from 'qrcode-generator';
import { bed, playMusic, quietly } from './audio';
import { showing } from './start';
import { light } from './light';
import { quality } from '../quality';
import type { PartyView, TvGame, TvInfo } from './types';
export const W = 1920, H = 1080;
export type G2 = CanvasRenderingContext2D;

export function rr(g: G2, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** wrapped text at the current font and alignment; returns the lines used */
export function wrap(g: G2, text: string, x: number, y: number, w: number, lh: number, max = 9): number {
  const lines: string[] = []; let line = '';
  for (const wd of text.split(/\s+/)) { const t = line ? line + ' ' + wd : wd; if (line && g.measureText(t).width > w) { lines.push(line); line = wd; } else line = t; }
  if (line) lines.push(line);
  const out = lines.slice(0, max); if (lines.length > max) out[max - 1] += '…';
  out.forEach((l, i) => g.fillText(l, x, y + i * lh, w)); return out.length;
}
let qr: { text: string; c: HTMLCanvasElement } | null = null;
export function qrCanvas(text: string) {
  if (qr && qr.text === text) return qr.c;
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), c = document.createElement('canvas'), px = 8; c.width = c.height = (n + 4) * px;
  const b = c.getContext('2d')!; b.fillStyle = '#fff'; b.fillRect(0, 0, c.width, c.height); b.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) b.fillRect((x + 2) * px, (y + 2) * px, px, px);
  qr = { text, c }; return c;
}

/** a TV's picture is at most this wide, in dots. Never less than the screen has: words have to stay sharp, and a smaller picture was hardly quicker to draw */
const WIDE = 1920;
/** pictures a second */
const rate = () => (quality.high ? 30 : 20);

export class Stage<V extends PartyView> {
  g: G2; scale = 1; ox = 0; oy = 0; last = performance.now();
  constructor(public cv: HTMLCanvasElement, public game: TvGame<V>, public get: () => { v: V | null; info: Omit<TvInfo, 'dt'>; netError: string }) {
    (window as any).__stage = this; light.on = true; this.g = cv.getContext('2d')!; addEventListener('resize', () => this.resize()); this.resize();
  }
  private gone = new Map<string, number>();
  /** milliseconds between pictures, and spent on each */
  gap = 0; work = 0;
  report() { return `${this.gap ? Math.round(1000 / this.gap) : 0} a second, ${this.work.toFixed(0)} ms each, ${this.cv.width} × ${this.cv.height}`; }
  resize() {
    const d = Math.min(devicePixelRatio || 1, WIDE / innerWidth), c = this.cv;
    c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d);
    this.scale = Math.min(c.width / W, c.height / H); this.ox = (c.width - W * this.scale) / 2; this.oy = (c.height - H * this.scale) / 2; light.scale = this.scale;
  }
  start() { let due = 0; const loop = (t: number) => { requestAnimationFrame(loop); if (t < due - 4) return; due = Math.max(due + 1000 / Math.max(rate(), this.game.rate?.() || 0), t); this.frame(); this.work += (performance.now() - this.last - this.work) * 0.05; }; requestAnimationFrame(loop); }
  frame() {
    const g = this.g, t = performance.now(), dt = Math.min(0.05, (t - this.last) / 1000), { v, info, netError } = this.get(); if (t - this.last < 1000) this.gap += (t - this.last - this.gap) * 0.05; this.last = t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0d0813'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy); g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
    const tune = showing && showing.music || (v && this.game.music ? this.game.music(v) : null); if (tune) playMusic(tune); if (v && !showing && this.game.air && !info.fx) bed(this.game.air(v));
    if (v && !showing) { const paint = () => this.game.draw(g, v, { ...info, dt }); if (info.fx) quietly(paint); else paint(); if (!netError) this.back(g, v, info.code); }
    if (netError) { g.fillStyle = '#7a1626'; rr(g, 560, 12, 800, 50, 25); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 24px Nunito, sans-serif'; g.fillText(netError, 960, 45, 760); }
  }
  /** a phone has dropped out of a game: for a while, how to get back in */
  private back(g: G2, v: V, code: string) {
    const now = performance.now(), off = v.phase.k === 'lobby' || v.phase.k === 'over' ? [] : v.players.filter(p => !p.bot && !p.online);
    this.gone.forEach((_, r) => { if (!off.some(p => p.rid === r)) this.gone.delete(r); }); off.forEach(p => { if (!this.gone.has(p.rid)) this.gone.set(p.rid, now); });
    const late = off.filter(p => { const s = now - this.gone.get(p.rid)!; return s > 4000 && s < 120000; }); if (!late.length || !code) return;
    const t = `${late.length > 1 ? late.length + ' phones' : late[0].name} dropped out. Get back in with code ${code}`; g.save(); g.font = '700 26px Nunito, sans-serif'; g.textAlign = 'center';
    const w = Math.min(1000, g.measureText(t).width + 60); g.fillStyle = 'rgba(20,10,30,.94)'; rr(g, 960 - w / 2, 10, w, 52, 26); g.fill(); g.strokeStyle = '#e8b657'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.fillText(t, 960, 45, w - 40); g.restore();
  }
}
/** a name for a narrow space, in the font already set: the first part of a long one reads better than all of it squashed */
export function brief(g: G2, name: string, w: number): string {
  if (g.measureText(name).width <= w * 1.12) return name; const first = name.split(' ')[0]; return first.length > 1 ? first : name;
}
