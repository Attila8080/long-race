// Pictures for 1000 to 1 made in Leonardo. Put them in art/ with these names and the build ships them:
//   T1_house.png   the auditorium seen from the stage (16:9)       T2_stage.png  the stage and curtain (16:9)
//   T3_keyart.png  the title screen (16:9), else S0_thousand       T4_phone.png  phone background (9:16)
//   T5_logo.png    "1000 to 1" lettering on a transparent background
// Anything missing is drawn by the code instead, so the game always works.
// This page lives one folder down (/1000/), so the files are at ../art/.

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
