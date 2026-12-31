// Hide Till Dawn: its own page, /dawn/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { DawnTv } from './tv';
import { DawnPhone } from './phone';
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new DawnTv(), new DawnPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("40px 'Special Elite'").then(begin, begin); } catch { begin(); }
