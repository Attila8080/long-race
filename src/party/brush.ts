// Small brushes for pictures painted in code: shapes from path strings, two-colour shading and shiny balls.
export type G2 = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient;
/** lighter (f > 0) or darker (f < 0); c is #rrggbb */
export function shade(c: string, f: number) { const n = parseInt(c.slice(1), 16), k = (v: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return '#' + [k(n >> 16), k((n >> 8) & 255), k(n & 255)].map(v => (v < 16 ? '0' : '') + v.toString(16)).join(''); }
/** a shape from an SVG path, filled, outlined or both */
export function path(g: G2, d: string, fill: Fill, stroke = '', w = 0) { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p); } }
export function oval(g: G2, x: number, y: number, a: number, b: number, fill: Fill, rot = 0) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, Math.PI * 2); g.fill(); }
export function line(g: G2, x0: number, y0: number, x1: number, y1: number, ...cs: string[]) { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }
export function glow(g: G2, x: number, y: number, r0: number, r1: number, ...cs: string[]) { const q = g.createRadialGradient(x, y, r0, x, y, r1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }
/** something round and solid, lit from the top left */
export function round(g: G2, x: number, y: number, a: number, b: number, c: string, rot = 0) { const r = Math.max(a, b), q = g.createRadialGradient(x - a * 0.35, y - b * 0.45, r * 0.05, x, y, r * 1.12); q.addColorStop(0, shade(c, 0.42)); q.addColorStop(0.5, c); q.addColorStop(1, shade(c, -0.42)); oval(g, x, y, a, b, q, rot); }
/** a picture painted once and kept */
export function once(store: Map<string, HTMLCanvasElement>, key: string, w: number, h: number, paint: (g: G2) => void): HTMLCanvasElement {
  let c = store.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const g = c.getContext('2d'); if (g) paint(g); store.set(key, c); return c;
}
