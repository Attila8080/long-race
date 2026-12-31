// The computer players, and whoever stands in for a phone that has gone. They press the same buttons a person does, and see only what is on the screen.
import { WHO } from './cast';
import { BTN, playing, slabs, tap, type Fighter, type World } from './world';

interface Mind { at: number; let: number }
const minds = new Map<string, Mind>();
/** seconds between thoughts, how often a chance is taken, how often a blow is seen coming */
const LEVEL = [{ think: 0.42, dare: 0.4, see: 0.05 }, { think: 0.24, dare: 0.7, see: 0.22 }, { think: 0.13, dare: 0.93, see: 0.5 }];
export function forget() { minds.clear(); }
export function think(w: World, f: Fighter, level: number) {
  let m = minds.get(f.rid); if (!m || m.at > w.t + 2) minds.set(f.rid, (m = { at: 0, let: 0 }));
  if (m.let && w.t >= m.let) { f.b = 0; m.let = 0; } if (w.t < m.at) return; const L = LEVEL[level] || LEVEL[1], r = Math.random; m.at = w.t + L.think * (0.7 + r() * 0.6);
  const go = (x: number, y = 0) => { f.x0 = x; f.y0 = y; }, press = (b: number, hold = 0) => { tap(f, b, hold > 0); m!.let = hold ? w.t + hold : 0; };
  const them = w.f.filter(q => q !== f && playing(q) && q.back <= 0 && (!w.teams || q.side !== f.side)); go(0);
  if (f.bird) { const q = them[0]; if (!q) return; go(Math.max(-1, Math.min(1, (q.x - f.x) / 200))); if (Math.abs(q.x - f.x) < 60 && r() < L.dare) press(BTN.hit); return; }
  if (!playing(f) || f.back > 0) return; const S = slabs(w), W = WHO[f.who], firm = S.filter(s => s.y < 1000);
  if (f.hang >= 0) { if (r() < 0.75) go(-f.hangSide, 1); else press(BTN.jump); return; }
  // over nothing: home first
  const under = firm.some(s => f.x > s.x + 8 && f.x < s.x + s.w - 8 && s.y > f.y - 12);
  if (f.on < 0 && !under) {
    const s = firm.slice().sort((a, b) => dist(a, f) - dist(b, f))[0], mid = Math.max(s.x + 40, Math.min(s.x + s.w - 40, f.x)); go(Math.sign(mid - f.x) || 1);
    if (f.vy > 60) { if (f.jumps < 1 && f.y > s.y - 60) press(BTN.jump); else if (!f.leapt && f.y > s.y + 20 && f.jumps > 0) { f.y0 = 1; press(BTN.trick); } } return;
  }
  // about to be hit?
  const foe = them.slice().sort((a, b) => Math.hypot(a.x - f.x, (a.y - f.y) * 1.4) - Math.hypot(b.x - f.x, (b.y - f.y) * 1.4))[0]; if (!foe) return;
  const dx = foe.x - f.x, dy = foe.y - f.y, ax = Math.abs(dx), dir = Math.sign(dx) || 1;
  if (f.on >= 0 && ax < 170 && Math.abs(dy) < 120 && (foe.wind > 0 || foe.move) && r() < L.see) { if (r() < 0.3) { go(-dir); } press(BTN.guard, 0.35); return; }
  // something nice nearby
  const g = w.gifts.filter(x => !(x.k !== 'pie' && f.has) && !(x.k === 'pie' && f.wob < 30)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  if (g && g.y > 0 && Math.hypot(g.x - f.x, g.y - f.y) < Math.max(260, ax * 0.8) && r() < 0.8) { go(Math.sign(g.x - f.x)); if (g.y < f.y - 90 && f.on >= 0) press(BTN.jump); return; }
  // don't walk off the end
  const here = f.on >= 0 ? S[f.on] : null, edge = !!here && ((dir > 0 && f.x > here.x + here.w - 55) || (dir < 0 && f.x < here.x + 55));
  if (r() > L.dare) { go(edge ? -dir : r() < 0.6 ? dir * 0.5 : 0); return; }
  if (f.has === 'cracker' && ax > 120 && ax < 620 && Math.abs(dy) < 160) { f.face = dir; go(dir * 0.3); press(BTN.hit); return; }
  if (ax < 105 * W.reach && dy < -50 && dy > -190) { go(0, 1); press(BTN.hit, foe.wob > 70 && r() < 0.6 ? 0.3 : 0); return; }
  if (f.on < 0 && dy > 40 && dy < 190 && ax < 60 && f.x > firm[0].x - 200) { go(0, -1); press(BTN.hit); return; }
  if (ax < 125 * W.reach && Math.abs(dy) < 70) { const big = foe.wob > 55 && r() < 0.55, low = r() < 0.18; f.face = dir; go(low ? 0 : dir * 0.75, low ? -1 : 0); if (!f.rest && r() < 0.25 && !((edge || f.on < 0) && (W.trick === 'roll' || W.trick === 'zip')) && (W.trick !== 'crunch' || foe.stun > 0 || foe.dizzy > 0 || r() < 0.4)) { go(dir * 0.3, 0); press(BTN.trick); } else press(BTN.hit, big ? 0.25 + r() * 0.3 : 0); return; }
  const far: Record<string, [number, number]> = { steam: [90, 190], yarn: [160, 460], flame: [180, 700], roll: [140, 420], zip: [120, 300], spikes: [120, 330], ring: [0, 130], crunch: [60, 140] }, z = far[W.trick]; if (!f.rest && ax > z[0] && ax < z[1] && Math.abs(dy) < 90 && r() < 0.45 && !((edge || f.on < 0) && (W.trick === 'roll' || W.trick === 'zip'))) { f.face = dir; go(dir * 0.3, 0); press(BTN.trick); return; }
  // get closer
  go(dir); if (f.on >= 0 && (dy < -90 || edge) && r() < 0.8) { if (edge && ax > 520) go(-dir); press(BTN.jump, 0.2); } else if (f.on < 0 && dy < -60 && f.vy > 0 && f.jumps < 1) press(BTN.jump); else if (f.on >= 0 && dy > 90 && here && !here.h) go(0, -1);
}
const dist = (s: { x: number; y: number; w: number }, f: Fighter) => Math.hypot(Math.max(0, s.x - f.x, f.x - s.x - s.w), (s.y - f.y) * 0.5);
