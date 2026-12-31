// Plays a song (songs.ts) step by step, in time with a clock, on the TV or on a phone. Every sound is handed to the sound system a little before it is due, so a busy
// picture can't make it late, and what is handed over is looked up at the last moment, so a light that has just been switched on is heard straight away.
import { desk } from '../party/audio';
import { light } from '../party/light';
import { Clock } from '../wrap/deck';
import { KIT, MARK } from './kit';
import { RATE, pack, unpack } from './voice';
import { clips, type Snd } from './engine';
import type { Hit } from './music';
import type { Song } from './songs';

/** how far ahead sounds are handed over, seconds */
const AHEAD = 0.35;
let ac: AudioContext | null = null, kit: AudioBuffer | null = null, shift = 0, asked = 0; const mine = new Map<string, AudioBuffer>();
/** fetch the kit. Call it as often as you like. True when it is here */
export function ready(): boolean {
  const d = desk(); if (!d) return false; if (d.ac !== ac) { ac = d.ac; kit = null; asked = 0; mine.clear(); }
  if (!kit && performance.now() > asked) { asked = performance.now() + 8000; const at = ac; d.tune('N5_beats_kit').then(b => { if (!b || at !== ac) return; kit = b; const x = b.getChannelData(0), r = b.sampleRate; let k = 0; for (let i = 0; i < r * 0.14; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i; shift = k / r - MARK; if (Math.abs(shift) > 0.09) shift = 0; /* some browsers leave a little silence at the start of a file */ }); } return !!kit;
}
/** a phone's own finished sound, for hearing its beat before the TV does. Its Snd has the id 'own' */
export function mineIs(x: Float32Array | null) { clips.delete('own'); mine.delete('own'); if (x) clips.set('own', pack(x)); }
function clip(id: string): AudioBuffer | null {
  let b = mine.get(id); if (b) return b; const s = clips.get(id); if (!s || !ac) return null; let x = unpack(s), r = RATE;
  try { b = ac.createBuffer(1, x.length, r); } catch { const y = new Float32Array(x.length * 2); for (let i = 0; i < y.length; i++) y[i] = (x[i >> 1] + (x[(i + 1) >> 1] || 0)) / 2; x = y; r = RATE * 2; b = ac.createBuffer(1, x.length, r); } // older iPhones won't have anything under 22,000
  b.getChannelData(0).set(x); if (mine.size > 24) mine.clear(); mine.set(id, b); return b;
}
let sounding = 0; const MOST = 64;
/** play one sound at a moment on the sound system's own clock */
function strike(out: AudioNode, when: number, vol: number, pan: number, hit: Hit | null, snd: Snd | null) {
  if (!ac || !kit || (light.on && sounding >= MOST)) return; const own = snd && snd.id ? clip(snd.id) : null, slot = own ? null : KIT[hit ? hit.slot : 'toy' + snd!.toy]; if (!own && !slot) return;
  const src = ac.createBufferSource(), g = ac.createGain(), rate = hit ? hit.rate : own ? 1 : snd!.rate; src.buffer = own || kit; src.playbackRate.value = rate; const long = own ? own.duration : slot![1], len = hit ? Math.min(long / rate, hit.len) : long / rate;
  g.gain.setValueAtTime(vol, when); if (hit && hit.len < long / rate) { g.gain.setValueAtTime(vol, when + len - 0.04); g.gain.linearRampToValueAtTime(0, when + len); } src.connect(g); let n: AudioNode = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; } n.connect(out);
  src.start(when, own ? 0 : Math.max(0, slot![0] + shift), len * rate + 0.01); sounding++; src.onended = () => { sounding--; n.disconnect(); };
}
/** one sound, now */
export function tap(hit: Hit | null, snd: Snd | null, vol = 0.6) { const d = desk(); if (!d || !ready()) return; strike(d.out, d.ac.currentTime + 0.005, vol * (hit ? hit.vol : 1), 0, hit, snd); }
/** a toy sound as plain numbers at our rate, to be twisted by the phone */
export function toy(n: number): Float32Array | null { if (!kit) return null; const s = KIT['toy' + n], r = kit.sampleRate, x = kit.getChannelData(0).slice(Math.max(0, Math.round((s[0] + shift) * r)), Math.round((s[0] + shift + s[1]) * r)), k = r / RATE, y = new Float32Array(Math.floor(x.length / k)); for (let i = 0; i < y.length; i++) y[i] = ((x[Math.floor(i * k)] || 0) + (x[Math.floor(i * k + k / 2)] || 0)) / 2; return y; }
/** numbers, straight to the speaker */
export function hear(x: Float32Array) { const d = desk(); if (!d) return; const b = d.ac.createBuffer(1, x.length * 2, RATE * 2), y = b.getChannelData(0); for (let i = 0; i < y.length; i++) y[i] = i % 2 ? (x[i >> 1] + (x[(i >> 1) + 1] || 0)) / 2 : x[i >> 1]; const s = d.ac.createBufferSource(), g = d.ac.createGain(); s.buffer = b; g.gain.value = 0.8; s.connect(g); g.connect(d.out); s.start(); }

export class Mixer {
  private bus: GainNode | null = null; private at = -1; private zero = 0; private next = 0; private clock = new Clock(); private seen: { t: number; d: number }[] = []; private was = 0; private wasAt = 0; private still = 0; private on: AudioContext | null = null;
  /** for tests: sounds played, and how far the song has been from its clock, ms */
  played = 0; off = 0;
  /** call it with every picture. now: what the song's clock says. vol: 0 to 1 */
  run(song: Song | null, now: number, vol = 0.62) {
    const d = desk(); if (!d || !song || !ready()) { this.stop(); return; } const mono = performance.now(), ctx = d.ac; if (this.on !== ctx) { this.bus = null; this.on = ctx; this.seen = []; this.at = -1; }
    // the sound system's clock moves in jumps on a TV, so the furthest ahead it has been in the last two seconds is the truth
    this.seen.push({ t: mono, d: ctx.currentTime - mono / 1000 }); while (this.seen.length > 1 && mono - this.seen[0].t > 2000) this.seen.shift();
    if (now - this.was < (mono - this.wasAt) * 0.5) this.still += mono - this.wasAt; else this.still = 0; this.was = now; this.wasAt = mono; if (this.still > 350) { this.stop(); return; } // the game stands still while it can't hear the phones, and so does the music
    const zero = mono / 1000 + Math.max(...this.seen.map(x => x.d)) - (this.clock.at(now, mono) - song.at) / 1000, step = song.step / 1000, time = (n: number) => (n + (n % 2 ? song.swing : 0)) * step;
    if (this.at !== song.at || !this.bus) { this.stop(); this.bus = ctx.createGain(); this.bus.gain.value = vol; this.bus.connect(d.out); this.at = song.at; this.zero = zero; this.next = 0; }
    const slip = zero - this.zero; this.off = slip * 1000; this.zero += Math.abs(slip) > 0.12 ? slip : Math.max(-0.001, Math.min(0.001, slip)); const here = ctx.currentTime;
    if (this.zero + time(this.next) < here - 0.01) this.next = Math.max(this.next, Math.ceil((here - this.zero) / step)); while (this.next < song.steps && this.zero + time(this.next) < here + AHEAD) { const t = Math.max(here, this.zero + time(this.next)); for (const n of song.notes(this.next)) { strike(this.bus, t, n.vol, n.pan, n.hit || null, n.snd || null); this.played++; } this.next++; }
  }
  stop() { const b = this.bus, c = this.on; this.at = -1; if (!b || !c) return; this.bus = null; try { b.gain.setTargetAtTime(0, c.currentTime, 0.04); } catch { /* */ } setTimeout(() => b.disconnect(), 400); }
}
/** where a song is, in steps, for a picture of it. Below 0 before it starts */
export const where = (song: Song, now: number) => (now - song.at) / song.step;
