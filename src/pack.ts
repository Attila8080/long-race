// Regional question packs: UK, US or Global. One choice for every game, remembered on the host's screen.
// Every question belongs to one or more packs. No tag = it works anywhere, so it is in all of them.
export type Pack = 'uk' | 'us' | 'gl';
export const PACKS: { v: Pack; name: string; icon: string }[] = [
  { v: 'uk', name: 'UK', icon: '🇬🇧' },
  { v: 'us', name: 'US', icon: '🇺🇸' },
  { v: 'gl', name: 'Global', icon: '🌍' },
];
export const DEFAULT_PACK: Pack = 'uk';
export const packOf = (v: unknown): Pack => PACKS.find(p => p.v === v)?.v || DEFAULT_PACK;
export const packName = (p?: Pack) => PACKS.find(x => x.v === packOf(p))!.name;

const KEY = 'xmas.pack';
export function packPref(): Pack { try { return packOf(localStorage.getItem(KEY)); } catch { return DEFAULT_PACK; } }
export function savePack(p: Pack) { try { localStorage.setItem(KEY, packOf(p)); } catch { /* private mode */ } }

// ---------- which packs a question is in ----------
const tags = new WeakMap<object, Pack[]>();
export function tag(q: object, ...packs: Pack[]) { tags.set(q, packs); }
/** may this question be asked with this pack? */
export function fits(q: object, p: Pack) { const t = tags.get(q); return !t || t.includes(p); }
/** is it one of this pack's own questions (in no other pack)? */
export function isLocal(q: object, p: Pack) { const t = tags.get(q); return !!t && t.length === 1 && t[0] === p; }
/** how often a pack's own questions come up, while it has fresh ones left */
export const LOCAL_SHARE = 0.5;

// ---------- the same question in local words ----------
const US_WORDS: [RegExp, string][] = [
  [/\bcolour/g, 'color'], [/\bColour/g, 'Color'], [/\bfavourite/g, 'favorite'], [/\bFavourite/g, 'Favorite'],
  [/metre(s?)\b/g, 'meter$1'], [/\b([Tt])heatre/g, '$1heater'], [/\bAluminium/g, 'Aluminum'], [/\baluminium/g, 'aluminum'],
  [/\bgrey\b/g, 'gray'], [/\bCluedo\b/g, 'Clue'], [/\bSledging\b/g, 'Sledding'], [/\b([Jj])umper\b/g, 'sweater'],
  [/\bThe washing-up\b/g, 'The dishes'], [/\b([Nn])eighbour/g, '$1eighbor'], [/\bfootballer/g, 'soccer player'], [/\bfootball\b/g, 'soccer'],
  [/colours\b/g, 'colors'], [/\b([Cc])entre\b/g, '$1enter'], [/\btonnes\b/g, 'metric tons'], [/\bmaths\b/g, 'math'], [/\bsynchronised\b/g, 'synchronized'], [/\bfactorises\b/g, 'factorizes'],
  [/\bFull stops\b/g, 'Periods'], [/\bon the pitch\b/g, 'on the field'], [/\bspelt\b/g, 'spelled'],
];
/** plain text in the pack's spelling (questions shared between packs are written in British English) */
export function words(text: string, p?: Pack): string {
  return p === 'us' ? US_WORDS.reduce((t, [a, b]) => t.replace(a, b), text) : text;
}
type Any = { q?: string; cat?: string; a?: string[]; items?: string[]; unit?: string; first?: string; last?: string };
const swaps = new WeakMap<object, Partial<Record<Pack, object>>>();
/** a question that needs more than spelling: its own version for one pack (the right answer stays in the same place) */
export function swap(q: object, p: Pack, change: object) { swaps.set(q, { ...swaps.get(q), [p]: change }); }
const done = new WeakMap<object, Partial<Record<Pack, object>>>();
/** the question as this pack words it. The original is never changed. */
export function local<T extends object>(q: T, p?: Pack): T {
  const pack = packOf(p), change = swaps.get(q)?.[pack];
  if (!change && (pack !== 'us' || isLocal(q, 'us'))) return q;
  let kept = done.get(q); if (!kept) done.set(q, kept = {});
  if (!kept[pack]) {
    const n: Any = { ...q, ...change }, w = (t: string) => words(t, pack);
    if (n.q) n.q = w(n.q);
    if (n.cat) n.cat = w(n.cat);
    if (n.a) n.a = n.a.map(w);
    if (n.items) n.items = n.items.map(w);
    if (n.unit) n.unit = w(n.unit);
    kept[pack] = n;
  }
  return kept[pack] as T;
}
