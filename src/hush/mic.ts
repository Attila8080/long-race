// The microphone, for the two quiet rounds. Only how loud it is ever leaves this file: the sound itself is not kept, not played and not sent.
// It is opened from a press, after the browser has asked the phone's owner, and closed as soon as the quiet rounds are over.
import { Ear } from './ear';
type Session = { audioSession?: { type: string } };
const session = (type: string) => { try { const a = (navigator as Session).audioSession; if (a) a.type = type; } catch { /* older Safari */ } };
export class Mic {
  private stream: MediaStream | null = null; private ac: AudioContext | null = null; private timer = 0; private turn = 0; private deaf = 0; level = 0; learning = true;
  get on() { return !!this.stream; }
  static can() { return typeof navigator !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia; }
  /** true once it is listening. Call it from a press */
  async open(): Promise<boolean> {
    if (this.stream) return true; if (!Mic.can()) return false; const turn = ++this.turn, C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; let ac: AudioContext | null = null;
    try {
      session('play-and-record'); // an iPhone set only to play won't open its microphone
      ac = new C(); ac.resume().catch(() => {}); const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (turn !== this.turn) { stream.getTracks().forEach(t => t.stop()); ac.close().catch(() => {}); return false; }
      this.stream = stream; this.ac = ac; stream.getTracks().forEach(t => { t.onended = () => this.close(); });
      // rumbles, bumps and the bottom of the TV's music are taken off first. It goes no further than the meter: nothing is connected to the loudspeaker
      const src = ac.createMediaStreamSource(stream), high = ac.createBiquadFilter(), eye = ac.createAnalyser(), l = new Float32Array(2048), ear = new Ear(); high.type = 'highpass'; high.frequency.value = 250; eye.fftSize = 2048; src.connect(high); high.connect(eye); let last = performance.now();
      this.timer = window.setInterval(() => {
        const now = performance.now(), dt = Math.min(0.3, (now - last) / 1000); last = now; if (ac!.state !== 'running') { ac!.resume().catch(() => {}); this.level = 0; return; } if (now < this.deaf) { this.level = 0; return; }
        eye.getFloatTimeDomainData(l); let sum = 0; for (let i = 0; i < l.length; i++) sum += l[i] * l[i]; this.level = ear.hear(10 * Math.log10(sum / l.length + 1e-10), dt, this.learning);
      }, 50); return true;
    } catch { if (ac) ac.close().catch(() => {}); if (turn === this.turn) session('playback'); return false; }
  }
  /** take no notice for a moment: the phone is buzzing or being tapped, or the TV is about to make a noise of its own */
  cover(ms: number) { this.deaf = Math.max(this.deaf, performance.now() + ms); }
  close() { this.turn++; clearInterval(this.timer); this.level = 0; if (!this.stream) return; this.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.stream = null; if (this.ac) this.ac.close().catch(() => {}); this.ac = null; session('playback'); }
}
