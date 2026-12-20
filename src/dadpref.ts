// Dad's floating head and commentary: one on/off choice for every game, remembered on the host's screen.
const KEY = 'xmas.dad';
export function dadOn(): boolean { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } }
export function saveDad(on: boolean) { try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }
