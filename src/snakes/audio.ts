// Dad's Snakes and Ladders: sounds made in Web Audio (no files needed), Dad's recorded voice lines (audio/H*),
// and quiet music on the TV from Attila's Suno jingles (audio/J1-J4) when they are there.
// This page lives at /snakes/, so the files are at ../audio/.

import { decode, mind, newAudio } from '../light';

declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
const fileFor = (id: string) => FILES.find(f => f.split('.')[0] === id);
export const hasAudio = (id: string) => !!fileFor(id);

let ac: AudioContext | null = null, master: GainNode | null = null, music: GainNode | null = null;
const buffers = new Map<string, AudioBuffer | null>();
export const sound = { on: true, music: true };
try { const v = JSON.parse(localStorage.getItem('snakes.sound') || 'null'); if (v) Object.assign(sound, v); } catch { /* */ }
export function saveSound() { try { localStorage.setItem('snakes.sound', JSON.stringify(sound)); } catch { /* */ } volumes(); }

export function unlock() {
  try {
    if (!ac) {
      try { const as = (navigator as any).audioSession; if (as) as.type = 'playback'; } catch { /* older Safari */ } // iPhone: play on silent too
      ac = newAudio(); if (!ac) return;
      master = ac.createGain(); master.connect(ac.destination);
      music = ac.createGain(); music.connect(master);
      volumes();
      mind(ac, () => { ac = null; wantSong = wantSong || songId; songId = ''; song = null; unlock(); });
      if (wantSong) { const w = wantSong; wantSong = ''; playMusic(w); }
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { /* no audio */ }
}
function volumes() { if (master) master.gain.value = sound.on ? 1 : 0; if (music) music.gain.value = sound.music ? 0.35 : 0; }

function load(id: string): Promise<AudioBuffer | null> {
  const f = fileFor(id); if (!f || !ac) return Promise.resolve(null);
  if (buffers.has(id)) return Promise.resolve(buffers.get(id) || null);
  buffers.set(id, null);
  return fetch('../audio/' + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => decode(ac!, b))
    .then(buf => { buffers.set(id, buf); return buf; }).catch(() => null);
}
export function preload(ids: string[]) { for (const id of ids) load(id); }

/** play one of Dad's lines after delay seconds. Returns its length in seconds, or 0 if it is not loaded yet */
export function voice(id: string, delay = 0): number {
  if (!ac || !master) return 0;
  const buf = buffers.get(id);
  if (!buf) { load(id); return 0; }
  const src = ac.createBufferSource(); src.buffer = buf; src.connect(master); src.start(ac.currentTime + delay);
  return buf.duration;
}

// ---------- music: one of the Suno jingles, looping quietly ----------
let wantSong = '', song: AudioBufferSourceNode | null = null, songId = '';
export function playMusic(id: string) {
  if (id === songId) return;
  if (!ac || !music) { wantSong = id; return; }
  songId = id; try { song?.stop(); } catch { /* */ } song = null;
  if (!id || !fileFor(id)) return;
  load(id).then(buf => { if (!buf || songId !== id || !ac || !music) return; const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(music); s.start(); song = s; });
}
export const JINGLES = ['J1_musicbox', 'J4_folk', 'J3_jazz', 'J2_lofi'];

// ---------- effects ----------
function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.15, to = 0) {
  if (!ac || !master) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.05);
}
function noise(at: number, len: number, vol: number, freq: number, q = 0.7) {
  if (!ac || !master) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
  src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f).connect(g).connect(master); src.start(t);
}
export type Sfx = 'join' | 'start' | 'turn' | 'roll' | 'hop' | 'ladder' | 'snake' | 'shield' | 'joker' | 'ask' | 'tick' | 'right' | 'wrong' | 'win' | 'tap';
export function sfx(k: Sfx) {
  if (!ac) return;
  switch (k) {
    case 'join': tone(660, 0, 0.15, 'triangle'); tone(990, 0.1, 0.2, 'triangle'); break;
    case 'start': [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.5, 'triangle', 0.12)); break;
    case 'turn': tone(880, 0, 0.18, 'triangle', 0.1); tone(1320, 0.12, 0.3, 'triangle', 0.1); break;
    case 'roll': for (let i = 0; i < 7; i++) noise(i * 0.07 + Math.random() * 0.03, 0.05, 0.5, 1800 + Math.random() * 1500, 2); break;
    case 'hop': tone(520 + Math.random() * 80, 0, 0.09, 'square', 0.04); break;
    case 'ladder': [523, 587, 659, 698, 784, 880, 988, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.09)); break;
    case 'snake': tone(900, 0, 1.1, 'sawtooth', 0.05, 110); noise(0, 0.9, 0.18, 4000, 0.8); break;
    case 'shield': tone(1200, 0, 0.5, 'sine', 0.12); tone(1800, 0.05, 0.5, 'sine', 0.08); break;
    case 'joker': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.35, 'sine', 0.1)); break;
    case 'ask': tone(330, 0, 0.5, 'triangle', 0.1); tone(440, 0.15, 0.5, 'triangle', 0.1); break;
    case 'tick': tone(1400, 0, 0.05, 'square', 0.05); break;
    case 'right': tone(784, 0, 0.25, 'triangle'); tone(1175, 0.12, 0.4, 'triangle'); break;
    case 'wrong': tone(200, 0, 0.45, 'sawtooth', 0.07, 120); break;
    case 'win': [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 1.4, 'triangle', 0.08)); break;
    case 'tap': tone(700, 0, 0.06, 'triangle', 0.08); break;
  }
}
