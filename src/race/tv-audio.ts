// The Long Race TV sound: music, effects and voices. Adapted from the Dec 16 board game's TV (src/host/audio.ts).
// Music: Attila's Suno jingles (audio/J1-J4) when they are there, else a synthesised music box.
// Real files (Suno music, voice lines, CC0 effects) are used when they are in audio/ (see audio/README.md).
// Until then everything has a placeholder made right here in Web Audio: a soft music-box loop at 100 BPM in
// D major (calm) that turns minor and busier when the game gets tense, synthesised effects, and the
// browser's own speech voice for MERIDIAN and the companions.
// Browsers only allow sound after a click, tap or key press: unlock() is wired to those.

import { Shelf, decode, light, mind, newAudio } from '../light';
import { prefs, savePrefs, onPrefs } from '../soundprefs';

declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
const fileFor = (id: string) => FILES.find(f => f.split('.')[0] === id);

/** how loud, and the choices shared with every other game */
export const AudioSettings = {
  music: 0.55, sfx: 0.8,
  get voice() { return prefs.voice; }, set voice(v) { prefs.voice = v; },
  get muted() { return !prefs.on; }, set muted(v) { prefs.on = !v; },
  get musicOff() { return !prefs.music; }, set musicOff(v) { prefs.music = !v; },
};
export const saveAudio = savePrefs;
onPrefs(() => { applyVolumes(); if (light()) again(); });

let ac: AudioContext | null = null;
let musicGain: GainNode, sfxGain: GainNode, master: GainNode;
const buffers = new Map<string, AudioBuffer | null>(), shelf = new Shelf(buffers);

/** waiting for a press before the browser lets any sound out */
export const blocked = () => prefs.on && (!ac || ac.state !== 'running');
export function unlock() {
  if (!ac) {
    ac = newAudio(); if (!ac) return;
    master = ac.createGain(); master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.connect(master);
    sfxGain = ac.createGain(); sfxGain.connect(master);
    applyVolumes();
    mind(ac, () => { ac = null; fileVoice = null; stopBox(); unlock(); });
    if (light()) again(); // one tune at a time, when its moment comes
    else for (const id of new Set(Object.values(FILE_FOR))) if (id) load(id);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
export const audioReady = () => !!ac && ac.state === 'running';

function applyVolumes() {
  if (!ac) return;
  master.gain.value = AudioSettings.muted ? 0 : 1;
  musicGain.gain.value = AudioSettings.musicOff ? 0 : AudioSettings.music;
  sfxGain.gain.value = AudioSettings.sfx;
}

const failed = new Set<string>();
function load(id: string) {
  const f = fileFor(id); if (!f || buffers.has(id) || !ac) return;
  buffers.set(id, null);
  fetch('../audio/' + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => decode(ac!, b))
    .then(buf => { if (shelf.keep(id)) buffers.set(id, buf); else buffers.delete(id); }).catch(() => { failed.add(id); }).then(() => { if (FILE_FOR[mode] === id) again(); }); // its moment may have begun without it
}

// ---------- music ----------
export type MusicMode = 'off' | 'title' | 'calm' | 'tense' | 'tap' | 'trivia' | 'victory';
let mode: MusicMode = 'off';
let fileVoice: { src: AudioBufferSourceNode; gain: GainNode; id: string } | null = null;
let boxTimer: any = null, boxStep = 0, boxNext = 0;

const FILE_FOR: Record<MusicMode, string> = { off: '', title: 'J4_folk', calm: 'J1_musicbox', tense: 'J1_musicbox', tap: 'J3_jazz', trivia: 'J2_lofi', victory: 'J4_folk' };

export function setMusic(m: MusicMode) {
  if (m === mode) return;
  mode = m;
  if (!ac) return;
  const id = AudioSettings.musicOff ? '' : FILE_FOR[m];
  if (light() && id) { shelf.want(id); load(id); }
  const buf = id ? buffers.get(id) : null;
  if (buf && fileVoice && fileVoice.id === id) return; // the same song carries on
  // fade out whatever file is playing
  if (fileVoice) { const v = fileVoice; v.gain.gain.setTargetAtTime(0, ac.currentTime, 0.4); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 2000); fileVoice = null; }
  if (buf) {
    stopBox();
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = m !== 'victory';
    const gain = ac.createGain(); gain.gain.value = 0; gain.connect(musicGain); src.connect(gain);
    // calm and tense share tempo and key, so start the new one at the same point in the bar
    src.start(0, m === 'calm' || m === 'tense' ? (ac.currentTime % buf.duration) : 0);
    gain.gain.setTargetAtTime(1, ac.currentTime, 0.5);
    fileVoice = { src, gain, id };
  } else if (m === 'off' || (light() && (!id || (fileFor(id) && !failed.has(id))))) stopBox(); // the light version waits quietly for its tune
  else startBox();
}

/** have the music for this moment again, now that something about it has changed */
function again() { const m = mode; mode = 'off'; setMusic(m); }

// Placeholder music box: a gentle arpeggio, 100 BPM, D major when calm, D minor and faster when tense.
const D_MAJOR = [62, 66, 69, 74, 71, 69, 66, 69, 64, 67, 71, 74, 73, 69, 66, 64];
const D_MINOR = [62, 65, 69, 74, 72, 69, 65, 69, 64, 67, 70, 74, 73, 69, 65, 64];
const BASS = [38, 38, 43, 45];
function startBox() {
  if (!ac || boxTimer) return;
  boxNext = ac.currentTime + 0.1;
  boxTimer = setInterval(() => {
    if (!ac) return;
    while (boxNext < ac.currentTime + 0.3) {
      const tense = mode === 'tense' || mode === 'tap';
      const notes = tense ? D_MINOR : D_MAJOR;
      const beat = 60 / 100 / (tense || mode === 'trivia' ? 2 : 1.5);
      const n = notes[boxStep % 16];
      bell(midi(n + (mode === 'title' ? 12 : 0)), boxNext, 0.11, tense ? 0.5 : 1.1);
      if (boxStep % 4 === 0) bell(midi(BASS[(boxStep / 4) % 4]), boxNext, 0.07, 1.6, 'triangle');
      boxStep++; boxNext += beat;
    }
  }, 100);
}
function stopBox() { clearInterval(boxTimer); boxTimer = null; }
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
function bell(f: number, t: number, vol: number, len: number, type: OscillatorType = 'sine') {
  if (!ac) return;
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.01;
  const g2 = ac.createGain(); g2.gain.value = 0.25;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicGain);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
}

// ---------- effects (synthesised placeholders for the X2 list) ----------
export type Sfx = 'dice' | 'land' | 'hop' | 'card' | 'gift' | 'deliver' | 'ai' | 'storm' | 'crash' | 'tick' | 'cheer' | 'join' | 'win' | 'whoosh';
export function sfx(k: Sfx) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime;
  switch (k) {
    case 'dice': for (let i = 0; i < 7; i++) click(t + i * 0.07 + Math.random() * 0.03, 900 + Math.random() * 900, 0.15); break;
    case 'land': click(t, 300, 0.4); click(t + 0.05, 220, 0.3); break;
    case 'hop': tone(t, 520 + Math.random() * 60, 0.08, 0.12, 'triangle', 1.6); break;
    case 'card': noise(t, 0.18, 0.25, 2500); break;
    case 'gift': [76, 79, 83, 88].forEach((n, i) => tone(t + i * 0.08, midi(n), 0.25, 0.18)); break;
    case 'deliver': [74, 78, 81, 86, 90].forEach((n, i) => tone(t + i * 0.09, midi(n), 0.4, 0.2)); break;
    case 'ai': tone(t, 880, 0.12, 0.12, 'sine', 1.5); tone(t + 0.09, 1320, 0.12, 0.1); break;
    case 'storm': noise(t, 2.5, 0.3, 400); tone(t, 55, 2, 0.25, 'sawtooth', 0.8); break;
    case 'crash': noise(t, 0.8, 0.5, 900); tone(t, 180, 0.6, 0.3, 'square', 0.3); break;
    case 'tick': click(t, 1800, 0.2); break;
    case 'cheer': noise(t, 1.4, 0.25, 3000); [72, 76, 79, 84].forEach((n, i) => tone(t + i * 0.1, midi(n), 0.3, 0.12)); break;
    case 'join': tone(t, midi(81), 0.15, 0.15); tone(t + 0.1, midi(86), 0.25, 0.15); break;
    case 'win': [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => tone(t + i * 0.12, midi(n), 0.6, 0.2)); break;
    case 'whoosh': noise(t, 0.5, 0.25, 1200, true); break;
  }
}
function tone(t: number, f: number, len: number, vol: number, type: OscillatorType = 'sine', slide = 1) {
  const o = ac!.createOscillator(), g = ac!.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + len + 0.05);
}
function click(t: number, f: number, vol: number) { tone(t, f, 0.04, vol, 'square', 0.5); }
function noise(t: number, len: number, vol: number, cutoff: number, sweep = false) {
  const n = Math.floor(ac!.sampleRate * len), b = ac!.createBuffer(1, n, ac!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac!.createBufferSource(); src.buffer = b;
  const f = ac!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t);
  if (sweep) { f.frequency.setValueAtTime(cutoff / 4, t); f.frequency.exponentialRampToValueAtTime(cutoff * 2, t + len / 2); f.frequency.exponentialRampToValueAtTime(cutoff / 4, t + len); }
  const g = ac!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t);
}

// ---------- voices: the browser's speech until the Suno voice lines arrive ----------
const VOICE_STYLE: Record<string, { pitch: number; rate: number }> = {
  MERIDIAN: { pitch: 0.8, rate: 0.92 }, SPRIG: { pitch: 1.6, rate: 1.12 }, BEACON: { pitch: 1.0, rate: 0.95 },
  RIVET: { pitch: 0.7, rate: 1.05 }, NOOK: { pitch: 1.3, rate: 0.85 }, GLINT: { pitch: 1.2, rate: 1.0 },
  PIP: { pitch: 1.8, rate: 1.2 }, ECHO: { pitch: 0.9, rate: 0.8 }, TALLY: { pitch: 1.1, rate: 1.15 },
};
let voices: SpeechSynthesisVoice[] = [];
function pickVoices() { try { voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); } catch { voices = []; } }
try { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; } catch { /* no speech */ }
export function speak(who: string, text: string) {
  if (!AudioSettings.voice || AudioSettings.muted) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const st = VOICE_STYLE[who] || VOICE_STYLE.MERIDIAN;
    u.pitch = st.pitch; u.rate = st.rate; u.volume = 0.9;
    const names = Object.keys(VOICE_STYLE);
    if (voices.length) u.voice = voices[(names.indexOf(who) + voices.length) % voices.length];
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    sfx('ai');
  } catch { /* no speech on this device */ }
}
