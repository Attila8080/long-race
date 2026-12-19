// Pictures for Dad's Snakes and Ladders. Put them in art/ with these names and the build ships them:
//   L1_backdrop.jpg  behind the board on the TV (16:9, 1920x1080 or bigger)
//   L2_phonebg.jpg   phone background (9:16)
//   L3_logo.png      "Dad's Snakes & Ladders" lettering on a transparent background
// Dad's 8-bit heads are shared with Quiz Race: art/D1_neutral ... D8_sadpout.
// Anything missing is drawn by the code instead, so the game always works.
// This page lives one folder down (/snakes/), so the files are at ../art/.

declare const __ART__: string[];
const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];
const images = new Map<string, HTMLImageElement>();

export function artFile(id: string): string | null {
  const f = ART.find(a => a.split('.')[0] === id);
  return f ? '../art/' + f : null;
}
export function art(id: string): HTMLImageElement | null {
  const f = artFile(id); if (!f) return null;
  let im = images.get(id);
  if (!im) { im = new Image(); im.src = f; images.set(id, im); }
  return im.complete && im.naturalWidth ? im : null;
}
export function drawCover(g: CanvasRenderingContext2D, im: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
