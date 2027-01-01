// Settings, the set-up and the players on a phone. Each takes the whole page until Done, and is opened from one button at the bottom of
// every screen, or from the boxes in the hosting phone's lobby. Every game uses this, so all of them work alike.
import { bxs, esc, glance, joinBox, pair, players, setup, type Bx, type Row, type Seats } from './panel';
import { switchCardPhone } from './handoff';
import { menuHref } from './tvlock';
import { prefs, setPref } from './soundprefs';
import type { QuitMsg } from './quit';

export interface SheetGame {
  /** its folder, such as 'snakes/' */ dir: string;
  /** what one is called: game, race, show */ word: string;
  /** where in the game we are; '' until this phone has joined */ phase(): string;
  code(): string; link(): string; render(): void;
  /** without a TV, whether this phone plays the game's sounds; beside one, its effects */
  board: { on: boolean; fx: boolean; speaker: boolean; fxOn: boolean; setSpeaker(on: boolean): void; setFx(on: boolean): void };
  /** this phone has music of its own */ tunes?: boolean;
  /** how this phone leaves, if not simply by going */ menu?(): void;
  /** say something to the host */ tell(m: QuitMsg): void;
  /** this is one game of a tournament, so ending it goes back there */ cup?(): boolean;
  /** somebody is playing alone */ solo?(): boolean;
  /** does a TV run the game, and not a phone? */ onTv(): boolean;
  /** the phone that runs the game. act: set:key, bot, nobot, level, start, again, end, menu, kick, switch */
  host: null | { rows(pre: string): Row[]; seats(): Seats; act(a: string, v: string): void; /** more in the set-up */ extra?(): string };
}
type Name = '' | 'settings' | 'setup' | 'people' | 'quit' | 'end' | 'switch';
/** the parts of an evening that matter to somebody who is quitting: the turns of a game are all one */
const part = (ph: string) => (ph === 'lobby' || ph === 'over' ? ph : 'live');
export class PhoneSheet {
  panel: Name = ''; private at = ''; private row = ''; private kickAsk = ''; private was = 0;
  constructor(private g: SheetGame) {}
  private loud() { const b = this.g.board; return prefs.on && (b.on ? b.speaker : b.fx ? b.fxOn : true); }
  private setLoud(on: boolean) { const b = this.g.board; if (on || !(b.on || b.fx)) setPref('on', on); if (b.on) b.setSpeaker(on); else if (b.fx) b.setFx(on); }

  /** the hosting phone's lobby: how to join, and what is chosen, a box each */
  hostCard() {
    const g = this.g, h = g.host!;
    return `<div class="bxcard hostcard">${joinBox(g.code(), g.link())}${glance(h.rows('h:'), h.seats().bots.length)}
      <p class="hint">You're hosting, so keep this phone on this page. No TV needed. To add one, open the game on it and choose "Show a phone's game".</p></div>`;
  }
  /** a screen with the Settings button under it, or the open panel in its place */
  page(v: { key: string; body: string }): { key: string; body: string } {
    const g = this.g, ph = g.phase(), h = g.host; if (!ph) this.panel = '';
    const quits = () => this.panel === 'quit' || this.panel === 'end';
    // the game moved on, and may be asking for something. Somebody on their way out is left to finish
    if (this.panel && this.panel !== 'quit' && (quits() ? part(ph) !== part(this.at) : ph !== this.at)) this.panel = '';
    document.body.classList.toggle('quitting', quits()); // a gamepad would cover the question
    if (!ph) return { key: v.key, body: v.body + '<p class="outfoot"><button data-a="out">Main menu</button></p>' };
    if (!this.panel) return { key: v.key + '|' + g.code() + (g.board.on ? 'b' + this.loud() : ''), body: v.body + `<p class="gearfoot"><button data-a="settings" ${g.board.on ? `data-sound="${this.loud() ? 'on' : 'off'}"` : ''}>⚙ Settings${g.code() ? ' · Room ' + esc(g.code()) : ''}${h && g.board.on && !this.loud() ? ' · 🔇 Sound off' : ''}</button><button data-a="quit">✕ Quit</button></p>` };
    const body = this.body(ph !== 'lobby' && ph !== 'over');
    return { key: ['sheet', this.panel, h ? JSON.stringify([h.rows(''), h.seats()]) : '', body].join('|'), body };
  }
  private body(live: boolean): string {
    const g = this.g, h = g.host, card = (t: string, b: string) => `<div class="bxcard" data-panel="${this.panel}"><h2>${t}</h2>${b}</div><button class="big stick" data-a="panelno">Done</button>`;
    switch (this.panel) {
      case 'setup': return card('Game set-up', setup(h!.rows('h:'), this.row) + (h!.extra ? h!.extra() : ''));
      case 'people': return card('Players', players(h!.seats(), this.kickAsk, 'h:'));
      case 'switch': return switchCardPhone(g.dir);
      case 'quit': case 'end': return this.quit(live);
    }
    const b = g.board, acts: Bx[] = [...(h ? [{ a: 'switchask', text: 'Switch game' }] : []), h && live ? { a: 'endask', text: 'End ' + g.word } : { a: 'mainmenu', text: live ? `Leave the ${g.word}` : 'Main menu' }];
    return card('Settings', joinBox(g.code(), g.link()) + bxs(2, [...pair('loud', 'Sound on', 'Sound off', this.loud()), ...(b.on || g.tunes ? pair('tunes', 'Music on', 'Music off', prefs.music) : [])])
      + `<p class="hint center">${b.on ? 'What this phone plays' : b.fx ? 'Sound effects from this phone' : 'This phone only. The TV has its own.'}</p>` + bxs(acts.length, acts));
  }
  /** the way out: for this player, or for everyone. What ends it for everyone is always the second press or later, and never where the first one was */
  private quit(live: boolean): string {
    const g = this.g, w = g.word, tv = g.onTv(), all = this.panel === 'end', stay: Bx = { a: 'panelno', text: live ? 'Keep playing' : 'Stay', cls: 'go' };
    const card = (title: string, text: string, ...l: Bx[]) => `<div class="bxcard center" data-panel="${this.panel}"><h2>${title}</h2><p>${text}</p>${bxs(1, [stay, ...l])}</div>`;
    if (g.cup && g.cup() && (g.host || all)) return card('End it for everyone?', "If you end this game it won't count, and the tournament goes on with another.",
      { a: g.host ? 'h:end' : 'quitall', text: 'End this game', small: 'Back to the tournament' }, ...(g.host ? [{ a: 'h:menu', text: 'End the tournament', small: 'To the main menu' }] : tv ? [{ a: 'quitall', v: 'menu', text: 'End the tournament', small: 'The TV goes to the main menu' }] : []));
    if (g.solo && g.solo() && (g.host || all)) return card(live ? `Stop this ${w}?` : 'Done playing?', '', ...(live ? [{ a: g.host ? 'h:end' : 'quitall', text: 'Start again' }] : []), { a: g.host ? 'h:menu' : 'quitall', v: 'menu', text: 'Pick another game' });
    if (g.host) return live ? card(`End this ${w}?`, `It runs on this phone, so it ends for everyone and can't be picked up again.`, { a: 'h:end', text: 'End it', small: 'Back to the lobby' }, { a: 'h:menu', text: 'End it', small: 'To the main menu' })
      : card('Quit?', 'This phone runs the game, so it closes for everyone.', { a: 'h:menu', text: 'Main menu' });
    if (all) return live ? card(`End it for everyone?`, `This ${w} can't be picked up again.`, { a: 'quitall', text: 'End it for everyone', small: 'Back to the lobby' }, ...(tv ? [{ a: 'quitall', v: 'menu', text: 'End it for everyone', small: 'The TV goes to the main menu' }] : []))
      : card('Close it for everyone?', 'The TV goes to the main menu, to pick another game.', { a: 'quitall', v: 'menu', text: 'Yes, main menu' });
    return card('Quit?', live ? `If you leave, the others play on. You can come back from this phone's main menu.` : 'You can come back from this phone\'s main menu.',
      { a: 'mainmenu', text: `Leave the ${w}`, small: 'Just me' }, ...(live ? [{ a: 'endask', text: `End the ${w}`, small: 'For everyone' }] : tv ? [{ a: 'endask', text: 'TV to the main menu', small: 'For everyone' }] : []));
  }
  /** this phone goes to the main menu. The others are told, and play on */
  private leave() {
    const g = this.g; if (this.gone) return; if (g.host) { g.host.act('menu', ''); return; }
    this.gone = true; g.tell({ t: 'leave' }); setTimeout(() => { this.gone = false; if (g.menu) g.menu(); else location.href = menuHref(); }, 250);
  }
  private gone = false;
  /** a press. True if it was one of these */
  press(b: HTMLElement): boolean {
    const g = this.g, a = b.dataset.a || '', v = b.dataset.v || '', h = g.host;
    const open = (p: Name) => { if (!this.panel) this.was = scrollY; this.panel = p; this.at = g.phase(); this.row = v; this.kickAsk = ''; g.render(); const r = document.querySelector('[data-first]'); if (r && !g.board.on) r.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); };
    if (a.slice(0, 2) === 'h:') { if (a === 'h:end') this.panel = ''; if (h) h.act(a.slice(2), v); g.render(); return true; }
    switch (a) {
      case 'settings': open('settings'); return true;
      case 'setup': case 'people': if (h) open(a); return true;
      case 'endask': open('end'); return true;
      case 'switchask': open('switch'); return true;
      case 'panelno': case 'switchno': this.panel = ''; g.render(); scrollTo(0, this.was); return true;
      case 'switch': if (h) h.act('switch', v); return true;
      case 'loud': this.setLoud(v === 'on'); break;
      case 'tunes': setPref('music', v === 'on'); break;
      case 'quit': open('quit'); return true;
      case 'quitall': this.panel = ''; g.tell(v ? { t: 'quit', menu: true } : { t: 'quit' }); break;
      case 'mainmenu': this.leave(); return true;
      case 'out': location.href = menuHref(); return true;
      case 'kick': this.kickAsk = b.dataset.r || ''; break;
      case 'kickno': this.kickAsk = ''; break;
      case 'kickyes': this.kickAsk = ''; if (h) h.act('kick', b.dataset.r || ''); break;
      default: return false;
    }
    g.render(); return true;
  }
}
