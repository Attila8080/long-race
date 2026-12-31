// How a game looks wherever it can be picked: its picture (or its icon on a coloured card, when it has none) with its name.
import { BADGES, GAME_LIST, gamesIn, type Group, type MenuGame } from './list';
import { siteRoot } from '../tvlock';

export function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
/** a steady colour for a game without a picture, made from its name */
function hue(name: string) { let h = 7; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360; return h; }
export function face(g: MenuGame) {
  const pic = g.pic ? `<span class="gpic" style="background-image:url('${siteRoot() + g.pic}')"></span>`
    : `<span class="gpic none" style="background-color:hsl(${hue(g.name)},45%,30%)">${g.icon}</span>`;
  return `${pic}<b>${esc(g.name)}</b>${g.kids && g.kids.note ? `<i class="gnote">${esc(g.kids.note)}</i>` : ''}`; // the note shows while "Kids playing" is on (src/kids.ts)
}
/** a game's badges, over its picture */
export function badges(g: MenuGame) {
  const l = BADGES.filter(b => g.badges.indexOf(b.id) >= 0);
  return l.length ? `<span class="badges">${l.map(b => `<span class="badge ${b.id}">${b.icon} ${esc(b.name)}</span>`).join('')}</span>` : '';
}
/** a group on the front page: slices of its games' pictures, its name, and how many games are in it */
export function groupFace(g: Group) {
  const l = gamesIn(g.id), pics = g.show.map(f => l.concat(GAME_LIST).filter(x => x.dir === f + '/' || x.id === f)[0]).concat(l).filter((x, i, a) => x && x.pic && a.indexOf(x) === i).slice(0, 3);
  return `<span class="slices">${pics.map(x => `<span class="slice"><i style="background-image:url('${siteRoot() + x.pic}')"></i></span>`).join('')}</span><b>${esc(g.name)}<small>${l.length} game${l.length === 1 ? '' : 's'}</small></b>`;
}
