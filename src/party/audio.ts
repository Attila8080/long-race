// Sound for party-layer games: effects made in Web Audio (no files needed) and quiet looping music from audio/ if it is there.
// Pages live one folder down, so files are at ../audio/.
import { light } from './light';
import { AHEAD } from '../quality';
import { prefs, savePrefs, onPrefs } from '../soundprefs';
declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
let ac: AudioContext | null = null, master: GainNode | null = null, music: GainNode | null = null, dim: GainNode | null = null;
// every effect goes through fx, which also feeds the echo; the music does not
let fx: GainNode | null = null, send: GainNode | null = null, wet = 0;
// recorded voices have a way out of their own, past everything that squeezes and mixes the rest, so a busy moment can't bury them
let mouth: GainNode | null = null; const MOUTH = 0.85;
export const sound = prefs, saveSound = savePrefs;
onPrefs(volumes);
function volumes() { if (master) master.gain.value = sound.on ? 1 : 0; if (music) music.gain.value = sound.music ? 0.22 : 0; if (mouth) mouth.gain.value = sound.on ? MOUTH : 0; }

let hushed = false;
/** run something that would make sounds, without the sounds: the TV's picture on a phone that isn't the one playing them */
export function quietly(f: () => void) { const on = sound.on; hushed = true; sound.on = false; try { f(); } finally { hushed = false; sound.on = on; } }

/** a TV works its sound out well ahead, so that a busy moment on screen can't make it stutter. Older browsers don't take the hint */
function make(C: any): AudioContext { if (light.on) try { return new C({ latencyHint: AHEAD }); } catch { /* */ } return new C(); }
/** notes sounding or waiting to. On a TV there is a limit, and what goes over it is left out: with that much going on it isn't missed */
let notes = 0; const MOST = 60;
const room = () => !light.on || notes < MOST;
function count(n: AudioScheduledSourceNode) { notes++; n.onended = () => { notes--; }; }
/** browsers only allow sound after a tap */
export function unlock() {
  try {
    if (dead) rebuild();
    if (!ac) {
      const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return;
      try { const as = (navigator as any).audioSession; if (as) as.type = 'playback'; } catch { /* older Safari */ } // iPhone: play on silent too
      ac = make(C); ran = false; const mine = ac; mine.addEventListener('statechange', () => { if (mine === ac && mine.state === 'running') { ran = true; dead = false; } });
      // the squeeze keeps loud moments, when a lot plays at once, from crackling
      const squeeze = ac.createDynamicsCompressor(), after = ac.createGain(); squeeze.threshold.value = -14; squeeze.knee.value = 10; squeeze.ratio.value = 5;
      after.gain.value = 0.5; squeeze.connect(after); after.connect(ac.destination); // it adds about 6 dB of its own, taken off again here
      master = ac.createGain(); master.connect(squeeze); fx = ac.createGain(); fx.connect(master);
      mouth = ac.createGain(); mouth.connect(ac.destination); dim = ac.createGain(); dim.connect(master); music = ac.createGain(); music.connect(dim); volumes(); if (wet) echo(wet);
      const w = want; want = []; if (w.length) playMusic(w);
    }
    if (ac.state !== 'running' && ac.state !== 'closed') {
      const mine = ac; mine.resume().catch(() => {});
      // An iPhone that has been locked, or has taken a call, can leave the sound system asleep for good: if a press doesn't wake it, the next starts a new one
      setTimeout(() => { if (mine === ac && ran && mine.state !== 'running' && !document.hidden) dead = true; }, 800);
    }
    if (!guard) guard = setInterval(check, 2000);
  } catch { /* no audio */ }
}
// Some TVs hand out a sound system that says it is running and never plays. Its clock stands still, so it can be told apart: start again.
let guard: any = null, clock = -1, stuck = 0, again = 0, /** this sound system has played */ ran = false, /** and won't any more */ dead = false;
function check() {
  if (!ac || document.hidden || ac.state !== 'running') { stuck = 0; clock = -1; return; }
  stuck = ac.currentTime === clock ? stuck + 1 : 0; clock = ac.currentTime; if (stuck < 2 || again >= 3) return;
  again++; rebuild(); unlock();
}
/** let go of the sound system, ready for a new one that picks the tune up again */
function rebuild() {
  if (!ac) return; dead = false; stuck = 0; notes = 0; clock = -1; const was = playing;
  try { ac.close().catch(() => {}); } catch { /* */ }
  ac = null; master = music = dim = fx = send = mouth = null; song = null; pipes = null; playing = ''; clips.clear(); said.clear(); talk = null; beds.clear(); jobs.length = 0; if (was) want = [was];
}
// back from another app or a locked screen
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ran && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); });
/** how the sound is doing: seconds it has fallen behind real time, which is what stuttering is, since the last time it started */
let ticks: { t: number; c: number } | null = null, behind = 0;
setInterval(() => {
  if (!ac || ac.state !== 'running' || document.hidden) { ticks = null; return; }
  const now = { t: performance.now() / 1000, c: ac.currentTime }; if (!ticks || now.c < ticks.c) { ticks = now; return; }
  const lag = now.t - ticks.t - (now.c - ticks.c); if (now.t - ticks.t < 10) return; // the clock moves in steps of up to a fifth of a second, so only a long look tells
  if (lag > 0.35) behind += lag; ticks = now;
}, 1000);
export function soundReport() {
  if (!ac) return 'no sound yet'; const s = (ac as any).playbackStats, lost = s && typeof s.underrunDuration === 'number' ? s.underrunDuration : behind;
  return `${ac.state === 'running' ? (lost > 0.05 ? `stuttered, ${lost.toFixed(1)} s lost` : 'steady') : ac.state}, ${Math.round((ac.baseLatency || 0) * 1000)} ms ahead${again ? `, restarted ${again}` : ''}`;
}
/** waiting for a press before the browser lets any sound out */
export const blocked = () => sound.on && (!ac || ac.state !== 'running');

// Sounds are fetched and unpacked two at a time, music first: a TV asked for twenty-five at once can fail them all, or run out of memory.
// Unpacked at 32 kHz they take a third less memory, and nobody can tell from a sofa.
let unpacker: BaseAudioContext | null = null;
function unpack(b: ArrayBuffer): Promise<AudioBuffer> {
  if (!unpacker) { try { unpacker = new OfflineAudioContext(2, 1, 32000); } catch { unpacker = ac; } }
  return new Promise((y, n) => { const p: any = unpacker!.decodeAudioData(b, y, n); if (p && p.catch) p.catch(() => {}); });
}
const jobs: (() => Promise<unknown>)[] = []; let busy = 0;
function load(f: string, first = false): Promise<AudioBuffer> {
  return new Promise((ok, no) => {
    const go = () => { if (!ac) { no(new Error('no sound')); return Promise.resolve(); }
      const once = () => fetch('../audio/' + f).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(unpack);
      return once().catch(() => new Promise(r => setTimeout(r, 1500)).then(once)).then(ok, no); };
    if (first) jobs.unshift(go); else jobs.push(go); pump();
  });
}
function pump() { while (busy < (light.on ? 1 : 2) && jobs.length) { busy++; const done = () => { busy--; pump(); }; jobs.shift()!().then(done, done); } }
/** what brings each tune to the same loudness, about -16 LUFS for the big tunes and -17.5 for the ones people think to. Not listed: near enough already */
const LEVEL: Record<string, number> = { N1_stocking_theme: 0.51, N2_stocking_play: 0.52, N3_stocking_final: 0.61, F1_robin_theme: 1.15, F2_robin_play: 1.19, F3_robin_final: 1.41, P2_paper_play: 1.15, T2_tree_climb: 1.12, U2_ice_cross: 1.16, V2_manor_play: 1.2, V7_mince_play: 0.85, K2_snap_play: 0.84, W2_getaway_run: 0.86, V4_champions_duel: 0.85, K3_snap_final: 0.88, T1_tree_theme: 0.88, E7_wrap_theme: 1.08 };
/** where each tune had got to, so that one that comes back carries on instead of starting again */
const spot = new Map<string, number>();
const bad = new Map<string, number>();
let want: string[] = [], playing = '', song: { id: string; src: AudioBufferSourceNode; vol: GainNode; at: number; len: number } | null = null;
/** loop the first of these that is in audio/, fading out whatever was playing. Asking for the same tune again does nothing */
export function playMusic(ids: string[]) {
  const id = ids.find(i => FILES.some(f => f.split('.')[0] === i)) || '';
  if (id === playing) return;
  if (!ac || !music) { want = ids; return; }
  playing = id;
  if (song) { const t = ac.currentTime; spot.set(song.id, (t - song.at) % song.len); song.vol.gain.setValueAtTime(LEVEL[song.id] || 1, t); song.vol.gain.linearRampToValueAtTime(0, t + 1.5); song.src.stop(t + 1.6); song = null; }
  const f = FILES.find(x => x.split('.')[0] === id); if (!f) return;
  load(f, true)
    .then(buf => { if (playing !== id) return; const src = ac!.createBufferSource(), vol = ac!.createGain(); src.buffer = buf; src.loop = true; src.connect(vol); vol.connect(music!); const from = (spot.get(id) || 0) % buf.duration; vol.gain.value = LEVEL[id] || 1; src.start(0, from); song = { id, src, vol, at: ac!.currentTime - from, len: buf.duration }; }).catch(() => { const n = (bad.get(id) || 0) + 1; bad.set(id, n); if (playing === id && n < 3) playing = ''; }); // asked for again on the next frame
}
export function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.12, to = 0) {
  if (!ac || !master || hushed || !room()) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g); g.connect(fx!); count(o); o.start(t); o.stop(t + len + 0.05);
}
export function noise(at: number, len: number, vol: number, freq: number, q = 0.7) {
  if (!ac || !master || hushed || !room()) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(fx!); count(src); src.start(ac.currentTime + at);
}

// ---------- recorded sounds: play('X1_thunder') ----------
const clips = new Map<string, Promise<AudioBuffer | null>>();
function clip(id: string): Promise<AudioBuffer | null> {
  let c = clips.get(id); const f = FILES.find(x => x.split('.')[0] === id);
  if (!c) { c = !f || !ac ? Promise.resolve(null) : load(f).catch(() => { clips.delete(id); return null; }); if (ac) clips.set(id, c); }
  return c;
}
/** fetch sounds ahead of time so they start on cue */
export function preload(ids: string[]) { if (ac && !hushed) ids.forEach(clip); }
/** at: seconds from now. len: cut it off (gently) after this long. rate: lower is slower and deeper. pan: -1 left to 1 right */
export function play(id: string, vol = 1, at = 0, len = 0, rate = 1, pan = 0) {
  if (!ac || !master || hushed) return; const due = ac.currentTime + at;
  clip(id).then(b => {
    if (!b || !ac || !master || ac.currentTime > due + 1.5) return; // too late to make sense
    const s = ac.createBufferSource(), g = ac.createGain(), t = Math.max(due, ac.currentTime); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(vol, t);
    if (len) { g.gain.setValueAtTime(vol, t + Math.max(0, len - 0.3)); g.gain.linearRampToValueAtTime(0, t + len); }
    s.connect(g); side(g, pan).connect(fx!); s.start(t); if (len) s.stop(t + len + 0.05);
  });
}
function side(n: AudioNode, pan: number): AudioNode { if (!pan || !ac || !ac.createStereoPanner) return n; const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); return p; }

/** for a game whose sound has to keep time with something: the clock it all runs on, where to send it, and tunes as they are in audio/, unpacked but not kept.
 *  Null while the browser is still waiting for a press. It can change: a TV whose sound sticks starts again with a new clock */
export function desk(): { ac: AudioContext; out: AudioNode; tune(id: string): Promise<AudioBuffer | null> } | null {
  if (!ac || !master || ac.state !== 'running') return null;
  return { ac, out: master, tune: id => { const f = FILES.find(x => x.split('.')[0] === id); return f ? load(f, true).catch(() => null) : Promise.resolve(null); } };
}

// ---------- a big room, quieter music, sounds that carry on, and an organ ----------
/** how much every effect echoes, 0 to 1: a stone hall is about 0.3 */
export function echo(amount: number) {
  wet = amount; if (!ac || !fx || !master || light.on) return; // none on a TV
  if (!send) {
    if (!amount) return; const n = Math.floor(ac.sampleRate * 2.4), b = ac.createBuffer(2, n, ac.sampleRate), c = ac.createConvolver();
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let soft = 0; for (let i = 0; i < n; i++) { soft += ((Math.random() * 2 - 1) - soft) * (0.75 - 0.55 * i / n); d[i] = soft * Math.pow(1 - i / n, 3.2); } }
    c.buffer = b; send = ac.createGain(); fx.connect(send); send.connect(c); c.connect(master);
  }
  send.gain.value = amount;
}
/** bring the music down to this share of its level for so many seconds, then back */
export function duck(to: number, secs: number) { if (!ac || !dim || hushed) return; const g = dim.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.25); g.setTargetAtTime(1, t + secs, 1.2); }
/** music down while the browser's voice reads this out */
export function hearVoice(text: string, rate = 1) { duck(0.3, 0.5 + text.length / (14 * rate)); }
// ---------- recorded voices ----------
// A voice doesn't wait in the queue with the tunes and effects: on a slow TV that made most lines too late to be played at all.
const said = new Map<string, Promise<AudioBuffer | null>>(); let talk: { src: AudioBufferSourceNode; g: GainNode } | null = null, turn = 0;
/** fetch a line as soon as it is known, well before it is spoken */
export function readyVoice(id: string): Promise<AudioBuffer | null> {
  let c = said.get(id); const f = FILES.find(x => x.split('.')[0] === id); if (c) return c; if (!f || !ac) return Promise.resolve(null);
  const once = () => fetch('../audio/' + f).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(unpack);
  c = once().catch(once).catch(() => { said.delete(id); return null; }); said.set(id, c); if (said.size > 6) said.delete(said.keys().next().value!); return c;
}
/** say it, over quiet music and quieter effects for exactly as long as it lasts. A new line cuts the last one short. always: even on a TV that
 *  leaves its effects to the phones, because a voice from a pocket is lost under the TV's music. within: not at all if it can't start in this many seconds */
export function speakClip(id: string, always = false, within = 5) {
  if (!ac || !mouth || (hushed && !always)) return; const due = ac.currentTime, n = ++turn;
  readyVoice(id).then(b => {
    if (!b || !ac || !mouth || n !== turn || ac.currentTime > due + within) return; const t = ac.currentTime;
    if (talk) { talk.g.gain.setTargetAtTime(0, t, 0.05); try { talk.src.stop(t + 0.3); } catch { /* already over */ } }
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.connect(g); g.connect(mouth); src.start(t + 0.12); talk = { src, g };
    for (const [d, to] of [[dim, 0.15], [fx, 0.4]] as [GainNode | null, number][]) if (d) { d.gain.cancelScheduledValues(t); d.gain.setTargetAtTime(to, t, 0.08); d.gain.setTargetAtTime(1, t + b.duration + 0.2, 0.5); }
  });
}
/** recordings that loop quietly behind everything. Say what should be heard now and how loud; the rest fade away. Call it as often as you like */
const beds = new Map<string, { vol: number; g: GainNode }>();
export function bed(want: Record<string, number>) {
  if (!ac || !fx || hushed) return;
  for (const id in want) if (!beds.has(id)) { const g = ac.createGain(); g.gain.value = 0; g.connect(fx); beds.set(id, { vol: 0, g }); clip(id).then(b => { if (!b || !ac) return; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = b.duration - 0.05; s.connect(g); s.start(); }); }
  beds.forEach((b, id) => { const v = want[id] || 0; if (v !== b.vol) { b.vol = v; b.g.gain.cancelScheduledValues(ac!.currentTime); b.g.gain.setTargetAtTime(v, ac!.currentTime, 0.7); } });
}
let pipes: PeriodicWave | null = null;
/** pipe organ. keys: MIDI numbers. grow: how loud and bright it starts, as a share of where it ends. bend: slide to this multiple of the pitch, as if the air ran out */
export function organ(keys: number[], at: number, len: number, vol = 0.06, grow = 1, bend = 1) {
  if (!ac || !fx || hushed || len <= 0) return;
  if (light.on) vol *= 1.4; // half the pipes on a TV, as loud together
  if (!pipes) { const h = [0, 1, 0.75, 0.38, 0.5, 0.06, 0.26, 0, 0.32, 0, 0.05, 0, 0.12]; pipes = ac.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)); }
  const t = ac.currentTime + at, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700 + 3300 * grow, t); f.frequency.linearRampToValueAtTime(4000, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * grow, t + Math.min(0.07, len / 3)); g.gain.linearRampToValueAtTime(vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.09); f.connect(g); g.connect(fx);
  keys.forEach(n => (light.on ? [0] : [-4, 5]).forEach(d => { const o = ac!.createOscillator(), hz = 440 * Math.pow(2, (n - 69) / 12); o.setPeriodicWave(pipes!); o.frequency.setValueAtTime(hz, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(hz * bend, t + len); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len + 0.12); }));
}
