// Quitting, for every game. On a phone and on the TV alike there is a Quit button beside Settings, and it always asks first.
//   One player can leave on their own: the others play on, and the front page of their phone offers the way back.
//   Anyone playing can end the game for everyone: back to its lobby, or, when a TV runs it, to the main menu. The code and the players stay.
//   The phone that hosts can't leave on its own, because the game runs on it.
// The buttons are in sheet.ts (phones) and tvui.ts (TVs). This is the host's half.
import { menuHref } from './tvlock';

/** what a phone tells the host. menu: and then to the main menu, if a TV is the host */
export type QuitMsg = { t: 'leave' } | { t: 'quit'; menu?: boolean };

/** deals with it if m is one of those. who: the player this phone belongs to */
export function quitting(m: { t?: unknown; menu?: unknown }, who: { name: string } | undefined, h: {
  live(): boolean; /** a phone is the host */ headless: boolean;
  /** this player goes: out of the lobby, or away from a game that goes on */ leave(): void; act(a: 'end' | 'menu'): void;
}): boolean {
  if (m.t !== 'leave' && m.t !== 'quit') return false; if (!who) return true;
  if (m.t === 'leave') h.leave();
  else if (m.menu === true && !h.headless) h.act('menu'); // a player can't take the host's own phone to another page
  else if (h.live()) { h.act('end'); if (!h.headless) notice(`${who.name} ended the game`); }
  return true;
}

/** the host goes to the main menu, or to a page of it. Phones still in the room hear of it, and can wait there for the next game */
export function goToMenu(send: (m: any) => void, headless: boolean, to = '') {
  if (headless) setTimeout(() => { try { send({ t: 'menu', phone: true }); } catch { /* the link is down */ } }, 200); // after the last of the game
  setTimeout(() => { location.href = menuHref() + to; }, 400);
}

/** a line on the TV for a few seconds: why the game has suddenly gone */
function notice(text: string) {
  const el = document.createElement('div'); el.className = 'quitnote'; el.setAttribute('role', 'status'); el.textContent = text; document.body.appendChild(el); setTimeout(() => el.remove(), 7000);
}
