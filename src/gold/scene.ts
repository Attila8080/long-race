// Fool's Gold's pictures. The hoard, the table, the baubles, the heart, the claw, the coal and Madame Magpie are photographs of models (art.py). A picture of
// the same name in art/ replaces any of them. The numbers and the light are painted here.
import { oval as E, round as B, line as L, glow, once, type G2 } from '../party/brush';
import { dots, light } from '../party/light';
import { ART, type StartScene } from '../party/start';
import { TUNES } from './sound';

export const C = { night: '#0c0a1c', panel: 'rgba(20,10,28,.9)', card: '#2c1230', gold: '#ffcf5c', cream: '#fff3da', dim: '#d9bfcf', ink: '#1d0c18', red: '#ff5a5f', good: '#8fe6a4', wine: '#7a1a30' };
export const DISP = "Limelight, Georgia, serif", TEXT = 'Nunito, system-ui, sans-serif';
export const COL = ['#ff6b6b', '#5cb3ff', '#ffb03a', '#5fd08a', '#b98bff', '#ff8fc4', '#4fd6d0', '#c7d64a'];
const store = new Map<string, HTMLCanvasElement>(), loaded = new Map<string, HTMLImageElement>();
const file = (id: string) => ART.find(a => a.split('.')[0] === id);
/** a picture from art/ once it has arrived */
export function pic(id: string): HTMLImageElement | null { let i = loaded.get(id); if (!i) { const f = file(id); if (!f) return null; i = new Image(); i.src = '../art/' + f; loaded.set(id, i); } return i.complete && i.naturalWidth ? i : null; }
export type Thing = 'bauble' | 'coal' | 'heart' | 'claw';
export const urlOf = (t: Thing) => { const f = file('B1_gold_' + t); return f ? '../art/' + f : ''; };
export const ready = () => ['S2_gold', 'S2_gold_table', 'B1_gold_bauble', 'B1_gold_coal', 'B1_gold_heart', 'B1_gold_claw', 'B1_gold_pie_shut', 'B1_gold_pie_talk', 'B1_gold_pie_blink'].forEach(pic);

/** pictures as big as the screen, or nearly: only the few in use are kept */
const big = new Map<string, HTMLCanvasElement>();
/** paint something w by h of the stage, at the TV's own size, once. x, y: where on the stage its corner is */
function sheet(key: string, x: number, y: number, w: number, h: number, paint: (g: G2) => void) { const k = dots(1920) / 1920, id = key + ',' + k; if (!big.has(id) && big.size > 3) { const k0 = big.keys().next().value!; big.get(k0)!.width = 0; big.delete(k0); } return once(big, id, w * k, h * k, g => { g.scale(k, k); g.translate(-x, -y); paint(g); }); }
function paintRoom(g: G2, dark: number, id: string) { const i = pic(id); g.fillStyle = L(g, 0, 0, 0, 1080, '#0c0a1c', '#3a0d20'); g.fillRect(0, 0, 1920, 1080); if (i) g.drawImage(i, 0, 0, 1920, 1080); if (dark) { g.fillStyle = `rgba(8,4,16,${dark})`; g.fillRect(0, 0, 1920, 1080); } }
/** a light that stays where it is: x, y, how far it reaches, and how strong */
export type Lamp = [number, number, number, number];
/** the room, darkened by dark (0 to 1), with the lights that stay put already in it */
export function room(g: G2, dark: number, lamps: Lamp[] = [], id = 'S2_gold_table') { g.drawImage(sheet(['room', id, dark, pic(id) ? 1 : 0, lamps.join()].join(), 0, 0, 1920, 1080, q => { paintRoom(q, dark, id); lamps.forEach(([x, y, r, a]) => shine(q, x, y, r, '#ffd98a', a)); }), 0, 0, 1920, 1080); }
/** the front of the table, over the feet of whoever stands behind it */
export function tableFront(g: G2, dark: number) { const id = 'S2_gold_table', y = 820; g.drawImage(sheet(['front', dark, pic(id) ? 1 : 0].join(), 0, y, 1920, 1080 - y, q => { q.beginPath(); q.moveTo(0, 888); q.quadraticCurveTo(960, 754, 1920, 888); q.lineTo(1920, 1080); q.lineTo(0, 1080); q.closePath(); q.clip(); paintRoom(q, dark, id); }), 0, y, 1920, 1080 - y); }
/** the whole picture going red, like a held breath */
export function dread(g: G2, a: number) { g.globalAlpha = a; g.drawImage(sheet('dread', 0, 0, 1920, 1080, q => shine(q, 960, 560, 1500, '#a00820')), 0, 0, 1920, 1080); g.globalAlpha = 1; }
/** one of the photographs, its middle at x, y */
export function thing(g: G2, t: Thing, x: number, y: number, s: number, rot = 0) {
  const i = pic('B1_gold_' + t); g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (i) g.drawImage(i, -s / 2, -s / 2, s, s); else if (t === 'coal') B(g, 0, 0, s * 0.36, s * 0.34, '#2a2630'); else if (t === 'claw') B(g, 0, 0, s * 0.36, s * 0.36, '#8a1024'); else B(g, 0, 0, s * 0.38, s * 0.38, '#f0a82c'); g.restore();
}
/** a bauble with words on it. The ball is lower and smaller than its picture, to leave room for the ring */
export function bauble(g: G2, x: number, y: number, s: number, word: string, rot = 0) {
  thing(g, 'bauble', x, y, s, rot); if (!word) return; g.save(); g.translate(x, y + s * 0.035); g.rotate(rot); g.textAlign = 'center'; const z = s * (word.length > 3 ? 0.235 : word.length > 2 ? 0.29 : 0.42); g.font = `900 ${z}px ${TEXT}`; g.lineJoin = 'round'; g.lineWidth = z * 0.2; g.strokeStyle = '#3a1403'; g.strokeText(word, 0, z * 0.35); g.fillStyle = '#fff6d8'; g.fillText(word, 0, z * 0.35); g.restore();
}
/** Madame Magpie */
export function magpie(g: G2, x: number, y: number, h: number, now: number, talking: boolean) {
  const f = talking && Math.floor(now / 150) % 3 ? 'talk' : now % 4700 < 140 ? 'blink' : 'shut', i = pic('B1_gold_pie_' + f) || pic('B1_gold_pie_shut'); if (!i) return; const w = (h * i.naturalWidth) / i.naturalHeight; thing(g, 'bauble', x + h * 0.02, y + h * 0.63, h * 0.5); g.save(); g.translate(x, y + h * 0.45); g.rotate(Math.sin(now / 1500) * 0.025); g.translate(0, -h * 0.45); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore();
}
const wide = new Map<string, HTMLCanvasElement>(), asked = new Set<string>();
const soft = (q: G2, r: number, c: string) => { q.fillStyle = glow(q, r, r, r * 0.02, r, c, c + '00'); q.fillRect(0, 0, r * 2, r * 2); };
/** a soft light, painted once. On a TV a big one that comes back at the same size is kept at that size, because stretching it every time is slow */
export function shine(g: G2, x: number, y: number, r: number, c: string, a = 1) {
  g.globalAlpha = a; if (light.on && r > 150 && r < 600) { r = Math.round(r); const n = dots(r * 2), key = c + n; if (wide.has(key) || asked.has(key)) { if (!wide.has(key) && wide.size > 5) wide.delete(wide.keys().next().value!); g.drawImage(once(wide, key, n, n, q => soft(q, n / 2, c)), Math.round(x) - r, Math.round(y) - r, r * 2, r * 2); g.globalAlpha = 1; return; } if (asked.size > 99) asked.clear(); asked.add(key); }
  g.drawImage(once(store, 'shine' + c, 200, 200, q => soft(q, 100, c)), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
}
export function coins(g: G2, x: number, y: number, t: number, n = 26) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i * 7) % 13 / 13 - 0.5) * 2, v = 520 + (i % 5) * 130, px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + 900 * t * t; if (py > 1100) continue; E(g, px, py, 13 * Math.abs(Math.cos(t * 9 + i)) + 2, 13, i % 3 ? '#ffcf5c' : '#fff0b8'); } }

export const SCENE: StartScene = {
  art: 'S2_gold', music: TUNES.theme, snow: true, paint(g) { g.fillStyle = L(g, 0, 0, 0, 1080, '#0c0a1c', '#5a0f22'); g.fillRect(0, 0, 1920, 1080); [[1300, 700, 190], [1600, 760, 220], [1460, 480, 200]].forEach(([x, y, r]) => B(g, x, y, r, r, '#f0a82c')); },
  how: [['Hang two baubles', 'Everybody sees one. Only you see the other. Say what it is, or say what it isn\'t.'], ['Win the pick', 'Win a quick test and you pick who to open baubles with. The gold adds up. Coal halves it.'], ['Share or snatch', 'Both share: half each. One snatches: they take it all, and get coal next time. Both snatch: nobody gets a thing.'], ['Everybody else', 'Call what each of them will do, for 50 a time. You may whisper to one of them.']],
};
