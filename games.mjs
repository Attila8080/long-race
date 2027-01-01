// The list of games. Adding a game to the site means adding one file, src/<folder>/game.json, and touching no shared file:
//   {
//     "order": 80,                       where it sits on the menu (tens, so there is room between)
//     "group": "puzzles",                which group it sits in: action, arcade, quiz, board, puzzles or tournament (src/menu/groups.json lists them)
//     "badges": ["xmas"],                optional: any number of labels for its picture, from the same file. Adding a line there makes a new badge
//     "name": "Mince Words",             on the menu, in Switch game and in the browser tab
//     "icon": "🥧",                      one emoji
//     "sub": "Guess the word. Teams or solo",   one short line, 50 characters at most
//     "about": "Mince Words: ...",       the page's description
//     "fonts": "Lilita+One"              optional: a Google Fonts family for this page
//     "cup": [{ "set": { "rounds": 1 }, "score": "pts", "mins": 3 }]   optional: how it is played as one game of a tournament (src/cup). A list, for
//                                        a game with several in it. set: settings for a quick game, everyone for themselves; score: the number of each player
//                                        that ranks them at the end; mins: about how long; min, max: players it suits (1 and 8); name: if not the game's own
//     "kids": { "set": { "time": 60 }, "each": "help", "note": "Too scary" }   optional: what "Kids playing" does here (src/kids.ts).
//                                        set: the choices it starts with; each: the player's own flag for easier questions;
//                                        note: shown on the menu when no choice makes it right for children, 16 characters at most
//     "solo": true                      optional: the menu offers to start it at once for one person. Its rules then need "solo" too (src/party/types.ts)
//     "tiles": [{ "id": "crumbs", "name": "Crumbs!", "icon": "🐭", "sub": "Clear the floor", "set": { "machine": "crumbs" } }]
//                                        optional: several tiles in place of one, all opening this page with that one setting already chosen.
//                                        Each has its own picture, src/<folder>/tiles/<id>.webp
//   }
// The folder's main.ts becomes the page /<folder>/, with src/party/start.css and the folder's style.css.
// src/<folder>/tile.webp or tile.jpg (16:9, 640x360, under 80 KB) is its picture on the menu; without one the menu shows the icon.
// Anything in src/<folder>/public/ is copied to the page's own address as it is.
// "dir" and "id" are only for games whose address or state.game differs from the folder's name, and "party": false is for
// games older than src/party/. test/<folder>.ts runs with npm test, and test/<folder>-e2e.mjs with npm run gamee2e -- <folder>.
// Its big picture behind the TV menu is found by name: art/S<digit>_<folder>.webp (or .jpg), the one its start screen uses. If yours is called something
// else, say so with "art": "S1_manor". Without one, the tile is stretched to fill.
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';

export const { groups: GROUPS, badges: BADGES } = JSON.parse(readFileSync(new URL('./src/menu/groups.json', import.meta.url), 'utf8'));

export function readGames(root = 'src') {
  const out = [], arts = existsSync('art') ? readdirSync('art') : [];
  for (const folder of readdirSync(root).sort()) {
    const file = `${root}/${folder}/game.json`; if (!existsSync(file)) continue;
    const bad = why => { throw new Error(`${file}: ${why}`); };
    let j; try { j = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { bad(e.message); }
    const g = { folder, dir: folder + '/', id: folder, about: j.sub, fonts: '', party: true, badges: [], ...j, tile: '' };
    if (typeof g.order !== 'number') bad('"order" must be a number');
    for (const k of ['name', 'icon', 'sub', 'about']) if (typeof g[k] !== 'string' || !g[k]) bad(`"${k}" is missing`);
    if (g.sub.length > 50) bad(`"sub" is ${g.sub.length} characters; 50 at most, so it fits on the menu`);
    if (g.dir && !/^[a-z0-9]+\/$/.test(g.dir)) bad('"dir" must look like "mince/"');
    if (!g.group) { g.group = GROUPS[0].id; console.warn(`${file}: no "group", so it is in ${GROUPS[0].name}`); }
    if (!GROUPS.some(x => x.id === g.group)) bad(`"group" must be one of ${GROUPS.map(x => x.id).join(', ')}`);
    for (const b of g.badges) if (!BADGES.some(x => x.id === b)) bad(`there is no "${b}" badge; they are ${BADGES.map(x => x.id).join(', ')}`);
    if (g.cup && !(Array.isArray(g.cup) && g.cup.every(c => c && typeof c.score === 'string' && typeof c.mins === 'number'))) bad('"cup" must be a list, each with a "score" and "mins"');
    if (g.kids && (typeof g.kids !== 'object' || Object.keys(g.kids).some(k => !['set', 'each', 'note'].includes(k)))) bad('"kids" can hold "set", "each" and "note"');
    if (g.kids?.note?.length > 16) bad('the "kids" note is over 16 characters');
    const pic = ['webp', 'jpg'].map(x => `${root}/${folder}/tile.${x}`).find(existsSync);
    if (pic) { if (statSync(pic).size > 80 * 1024) bad('its tile picture is over 80 KB'); g.tile = pic; }
    for (const t of g.tiles || []) {
      const why = x => bad(`tile "${t.id || t.name}": ${x}`);
      if (!/^[a-z0-9]+$/.test(t.id || '')) why('"id" must be small letters and numbers');
      for (const k of ['name', 'icon', 'sub']) if (typeof t[k] !== 'string' || !t[k]) why(`"${k}" is missing`);
      if (t.sub.length > 50) why(`"sub" is ${t.sub.length} characters; 50 at most`);
      if (Object.keys(t.set || {}).length !== 1) why('"set" must choose one setting');
      const f = `${root}/${folder}/tiles/${t.id}.webp`; if (existsSync(f)) { if (statSync(f).size > 80 * 1024) why('its picture is over 80 KB'); t.tile = f; }
    }
    if (g.tiles && !g.party) bad('"tiles" only works for games on src/party/');
    g.big = arts.find(f => (g.art ? f.replace(/\.\w+$/, '') === g.art : new RegExp('^S\\d_' + folder + '\\.').test(f))) || '';
    if (g.art && !g.big) bad(`art/${g.art} is not there`);
    for (const o of out) if (o.dir === g.dir || o.id === g.id) bad(`same address or id as ${o.folder}`);
    out.push(g);
  }
  return out.sort((a, b) => a.order - b.order || (a.folder < b.folder ? -1 : 1));
}
/** what the pages themselves know about the games (__GAMES__, read by src/menu/list.ts) */
export function menuList(games = readGames()) { // cup: only games that can be in a tournament have it
  return games.map(g => ({ ...(g.tiles ? { tiles: g.tiles.map(t => ({ id: t.id, name: t.name, icon: t.icon, sub: t.sub, pic: t.tile ? `tiles/${g.folder}-${t.id}.webp` : '', with: Object.entries(t.set)[0].join(':') })) } : {}), dir: g.dir, id: g.id, name: g.name, icon: g.icon, sub: g.sub, pic: g.tile ? 'tiles/' + g.folder + g.tile.slice(g.tile.lastIndexOf('.')) : '', big: g.big ? 'art/' + g.big : '', group: g.group, badges: g.badges, ...(g.solo ? { solo: true } : {}), ...(g.kids ? { kids: g.kids } : {}), ...(g.cup ? { cup: g.cup } : {}) }));
}
/** everything that can be picked in a group, in order: a game with "tiles" counts once for each. For tests */
export const picksIn = (group, games = readGames()) => games.filter(g => g.group === group).flatMap(g => (g.tiles ? g.tiles.map(t => ({ ...g, ...t })) : [g]));
