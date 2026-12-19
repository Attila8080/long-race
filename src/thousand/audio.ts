// 1000 to 1: small synthesised sounds (no files needed) and the TV reading puzzles aloud.
// Suno music can replace these later: drop T-files into audio/ (see art.ts for the naming).

let ac: AudioContext | null = null;
export const sound = { on: true, voice: true };
try { const v = JSON.parse(localStorage.getItem('thousand.sound') || 'null'); if (v) Object.assign(sound, v); } catch { /* */ }
export function saveSound() { try { localStorage.setItem('thousand.sound', JSON.stringify(sound)); } catch { /* */ } }

export function unlock() {
  try { if (!ac) ac = new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* no audio */ }
}

function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.15) {
  if (!ac || !sound.on) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
}
function noise(at: number, len: number, vol: number, freq: number, q = 0.7) {
  if (!ac || !sound.on) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
  src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f).connect(g).connect(ac.destination); src.start(t);
}

export type Sfx = 'join' | 'start' | 'tick' | 'ask' | 'right' | 'wrong' | 'gasp' | 'applause' | 'save' | 'stage' | 'final';
export function sfx(k: Sfx) {
  switch (k) {
    case 'join': tone(660, 0, 0.15, 'triangle'); tone(990, 0.1, 0.2, 'triangle'); break;
    case 'start': [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.5, 'triangle', 0.12)); break;
    case 'tick': tone(1400, 0, 0.05, 'square', 0.05); break;
    case 'ask': tone(220, 0, 0.6, 'sawtooth', 0.05); tone(330, 0, 0.6, 'sine', 0.08); break;
    case 'right': tone(784, 0, 0.25, 'triangle'); tone(1175, 0.12, 0.4, 'triangle'); break;
    case 'wrong': tone(180, 0, 0.45, 'sawtooth', 0.08); break;
    case 'gasp': noise(0, 0.7, 0.35, 900, 0.5); break;
    case 'applause': for (let i = 0; i < 40; i++) noise(i * 0.05 + Math.random() * 0.05, 0.08, 0.25, 2500 + Math.random() * 2000, 1.5); break;
    case 'save': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.4, 'sine', 0.1)); break;
    case 'stage': [196, 247, 294, 392].forEach((f, i) => tone(f, i * 0.18, 1.2, 'triangle', 0.08)); break;
    case 'final': [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 1.5, 'triangle', 0.07)); break;
  }
}

let voice: SpeechSynthesisVoice | null = null;
function pick() { const v = speechSynthesis.getVoices().filter(x => /^en/i.test(x.lang)); voice = v.find(x => /GB/i.test(x.lang)) || v[0] || null; }
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch { /* no speech */ }
export function say(text: string) {
  if (!sound.voice || !sound.on) return;
  try { const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* */ }
}
