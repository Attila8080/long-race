// Cass, Panda and Logi, and Panda in the panda suit. They are 3D models, made and photographed by figures.py: art/C7_moon_<who>_<face>.webp, one
// for each shape of the mouth and one with the eyes shut. Here they talk, blink, sway and hop.
import type { G2 } from '../party/brush';
import { ART } from '../party/start';
import { put } from '../party/light';
import type { Host } from './hosts';
export type Who = Host | 'suit';
type Face = 'grin' | 'talk' | 'wide' | 'shut' | 'cheek';
const shots = new Map<string, HTMLImageElement>();
const url = (who: Who, f: string) => { const a = ART.find(x => x.split('.')[0] === `C7_moon_${who}_${f}`); return a ? '../art/' + a : ''; };
function pic(who: Who, f: Face): HTMLImageElement | null { const k = who + f; let im = shots.get(k); if (!im) { im = new Image(); im.src = url(who, f); shots.set(k, im); } return im.complete && im.naturalWidth ? im : null; }
/** fetch every face of these, so that the first word isn't said with the mouth shut */
export function ready(l: Who[]) { l.forEach(w => (['grin', 'talk', 'wide', 'shut'] as Face[]).forEach(f => pic(w, f))); }
/** one of them on the TV, with the cut-off bottom at y. talking: words are coming out. cheer: bounces about */
export function present(g: G2, who: Who, x: number, y: number, h: number, now: number, talking: boolean, cheer = false) {
  const n = ['cass', 'panda', 'logi', 'suit'].indexOf(who), q = now / 1000 + n * 1.3, shut = !talking && (q + n) % 4.1 < 0.13, f: Face = talking ? (['talk', 'wide', 'talk', 'grin'] as const)[Math.floor(q * 8.5 + Math.sin(q * 5)) & 3] : shut ? 'shut' : cheer ? 'wide' : who === 'cass' && q % 9 < 1.6 ? 'cheek' : 'grin';
  const im = pic(who, f) || pic(who, 'grin'); if (!im) return; const w = (h * im.naturalWidth) / im.naturalHeight, hop = cheer || talking ? Math.abs(Math.sin(q * (cheer ? 6 : 4.4))) * h * (cheer ? 0.05 : 0.018) : 0;
  g.save(); g.translate(x, y - hop); g.rotate(Math.sin(q * (talking ? 3.1 : cheer ? 4 : 1.1)) * (talking ? 0.028 : cheer ? 0.05 : 0.012)); g.scale(1, 1 + Math.sin(q * 2) * 0.006); put(g, im, -w / 2, -h + 8, w, h); g.restore();
}
/** for the phone: just the face, on nothing */
export const hostUrl = (who: Who) => url(who, 'face');
