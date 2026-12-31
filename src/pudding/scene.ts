// Pudding Bowl's pictures. The start screen (S8_pudding) and the market behind the lane (S8_pudding_lane) are Attila's, from Leonardo; without the
// files plain ones are painted. The pudding, the sprout and the nutcrackers are made here, each picture once, and kept.
import { W, H, type G2 } from '../party/stage';
import { dots, light } from '../party/light';
import { sceneUrl, type StartScene } from '../party/start';
import { path as P, oval as E, round as B, line as L, once, shade } from '../party/brush';
import { TUNES } from './sound';
/** a steady "random" number for drawing, 0 to 1 */
export const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const store = new Map<string, HTMLCanvasElement>();

// ---------- the pudding: a real ball, worked out dot by dot, so that the icing and the holly turn as it rolls ----------
const TURNS = 24, SIZE = 132;
type V3 = [number, number, number];
const SPOTS: V3[] = Array.from({ length: 34 }, (_, i) => { const z = 1 - (2 * (i + 0.5)) / 34, a = i * 2.4 + rnd(i) * 0.5, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; });
function dough(x: number, y: number, z: number): V3 { // y is up through the holly
  const far = Math.acos(Math.max(-1, Math.min(1, y))), a = Math.atan2(z, x), leaf = 0.2 + 0.3 * Math.pow(Math.abs(Math.cos(a * 1.5)), 1.6) + 0.03 * Math.cos(a * 21);
  if (SPOTS.length && [0, 2.1, 4.2].some(q => Math.hypot(x - Math.cos(q) * 0.11, z - Math.sin(q) * 0.11) < 0.1 && y > 0)) return [222, 28, 36];
  if (far < leaf) return Math.abs(Math.cos(a * 1.5)) > 0.985 ? [96, 176, 92] : [30, 122, 58];
  if (far < 0.98 + 0.2 * Math.sin(a * 5) + 0.13 * Math.sin(a * 8 + 1)) return [255, 246, 230];
  for (const s of SPOTS) if (x * s[0] + y * s[1] + z * s[2] > 0.989) return [34, 14, 10]; return [112, 58, 32];
}
function sprout(x: number, y: number, z: number): V3 { const a = Math.atan2(z, x), far = Math.acos(Math.max(-1, Math.min(1, y))), rib = Math.abs(((far * 2.4 + Math.sin(a * 3) * 0.5) % 1) - 0.5); return rib < 0.05 || Math.abs(Math.sin(a * 5 + far * 3)) < 0.05 ? [206, 232, 150] : far > 2.6 ? [222, 226, 176] : [104 - far * 12, 168 - far * 14, 62]; }
/** how it looks after rolling through this angle. Rolling is away from us, so the top goes back and under */
export function ball(turn: number, small: boolean): HTMLCanvasElement {
  const n = (((Math.round((turn / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS);
  return once(store, (small ? 's' : 'p') + n, SIZE, SIZE, g => {
    const im = g.createImageData(SIZE, SIZE), R = SIZE / 2 - 1, t = (n / TURNS) * Math.PI * 2 - 0.42, c = Math.cos(t), s = Math.sin(t), skin = small ? sprout : dough;
    for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
      const x = (i + 0.5 - SIZE / 2) / R, y = (SIZE / 2 - j - 0.5) / R, q = x * x + y * y; if (q > 1) continue; const z = Math.sqrt(1 - q);
      const k = skin(x, y * c - z * s, y * s + z * c), lit = Math.max(0, -0.45 * x + 0.68 * y + 0.58 * z), shine = Math.pow(Math.max(0, -0.32 * x + 0.5 * y + 0.8 * z), 34) * 150, rim = Math.pow(1 - z, 3) * 46, o = (j * SIZE + i) * 4, d = 0.3 + 0.86 * lit;
      im.data[o] = k[0] * d + shine + rim * 0.4; im.data[o + 1] = k[1] * d + shine + rim * 0.7; im.data[o + 2] = k[2] * d + shine + rim; im.data[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(q)) * R);
    }
    g.putImageData(im, 0, 0);
  });
}

// ---------- a nutcracker, standing: 120 wide, 300 tall, his feet on the bottom edge ----------
export const PW = 120, PH = 300;
const COATS = ['#d8232f', '#1f7a4d', '#2559b0'];
export function pin(i: number): HTMLCanvasElement {
  const c = COATS[i % 3]; return once(store, 'pin' + (i % 3), PW, PH, g => {
    const gold = '#f5c451', ink = '#1c1420', skin = '#f3c39c', X = 60;
    P(g, 'M22 300 V288 Q60 278 98 288 V300Z', L(g, 22, 0, 98, 0, '#7a4a28', '#c98a50', '#5d3519'));
    P(g, 'M34 290 V222 H57 V290Z', L(g, 34, 0, 57, 0, '#fff', '#c9cfe0')); P(g, 'M63 290 V222 H86 V290Z', L(g, 63, 0, 86, 0, '#f2f4fb', '#aab2c9')); P(g, 'M32 291 V256 H58 V291Z M62 291 V256 H88 V291Z', L(g, 32, 0, 88, 0, '#4a4454', ink));
    // arms, coat, belt
    [20, 100].forEach((x, k) => { P(g, `M${x} 152 V206`, '', shade(c, k ? -0.35 : -0.1), 17); B(g, x, 216, 9, 9, '#f7f3ee'); P(g, `M${x - 8} 200 h16`, '', gold, 5); });
    P(g, 'M28 232 L30 146 Q60 134 90 146 L92 232Z', L(g, 28, 0, 92, 0, shade(c, 0.25), c, shade(c, -0.4))); P(g, 'M46 144 H74 L70 232 H50Z', L(g, 46, 0, 74, 0, '#fff8ea', '#d8cdbb')); [160, 178, 196].forEach(y => P(g, `M44 ${y} H76`, '', gold, 4)); P(g, 'M28 214 H92', '', ink, 11); P(g, 'M52 207 h16 v14 h-16Z', '', gold, 4);
    [24, 96].forEach(x => { E(g, x, 150, 14, 7, gold); [-9, -3, 3, 9].forEach(d => P(g, `M${x + d} 153 v9`, '', '#d79b2b', 3)); });
    // head: jaw, beard, moustache and staring eyes
    P(g, 'M34 78 H86 V126 Q60 144 34 126Z', L(g, 34, 0, 86, 0, '#ffdcbc', skin, '#c98c66')); P(g, 'M34 112 Q60 122 86 112 L82 138 Q60 158 38 138Z', L(g, 34, 0, 86, 0, '#fff', '#cfd3e2')); P(g, 'M48 116 H72 V126 H48Z', '#7c1420'); P(g, 'M50 117 h20 v4 h-20Z', '#fff'); P(g, 'M60 108 C50 100 40 104 34 112 M60 108 C70 100 80 104 86 112', '', '#efeef5', 7);
    [48, 72].forEach(x => { E(g, x, 92, 8, 8.5, '#fff'); E(g, x, 93, 4, 4.5, ink); P(g, `M${x - 9} 80 q9 -6 18 0`, '', '#efeef5', 5); }); E(g, 41, 105, 6, 4, 'rgba(230,80,80,.45)'); E(g, 79, 105, 6, 4, 'rgba(230,80,80,.45)'); B(g, X, 101, 5, 5, '#f0a77f');
    // the hat
    P(g, 'M32 78 L28 26 Q60 12 92 26 L88 78Z', L(g, 28, 0, 92, 0, '#4d4659', '#2a2333', '#110b18')); P(g, 'M27 26 Q60 12 93 26 Q60 38 27 26Z', '#5b5369'); P(g, 'M31 72 Q60 84 89 72', '', gold, 8); P(g, 'M44 34 Q60 60 76 34', '', gold, 3.5); B(g, X, 54, 9, 9, gold); P(g, 'M60 24 C52 14 54 4 60 0 C66 4 68 14 60 24Z', L(g, 52, 0, 68, 0, '#ff6f62', '#c31c2b'));
  });
}
/** the padded wall behind the pins: 480 by 200 */
export const wall = () => once(store, 'wall', 480, 200, g => {
  P(g, 'M0 200 V30 Q240 -14 480 30 V200Z', L(g, 0, 0, 0, 200, '#4c1420', '#24080f')); for (let i = 0; i < 24; i++) { g.fillStyle = L(g, i * 20, 0, i * 20 + 20, 0, 'rgba(255,120,120,.16)', 'rgba(0,0,0,.34)'); g.fillRect(i * 20, 14, 20, 186); }
  for (let i = 0; i < 90; i++) { const x = 3 + i * 5.3, y = 30 - Math.sin((x / 480) * Math.PI) * 22 + (rnd(i, 3) - 0.5) * 12; P(g, `M${x} ${y} l${(rnd(i) - 0.5) * 22} ${8 + rnd(i, 2) * 12}`, '', i % 3 ? '#1f6a3c' : '#2f8a4c', 5); }
  for (let i = 0; i < 17; i++) { const x = 14 + i * 28.2, y = 34 - Math.sin((x / 480) * Math.PI) * 22; B(g, x, y, 6.5, 6.5, ['#ffd76a', '#ff5a5a', '#8fe0ff'][i % 3]); }
});
/** a lamp on a candy cane post, 60 by 220 */
export const lamp = () => once(store, 'lamp', 120, 220, g => {
  const q = g.createRadialGradient(60, 40, 2, 60, 40, 58); q.addColorStop(0, 'rgba(255,214,120,.85)'); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 120, 110);
  g.fillStyle = '#f7f1ea'; g.fillRect(53, 62, 14, 150); g.save(); g.beginPath(); g.rect(53, 62, 14, 150); g.clip(); for (let y = 40; y < 230; y += 22) P(g, `M48 ${y + 14} L72 ${y}`, '', '#d8232f', 10); g.fillStyle = L(g, 53, 0, 67, 0, 'rgba(255,255,255,.2)', 'rgba(0,0,20,.4)'); g.fillRect(53, 62, 14, 150); g.restore();
  P(g, 'M46 212 H74 V220 H46Z', '#3a2418'); P(g, 'M46 26 H74 L70 62 H50Z', L(g, 0, 26, 0, 62, '#fff4c4', '#ffc65a')); P(g, 'M46 26 H74 L70 62 H50Z', '', '#2a1d18', 3); P(g, 'M40 27 L60 10 L80 27Z', '#eef4ff', '#2a1d18', 2);
});

// ---------- the pictures ----------
function paint(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, 700, '#071a36', '#0f4a6b', '#2f7f93'); g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 300; i++) { g.globalAlpha = 0.2 + rnd(i, 3) * 0.7; g.fillRect(rnd(i, 1) * W, rnd(i, 2) * 640, 3, 3); } g.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { const x = rnd(i, 7) * W, h = 150 + rnd(i, 8) * 170; P(g, `M${x} ${690 - h} L${x + h * 0.3} 700 H${x - h * 0.3}Z`, i % 2 ? '#0c3140' : '#114150'); }
  g.fillStyle = L(g, 0, 690, 0, H, '#4c8096', '#17384a'); g.fillRect(0, 690, W, H); for (let i = 0; i < 10; i++) { g.save(); g.translate(980 + rnd(i, 4) * 300, 300 + rnd(i, 5) * 330); g.rotate(rnd(i, 6) * 6); g.drawImage(pin(i), -44, -110, 88, 220); g.restore(); } g.drawImage(ball(0, false), 1200, 480, 460, 460);
}
export const SCENE: StartScene = {
  art: 'S8_pudding', paint, music: TUNES.theme, snow: true,
  how: [['Put it down and point it', 'On your phone, slide the pudding across the lane and drag the target to aim.'], ['Give it some spin', 'Spin bends it left or right. Curl it in from the side and more nutcrackers go down.'], ['Time your power', 'Hold the button and let go as the meter climbs. Go past the red line and the pudding slips and jumps.'], ['Play dirty', 'While you wait, lay a secret trick on a rival: a gust, black ice, or a sprout instead of a pudding.']],
};
const ready = new Map<string, HTMLCanvasElement>(), photos = new Map<string, HTMLImageElement>();
/** a picture dim enough to write on */
export function backdrop(name: '' | '_lane', dim: number): HTMLCanvasElement {
  const k = name + dim; let c = ready.get(k); if (c) return c; if (light.on && ready.size > 1) { const k0 = ready.keys().next().value!; ready.get(k0)!.width = 0; ready.delete(k0); } c = document.createElement('canvas'); const w = light.on ? dots(W) : 1280, h = light.on ? dots(H) : 720; c.width = w; c.height = h; ready.set(k, c); const g = c.getContext('2d')!; g.fillStyle = '#0a2233'; g.fillRect(0, 0, w, h); (c as any).late = true;
  const old = photos.get(name), im = old || new Image(), on = () => { im.removeEventListener('load', on); g.drawImage(im, 0, 0, w, h); g.fillStyle = `rgba(6,18,32,${dim})`; g.fillRect(0, 0, w, h); (c as any).late = false; }; if (old && old.complete && old.naturalWidth) on(); else { im.addEventListener('load', on); if (!old) { photos.set(name, im); im.src = sceneUrl({ ...SCENE, art: SCENE.art + name }); } } return c;
}
