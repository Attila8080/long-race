// How a game looks wherever it can be picked: its picture (or its icon on a coloured card, when it has none) with its name.
import type { MenuGame } from './list';
import { siteRoot } from '../tvlock';

export function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
/** a steady colour for a game without a picture, made from its name */
function hue(name: string) { let h = 7; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360; return h; }
export function face(g: MenuGame) {
  const pic = g.pic ? `<span class="gpic" style="background-image:url('${siteRoot() + g.pic}')"></span>`
    : `<span class="gpic none" style="background-color:hsl(${hue(g.name)},45%,30%)">${g.icon}</span>`;
  return `${pic}<b>${esc(g.name)}</b>${g.kids && g.kids.note ? `<i class="gnote">${esc(g.kids.note)}</i>` : ''}`; // the note shows while "Kids playing" is on (src/kids.ts)
}
