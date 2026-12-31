// Ho Ho Hush!'s pictures. The start screen (S1_hush), the three skies, living rooms and bedrooms are Attila's, from Leonardo, one of each for every
// house; without the files plain ones are painted. Everything that moves is made here, each picture once, and kept: the family asleep in the
// armchair, the Elf on the Shelf, the child in bed, the steeples and storms, the roofs and the chimney.
import { W, H, type G2 } from '../party/stage';
import { dots, light } from '../party/light';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { path as P, oval as E, round as B, line as L, glow, once, shade } from '../party/brush';
import { present as parcel } from '../shoppers/scene';
import { TUNES } from './sound';
/** a steady "random" number for drawing, 0 to 1 */
export const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const store = new Map<string, HTMLCanvasElement>(), INK = '#1b1426';
const make = (key: string, w: number, h: number, paint: (g: G2) => void) => once(store, key, w, h, paint);

// ---------- the start screen, and what is behind each round ----------
function night(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, H, '#071a3c', '#12386a', '#3b6b98'); g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + rnd(i, 3) * 0.7; g.fillRect(rnd(i, 1) * W, rnd(i, 2) * 700, 3, 3); } g.globalAlpha = 1;
  g.fillStyle = glow(g, 420, 230, 60, 260, 'rgba(255,248,214,.5)', 'rgba(255,248,214,0)'); g.fillRect(100, 0, 700, 560); E(g, 420, 230, 74, 74, '#fff6d6'); for (let i = 0; i < 26; i++) { const x = rnd(i, 7) * W, h = 90 + rnd(i, 8) * 120; P(g, `M${x} ${890 - h} L${x + h * 0.32} 900 H${x - h * 0.32}Z`, '#0d2c4c'); } g.fillStyle = L(g, 0, 860, 0, H, '#cfe3f7', '#7fa5cc'); g.fillRect(0, 880, W, 200);
}
function indoors(g: G2, wall: string, floor: string) { g.fillStyle = L(g, 0, 0, 0, 760, shade(wall, -0.3), wall); g.fillRect(0, 0, W, 760); g.fillStyle = L(g, 0, 760, 0, H, floor, shade(floor, -0.5)); g.fillRect(0, 760, W, 320); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 748, W, 14); }
const PLAIN: Record<string, (g: G2) => void> = {
  sky: night, bed: g => indoors(g, '#2c4a86', '#3c4668'),
  room: g => { indoors(g, '#6a4038', '#5a3324'); g.fillStyle = '#4a2018'; g.fillRect(0, 300, 420, 470); g.fillStyle = '#120806'; g.fillRect(130, 500, 200, 260); g.fillStyle = glow(g, 230, 720, 10, 200, 'rgba(255,170,60,.9)', 'rgba(255,90,20,0)'); g.fillRect(0, 480, 460, 300); P(g, 'M942 240 L1100 720 H784Z', '#1d6a3c'); },
};
export const SCENE: StartScene = {
  art: 'S1_hush', paint: g => { night(g); P(g, 'M700 1080 L1300 640 L1920 960 V1080Z', '#eaf3ff'); g.save(); g.translate(1250, 360); g.drawImage(chimney(), 0, 0, 260, 340); g.restore(); }, music: TUNES.theme, snow: true,
  how: [['You are one team', 'Win up to three stars together in every round. You each have points of your own as well.'], ['Seven rounds a house', 'Fly there, cross the roof, get past the elf, solve a puzzle, tiptoe to the tree, settle the child, climb back up.'], ['Your phone is your hands', 'Slide it, tilt it, tap it and hold it. Every round tells you how before it starts.'], ['Keep the noise down', 'Every bump and slip makes a noise. The noisier you are, the harder it is to get the child back to sleep.']],
};
const kept = new Map<string, HTMLCanvasElement>();
/** the pictures themselves stay to hand, so that a backdrop made again never shows the painted stand-in first */
const photos = new Map<string, HTMLImageElement>();
/** a picture for this house, dimmed enough for what goes on top of it */
export function backdrop(kind: 'sky' | 'room' | 'bed', look: number, dim: number): HTMLCanvasElement {
  const k = kind + look + '/' + dim; let c = kept.get(k); if (c) { kept.delete(k); kept.set(k, c); return c; } if (kept.size > (light.on ? 3 : 7)) { const k0 = kept.keys().next().value!; kept.get(k0)!.width = 0; kept.delete(k0); } c = document.createElement('canvas'); const cw = light.on ? dots(W) : 1280, ch = light.on ? dots(H) : 720; c.width = cw; c.height = ch; kept.set(k, c); const g = c.getContext('2d')!, art = `S1_hush_${kind}${look + 1}`, shadeIt = () => { if (dim) { g.fillStyle = `rgba(8,10,32,${dim})`; g.fillRect(0, 0, cw, ch); } };
  g.save(); g.scale(cw / W, ch / H); PLAIN[kind](g); g.restore(); shadeIt();
  if (ART.some(a => a.split('.')[0] === art)) { const old = photos.get(art), im = old || new Image(), on = () => { im.removeEventListener('load', on); g.drawImage(im, 0, 0, cw, ch); shadeIt(); (c as any).late = false; }; (c as any).late = true; if (old && old.complete && old.naturalWidth) on(); else { im.addEventListener('load', on); if (!old) { photos.set(art, im); im.src = sceneUrl({ ...SCENE, art }); } } } return c;
}
/** where the tree stands in each living room, and how far down its foot is */
export const TREE = [{ x: 942, y: 706 }, { x: 1242, y: 660 }, { x: 942, y: 706 }];

// ---------- in the air. Low things have their top at the top of the picture; storms have their foot at the bottom ----------
export const LOW_W = 260, LOW_H = 640;
export const low = (look: number) => make('low' + look, LOW_W, LOW_H, g => {
  const wall = ['#5d6787', '#6f4a4a', '#2c5a4c'][look], lit = '#ffd98a', snow = '#eef5ff';
  if (look === 2) { // a giant fir
    P(g, 'M118 520 H142 V640 H118Z', '#4a2f22'); for (let i = 0; i < 6; i++) { const y = 20 + i * 88, w = 34 + i * 17; P(g, `M130 ${y - 10} L${130 + w} ${y + 118} Q130 ${y + 92} ${130 - w} ${y + 118}Z`, L(g, 130 - w, 0, 130 + w, 0, '#3f8a68', wall, '#143a32')); P(g, `M130 ${y - 10} L${130 + w * 0.62} ${y + 66} Q130 ${y + 34} ${130 - w * 0.62} ${y + 66}Z`, snow); } return;
  }
  const top = look ? 150 : 210; g.fillStyle = L(g, 56, 0, 204, 0, shade(wall, 0.18), wall, shade(wall, -0.5)); g.fillRect(56, top, 148, LOW_H - top); g.strokeStyle = 'rgba(10,8,30,.25)'; g.lineWidth = 3; for (let y = top + 26; y < LOW_H; y += 26) for (let i = 0; i < 4; i++) { const x = 60 + i * 38 + ((y / 26) & 1) * 18; g.strokeRect(x, y, 36, 24); }
  P(g, look ? `M40 ${top + 8} L130 6 L220 ${top + 8}Z` : `M40 ${top + 8} L130 26 L220 ${top + 8}Z`, L(g, 40, 0, 220, 0, '#7f8fb8', '#48527a', '#232a4a')); P(g, look ? `M40 ${top + 8} L130 6 L156 62 L132 48 L112 96 L92 82 L74 ${top - 6}Z` : `M40 ${top + 8} L130 26 L152 74 L132 62 L112 128 L92 118 L74 ${top - 6}Z`, snow);
  if (!look) { P(g, 'M130 30 V2 M118 12 H142', '', '#ffd968', 6); } g.fillStyle = snow; g.fillRect(36, top + 2, 188, 16);
  if (look) { E(g, 130, 224, 50, 50, '#2a1d30'); E(g, 130, 224, 43, 43, glow(g, 120, 212, 4, 60, '#fffbe6', lit)); P(g, 'M130 224 V192 M130 224 L150 236', '', INK, 6); }
  const win = look ? 320 : 290; [0, 1].forEach(i => { const y = win + i * 140; P(g, `M100 ${y + 80} V${y + 30} Q130 ${y - 12} 160 ${y + 30} V${y + 80}Z`, glow(g, 130, y + 50, 6, 70, '#fff2c2', '#ffb84d'), '#2a1d30', 6); P(g, `M130 ${y + 10} V${y + 80} M100 ${y + 46} H160`, '', '#2a1d30', 5); });
});
export const STORM_W = 330, STORM_H = 700;
export const storm = (look: number) => make('storm' + look, STORM_W, STORM_H, g => {
  for (let i = 0; i < 26; i++) { const y = 30 + i * 21, w = 60 + Math.sin(i * 1.7 + look) * 22, x = 165 + Math.sin(i * 2.3 + look * 2) * 46; B(g, x, y, w + 26, 56, ['#4a4f7a', '#3d4270', '#565a8a'][i % 3]); } E(g, 165, 604, 112, 34, 'rgba(12,12,44,.5)');
  // its face, blowing downwards
  E(g, 122, 520, 17, 20, '#fff'); E(g, 206, 520, 17, 20, '#fff'); E(g, 126, 528, 8, 10, INK); E(g, 202, 528, 8, 10, INK); P(g, 'M96 494 L142 508 M234 494 L186 508', '', '#20234a', 11); E(g, 164, 572, 23, 17, '#20234a');
  P(g, 'M96 612 L74 660 L98 654 L82 698 L128 640 L104 644 L122 612Z M226 612 L212 652 L232 648 L222 690 L258 636 L238 640 L250 612Z', '#ffe27a', '#fff8d6', 2);
});
/** a caught star, and one of the presents that fell out of the sack */
export const spark = () => make('spark', 80, 80, g => { g.fillStyle = glow(g, 40, 40, 4, 40, 'rgba(255,238,160,.75)', 'rgba(255,220,120,0)'); g.fillRect(0, 0, 80, 80); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 11 : 24; g.lineTo(40 + Math.cos(a) * q, 40 + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#fff6c4'; g.fill(); g.strokeStyle = '#ffc93d'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); });
const WRAP: [string, string][] = [['#d8262f', '#ffe08a'], ['#2f9e62', '#fff4dc'], ['#3b7fe0', '#ffd23f'], ['#8c4fc4', '#ffc2e2'], ['#f0a020', '#c9283a']];
export const gift = (i: number) => make('gift' + (i % 5), 100, 110, g => { parcel(g, 8, 104, 84, 74, ...WRAP[i % 5]); });

// ---------- the roof ----------
/** one stretch of terraced roof, its ridge along y = 26: 1500 wide */
export const ridge = (h: number, i: number) => make(`ridge${Math.round(h)}/${i % 3}`, 1500, Math.round(h) + 30, g => {
  const c = ['#46527c', '#5a4566', '#3d5f74'][i % 3], tall = Math.round(h) + 30; g.fillStyle = L(g, 0, 20, 0, tall, shade(c, 0.12), shade(c, -0.45)); g.fillRect(0, 26, 1500, tall); g.strokeStyle = 'rgba(8,10,34,.4)'; g.lineWidth = 3; for (let r = 0, y = 50; y < tall + 24; r++, y += 24) { g.beginPath(); for (let x = -20 + (r % 2) * 20; x < 1520; x += 40) { g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + 15, x + 40, y); } g.stroke(); }
  let d = 'M0 18'; for (let x = 0; x < 1500; x += 50) d += ` Q${x + 25} ${8 + rnd(x, i) * 6} ${x + 50} 18`; d += ' V34'; for (let x = 1500; x > 0; x -= 60) d += ` Q${x - 30} ${50 + rnd(x, i + 4) * 26} ${x - 60} 36`; P(g, d + 'Z', L(g, 0, 8, 0, 70, '#ffffff', '#b9d2f0'));
});
export const chimney = () => make('chimney', 260, 340, g => {
  g.fillStyle = L(g, 40, 0, 220, 0, '#c4604a', '#96402f', '#54201c'); g.fillRect(46, 70, 168, 270); g.strokeStyle = 'rgba(255,220,200,.28)'; g.lineWidth = 3; for (let r = 0, y = 96; y < 340; r++, y += 26) for (let x = 46 - (r % 2) * 24; x < 214; x += 48) { g.save(); g.beginPath(); g.rect(46, 70, 168, 270); g.clip(); g.strokeRect(x, y, 48, 26); g.restore(); }
  g.fillStyle = L(g, 28, 0, 232, 0, '#d8745a', '#a34a36', '#5c241e'); g.fillRect(30, 50, 200, 34); P(g, 'M22 56 C20 28 52 24 76 30 C104 10 150 14 172 28 C210 20 242 32 238 58 C228 72 214 58 200 64 C182 78 168 60 150 62 C124 80 108 60 90 62 C70 78 50 58 22 56Z', L(g, 0, 16, 0, 76, '#fff', '#c5dbf5'));
});
/** the inside of the chimney, in a strip that repeats every 480 */
export const shaft = () => make('shaft', 960, 480, g => {
  g.fillStyle = '#2a1412'; g.fillRect(0, 0, 960, 480); for (let r = 0; r < 10; r++) for (let i = -1; i < 11; i++) { const x = i * 96 + (r % 2) * 48, y = r * 48, k = rnd(i + (i < 0 ? 10 : i > 9 ? -10 : 0), r); g.fillStyle = shade(['#7a3a2c', '#6b3026', '#854535'][Math.floor(k * 3)], -0.15 - rnd(i, r + 20) * 0.2); g.fillRect(x + 3, y + 3, 90, 42); g.fillStyle = 'rgba(255,200,170,.1)'; g.fillRect(x + 3, y + 3, 90, 6); }
  g.fillStyle = L(g, 0, 0, 960, 0, 'rgba(4,2,10,.8)', 'rgba(4,2,10,.15)', 'rgba(4,2,10,.15)', 'rgba(4,2,10,.8)'); g.fillRect(0, 0, 960, 480);
});
/** a brick that sticks out */
export const knob = () => make('knob', 110, 56, g => { P(g, 'M8 12 L98 4 L104 38 L12 48Z', L(g, 0, 4, 0, 48, '#f0a184', '#c4604a', '#7a3224'), '#38140f', 4); P(g, 'M12 14 L96 7', '', 'rgba(255,255,255,.5)', 5); });

// ---------- a face, for the family and the child ----------
type Look = { skin: string; hair: string };
function eyes(g: G2, x: number, y: number, gap: number, k: 'shut' | 'half' | 'open' | 'wet', s = 1) {
  for (const d of [-1, 1]) {
    const cx = x + d * gap; if (k === 'shut') { P(g, `M${cx - 13 * s} ${y} Q${cx} ${y + 11 * s} ${cx + 13 * s} ${y}`, '', INK, 4.5 * s); P(g, `M${cx - 10 * s} ${y + 6 * s} l${-4 * s} ${5 * s} M${cx + 10 * s} ${y + 6 * s} l${4 * s} ${5 * s}`, '', INK, 3 * s); continue; }
    E(g, cx, y, 13 * s, 15 * s, '#fff'); E(g, cx + 1.5 * s, y + 2 * s, 8 * s, 10 * s, '#3a2418'); E(g, cx - 1 * s, y - 2.5 * s, 3.4 * s, 4 * s, '#fff'); if (k === 'wet') { E(g, cx + 4 * s, y + 6 * s, 2.6 * s, 2.6 * s, '#fff'); E(g, cx, y + 13 * s, 11 * s, 4 * s, 'rgba(150,215,255,.85)'); }
    if (k === 'half') { g.save(); g.beginPath(); g.rect(cx - 16 * s, y - 18 * s, 32 * s, 17 * s); g.clip(); E(g, cx, y, 14.5 * s, 16.5 * s, '#d99a78'); g.restore(); P(g, `M${cx - 13 * s} ${y - 1 * s} H${cx + 13 * s}`, '', INK, 3.5 * s); }
  }
}

// ---------- whoever is asleep in the armchair ----------
export type Nap = 'asleep' | 'stir' | 'awake';
export const CHAIR_W = 440, CHAIR_H = 480;
/** the chair with the body in it; the head goes on top, so that it can loll */
export const chair = (who: 'dad' | 'gran' | 'dog') => make('chair' + who, CHAIR_W, CHAIR_H, g => {
  const c = who === 'dad' ? '#3f6e5a' : who === 'gran' ? '#8a4a6e' : '#a0673a'; E(g, 220, 458, 200, 20, 'rgba(0,0,0,.45)'); [84, 356].forEach(x => P(g, `M${x} 430 L${x + (x < 200 ? -10 : 10)} 462`, '', '#3a2015', 18));
  P(g, 'M76 300 C60 120 90 24 220 24 C350 24 380 120 364 300Z', L(g, 70, 0, 370, 0, shade(c, 0.25), c, shade(c, -0.45))); P(g, 'M104 290 C94 140 116 56 220 56 C324 56 346 140 336 290Z', L(g, 0, 50, 0, 300, shade(c, 0.1), shade(c, -0.25))); [[170, 110], [270, 110], [220, 170]].forEach(([x, y]) => E(g, x, y, 6, 6, shade(c, -0.5)));
  g.fillStyle = L(g, 0, 300, 0, 440, shade(c, 0.1), shade(c, -0.4)); g.fillRect(80, 300, 280, 136);
  if (who === 'dog') { // curled up, paws over the edge
    P(g, 'M104 330 C96 236 160 206 228 212 C306 206 348 256 336 332 C330 372 110 372 104 330Z', L(g, 100, 200, 340, 370, '#e8b47a', '#c78a4c', '#8a5a2c')); P(g, 'M316 300 C360 290 372 240 340 226', '', '#c78a4c', 24); [[160, 352], [272, 352]].forEach(([x, y]) => { B(g, x, y, 34, 22, '#f0c896'); P(g, `M${x - 10} ${y + 4} v12 M${x + 8} ${y + 4} v12`, '', '#8a5a2c', 4); });
  } else {
    const top = who === 'dad' ? '#3b62b5' : '#b996dc'; P(g, 'M112 330 C104 228 150 200 220 200 C290 200 336 228 328 330 L336 400 H104Z', L(g, 104, 0, 336, 0, shade(top, 0.2), top, shade(top, -0.4)));
    if (who === 'dad') { for (let i = 0; i < 6; i++) P(g, `M${140 + i * 32} 214 V396`, '', 'rgba(255,255,255,.28)', 5); P(g, 'M196 202 L220 240 L244 202', '#f3f0ff', '#223a78', 4); } else P(g, 'M118 300 C124 218 170 196 220 230 C270 196 316 218 322 300 C280 262 250 262 220 300 C190 262 160 262 118 300Z', '#f4e7ff', '#c9a7e8', 4);
    // a rug over the knees
    P(g, 'M92 344 C150 314 290 314 348 344 L360 452 C290 470 150 470 80 452Z', L(g, 0, 320, 0, 460, '#d8434a', '#8c1f33')); g.strokeStyle = 'rgba(255,226,150,.55)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(118 + i * 42, 336); g.lineTo(112 + i * 43, 456); g.stroke(); } [368, 402, 436].forEach(y => P(g, `M90 ${y} Q220 ${y - 18} 352 ${y}`, '', 'rgba(255,226,150,.5)', 6));
    const sk = who === 'dad' ? '#e8b08c' : '#f3cbb0'; B(g, 180, 336, 24, 18, sk); B(g, 258, 336, 24, 18, sk); if (who === 'gran') { P(g, 'M172 336 L262 292 M268 336 L178 294', '', '#d9dfee', 6); P(g, 'M196 330 Q220 310 246 330 L240 372 H200Z', '#6fc3a8', '#3f8a72', 3); B(g, 292, 372, 22, 21, '#6fc3a8'); }
  }
  [[60, 1], [380, -1]].forEach(([x]) => { g.fillStyle = L(g, 0, 250, 0, 440, shade(c, 0.3), shade(c, -0.3)); g.beginPath(); g.ellipse(x, 292, 42, 40, 0, Math.PI, 0); g.lineTo(x + 42, 440); g.lineTo(x - 42, 440); g.fill(); B(g, x, 296, 34, 32, shade(c, 0.1)); });
});
/** 220 square, turned about its chin */
export const nod = (who: 'dad' | 'gran' | 'dog', nap: Nap) => make('nod' + who + nap, 220, 220, g => {
  const e = nap === 'asleep' ? 'shut' : nap === 'stir' ? 'half' : 'open';
  if (who === 'dog') {
    const c = '#d79a5a'; B(g, 110, 104, 72, 66, c); [-1, 1].forEach(d => P(g, nap === 'asleep' ? `M${110 + d * 50} 58 C${110 + d * 104} 60 ${110 + d * 104} 150 ${110 + d * 78} 168 C${110 + d * 56} 150 ${110 + d * 60} 100 ${110 + d * 50} 58Z` : `M${110 + d * 40} 62 C${110 + d * 70} 10 ${110 + d * 106} 40 ${110 + d * 100} 104 C${110 + d * 76} 112 ${110 + d * 66} 92 ${110 + d * 40} 62Z`, '#8a5426')); P(g, 'M110 44 C92 66 96 104 110 118 C124 104 128 66 110 44Z', '#f6dfc0'); B(g, 110, 138, 46, 34, '#f6dfc0'); B(g, 110, 120, 17, 12, '#241612'); eyes(g, 110, 92, 34, e, 1.05); P(g, 'M110 132 V146 M110 146 Q96 160 84 148 M110 146 Q124 160 136 148', '', INK, 5); if (nap === 'asleep') P(g, 'M118 152 q6 26 18 6Z', '#ff8a94'); return;
  }
  const dad = who === 'dad', skin = dad ? '#e8b08c' : '#f3cbb0', hair = dad ? '#5a3622' : '#dfe3ee'; if (!dad) { B(g, 110, 26, 30, 24, hair); B(g, 110, 86, 80, 70, hair); } else B(g, 110, 84, 76, 66, hair); [36, 184].forEach(x => B(g, x, 116, 13, 17, skin)); P(g, 'M40 104 C38 58 70 44 110 44 C150 44 182 58 180 104 C180 164 150 194 110 194 C70 194 40 164 40 104Z', glow(g, 92, 90, 10, 120, shade(skin, 0.25), skin, shade(skin, -0.25)));
  if (dad) { P(g, 'M36 84 C40 26 180 26 184 84 C150 62 128 74 110 62 C92 76 66 62 36 84Z', hair); } else P(g, 'M36 92 C42 34 178 34 184 92 C158 58 132 60 110 58 C88 60 62 58 36 92Z', hair);
  [72, 148].forEach(x => E(g, x, 140, 15, 9, 'rgba(230,80,80,.3)')); eyes(g, 110, 112, 32, e, 1); B(g, 110, 134, 13, 11, shade(skin, -0.06)); const brow = nap === 'awake' ? -10 : nap === 'stir' ? -2 : 0; [-1, 1].forEach(d => P(g, `M${110 + d * 18} ${90 + brow + (nap === 'stir' ? 6 : 0)} Q${110 + d * 34} ${80 + brow} ${110 + d * 50} ${92 + brow}`, '', dad ? '#4a2a18' : '#b9bfd0', 8));
  if (dad) P(g, 'M110 146 C92 138 74 148 64 164 C84 170 100 166 110 156 C120 166 136 170 156 164 C146 148 128 138 110 146Z', hair); else { [78, 142].forEach(x => { g.strokeStyle = '#8a5ac0'; g.lineWidth = 5; g.beginPath(); g.arc(x, 114, 23, 0, 7); g.stroke(); }); P(g, 'M101 112 q9 -6 18 0', '', '#8a5ac0', 5); }
  if (nap === 'asleep') E(g, 110, 172, 11, 9, '#7a2430'); else if (nap === 'stir') P(g, 'M98 172 Q110 166 122 172', '', '#7a2430', 5); else E(g, 110, 174, 8, 12, '#7a2430');
});

// ---------- the Elf on the Shelf ----------
export type Elfish = 'sly' | 'cross' | 'won';
export const elf = (m: Elfish) => make('elf' + m, 420, 620, g => {
  const red = '#d8262f', skin = '#f8cda8'; [[170, -1], [250, 1]].forEach(([x, d]) => { P(g, `M${x} 420 L${x + d * 6} 540`, '', L(g, x - 20, 0, x + 20, 0, '#f0404a', red, '#7a0f1c') as unknown as string, 46); P(g, `M${x + d * 6 - 24} 520 h48 v20 h-48Z`, '#fff'); P(g, `M${x + d * 6 - 22} 540 H${x + d * 6 + 22} C${x + d * 60} 548 ${x + d * 74} 566 ${x + d * 78} 552 C${x + d * 90} 590 ${x + d * 40} 594 ${x + d * 6 - d * 26} 588Z`, '#2f9e62'); B(g, x + d * 80, 552, 9, 9, '#ffd04f'); });
  P(g, 'M136 430 C128 330 150 280 210 280 C270 280 292 330 284 430 Q210 456 136 430Z', L(g, 130, 0, 290, 0, '#ff5a5a', red, '#8a1220')); P(g, 'M134 392 Q210 416 286 392 V414 Q210 438 134 414Z', '#2a1a24'); P(g, 'M194 396 h32 v28 h-32Z', '', '#ffd04f', 6); [320, 356].forEach(y => B(g, 210, y, 9, 9, '#ffd04f'));
  // arms: folded round one knee, or thrown up
  if (m === 'won') [[-1, 150], [1, 270]].forEach(([d, x]) => { P(g, `M${x} 316 C${x + d * 60} 300 ${x + d * 78} 250 ${x + d * 82} 206`, '', '#c41f2a', 34); B(g, x + d * 84, 188, 20, 21, '#fff'); }); else { P(g, 'M152 320 C104 350 116 404 176 402 M268 320 C316 350 304 404 244 402', '', '#c41f2a', 34); B(g, 190, 404, 20, 18, '#fff'); B(g, 230, 404, 20, 18, '#fff'); }
  P(g, 'M140 284 L160 316 L184 290 L210 322 L236 290 L260 316 L280 284 Q210 262 140 284Z', '#fff', '#d9e2f2', 3);
  [-1, 1].forEach(d => { P(g, `M${210 + d * 76} 176 C${210 + d * 120} 140 ${210 + d * 150} 142 ${210 + d * 160} 126 C${210 + d * 158} 188 ${210 + d * 110} 220 ${210 + d * 76} 214Z`, skin, '#d99a78', 3); }); P(g, 'M126 180 C124 118 160 104 210 104 C260 104 296 118 294 180 C294 246 260 284 210 284 C160 284 126 246 126 180Z', glow(g, 190, 170, 10, 130, '#ffe6cc', skin, '#e0a07c'));
  [156, 264].forEach(x => E(g, x, 224, 20, 13, 'rgba(240,80,90,.45)')); B(g, 210, 208, 10, 9, '#f0a888'); const o = m === 'cross';
  [-1, 1].forEach(d => { const x = 210 + d * 38; E(g, x, 180, 19, m === 'sly' ? 17 : 22, '#fff'); E(g, x + (m === 'sly' ? 7 : 0), 182, 11, 13, '#2a7fd0'); E(g, x + (m === 'sly' ? 7 : 0), 182, 6, 8, INK); E(g, x + (m === 'sly' ? 3 : -4), 176, 4, 4, '#fff'); P(g, o ? `M${210 + d * 14} 158 L${210 + d * 60} 138` : `M${210 + d * 16} ${m === 'sly' && d < 0 ? 152 : 142} Q${210 + d * 38} ${m === 'sly' && d < 0 ? 146 : 126} ${210 + d * 62} ${m === 'sly' && d < 0 ? 156 : 146}`, '', '#8a4a22', 8); });
  P(g, o ? 'M178 256 Q210 232 242 256' : m === 'won' ? 'M170 232 Q210 288 250 232Z' : 'M174 242 Q216 268 250 230', m === 'won' ? '#8a1a2a' : '', m === 'won' ? '#6a1020' : '#8a3a2a', 6); if (m === 'won') P(g, 'M180 236 H240 L234 246 H186Z', '#fff');
  P(g, 'M122 138 C128 60 176 10 262 4 C312 2 342 40 330 74 C306 48 286 56 280 70 C300 96 300 122 298 142 Q210 98 122 138Z', L(g, 122, 0, 330, 0, '#ff5a5a', red, '#8a1220')); P(g, 'M118 140 Q210 96 302 140', '', '#fff', 26); B(g, 332, 84, 18, 18, '#fff');
});

// ---------- the child ----------
export type Kid = 'asleep' | 'drowsy' | 'awake' | 'upset' | 'cry';
const KIDS: Look[] = [{ skin: '#c98a5e', hair: '#2a1a16' }, { skin: '#f6cba8', hair: '#c4552a' }, { skin: '#efbb92', hair: '#e8b84a' }], QUILT = ['#6a54c4', '#2f8f9e', '#c4527e'];
export const BED_W = 760, BED_H = 640;
export const bedBack = (look: number) => make('bedback' + look, BED_W, BED_H, g => {
  const wood = ['#b9794a', '#e9e4f4', '#7a4a34'][look]; E(g, 380, 612, 360, 26, 'rgba(0,0,0,.45)'); P(g, 'M70 600 V130 Q70 96 104 96 Q240 20 380 20 Q520 20 656 96 Q690 96 690 130 V600Z', L(g, 0, 20, 0, 600, shade(wood, 0.15), wood, shade(wood, -0.45))); P(g, 'M112 300 V150 Q250 70 380 70 Q510 70 648 150 V300Z', 'rgba(20,10,30,.2)'); P(g, 'M380 98 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3Z', 'rgba(255,226,140,.8)');
  P(g, 'M170 330 C140 240 190 196 380 196 C570 196 620 240 590 330Z', L(g, 0, 196, 0, 330, '#ffffff', '#b9c6e6'));
});
/** under the covers: shoulders in pyjamas, then the quilt. up: how far the quilt is pulled */
export const quilt = (look: number, up: boolean) => make('quilt' + look + (up ? 'u' : ''), BED_W, BED_H, g => {
  const c = QUILT[look], y = up ? 288 : 372; if (!up) { P(g, 'M262 400 C256 330 300 296 380 296 C460 296 504 330 498 400Z', L(g, 260, 0, 500, 0, '#fff0a8', '#ffd76a', '#d8993a')); [[320, 340], [380, 360], [440, 340], [350, 380], [412, 384]].forEach(([x, yy]) => P(g, `M${x} ${yy - 9} l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z`, '#5a7fe0')); }
  P(g, `M96 ${y + 30} C200 ${y - 16} 560 ${y - 16} 664 ${y + 30} L704 590 Q380 634 56 590Z`, L(g, 0, y, 0, 610, shade(c, 0.22), c, shade(c, -0.4))); g.save(); g.clip(new Path2D(`M96 ${y + 30} C200 ${y - 16} 560 ${y - 16} 664 ${y + 30} L704 590 Q380 634 56 590Z`)); for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = 60 + i * 84 + (r % 2) * 42, yy = y + 80 + r * 62; P(g, `M${x} ${yy - 17} l5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1Z`, 'rgba(255,240,180,.4)'); } [310, 456].forEach(x => { g.fillStyle = glow(g, x, 500, 10, 90, 'rgba(255,255,255,.2)', 'rgba(255,255,255,0)'); g.fillRect(x - 90, 410, 180, 180); }); g.restore();
  P(g, `M90 ${y + 34} C200 ${y - 14} 560 ${y - 14} 670 ${y + 34} L672 ${y + 72} C560 ${y + 26} 200 ${y + 26} 86 ${y + 72}Z`, L(g, 0, y, 0, y + 72, '#fff', '#cdd8f2')); const wood = ['#b9794a', '#e9e4f4', '#7a4a34'][look]; P(g, 'M40 612 V548 Q380 604 720 548 V612 Q380 660 40 612Z', L(g, 0, 548, 0, 640, shade(wood, 0.1), shade(wood, -0.35)));
});
/** 300 by 300, the chin at 150, 270 */
export const kid = (look: number, girl: boolean, k: Kid, f = 0) => make(['kid', look, girl, k, f].join(), 300, 300, g => {
  const { skin, hair } = KIDS[look];
  if (girl) { [-1, 1].forEach(d => { P(g, `M${150 + d * 78} 130 C${150 + d * 150} 110 ${150 + d * 146} 210 ${150 + d * 118} 254 C${150 + d * 96} 220 ${150 + d * 84} 190 ${150 + d * 78} 130Z`, L(g, 0, 110, 0, 254, shade(hair, 0.2), shade(hair, -0.2))); B(g, 150 + d * 88, 136, 15, 13, '#ff6fa8'); }); }
  B(g, 150, 136, 98, 92, hair); [56, 244].forEach(x => B(g, x, 176, 15, 19, skin)); P(g, 'M58 160 C54 104 96 80 150 80 C204 80 246 104 242 160 C242 232 204 272 150 272 C96 272 58 232 58 160Z', glow(g, 126, 150, 10, 150, shade(skin, 0.25), skin, shade(skin, -0.25)));
  if (girl) P(g, 'M56 140 C62 66 238 66 244 140 C220 100 178 96 156 84 C140 112 92 112 56 140Z', hair); else P(g, 'M54 138 C58 62 242 58 246 138 C226 116 214 96 196 118 C184 90 164 96 152 116 C138 92 116 92 106 118 C92 98 72 114 54 138Z M150 56 C140 30 160 22 176 14 C168 32 178 42 172 58Z', hair);
  [96, 204].forEach(x => E(g, x, 208, 21, 13, k === 'cry' ? 'rgba(240,60,60,.6)' : 'rgba(240,80,80,.38)')); eyes(g, 150, 170, 40, k === 'asleep' ? 'shut' : k === 'drowsy' ? 'half' : k === 'awake' ? 'open' : k === 'upset' ? 'wet' : 'shut', 1.35); B(g, 150, 198, 9, 8, shade(skin, -0.08));
  const w = k === 'upset' || k === 'cry'; if (k !== 'asleep') [-1, 1].forEach(d => P(g, w ? `M${150 + d * 24} 132 Q${150 + d * 44} 134 ${150 + d * 62} 148` : `M${150 + d * 22} 136 Q${150 + d * 40} ${k === 'awake' ? 122 : 130} ${150 + d * 60} 136`, '', shade(hair, -0.2), 7));
  if (k === 'cry') { E(g, 150, 234, f ? 32 : 26, f ? 24 : 17, '#7a1a2a'); E(g, 150, 246, 18, 9, '#ff7f8a'); P(g, 'M126 222 Q150 214 174 222', '', '#fff', 7); } else if (k === 'upset') P(g, f ? 'M124 240 Q137 226 150 236 Q163 226 176 240' : 'M126 238 Q150 220 174 238', '', '#7a1a2a', 6); else if (k === 'awake') E(g, 150, 232, f ? 14 : 9, f ? 13 : 8, '#7a1a2a'); else if (k === 'drowsy') P(g, 'M130 228 Q150 240 170 228', '', '#7a1a2a', 6); else P(g, 'M132 228 Q150 242 168 228', '', '#7a1a2a', 5.5);
});
