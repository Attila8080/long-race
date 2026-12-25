// Sound for party-layer games: effects made in Web Audio (no files needed) and quiet looping music from audio/ if it is there.
// Pages live one folder down, so files are at ../audio/.
declare const __AUDIO__: string[];
const FILES: string[] = typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : [];
const KEY = 'party.sound';
let ac: AudioContext | null = null, master: GainNode | null = null, music: GainNode | null = null;
export const sound = { on: true, music: true };
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v) { sound.on = v.on !== false; sound.music = v.music !== false; } } catch { /* */ }
export function saveSound() { try { localStorage.setItem(KEY, JSON.stringify(sound)); } catch { /* */ } volumes(); }
function volumes() { if (master) master.gain.value = sound.on ? 1 : 0; if (music) music.gain.value = sound.music ? 0.22 : 0; }

/** browsers only allow sound after a tap */
export function unlock() {
  try {
    if (!ac) {
      const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return;
      ac = new C() as AudioContext;
      master = ac.createGain(); master.connect(ac.destination);
      music = ac.createGain(); music.connect(master); volumes();
      const w = want; want = []; if (w.length) playMusic(w);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { /* no audio */ }
}
let want: string[] = [], playing = '', song: { src: AudioBufferSourceNode; vol: GainNode } | null = null;
/** loop the first of these that is in audio/, fading out whatever was playing. Asking for the same tune again does nothing */
export function playMusic(ids: string[]) {
  const id = ids.find(i => FILES.some(f => f.split('.')[0] === i)) || '';
  if (id === playing) return;
  if (!ac || !music) { want = ids; return; }
  playing = id;
  if (song) { const t = ac.currentTime; song.vol.gain.setValueAtTime(1, t); song.vol.gain.linearRampToValueAtTime(0, t + 1.5); song.src.stop(t + 1.6); song = null; }
  const f = FILES.find(x => x.split('.')[0] === id); if (!f) return;
  fetch('../audio/' + f).then(r => r.arrayBuffer()).then(b => new Promise<AudioBuffer>((ok, no) => ac!.decodeAudioData(b, ok, no)))
    .then(buf => { if (playing !== id) return; const src = ac!.createBufferSource(), vol = ac!.createGain(); src.buffer = buf; src.loop = true; src.connect(vol); vol.connect(music!); src.start(); song = { src, vol }; }).catch(() => {});
}
export function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.12, to = 0) {
  if (!ac || !master) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.05);
}
export function noise(at: number, len: number, vol: number, freq: number, q = 0.7) {
  if (!ac || !master) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(ac.currentTime + at);
}
