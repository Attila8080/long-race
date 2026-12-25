// The picture on a TV, chosen on the TV and kept there, for every game: high or low. Words are as sharp in both.
//   high: 30 pictures a second, close-ups in full detail
//   low:  20 a second, softer close-ups and simpler lighting, which leaves a slow TV time for the sound
const KEY = 'tv.picture';
export const quality = { high: false };
try { quality.high = localStorage.getItem(KEY) === 'high'; } catch { /* */ }
export function setQuality(high: boolean) { quality.high = high; try { localStorage.setItem(KEY, high ? 'high' : 'low'); } catch { /* */ } }
/** seconds of sound a TV works out ahead. As a number, because the word 'playback' gives only 0.02 in Chrome and a TV is often busier than that */
export const AHEAD = 0.2;
