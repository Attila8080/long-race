// The phone: a joystick. With no TV about, the machine's screen is above the buttons too, close up on your own player.
import type { PhoneCtx, PhoneGame } from '../party/types';
import { esc } from '../party/host';
import { Pad } from '../party/pad';
import { GAMES } from './games';
import { HUES, info } from './list';
import { feed, moment } from './feed';
import type { PubPlayer, View } from './engine';
import { SCENE, cabinet, icon } from './room';
import { SHOWS } from './shows';
import { Ear } from './tv';
import { num } from './ui';
void feed;
const btn = (a: string, text: string, cls = 'big', data = '') => `<button class="${cls}" data-a="g-${a}" ${data}>${text}</button>`, buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* */ } }, nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
const urls = new Map<string, string>(), pic = (k: string, c: () => HTMLCanvasElement) => { let u = urls.get(k); if (!u) { u = c().toDataURL('image/png'); urls.set(k, u); } return u; };
/** what the lines under a role say */
const DO: Record<string, string> = { mouse: 'Eat the crumbs. Cheese makes you brave. Dash when a cat is close.', cat: 'Catch the mice. Run from a brave one. Dash to pounce.', hedgehog: 'One lean, one hop. Cross the road, ride the boats, find an empty gate. Curl up if a car is coming.', lamplighter: 'Row left and right. Hold Spark to send lights up. Keep clear of pink dust and the queen\'s beam.', puffin: 'Lean to run. Lean up at a ladder to climb. Jump the barrels, and light the lamp at the top.', diver: 'You shoot by yourself. Hold Charge and let go for a great wave. Shoot clams to win a pearl, then send it out with Pearl.', 'tin bird': 'Hold Left or Right to shoot that way. Swap changes your toy. A gold key joins you to another bird, and you both steer.', gardener: 'Hold Peas to keep shooting. The caterpillar splits where you hit it. Dodge anything that comes onto the grass.', frog: 'Lean the stick into a corner to hop that way. Leap jumps two blocks. Hop off the edge only where a lily pad floats.', mole: 'Steer to dig. Face a beetle down a tunnel and hold Pump until it pops. Watch out for newts, they breathe fire.', driver: 'Lean into the bends, your car goes by itself. Turbo when the road is clear, Brake behind a tractor. Ice creams fill your turbo.', farmer: 'Hold Fire. Shoot a saucer that is lifting a sheep, catch the sheep and land it. Horn clears the sky around you. Fly off one side to come in at the other.', 'axe thrower': 'You hit hardest. Hold Throw and point the stick. Potion clears everything near you. Find keys for the larder, and the trapdoor down.', 'boot runner': 'You are the fastest. Hold Throw and point the stick. Potion clears everything near you. Find keys for the larder, and the trapdoor down.', 'hat wizard': 'Your potions reach furthest. Hold Throw and point the stick. Potion clears everything near you. Find keys for the larder, and the trapdoor down.', 'bow shooter': 'You shoot fast and hard. Hold Throw and point the stick. Potion clears everything near you. Find keys for the larder, and the trapdoor down.' };

export class ArcadePhone implements PhoneGame<View> {
  start = SCENE; v: View | null = null; c: PhoneCtx | null = null; pads: Record<string, Pad> = {}; pad: Pad | null = null; menu = false; cv = document.createElement('canvas'); note = document.createElement('div'); running = false; last = 0; cam = { x: 960, y: 610 }; key = ''; ear = new Ear(); said = ''; top = document.createElement('b');
  rules = `<p><b>Your phone is the joystick.</b> Put your left thumb down anywhere on the left and lean it.</p><p><b>Tickets.</b> Your place on each machine wins you tickets. Most tickets at the end wins.</p>`;
  me(v = this.v) { return v && this.c ? v.players.find(p => p.rid === this.c!.rid) : undefined; }
  lobby(v: View, c: PhoneCtx) { this.v = v; this.c = c; const m = this.me(v); if (!m) return ''; const night = v.settings.machine === 'night', g = info(String(v.settings.machine)); return `<div class="card acol" style="--c:${HUES[m.i]}"><i></i><div><b>${esc(m.name)}</b><p>This is your colour all night.</p></div></div><div class="card"><label class="fld">${night ? 'Arcade night' : 'The machine'}</label>${night ? '<p class="sub">A different machine each time.</p>' : `<div class="amac"><img src="${pic('c' + g.id, () => cabinet(g, 120))}" alt=""><div><b style="color:${g.hue}">${g.name}</b><p>${g.what}</p></div></div>`}</div>`; }
  playing(v = this.v) { return !!v && (v.phase.k === 'play' || v.phase.k === 'intro') && !!this.me(v); }
  busy(v: View) { return this.playing(v); }
  changed(v: View, was: View | null, c: PhoneCtx) {
    this.v = v; this.c = c; const m = this.me(); if (!m) return; if (!this.playing(v)) this.menu = false;
    if (this.playing(v)) { const id = v.machine; let p = this.pads[id]; if (!p) { const R = GAMES[id]; p = this.pads[id] = new Pad({ buttons: R.buttons, four: R.four, ...(R.eight ? { notches: 1 } : {}), menu: () => { this.menu = true; this.cover(); c.render(); } }, q => this.c!.send({ ...q, id })); } if (this.pad !== p) { this.pad?.hide(); this.pad = p; this.cv.className = 'aview kview'; p.view.appendChild(this.cv); this.note.className = 'anote'; p.view.appendChild(this.note); this.top.className = 'atop'; p.view.appendChild(this.top); } }
    const old = was && this.me(was); if (v.phase.k === 'play' && (!was || was.phase.k !== 'play' || (old && old.role !== m.role))) buzz([60, 50, 60]); this.cover(); this.loop();
  }
  cover() { if (this.pad) { this.pad.show(this.playing() && !this.menu); this.pad.el.classList.toggle('alone', !!this.c?.alone); } }
  screen(v: View, c: PhoneCtx) {
    this.v = v; this.c = c; this.cover(); const m = this.me(v), ph = v.phase; if (!m) return { key: 'none', body: '<div class="watch"><p>Finding your seat…</p></div>' };
    if (this.playing(v)) { const g = info(v.machine); return { key: 'play' + this.menu, body: `<div class="prompt huge">${g.name}</div><div class="card rules">${g.how.map(h => `<p><b>${h[0]}.</b> ${h[1]}</p>`).join('')}</div>${btn('back', 'Back to the game')}` }; }
    if (ph.k === 'result') return { key: 'res' + ph.at, body: `<div class="prompt huge" style="color:${HUES[m.i]}">${v.players.length > 1 ? nth(m.place) + ' place' : 'Game over'}</div><p class="sub lg center">${num(m.pts)} points</p><div class="atix"><b>+${m.got}</b> ticket${m.got === 1 ? '' : 's'}</div><p class="sub lg center">${m.best ? 'You set a new high score!' : `Best on this machine: ${num(v.tops[v.machine].pts)}, ${esc(v.tops[v.machine].name)}`}</p><p class="sub center" data-until="${v.until}" data-fmt="${v.round + 1 < v.tour.length ? 'Next game' : 'The final count'} in {s}"></p>` };
    if (ph.k === 'over') return { key: 'over', body: `<div class="prompt huge">The final count</div>${this.table(v)}` }; return { key: 'x', body: '' };
  }
  table(v: View) { const l = v.players.slice().sort((a, b) => b.tickets - a.tickets || b.wins - a.wins); return `<div class="atab">${l.map((p: PubPlayer) => `<div style="--c:${HUES[p.i]}"><i>${l.filter(q => q.tickets > p.tickets).length + 1}</i><b>${esc(p.name)}</b><span>${p.tickets}</span></div>`).join('')}</div>`; }
  press(a: string) { if (a === 'g-back') { this.menu = false; this.cover(); return true; } return false; }

  // ---------- behind the buttons ----------
  loop() { if (this.running) return; this.running = true; this.last = performance.now(); const go = (t: number) => { if (!this.v || !this.playing()) { this.running = false; this.cover(); return; } requestAnimationFrame(go); const dt = Math.min(0.1, (t - this.last) / 1000); if (dt < 0.015) return; this.last = t; if (this.pad!.showing) try { this.tick(dt); } catch (e) { console.error(e); } }; requestAnimationFrame(go); }
  tick(dt: number) {
    const v = this.v!, c = this.c!, now = c.now(), m = this.me()!, S = SHOWS[v.machine], intro = v.phase.k === 'intro', s = c.alone && !intro ? moment(v.machine, now) : null; this.cv.style.display = this.top.style.display = s ? 'block' : 'none'; this.note.style.display = s ? 'none' : 'block';
    if (!s) { const n = Math.ceil((v.until - now) / 1000), g = info(v.machine), k = [v.machine, intro ? n : 'on', m.role].join(); if (k !== this.said) { this.said = k; this.note.innerHTML = `<img src="${m.role ? pic([g.id, m.role, m.i].join(), () => S.face(m.role, m.i)) : pic('i' + g.id, () => icon(g.id, 90))}" alt=""><div><b style="color:${HUES[m.i]}">${esc(m.name)}</b><p>${intro ? (n > 3 ? g.name : 'Starting in ' + Math.max(1, n)) : m.role ? `You are a ${m.role}` : 'Watch the TV'}</p></div><small>${intro ? g.how.slice(0, 2).map(h => h[0] + '. ' + h[1]).join('<br>') : DO[m.role] || ''}</small>`; } return; }
    const wide = innerWidth > innerHeight, w = innerWidth, h = wide ? innerHeight : Math.max(240, innerHeight - 290), d = Math.min(2, devicePixelRatio || 1), cv = this.cv, cw = Math.round(w * d), ch = Math.round(h * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const g = cv.getContext('2d')!, at = S.look(s, m.i), z = Math.min(cw, ch * 1.25) / at.w, vw = cw / z, vh = ch / z, key = v.round + v.machine; const tx = Math.max(Math.min(960, 80 + vw / 2), Math.min(Math.max(960, 1840 - vw / 2), at.x)), ty = Math.max(Math.min(610, 150 + vh / 2), Math.min(Math.max(610, 1075 - vh / 2), at.y)), far = Math.hypot(tx - this.cam.x, ty - this.cam.y) > 700, e = far || key !== this.key ? 1 : Math.min(1, dt * 7); this.key = key; this.cam.x += (tx - this.cam.x) * e; this.cam.y += (ty - this.cam.y) * e;
    // the hosting phone's board, out of sight, makes the sounds; here only this player's own buzzes are wanted
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0626'; g.fillRect(0, 0, cw, ch); g.textBaseline = 'alphabetic'; g.setTransform(z, 0, 0, z, cw / 2 - this.cam.x * z, ch / 2 - this.cam.y * z); S.draw(g, s, { me: m.i, now, dt, name: i => v.players.find(p => p.i === i)?.name || '' }); const t = S.line(s, m.i); if (this.top.textContent !== t) this.top.textContent = t;
  }
}
