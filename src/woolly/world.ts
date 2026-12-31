// The six worlds: what is where. Each one is written as a walk from left to right: so much ground, a gap, a shelf over it with wool on.
// Everything is measured in squares; there are 15 rows and row 0 is at the top. Read README.md before adding to them.
export const ROWS = 15;
export type Power = 'deer' | 'robin' | 'snow' | 'pud';
/** a sock walks, a pincushion walks and can't be jumped on, a moth flutters, a sprout jumps up and down */
export type Beast = 'sock' | 'pin' | 'moth' | 'sprout';
export interface Foe { k: Beast; x: number; y: number; /** how far it goes, left and right of x */ a: number; b: number; ph: number }
export interface Lift { x: number; y: number; w: number; dx: number; dy: number; secs: number; ph: number }
export interface World {
  id: string; name: string; what: string; w: number; cells: string[]; foes: Foe[]; lifts: Lift[]; start: { x: number; y: number }; finish: number; /** where the moth waits: from, to, and its floor */ boss: [number, number, number] | null; /** where the wind rises: from and to, across and down */ winds: [number, number, number, number][];
  /** balls of wool and golden buttons there are */ wool: number; buttons: number;
}
/*  the squares:   # ground   = shelf you can jump up through   X block that breaks   B present full of wool   1 2 3 4 present with a jumper in it
    o wool   P golden button   ^ spikes   S spring   i ice   < > conveyor   C lantern (carry on from here)   F the finish   G the wardrobe door */
const SOLID = '#XB1234i<>G';
export const solid = (c: string) => SOLID.indexOf(c) >= 0;
export const present = (c: string) => c === 'B' || (c >= '1' && c <= '4');
export const POWERS: Record<string, Power> = { 1: 'deer', 2: 'robin', 3: 'snow', 4: 'pud' };

class Walk {
  g: string[][] = Array.from({ length: ROWS }, () => []); x = 0; h = 3; from = 0; foes: Foe[] = []; lifts: Lift[] = []; boss: World['boss'] = null; winds: World['winds'] = []; fill = '#';
  private wide(n: number) { for (const r of this.g) while (r.length < n) r.push(' '); }
  put(x: number, y: number, s: string) { this.wide(x + s.length); for (let i = 0; i < s.length; i++) if (s[i] !== ' ' && y >= 0 && y < ROWS) this.g[y][x + i] = s[i]; return this; }
  /** ground w wide and h high. up: how much higher than before */
  go(w: number, up = 0, top = this.fill) { this.h = Math.max(1, this.h + up); this.from = this.x; this.wide(this.x + w); for (let i = 0; i < w; i++) for (let k = 0; k < this.h; k++) this.g[ROWS - 1 - k][this.x + i] = k === this.h - 1 ? top : '#'; this.x += w; return this; }
  gap(w: number) { this.from = this.x; this.wide(this.x + w); this.x += w; return this; }
  /** something d along from where this piece began and u above the ground: 1 stands on it */
  at(d: number, u: number, s: string) { return this.put(this.from + d, ROWS - this.h - u, s); }
  /** a wall or step of ground on top of the ground */
  box(d: number, w: number, u: number, c = '#') { for (let k = 1; k <= u; k++) this.at(d, k, c.repeat(w)); return this; }
  foe(k: Beast, d: number, u = 1, ph = 0) { this.foes.push({ k, x: this.from + d + 0.5, y: ROWS - this.h - u + 1, a: 0, b: 0, ph }); return this; }
  lift(d: number, u: number, w: number, dx: number, dy: number, secs: number, ph = 0) { this.lifts.push({ x: this.from + d, y: ROWS - this.h - u, w, dx, dy: -dy, secs, ph }); return this; }
  wind(d: number, w: number, lo: number, hi: number) { this.winds.push([this.from + d, this.from + d + w, Math.max(0, ROWS - this.h - hi), ROWS - this.h - lo + 1]); return this; }
  /** the end: a post to run past, and room to stop */
  end() { this.go(16); this.at(6, 1, 'F'); return this; }
  done(id: string, name: string, what: string): World {
    this.wide(this.x); const cells = this.g.map(r => r.join('')), at = (x: number, y: number) => (y < 0 || y >= ROWS || x < 0 || x >= this.x ? ' ' : cells[y][x]); let wool = 0, buttons = 0, finish = this.x - 8;
    cells.forEach(r => { for (let i = 0; i < r.length; i++) { if (r[i] === 'o') wool++; else if (r[i] === 'P') buttons++; else if (r[i] === 'F') finish = i; } });
    for (const f of this.foes) { // walkers turn round at edges and walls
      if (f.k === 'moth') { f.a = f.b = 2.5; continue; } if (f.k === 'sprout') continue; const x = Math.floor(f.x), y = f.y; const ok = (q: number) => (solid(at(q, y)) || at(q, y) === '=') && !solid(at(q, y - 1)) && at(q, y - 1) !== '^' && at(q, y - 1) !== 'S';
      while (f.a < 5 && ok(x - f.a - 1)) f.a++; while (f.b < 5 && ok(x + f.b + 1)) f.b++; }
    let y = 0; while (y < ROWS && !solid(at(2, y))) y++; return { id, name, what, w: this.x, cells, foes: this.foes, lifts: this.lifts, start: { x: 2.5, y }, finish, boss: this.boss, winds: this.winds, wool, buttons };
  }
}

function street() { // roofs and washing lines: how to run, jump, bump and bounce
  const w = new Walk(); w.go(16).at(8, 1, 'ooo').at(12, 4, 'B1B'); w.go(10, 1).at(3, 1, 'ooo').foe('sock', 6);
  w.gap(3).at(0, 3, 'ooo'); w.go(12).at(2, 4, '=====').at(2, 5, 'ooooo').foe('sock', 7).at(9, 4, 'B'); w.go(8, 2).at(2, 1, 'oooo');
  w.gap(4).at(0, 3, 'oooo'); w.go(14, -2).foe('sock', 5).foe('moth', 10, 4).at(3, 4, 'X1X').at(9, 4, '====').at(9, 5, 'oooo').at(10, 8, '===').at(11, 9, 'P');
  w.go(6).at(3, 1, 'C'); w.gap(9).at(1, 1, '=======').at(1, 2, 'ooooooo').at(3, 5, '===').at(3, 6, 'ooo'); w.go(12, 1).foe('sock', 4).foe('sock', 9, 1, 0.5).at(5, 4, 'BXB');
  w.go(8, 2).at(3, 1, 'S').at(2, 7, 'ooo'); w.go(6, 4).at(1, 1, 'oooo'); w.gap(4).at(1, 2, 'oo'); w.go(14, -4).foe('moth', 6, 3).foe('sock', 10).at(4, 4, 'X4X').at(9, 5, '===').at(9, 6, 'ooo');
  w.gap(3); w.go(5, 1).at(1, 1, 'ooo'); w.gap(3); w.go(5, 1).at(1, 1, 'ooo').at(2, 5, 'P').at(1, 4, '==='); w.gap(3); w.go(10, -1).foe('sock', 6).at(4, 1, 'C');
  w.go(12, -2).at(1, 4, '====').at(1, 5, 'oooo').at(6, 7, '====').at(6, 8, 'ooPo').foe('moth', 8, 3); w.gap(4).at(0, 3, 'oooo'); w.go(12, 1).foe('sock', 4).foe('sock', 8, 1, 0.4).at(5, 4, 'B1B'); w.go(6, 1).at(1, 1, 'oooo'); w.go(6, 1).at(1, 1, 'oooo');
  return w.end().done('street', 'Washing Line Street', 'Run, jump and mind the odd socks');
}
function woods() { // ice, and sprouts that jump out of holes
  const w = new Walk(); w.go(14).at(7, 1, 'ooo').at(9, 4, 'B3B'); w.go(14, 0, 'i').at(4, 1, 'oooooo').foe('sock', 9); w.gap(3).foe('sprout', 1, 0).at(0, 4, 'ooo'); w.go(10, 1).foe('pin', 6).at(4, 4, '====').at(4, 5, 'oooo');
  w.go(12, 1, 'i').at(3, 4, 'XBX').foe('sock', 7).at(9, 1, 'o'); w.gap(4).foe('sprout', 1.5, 0).at(0, 4, 'oooo'); w.go(8, 0, 'i').at(3, 1, 'oo'); w.gap(4).foe('sprout', 1.5, 0, 0.5).at(0, 4, 'oooo'); w.go(10, -1).at(3, 1, 'C').at(6, 4, '3').foe('moth', 8, 4);
  w.go(5, 2); w.go(5, 2).at(1, 1, 'ooo'); w.go(5, 2).at(1, 1, 'ooo'); w.gap(5).at(1, 1, 'ooo'); w.go(16, -5, 'i').foe('sock', 6).foe('sock', 10, 1, 0.5).foe('moth', 12, 4).at(5, 4, '===').at(5, 5, 'ooo').at(9, 7, '===').at(10, 8, 'P');
  w.gap(3); w.go(3, 1).at(1, 1, 'o'); w.gap(3).foe('sprout', 1, 0); w.go(3, 1).at(1, 1, 'o'); w.gap(3).foe('sprout', 1, 0, 0.5); w.go(12, 0).at(4, 1, 'C').foe('pin', 9).at(7, 4, '====').at(7, 5, 'oPoo');
  w.go(18, -1, 'i').at(5, 1, '^').at(11, 1, '^^').at(4, 4, 'ooo').at(10, 4, 'oooo').at(15, 4, 'B'); w.go(10, 1).foe('sock', 5).foe('pin', 8); w.gap(5).at(1, 1, '===').at(1, 2, 'ooo'); w.go(8, 1).at(3, 1, 'S').at(2, 7, 'oPo').at(2, 6, '==='); w.go(12, -2, 'i').foe('sock', 6).at(3, 4, 'B1B').foe('moth', 9, 4); w.go(6, 1).at(1, 1, 'oooo');
  return w.end().done('woods', 'Sprout Woods', 'Slippery ice, and sprouts that jump');
}
function factory() { // conveyors, lifts and blocks to smash
  const w = new Walk(); w.go(14).at(7, 4, 'B4B').at(6, 1, 'ooo'); w.go(12, 0, '>').at(3, 1, 'oooooo').foe('sock', 8); w.go(12, 1, '<').foe('sock', 5).at(3, 4, 'XXXX').at(3, 5, 'oooo'); w.gap(8).lift(0.5, 1, 3, 4, 0, 5).at(2, 4, 'oooo');
  w.go(10).foe('pin', 5).at(3, 4, 'B1B'); w.go(4).box(1, 2, 3, 'X').at(1, 5, 'oo'); w.go(12, 0, '>').at(5, 1, '^').at(9, 1, '^').at(4, 4, 'ooo').at(8, 4, 'ooo'); w.gap(3); w.go(8, 0).at(3, 1, 'C').foe('moth', 6, 4);
  w.gap(7).lift(0, 1, 3, 0, 4, 5).lift(4, 2, 3, 0, 4, 5, 0.5).at(1, 6, 'ooooo'); w.go(10, 3).foe('sock', 6).at(3, 1, 'ooo'); w.go(8, -4).at(2, 1, 'S').at(1, 6, 'ooo').at(4, 8, '===').at(5, 9, 'P');
  w.go(14, 0, '<').foe('sock', 5).foe('sock', 9, 1, 0.5).foe('pin', 12).at(4, 4, 'X4XBX'); w.gap(4).at(1, 3, 'oo'); w.go(5, 1, '>').at(1, 1, 'ooo'); w.gap(4).at(1, 3, 'oo'); w.go(5, 1, '<').at(1, 1, 'ooo'); w.gap(4).at(1, 3, 'oo');
  w.go(10, -1).at(3, 1, 'C').at(6, 4, 'B2B'); w.gap(14).lift(0, 1, 3, 4, 0, 4.5).lift(8, 2, 3, 4, 0, 4.5, 0.5).at(5, 4, 'oooo').at(6, 7, 'P'); w.go(12, 1, '>').foe('pin', 4).foe('sock', 8).at(5, 4, '====').at(5, 5, 'oooo');
  w.go(6).box(2, 2, 4, 'X').at(2, 6, 'oP'); w.go(14, 0, '<').at(5, 1, '^^').at(10, 1, '^').at(4, 4, 'oooo').foe('moth', 9, 5); w.go(8, 1).foe('sock', 5).at(3, 4, 'B1B');
  return w.end().done('factory', 'The Toy Works', 'Moving belts, lifts and pincushions');
}
function clouds() { // rising wind, springs and a long way down
  const w = new Walk(); w.go(12).at(6, 1, 'ooo').at(7, 4, 'B2B'); w.gap(4).at(0, 3, 'oooo'); w.go(6).foe('sock', 3); w.gap(9).wind(1, 7, -1, 6).at(2, 6, 'ooooo'); w.go(8, 2).at(3, 4, 'B'); w.gap(4).at(0, 1, '====').at(0, 2, 'oooo').at(1, 5, '===').at(2, 6, 'o'); w.go(8, -1).foe('moth', 5, 3).at(4, 1, 'S').at(3, 8, 'ooo').at(6, 7, '===').at(7, 8, 'P');
  w.gap(8).lift(0, 1, 3, 4.5, 0, 5).at(2, 4, 'oooo'); w.go(8, 1).at(3, 1, 'C').at(5, 4, '2'); w.gap(14).wind(1, 4, -2, 7).wind(8, 5, -2, 7).at(2, 5, 'oo').at(5, 7, 'ooo').at(9, 5, 'ooo'); w.go(6, 1).foe('pin', 3); w.gap(3); w.go(4, 1).at(1, 1, 'oo'); w.gap(3).foe('moth', 1, 3); w.go(4, 1).at(1, 1, 'oo'); w.gap(3); w.go(10, -3).foe('sock', 5).at(3, 4, 'B3B');
  w.gap(5).at(1, 1, '===').at(1, 2, 'ooo'); w.gap(5).at(1, 3, '===').at(1, 4, 'ooo'); w.gap(5).at(1, 1, '===').at(1, 2, 'ooo'); w.go(9).at(3, 1, 'C').foe('moth', 6, 4); w.gap(16).wind(1, 14, -2, 5).at(3, 5, 'oooo').at(9, 5, 'oooo').foe('moth', 8, 7).at(7, 8, 'ooo'); w.go(8, 2).at(3, 1, 'S').at(3, 7, 'P').at(2, 6, '===');
  w.go(10, -2).foe('sock', 4).foe('pin', 8).at(4, 4, 'B1B'); w.gap(8).lift(0, 1, 3, 0, 3, 4).lift(4.5, 2, 3, 0, 3, 4, 0.5).at(1, 6, 'ooooo'); w.go(8, 1).at(2, 1, 'oooo'); w.gap(4).at(0, 3, 'oPoo'); w.go(6).foe('sock', 3);
  return w.end().done('clouds', 'Up in the Clouds', 'Ride the wind and hop the washing');
}
function caves() { // spikes, sprouts and springs in the dark
  const w = new Walk(); const roof = (d: number, n: number, k: number) => { for (let i = 0; i < k; i++) w.put(w.from + d, i, '#'.repeat(n)); }; w.go(14).at(7, 1, 'ooo').at(9, 4, 'B4B'); roof(0, 14, 2); w.go(12, 1).at(4, 1, '^^').at(3, 4, 'oooo').foe('pin', 9); roof(0, 12, 3); w.gap(4).foe('sprout', 1.5, 0).at(0, 4, 'oooo'); roof(0, 4, 2); w.go(10, 1).foe('sock', 5).at(3, 4, '1'); roof(0, 10, 2);
  w.go(10, 1).box(4, 2, 3, 'X').at(2, 1, 'o').foe('sock', 8); roof(0, 10, 2); w.go(8, -2).at(4, 1, 'S').at(3, 7, 'ooo'); roof(0, 8, 1); w.go(8, 4).at(2, 1, 'oooo'); roof(0, 8, 1); w.go(6, -5).at(3, 1, 'C'); roof(0, 6, 2);
  w.gap(4).foe('sprout', 1.5, 0).at(0, 4, 'oooo'); w.go(3); w.gap(4).foe('sprout', 1.5, 0, 0.33); w.go(3).at(1, 1, 'o').at(0, 4, '===').at(1, 5, 'P'); w.gap(4).foe('sprout', 1.5, 0, 0.66); w.go(12).foe('moth', 6, 3).at(5, 4, 'B3B').foe('sock', 9); roof(0, 12, 2);
  w.gap(8).lift(0, 1, 3, 4.5, 0, 5).at(2, 3, 'oooo'); w.go(6, 1).at(2, 1, '^').at(1, 4, 'ooo'); w.go(6, 1).at(2, 1, '^').at(1, 4, 'ooo'); w.go(10, 1).at(3, 1, 'C').foe('pin', 7).at(5, 4, '====').at(5, 5, 'oooo'); roof(0, 10, 1); w.gap(5).at(1, -1, '===').at(1, 0, 'ooo'); w.go(14, -3).foe('sock', 5).foe('pin', 9).foe('sock', 12, 1, 0.5).at(4, 4, 'XBXBX').at(5, 8, 'oPo').at(5, 7, '==='); roof(0, 14, 2);
  w.gap(4).foe('sprout', 1.5, 0); w.go(6, 1).at(2, 1, 'S').at(1, 6, 'oo'); w.go(7, 4).at(1, 1, 'oooo'); w.gap(9).lift(0.5, 0, 3, 0, 3, 4).at(5, 1, '===').at(5, 2, 'ooo'); w.go(12, -4).at(4, 1, '^^').foe('sprout', 8, 1).at(3, 4, 'oooo').at(9, 4, '1'); roof(0, 12, 2); w.go(8, 1).foe('sock', 4).at(2, 4, '====').at(2, 5, 'ooPo'); roof(0, 8, 2);
  return w.end().done('caves', 'The Pudding Caves', 'Spikes, springs and jumping sprouts');
}
function wardrobe() { // a bit of everything, then the moth herself
  const w = new Walk(); w.go(14).at(6, 1, 'ooo').at(8, 4, 'B1B'); w.go(10, 1).foe('sock', 4).foe('moth', 7, 4); w.gap(4).at(0, 3, 'oooo'); w.go(10, 0, '>').at(5, 1, '^').at(4, 4, 'ooo').foe('sock', 8); w.gap(4).foe('sprout', 1.5, 0).at(0, 4, 'oooo'); w.go(10, 1).foe('pin', 5).at(3, 4, 'B3B').at(3, 8, 'ooo').at(3, 7, '==='); w.gap(8).lift(0, 1, 3, 4.5, 0, 5).at(2, 4, 'oooo');
  w.go(8).at(3, 1, 'C').foe('moth', 6, 4); w.go(6, 2, 'i').at(1, 1, 'oooo'); w.go(6, 2, 'i').at(1, 1, 'oooo'); w.gap(5).at(1, 0, 'ooo'); w.go(12, -4, '<').foe('sock', 5).foe('sock', 9, 1, 0.5).at(4, 4, 'XX4X').at(5, 8, 'oPo').at(5, 7, '==='); w.gap(9).wind(1, 7, -1, 6).at(2, 6, 'ooooo'); w.go(10, 1).foe('pin', 4).foe('sock', 8).at(4, 4, '====').at(4, 5, 'oPoo');
  w.gap(4).foe('sprout', 1.5, 0); w.go(4); w.gap(4).foe('sprout', 1.5, 0, 0.5); w.go(8, 1).at(3, 1, 'S').at(2, 7, '===').at(2, 8, 'oPo'); w.go(12, -2).at(4, 1, 'C').at(7, 4, '1B3B2');
  w.go(26); w.boss = [w.from, w.x, ROWS - w.h]; w.at(5, 4, '====').at(17, 4, '===='); w.go(3); for (let u = 1; u <= 11; u++) w.at(1, u, 'G');
  return w.end().done('wardrobe', "The Moth's Wardrobe", 'She has been eating the jumpers. Bop her when she lands');
}
export const WORLDS: World[] = [street(), woods(), factory(), clouds(), caves(), wardrobe()];
/** a square that is something other than what it was drawn as, once it has been opened, broken or taken */
export const cell = (L: World, x: number, y: number) => (x < 0 || x >= L.w ? '#' : y >= ROWS ? ' ' : y < 0 ? (L.cells[0][x] === 'G' ? 'G' : ' ') : L.cells[y][x]);
export const idx = (L: World, x: number, y: number) => y * L.w + x;
/** there and back again, from 0 to 1, easing at each end */
export const sway = (t: number, secs: number, ph = 0) => 0.5 - 0.5 * Math.cos((t / secs + ph) * Math.PI * 2);
/** where a lift is: its left end and its top */
export const liftAt = (l: Lift, t: number): [number, number] => { const k = sway(t, l.secs, l.ph); return [l.x + l.dx * k, l.y + l.dy * k]; };
/** where a beast is: the middle of its feet, and which way it looks */
export function foeAt(f: Foe, t: number): [number, number, number] {
  if (f.k === 'moth') { const q = t * 0.9 + f.ph * 6; return [f.x + Math.sin(q) * f.a, f.y + Math.sin(q * 2.3) * 0.7, Math.cos(q) > 0 ? 1 : -1]; }
  if (f.k === 'sprout') { const q = ((t / 2.4 + f.ph) % 1) * 2.4; return [f.x, q > 1.6 ? f.y + 2 : f.y + 2 - 7.5 * (4 * (q / 1.6) * (1 - q / 1.6)), 1]; }
  const len = f.a + f.b; if (len < 0.5) return [f.x, f.y, 1]; const v = f.k === 'pin' ? 1.3 : 2, q = (t * v + f.ph * len * 2) % (len * 2); return q < len ? [f.x - f.a + q, f.y, 1] : [f.x + f.b - (q - len), f.y, -1];
}
