// What happened between two views, as a sound, and Madam Snip's voice. Paper, scissors, a ticking clock and a goose
// (src/paper/README.md says where the recordings come from). me = this phone's player, or '' for the TV.
import { tone, noise, play, preload, sound, hearVoice } from '../party/audio';
import type { View } from './engine';
/** composed for this game in code; each falls back to one the site already has */
export const TUNES = { theme: ['P1_paper_theme', 'J3_jazz'], play: ['P2_paper_play', 'J1_musicbox'], final: ['P3_paper_final', 'P2_paper_play', 'J1_musicbox'] };
export function tune(v: View): string[] { const k = v.phase.k; return k === 'lobby' || k === 'intro' || k === 'over' ? TUNES.theme : v.fin ? TUNES.final : TUNES.play; }
/** what is behind it all: paper and scissors by the fire, and the clock on the wall */
export function air(v: View): Record<string, number> { const k = v.phase.k; return { Z1_fire: 0.2, Z2_clock: ['ask', 'answer', 'back', 'mark', 'tape'].includes(k) ? 0.14 : 0 }; }
const pluck = (f: number, at = 0, vol = 0.13) => { tone(f, at, 0.35, 'triangle', vol); tone(f * 2, at, 0.14, 'sine', vol * 0.5); };
const plucks = (l: number[], gap = 0.09, at = 0, vol = 0.13) => l.forEach((f, i) => pluck(f, at + i * gap, vol));
const rustle = (at = 0, vol = 0.12) => { noise(at, 0.09, vol, 5200, 0.8); noise(at + 0.06, 0.12, vol * 0.8, 3600, 0.8); };
const snip = (at = 0, vol = 0.8) => play('P4_snip', vol, at), honk = (at = 0, vol = 0.6) => play('P6_honk', vol, at), rip = (at = 0) => play('P5_tear', 0.9, at);
const tick = (at = 0, hi = false) => { noise(at, 0.03, 0.2, hi ? 3200 : 2300, 6); tone(hi ? 1250 : 940, at, 0.05, 'square', 0.03); };
const drum = (n: number, at = 0) => { for (let i = 0; i < n; i++) noise(at + i * 0.06, 0.06, 0.05 + (0.13 * i) / n, 190, 1.4); };
const cheer = (at = 0, big = false) => play(big ? 'Z4_bigcheer' : 'Z3_cheer', big ? 0.4 : 0.28, at, big ? 4 : 1.6), aww = (at = 0) => play('Z6_aww', 0.3, at);
const SCALE = [392, 440, 494, 587, 659, 784, 880, 988];

export function sounds(v: View, was: View, me: string) {
  const a = v.phase, b = was.phase, moved = a.k !== b.k || ('at' in a && 'at' in b && a.at !== b.at);
  if (me) {
    if (!moved) return; const r = v.run;
    if (a.k === 'ready' && r && r.who === me) plucks([784, 988], 0.07); else if (a.k === 'ask' && v.q && v.q.who === me) { if (b.k !== 'ready') plucks([784, 988], 0.07); } else if (a.k === 'mark' && v.q && (v.q.who === me ? v.q.pick === v.q.ok : v.you && v.you.hit)) plucks([784, 1175], 0.08, 0, 0.08);
    else if (a.k === 'vote' && v.you && v.you.can.length) plucks([523, 659, 784]); else if (a.k === 'snip' && v.vote && v.vote.going === me) snip(); return;
  }
  preload(['P4_snip', 'P5_tear', 'P6_honk', 'P7_honks', 'Z3_cheer', 'Z4_bigcheer', 'Z6_aww']);
  if (!moved) { if (a.k === 'lobby' && v.players.length > was.players.length) { rustle(); pluck(659, 0.08); } if (a.k === 'vote' && v.vote && was.vote && v.vote.left < was.vote.left) rustle(); if (a.k === 'tape' && v.tape && was.tape) { const n = (x: View) => x.tape!.racers.reduce((s, r) => s + r.n, 0); if (n(v) > n(was)) { noise(0, 0.18, 0.1, 2600, 1.5); pluck(587 + n(v) * 12, 0.05, 0.08); } } return; }
  const banked = v.last.k === 'bank' && (was.last.k !== 'bank' || was.last.who !== v.last.who);
  switch (a.k) {
    case 'intro': drum(22); play('P7_honks', 0.5, 1.4); snip(2.6); snip(3.1); break;
    case 'roundintro': plucks([392, 494, 587, 784], 0.11); rustle(0.5); snip(1.1, 0.5); break;
    case 'ask': if (banked) { tone(1319, 0, 0.12, 'square', 0.05); tone(1760, 0.09, 0.3, 'square', 0.05); noise(0, 0.05, 0.25, 6000, 2); rustle(0.05); } else rustle(0, 0.07); break;
    case 'mark': { const q = v.q; if (!q) break; if (v.last.k === 'wrong' || q.pick !== q.ok) { if (v.last.n && !v.fin) rip(); else tone(220, 0, 0.3, 'sawtooth', 0.05, 160); if (v.last.pinch) { plucks([587, 740, 880, 1175], 0.07, 0.6); honk(1); } } else { const n = v.run ? v.run.chain : 4; rustle(0, 0.08); plucks([SCALE[Math.max(0, n - 1) % 8], SCALE[Math.max(0, n - 1) % 8] * 1.5], 0.06, 0, 0.15); if (v.run && !n) { plucks(SCALE, 0.06, 0.1); cheer(0.3, true); } } break; }
    case 'time': { const r = v.run; tone(196, 0, 0.7, 'square', 0.06); tone(147, 0.02, 0.8, 'square', 0.06); if (r && r.why === 'full') cheer(0.3, true); else if (r && r.banked > 14) cheer(0.7); else honk(1); break; }
    case 'vote': plucks([440, 415, 392, 370], 0.16); snip(0.8, 0.5); break;
    case 'votes': if (v.vote && v.vote.cards.length) { noise(0, 0.05, 0.3, 1500, 1); pluck(330, 0.03); } else drum(18); break;
    case 'tie': drum(14); honk(0.9); break;
    case 'snip': drum(24); snip(1.75, 1); snip(2.2, 1); aww(2.6); break;
    case 'tapeintro': plucks([392, 494, 587, 784, 988], 0.09); noise(0.6, 0.5, 0.14, 2600, 1.5); cheer(0.8); break;
    case 'tape': plucks([784, 784, 1175], 0.14); break;
    case 'tapeshow': drum(20); if (v.tape && v.tape.back.length) { plucks([523, 659, 784, 1047], 0.09, 1.3); cheer(1.4, true); } else aww(1.3); break;
    case 'finalintro': drum(30); play('P7_honks', 0.5, 1.8); snip(3.4, 1); break;
    case 'back': plucks([440, 523, 659], 0.13); break;
    case 'over': plucks([392, 494, 587, 784, 587, 784, 988, 1175], 0.11); cheer(0.2, true); play('P7_honks', 0.4, 3); break;
  }
}
/** the clock's last seconds; the TV calls this once a second */
export const ticking = (left: number) => { tick(0, left <= 3); if (left <= 5) tick(0.5, left <= 3); };
/** the scissors snapping, for the TV's own timing */
export const cut = () => snip(0, 1);

// ---------- Madam Snip's voice ----------
let voice: SpeechSynthesisVoice | null = null;
function pick() { try { const l = speechSynthesis.getVoices().filter(x => /^en/i.test(x.lang)), n = (x: SpeechSynthesisVoice) => (/natural|enhanced|premium|neural/i.test(x.name) ? 4 : 0) + (/GB/i.test(x.lang) ? 3 : 0) + (/female|sonia|libby|kate|serena|hazel|martha|susan/i.test(x.name) ? 2 : 0); voice = l.sort((a, b) => n(b) - n(a))[0] || null; } catch { voice = null; } }
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch { /* no speech here */ }
export function utter(t: string, rate = 1, pitch = 1) { if (!sound.on || !t) return; try { const u = new SpeechSynthesisUtterance(t); if (voice) u.voice = voice; u.rate = rate; u.pitch = pitch; speechSynthesis.cancel(); speechSynthesis.speak(u); hearVoice(t, rate); } catch { /* no speech here */ } }
/** the TV reads each question, and her remarks */
export function speak(v: View, was: View) {
  const a = v.phase, b = was.phase; if (!v.settings.voice || (a.k === b.k && 'at' in a && 'at' in b && a.at === b.at)) return;
  if (a.k === 'ask' && v.q) utter(v.q.t, 1.12); else if (['intro', 'time', 'tapeshow', 'finalintro', 'over', 'snip'].includes(a.k)) utter(v.line, 0.95, 0.9); else if (a.k === 'mark' && v.q && v.q.pick !== v.q.ok) utter(v.q.opts[v.q.ok], 1.05); else if (a.k === 'vote') utter('Vote for your flimsiest link.', 0.95, 0.9);
}
