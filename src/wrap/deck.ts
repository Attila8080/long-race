// Playing a song so that it stays in time with the game's clock, on whatever is making the sound.
// A sound system has its own clock, which on a TV moves in jumps of a fifth of a second and can fall behind when the TV is busy. So the two
// clocks are compared all the time, the song is started at the exact spot, and if it has slipped it is picked up again where it should be.
import { desk } from '../party/audio';

/** a clock that only ever hears about the time late: the quickest news is the truest. For a phone's idea of the host's time, or a screen's idea of its sound */
export class Clock {
  private best = -Infinity; private low = 0;
  /** now: what the clock was just said to be, ms. Gives it back steadied */
  at(now: number, mono = performance.now()): number {
    const d = now - mono; if (d >= this.best) { this.best = d; this.low = 0; } else if (this.best - d > 250) { if (!this.low) this.low = mono; else if (mono - this.low > 600) { this.best = d; this.low = 0; } } else this.low = 0;
    return mono + this.best;
  }
}

/** a sound on top of the song. t: seconds after the song starts */
export interface Cue { t: number; id: string; vol: number; rate: number }
type Voice = { src: AudioBufferSourceNode; vol: GainNode };
export class Deck {
  private game = new Clock(); private bufs: (AudioBuffer | null)[] = []; private id = ''; private ac: AudioContext | null = null; private on: Voice[] = []; private zero = 0; private at = 0; private slip = 0;
  private seen: { t: number; d: number }[] = []; private still = 0; private was = 0; private wasAt = 0;
  /** for tests: how far the song is from where it should be, ms, and how often it was picked up again */
  off = 0; again = 0;
  private extras = new Map<string, AudioBuffer | null>(); private next = 0; private due: AudioBufferSourceNode[] = [];
  /** for tests: how many cues have been played */
  cued = 0;
  get playing() { return this.on.length > 0; }
  /** fetch a song and its extra layer, and let the last ones go */
  load(ids: string[]) {
    const d = desk(); if (!d) return; if (d.ac !== this.ac) { this.stop(); this.ac = d.ac; this.id = ''; this.seen = []; this.extras.clear(); } const key = ids.join(); if (key === this.id) return; this.stop(); this.id = key; this.bufs = [];
    Promise.all(ids.map(i => d.tune(i))).then(b => { if (this.id === key) { this.bufs = b; if (!b[0]) this.id = ''; } });
  }
  /** call this with every picture. at: when the song starts, on the game's clock. extra: how loud the second layer is, 0 to 1. tempo: how fast to play it. cues: other sounds to play exactly on time, in order */
  run(ids: string[], at: number, now: number, extra: number, tempo = 1, cues: Cue[] = [], vol = 0.5) {
    const d = desk(); if (!d) { this.stop(); return; } this.load(ids); const mono = performance.now(), ac = d.ac;
    // how the sound's clock runs against this screen's, from the last two seconds
    this.seen.push({ t: mono, d: ac.currentTime - mono / 1000 }); while (this.seen.length > 1 && mono - this.seen[0].t > 2000) this.seen.shift(); if (!this.bufs[0]) return;
    // the game stops its clock while it can't hear the phones: the song waits too
    if (now - this.was < (mono - this.wasAt) * 0.5) this.still += mono - this.wasAt; else this.still = 0; this.was = now; this.wasAt = mono; if (this.still > 350) { this.stop(); return; }
    const map = Math.max(...this.seen.map(x => x.d)), pos = (this.game.at(now, mono) - at) / 1000, here = mono / 1000 + map, end = this.bufs[0]!.duration / tempo;
    if (this.on.length && this.at === at) {
      this.off = (here - this.zero - pos) * 1000; if (Math.abs(this.off) > 45) { if (!this.slip) this.slip = mono; if (mono - this.slip > 900) { this.stop(0.08); this.again++; } } else this.slip = 0;
    } else if (this.on.length) this.stop();
    if (!this.on.length && pos < end - 0.5 && pos > -3 && mono - this.seen[0].t > 500) {
      this.zero = here - pos; this.at = at; this.slip = 0; const when = Math.max(this.zero, ac.currentTime + 0.12), from = when - this.zero;
      this.on = this.bufs.map((b, i) => { if (!b) return null; const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.playbackRate.value = tempo; const v = i ? extra * vol * 1.5 : vol; g.gain.setValueAtTime(from > 0 ? 0 : v, when); if (from > 0) g.gain.linearRampToValueAtTime(v, when + 0.05); src.connect(g); g.connect(d.out); src.start(when, from * tempo); return { src, vol: g }; }).filter(Boolean) as Voice[]; this.lift = extra; this.next = 0;
    }
    if (this.on.length) this.cue(d, cues);
    if (this.on[1] && Math.abs(extra - this.lift) > 0.02) { this.lift = extra; this.on[1].vol.gain.setTargetAtTime(extra * vol * 1.5, ac.currentTime, 0.5); }
  }
  /** the sounds of the next half second are handed over now, so that a busy picture can't make them late */
  private cue(d: NonNullable<ReturnType<typeof desk>>, cues: Cue[]) {
    const now = d.ac.currentTime; for (const c of cues) if (!this.extras.has(c.id)) { this.extras.set(c.id, null); d.tune(c.id).then(b => { this.extras.set(c.id, b); }); }
    while (this.next < cues.length && this.zero + cues[this.next].t < now + 0.6) {
      const c = cues[this.next++], at = this.zero + c.t, b = this.extras.get(c.id); if (at < now + 0.01 || !b) continue; const src = d.ac.createBufferSource(), g = d.ac.createGain(); src.buffer = b; src.playbackRate.value = c.rate; g.gain.value = c.vol; src.connect(g); g.connect(d.out); src.start(at); this.cued++; this.due.push(src); src.onended = () => { this.due = this.due.filter(x => x !== src); };
    }
  }
  private lift = 0;
  stop(fade = 0.25) { const l = this.on; if (!l.length) return; this.on = []; this.due.forEach(s => { try { s.stop(); } catch { /* */ } }); this.due = []; l.forEach(v => { try { const t = this.ac!.currentTime; v.vol.gain.cancelScheduledValues(t); v.vol.gain.setTargetAtTime(0, t, fade / 3); v.src.stop(t + fade + 0.05); } catch { /* it never started */ } }); }
}
