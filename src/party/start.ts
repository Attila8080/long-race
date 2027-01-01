// The start screen a game opens with: a full picture, the title, Play, How to play and Main menu. The same picture heads
// the phone's first page. A game gives a StartScene; the picture is art/<id>.jpg (or .png, .webp) when that file exists,
// and until then whatever paint() draws. Keep the left third of either one dark and quiet: the words go there.
import { menuHref } from '../tvlock';
import { play as playClip } from './audio';
declare const __ART__: string[];
export const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];

export interface StartScene {
  /** the picture's name in art/, such as 'S1_manor': 16:9, 1920x1080 or bigger */
  art: string;
  /** the stand-in, painted once on a 1920x1080 canvas */
  paint(g: CanvasRenderingContext2D): void;
  /** its tune: names in audio/, best first */
  music?: string[];
  /** falling snow in front of the picture */
  snow?: boolean;
  /** distant lightning now and then (needs snow), with this thunder from audio/ */
  storm?: string;
  /** How to play on the TV: a few short steps, each [heading, sentence] */
  how: [string, string][];
}
const made = new Map<string, string>();
/** an address for the picture, ready for an img or a CSS background */
export function sceneUrl(s: StartScene, scale = 1): string {
  const f = ART.find(a => a.split('.')[0] === s.art); if (f) return '../art/' + f;
  const k = s.art + scale; let u = made.get(k);
  if (!u) { const c = document.createElement('canvas'); c.width = 1920 * scale; c.height = 1080 * scale; const g = c.getContext('2d')!; g.scale(scale, scale); s.paint(g); u = c.toDataURL('image/jpeg', 0.92); made.set(k, u); }
  return u;
}
/** the picture across the top of a phone page, fading into it. art/<id>_phone, when there is one, is a smaller copy for this */
export function phoneHero(s?: StartScene) { if (!s) return ''; const small = ART.find(a => a.split('.')[0] === s.art + '_phone'); return `<div class="phero" style="background-image:url('${small ? '../art/' + small : sceneUrl(s, 0.6)}')"></div>`; }

/** however long the rules are, their heading and Back button stay on the screen */
function fitHow(body: HTMLElement) {
  const ol = body.querySelector('ol') as HTMLElement, tall = () => body.lastElementChild!.getBoundingClientRect().bottom - body.firstElementChild!.getBoundingClientRect().top > innerHeight * 0.93 - parseFloat(getComputedStyle(body).paddingTop);
  if (tall()) ol.classList.add('wide'); for (let k = 0.96; k > 0.7 && tall(); k -= 0.04) (ol.style as any).zoom = String(k);
}

/** the start screen on show, if there is one */
export let showing: StartScene | null = null;

export function showStart(s: StartScene, title: string, tagline: string, before: HTMLElement, play: () => void, solo?: () => void) {
  const el = document.createElement('div'); el.id = 'start';
  el.innerHTML = `<div class="spic" style="background-image:url('${sceneUrl(s)}')"></div><div class="sshade"></div><canvas class="ssnow"></canvas><div class="sbody"></div>`;
  before.style.display = 'none'; document.body.insertBefore(el, before);
  const body = el.querySelector('.sbody') as HTMLElement;
  const front = (focus = '[data-s=play]') => {
    body.innerHTML = `<h1>${title}</h1><p class="stag">${tagline}</p><button data-s="play">Play</button>${solo ? '<button class="alt" data-s="solo">▶ Play solo</button>' : ''}<button class="alt" data-s="how">How to play</button><a class="alt" href="${menuHref()}">Main menu</a>`;
    (body.querySelector(focus) as HTMLElement).focus();
  };
  el.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    if (b.dataset.s === 'play' || b.dataset.s === 'solo') { on = false; showing = null; el.parentNode!.removeChild(el); before.style.display = ''; play(); if (b.dataset.s === 'solo' && solo) solo(); }
    else if (b.dataset.s === 'back') front('[data-s=how]');
    else { body.innerHTML = `<h2>How to play</h2><ol>${s.how.map(h => `<li><b>${h[0]}</b>${h[1]}</li>`).join('')}</ol><button data-s="back">Back</button>`; (body.querySelector('button') as HTMLElement).focus(); fitHow(body); }
  });
  let on = true; showing = s; front();
  if (!s.snow || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = el.querySelector('canvas')!, g = c.getContext('2d')!; c.width = 960; c.height = 540;
  const flakes = Array.from({ length: 110 }, (_, i) => ({ x: Math.random() * 960, y: Math.random() * 540, r: 0.6 + (i % 5) * 0.35, w: Math.random() * 7 }));
  let last = performance.now(), bolt = last + 6000, due = 0; // thirty pictures a second is plenty for snow, and half the work for a TV
  const loop = (t: number) => {
    if (!on) return; if (t < due - 4) { requestAnimationFrame(loop); return; } due = Math.max(due + 1000 / 30, t); const dt = Math.min(0.05, (t - last) / 1000); last = t; g.clearRect(0, 0, 960, 540); g.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of flakes) { f.y += (14 + f.r * 16) * dt; f.x += Math.sin(t / 1400 + f.w) * 9 * dt; if (f.y > 545) { f.y = -5; f.x = Math.random() * 960; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
    // one soft flash, then the thunder
    if (s.storm && t > bolt) { const a = (t - bolt) / 900; if (a < 1) { g.fillStyle = `rgba(214,226,255,${0.45 * Math.min(1, a * 8) * (1 - a)})`; g.fillRect(0, 0, 960, 540); } else { playClip(s.storm, 0.5); bolt = t + 16000 + Math.random() * 14000; } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
