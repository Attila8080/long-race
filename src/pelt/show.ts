// One runner's view of a zone. The TV draws one for each person, side by side; a phone with no TV draws its own.
import { rr, type G2 } from '../party/stage';
import { light, low } from '../party/light';
import { animal, ball, baroness, beast, box, HUES, INK, SIDE, sprite, thing } from './look';
import { PLACES, SH, SW, bit, photo, rnd } from './scene';
import { ARENA, HP, R, fierce, heading, mangle, pins, runner, spikes, whereIs, type Runner } from './sim';
import { along, cellOf, wrapA, type Zone } from './track';
import { zones } from './zones';
import { unpack, type Ev, type PubPlayer, type Snap, type View } from './engine';

export const DISP = "'Lilita One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export function words(g: G2, s: string, x: number, y: number, px: number, c: string, al: CanvasTextAlign = 'center', most = 1700, font = `${px}px ${DISP}`) { g.font = font; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(3, px * 0.18); g.strokeStyle = 'rgba(24,14,42,.88)'; g.strokeText(s, x, y, most); g.fillStyle = c; g.fillText(s, x, y, most); }
export const hueOf = (v: View, p: PubPlayer) => (v.sides ? SIDE[p.side] : HUES[v.players.indexOf(p) % 8]);

// ---------- the ground, made into shapes once ----------
interface Piece { x0: number; x1: number; y0: number; y1: number; loop: boolean; solid: boolean; fill: Path2D | null; bands: Path2D | null; line: Path2D; lip: Path2D }
interface Made { l: Piece[]; bits: { x: number; y: number; a: number; k: string; z: number }[] }
const made = new Map<string, Made>();
function shapes(z: Zone): Made {
  let m = made.get(z.id); if (m) return m; const l: Piece[] = [], bits: Made['bits'] = [], P = PLACES[z.id];
  for (const t of z.tracks) {
    const n = t.x.length, off = (i: number, d: number): [number, number] => [t.x[i] - Math.sin(t.a[i]) * d, t.y[i] + Math.cos(t.a[i]) * d]; let i = 0;
    while (i < n - 1) {
      const loop = !!t.loop[i + 1]; let j = i + 1; while (j < n - 1 && !!t.loop[j + 1] === loop && j - i < 44) j++; const line = new Path2D(), lip = new Path2D(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let k = i; k <= j; k++) { const [a, b] = off(k, 17), [c, d] = off(k, 5); if (k === i) { line.moveTo(a, b); lip.moveTo(c, d); } else { line.lineTo(a, b); lip.lineTo(c, d); } x0 = Math.min(x0, t.x[k]); x1 = Math.max(x1, t.x[k]); if (!t.solid || (k > 0 && k < n - 1)) { y0 = Math.min(y0, t.y[k]); y1 = Math.max(y1, t.y[k]); } }
      let fill: Path2D | null = null, bands: Path2D | null = null; if (t.solid && !loop) { fill = new Path2D(); bands = new Path2D(); const deep = y1 + 1500; let from = i; if (i > 0 && t.loop[i]) { let e = i; while (e > 0 && t.loop[e]) e--; fill.moveTo(t.x[e], deep); fill.lineTo(t.x[e], t.y[e]); x0 = Math.min(x0, t.x[e]); } else { fill.moveTo(t.x[from] - (i ? 2 : 0), deep); fill.lineTo(t.x[from] - (i ? 2 : 0), t.y[from]); } for (let k = from; k <= j; k++) fill.lineTo(t.x[k], Math.min(deep, t.y[k])); fill.lineTo(t.x[j], deep); fill.closePath(); for (const d of [130, 250, 400]) { let on = false; for (let k = Math.max(i, 1); k <= Math.min(j, n - 2); k++) { const y = t.y[k] + d + Math.sin(t.x[k] / 170 + d) * 14; if (on) bands.lineTo(t.x[k], y); else bands.moveTo(t.x[k], y); on = true; } } }
      l.push({ x0: x0 - 40, x1: x1 + 40, y0: y0 - 40, y1: t.solid && !loop ? 1e6 : y1 + 60, loop, solid: t.solid, fill, bands, line, lip }); i = j;
    }
    // something growing here and there
    if (t.solid || t.len > 900) for (let d = t.solid ? 1700 : 200, k = 0; d < t.len - (t.solid ? 1700 : 100); d += 260 + rnd(d, 2) * 420, k++) { const p = along(t, d); if (Math.abs(p.a) > 0.42 || t.loop[p.i] || t.loop[Math.max(0, p.i - 14)] || t.loop[Math.min(n - 1, p.i + 14)]) continue; if (z.things.some(q => q.k !== 'bell' && Math.abs(q.x - p.x) < 120 && Math.abs(q.y - p.y) < 200)) continue; const w = P.bits[Math.floor(rnd(d, 5) * P.bits.length)]; if (!t.solid && ['oak', 'pipe', 'coat'].indexOf(w) >= 0) continue; bits.push({ x: p.x, y: p.y + 8, a: p.a * 0.5, k: w, z: 0.9 + rnd(d, 3) * 0.35 }); }
  }
  bits.sort((a, b) => a.x - b.x); m = { l, bits }; made.set(z.id, m); return m;
}

// ---------- the distance ----------
const far = new Map<string, HTMLCanvasElement>();
function back(key: string, w: number, h: number, paint: (g: G2) => void) { let c = far.get(key); if (c) { far.delete(key); far.set(key, c); return c; } c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); paint(c.getContext('2d')!); far.set(key, c); while (far.size > 9) { const k = far.keys().next().value!, o = far.get(k)!; far.delete(k); o.width = 0; } return c; }
/** where the ground meets the sky in each zone's picture */
const LINE: Record<string, number> = { downs: 560, pier: 710, pass: 640, works: 600 };
const shots = new Map<string, HTMLImageElement>();

// ---------- what flies about ----------
interface Bit { x: number; y: number; vx: number; vy: number; r: number; t: number; far: number; c: string; k: 'dot' | 'smoke' | 'ring' | 'star' | 'bell' }
export interface Cam { x: number; y: number; lead: number; lift: number; first: boolean }
export const cam = (): Cam => ({ x: 0, y: 0, lead: 0, lift: 0, first: true });
export class Eye {
  bits: Bit[] = []; cam = cam(); says: { t: string; at: number; c: string }[] = []; shake = 0; seen = 0; bump: Record<number, number> = {}; wind = 0; /** how big the names over the others are, on the stage */ names = 24; 
  reset() { this.bits = []; this.cam = cam(); this.says = []; this.shake = 0; this.bump = {}; }
  private many(n: number, x: number, y: number, v: number, r: number, c: string[], k: Bit['k'], time = 0.5, up = 0) { if (low()) n = Math.ceil(n * 0.5); for (let i = 0; i < n && this.bits.length < (light.on ? 40 : 110); i++) { const a = Math.random() * 6.28, q = v * (0.4 + Math.random() * 0.6); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, r: r * (0.6 + Math.random() * 0.7), t: 0, far: time * (0.6 + Math.random() * 0.7), c: c[i % c.length], k }); } }
  private ring(x: number, y: number, r: number, c: string, time = 0.35) { this.bits.push({ x, y, vx: 0, vy: 0, r, t: 0, far: time, c, k: 'ring' }); }
  say(t: string, c = '#ffc84a') { this.says.push({ t, at: performance.now(), c }); if (this.says.length > 2) this.says.shift(); }
  /** something happened to the runner this view follows */
  hear(e: Ev, z: Zone) {
    const { x, y } = e, D = PLACES[z.id].dust; switch (e.k) {
      case 'bell': this.many(2, x, y, 90, 6, ['#fff6c8', '#ffc62e'], 'star', 0.35); break; case 'gold': this.many(16, x, y, 420, 12, ['#fff6c8', '#ffc62e', '#fff'], 'star', 0.9); this.ring(x, y, 150, '#ffe27a', 0.5); this.say('Golden acorn!'); break;
      case 'jump': case 'land': this.many(4, x, y + (e.k === 'land' ? 0 : R), 120, 15, [D], 'smoke', 0.4); break; case 'dash': this.many(9, x, y + 26, 300, 20, [D], 'smoke', 0.5); this.ring(x, y, 90, '#fff'); this.shake = 6; break; case 'wind': case 'roll': this.many(3, x, y + 30, 110, 14, [D], 'smoke', 0.35); break; case 'skid': this.many(1, x, y + R, 60, 14, [D], 'smoke', 0.35); break;
      case 'spring': this.ring(x, y - 40, 90, '#fff'); break; case 'pad': this.many(5, x, y - 20, 300, 9, ['#7fe0ff', '#fff'], 'star', 0.4); break; case 'bump': this.bump[e.z] = performance.now(); this.ring(x, y, 130, '#ff9fd0', 0.28); this.shake = 5; break; case 'shot': this.many(14, x, y, 460, 26, ['rgba(255,255,255,.8)', 'rgba(210,210,230,.8)'], 'smoke', 0.6); this.shake = 14; break;
      case 'smash': this.many(12, x, y, 460, 11, ['#e6ecf6', '#ffc62e', '#ff5a8a'], 'dot', 0.7); this.ring(x, y, 95, '#fff'); this.shake = 6; break; case 'crate': this.many(16, x, y, 560, 16, ['#d8567f', '#4f8fd8', '#ffe27a', '#fff3d0'], 'dot', 0.8, 160); this.shake = 10; break;
      case 'gift': this.ring(x, y, 110, '#ffe27a'); this.many(9, x, y, 320, 10, ['#ffe27a', '#fff'], 'star', 0.6); this.say(['Ten bells!', 'A shield!', 'Fast shoes!', 'Bell magnet!', 'A gust for the leader!'][e.z] || ''); break;
      case 'hurt': this.shake = 14; this.ring(x, y, 110, '#ff7a6b'); break; case 'spill': this.many(Math.min(14, e.z), x, y, 420, 17, ['#ffc62e'], 'bell', 1, 260); break; case 'shield': this.many(12, x, y, 380, 10, ['#8fe3ff', '#fff'], 'dot', 0.6); break; case 'gust': this.wind = performance.now(); this.say('A gust of wind!', '#9ae0ff'); break;
      case 'lost': this.say('Whoops!', '#ff8f7a'); break; case 'back': this.ring(x, y, 120, '#fff', 0.5); break; case 'dart': this.many(8, x, y, 200, 14, ['rgba(255,255,255,.8)'], 'smoke', 0.4); break; case 'twirl': case 'glide': this.ring(x, y + 20, 70, '#fff', 0.28); break;
      case 'boss': this.say('The Baroness von Stole!', '#e0a0ff'); break; case 'bosshit': this.shake = 18; this.many(18, x, y, 520, 13, ['#ffc62e', '#fff', '#c77dff'], 'star', 0.8); break; case 'bossdown': this.shake = 26; this.many(34, x, y, 760, 20, ['#ffc62e', '#fff', '#ff5a8a', '#c77dff'], 'bell', 1.4, 200); this.say(e.z ? 'She has run off!' : 'Got her!'); break;
      case 'fin': this.many(30, x, y - 160, 700, 13, HUES, 'dot', 1.5, 200); break;
    }
  }
  private follow(z: Zone, r: Runner, w: number, h: number, dt: number) {
    const c = this.cam, v = r.tr >= 0 ? r.g * Math.cos(r.a) : r.vx, k = (q: number) => 1 - Math.exp(-dt * q); c.lead += (Math.max(-1, Math.min(1, v / 26)) * w * 0.17 - c.lead) * k(2.6);
    let tx = r.x + c.lead - w * 0.5, ty = r.y - h * 0.58; if (r.boss && r.hp > 0) { tx = z.boss - w / 2 + (r.x - z.boss) * Math.max(0, 1 - w / 2400); ty = z.bossY - h * 0.84; }
    if (c.first || Math.abs(tx - c.x) > 2600) { c.x = tx; c.y = ty; c.first = false; } c.x += (tx - c.x) * k(r.boss && r.hp > 0 ? 5 : 16); c.y += (ty - c.y) * k(r.tr >= 0 ? 7 : r.vy < 0 ? 2 : 6); const a = r.y - h * 0.8, b = r.y - h * 0.24; c.y = Math.max(a, Math.min(b, c.y)); c.x = Math.max(-300, c.x);
  }
  /** X, Y, W, H: where on the stage. zoom: the stage's dots to one of the world's. S: the screen's dots to one of the stage's */
  draw(g: G2, zone: number, v: View, r: Runner, all: { p: PubPlayer; r: Runner }[], n: number, dt: number, X: number, Y: number, W: number, H: number, zoom: number, S: number, me: string) {
    const z = zones()[zone], P = PLACES[z.id], m = shapes(z), vw = W / zoom, vh = H / zoom, q = zoom * S; this.follow(z, r, vw, vh, dt); this.shake = Math.max(0, this.shake - dt * 50); const sx = this.shake > 1 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 1 ? (Math.random() - 0.5) * this.shake : 0;
    // whole dots of the screen, so that nothing kept has to be stretched
    const cx = Math.round((this.cam.x + sx) * q) / q, cy = Math.round((this.cam.y + sy) * q) / q, now = performance.now(); g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y);
    // ---- the distance
    const ph = photo(z.id); let im: HTMLImageElement | undefined; if (ph) { im = shots.get(z.id); if (!im) { im = new Image(); im.src = ph; shots.set(z.id, im); } if (!im.complete || !im.naturalWidth) im = undefined; }
    if (im) { const shot = im; // Attila's picture, then its reflection, and so on: the edges always meet, and it slides by as you run
      const f = Math.max((W * 0.62) / 1920, (H * 1.1) / 1080), w = Math.round(1920 * f * S), h = Math.min(Math.round(1080 * f * S), Math.round(H * 1.1 * S)), part = h / f / S, top = Math.max(0, Math.min(1080 - part, LINE[z.id] - part * 0.62)), c = back(`${z.id}${w}x${h}`, w, h, a => { const n = shot.naturalHeight / 1080; a.imageSmoothingQuality = 'high'; a.drawImage(shot, 0, top * n, shot.naturalWidth, part * n, 0, 0, w, h); });
      const drop = Math.round((h - Math.round(H * S)) * Math.max(0, Math.min(1, (r.y - cy - vh * 0.45) / (vh * 0.4)))) / S, by = Math.max(0, Math.round((cx + 300) * q * 0.13)); let i = Math.floor(by / w), x = i * w - by; for (; x < W * S; i++, x += w) if (i % 2) { g.save(); g.translate((x + w) / S, -drop); g.scale(-1, 1); g.drawImage(c, 0, 0, w / S, h / S); g.restore(); } else g.drawImage(c, x / S, -drop, w / S, h / S);
    } else { const f = Math.max(W / 1920, H / 1080), sky = back(`${z.id}${W}x${H}@${S}`, W * S, H * S, c => { c.scale(S, S); c.translate((W - 1920 * f) / 2, (H - 1080 * f) * 0.55); c.scale(f, f); c.lineCap = c.lineJoin = 'round'; P.sky(c); }); g.drawImage(sky, 0, 0, W, H); }
    const deep = z.pit.get(cellOf(r.x)) ?? r.y, up = Math.max(0, Math.min(H * 0.3, (deep - cy - vh * 0.72) * zoom * 0.16)); this.cam.lift += (up - this.cam.lift) * Math.min(1, dt * 3); const k = Math.max(0.34, Math.min(1, (H / 1080) * 0.95));
    for (const [i, name, par] of [[0, 'far', 0.07], [1, 'near', 0.2]] as const) { if (im || (i === 1 && low() && H < 400)) continue; const w = Math.round(SW * k * S), h = Math.round(SH * k * S), c = back(`${z.id}${name}${w}`, w, h, a => { a.scale(w / SW, h / SH); a.lineCap = a.lineJoin = 'round'; P[name](a); if (z.id === 'works') { const m = a.createLinearGradient(0, 0, 0, 130); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); a.globalCompositeOperation = 'destination-out'; a.fillStyle = m; a.fillRect(0, 0, SW, 130); } }), y = Math.round((H - SH * k * (i ? 0.93 : 1.08) + this.cam.lift * (i ? 1 : 0.5)) * S) / S; let x = -((((Math.round(cx * q * par) % w) + w) % w) / S); for (; x < W; x += w / S) g.drawImage(c, x, y, w / S, h / S); if (y + h / S < H) { g.fillStyle = P.dark; g.fillRect(0, y + h / S - 1, W, H - y - h / S + 1); } }
    g.scale(zoom, zoom); g.translate(-cx, -cy); const x0 = cx - 60, x1 = cx + vw + 60, y0 = cy - 60, y1 = cy + vh + 60, inX = (x: number, a: number) => x > x0 - a && x < x1 + a; g.lineJoin = g.lineCap = 'round';
    // ---- what grows, then the ground over its feet
    for (const b of m.bits) { if (b.x < x0 - 160) continue; if (b.x > x1 + 160) break; if (b.y < y0 || b.y > y1 + 260) continue; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(b.z, b.z); sprite(g, z.id + b.k, -120, -320, 240, 332, q * 0.95, a => bit(a, b.k)); g.restore(); }
    const vis = m.l.filter(p => p.x1 > x0 && p.x0 < x1 && p.y1 > y0 && p.y0 < y1), dash = z.id === 'pier' || z.id === 'works';
    for (const p of vis) if (p.fill) { g.fillStyle = P.earth; g.fill(p.fill); } g.lineWidth = 22; g.strokeStyle = P.band; if (!(low() && H < 400)) { for (const p of vis) if (p.bands) g.stroke(p.bands); const t = texture(z.id, q); if (t && !low()) { g.fillStyle = t; for (const p of vis) if (p.fill) g.fill(p.fill); } }
    for (const [w, c] of [[44, INK], [34, ''], [0, 'lip']] as const) for (const p of vis) { if (c === 'lip') { g.strokeStyle = P.lip; g.lineWidth = 9; g.stroke(p.lip); if (dash && !p.loop) { g.setLineDash([3, 46]); g.lineCap = 'butt'; g.strokeStyle = 'rgba(20,8,30,.45)'; g.lineWidth = 30; g.stroke(p.line); g.setLineDash([]); g.lineCap = 'round'; } } else { g.strokeStyle = c || (p.loop ? P.rail : p.solid ? P.turf : P.ledge); g.lineWidth = w; g.stroke(p.line); } }
    // ---- things on the way
    this.things(g, z, r, n, q, x0, x1, y0, y1, now);
    if (inX(z.finish, 200)) { const d = z.finish, y = floorAt(z, d); g.save(); g.translate(d, y); sprite(g, 'finish', -182, -432, 364, 442, q, a => thing(a, 'finish')); g.restore(); }
    // ---- everybody, me last
    for (const o of all) if (o.r !== r && inX(o.r.x, 100) && o.r.y > y0 - 100 && o.r.y < y1 + 100) { g.globalAlpha = 0.72; this.one(g, o.r, o.p, hueOf(v, o.p), n, q, now, 1); g.globalAlpha = 1; if (!o.r.lost) { const px = this.names / zoom; words(g, o.p.name, o.r.x, o.r.y - 92, px, hueOf(v, o.p), 'center', 700, `800 ${px}px ${TEXT}`); } }
    const mine = all.filter(o => o.r === r)[0]; if (mine) { const spd = r.tr >= 0 ? Math.abs(r.g) : Math.hypot(r.vx, r.vy); if (spd > 23 && !r.lost && !r.gun) this.streaks(g, r, spd, hueOf(v, mine.p), n); this.one(g, r, mine.p, hueOf(v, mine.p), n, q, now, r.inv && !r.fin && Math.floor(n / 4) % 2 ? 0.45 : 1); }
    if (r.boss && (r.hp > 0 || n - r.hitAt < 70)) this.lady(g, z, r, n, q); this.fly(g, dt, q);
    g.restore();
    if (now - this.wind < 2500 || r.slow) { g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.strokeStyle = 'rgba(235,250,255,.55)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = Y + rnd(i, 3) * H, x = X + W - ((now * (0.9 + rnd(i, 4)) + rnd(i, 5) * 2000) % (W + 400)); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 90, y - 22, x + 200, y); g.stroke(); } g.restore(); }
    void me;
  }
  private streaks(g: G2, r: Runner, spd: number, hue: string, n: number) { const a = r.tr >= 0 ? r.a + (r.g < 0 ? Math.PI : 0) : Math.atan2(r.vy, r.vx); g.save(); g.translate(r.x, r.y); g.rotate(a); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const y = -34 + i * 17, l = (spd - 14) * (5 + rnd(i + Math.floor(n / 3), 2) * 6); g.globalAlpha = 0.32; g.strokeStyle = i % 2 ? '#fff' : hue; g.lineWidth = 9 - Math.abs(i - 2) * 2; g.beginPath(); g.moveTo(-34, y); g.lineTo(-34 - l, y); g.stroke(); } g.restore(); g.globalAlpha = 1; }
  /** one runner. The pictures lean with the ground */
  private one(g: G2, r: Runner, p: PubPlayer, hue: string, n: number, q: number, now: number, alpha: number) {
    if (r.lost || r.gun) return; const f = r.f, up = r.tr >= 0, G = up ? r.g : r.vx, big = Math.abs(G); g.save(); g.translate(r.x, r.y); if (alpha < 1) g.globalAlpha = alpha;
    if (r.ball || r.wind >= 0) { g.save(); if (r.wind >= 0) { g.rotate(r.a); g.translate(0, 5); g.scale(1.08, 0.9); } g.rotate(r.wind >= 0 ? f * n * (0.4 + r.wind * 0.5) : up ? r.s / R : f * n * 0.42); sprite(g, `ball${p.who}${hue}`, -43, -43, 86, 86, q, a => ball(a, p.who, hue)); g.restore(); if (r.wind >= 0) { g.rotate(r.a); g.globalAlpha = 0.5; g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-f * (44 + ((n * 7 + i * 22) % 60)), 30 - ((n * 3 + i * 9) % 24), 7 + i * 2, 0, 7); g.fill(); } } }
    else { let pose = 'stand'; if (r.hurt) pose = 'ouch'; else if (r.fin && big < 2) pose = 'win'; else if (!up) pose = r.tk === 2 ? 'glide' : 'air'; else if (G * f < -2) pose = 'skid'; else if (big >= 17.5) pose = 'dash' + (Math.floor(n / 2) % 4); else if (big > 0.8) pose = 'run' + ((Math.floor((r.s * f) / 24) % 8) + 8) % 8; g.rotate(r.a); g.translate(0, R + 3); if (pose === 'win') g.translate(0, -Math.abs(Math.sin(n / 9)) * 26); g.scale(f, 1); sprite(g, `a${p.who}${hue}${pose}`, -92, -152, 184, 168, q, a => animal(a, p.who, hue, pose)); }
    g.restore(); g.save(); g.translate(r.x, r.y);
    if (r.shield) { g.globalAlpha = 0.28; g.fillStyle = '#8fe3ff'; g.beginPath(); g.arc(0, -8, 66 + Math.sin(now / 160) * 3, 0, 7); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = '#d6f6ff'; g.lineWidth = 4; g.stroke(); } if (r.magnet) { g.globalAlpha = 0.5; g.strokeStyle = '#ff7a8a'; g.lineWidth = 4; const s = (now / 700) % 1; g.beginPath(); g.arc(0, 0, 300 * (1 - s), 0, 7); g.stroke(); } if (r.shoes && n % 5 === 0) this.many(1, r.x, r.y + 30, 40, 12, ['#ffe27a'], 'star', 0.4); g.restore(); g.globalAlpha = 1;
  }
  private things(g: G2, z: Zone, r: Runner, n: number, q: number, x0: number, x1: number, y0: number, y1: number, now: number) {
    const l = z.things; let lo = 0, hi = l.length; while (lo < hi) { const k = (lo + hi) >> 1; if (l[k].x < x0 - 800) lo = k + 1; else hi = k; }
    const at = (x: number, y: number, a: number, key: string, name: string, p = 0) => { const b = box(name, p); g.save(); g.translate(x, y); if (a) g.rotate(a); sprite(g, key, b[0], b[1], b[2], b[3], q, c => thing(c, name, p)); g.restore(); };
    for (let i = lo; i < l.length && l[i].x < x1 + 200; i++) {
      const t = l[i], got = r.got[i]; if (t.y < y0 - 200 || t.y > y1 + 240) { if (t.k !== 'fan') continue; } switch (t.k) {
        case 'bell': if (got === undefined) { const s = Math.sin(now / 260 + t.x / 90); let bx = t.x, by = t.y; if (r.magnet) { const d = Math.hypot(r.x - bx, r.y - by); if (d < 420) { const u = (1 - d / 420) * 0.4; bx += (r.x - bx) * u; by += (r.y - by) * u; } } at(bx, by, s * 0.22, 'bell', 'bell'); } break;
        case 'gold': if (got === undefined) at(t.x, t.y + Math.sin(now / 300) * 8, 0, 'gold', 'gold'); break; case 'spring': { const u = got !== undefined ? n - got : 99; g.save(); g.translate(t.x, t.y); g.rotate(t.a + (t.p ? 0.28 : 0)); g.scale(1, u < 14 ? 1 + Math.sin(u / 3) * 0.5 * (1 - u / 14) : 1); sprite(g, 'spring', -56, -56, 112, 64, q, c => thing(c, 'spring')); g.restore(); break; }
        case 'pad': at(t.x, t.y + 2, t.a, 'pad', 'pad'); break; case 'spike': { const o = spikes(t, n); g.save(); g.beginPath(); g.rect(t.x - t.p / 2 - 10, t.y - 90, t.p + 20, 94); g.clip(); at(t.x, t.y + (1 - o) * 56, 0, 'spike' + t.p, 'spike', t.p); g.restore(); if (t.q) { g.fillStyle = INK; g.fillRect(t.x - t.p / 2 - 6, t.y - 5, t.p + 12, 9); } break; }
        case 'bump': { const u = this.bump[i] ? (now - this.bump[i]) / 260 : 9; g.save(); g.translate(t.x, t.y); const s = u < 1 ? 1 + 0.2 * Math.sin(u * 3.14) : 1; g.scale(s, s); at(0, 0, 0, 'bump' + t.p, 'bump', t.p); g.restore(); break; }
        case 'crate': if (got === undefined) at(t.x, t.y + 3, t.a, 'crate' + t.p, 'crate', t.p); break; case 'gift': if (got === undefined) at(t.x, t.y + 3, t.a, 'gift' + t.p, 'gift', t.p); break;
        case 'gun': { const a = Math.atan2(t.q, t.p), u = r.gun && r.gi === i ? 1 - r.gun / 34 : 0; at(t.x, t.y, 0, 'gun', 'gun'); at(t.x + (u ? (Math.random() - 0.5) * 7 * u : 0) - Math.cos(a) * u * 16, t.y - 62 - Math.sin(a) * u * 16, a, 'barrel', 'barrel'); break; }
        case 'fan': g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; for (let k = 0; k < (low() ? 4 : 8); k++) { const u = (now / 900 + rnd(k, 2)) % 1, x = t.x - t.p / 2 + 24 + rnd(k, 3) * (t.p - 48), y = t.y - 30 - u * (t.q - 60); g.globalAlpha = Math.sin(u * 3.14) * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(u * 9 + k) * 16, y - 36, x, y - 74); g.stroke(); } g.globalAlpha = 1; at(t.x, t.y, 0, 'fan' + t.p, 'fan', t.p); break;
        case 'belt': if (t.q) { g.save(); rr(g, t.x - 6, t.y - 3, t.p + 12, 24, 12); g.fillStyle = INK; g.fill(); g.clip(); g.fillStyle = '#5f6d8c'; g.fillRect(t.x, t.y + 1, t.p, 15); g.strokeStyle = '#ffc84a'; g.lineWidth = 6; const o = (((n * t.q) % 60) + 60) % 60, d = Math.sign(t.q) * 9; for (let x = t.x - 60 + o; x < t.x + t.p + 60; x += 60) { g.beginPath(); g.moveTo(x - d, t.y + 1); g.lineTo(x, t.y + 8); g.lineTo(x - d, t.y + 16); g.stroke(); } g.restore(); } break;
        case 'walk': case 'fly': case 'pin': { if (got !== undefined) break; const w = whereIs(t, n), step = Math.floor(n / (t.k === 'fly' ? 5 : 9)) % 2; g.save(); g.translate(w.x, w.y + 3); if (t.k !== 'pin') g.scale(heading(t, n), 1); sprite(g, t.k + step, -60, -100, 120, 112, q, c => beast(c, t.k, step)); g.restore(); break; }
      }
    }
  }
  private lady(g: G2, z: Zone, r: Runner, n: number, q: number) {
    const m = mangle(z, r, r.hp > 0 ? n : r.hitAt), hit = n - r.hitAt < 30, gone = r.hp > 0 ? 0 : (n - r.hitAt) / 70; for (const p of pins(z, r, n)) { g.save(); g.translate(p.x, p.y); sprite(g, 'droppin', -18, -44, 36, 76, q, c => thing(c, 'pin')); g.restore(); }
    g.save(); g.translate(m.x + gone * 900, m.y - gone * 700 + Math.sin(n / 11) * 5); g.rotate(Math.sin(n / 23) * 0.06 + (hit ? Math.sin(n) * 0.12 : 0) + gone * 5); for (const s of [-1, 1]) { g.fillStyle = 'rgba(230,240,255,.5)'; g.beginPath(); g.ellipse(s * 122, -22, 9, 58 * Math.abs(Math.sin(n * 0.9 + s)) + 6, 0, 0, 7); g.fill(); } sprite(g, 'lady' + (hit ? 1 : 0), -130, -200, 260, 260, q, c => baroness(c, hit)); g.restore(); if (r.hp > 0) for (let i = 0; i < HP; i++) { g.fillStyle = INK; g.beginPath(); g.arc(m.x - 45 + i * 30, m.y + 84, 12, 0, 7); g.fill(); g.fillStyle = i < r.hp ? '#ff5a8a' : '#5a4a6a'; g.beginPath(); g.arc(m.x - 45 + i * 30, m.y + 84, 8, 0, 7); g.fill(); }
    if (r.hp > 0) for (const s of [-1, 1]) { const x = z.boss + s * (ARENA + 20); g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.moveTo(x, z.bossY); g.lineTo(x, z.bossY - 760); g.stroke(); g.strokeStyle = '#ffc84a'; g.lineWidth = 12; g.setLineDash([40, 34]); g.lineDashOffset = -n * 2; g.stroke(); g.setLineDash([]); }
  }
  private fly(g: G2, dt: number, q: number) {
    this.bits = this.bits.filter(b => (b.t += dt) < b.far); for (const b of this.bits) { const k = b.t / b.far; if (b.k === 'dot' || b.k === 'bell') b.vy += 1300 * dt; b.vx *= 1 - dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.min(1, (1 - k) * 1.6); g.fillStyle = g.strokeStyle = b.c;
      if (b.k === 'bell') { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 9); g.scale(0.8, 0.8); sprite(g, 'bell', -26, -34, 52, 62, q, c => thing(c, 'bell')); g.restore(); } else if (b.k === 'dot') { g.beginPath(); g.arc(b.x, b.y, b.r * (1 - k * 0.5), 0, 7); g.fill(); } else if (b.k === 'smoke') { g.globalAlpha = (1 - k) * 0.6; g.beginPath(); g.arc(b.x, b.y, b.r * (0.7 + k), 0, 7); g.fill(); } else if (b.k === 'ring') { g.lineWidth = 11 * (1 - k) + 1; g.beginPath(); g.arc(b.x, b.y, b.r * (0.3 + 0.7 * Math.sqrt(k)), 0, 7); g.stroke(); }
      else { const s = b.r * (1 - k * 0.4); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + b.t * 4, d = i % 2 ? s * 0.34 : s * 1.3; g.lineTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); } g.fill(); } } g.globalAlpha = 1;
  }
  /** words over the middle of a view */
  shout(g: G2, x: number, y: number, px: number, most: number) { const now = performance.now(); this.says = this.says.filter(s => now - s.at < 1500); this.says.forEach((s, i) => { const t = (now - s.at) / 1500; g.globalAlpha = Math.min(1, (1 - t) * 3); words(g, s.t, x, y - i * px * 1.2 - t * px * 0.4, px * (t < 0.08 ? 0.7 + t * 4 : 1), s.c, 'center', most); g.globalAlpha = 1; }); }
}
export function floorAt(z: Zone, x: number): number { let y = 0; for (const t of z.tracks) if (t.solid && x >= t.x[0] && x <= t.x[t.x.length - 1]) for (let i = 2; i < t.x.length - 1; i++) if (!t.loop[i] && t.x[i - 1] <= x && t.x[i] >= x) y = t.y[i]; return y; }
const tex = new Map<string, CanvasPattern | null>();
function texture(id: string, q: number): CanvasPattern | null { const k = id + q.toFixed(2); if (tex.has(k)) return tex.get(k)!; if (tex.size > 12) tex.clear(); const c = document.createElement('canvas'), s = Math.max(24, Math.round(256 * q)); c.width = c.height = s; const g = c.getContext('2d')!; g.scale(s / 256, s / 256); g.lineCap = 'round'; PLACES[id].tile(g); const p = g.createPattern(c, 'repeat'); try { p && p.setTransform(new DOMMatrix([256 / s, 0, 0, 256 / s, 0, 0])); } catch { /* an old TV: a plainer cliff */ tex.set(k, null); return null; } tex.set(k, p); return p; }

// ---------- everybody else, from what the hosting phone sends ----------
export class Feed {
  private held: { at: number; d: Snap }[] = []; rs: Record<string, Runner> = {}; private stop = -1; last: Snap | null = null; private evn = 0; fresh: Ev[] = [];
  hear(d: any, at: number) { if (!d || !d.p || typeof d.n !== 'number') return; const h = this.held, z = h[h.length - 1]; if (z && (at < z.at || d.a !== z.d.a || d.n < z.d.n)) h.length = 0; h.push({ at, d }); if (h.length > 6) h.shift(); if (d.a !== this.stop) { this.stop = d.a; this.rs = {}; this.evn = 0; } if (!this.last) this.evn = d.e.length ? d.e[d.e.length - 1].n : 0; this.last = d; for (const e of d.e) if (e.n > this.evn) { this.evn = e.n; this.fresh.push(e); } if (this.fresh.length > 30) this.fresh.splice(0, 15); }
  forget() { this.held = []; this.rs = {}; this.last = null; this.stop = -1; this.fresh = []; this.evn = 0; }
  /** the race's step at that moment */
  step(now: number) { const z = this.held[this.held.length - 1]; return z ? z.d.n + Math.min(20, ((now - z.at) / 1000) * 60) : 0; }
  /** everybody, a touch late and smoothly. shadow: also take the bells they run through, for a TV that only watches */
  at(z: Zone, now: number, shadow: boolean): Record<string, Runner> {
    const h = this.held; if (!h.length) return this.rs; const t = now - 130; let i = h.findIndex(x => x.at > t); if (i < 0) i = h.length - 1; const b = h[i], a = h[Math.max(0, i - 1)], k = b === a ? 1 : Math.max(0, Math.min(1.6, (t - a.at) / (b.at - a.at)));
    for (const rid of Object.keys(b.d.p)) { const q = b.d.p[rid], p = a.d.p[rid] || q, r = this.rs[rid] || (this.rs[rid] = runner(z)); if (!unpack(z, r, [...q, 0, 0])) continue; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 900) { r.x = p[0] + (q[0] - p[0]) * k; r.y = p[1] + (q[1] - p[1]) * k; r.a = p[5] + wrapA(q[5] - p[5]) * k; } if (q[6] & 512) r.fin = 1; if (q[11] < (r as any).was) { r.hitAt = Math.round(this.step(now)); } (r as any).was = q[11];
      if (shadow) for (const j of z.near.get(cellOf(r.x)) || []) { if (r.got[j] !== undefined) continue; const o = z.things[j], w = whereIs(o, b.d.n), d = Math.hypot(w.x - r.x, w.y - (o.k === 'bell' || o.k === 'gold' ? 0 : 36) - r.y); if (d < 95 && (o.k === 'bell' || o.k === 'gold' || o.k === 'gift' || ((o.k === 'walk' || o.k === 'fly' || o.k === 'crate') && fierce(r)))) r.got[j] = b.d.n; } }
    return this.rs;
  }
}
