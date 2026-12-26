// Quiz Race sound: Christmas through and through. The effects are all made right here in Web Audio, and the music has a stand-in made
// here too, so it works with no files.
// Music is a celesta/music-box playing public-domain carols (Jingle Bells, Silent Night, Deck the Halls,
// We Wish You a Merry Christmas) over a soft bass and sleigh bells. Effects are bells, chimes and jingles.
// The real music is Q1_lobby, Q2_think, Q3_results and Q4_victory in audio/, arranged by compose.mjs. A missing one gets its music box back.
// Phones play their own quiet jingle (J1-J4 files, else a different carol per phone) and Dad's voice clips (H*).
// Volume, mute and read-aloud settings are shared with the board game (AudioSettings).

import { prefs, onPrefs } from '../soundprefs';
import { packPref } from '../pack';
import { AudioSettings } from '../host/audio';
import { Shelf, decode, light, mind, newAudio } from '../light';

declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
const fileFor = (id: string) => FILES.find(f => f.split('.')[0] === id);

let ac: AudioContext | null = null;
let master: GainNode, dim: GainNode, musicBus: GainNode, tuneBus: GainNode, sfxBus: GainNode, voiceBus: GainNode, verb: ConvolverNode | null = null;
let duckUntil = 0;
const buffers = new Map<string, AudioBuffer | null>(), shelf = new Shelf(buffers), failed = new Set<string>();

export function xUnlock() {
  if (!ac) {
    // iPhone: play even when the ring/silent switch is on silent (Safari 16.4+)
    try { const as = (navigator as any).audioSession; if (as) as.type = 'playback'; } catch { /* older Safari */ }
    ac = newAudio(); if (!ac) return;
    master = ac.createGain(); master.connect(ac.destination);
    // a little hall reverb makes bells sparkle, but it is hard work for a TV
    if (!light()) { verb = ac.createConvolver(); verb.buffer = impulse(ac, 2.2); const wet = ac.createGain(); wet.gain.value = 0.28; verb.connect(wet); wet.connect(master); }
    dim = ac.createGain(); dim.connect(master); // quieter while the TV reads aloud
    musicBus = ac.createGain(); musicBus.connect(dim); if (verb) musicBus.connect(verb);
    tuneBus = ac.createGain(); tuneBus.connect(dim); // the TV's tunes have their own echo already
    sfxBus = ac.createGain(); sfxBus.connect(master); if (verb) sfxBus.connect(verb);
    voiceBus = ac.createGain(); voiceBus.connect(master);
    xVolumes();
    mind(ac, () => { ac = null; fileSrc = null; stopSong(); pending = mode; xUnlock(); });
    if (!light()) for (const m of ['lobby', 'think', 'results', 'victory'] as XMode[]) { const id = fileId(m); if (id) load(id); }
    if (pending) { const m = pending; pending = null; mode = 'off'; xMusic(m); }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
/** waiting for a press before the browser lets any sound out */
export const blocked = () => prefs.on && (!ac || ac.state !== 'running');
onPrefs(() => xVolumes());
export function xVolumes() {
  if (!ac) return;
  master.gain.value = AudioSettings.muted ? 0 : 1;
  musicBus.gain.value = tuneBus.gain.value = (AudioSettings.musicOff ? 0 : AudioSettings.music) * 0.9 * (ac.currentTime < duckUntil ? 0.3 : 1);
  voiceBus.gain.value = 1;
  sfxBus.gain.value = AudioSettings.sfx;
}
function impulse(c: AudioContext, len: number) {
  const n = Math.floor(c.sampleRate * len), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  return b;
}
function load(id: string) {
  const f = fileFor(id); if (!f || buffers.has(id) || !ac) return;
  buffers.set(id, null);
  fetch('audio/' + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => decode(ac!, b))
    .then(buf => { if (shelf.keep(id)) buffers.set(id, buf); else buffers.delete(id); }, () => { failed.add(id); }).then(() => { if ((light() || buffers.get(id)) && mode !== 'off' && fileId(mode) === id && !fileSrc) { const m = mode; mode = 'off'; xMusic(m); } });
}
/** start fetching these audio files now (ids without the extension); missing ones are skipped */
export function xPreload(ids: string[]) { for (const id of ids) load(id); }
export const hasAudio = (id: string) => !!fileFor(id);

// ---------- music ----------
export type XMode = 'off' | 'lobby' | 'think' | 'results' | 'victory' | 'j0' | 'j1' | 'j2' | 'j3' | 'j4' | 'j5' | 'j6' | 'j7';
const FILE_FOR: Record<string, string> = { lobby: 'Q1_lobby', think: 'Q2_think', results: 'Q3_results', victory: 'Q4_victory' };
// phone jingles: each phone plays one, picked by the player's colour. Missing files fall back to the ones that exist.
const JINGLES = ['J1_musicbox', 'J2_lofi', 'J3_jazz', 'J4_folk', 'J5_brass', 'J6_harp', 'J7_bells', 'J8_swing'];
function fileId(m: XMode): string {
  if (m[0] === 'j') { const have = JINGLES.filter(fileFor); return have.length ? have[+m.slice(1) % have.length] : ''; }
  return FILE_FOR[m] || '';
}
/** the phone's own jingle, quiet and looping; -1 stops it */
export function xJingle(i: number) { xMusic(i < 0 ? 'off' : (('j' + (i % 8)) as XMode)); }
type Song = { bpm: number; notes: [number, number][]; key: number; bells: boolean; vol: number; loop: boolean };
// [midi note, beats]; 0 = rest
const JINGLE: [number, number][] = [
  [71, 1], [71, 1], [71, 2], [71, 1], [71, 1], [71, 2], [71, 1], [74, 1], [67, 1.5], [69, .5], [71, 4],
  [72, 1], [72, 1], [72, 1.5], [72, .5], [72, 1], [71, 1], [71, 1], [71, .5], [71, .5], [71, 1], [69, 1], [69, 1], [71, 1], [69, 2], [74, 2],
  [71, 1], [71, 1], [71, 2], [71, 1], [71, 1], [71, 2], [71, 1], [74, 1], [67, 1.5], [69, .5], [71, 4],
  [72, 1], [72, 1], [72, 1.5], [72, .5], [72, 1], [71, 1], [71, 1], [71, .5], [71, .5], [74, 1], [74, 1], [72, 1], [69, 1], [67, 4]];
const SILENT: [number, number][] = [
  [67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
  [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3],
  [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1.5], [67, .5], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 6]];
const DECK: [number, number][] = [
  [74, 1.5], [72, .5], [71, 1], [69, 1], [67, 1], [69, 1], [71, 1], [67, 1], [69, .5], [71, .5], [72, .5], [69, .5], [71, 1.5], [69, .5], [67, 1], [66, 1], [67, 2],
  [74, 1.5], [72, .5], [71, 1], [69, 1], [67, 1], [69, 1], [71, 1], [67, 1], [69, .5], [71, .5], [72, .5], [69, .5], [71, 1.5], [69, .5], [67, 1], [66, 1], [67, 2]];
const WISH: [number, number][] = [
  [62, 1], [67, 1], [67, .5], [69, .5], [67, .5], [66, .5], [64, 1], [64, 1], [64, 1], [69, 1], [69, .5], [71, .5], [69, .5], [67, .5], [66, 1], [62, 1], [62, 1],
  [71, 1], [71, .5], [72, .5], [71, .5], [69, .5], [67, 1], [64, 1], [62, .5], [62, .5], [64, 1], [69, 1], [66, 1], [67, 3]];
const SONGS: Record<Exclude<XMode, 'off'>, Song> = {
  j0: { bpm: 120, notes: JINGLE, key: 67, bells: true, vol: 0.07, loop: true },
  j1: { bpm: 108, notes: DECK, key: 67, bells: false, vol: 0.07, loop: true },
  j2: { bpm: 104, notes: WISH, key: 67, bells: true, vol: 0.07, loop: true },
  j3: { bpm: 70, notes: SILENT, key: 60, bells: false, vol: 0.06, loop: true },
  j4: { bpm: 112, notes: DECK, key: 67, bells: true, vol: 0.07, loop: true },
  j5: { bpm: 96, notes: WISH, key: 67, bells: false, vol: 0.07, loop: true },
  j6: { bpm: 132, notes: JINGLE, key: 67, bells: false, vol: 0.06, loop: true },
  j7: { bpm: 62, notes: SILENT, key: 60, bells: true, vol: 0.06, loop: true },
  lobby: { bpm: 132, notes: JINGLE, key: 67, bells: true, vol: 0.12, loop: true },
  think: { bpm: 66, notes: SILENT, key: 60, bells: false, vol: 0.07, loop: true },
  results: { bpm: 120, notes: DECK, key: 67, bells: true, vol: 0.11, loop: true },
  victory: { bpm: 112, notes: WISH, key: 67, bells: true, vol: 0.14, loop: false },
};
let mode: XMode = 'off', pending: XMode | null = null;
let timer: any = null, step = 0, beatAt = 0, next = 0, fileSrc: { id: string; src: AudioBufferSourceNode; gain: GainNode; at: number; len: number } | null = null;
/** where each tune had got to: the one for thinking comes back every question, and carries on instead of starting again */
const spot = new Map<string, number>();
/** the TV's tunes, brought to the same level as the other games' music */
const TUNE = 0.45;

/** soon: the tune that comes next, to have it ready */
export function xMusic(m: XMode, soon?: XMode) {
  if (m === mode) return;
  if (!ac) { pending = m; return; }
  mode = m;
  if (fileSrc) { const v = fileSrc; spot.set(v.id, (ac.currentTime - v.at) % v.len); v.gain.gain.setTargetAtTime(0, ac.currentTime, 0.4); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 2000); fileSrc = null; }
  stopSong();
  if (m === 'off') return;
  const id = fileId(m); if (light()) { if (soon) shelf.want(fileId(soon)); shelf.want(id); }
  if (id) load(id);
  if (light() && soon) load(fileId(soon));
  const buf = buffers.get(id);
  if (buf) {
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const jingle = m[0] === 'j', from = m === 'think' || m === 'results' ? (spot.get(id) || 0) % buf.duration : 0;
    const gain = ac.createGain(); gain.gain.value = 0; gain.connect(jingle ? musicBus : tuneBus); src.connect(gain); src.start(0, from);
    gain.gain.setTargetAtTime(jingle ? 0.4 : TUNE, ac.currentTime, 0.5);
    fileSrc = { id, src, gain, at: ac.currentTime - from, len: buf.duration }; return;
  }
  if (light() && fileFor(id) && !failed.has(id)) return; // the light version waits quietly for its tune
  const song = SONGS[m];
  step = 0; beatAt = 0; next = ac.currentTime + 0.15;
  timer = setInterval(() => {
    if (!ac || mode !== m) return;
    const beat = 60 / song.bpm;
    while (next < ac.currentTime + 0.35) {
      if (step >= song.notes.length) { if (!song.loop) { stopSong(); return; } step = 0; next += beat * 2; beatAt = 0; continue; }
      const [n, len] = song.notes[step];
      if (n) celesta(midi(n + 12), next, song.vol, Math.max(0.6, len * beat * 1.6));
      // bass and chords on the beat
      const b0 = Math.floor(beatAt), b1 = Math.floor(beatAt + len - 1e-6);
      for (let b = Math.ceil(beatAt - 1e-6); b <= b1; b++) {
        const t = next + (b - beatAt) * beat;
        if (b % 2 === 0) pluck(midi(chordRoot(song, n) - 12), t, song.vol * 0.9, beat * 1.8);
        else pad(midi(chordRoot(song, n)), t, song.vol * 0.35, beat * 1.2);
        if (song.bells) jingle(t + (b % 2 ? beat * 0.5 : 0), song.vol * 0.35, musicBus);
      }
      void b0;
      beatAt += len; next += len * beat; step++;
    }
  }, 90);
}
function stopSong() { clearInterval(timer); timer = null; }
// a simple I-IV-V harmony: pick the chord whose triad contains the melody note
function chordRoot(song: Song, n: number) {
  const k = song.key, pc = ((n - k) % 12 + 12) % 12;
  if (!n) return k - 12;
  if ([0, 4, 7].includes(pc)) return k - 12;
  if ([5, 9].includes(pc)) return k - 7;
  return k - 5;
}
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// ---------- instruments ----------
function celesta(f: number, t: number, vol: number, len: number, bus: GainNode = musicBus) {
  if (!ac) return;
  const g = ac.createGain(); g.connect(bus);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [m, a] of ([[1, 1], [2.0, 0.35], [3.01, 0.12], [4.2, 0.08]] as const).slice(0, light() ? 2 : 4)) {
    const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f * m; og.gain.value = a;
    if (m > 2) { og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); }
    o.connect(og); og.connect(g); o.start(t); o.stop(t + len + 0.05);
  }
}
function pluck(f: number, t: number, vol: number, len: number) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 900;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + len + 0.05);
}
function pad(root: number, t: number, vol: number, len: number) {
  if (!ac) return;
  for (const iv of [0, 4, 7]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = root * 2 ** (iv / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + len + 0.05);
  }
}
/** one shake of sleigh bells: a cluster of bright metallic partials and a breath of hiss */
function jingle(t: number, vol: number, bus: GainNode = sfxBus) {
  if (!ac) return;
  if (light()) { // the same shake, worked out once: 'sleighs' alone would be over 300 oscillators
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = shakes[++shaken % 3] || (shakes[shaken % 3] = shake(ac));
    g.gain.value = vol; src.connect(g); g.connect(bus); src.start(t); return;
  }
  for (let i = 0; i < 4; i++) {
    const tt = t + Math.random() * 0.03, base = 2600 + Math.random() * 2400;
    const g = ac.createGain(); g.connect(bus);
    g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(vol * 0.25, tt + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.18 + Math.random() * 0.1);
    for (const m of [1, 1.47, 2.09]) { const o = ac.createOscillator(); o.frequency.value = base * m; o.connect(g); o.start(tt); o.stop(tt + 0.35); }
  }
  hiss(t, 0.09, vol * 0.5, 7000, bus);
}
const shakes: AudioBuffer[] = []; let shaken = 0;
function shake(c: AudioContext): AudioBuffer {
  const R = 32000, b = c.createBuffer(1, R * 0.35, R), d = b.getChannelData(0);
  for (let i = 0; i < 4; i++) {
    const at = Math.floor(Math.random() * 0.03 * R), base = 2600 + Math.random() * 2400, len = (0.18 + Math.random() * 0.1) * R, fade = Math.log(0.0001 / 0.25) / len;
    for (const m of [1, 1.47, 2.09]) { const w = 2 * Math.PI * base * m / R; for (let k = 0; k < len; k++) d[at + k] += 0.25 * Math.exp(fade * k) * Math.min(1, k / 64) * Math.sin(w * k); }
  }
  let was = 0; for (let k = 0; k < 0.09 * R; k++) { const n = Math.random() * 2 - 1; d[k] += 0.25 * (n - was) * Math.exp(-85 * k / R); was = n; } // the breath of hiss
  return b;
}
function hiss(t: number, len: number, vol: number, hp: number, bus: GainNode = sfxBus) {
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = b;
  const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f); f.connect(g); g.connect(bus); src.start(t);
}
function block(t: number, f: number, vol: number) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
  o.type = 'square'; o.frequency.value = f; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(bp); bp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.1);
}

// ---------- effects ----------
export type XSfx = 'join' | 'start' | 'round' | 'answer' | 'tick' | 'lastTick' | 'reveal' | 'sleighs' | 'win' | 'present' | 'tap' | 'right' | 'wrong' | 'silly';
let answers = 0;
export function xSfx(k: XSfx, n = 0) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime;
  switch (k) {
    case 'join': jingle(t, 0.9); jingle(t + 0.12, 0.7); celesta(midi(84), t + 0.05, 0.22, 1.2, sfxBus); celesta(midi(91), t + 0.17, 0.2, 1.4, sfxBus); break;
    case 'start': for (let i = 0; i < 10; i++) jingle(t + i * 0.09, 0.8); [79, 83, 86, 91].forEach((m, i) => celesta(midi(m), t + 0.3 + i * 0.11, 0.22, 1.6, sfxBus)); break;
    case 'round': [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => celesta(midi(m), t + i * 0.055, 0.14, 1.2, sfxBus)); jingle(t + 0.4, 0.6); break; // harp-like run up
    case 'answer': answers = n; celesta(midi([79, 81, 83, 84, 86, 88, 91, 93][Math.min(7, answers)]), t, 0.16, 0.9, sfxBus); break;
    case 'tick': block(t, 1100, 0.35); break;
    case 'lastTick': block(t, 1400, 0.4); celesta(midi(96), t, 0.08, 0.5, sfxBus); break;
    case 'reveal': [72, 76, 79, 84].forEach((m, i) => celesta(midi(m), t + i * 0.09, 0.2, 1.8, sfxBus)); jingle(t + 0.35, 0.8); break;
    case 'sleighs': for (let i = 0; i < 26; i++) jingle(t + i * 0.12 + Math.random() * 0.02, 0.55 * (1 - i / 30)); break;
    case 'tap': celesta(midi(86), t, 0.18, 0.7, sfxBus); jingle(t, 0.25); break;
    case 'right': celesta(midi(84), t, 0.24, 1.4, sfxBus); celesta(midi(91), t + 0.12, 0.24, 1.8, sfxBus); for (let i = 0; i < 6; i++) jingle(t + 0.1 + i * 0.07, 0.6); break;
    case 'wrong': slide(t, 196, 150, 0.35, 0.22, 'triangle'); slide(t + 0.02, 98, 75, 0.35, 0.18, 'sine'); break;
    case 'silly': [0, 0.42, 0.84].forEach((d, i) => slide(t + d, [233, 220, 208][i], [228, 214, 200][i], 0.36, 0.2, 'sawtooth')); slide(t + 1.26, 196, 150, 1.1, 0.22, 'sawtooth', 6); break;
    case 'present': hiss(t, 0.35, 0.25, 2500); celesta(midi(88), t + 0.2, 0.2, 1.2, sfxBus); break;
    case 'win': {
      const fan = [[67, 0], [72, .18], [76, .36], [79, .54], [84, .9]] as const;
      for (const [m, d] of fan) { celesta(midi(m), t + d, 0.25, 2.2, sfxBus); celesta(midi(m + 12), t + d, 0.1, 1.6, sfxBus); }
      for (let i = 0; i < 20; i++) jingle(t + i * 0.1, 0.7);
      break;
    }
  }
}

/** a muted brassy note that slides in pitch: the "bonk" and the sad trombone */
function slide(t: number, f0: number, f1: number, len: number, vol: number, type: OscillatorType, vib = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + len);
  lp.type = 'lowpass'; lp.frequency.value = 1200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib; lg.gain.value = 6; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len); }
  o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + len + 0.05);
}

// ---------- Dad's voice clips ----------
let voiceSrc: AudioBufferSourceNode | null = null;
/** play a recorded clip (id without extension) after a short delay, ducking the music; its length in seconds, or 0 if it isn't loaded */
export function xVoice(id: string, delay = 0): number {
  const buf = buffers.get(id);
  if (!ac || !buf || AudioSettings.muted) return 0;
  try { voiceSrc?.stop(); } catch { /* */ }
  const src = ac.createBufferSource(); src.buffer = buf; src.connect(voiceBus);
  const t = ac.currentTime + delay; src.start(t); voiceSrc = src;
  duckUntil = t + buf.duration + 0.3;
  for (const bus of [musicBus, tuneBus]) {
    bus.gain.setTargetAtTime((AudioSettings.musicOff ? 0 : AudioSettings.music) * 0.9 * 0.3, t - 0.1, 0.1);
    bus.gain.setTargetAtTime((AudioSettings.musicOff ? 0 : AudioSettings.music) * 0.9, duckUntil, 0.4);
  }
  return buf.duration;
}

// ---------- reading aloud: slow and clear, for every age ----------
let voices: SpeechSynthesisVoice[] = [];
function pickVoices() {
  try {
    const all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    // prefer natural-sounding British or US voices when the device has them
    voices = all.sort((a, b) => score(b) - score(a));
  } catch { voices = []; }
}
const score = (v: SpeechSynthesisVoice) => (/natural|enhanced|premium|neural/i.test(v.name) ? 4 : 0) + ((packPref() === 'us' ? /en-US/i : /en-GB/i).test(v.lang) ? 2 : 0) + (/Daniel|Serena|Kate|Google UK|Samantha/i.test(v.name) ? 1 : 0);
try { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; } catch { /* no speech */ }
export function xSay(text: string) {
  if (!AudioSettings.voice || AudioSettings.muted) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92; u.pitch = 1; u.volume = 1;
    if (voices[0]) u.voice = voices[0];
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    // about how long that takes to say; not every browser tells us when it has finished
    if (ac) { const g = dim.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.3, t, 0.25); g.setTargetAtTime(1, t + 0.5 + text.length / (14 * u.rate), 1.2); }
  } catch { /* no speech here */ }
}
