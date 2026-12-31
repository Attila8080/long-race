// The phone of somebody who sits a tournament game out: how it is going, swapping in, cheering on the TV, and a warm-up worth points.
import { esc } from '../panel';
import { CHEERS, type BenchView } from './leg';

const SWING = 1500, GOES = 8, ROUNDS = 3; // ms for the needle there and back
export class Bench {
  private hits: boolean[] | null = null; private began = 0; private rounds = 0; private zone = 40; private best = 0; private last = '';
  constructor(private send: (m: any) => void) {}
  screen(d: BenchView): { key: string; body: string } {
    const h = this.hits, z = `<div class="wzone" style="left:${this.zone}%"></div>`, got = h ? h.filter(Boolean).length : 0;
    const warm = h ? `<div class="card center"><p class="prompt">Warm-up</p><div class="wbar">${z}<div class="wneedle" style="animation-duration:${SWING}ms"></div></div><p class="wdots">${Array.from({ length: GOES }, (_, i) => `<i class="${i < h.length ? (h[i] ? 'hit' : 'miss') : ''}"></i>`).join('')}</p><button class="big" data-a="b-hit">Stop it in the green</button></div>`
      : `<div class="card center"><p class="prompt">${this.last || 'Warm up for points'}</p><p>Your best is worth ${Math.max(d.warm, this.best)} of 3 points in the tournament.</p>${this.rounds < ROUNDS ? `<button class="big alt" data-a="b-warm">${this.rounds ? 'Try to beat it' : 'Start the warm-up'}<small>${ROUNDS - this.rounds} go${ROUNDS - this.rounds > 1 ? 'es' : ''} left</small></button>` : ''}</div>`;
    const mates = d.seats.filter(x => !x.bot), bots = d.seats.filter(x => x.bot), sw = (l: typeof mates) => l.map(x => `<button class="big alt" data-a="b-swap" data-v="${esc(x.rid)}">${esc(x.name)}</button>`).join('');
    const top = d.note ? `<p class="prompt center">${esc(d.note)}</p>` : `<p class="prompt center">${d.known ? 'You are on the bench' : 'You are in from the next game'}</p>`;
    // the live scores are left out of the key while the needle swings: a redraw would start it again
    return { key: ['bench', h ? h.length + '/' + this.zone : JSON.stringify(d), this.rounds, this.last].join('|'), body: `<div class="bench">${top}<p class="hint center">${esc(d.title)}: ${esc(d.game)}</p>
      ${d.seats.length && !h ? `<div class="card center"><p>${d.known ? 'Your team has one swap this game. Go in for:' : 'Or play now, in place of a computer:'}</p><div class="bots">${sw(mates)}${sw(bots)}</div></div>` : d.used && !h ? '<p class="hint center">Your team has used its swap for this game.</p>' : ''}
      ${d.known ? warm : ''}
      <div class="card center"><p>Cheer them on. It shows on the TV.</p><div class="cheers">${CHEERS.map(e => `<button data-a="b-cheer" data-v="${e}">${e}</button>`).join('')}</div></div>
      ${d.live.length && !h ? `<div class="card">${d.live.slice(0, 8).map((x, i) => `<p class="blive"><i>${i + 1}</i><b>${esc(x.name)}</b><span>${x.pts}</span></p>`).join('')}</div>` : ''}</div>` };
  }
  /** a press. True to redraw */
  press(a: string, v: string): boolean {
    if (a === 'b-cheer') { this.send({ t: 'cheer', e: v }); return false; }
    if (a === 'b-swap') { this.send({ t: 'swap', rid: v }); return false; }
    if (a === 'b-warm') { this.hits = []; this.rounds++; this.next(); return true; }
    if (a === 'b-hit' && this.hits) {
      // where the needle is: along and back at an even speed, as in the style sheet
      const t = ((performance.now() - this.began) % SWING) / SWING, x = (t < 0.5 ? t * 2 : 2 - t * 2) * 100; this.hits.push(x >= this.zone - 1.5 && x <= this.zone + 21.5);
      if (this.hits.length >= GOES) { const n = this.hits.filter(Boolean).length, pts = n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0; this.last = `${n} of ${GOES} in the green`; if (pts > this.best) this.best = pts; this.hits = null; this.send({ t: 'warm', n: pts }); } else this.next();
      return true;
    }
    return false;
  }
  private next() { this.zone = 5 + Math.round(Math.random() * 74); this.began = performance.now(); }
}
