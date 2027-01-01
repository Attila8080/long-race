// A gamepad on a phone, for games played in real time: a thumbstick on the left, up to four buttons on the right, and a slot for a picture when there is no TV.
// It says as little as it can, because the relay counts messages and throws a phone out above 30 a second: a button at once, the stick only when it has moved
// to another of its few places, and nothing at all while nothing changes. The link delivers in order and loses nothing, so nothing needs saying twice.
// n counts how often each button has been pressed, so a tap too quick to be seen as held still arrives.
import { B, addTaker, pads, type Xpad } from '../xbox';
export interface PadButton { id: string; label: string; colour: string; /** the biggest, under the thumb */ main?: boolean; /** its buttons on an Xbox controller, by number (src/xbox.ts), the one to show first. Worked out from its place unless told */ xbox?: number[] }
/** x: right is +1. y: up is +1. b: buttons held now, the first is bit 1, the next 2, 4 and 8. n: presses so far of each, from 0 to 99 and round again */
export interface PadMsg { k: 'pad'; x: number; y: number; b: number; n: number[] }

/** what a phone sent, checked. Null when it makes no sense */
export function readPad(a: any, buttons: number): PadMsg | null {
  const one = (q: unknown): q is number => typeof q === 'number' && isFinite(q) && Math.abs(q) <= 1.01, int = (q: unknown, m: number) => typeof q === 'number' && q % 1 === 0 && q >= 0 && q < m;
  if (!a || a.k !== 'pad' || !one(a.x) || !one(a.y) || !int(a.b, 1 << buttons) || !Array.isArray(a.n) || a.n.length !== buttons || !a.n.every((q: unknown) => int(q, 100))) return null;
  return { k: 'pad', x: Math.max(-1, Math.min(1, a.x)), y: Math.max(-1, Math.min(1, a.y)), b: a.b, n: a.n.slice() };
}
/** how many presses there have been since */
export const pressed = (now: number, was: number) => (now - was + 100) % 100;

// ---------- the same buttons on an Xbox controller ----------
/** which of a controller's buttons do what. Triggers and bumpers double for the main ones; a button that means left or right is on that side */
export function keysFor(l: PadButton[], taps = false): number[][] {
  const one = (b: PadButton, i: number): number[] => b.xbox || (b.id === 'left' ? [B.x, B.lb, B.lt, ...(taps ? [B.left] : [])] : b.id === 'right' ? [B.b, B.rb, B.rt, ...(taps ? [B.right] : [])] : taps ? [B.a, B.y]
    : l.some(q => q.id === 'left') ? [B.a, B.y] : l.length === 1 ? [B.a, B.x, B.b, B.y, B.rt] : l.length === 2 ? [[B.a, B.rt], [B.x, B.b, B.lt]][i] : [[B.a], [B.x, B.rt], [B.b, B.y], [B.rb, B.lb, B.lt]][i]);
  return l.map(one);
}
export const face = (k: number) => ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'][k] || '';
/** a lean as the game wants it: in so many places each way, or four ways only */
export function shape(x: number, y: number, step: number, four: boolean): [number, number] {
  if (four) { const on = Math.max(Math.abs(x), Math.abs(y)) > 0.35, flat = Math.abs(x) >= Math.abs(y); return [on && flat ? Math.sign(x) : 0, on && !flat ? Math.sign(y) : 0]; }
  const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * step) / step || 0; return [q(x), q(y)];
}

export interface PadOpts { buttons: PadButton[]; /** how many places the stick has each way: 1 is still or full, 2 adds half way. 4 unless told */ notches?: number; /** four ways only, like an old arcade stick: whichever way it leans most, all the way */ four?: boolean; /** only presses matter, for games of quick taps: no stick, nothing is sent when a button is let go, and three buttons stand as go, left thumb, right thumb */ taps?: boolean; /** the ☰ button was pressed; without this there is none */ menu?: () => void }

const /** ms between places of the stick */ STICK = 80, /** and between any two messages */ LEAST = 34, R = 54;
const CSS = `#pad{position:fixed;left:0;top:0;width:100%;height:100%;z-index:8;background:var(--bg,#111);display:none;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#pad.on{display:block}
#pad .pview{position:absolute;left:0;top:0;width:100%}#pad .pzone{position:absolute;left:0;bottom:0;width:50%;height:100%;touch-action:none}
#pad .pring{position:absolute;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;border:3px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);pointer-events:none;box-sizing:border-box}#pad .pknob{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:rgba(255,255,255,.82);box-shadow:0 4px 10px rgba(0,0,0,.4)}
#pad .pbtns{position:absolute;right:calc(10px + var(--sar,0px));bottom:calc(26px + var(--sab,0px));width:210px;height:232px;touch-action:none}
#pad .pb{position:absolute;width:88px;height:88px;border-radius:50%;padding:0;color:#fff;font:800 17px/1.05 Nunito,sans-serif;background:var(--c);border:3px solid rgba(255,255,255,.55);box-shadow:0 5px 0 rgba(0,0,0,.38);touch-action:none;text-shadow:0 1px 3px rgba(0,0,0,.6);pointer-events:none;display:flex;align-items:center;justify-content:center}#pad .pb.down{transform:translateY(4px) scale(.95);box-shadow:none;filter:brightness(1.3)}
#pad .pmenu{position:absolute;right:calc(10px + var(--sar,0px));top:calc(10px + var(--sat,0px));width:46px;height:46px;border-radius:50%;padding:0;color:#fff;font:800 20px Nunito,sans-serif;background:rgba(10,8,24,.6);border:2px solid rgba(255,255,255,.4)}
#pad.xb .pb::after{content:attr(data-x);position:absolute;right:-4px;top:-4px;min-width:26px;height:26px;padding:0 4px;box-sizing:border-box;border-radius:13px;background:#fff;color:#111;font:800 15px/26px Nunito,sans-serif;text-align:center;text-shadow:none}#pad.xb .pring{opacity:.5}
@media (orientation:landscape){#pad .pview{height:100%}#pad .pbtns{bottom:calc(12px + var(--sab,0px))}#pad .pb{opacity:.86}}`;
/** middles of the buttons in their box: two, three or four of them */
const SPOTS: Record<number, [number, number][]> = { 1: [[130, 150]], 2: [[142, 100], [52, 160]], 3: [[142, 66], [52, 118], [142, 166]], 4: [[156, 116], [48, 116], [102, 46], [102, 186]] };

export class Pad {
  /** the controller paired to this phone, if there is one */ private gp: Xpad | null = null; private keysX: number[][];
  el = document.createElement('div'); view = document.createElement('div');
  private ring = document.createElement('div'); private knob = document.createElement('div'); private btns: HTMLElement[] = [];
  private s = { x: 0, y: 0, id: -1, x0: 0, y0: 0 }; private on = new Map<number, number>(); private keys: Record<string, boolean> = {};
  private n: number[]; private was = ''; private at = 0; private timer: any = null; private shown = false;
  readonly buttons: PadButton[]; private step: number; private four: boolean; private taps: boolean; private spots: () => [number, number][];
  /** send: called with each change. into: an element of the game's own to live in, see-through, so that its picture shows behind; else it covers the page */
  constructor(o: PadOpts, private send: (m: PadMsg) => void, into?: HTMLElement) {
    const buttons = (this.buttons = o.buttons), menu = o.menu; this.step = o.notches || 4; this.four = !!o.four; this.taps = !!o.taps;
    this.keysX = keysFor(buttons, this.taps); addTaker(p => this.take(p, menu), () => { if (this.gp && !pads().some(q => q.i === this.gp!.i)) { this.gp = null; this.el.classList.remove('xb'); this.change(); } }); this.n = buttons.map(() => 0); if (!document.getElementById('padcss')) { const c = document.createElement('style'); c.id = 'padcss'; c.textContent = CSS; document.head.appendChild(c); }
    const e = this.el, zone = document.createElement('div'), box = document.createElement('div'); e.id = 'pad'; this.view.className = 'pview'; zone.className = 'pzone'; box.className = 'pbtns'; this.ring.className = 'pring'; this.knob.className = 'pknob'; this.ring.appendChild(this.knob);
    [this.view, this.ring, zone, box].forEach(x => e.appendChild(x)); if (o.taps) { this.ring.style.display = zone.style.display = 'none'; box.style.width = 'auto'; box.style.left = 'calc(10px + var(--sal,0px))'; }
    this.spots = () => { if (!o.taps) return SPOTS[buttons.length]; const w = box.clientWidth || innerWidth - 20; return innerWidth > innerHeight ? [[w - 172, 90], [70, 150], [w - 66, 150]] : [[w / 2, 66], [66, 150], [w - 66, 150]]; }; const at = this.spots();
    buttons.forEach((b, i) => { const k = document.createElement('div'), z = b.main ? 100 : 88; k.className = 'pb'; k.textContent = b.label; k.dataset.b = b.id; k.style.setProperty('--c', b.colour); k.style.left = at[i][0] - z / 2 + 'px'; k.style.top = at[i][1] - z / 2 + 'px'; k.style.width = k.style.height = z + 'px'; box.appendChild(k); this.btns.push(k); });
    if (menu) { const m = document.createElement('button'); m.className = 'pmenu'; m.textContent = '☰'; m.setAttribute('aria-label', 'Menu'); m.onclick = menu; e.appendChild(m); }
    const s = this.s; zone.addEventListener('pointerdown', q => { if (s.id >= 0) return; s.id = q.pointerId; s.x0 = q.clientX; s.y0 = q.clientY; s.x = s.y = 0; try { zone.setPointerCapture(q.pointerId); } catch { /* */ } this.paint(); });
    zone.addEventListener('pointermove', q => { if (q.pointerId !== s.id) return; let x = (q.clientX - s.x0) / R, y = (q.clientY - s.y0) / R; const l = Math.hypot(x, y); if (l > 1.2) { s.x0 += (x - (x / l) * 1.2) * R; s.y0 += (y - (y / l) * 1.2) * R; } if (l > 1) { x /= l; y /= l; } s.x = x; s.y = -y; this.change(); });
    // a finger may slide from one button to the next, and rest between two to press both of neither: the nearest counts
    const near = (q: PointerEvent) => { const r = box.getBoundingClientRect(), x = q.clientX - r.left, y = q.clientY - r.top; let b = -1, d = 78; this.spots().forEach((p, i) => { const k = Math.hypot(x - p[0], y - p[1]); if (k < d) { d = k; b = i; } }); return b; };
    const touch = (q: PointerEvent, first: boolean) => { if (!first && !this.on.has(q.pointerId)) return; const b = near(q), old = this.on.get(q.pointerId); if (b < 0 || b === old) return; const held = [...this.on.values()].includes(b); this.on.set(q.pointerId, b); if (!held) this.n[b] = (this.n[b] + 1) % 100; this.change(); };
    box.addEventListener('pointerdown', q => { q.preventDefault(); try { box.setPointerCapture(q.pointerId); } catch { /* */ } touch(q, true); }); box.addEventListener('pointermove', q => touch(q, false));
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, q => { const id = (q as PointerEvent).pointerId; if (id === s.id) { s.id = -1; s.x = s.y = 0; this.change(); } if (this.on.delete(id)) this.change(); });
    e.addEventListener('touchmove', q => q.preventDefault(), { passive: false }); e.addEventListener('contextmenu', q => q.preventDefault());
    // a keyboard, for trying things out: arrows, and Z X C V for the buttons
    const key = (d: boolean) => (q: KeyboardEvent) => { if (!this.shown || q.repeat) return; const i = 'zxcv'.indexOf(q.key.toLowerCase()); if (i < 0 && !/^Arrow/.test(q.key)) return; q.preventDefault(); if (i >= 0 && d && i < this.n.length) this.n[i] = (this.n[i] + 1) % 100; this.keys[q.key.toLowerCase()] = d; this.change(); };
    addEventListener('keydown', key(true)); addEventListener('keyup', key(false)); addEventListener('blur', () => this.let()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.let(); });
    addEventListener('resize', () => this.paint()); if (into) e.style.background = 'none'; (into || document.body).appendChild(e);
  }
  /** a controller paired to this phone plays as well as the glass does, and can be swapped for it at any moment */
  private take(p: Xpad, menu?: () => void) {
    if (!this.shown) return false; if (this.gp && this.gp.i !== p.i && pads().some(q => q.i === this.gp!.i)) return true; // one controller to a phone
    if (!this.gp) { this.btns.forEach((b, i) => { b.dataset.x = face(this.keysX[i][0]); }); this.el.classList.add('xb'); }
    const was = this.gp, hit = p.hit.some(h => h); this.gp = p;
    if (menu && p.hit[B.menu]) { menu(); return true; }
    this.keysX.forEach((l, i) => { if (l.some(k => p.hit[k])) this.n[i] = (this.n[i] + 1) % 100; }); if (!was || hit || p.x !== was.x || p.y !== was.y || p.held.some((h, k) => h !== was.held[k])) this.change(); return true;
  }
  /** everything goes back to rest */
  private let() { this.s.id = -1; this.s.x = this.s.y = 0; this.on.clear(); this.keys = {}; this.gp = null; this.change(); }
  show(on: boolean) { if (on === this.shown) return; if (!on) this.let(); this.shown = on; this.el.className = on ? 'on' : ''; if (on) this.paint(); if (on) { this.was = ''; this.change(); } }
  hide() { this.show(false); }
  get showing() { return this.shown; }
  /** write something else on a button */
  label(i: number, t: string) { if (this.btns[i].textContent !== t) this.btns[i].textContent = t; }
  /** how it is held this very moment, before anything is sent */
  now(): PadMsg {
    const K = this.keys; let b = 0; this.on.forEach(i => { b |= 1 << i; }); 'zxcv'.split('').forEach((c, i) => { if (K[c] && i < this.n.length) b |= 1 << i; });
    const gp = this.gp; if (gp) this.keysX.forEach((l, i) => { if (l.some(k => gp.held[k])) b |= 1 << i; });
    const [x, y] = shape(this.s.x + (K.arrowright ? 1 : 0) - (K.arrowleft ? 1 : 0) + (gp ? gp.x : 0), this.s.y + (K.arrowup ? 1 : 0) - (K.arrowdown ? 1 : 0) + (gp ? gp.y : 0), this.step, this.four);
    return { k: 'pad', x, y, b, n: this.n.slice() };
  }
  private change() {
    this.paint(); if (!this.shown) return; const m = this.now(); if (this.taps) m.x = m.y = m.b = 0; const k = JSON.stringify(m); if (k === this.was) return;
    const t = performance.now(), press = m.b + '|' + m.n, still = !m.x && !m.y, wait = this.at + (press !== this.lastPress || still ? LEAST : STICK) - t;
    if (wait > 0) { clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = null; this.change(); }, wait); return; }
    clearTimeout(this.timer); this.timer = null; this.at = t; this.was = k; this.lastPress = press; this.send(m);
  }
  private lastPress = '';
  private paint() {
    const s = this.s, kx = s.id < 0 && this.gp ? this.gp.x : s.x, ky = s.id < 0 && this.gp ? this.gp.y : s.y, h = innerHeight, w = innerWidth, x = s.id >= 0 ? s.x0 : Math.min(100, w * 0.24), y = s.id >= 0 ? s.y0 : h - 128; this.ring.style.left = x + 'px'; this.ring.style.top = y + 'px'; this.knob.style.transform = `translate(${kx * R}px,${-ky * R}px)`;
    const held = this.now().b, at = this.taps ? this.spots() : null; this.btns.forEach((b, i) => { b.classList.toggle('down', !!(held & (1 << i))); if (at) { const r = this.buttons[i].main ? 50 : 44; b.style.left = at[i][0] - r + 'px'; b.style.top = at[i][1] - r + 'px'; } });
  }
}
