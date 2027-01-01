// TV remotes: the arrow keys move between the buttons and links on any screen, and OK (Enter) presses the one in focus.
// Back closes an open panel.
// Smart TV browsers (webOS, Tizen, Fire TV, Android TV) send arrow keys but don't all move focus themselves.
import { startPads } from './xbox';
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1] };
const CODES: Record<number, string> = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown' };

/** the panel in front, if one is open: the remote stays inside it */
function front(): ParentNode & { querySelector: Document['querySelector'] } {
  const p = Array.prototype.slice.call(document.querySelectorAll('.pnl,#resume')).filter((el: HTMLElement) => el.offsetWidth > 0);
  return p.length ? p[p.length - 1] : document;
}
/** Back on Samsung, LG and Android TVs, and Escape or Backspace on a keyboard */
export const isBack = (e: KeyboardEvent) => e.keyCode === 10009 || e.keyCode === 461 || /^(Escape|Esc|GoBack|BrowserBack|XF86Back|Backspace)$/.test(e.key);

function focusables(): HTMLElement[] {
  return Array.prototype.slice.call(front().querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, [tabindex]:not([tabindex="-1"])'))
    .filter((el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; });
}

/** the nearest element in a direction, preferring ones in line with the current one */
export function nearest(from: DOMRect | ClientRect, dx: number, dy: number, all: { r: DOMRect | ClientRect }[]): number {
  const cx = from.left + from.width / 2, cy = from.top + from.height / 2;
  let best = -1, bestD = Infinity;
  all.forEach((o, i) => {
    const x = o.r.left + o.r.width / 2, y = o.r.top + o.r.height / 2, ax = x - cx, ay = y - cy;
    const along = ax * dx + ay * dy, across = Math.abs(dx ? ay : ax);
    if (along <= 1) return;
    const d = along + across * 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

export function installRemote() {
  startPads(); // Xbox controllers move between the buttons as well
  addEventListener('keydown', e => {
    if (isBack(e) && !e.defaultPrevented) {
      const at = e.target as HTMLElement | null, out = front(); if (out === document || (e.key === 'Backspace' && at && at.tagName === 'INPUT')) return;
      const b = out.querySelector('[data-a=panelno],[data-a=switchno],[data-a=optsdone]') as HTMLElement | null; if (b) { e.preventDefault(); b.click(); } return;
    }
    const key = KEYS[e.key] ? e.key : CODES[e.keyCode] || '';
    const dir = KEYS[key];
    if (!dir || e.defaultPrevented) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && dir[1] === 0))) return; // left/right edit the text
    const all = focusables(); if (!all.length) return;
    document.body.classList.add('kbnav');
    const cur = document.activeElement as HTMLElement | null, i = cur ? all.indexOf(cur) : -1;
    e.preventDefault();
    if (i < 0) { (all.filter(el => el.classList.contains('on') || el.classList.contains('go'))[0] || all[0]).focus(); return; }
    const others = all.filter(el => el !== cur);
    const j = nearest(cur!.getBoundingClientRect(), dir[0], dir[1], others.map(el => ({ r: el.getBoundingClientRect() })));
    if (j >= 0) {
      if (others[j].className === 'tile') others[j].focus({ preventScroll: true }); // the TV menu never scrolls
      else { others[j].focus(); others[j].scrollIntoView && others[j].scrollIntoView({ block: 'nearest' }); }
    }
  });
  addEventListener('pointerdown', () => document.body.classList.remove('kbnav'), { passive: true });
}
