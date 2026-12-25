// The light version, for games played on a TV. TVs have far less memory and speed than phones: on Attila's Samsung the full games stuttered or lost
// their sound. Every TV screen (hosting or watching) switches this on, and a game played on phones alone keeps the full version.
// It covers the games with a TV screen of their own: Xmas Quiz, Snakes & Ladders, The Long Race and 1000 to 1.
//   Sound:   tunes are unpacked one at a time, to a smaller size, and only two are kept; no echo; a sound system that sticks is restarted.
//   Picture: 30 frames a second, at most 1920 wide, glows and fixed scenery painted once, and a softer picture if the TV still can't keep up.
// ?light=0 on a TV's address gives the full version there, to compare.

import { AHEAD, quality } from './quality';
let on = false;
export const light = () => on;
/** this screen is a TV */
export function goLight() { on = new URLSearchParams(location.search).get('light') !== '0'; }

// ---------- picture ----------
const FPS = 30, WIDEST = 1920, SOFTER = [1, 0.8, 0.66];
let soft = 0;
/** canvas pixels for each page pixel */
export function pixels(): number {
  const dpr = Math.min(2, devicePixelRatio || 1);
  return on ? Math.min(dpr, WIDEST / innerWidth) * (quality.high ? 1 : SOFTER[soft]) : dpr;
}
/** call frame for every picture. In the light version, resize is called when the picture has to get softer (or sharper again) */
export function animate(frame: () => void, resize: () => void) {
  if (!on) { const loop = () => { frame(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return; }
  let due = 0, from = 0, last = 0, n = 0, slow = 0, before = 0, settled = false;
  const loop = (t: number) => {
    requestAnimationFrame(loop);
    if (t < due - 4) return;
    due = Math.max(due + 1000 / FPS, t);
    frame();
    // how many a second is it managing? A gap of a second or more is the page being hidden, not a slow TV
    if (!from || t - last > 1000) { from = t; n = 0; slow = 0; } else n++;
    last = t;
    if (quality.high || settled || t - from < 3000) return;
    const rate = n * 1000 / (t - from); from = t; n = 0;
    if (before) { // the picture was just softened: if that didn't help, the size wasn't the trouble
      if (rate < before * 1.1) { soft--; settled = true; resize(); }
      before = 0; return;
    }
    slow = rate < FPS * 0.7 ? slow + 1 : 0;
    if (slow >= 2 && soft < SOFTER.length - 1) { slow = 0; before = rate; soft++; resize(); }
  };
  requestAnimationFrame(loop);
}

const stills = new Map<string, HTMLCanvasElement>(), MOST = 6e6; // pixels, so 24 MB
/** something that never changes, painted the first time and then only copied. The key has to name everything it depends on */
export function still(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let c = stills.get(key);
  if (c) { stills.delete(key); stills.set(key, c); return c; } // the one used longest ago goes first
  c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); paint(c.getContext('2d')!);
  stills.set(key, c);
  let sum = 0; stills.forEach(s => { sum += s.width * s.height; });
  stills.forEach((s, k) => { if (sum > MOST && s !== c) { sum -= s.width * s.height; stills.delete(k); } });
  return c;
}

// ---------- sound ----------
/** every sound screen's way to a sound system. The light one asks for long buffers, which ride out a busy TV */
export function newAudio(): AudioContext | null {
  const C = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!C) return null;
  if (on) try { return new C({ latencyHint: AHEAD }); } catch { /* an old one that takes no options */ }
  return new C();
}

const RATE = 32000;
let queue: Promise<unknown> = Promise.resolve();
/** unpack a sound file. The light way takes turns, and keeps about a third of the size: one channel, at 32 kHz */
export function decode(ac: AudioContext, file: ArrayBuffer): Promise<AudioBuffer> {
  const plain = () => new Promise<AudioBuffer>((ok, no) => { ac.decodeAudioData(file, ok, no); });
  if (!on) return plain();
  const small = () => {
    let o: OfflineAudioContext;
    try { const O = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext; o = new O(1, 1, RATE); } catch { return plain(); }
    return new Promise<AudioBuffer>((ok, no) => { o.decodeAudioData(file, ok, no); }).then(b => {
      if (b.numberOfChannels < 2) return b;
      const one = ac.createBuffer(1, b.length, b.sampleRate), d = one.getChannelData(0), l = b.getChannelData(0), r = b.getChannelData(1);
      for (let i = 0; i < d.length; i++) d[i] = (l[i] + r[i]) / 2;
      return one;
    });
  };
  const mine = queue.then(small, small); queue = mine.catch(() => {});
  return mine;
}

/** which tunes to hold on to: in the light version just the last two asked for, otherwise all of them */
export class Shelf {
  private recent: string[] = [];
  constructor(private tunes: Map<string, AudioBuffer | null>) {}
  want(id: string) {
    this.recent = [id, ...this.recent.filter(x => x !== id)];
    if (on) for (const old of this.recent.splice(2)) if (this.tunes.get(old)) this.tunes.delete(old); // one still on its way is dropped when it lands
  }
  /** a tune that has just been unpacked: is it still wanted? */
  keep(id: string) { return !on || this.recent.includes(id); }
}

/** "press any button for sound": browsers allow none on a page that has not had a press, such as one that has just reloaded */
function ask(show: boolean) {
  let el = document.getElementById('soundhint');
  if (!show) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div'); el.id = 'soundhint'; el.textContent = '🔈 Press any button for sound';
  el.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(14,26,51,.94);color:#fff;border:2px solid #F2B441;border-radius:99px;padding:8px 22px;font:700 20px Nunito,sans-serif;pointer-events:none;z-index:9';
  document.body.appendChild(el);
}

/** watch over the TV's sound system: wake it when it dozes off, and start a new one when it says it is running but its clock stands still */
export function mind(ac: AudioContext, restart: () => void) {
  if (!on) return;
  setTimeout(() => ask(ac.state === 'suspended'), 1000);
  ac.onstatechange = () => { if (ac.state === 'running') ask(false); };
  let at = -1, stuck = 0;
  const t = setInterval(() => {
    if (ac.state === 'closed') { clearInterval(t); return; }
    if (document.hidden) { at = -1; return; }
    if (ac.state !== 'running') { at = -1; stuck = 0; ac.resume().catch(() => {}); return; }
    stuck = ac.currentTime === at ? stuck + 1 : 0; at = ac.currentTime;
    if (stuck >= 2) { clearInterval(t); try { ac.close().catch(() => {}); } catch { /* already gone */ } restart(); }
  }, 2000);
}
