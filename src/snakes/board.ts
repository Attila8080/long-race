// The board, drawn in code so it is sharp at any size: on the TV and on every phone.
// Ten rows of ten, square 1 bottom left, snaking up to 100 top left. Ladders are wooden; snakes are striped
// with googly eyes. Tokens hop square to square, climb ladders and ride snakes down.

import { State, LADDERS, SNAKES, squareKind, tokenAt, list, COLORS, SIZE } from './engine';

const TILE = ['#FFF3D6', '#F4C7C3', '#CDEBD3', '#CFE3F7', '#E8D9F6'];
const SNAKE_COL: [string, string][] = [['#3FA34D', '#F2D14B'], ['#D7263D', '#2b1a10'], ['#8E5BD9', '#F28C28'], ['#2F9BFF', '#F4F1EA'], ['#F28C28', '#3a2a10'], ['#0F8F7A', '#B8F2E6'], ['#C2185B', '#FFD6E8'], ['#556B2F', '#E0D080'], ['#6D4C41', '#F0C080'], ['#1565C0', '#FFD54F']];

/** the centre of square n (1-100) on a board at (x, y), size wide. Square 0 is the start, just off the bottom left */
export function cellXY(n: number, x: number, y: number, size: number) {
  const c = size / 10;
  if (n <= 0) return { x: x - c * 0.62, y: y + size - c / 2 };
  const i = Math.min(SIZE, n) - 1, row = Math.floor(i / 10), col = row % 2 ? 9 - (i % 10) : i % 10;
  return { x: x + col * c + c / 2, y: y + (9 - row) * c + c / 2 };
}
/** a fractional square (part way through a hop) */
function between(sq: number, x: number, y: number, size: number) {
  const a = Math.floor(sq), f = sq - a, p = cellXY(a, x, y, size);
  if (f < 0.001) return p;
  const q = cellXY(a + 1, x, y, size);
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f };
}

/** the wiggly line of a snake from its head (top) to its tail, in board-relative units of one square */
const snakeCache = new Map<number, { x: number; y: number }[]>();
function snakeLine(head: number): { x: number; y: number }[] {
  let pts = snakeCache.get(head);
  if (pts) return pts;
  const a = cellXY(head, 0, 0, 10), b = cellXY(SNAKES[head], 0, 0, 10);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const waves = Math.max(1.5, Math.round(len / 1.6) / 2 + 0.5), amp = Math.min(0.42, 0.18 + len * 0.03), N = 48;
  pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = Math.sin(t * Math.PI * 2 * waves) * amp * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) * (1 - t * 0.35);
    pts.push({ x: a.x + dx * t + nx * w, y: a.y + dy * t + ny * w });
  }
  snakeCache.set(head, pts); return pts;
}

let cache: { key: string; c: HTMLCanvasElement } | null = null;
/** the board itself (squares, ladders, snakes), drawn once per size and reused */
export function drawBoard(g: CanvasRenderingContext2D, x: number, y: number, size: number, res = 1) {
  const px = Math.round(size * res), key = String(px);
  if (!cache || cache.key !== key) {
    const c = document.createElement('canvas'); c.width = px; c.height = px;
    paint(c.getContext('2d')!, px); cache = { key, c };
  }
  g.drawImage(cache.c, x, y, size, size);
}

function paint(g: CanvasRenderingContext2D, size: number) {
  const c = size / 10;
  g.fillStyle = '#5a3a1e'; rr(g, 0, 0, size, size, c * 0.18); g.fill();
  for (let n = 1; n <= 100; n++) {
    const p = cellXY(n, 0, 0, size), k = n - 1, row = Math.floor(k / 10), col = k % 10;
    g.fillStyle = TILE[(row * 3 + col) % TILE.length];
    g.fillRect(p.x - c / 2 + 1, p.y - c / 2 + 1, c - 2, c - 2);
  }
  for (const [a, b] of Object.entries(LADDERS)) ladder(g, +a, b, size);
  let i = 0;
  for (const h of Object.keys(SNAKES)) snake(g, +h, size, SNAKE_COL[i++ % SNAKE_COL.length]);
  // numbers and the special squares go on top, so a snake or ladder never hides them
  for (let n = 1; n <= 100; n++) {
    const p = cellXY(n, 0, 0, size);
    g.fillStyle = 'rgba(255,250,240,.75)'; g.fillRect(p.x - c / 2 + 2, p.y - c / 2 + 2, c * (n >= 100 ? 0.4 : n >= 10 ? 0.3 : 0.18), c * 0.27);
    g.fillStyle = 'rgba(40,25,10,.55)'; g.font = `800 ${Math.round(c * 0.24)}px Nunito, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText(String(n), p.x - c / 2 + c * 0.08, p.y - c / 2 + c * 0.06);
    const k = squareKind(n);
    if (k === 'question' || k === 'joker' || k === 'event') badge(g, k, p.x + c * 0.06, p.y + c * 0.08, c * 0.27);
    if (n === 100) { g.font = `${Math.round(c * 0.42)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏆', p.x + c * 0.08, p.y + c * 0.1); }
  }
}

function badge(g: CanvasRenderingContext2D, k: 'question' | 'joker' | 'event', x: number, y: number, r: number) {
  g.save(); g.translate(x, y);
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = r * 0.4; g.shadowOffsetY = r * 0.12;
  if (k === 'joker') {
    g.fillStyle = '#8E5BD9'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.48 : r * 1.05; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.12; g.stroke();
  } else {
    g.fillStyle = k === 'question' ? '#F2B441' : '#D7263D'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.12; g.stroke();
    g.fillStyle = k === 'question' ? '#3a2200' : '#fff'; g.font = `900 ${Math.round(r * 1.35)}px Fredoka, Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(k === 'question' ? '?' : '!', 0, r * 0.08);
  }
  g.restore();
}

function ladder(g: CanvasRenderingContext2D, from: number, to: number, size: number) {
  const c = size / 10, a = cellXY(from, 0, 0, size), b = cellXY(to, 0, 0, size);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len * c * 0.2, ny = dx / len * c * 0.2;
  const sx = a.x + dx * -0.02, sy = a.y + dy * -0.02, ex = b.x + dx * 0.02, ey = b.y + dy * 0.02;
  g.save(); g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = c * 0.11;
  for (const s of [1, -1]) { g.beginPath(); g.moveTo(sx + nx * s + c * 0.06, sy + ny * s + c * 0.08); g.lineTo(ex + nx * s + c * 0.06, ey + ny * s + c * 0.08); g.stroke(); }
  const rungs = Math.max(2, Math.floor(len / (c * 0.38)));
  for (let i = 1; i < rungs; i++) {
    const t = i / rungs, mx = sx + (ex - sx) * t, my = sy + (ey - sy) * t;
    g.strokeStyle = '#7a4a1f'; g.lineWidth = c * 0.07; g.beginPath(); g.moveTo(mx + nx, my + ny); g.lineTo(mx - nx, my - ny); g.stroke();
    g.strokeStyle = '#c98f4f'; g.lineWidth = c * 0.03; g.beginPath(); g.moveTo(mx + nx, my + ny - c * 0.015); g.lineTo(mx - nx, my - ny - c * 0.015); g.stroke();
  }
  for (const s of [1, -1]) {
    g.strokeStyle = '#8a5526'; g.lineWidth = c * 0.1; g.beginPath(); g.moveTo(sx + nx * s, sy + ny * s); g.lineTo(ex + nx * s, ey + ny * s); g.stroke();
    g.strokeStyle = '#d9a066'; g.lineWidth = c * 0.035; g.beginPath(); g.moveTo(sx + nx * s - c * 0.015, sy + ny * s - c * 0.015); g.lineTo(ex + nx * s - c * 0.015, ey + ny * s - c * 0.015); g.stroke();
  }
  g.restore();
}

function snake(g: CanvasRenderingContext2D, head: number, size: number, [body, stripe]: [string, string]) {
  const c = size / 10, k = size / 10, pts = snakeLine(head).map(p => ({ x: p.x * k, y: p.y * k })), n = pts.length;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // shadow, then the body tapering to the tail
  const seg = (from: number, to: number, w: number, col: string, dx = 0, dy = 0) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[from].x + dx, pts[from].y + dy);
    for (let i = from + 1; i <= to; i++) g.lineTo(pts[i].x + dx, pts[i].y + dy); g.stroke();
  };
  const width = (i: number) => c * (0.3 - 0.22 * (i / (n - 1)));
  for (let i = 0; i < n - 1; i++) seg(i, i + 1, width(i), 'rgba(0,0,0,.25)', c * 0.06, c * 0.08);
  for (let i = 0; i < n - 1; i++) seg(i, i + 1, width(i), body);
  for (let i = 2; i < n - 2; i += 3) seg(i, i + 1, width(i) * 0.75, stripe);
  for (let i = 0; i < n - 1; i++) seg(i, i + 1, width(i) * 0.25, 'rgba(255,255,255,.22)', -c * 0.03, -c * 0.03);
  // head
  const h = pts[0], d = pts[2], ang = Math.atan2(h.y - d.y, h.x - d.x);
  g.translate(h.x, h.y); g.rotate(ang);
  g.strokeStyle = '#E8453C'; g.lineWidth = c * 0.03; g.beginPath(); g.moveTo(c * 0.18, 0); g.lineTo(c * 0.34, 0); g.lineTo(c * 0.4, -c * 0.05); g.moveTo(c * 0.34, 0); g.lineTo(c * 0.4, c * 0.05); g.stroke();
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, c * 0.24, c * 0.19, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = c * 0.02; g.stroke();
  for (const s of [1, -1]) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(c * 0.04, s * c * 0.09, c * 0.07, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(c * 0.07, s * c * 0.09, c * 0.035, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/** every token, where it is right now (hopping, climbing or sliding during a move) */
export function drawTokens(g: CanvasRenderingContext2D, s: State, x: number, y: number, size: number, now: number, me = '') {
  const c = size / 10, r = c * 0.27;
  const players = list(s), spots: Record<string, { x: number; y: number; lift: number }> = {};
  const bySq = new Map<number, string[]>();
  for (const p of players) { const t = tokenAt(s, p.rid, now); if (t.slide || t.hop || t.sq % 1) continue; const k = t.sq; bySq.set(k, [...(bySq.get(k) || []), p.rid]); }
  for (const p of players) {
    const t = tokenAt(s, p.rid, now);
    let pos: { x: number; y: number }, lift = 0;
    if (t.slide) {
      const e = t.slide.t < 0.5 ? 2 * t.slide.t * t.slide.t : 1 - (-2 * t.slide.t + 2) ** 2 / 2;
      if (t.slide.kind === 'ladder') { const a = cellXY(t.slide.from, x, y, size), b = cellXY(t.slide.to, x, y, size); pos = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }; lift = 0.15; }
      else { const pts = snakeLine(t.slide.from), i = Math.min(pts.length - 1, e * (pts.length - 1)), j = Math.floor(i), f = i - j, q = pts[Math.min(pts.length - 1, j + 1)];
        pos = { x: x + (pts[j].x + (q.x - pts[j].x) * f) * size / 10, y: y + (pts[j].y + (q.y - pts[j].y) * f) * size / 10 }; lift = 0.1; }
    } else {
      pos = between(t.sq, x, y, size); lift = t.hop * 0.55;
      const same = bySq.get(t.sq);
      if (same && same.length > 1) { const i = same.indexOf(p.rid), n = same.length, a = (i / n) * Math.PI * 2 - Math.PI / 2, d = c * (n > 4 ? 0.26 : 0.2); pos = { x: pos.x + Math.cos(a) * d, y: pos.y + Math.sin(a) * d }; }
    }
    spots[p.rid] = { ...pos, lift };
  }
  // the moving token and this phone's own token are drawn last, on top
  const order = players.slice().sort((a, b) => (a.rid === s.turn.pid ? 1 : 0) - (b.rid === s.turn.pid ? 1 : 0) || (a.rid === me ? 1 : 0) - (b.rid === me ? 1 : 0));
  const small = players.length > 4 ? 0.8 : 1;
  for (const p of order) {
    const sp = spots[p.rid], rad = r * small * (p.rid === s.turn.pid && s.phase.k !== 'lobby' ? 1.12 : 1), up = sp.lift * c;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sp.x + rad * 0.15, sp.y + rad * 0.55, rad * (1 - sp.lift * 0.3), rad * 0.42 * (1 - sp.lift * 0.3), 0, 0, Math.PI * 2); g.fill();
    const cy = sp.y - up;
    const grad = g.createRadialGradient(sp.x - rad * 0.35, cy - rad * 0.4, rad * 0.1, sp.x, cy, rad);
    grad.addColorStop(0, '#fff'); grad.addColorStop(0.25, COLORS[p.color]); grad.addColorStop(1, shade(COLORS[p.color]));
    g.fillStyle = grad; g.beginPath(); g.arc(sp.x, cy, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = p.rid === me ? '#fff' : 'rgba(20,10,0,.7)'; g.lineWidth = Math.max(1.5, rad * (p.rid === me ? 0.2 : 0.1)); g.stroke();
    g.fillStyle = p.color === 7 || p.color === 3 ? '#2a1a00' : '#fff'; g.font = `800 ${Math.round(rad * 1.05)}px Fredoka, Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.name.slice(0, 1).toUpperCase(), sp.x, cy + rad * 0.06);
  }
}
function shade(hex: string) { const n = parseInt(hex.slice(1), 16), f = 0.55; return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`; }
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** a die face with pips */
export function drawDie(g: CanvasRenderingContext2D, x: number, y: number, s: number, n: number, col = '#fff', pip = '#1a1a1a', tilt = 0) {
  g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(tilt);
  g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, -s / 2 + s * 0.06, -s / 2 + s * 0.08, s, s, s * 0.18); g.fill();
  g.fillStyle = col; rr(g, -s / 2, -s / 2, s, s, s * 0.18); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = s * 0.03; g.stroke();
  const P: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  g.fillStyle = pip;
  for (const [a, b] of P[Math.max(1, Math.min(6, n))] || []) { g.beginPath(); g.arc(a * s * 0.26, b * s * 0.26, s * 0.085, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
