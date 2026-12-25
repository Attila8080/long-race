// The tune behind the TV's games menu (audio/G1_menu). It starts at the first press of the remote, because browsers allow no sound before that,
// and at once where the browser lets it, such as on the way back from a game. Its on/off is kept on this screen.
import { siteRoot } from '../tvlock';
declare const __AUDIO__: string[];
const KEY = 'menu.music', FILE = (typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : []).find(f => f.split('.')[0] === 'G1_menu');
/** the same loudness as the party games' music */
const LEVEL = 0.22;
let on = true, ac: AudioContext | null = null, out: GainNode | null = null;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode */ }
export const musicOn = () => on;
export function setMusicOn(v: boolean) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* private mode */ } start(); if (ac && out) out.gain.setTargetAtTime(v ? LEVEL : 0, ac.currentTime, 0.2); }

function start() {
  if (ac || !on || !FILE) return;
  const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return;
  try {
    const c: AudioContext = ac = new C(), g = out = c.createGain(); g.gain.value = 0; g.connect(c.destination);
    fetch(siteRoot() + 'audio/' + FILE).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => new Promise<AudioBuffer>((ok, no) => c.decodeAudioData(b, ok, no))).then(buf => {
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start();
      if (on) g.gain.setTargetAtTime(LEVEL, c.currentTime, 0.6); // the clock stands still until sound is allowed, so this fades in whenever that is
    }).catch(() => { /* no tune, then */ });
  } catch { /* no audio here */ }
}
export function menuMusic() {
  start();
  const wake = () => { start(); if (ac && ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ac) ac.suspend().catch(() => {}); } else wake(); });
}
