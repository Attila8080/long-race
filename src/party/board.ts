// The TV's picture on a phone, for a game with no TV: the same drawing code, cropped to the part that matters right now so
// that it can be read at arm's length. A tap shows the whole stage, turned sideways to fill the phone.
import { W, H } from './stage';
import { playMusic, quietly, bed } from './audio';
import { prefs, setPref } from '../soundprefs';
import type { PartyView, Rect, TvGame, TvInfo } from './types';

const ALL: Rect = [0, 0, W, H];
const KEY = 'party.speaker';
/** how much of the phone's height the picture may take, so that the player's own screen always shows below it */
const TALL = 0.46;

export class Board {
  el = document.createElement('div'); cv = document.createElement('canvas'); hint = document.createElement('span'); g: CanvasRenderingContext2D;
  /** no TV anywhere, so this phone has to show the game itself */
  on = false; full = false;
  /** there is a TV, but it leaves the effects to the phones: nothing to see here, only to hear. fxOn: this player hasn't switched theirs off */
  fx = false; fxOn = true;
  speaker: boolean;
  private v: PartyView | null = null; private acts = 0; private seen: Rect = ALL; private size = ''; private drawn = 0; private last = performance.now(); private shown = 0;
  /** loud: does this phone make the TV's sounds too, until its player says otherwise? */
  constructor(public tv: TvGame, public info: () => Omit<TvInfo, 'dt'>, loud: boolean, private busy: (() => boolean) | null) {
    this.g = this.cv.getContext('2d')!; this.el.id = 'pboard'; this.el.hidden = true; this.hint.textContent = '⤢'; this.el.appendChild(this.cv); this.el.appendChild(this.hint);
    this.el.setAttribute('role', 'button'); this.el.setAttribute('aria-label', 'The game board. Tap to fill the screen'); this.el.onclick = () => { this.full = !this.full; };
    // The hosting phone is the only thing in the room with any sound, so it starts with it on, whatever was switched off on another day or beside a TV.
    // Switched off here, it stays off for this sitting (a reload, the next game), and the Settings button says so
    let kept: string | null = null; try { kept = sessionStorage.getItem(KEY); localStorage.removeItem(KEY); } catch { /* private mode */ }
    this.speaker = kept ? kept === '1' : loud; if (loud && this.speaker && !prefs.on) setPref('on', true);
    const loop = () => { const t = performance.now(); if (t - this.drawn >= (this.el.hidden ? 90 : 30)) { this.drawn = t; this.frame(t); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  setSpeaker(on: boolean) { this.speaker = on; try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch { /* */ } if (!on) this.hush(); }
  setFx(on: boolean) { this.fxOn = on; if (!on) this.hush(); }
  private hush() { this.tv.hush?.(); playMusic([]); bed({}); try { speechSynthesis.cancel(); } catch { /* no speech here */ } }
  /** the newest view. What only this player may know is taken out first, so the picture is the one a TV would show */
  show(v: PartyView | null, on: boolean, fx = false) {
    if ((this.on && !on) || (this.fx && !fx)) this.hush(); this.on = on; this.fx = fx && !on;
    if (v) { const pub: any = { ...v }; delete pub.you; this.v = pub; } else this.v = null;
  }
  /** the player's own screen has changed. When it starts asking for something, the full-size picture gets out of the way */
  acting(app: HTMLElement, what = '[data-a^="g-"]:not([disabled]):not([data-a="g-tab"]),input') { const n = app.querySelectorAll(what).length; if (n > this.acts) this.full = false; this.acts = n; }

  /** follow the action across the stage smoothly; a picture of another shape is simply the next picture */
  private glide(to: Rect, dt: number): Rect {
    const r = this.seen, e = r[2] === to[2] && r[3] === to[3] ? Math.min(1, dt * 5) : 1; return (this.seen = [r[0] + (to[0] - r[0]) * e, r[1] + (to[1] - r[1]) * e, to[2], to[3]]);
  }
  private frame(t: number) {
    const dt = Math.min(0.1, (t - this.last) / 1000), v = this.v; this.last = t;
    if (!v || (!this.on && !this.fx)) { this.el.hidden = true; this.full = false; return; }
    const a = document.activeElement, typing = !!a && a.tagName === 'INPUT', info = this.info();
    const part = !this.on || v.phase.k === 'lobby' || typing ? null : this.tv.frame ? this.tv.frame(v, { rid: info.rid || '', now: info.now, busy: this.busy ? this.busy() : this.acts > 0 }) : ALL;
    if (!part) this.full = false; this.el.hidden = !part; this.el.className = this.full ? 'full' : '';
    // out of sight it is still drawn, very small: that is what plays the sounds and keeps the picture's own memory straight
    const d = Math.min(2, devicePixelRatio || 1), r = this.full || !part ? ALL : this.glide(part, dt); let w = 32, h = 18, s: number, turn = false;
    if (part && this.full) { w = innerWidth; h = innerHeight; turn = h > w; s = turn ? Math.min(h / W, w / H) : Math.min(w / W, h / H); }
    else if (part) { w = Math.min(document.documentElement.clientWidth, 640); s = Math.min(w / r[2], (innerHeight * TALL) / r[3]); h = Math.round(r[3] * s); }
    else s = w / W;
    if (part) this.shown += dt; this.hint.className = this.shown > 10 || h < 80 ? 'off' : ''; // the hint would sit on some games' clocks, so it is only there at first
    const c = this.cv, g = this.g, k = `${w}x${h}x${d}`;
    if (k !== this.size) { this.size = k; c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0d0813'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'alphabetic';
    const z = s * d;
    if (turn) g.setTransform(0, z, -z, 0, (c.width + H * z) / 2, (c.height - W * z) / 2);
    else g.setTransform(z, 0, 0, z, (c.width - r[2] * z) / 2 - r[0] * z, (c.height - r[3] * z) / 2 - r[1] * z);
    g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip();
    const paint = () => this.tv.draw(g, v, { ...info, dt, quiet: this.fx || !this.speaker }); if (this.fx) { if (this.fxOn) paint(); else quietly(paint); } else if (this.speaker) { if (this.tv.music) playMusic(this.tv.music(v)); if (this.tv.air) bed(this.tv.air(v)); paint(); } else quietly(paint);
    g.restore();
  }
}
