// Sound choices, kept on each screen and shared by every game and the games menu: music switched off in one game stays off in the next.
const KEY = 'tv.sound', OLD = 'party.sound';
export interface SoundPrefs {
  /** any sound at all */ on: boolean; music: boolean;
  /** questions read aloud, and the characters' voices */ voice: boolean;
  /** the effects come out of the players' phones, and the TV only plays the music */ phones: boolean;
}
export const prefs: SoundPrefs = { on: true, music: true, voice: true, phones: false };
try {
  const v = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD) || 'null');
  if (v) { prefs.on = v.on !== false; prefs.music = v.music !== false; prefs.voice = v.voice !== false; prefs.phones = v.phones === true; }
} catch { /* private mode */ }
const told: (() => void)[] = [];
/** run this whenever a choice changes */
export function onPrefs(f: () => void) { told.push(f); }
export function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* */ } told.forEach(f => f()); }
export function setPref(k: keyof SoundPrefs, v: boolean) { prefs[k] = v; savePrefs(); }
