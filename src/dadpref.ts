// Dad's floating head and commentary: one on/off choice for every game, remembered on the host's screen.
// Off unless the host has switched it on.
const KEY = 'xmas.dad';
export function dadOn(): boolean { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function saveDad(on: boolean) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* private mode */ } }
