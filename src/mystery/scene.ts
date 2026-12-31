// Mistletoe Manor's start screen: the house on Christmas night, painted in code until art/S1_manor.webp is there.
// Moon and house on the right; the left third stays dark for the title. Someone is at an upstairs window.
import type { StartScene } from '../party/start';
type G2 = CanvasRenderingContext2D;
/** the same "random" picture every time */
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function poly(g: G2, p: number[], c: string | CanvasGradient) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
function glow(g: G2, x: number, y: number, r: number, c: string, a: number) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.4, `rgba(${c},${a * 0.35})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function down(g: G2, y0: number, y1: number, ...cs: string[]) { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; }

function pine(g: G2, x: number, y: number, h: number, body: string, snow: string) {
  const w = h * 0.23;
  g.fillStyle = body; g.fillRect(x - h * 0.02, y - h * 0.08, h * 0.04, h * 0.1);
  for (let i = 5; i >= 0; i--) {
    const top = y - h + i * h * 0.145, b = top + h * 0.27, s = w * (0.3 + i * 0.14);
    g.fillStyle = body; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + s * 0.4, b - h * 0.06, x + s, b); g.quadraticCurveTo(x, b - h * 0.045, x - s, b); g.quadraticCurveTo(x - s * 0.4, b - h * 0.06, x, top); g.fill();
    if (snow) { g.fillStyle = snow; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + s * 0.4, b - h * 0.06, x + s, b); g.quadraticCurveTo(x + s * 0.45, b - h * 0.075, x + s * 0.12, b - h * 0.1); g.quadraticCurveTo(x + s * 0.12, b - h * 0.17, x, top); g.fill(); }
  }
}
function window1(g: G2, x: number, y: number, w: number, h: number, lit: number, arch = false) {
  const path = (o: number) => { g.beginPath(); if (arch) { g.moveTo(x - o, y + h + o); g.lineTo(x - o, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + o, Math.PI, 0); g.lineTo(x + w + o, y + h + o); g.closePath(); } else g.rect(x - o, y - o, w + o * 2, h + o * 2); };
  if (lit) glow(g, x + w / 2, y + h / 2, h * 1.5, '255,176,84', 0.36 * lit);
  g.fillStyle = '#171022'; path(5); g.fill();
  g.fillStyle = lit ? down(g, y, y + h, '#ffe9ae', '#ffc05c', '#e8822e') : down(g, y, y + h, '#3b4a78', '#1d2342'); g.globalAlpha = lit ? 0.75 + lit * 0.25 : 1; path(0); g.fill(); g.globalAlpha = 1;
  if (lit) { g.fillStyle = 'rgba(140,34,40,.8)'; g.beginPath(); g.moveTo(x, y + (arch ? w / 2 : 0)); g.lineTo(x + w * 0.32, y + (arch ? 2 : 0)); g.quadraticCurveTo(x + w * 0.24, y + h * 0.5, x + 2, y + h * 0.72); g.fill(); g.beginPath(); g.moveTo(x + w, y + (arch ? w / 2 : 0)); g.lineTo(x + w * 0.68, y + (arch ? 2 : 0)); g.quadraticCurveTo(x + w * 0.76, y + h * 0.5, x + w - 2, y + h * 0.72); g.fill(); }
  g.fillStyle = '#171022'; g.fillRect(x + w / 2 - 1.5, y, 3, h); for (let i = 1; i < 3; i++) g.fillRect(x, y + h * i / 3 - 1, w, 2.5);
  g.fillStyle = '#e9efff'; g.beginPath(); g.ellipse(x + w / 2, y + h + 6, w / 2 + 9, 5, 0, 0, 7); g.fill();
}
function roof(g: G2, x: number, y: number, w: number, h: number, inset: number) {
  poly(g, [x - 16, y, x + inset, y - h, x + w - inset, y - h, x + w + 16, y], down(g, y - h, y, '#f4f7ff', '#c3cfee', '#93a3d0'));
  g.strokeStyle = 'rgba(90,104,160,.25)'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { const t = i / 5; g.beginPath(); g.moveTo(x - 16 + (inset + 16) * (1 - t), y - h * (1 - t)); g.lineTo(x + w + 16 - (inset + 16) * (1 - t), y - h * (1 - t)); g.stroke(); }
  g.fillStyle = '#f7f9ff'; g.beginPath(); g.moveTo(x - 20, y - 5); g.lineTo(x + w + 20, y - 5); let i = 0; for (let a = x + w + 20; a > x - 20; a -= 17) { g.quadraticCurveTo(a - 8, y + 8 + (i++ % 3) * 6, a - 17, y + 2); } g.closePath(); g.fill();
}
function gable(g: G2, x: number, y: number, w: number, h: number, wall: CanvasGradient) {
  poly(g, [x, y, x + w / 2, y - h, x + w, y], wall); g.strokeStyle = '#eef3ff'; g.lineWidth = 15; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 12, y + 6); g.lineTo(x + w / 2, y - h - 6); g.lineTo(x + w + 12, y + 6); g.stroke();
}
function chimney(g: G2, x: number, y: number, h: number, r: () => number) {
  g.fillStyle = '#2f2140'; g.fillRect(x, y - h, 34, h); g.fillStyle = '#453056'; g.fillRect(x - 4, y - h, 42, 11); g.fillStyle = '#f2f5ff'; g.beginPath(); g.ellipse(x + 17, y - h, 24, 7, 0, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) glow(g, x + 17 + i * i * 2.3 + r() * 10, y - h - 24 - i * 24, 20 + i * 8, '205,205,235', 0.16 - i * 0.014);
}

function paint(g: G2) {
  const r = dice(77), GY = 806;
  g.fillStyle = down(g, 0, 800, '#080a20', '#141a44', '#35295f', '#6e4274'); g.fillRect(0, 0, 1920, 1080);
  for (let i = 0; i < 330; i++) { const y = r() * 560; g.fillStyle = `rgba(255,250,235,${(0.2 + r() * 0.7) * (1 - y / 700)})`; g.beginPath(); g.arc(r() * 1920, y, 0.5 + r() * 1.4, 0, 7); g.fill(); }
  // the moon, half behind the tower
  glow(g, 1560, 210, 620, '255,226,190', 0.42); g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(1560, 210, 112, 0, 7); g.fill();
  [[-34, -30, 24], [28, 10, 32], [-22, 42, 16], [44, -44, 13], [-60, 14, 11]].forEach(([a, b, c]) => { g.fillStyle = 'rgba(214,184,150,.35)'; g.beginPath(); g.arc(1560 + a, 210 + b, c, 0, 7); g.fill(); });
  [[1330, 288, 250], [1700, 262, 210], [980, 190, 260]].forEach(([x, y, w]) => { for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(178,160,205,.10)'; g.beginPath(); g.ellipse(x + (i - 2) * w * 0.2, y + (i % 2) * 9, w * 0.42, 12 + i * 2, 0, 0, 7); g.fill(); } });
  // hills and far woods
  const hill = (y: number, a: number, k: number, c: CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 20) g.lineTo(x, y + Math.sin(x / k) * a + Math.sin(x / (k * 0.37) + 1) * a * 0.35); g.lineTo(1920, 1080); g.fill(); };
  hill(655, 44, 260, down(g, 600, 820, '#6a5a94', '#39356a'));
  for (let i = 0; i < 95; i++) { const x = i * 20.5 + r() * 16; pine(g, x, 742 + Math.sin(x / 210) * 14, 74 + r() * 74, '#2b2a56', ''); }
  hill(736, 16, 300, down(g, 710, 860, '#5f66a2', '#39427c'));
  for (let i = 0; i < 15; i++) pine(g, 30 + i * 62 + r() * 36, 786 + r() * 14, 170 + r() * 120, '#161a3a', 'rgba(150,170,225,.32)');
  for (let i = 0; i < 5; i++) pine(g, 1760 + i * 42, 790, 210 + r() * 90, '#161a3a', 'rgba(150,170,225,.32)');
  // the ground
  g.fillStyle = down(g, 780, 1080, '#aab8e6', '#6d7dba', '#2b3263'); g.beginPath(); g.moveTo(0, 818); g.quadraticCurveTo(480, 768, 960, 804); g.quadraticCurveTo(1400, 830, 1920, 792); g.lineTo(1920, 1080); g.lineTo(0, 1080); g.fill();

  // ---------- the house ----------
  const wall = down(g, 330, GY, '#5b3f63', '#402c50', '#2b1e3d'), lightWall = down(g, 330, GY, '#6d4a6c', '#4c3357', '#332443');
  const wall3 = (x: number, y: number, w: number) => { g.fillStyle = wall; g.fillRect(x, y, w, GY - y); g.strokeStyle = 'rgba(20,10,30,.22)'; g.lineWidth = 2; for (let a = y + 14; a < GY; a += 16) for (let b = x + ((a / 16) & 1 ? 8 : 26); b < x + w - 24; b += 36 + r() * 18) if (r() < 0.32) g.strokeRect(b, a, 26, 11); };
  chimney(g, 1080, 520, 96, r); chimney(g, 1420, 420, 88, r); chimney(g, 1742, 520, 92, r);
  wall3(990, 560, 300); roof(g, 990, 562, 300, 104, 42); wall3(1520, 560, 300); roof(g, 1520, 562, 300, 104, 42);
  wall3(1240, 468, 300); roof(g, 1240, 470, 300, 116, 52);
  // tower
  g.fillStyle = lightWall; g.fillRect(1590, 372, 126, GY - 372); poly(g, [1572, 376, 1653, 168, 1734, 376], down(g, 168, 376, '#fbfcff', '#c5d0ee', '#8d9ccb')); g.fillStyle = '#f7f9ff'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(1580 + i * 18.4, 377, 11, 8 + (i % 3) * 4, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#e0b25c'; g.lineWidth = 3; g.beginPath(); g.moveTo(1653, 172); g.lineTo(1653, 122); g.moveTo(1636, 140); g.lineTo(1674, 140); g.stroke(); poly(g, [1674, 132, 1690, 140, 1674, 148], '#e0b25c');
  window1(g, 1630, 420, 46, 82, 1, true); window1(g, 1630, 560, 46, 74, 0.7, true); window1(g, 1630, 690, 46, 74, 0, true);
  // front gables
  [[1022, 124], [1384 - 82, 164]].forEach(([x, w], i) => { const y = i ? 500 : 590; g.fillStyle = lightWall; g.fillRect(x, y, w, GY - y); gable(g, x, y, w, i ? 118 : 88, lightWall); });
  window1(g, 1062, 604, 44, 62, 0.9); window1(g, 1062, 706, 44, 66, 1); window1(g, 1178, 604, 40, 58, 0); window1(g, 1178, 706, 40, 66, 0.85);
  window1(g, 1254, 536, 34, 60, 0.8); window1(g, 1480, 536, 34, 60, 0); window1(g, 1254, 690, 34, 72, 1); window1(g, 1480, 690, 34, 72, 0.9);
  window1(g, 1540, 612, 34, 56, 0.7); window1(g, 1540, 706, 34, 62, 1); window1(g, 1746, 612, 40, 56, 1); window1(g, 1746, 706, 40, 66, 0.6);
  // the big window over the door, with somebody watching
  window1(g, 1350, 500, 68, 118, 1, true);
  g.fillStyle = '#1a0f20'; g.beginPath(); g.arc(1374, 560, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(1354, 618); g.quadraticCurveTo(1356, 576, 1374, 573); g.quadraticCurveTo(1391, 576, 1393, 618); g.fill(); g.fillRect(1361, 549, 26, 4); g.fillRect(1366, 536, 16, 15);
  // porch and door
  glow(g, 1384, 740, 190, '255,176,84', 0.5); g.fillStyle = '#20142c'; g.fillRect(1338, 672, 92, GY - 672);
  g.fillStyle = down(g, 684, GY, '#a3243a', '#5e1426'); g.beginPath(); g.moveTo(1350, GY); g.lineTo(1350, 720); g.arc(1384, 720, 34, Math.PI, 0); g.lineTo(1418, GY); g.fill(); g.strokeStyle = 'rgba(30,5,15,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(1384, 686); g.lineTo(1384, GY); g.stroke();
  g.strokeStyle = '#2f8a50'; g.lineWidth = 9; g.beginPath(); g.arc(1384, 734, 15, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = '#ff6a5c'; g.beginPath(); g.arc(1384 + Math.cos(i * 1.05) * 15, 734 + Math.sin(i * 1.05) * 15, 2.6, 0, 7); g.fill(); }
  poly(g, [1318, 676, 1384, 634, 1450, 676], '#eef3ff'); g.fillStyle = '#cfd9f5'; g.fillRect(1318, 674, 132, 8); g.fillStyle = '#6d5478'; g.fillRect(1326, 682, 9, GY - 682); g.fillRect(1433, 682, 9, GY - 682);
  [1310, 1458].forEach(x => { glow(g, x, 726, 46, '255,205,120', 0.9); g.fillStyle = '#ffe9b4'; g.fillRect(x - 5, 719, 10, 14); });
  // fairy lights along the eaves
  const lights = (x: number, y: number, w: number) => { const cs = ['255,96,84', '255,206,96', '112,226,140', '110,176,255']; for (let i = 0; i * 21 < w; i++) { const a = x + i * 21, b = y + Math.sin(i * 1.5) * 4; glow(g, a, b, 15, cs[i % 4], 0.85); g.fillStyle = `rgb(${cs[i % 4]})`; g.beginPath(); g.arc(a, b, 3, 0, 7); g.fill(); } };
  lights(984, 584, 312); lights(1236, 492, 66); lights(1470, 492, 76); lights(1520, 584, 66); lights(1722, 584, 104);

  // ---------- in front ----------
  // light from the windows on the snow, and the path to the door
  g.save(); g.globalCompositeOperation = 'lighter'; [[1084, 1], [1200, 0.8], [1270, 0.8], [1497, 0.8], [1766, 0.7]].forEach(([x, a]) => poly(g, [x - 24, 812, x + 24, 812, x + 64, 916, x - 74, 916], down(g, 806, 916, `rgba(255,160,70,${0.32 * a})`, 'rgba(255,150,60,0)'))); g.restore();
  g.fillStyle = down(g, 806, 1080, '#f0c69a', '#a9a3cf', '#5a64a0'); g.beginPath(); g.moveTo(1350, 806); g.lineTo(1418, 806); g.bezierCurveTo(1436, 880, 1330, 920, 1280, 960); g.bezierCurveTo(1210, 1010, 1230, 1050, 1250, 1080); g.lineTo(930, 1080); g.bezierCurveTo(960, 1010, 1080, 960, 1180, 920); g.bezierCurveTo(1290, 876, 1350, 850, 1350, 806); g.fill();
  // one set of footprints going in, and something dropped on the way
  [[1080, 1050], [1112, 1024], [1118, 996], [1160, 976], [1176, 952], [1222, 938], [1248, 918], [1290, 902], [1312, 884], [1348, 868], [1360, 850], [1384, 836]].forEach(([x, y], i) => { const k = (y - 700) / 350; g.fillStyle = 'rgba(52,48,104,.62)'; g.save(); g.translate(x + (i % 2 ? 9 : -9) * k, y); g.rotate(0.95); g.beginPath(); g.ellipse(0, 0, 7 * k, 15 * k, 0, 0, 7); g.fill(); g.restore(); });
  g.save(); g.translate(1000, 1010); g.rotate(-0.35); g.strokeStyle = '#e0b25c'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); g.fillStyle = 'rgba(205,228,255,.45)'; g.fill(); g.strokeStyle = '#4a2a1a'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 22); g.lineTo(48, 52); g.stroke(); g.restore();
  // lamps by the path
  [[1156, 890, 1], [1466, 872, 0.9], [890, 1030, 1.75]].forEach(([x, y, k]) => { g.fillStyle = '#130c1c'; g.fillRect(x - 3 * k, y - 92 * k, 6 * k, 92 * k); g.fillRect(x - 9 * k, y - 5 * k, 18 * k, 6 * k); glow(g, x, y - 106 * k, 120 * k, '255,190,100', 0.7); g.fillStyle = '#ffedb8'; g.fillRect(x - 8 * k, y - 118 * k, 16 * k, 24 * k); poly(g, [x - 13 * k, y - 118 * k, x, y - 132 * k, x + 13 * k, y - 118 * k], '#f0f4ff'); });
  // big trees framing the picture
  pine(g, 1880, 1040, 560, '#0d1029', 'rgba(170,190,240,.34)'); pine(g, 1752, 1000, 330, '#121637', 'rgba(170,190,240,.4)');
  pine(g, 60, 1090, 760, '#080a1c', 'rgba(110,130,190,.2)'); pine(g, 270, 1080, 520, '#0a0d24', 'rgba(110,130,190,.22)'); pine(g, 690, 1000, 330, '#10143a', 'rgba(150,170,225,.3)');
  g.fillStyle = down(g, 1000, 1080, '#4a569a', '#1c2250'); g.beginPath(); g.moveTo(0, 1080); g.lineTo(0, 1030); g.quadraticCurveTo(420, 1000, 860, 1080); g.fill(); g.beginPath(); g.moveTo(1920, 1080); g.lineTo(1920, 1016); g.quadraticCurveTo(1640, 1006, 1380, 1080); g.fill();
}
export const SCENE: StartScene = {
  art: 'S1_manor', paint, snow: true, storm: 'X1_thunder', music: ['V1_manor_theme', 'J3_jazz'],
  how: [['Who, with what, and where?', 'Three cards are sealed in the envelope. The rest are dealt to your phones.'], ['Walk to a room', 'Roll the dice, then put a theory to the table.'], ['Cross things off', 'The next player who can prove you wrong secretly shows you a card.'], ['Accuse', 'Right, and you win. Wrong, and you are out.']],
};
