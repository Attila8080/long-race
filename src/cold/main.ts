// Cold Hearts: its own page, /cold/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { ColdTv } from './tv';
import { ColdPhone } from './phone';
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new ColdTv(), new ColdPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("700 40px 'Cinzel Decorative'").then(begin, begin); } catch { begin(); }
