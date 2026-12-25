// Quiz Race drawings: a reindeer pulling each racer's sleigh, twinkling fairy lights, the big North Pole tree,
// and snow settled on the panels. Plain Canvas 2D so it runs on anything, Xbox Edge included.

import { light, still } from '../light';

const BULBS = ['#ff4d5e', '#ffd23f', '#4dd982', '#4db8ff', '#ff8ad8', '#ffa94d'];

/** the light version's glowing things: painted once with their glow, then copied at any strength */
function lamp(g: CanvasRenderingContext2D, x: number, y: number, on: number, color: string, blur: number, size: number, shape: (c: CanvasRenderingContext2D) => void) {
  const h = blur + size, c = still(['lamp', color, blur, size].join('|'), h * 2, h * 2, c => { c.translate(h, h); c.shadowColor = c.fillStyle = color; c.shadowBlur = blur; shape(c); });
  const was = g.globalAlpha; g.globalAlpha = was * on; g.drawImage(c, x - h, y - h); g.globalAlpha = was;
}

/** a sleigh in the racer's colour, a sack of presents, and a reindeer out front. (x, y) = the sleigh's runner. */
export function drawReindeerSleigh(g: CanvasRenderingContext2D, x: number, y: number, color: string, s: number, now: number, run: number, rudolph: boolean) {
  if (light() && run <= 0) { // standing still: one picture for each sleigh
    const k = Math.round(s * 50) / 50, c = still(['sleigh', color, k].join('|'), 160 * k, 80 * k, c => sleigh(c, 45 * k, 68 * k, color, k, 0, 0, false));
    g.drawImage(c, x - 45 * k, y - 68 * k); if (rudolph) nose(g, x + 93 * k, y - 33.5 * k, k, now); return;
  }
  sleigh(g, x, y, color, s, now, run, rudolph);
}
/** Rudolph's nose, in the light version */
function nose(g: CanvasRenderingContext2D, x: number, y: number, s: number, now: number) {
  g.save(); g.translate(x, y); g.scale(s, s); lamp(g, 0, 0, 0.85 + 0.15 * Math.sin(now / 200), '#ff2a2a', 14, 3.2, c => { c.beginPath(); c.arc(0, 0, 3.2, 0, 7); c.fill(); }); g.restore();
}
function sleigh(g: CanvasRenderingContext2D, x: number, y: number, color: string, s: number, now: number, run: number, rudolph: boolean) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const gait = now / 70;
  // reindeer (drawn first so the harness sits over it)
  const rx = 62, hop = run > 0 ? Math.abs(Math.sin(gait)) * -4 * run : 0;
  g.save(); g.translate(rx, hop);
  g.strokeStyle = '#5a3a20'; g.lineWidth = 3; g.lineCap = 'round';
  const legs = [[-10, 0], [-6, 1.3], [8, 0.4], [12, 1.9]];
  for (const [lx, ph] of legs) { const sw = run > 0 ? Math.sin(gait + ph) * 7 * run : 0; g.beginPath(); g.moveTo(lx, -14); g.lineTo(lx + sw, -1); g.stroke(); }
  g.fillStyle = '#8a5a34'; g.beginPath(); g.ellipse(0, -18, 17, 8.5, 0, 0, 7); g.fill();
  g.fillStyle = '#f2e6d6'; g.beginPath(); g.ellipse(-15, -21, 4, 3, 0, 0, 7); g.fill(); // tail
  g.fillStyle = '#8a5a34'; g.beginPath(); g.moveTo(10, -22); g.lineTo(18, -34); g.lineTo(24, -31); g.lineTo(17, -18); g.closePath(); g.fill(); // neck
  g.beginPath(); g.ellipse(23, -35, 7.5, 5, 0.25, 0, 7); g.fill(); // head
  g.strokeStyle = '#d9b27a'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(20, -39); g.lineTo(16, -50); g.moveTo(17, -46); g.lineTo(12, -48); g.moveTo(22, -39); g.lineTo(25, -51); g.moveTo(24.5, -47); g.lineTo(29, -50); g.stroke(); // antlers
  g.fillStyle = '#1a1010'; g.beginPath(); g.arc(24, -37, 1.3, 0, 7); g.fill();
  if (rudolph && light()) nose(g, 31, -33.5, 1, now);
  else if (rudolph) { g.save(); g.shadowColor = '#ff2a2a'; g.shadowBlur = 14 + Math.sin(now / 200) * 5; g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(31, -33.5, 3.2, 0, 7); g.fill(); g.restore(); }
  else { g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(30.5, -33.5, 2.2, 0, 7); g.fill(); }
  g.fillStyle = '#c0283a'; g.fillRect(-2, -26, 4, 16); // harness band
  g.restore();
  // reins
  g.strokeStyle = '#e8c070'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(14, -16); g.quadraticCurveTo(38, -10 + hop, rx - 2, -18 + hop); g.stroke();
  // runner with a curl at the front
  g.strokeStyle = '#F2B441'; g.lineWidth = 3.2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-32, 0); g.lineTo(16, 0); g.bezierCurveTo(30, 0, 30, -16, 21, -15); g.stroke();
  g.lineWidth = 2.4; g.beginPath(); g.moveTo(-20, 0); g.lineTo(-18, -7); g.moveTo(6, 0); g.lineTo(6, -7); g.stroke();
  // sack of presents
  g.fillStyle = '#7a4a24'; g.beginPath(); g.ellipse(-20, -27, 11, 12, -0.2, 0, 7); g.fill();
  g.fillStyle = '#4dd982'; g.fillRect(-14, -40, 9, 8); g.fillStyle = '#ff4d5e'; g.fillRect(-27, -42, 8, 9);
  // sleigh body
  g.fillStyle = color; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-30, -24); g.quadraticCurveTo(-36, -8, -24, -7); g.lineTo(10, -7); g.quadraticCurveTo(22, -8, 20, -22); g.quadraticCurveTo(14, -16, 6, -17); g.lineTo(-18, -17); g.quadraticCurveTo(-22, -30, -30, -24); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#F2B441'; g.lineWidth = 2; g.beginPath(); g.moveTo(-28, -12); g.lineTo(14, -12); g.stroke();
  g.fillStyle = '#F2B441'; g.beginPath(); g.arc(-6, -12, 2.4, 0, 7); g.fill();
  g.restore();
}

/** a sagging string of coloured bulbs that twinkle */
export function fairyLights(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, sag: number, gap: number, now: number, r = 6) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / gap));
  const pt = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag];
  g.strokeStyle = 'rgba(20,40,30,.9)'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 24; i++) { const [x, y] = pt(i / 24); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
  for (let i = 0; i <= n; i++) {
    const [x, y] = pt(i / n), c = BULBS[i % BULBS.length];
    const on = 0.55 + 0.45 * Math.sin(now / 380 + i * 1.7) ** 2;
    if (light()) lamp(g, x, y + r * 0.9, on, c, 16, r, k => { k.beginPath(); k.ellipse(0, 0, r * 0.7, r, 0, 0, 7); k.fill(); });
    else { g.save(); g.globalAlpha = on; g.shadowColor = c; g.shadowBlur = 16 * on; g.fillStyle = c;
    g.beginPath(); g.ellipse(x, y + r * 0.9, r * 0.7, r, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#2b3b33'; g.fillRect(x - r * 0.35, y - 1, r * 0.7, r * 0.5);
  }
}

/** the big North Pole Christmas tree with twinkling lights, baubles and a shining star */
export function christmasTree(g: CanvasRenderingContext2D, x: number, base: number, h: number, now: number) {
  const w = h * 0.42;
  if (light()) g.drawImage(still(['tree', h].join('|'), w * 2 + 20, h + 20, c => treeBody(c, w + 10, h, h, w)), x - w - 10, base - h);
  else treeBody(g, x, base, h, w);
  // garlands of lights and baubles
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const t = rnd(), yy = base - h * 0.1 - t * h * 0.78, half = w * (1 - (base - h * 0.06 - yy) / (h * 0.86)) * 0.85;
    const xx = x + (rnd() * 2 - 1) * Math.max(4, half);
    const c = BULBS[i % BULBS.length], on = 0.5 + 0.5 * Math.sin(now / 300 + i * 2.3) ** 2, r = i % 3 === 0 ? 7 : 3.5;
    if (light()) { lamp(g, xx, yy, 0.5 + on * 0.5, c, 12, r, k => { k.beginPath(); k.arc(0, 0, r, 0, 7); k.fill(); }); continue; }
    g.save(); g.globalAlpha = 0.5 + on * 0.5; g.shadowColor = c; g.shadowBlur = 12 * on; g.fillStyle = c;
    g.beginPath(); g.arc(xx, yy, r, 0, 7); g.fill(); g.restore();
  }
  // star
  const sy = base - h * 0.93, sr = h * 0.075, big = 1 + 0.06 * Math.sin(now / 260);
  const star = (c: CanvasRenderingContext2D, r: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); };
  g.save(); g.translate(x, sy); g.rotate(Math.sin(now / 1500) * 0.08);
  if (light()) { g.scale(big, big); lamp(g, 0, 0, 1, '#ffd23f', 40, sr, c => star(c, sr)); }
  else { g.fillStyle = '#ffd23f'; g.shadowColor = '#ffd23f'; g.shadowBlur = 40; star(g, sr * big); }
  g.restore();
  // presents under the tree
  const gifts: [number, number, number, string][] = [[38, 34, 30, '#e0343f'], [76, 40, 36, '#3f7fe0'], [112, 28, 26, '#9b6be6']];
  for (const [dx, gw, gh, c] of gifts) {
    g.fillStyle = c; g.fillRect(x + dx - gw / 2, base - gh, gw, gh);
    g.fillStyle = '#ffd23f'; g.fillRect(x + dx - 3, base - gh, 6, gh); g.fillRect(x + dx - gw / 2, base - gh * 0.6, gw, 5);
  }
}
/** the tree with nothing on it but snow */
function treeBody(g: CanvasRenderingContext2D, x: number, base: number, h: number, w: number) {
  g.fillStyle = '#4a2e18'; g.fillRect(x - h * 0.04, base - h * 0.08, h * 0.08, h * 0.09);
  // tiers
  for (let k = 0; k < 4; k++) {
    const top = base - h * (0.3 + k * 0.2), bot = base - h * (0.06 + k * 0.19), ww = w * (1 - k * 0.22);
    const gr = g.createLinearGradient(x - ww, 0, x + ww, 0); gr.addColorStop(0, '#174d30'); gr.addColorStop(0.5, '#23744a'); gr.addColorStop(1, '#14412a');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - ww, bot);
    for (let i = 0; i <= 6; i++) { const xx = x - ww + (2 * ww * i) / 6; g.quadraticCurveTo(xx - ww / 6, bot + 10, xx, bot); }
    g.lineTo(x, top - h * 0.06); g.closePath(); g.fill();
    // snow on the tips
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 1; i <= 5; i++) { const xx = x - ww + (2 * ww * i) / 6; g.beginPath(); g.ellipse(xx, bot - 3, ww / 14, 3, 0, Math.PI, 0); g.fill(); }
  }
}

/** a soft line of settled snow along the top of a panel */
export function snowCap(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
  g.fillStyle = '#f4f7fb';
  g.beginPath(); g.moveTo(x + 20, y + 4);
  let seed = Math.round(x + w); const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let xx = x + 20; xx < x + w - 20; xx += 40) g.quadraticCurveTo(xx + 20, y - 8 - rnd() * 12, xx + 40, y + 2);
  g.lineTo(x + w - 20, y + 6); g.lineTo(x + 20, y + 6); g.closePath(); g.fill();
  // a few icicles
  g.fillStyle = 'rgba(220,240,255,.85)';
  for (let xx = x + 60; xx < x + w - 40; xx += 90 + rnd() * 80) { const l = 8 + rnd() * 18; g.beginPath(); g.moveTo(xx - 4, y + 4); g.lineTo(xx + 4, y + 4); g.lineTo(xx, y + 4 + l); g.closePath(); g.fill(); }
}

/** a sprig of holly: two leaves and three berries */
export function holly(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#2a8a4a';
  for (const a of [-0.5, 0.5 + Math.PI]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(18, 0, 18, 7, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#e0343f'; for (const [bx, by] of [[0, -4], [-6, 3], [6, 3]]) { g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill(); }
  g.restore();
}
