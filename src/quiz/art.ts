// Pictures for Quiz Race made in Leonardo. Drop them into art/ with these names and the build ships them:
//   Q5_scenery.png  the night scenery behind the race course on the TV (1920x1080 or bigger, 16:9)
//   Q6_phonebg.png  the background on every phone (portrait, 9:16)
// Anything missing keeps the drawn art, so the game always works.

declare const __ART__: string[];
const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];
const images = new Map<string, HTMLImageElement>();

export function artFile(id: string): string | null {
  const f = ART.find(a => a.split('.')[0] === id);
  return f ? 'art/' + f : null;
}

/** the picture once it has loaded, else null (and it starts loading) */
export function quizArt(id: string): HTMLImageElement | null {
  const f = artFile(id); if (!f) return null;
  let im = images.get(id);
  if (!im) { im = new Image(); im.src = f; images.set(id, im); }
  return im.complete && im.naturalWidth ? im : null;
}

/** draw an image to fill w x h, cropping the edges if its shape differs */
export function drawCover(g: CanvasRenderingContext2D, im: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
