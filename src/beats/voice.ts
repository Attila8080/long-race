// People's own sounds: taken in by the phone's microphone, cut to the noise itself, changed for fun, and packed small enough to go to the TV in one message.
// A recording is only ever in the memory of the phone that made it and of the TV. It is not saved, uploaded or published anywhere, and it goes when the next game starts or the page is closed.
export const RATE = 16000, LONGEST = 0.8;

// ---------- packing: one byte a sample, finer when quiet, as telephones do ----------
export function pack(x: Float32Array): string {
  let s = ''; for (let i = 0; i < x.length; i++) { const v = Math.max(-1, Math.min(1, x[i])), m = Math.round((Math.log(1 + 255 * Math.abs(v)) / Math.log(256)) * 127); s += String.fromCharCode(v < 0 ? 127 - m : 128 + m); } return btoa(s);
}
export function unpack(b: string): Float32Array { const s = atob(b), x = new Float32Array(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i), m = c < 128 ? 127 - c : c - 128, v = (Math.pow(256, m / 127) - 1) / 255; x[i] = c < 128 ? -v : v; } return x; }

/** from any rate down to ours, with the top taken off first so that it doesn't whistle */
export function thin(x: Float32Array, from: number, to = RATE): Float32Array {
  const k = from / to, n = Math.floor(x.length / k), out = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)); let s = 0; for (let j = a; j < b; j++) s += x[j] || 0; out[i] = s / (b - a); } return out;
}
/** find the noise somebody made in a longer recording: from just before it starts until it dies away. Null if there was nothing to hear */
export function trim(x: Float32Array, rate = RATE): Float32Array | null {
  const w = Math.round(rate * 0.01), e: number[] = []; let mean = 0; for (const v of x) mean += v / x.length; for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += (x[i + j] - mean) ** 2; e.push(Math.sqrt(s / w)); }
  const top = Math.max(0, ...e); if (top < 0.006) return null; const floor = e.slice().sort((a, b) => a - b)[Math.floor(e.length * 0.2)] || 0, gate = Math.max(top * 0.14, Math.min(floor * 2.5, top * 0.5)); let a = e.findIndex(v => v > gate), b = a, quiet = 0;
  for (let i = a; i < e.length && (i - a) * 0.01 < LONGEST; i++) { if (e[i] > gate * 0.6) { b = i; quiet = 0; } else if (++quiet > 14) break; }
  a = Math.max(0, a - 1); const y = x.slice(a * w, Math.min(x.length, (b + 4) * w, a * w + Math.floor(rate * LONGEST))); let peak = 0; for (let i = 0; i < y.length; i++) { y[i] -= mean; peak = Math.max(peak, Math.abs(y[i])); } if (y.length < rate * 0.03) return null; return level(y, rate);
}
/** as loud as the kit's sounds, starting and ending softly */
function level(y: Float32Array, rate = RATE): Float32Array {
  const w = Math.round(rate * 0.05); let sum = 0, loud = 0, peak = 0; for (let i = 0; i < y.length; i++) { sum += y[i] * y[i]; if (i >= w) sum -= y[i - w] * y[i - w]; loud = Math.max(loud, sum / w); peak = Math.max(peak, Math.abs(y[i])); }
  const g = Math.min(2.2 / (peak || 1), 0.36 / (Math.sqrt(loud) || 1)), f = Math.min(y.length / 3, rate * 0.03); return y.map((v, i) => Math.tanh(v * g) * Math.min(1, i / 32) * Math.min(1, (y.length - i) / f));
}
export const TWISTS = [{ id: 'plain', name: 'Plain' }, { id: 'back', name: 'Backwards' }, { id: 'robot', name: 'Robot' }, { id: 'stutter', name: 'Stutter' }, { id: 'wobble', name: 'Wobble' }, { id: 'cave', name: 'Cave' }];
export const TUNINGS = [{ name: 'Giant', rate: 0.6 }, { name: 'Deep', rate: 0.8 }, { name: 'Normal', rate: 1 }, { name: 'High', rate: 1.3 }, { name: 'Squeaky', rate: 1.75 }];
/** changed for fun. Never longer than fits in one message */
export function twist(x: Float32Array, how: string): Float32Array {
  const most = Math.floor(RATE * LONGEST), n = x.length; let y = x.slice();
  switch (how) {
    case 'back': y = x.slice().reverse(); break;
    case 'robot': { const d = Math.round(RATE / 110); y = x.map((v, i) => v * 0.45 * (1 + Math.sign(Math.sin((i / RATE) * Math.PI * 2 * 55))) + 0.6 * (x[i - d] || 0)); for (let i = d; i < n; i++) y[i] += y[i - d] * 0.45; break; }
    case 'stutter': { const a = Math.min(n, Math.round(RATE * 0.09)); y = new Float32Array(Math.min(most, a * 3 + n)); for (let i = 0; i < y.length; i++) y[i] = i < a * 3 ? x[i % a] * Math.min(1, (a - (i % a)) / 80) : x[i - a * 3]; break; }
    case 'wobble': y = new Float32Array(n); for (let i = 0; i < n; i++) { const q = i + 55 * (1 + Math.sin((i / RATE) * Math.PI * 2 * 9)), a = Math.floor(q); y[i] = (x[a] || 0) * (1 - q + a) + (x[a + 1] || 0) * (q - a); } break;
    case 'cave': { y = new Float32Array(Math.min(most, n + Math.round(RATE * 0.4))); for (let i = 0; i < y.length; i++) { y[i] = x[i] || 0; for (const [d, k] of [[0.083, 0.5], [0.131, 0.36], [0.197, 0.24]]) { const j = i - Math.round(d * RATE); if (j >= 0) y[i] += y[j] * k * 0.8; } } break; }
  } return level(y.slice(0, most));
}

// ---------- the microphone ----------
export const canRecord = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined';
/** an iPhone plays on silent only as "playback", and records only when it isn't */
const session = (t: string) => { try { const as = (navigator as any).audioSession; if (as) as.type = t; } catch { /* older Safari */ } };
/** listen for `secs`. tell: how loud it is, as it goes, and when it has really begun. The microphone is let go straight after */
export async function record(ac: AudioContext, secs: number, begun: () => void, tell: (loud: number) => void): Promise<Float32Array | null> {
  session('play-and-record'); let mic: MediaStream | null = null, src: MediaStreamAudioSourceNode | null = null, timer: any = 0;
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); const rec = new MediaRecorder(mic), bits: Blob[] = []; rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); };
    src = ac.createMediaStreamSource(mic); const an = ac.createAnalyser(); an.fftSize = 512; src.connect(an); const b = new Uint8Array(512); timer = setInterval(() => { an.getByteTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v - 128)); tell(Math.min(1, m / 90)); }, 50);
    const over = new Promise<void>(ok => { rec.onstop = () => ok(); }); await new Promise<void>(ok => { rec.onstart = () => ok(); rec.start(); setTimeout(ok, 600); }); begun(); await new Promise(ok => setTimeout(ok, secs * 1000)); rec.stop(); await over;
    const raw = await new Blob(bits, { type: rec.mimeType }).arrayBuffer(), buf = await new Promise<AudioBuffer>((y, n) => { const p: any = ac.decodeAudioData(raw, y, n); if (p && p.catch) p.catch(() => {}); });
    return trim(thin(buf.getChannelData(0), buf.sampleRate));
  } finally { clearInterval(timer); try { src?.disconnect(); } catch { /* */ } mic?.getTracks().forEach(t => t.stop()); session('playback'); }
}
