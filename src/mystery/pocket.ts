// The board in your hand: the same house as the TV's, on the Play screen. Everyone's place and every weapon are on it, a
// walk is played out as it happens, and when it is your move you tap a room to go there.
// It is ordinary HTML over one painted picture, so the screen can be redrawn at any time.
import { ROOMS, SUSPECTS, W0, xy } from './board';
import { paintPlan, S, BX, BY, BW, BH } from './art';
import { Scares } from './scares';
import { T, type View } from './engine';

let ready = false;
/** paint the plan once, lamps and all, with names big enough for a phone */
function plan() {
  if (ready) return; ready = true;
  const k = 0.9, cv = document.createElement('canvas'), all = paintPlan(1920, 1080, k); cv.width = BW * k; cv.height = BH * k; const g = cv.getContext('2d')!; g.scale(k, k); g.drawImage(all, -BX, -BY, 1920, 1080);
  const m = document.createElement('canvas'); m.width = BW / 4; m.height = BH / 4; const c = m.getContext('2d')!; new Scares().lamps(c, 0, 1, 1, 0, null); c.globalAlpha = 1; c.fillStyle = 'rgb(84,76,84)'; c.fillRect(0, 0, m.width, m.height);
  g.globalCompositeOperation = 'multiply'; g.drawImage(m, 0, 0, BW, BH); g.globalCompositeOperation = 'source-over';
  g.textAlign = 'center'; g.font = "42px 'Abril Fatface', Georgia, serif"; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(12,5,16,.85)'; g.fillStyle = '#fbf5ea';
  ROOMS.forEach(r => { const x = (r.x + r.w / 2) * S, y = r.y * S + 50; g.strokeText(r.name, x, y, r.w * S - 14); g.fillText(r.name, x, y, r.w * S - 14); });
  const st = document.createElement('style'); st.textContent = `.mboard{background-image:url('${cv.toDataURL('image/jpeg', 0.84)}')}`; document.head.appendChild(st);
}
const px = (x: number) => (x / BW * 100).toFixed(2) + '%', py = (y: number) => (y / BH * 100).toFixed(2) + '%';
const at = (p: number) => { if (p < 100) { const r = ROOMS[p]; return { x: (r.x + r.w / 2) * S, y: (r.y + r.h / 2) * S + 18 }; } const c = xy(p); return { x: (c.x + 0.5) * S, y: (c.y + 0.5) * S }; };

export interface Pick { r: number; ok: boolean; note: string }
/** me: this player's suspect. picks: rooms that can be tapped now, those in reach first */
export function board(v: View, me: number, now: number, picks: Pick[], big: boolean): string {
  plan(); const ph = v.phase, mover = ph.k === 'move' ? v.players[v.turn].suspect : -1, turn = ph.k === 'over' ? -1 : v.players[v.turn].suspect;
  let h = picks.map(p => { const r = ROOMS[p.r]; return `<button class="mgo ${p.ok ? 'ok' : ''}" data-a="g-go" data-r="${p.r}" aria-label="${r.name}: ${p.note}" style="left:${px(r.x * S)};top:${py(r.y * S)};width:${px(r.w * S)};height:${py(r.h * S)}"><span>${p.note}</span></button>`; }).join('');
  ROOMS.forEach((r, i) => v.weapons.map((a, w) => ({ a, w })).filter(x => x.a === i).forEach((x, n, all) => { h += `<i class="mwpn pic p${W0 + x.w}" style="left:${px((r.x + r.w / 2) * S + (n - (all.length - 1) / 2) * 62)};top:${py((r.y + r.h) * S - 32)}"></i>`; }));
  const here = new Map<number, number[]>(); v.places.forEach((p, s) => { if (s !== mover) here.set(p, (here.get(p) || []).concat(s)); });
  const one = (s: number, x: string, y: string, more = '') => { const p = v.players.find(q => q.suspect === s); return `<i class="mtok pic p${s}${p ? '' : ' idle'}${s === me ? ' me' : ''}${s === turn ? ' turn' : ''}" style="--c:${SUSPECTS[s].color};left:${x};top:${y};${more}"></i>`; };
  here.forEach((who, p) => {
    const c = at(p), row = p < 100 ? (ROOMS[p].w > 7 ? 4 : 3) : 9; who.sort((a, b) => +(a === me) - +(b === me)); // you are never underneath
    who.forEach((s, n) => { const line = Math.floor(n / row), inLine = Math.min(row, who.length - line * row); h += p < 100 ? one(s, px(c.x + (n % row - (inLine - 1) / 2) * 82), py(c.y + line * 60 - (who.length > row ? 14 : 0))) : one(s, px(c.x + n * 26), py(c.y - n * 20)); });
  });
  if (ph.k === 'move') { // the walk, picked up wherever it has got to
    const stops = [ph.from, ...ph.path].map(at), name = 'w' + ph.at.toString(36), long = Math.max(1, ph.path.length) * T.hop, end = stops[stops.length - 1];
    h += `<style>@keyframes ${name}{${stops.map((s, n) => `${(n / Math.max(1, stops.length - 1) * 100).toFixed(1)}%{left:${px(s.x)};top:${py(s.y)}}`).join('')}}</style>` + one(mover, px(end.x), py(end.y), `animation:${name} ${long}ms linear ${Math.round(Math.min(0, ph.at - now))}ms both`);
  }
  return `<div class="mhouse"><div class="mwin${big ? ' wide' : ''}"><div class="mboard">${h}</div></div><button class="mzoom" data-a="g-big">${big ? 'Smaller' : 'Bigger'}</button></div>`;
}
