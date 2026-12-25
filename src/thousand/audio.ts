// 1000 to 1: the theatre's sound, synthesised apart from the music, and the TV reading puzzles aloud.
// Everything runs through a hall reverb so it sounds like a big room. Two kinds of sound:
//  - sfx(): one-off moments (fanfare, drum roll, cymbal, crowd "ooh", applause, lock-in blips ...)
//  - bed(): a quiet loop under a phase (house murmur in the lobby, thinking pulse, heartbeat at decisions)
// Music: three tunes in audio/, composed by compose.mjs. If one is missing, a quiet synth loop plays instead:
//   T6_house  in the lobby (the theatre filling up) and at the end     T7_think  under the questions
//   T8_final  under the last ten rungs (10 down to 1)
import { Shelf, decode, light, mind, newAudio } from '../light';

declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
const fileFor = (id: string) => FILES.find(f => f.split('.')[0] === id) || '';

let ac: AudioContext | null = null, out: GainNode | null = null, tunes: GainNode | null = null, dim: GainNode | null = null, verb: ConvolverNode | null = null;
export const sound = { on: true, voice: true, music: true };
try { const v = JSON.parse(localStorage.getItem('thousand.sound') || 'null'); if (v) Object.assign(sound, v); } catch { /* */ }
export function saveSound() { try { localStorage.setItem('thousand.sound', JSON.stringify(sound)); } catch { /* */ }
  if (tunes) tunes.gain.value = sound.music ? 1 : 0;
  if (!sound.on) { const w = wanted; bed(null); music(''); wanted = w; } else bed(...wanted); // back on: pick up whatever this moment should have
}

export function unlock() {
  try {
    if (!ac) {
      ac = newAudio(); if (!ac) return;
      mind(ac, () => { ac = null; musicSrc = musicGain = null; unlock(); });
      try { const as = (navigator as any).audioSession; if (as) as.type = 'playback'; } catch { /* older Safari */ } // iPhone: play on silent too
      out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination);
      dim = ac.createGain(); dim.connect(out); tunes = ac.createGain(); tunes.gain.value = sound.music ? 1 : 0; tunes.connect(dim);
      // a hall: 2.6 s of decaying stereo noise as the impulse. Too much work for a TV
      if (!light()) { verb = ac.createConvolver(); const len = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.32; verb.connect(wet).connect(out); }
      const id = musicId; if (id) { musicId = ''; music(id, musicVol); } // asked for before the first tap
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { /* no audio */ }
}
/** where a sound goes: straight out, and a share into the hall */
function dest(node: AudioNode, room = 1) {
  node.connect(out!);
  if (verb && room > 0) { const s = ac!.createGain(); s.gain.value = room; node.connect(s).connect(verb); }
}
const live = () => !!ac && !!out && sound.on;

function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.15, room = 1, glide = 0) {
  if (!live()) return;
  const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g); dest(g, room); o.start(t); o.stop(t + len + 0.05);
}
/** a brass-like note: detuned saws through a lowpass that opens as it speaks */
function brass(f: number, at: number, len: number, vol = 0.07) {
  if (!live()) return;
  const t = ac!.currentTime + at, lp = ac!.createBiquadFilter(), g = ac!.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(2400, t + 0.08); lp.frequency.exponentialRampToValueAtTime(900, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  for (const d of light() ? [-7, 6] : [-7, 0, 6]) { const o = ac!.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
  lp.connect(g); dest(g, 0.9);
}
/** the light version's one piece of noise, 2.5 s of it, that every rustle and roll borrows from */
let rustle: AudioBuffer | null = null;
function borrow(t: number, len: number, freq: number, q: number, type: BiquadFilterType): GainNode {
  if (!rustle) { rustle = ac!.createBuffer(1, 80000, 32000); const d = rustle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain();
  src.buffer = rustle; src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
  src.connect(f).connect(g).connect(out!); src.start(t, Math.random() * 2); src.stop(t + len + 0.02); return g;
}
function noise(at: number, len: number, vol: number, freq: number, q = 0.7, type: BiquadFilterType = 'bandpass', room = 1, fade = true) {
  if (!live()) return;
  if (light()) { const t = ac!.currentTime + at, g = borrow(t, len, freq, q, type).gain; g.setValueAtTime(vol, t); if (fade) g.linearRampToValueAtTime(0, t + len); return; }
  const n = Math.max(1, Math.floor(ac!.sampleRate * len)), b = ac!.createBuffer(1, n, ac!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (fade ? 1 - i / n : 1);
  const src = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(), t = ac!.currentTime + at;
  src.buffer = b; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f).connect(g); dest(g, room); src.start(t);
}
/** a timpani hit: a falling low sine with a soft thud */
function timp(f: number, at: number, vol = 0.3) { tone(f, at, 1.4, 'sine', vol, 0.8, 0.85); noise(at, 0.12, vol * 0.6, 160, 1, 'lowpass'); }
function cymbal(at: number, vol = 0.22) { noise(at, 2.2, vol, 7000, 0.4, 'highpass'); noise(at, 0.4, vol * 0.8, 4500, 0.8); }
function snareRoll(at: number, len: number, vol = 0.12) {
  if (light()) { // the same strokes, on one noise
    if (!live()) return;
    const t = ac!.currentTime + at, g = borrow(t, len + 0.06, 2200, 0.9, 'bandpass').gain;
    for (let i = 0, n = Math.floor(len / 0.045); i < n; i++) { const s = t + i * 0.045; g.setValueAtTime(vol * (0.45 + 0.55 * (i / n)), s); g.linearRampToValueAtTime(i === n - 1 ? 0 : vol * 0.1, s + 0.044); }
    return;
  }
  for (let i = 0, n = Math.floor(len / 0.045); i < n; i++) noise(at + i * 0.045, 0.06, vol * (0.45 + 0.55 * (i / n)), 2200, 0.9);
}
/** a crowd making a vowel together: many voices, each its own pitch, through the vowel's two formants */
function crowd(at: number, len: number, vowel: 'oo' | 'aw' | 'ah', vol = 0.06, rise = 1) {
  if (!live()) return;
  const voices = light() ? 6 : 14; if (light()) vol *= 1.5; // fewer voices, about as loud together
  const F = { oo: [320, 800], aw: [600, 900], ah: [750, 1200] }[vowel], t = ac!.currentTime + at;
  const g = ac!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.25); g.gain.setValueAtTime(vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  const f1 = ac!.createBiquadFilter(), f2 = ac!.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = F[0]; f2.frequency.value = F[1]; f1.Q.value = 6; f2.Q.value = 8;
  f1.connect(g); f2.connect(g); dest(g, 1.2);
  for (let i = 0; i < voices; i++) {
    const o = ac!.createOscillator(), base = 110 + Math.random() * 170; o.type = 'sawtooth';
    o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * rise, t + len);
    o.detune.value = (Math.random() - 0.5) * 40; o.connect(f1); o.connect(f2); o.start(t + Math.random() * 0.08); o.stop(t + len + 0.1);
  }
}
/** four seconds of clapping, worked out once for the light version: played live it is 280 sounds, each with a filter of its own */
let claps: AudioBuffer | null = null;
function clapping(): AudioBuffer {
  const R = 32000, b = ac!.createBuffer(1, R * 4.1, R), d = b.getChannelData(0), n = Math.floor(R * 0.05);
  for (let c = 0; c < 280; c++) {
    const at = Math.floor(Math.random() * R * 4), w = 2 * Math.PI * (1800 + Math.random() * 2800) / R, al = Math.sin(w) / 2.8, a0 = 1 + al, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, k = al / a0, loud = 0.5 + Math.random() * 0.5;
    for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < n; i++) { const x = (Math.random() * 2 - 1) * (1 - i / n), y = k * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[at + i] += y * loud; }
  }
  return b;
}
function applause(at: number, len: number, vol = 0.2) {
  if (light()) {
    if (!live()) return;
    const src = ac!.createBufferSource(), g = ac!.createGain(), t = ac!.currentTime + at; src.buffer = claps || (claps = clapping());
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(g).connect(out!); src.start(t); src.stop(t + len); return;
  }
  const n = Math.floor(len * 70);
  for (let i = 0; i < n; i++) { const fade = i / n > 0.7 ? (1 - i / n) / 0.3 : 1; noise(at + Math.random() * len, 0.05, vol * fade * (0.5 + Math.random() * 0.5), 1800 + Math.random() * 2800, 1.4, 'bandpass', 0.7); }
}

// ---------- music files (optional) ----------
const buffers = new Map<string, AudioBuffer | null>(), shelf = new Shelf(buffers);
let musicId = '', musicVol = 0, musicSrc: AudioBufferSourceNode | null = null, musicGain: GainNode | null = null, musicAt = 0, playingId = '';
/** where each tune had got to, so that one that comes back carries on instead of starting again */
const spot = new Map<string, number>();
function loadMusic(id: string, then: () => void) {
  const f = fileFor(id); if (!f || !ac) return;
  shelf.want(id);
  if (buffers.get(id)) { then(); return; }
  if (buffers.has(id)) return; buffers.set(id, null);
  fetch('../audio/' + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => decode(ac!, b)).then(buf => { if (!shelf.keep(id)) { buffers.delete(id); return; } buffers.set(id, buf); then(); }).catch(() => {});
}
/** play a music file on a loop (fading from whatever was playing); '' fades out. Returns false if there is no such file */
export function music(id: string, vol = 0.25): boolean {
  if (id && !fileFor(id)) return false;
  if (id === musicId) return true;
  musicId = id; musicVol = vol;
  if (musicGain && ac) { const g = musicGain, s = musicSrc; spot.set(playingId, (ac.currentTime - musicAt) % (s?.buffer?.duration || 1)); g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 0.5); setTimeout(() => { try { s?.stop(); } catch { /* */ } }, 2500); musicGain = null; musicSrc = null; }
  if (!id || !live()) return true;
  loadMusic(id, () => {
    if (musicId !== id || !live() || musicSrc) return;
    const src = ac!.createBufferSource(), g = ac!.createGain(); src.buffer = buffers.get(id)!; src.loop = true;
    g.gain.setValueAtTime(0, ac!.currentTime); g.gain.linearRampToValueAtTime(vol, ac!.currentTime + 2);
    const from = (spot.get(id) || 0) % src.buffer!.duration;
    src.connect(g).connect(tunes!); src.start(0, from); musicSrc = src; musicGain = g; musicAt = ac!.currentTime - from; playingId = id;
  });
  return true;
}

export type Sfx = 'join' | 'start' | 'tick' | 'ask' | 'right' | 'wrong' | 'gasp' | 'applause' | 'save' | 'stage' | 'final'
  | 'lock' | 'pass' | 'drumroll' | 'reveal' | 'twinkle' | 'ooh' | 'aww' | 'out' | 'cheer' | 'decide' | 'curtain' | 'color'
  | 'threshold' | 'last';
/** n: how big the moment is (twinkle: step 0..1; applause/cheer: 0..1 size) */
export function sfx(k: Sfx, n = 1) {
  switch (k) {
    case 'join': timp(98, 0, 0.12); tone(660, 0.02, 0.15, 'triangle', 0.1); tone(990, 0.12, 0.3, 'triangle', 0.1); break;
    case 'color': tone(880, 0, 0.12, 'triangle', 0.08); tone(1320, 0.06, 0.15, 'triangle', 0.06); break;
    case 'curtain': noise(0, 2.4, 0.12, 500, 0.4, 'lowpass', 0.6, false); timp(73, 0.3, 0.25); break;
    case 'start': // the show begins: timpani, brass fanfare, cymbal, a cheer
      timp(65, 0, 0.35); timp(98, 0.25, 0.3);
      [[392, 0.45], [523, 0.65], [659, 0.85], [784, 1.05]].forEach(([f, at]) => { brass(f, at, 0.5); brass(f / 2, at, 0.5, 0.05); });
      brass(784, 1.3, 1.4, 0.08); brass(523, 1.3, 1.4, 0.06); brass(392, 1.3, 1.4, 0.06); cymbal(1.3); applause(1.4, 2.5, 0.14); break;
    case 'tick': tone(1500, 0, 0.05, 'square', 0.05, 0.2); tone(750, 0, 0.08, 'sine', 0.05, 0.2); break;
    case 'ask': brass(220, 0, 0.7, 0.05); tone(330, 0, 0.8, 'sine', 0.07); tone(440, 0.15, 0.9, 'triangle', 0.05); break;
    case 'stage': // a new stage: low brass swell and timpani
      timp(55, 0, 0.35); [[196, 0], [247, 0.25], [294, 0.5], [392, 0.75]].forEach(([f, at]) => brass(f, at, 1.4, 0.06)); cymbal(0.75, 0.14); break;
    case 'final': timp(49, 0, 0.4); [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3 + i * 0.1, 1.6, 'triangle', 0.06)); cymbal(1.0, 0.18); break;
    case 'lock': tone(1046, 0, 0.09, 'triangle', 0.09, 0.4); tone(1568, 0.05, 0.12, 'triangle', 0.07, 0.4); break;
    case 'pass': tone(523, 0, 0.18, 'sine', 0.08); tone(392, 0.1, 0.25, 'sine', 0.08); break;
    case 'drumroll': snareRoll(0, 1.1, 0.13); timp(65, 0, 0.12); break;
    case 'reveal': cymbal(0, 0.2); timp(82, 0, 0.3); break;
    case 'twinkle': tone(700 + n * 1400, 0, 0.18, 'triangle', 0.035, 1.2); break;
    case 'right': tone(784, 0, 0.25, 'triangle', 0.12); tone(988, 0.1, 0.3, 'triangle', 0.12); tone(1175, 0.2, 0.5, 'triangle', 0.12); break;
    case 'wrong': brass(147, 0, 0.5, 0.07); brass(139, 0.4, 0.8, 0.07); break;
    case 'out': // the sad trombone: four falling notes, the last one wobbling
      [[233, 0], [220, 0.35], [208, 0.7]].forEach(([f, at]) => brass(f, at, 0.4, 0.07)); brass(196, 1.05, 1.3, 0.07); break;
    case 'gasp': crowd(0, 0.9, 'ah', 0.05, 1.25); noise(0, 0.6, 0.12, 900, 0.5); break;
    case 'ooh': crowd(0, 1.4, 'oo', 0.06, 1.35); break;
    case 'aww': crowd(0, 1.5, 'aw', 0.06, 0.75); break;
    case 'cheer': crowd(0, 1.2, 'ah', 0.05 * Math.max(0.4, n), 1.15); applause(0.1, 1.5 + n, 0.12 + 0.1 * n); break;
    case 'applause': applause(0, 4, 0.22); crowd(0.2, 1.6, 'ah', 0.05, 1.1); break;
    case 'save': // a till and a bell: banked!
      noise(0, 0.08, 0.15, 3000, 2); tone(2093, 0.05, 0.9, 'sine', 0.1); tone(2637, 0.05, 0.9, 'sine', 0.06); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15 + i * 0.08, 0.4, 'sine', 0.08)); break;
    case 'decide': timp(73, 0, 0.18); tone(147, 0.05, 1.2, 'sine', 0.08); break;
    case 'threshold': { // a dramatic sting at 100, at 10 and at every rung below: n = the rung
      const big = n === 100 || n === 10 || n === 1, lift = n <= 10 ? (10 - n) * 0.06 : 0, f = (x: number) => x * (1 + lift);
      timp(55, 0, 0.35); snareRoll(0, big ? 1.2 : 0.6, 0.1);
      const at = big ? 1.2 : 0.6;
      [[f(147), 0], [f(175), 0], [f(220), 0]].forEach(([x]) => brass(x, at, big ? 1.8 : 1.1, 0.07)); // minor stab
      timp(49, at, 0.4); cymbal(at, big ? 0.22 : 0.14);
      if (big) { brass(f(294), at + 0.5, 1.6, 0.06); brass(f(349), at + 0.5, 1.6, 0.05); }
      break;
    }
    case 'last': // the last one standing
      timp(65, 0, 0.3); [392, 494, 587, 784].forEach((x, i) => brass(x, 0.2 + i * 0.16, 0.9, 0.06)); cymbal(0.7, 0.18); crowd(0.6, 1.6, 'oo', 0.05, 1.3); break;
  }
}

// ---------- beds: quiet loops under a phase ----------
type Bed = 'house' | 'murmur' | 'think' | 'heart' | null;
let bedNow: Bed = null, bedTimer: any = null, bedLevel = 0, wanted: [Bed, number, boolean] = [null, 0, false];
/** level: how tense (0 the Hundreds, 1 the Tens, 2 the Ones) */
export function bed(b: Bed, level = 0, keepMusic = false) {
  wanted = [b, level, keepMusic]; if (!sound.on && b) return;
  if (b === bedNow && level === bedLevel) { if (!b && !keepMusic) music(''); return; } // a reveal keeps the tune with no bed, so silence still has to stop it
  bedNow = b; bedLevel = level; clearInterval(bedTimer); bedTimer = null;
  // a music file, where there is one, replaces the synth loop
  const file = b === 'murmur' || b === 'house' ? 'T6_house' : b === 'think' ? (level >= 2 && fileFor('T8_final') ? 'T8_final' : 'T7_think') : '';
  if (file && music(file)) return;
  if (!keepMusic) music('');
  else if (musicId) { if (b) { /* the heartbeat plays over the music */ } }
  if (!b || b === 'house') return;
  let beat = 0;
  const step = () => {
    if (!live() || document.hidden) return;
    if (b === 'murmur') { if (beat % 3 === 0) crowd(0, 2.4, (['ah', 'aw', 'oo'] as const)[Math.floor(Math.random() * 3)], 0.012, 0.9 + Math.random() * 0.2); noise(0, 1.2, 0.02, 400, 0.5, 'bandpass', 1.4); }
    if (b === 'think') { // a soft pulse that gets busier further down the ladder
      const root = [110, 98, 82][level] || 110;
      tone(root, 0, 0.35, 'sine', 0.1, 0.4); if (beat % 2 === 1) tone(root * 1.5, 0, 0.2, 'triangle', 0.03, 0.6);
      if (level >= 1 && beat % 4 === 2) tone(root * 4, 0, 0.12, 'triangle', 0.025, 0.8);
      if (level >= 2) noise(0, 0.05, 0.03, 6000, 1, 'highpass', 0.3);
    }
    if (b === 'heart') { tone(60, 0, 0.18, 'sine', 0.22, 0.2); tone(55, 0.22, 0.2, 'sine', 0.16, 0.2); }
    beat++;
  };
  const ms = b === 'murmur' ? 1200 : b === 'heart' ? 900 : [600, 500, 420][level] || 600;
  step(); bedTimer = setInterval(step, ms);
}

let voice: SpeechSynthesisVoice | null = null;
function pick() { const v = speechSynthesis.getVoices().filter(x => /^en/i.test(x.lang)); voice = v.find(x => /GB/i.test(x.lang)) || v[0] || null; }
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch { /* no speech */ }
export function say(text: string) {
  if (!sound.voice || !sound.on) return;
  try { const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u);
    // the music dims for about as long as that takes to say; not every browser tells us when it has finished
    if (ac && dim) { const g = dim.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.3, t, 0.25); g.setTargetAtTime(1, t + 0.5 + text.length / (14 * u.rate), 1.2); } } catch { /* */ }
}
