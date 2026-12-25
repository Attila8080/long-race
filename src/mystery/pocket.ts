// The board in your hand: the same house as the TV's, on the Play screen. Everyone's place and every weapon are on it, a
// walk is played out as it happens, and when it is your move you tap a room to go there.
// It is ordinary HTML over one painted picture, so the screen can be redrawn at any time.
import { ROOMS, SUSPECTS, W0, MIDDLE, COLS, ROWS, xy, trail, ways, type Way, type Pt } from './board';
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

/** a route with its arrowhead, in squares, for the drawing laid over the plan */
function way(l: Pt[], cls: string) {
  if (l.length < 2) return ''; const e = l[l.length - 1], b = l[l.length - 2], a = Math.atan2(e.y - b.y, e.x - b.x) * 180 / Math.PI, d = 'M' + l.map(p => p.x + ' ' + p.y).join('L');
  return `<g class="${cls}"><path class="u" d="${d}"/><path class="o" d="${d}"/><path class="h" transform="translate(${e.x} ${e.y}) rotate(${a.toFixed(0)})" d="M.6 0L-.4 .55L-.15 0L-.4 -.55Z"/></g>`;
}
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (n: number, more: string) => `<svg class="mdie" viewBox="0 0 30 30" style="${more}"><rect width="30" height="30" rx="6"/>${PIPS[n].map(p => `<circle cx="${7 + (p % 3) * 8}" cy="${7 + Math.floor(p / 3) * 8}" r="2.9"/>`).join('')}</svg>`;

/** me: this player's suspect. picks: the ways to every room, when this player may tap one */
export function board(v: View, me: number, now: number, picks: Way[], big: boolean): string {
  plan(); const ph = v.phase, mover = ph.k === 'move' ? v.players[v.turn].suspect : -1, turn = ph.k === 'over' ? -1 : v.players[v.turn].suspect;
  let h = picks.map(p => { const r = ROOMS[p.r]; return `<button class="mgo ${p.ok ? 'ok' : ''}" data-a="g-go" data-r="${p.r}" aria-label="${r.name}: ${p.note}" style="left:${px(r.x * S)};top:${py(r.y * S)};width:${px(r.w * S)};height:${py(r.h * S)}"><span>${p.note}</span></button>`; }).join('');
  ROOMS.forEach((r, i) => v.weapons.map((a, w) => ({ a, w })).filter(x => x.a === i).forEach((x, n, all) => { h += `<i class="mwpn pic p${W0 + x.w}" style="left:${px((r.x + r.w / 2) * S + (n - (all.length - 1) / 2) * 62)};top:${py((r.y + r.h) * S - 32)}"></i>`; }));
  // the roll lies on the rug by the tree, and the ways from here run out from it. Everyone sees them; only the walker can tap
  if (ph.k === 'rolled' && ph.dice.length) {
    const from = v.places[turn], all = picks.length ? picks : ways(from, ph.steps), late = `animation-delay:${Math.round(ph.at - now)}ms`;
    h += `<svg class="mways late" style="${late}" viewBox="0 0 ${COLS} ${ROWS}">${all.filter(w => !w.ok).map(w => way(w.line, 'far')).join('')}${all.filter(w => w.ok).map(w => way(w.line, 'near')).join('')}</svg>`;
    h += `<div class="mroll" style="left:${px((MIDDLE.x + MIDDLE.w / 2) * S)};top:${py((MIDDLE.y + MIDDLE.h / 2) * S)}">${ph.dice.map(d => die(d, late)).join('')}<b class="late" style="${late}">${ph.steps} steps</b></div>`;
  }
  if (ph.k === 'move' && !ph.tunnel) h += `<svg class="mways" viewBox="0 0 ${COLS} ${ROWS}">${way(trail(ph.from, ph.path), 'near')}</svg>`;
  const here = new Map<number, number[]>(); v.places.forEach((p, s) => { if (s !== mover) here.set(p, (here.get(p) || []).concat(s)); });
  const one = (s: number, x: string, y: string, more = '', inside = '') => { const p = v.players.find(q => q.suspect === s); return `<i class="mtok pic p${s}${p ? '' : ' idle'}${s === me ? ' me' : ''}${s === turn ? ' turn' : ''}" style="--c:${SUSPECTS[s].color};left:${x};top:${y};${more}">${inside}</i>`; };
  here.forEach((who, p) => {
    const c = at(p), row = p < 100 ? (ROOMS[p].w > 7 ? 4 : 3) : 9; who.sort((a, b) => +(a === me) - +(b === me)); // you are never underneath
    who.forEach((s, n) => { const line = Math.floor(n / row), inLine = Math.min(row, who.length - line * row); h += p < 100 ? one(s, px(c.x + (n % row - (inLine - 1) / 2) * 82), py(c.y + line * 60 - (who.length > row ? 14 : 0))) : one(s, px(c.x + n * 26), py(c.y - n * 20)); });
  });
  if (ph.k === 'move') { // the walk, picked up wherever it has got to
    const stops = [ph.from, ...ph.path].map(at), name = 'w' + ph.at.toString(36), long = Math.max(1, ph.path.length) * T.hop, end = stops[stops.length - 1];
    h += `<style>@keyframes ${name}{${stops.map((s, n) => `${(n / Math.max(1, stops.length - 1) * 100).toFixed(1)}%{left:${px(s.x)};top:${py(s.y)}}`).join('')}}</style>` + one(mover, px(end.x), py(end.y), `animation:${name} ${long}ms linear ${Math.round(Math.min(0, ph.at - now))}ms both`, ph.tunnel ? '' : `<b>${Math.max(0, ph.path.length - Math.floor(Math.max(0, now - ph.at) / T.hop)) || ''}</b>`);
  }
  return `<div class="mhouse"><div class="mwin${big ? ' wide' : ''}"><div class="mboard">${h}</div></div><button class="mzoom" data-a="g-big">${big ? 'Smaller' : 'Bigger'}</button></div>`;
}
