// What a TV shows over a game's picture: the lobby's boxes, the Settings button in the corner, and every panel. One for a TV that runs the game,
// one for a TV that shows a game somebody runs on their phone. Every game uses these, so all of them work alike.
import { ask, bxs, corner, esc, glance, keepWake, panel, players, redraw, setup, summary, tvSetting, tvSettings, type Row, type Seats } from './panel';
import { switchPanelTv } from './handoff';
import { menuHref } from './tvlock';
import { CODE_LEN, cleanCode } from './net/relay';

// ---------- a TV that runs a game: its lobby buttons, its corner and every panel ----------
export interface TvGameUi {
  /** its folder, such as 'snakes/' */ dir: string;
  /** what one is called: game, race, show */ word: string;
  /** this is one game of a tournament, so ending it goes back there */ cup?(): boolean;
  /** somebody is playing alone */ solo?(): boolean;
  phase(): string; rows(): Row[]; seats(): Seats; code(): string; link(): string; blocked(): boolean;
  /** why it can't start yet, or '' */ why(): string;
  start: string; /** what follows a game, if not Play again */ again?: string;
  /** the class its lobby buttons are placed by */ cls: string;
  /** little room in the lobby: one Set-up button instead of a box for each choice */ compact?: boolean;
  voice?: string; phoneFx?: boolean; stat?: boolean;
  /** where the corner goes during a game */ cornerCls?: string;
  /** the game that can be carried on, in words; '' if there is none */ saved(): string;
  /** more in the set-up panel, and panels of its own */ extra?(): string; own?(panel: string): string;
  /** everything else: set:key, bot, nobot, level, start, again, end, kick, switch, menu (which ends a game that is on), watch, resume, fresh */ act(a: string, v: string): void;
}
export class TvUi {
  panel = ''; private row = ''; private kickAsk = ''; private key = '';
  constructor(public ui: HTMLElement, private g: TvGameUi) {
    ui.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (b && !b.disabled) this.press(b); });
    keepWake(ui, () => g.blocked());
  }
  draw(force = false) {
    const g = this.g, ph = g.phase(), lobby = ph === 'lobby', over = ph === 'over', live = !lobby && !over, st = g.seats(), rows = lobby ? g.rows() : [], why = lobby ? g.why() : '', p = this.panel;
    if (!live && p === 'end') this.panel = ''; if (!lobby && p && /^(setup|people)$/.test(p)) this.panel = '';
    const own = g.own && this.panel ? g.own(this.panel) : '';
    const k = JSON.stringify([ph, this.panel, this.row, this.kickAsk, g.code(), rows, st, why, own, g.saved()]); if (k === this.key && !force) return; this.key = k;
    const start = `<button class="tvbtn go start" data-a="start" ${why ? 'disabled' : ''}>${why || g.start}</button>`, n = st.bots.length;
    let h = '';
    if (over) h = `<div class="lobbyctl ${g.cls} over"><button class="tvbtn go" data-a="again">${g.again || 'Play again'}</button><button class="tvbtn" data-a="menu">${g.solo && g.solo() ? 'Pick another game' : 'Main menu'}</button></div>`;
    else if (lobby) h = `<div class="lobbyctl ${g.cls}">${g.compact ? bxs(2, [{ a: 'setup', text: 'Game set-up', small: summary(rows.slice(0, 2)) }, { a: 'people', text: 'Players', small: n ? `${n} computer${n > 1 ? 's' : ''}` : 'Add computers' }]) : glance(rows, n)}${start}</div>`;
    h += corner(g.blocked(), live ? g.cornerCls || '' : '', live, !over);
    switch (this.panel) {
      case 'resume': h = ask('resume', `A ${g.word} is still going`, g.saved() + ' Carry on?', { a: 'fresh', text: 'New ' + g.word }, { a: 'resume', text: 'Carry on', cls: 'go' }, { a: 'menu', text: 'Main menu' }); break;
      case 'switch': h += switchPanelTv(g.dir, this.row); break;
      case 'end': h += g.cup && g.cup() ? ask('end', 'End this game?', "It won't count, and the tournament goes on with another.", { a: 'panelno', text: 'Keep playing', cls: 'go' }, { a: 'end', text: 'End this game', small: 'Back to the tournament' }, { a: 'menu', text: 'End the tournament', small: 'To the main menu' }) : g.solo && g.solo() ? ask('end', `Stop this ${g.word}?`, '', { a: 'panelno', text: 'Keep playing', cls: 'go' }, { a: 'end', text: 'Start again' }, { a: 'menu', text: 'Pick another game' }) : ask('end', `End this ${g.word}?`, `It ends for everyone, and this ${g.word} can't be picked up again.`, { a: 'panelno', text: 'Keep playing', cls: 'go' }, { a: 'end', text: 'End it', small: 'Back to the lobby' }, { a: 'menu', text: 'End it', small: 'To the main menu' }); break;
      case 'setup': h += panel('setup', 'Game set-up', setup(rows, this.row) + (g.extra ? g.extra() : '')); break;
      case 'people': h += panel('people', 'Players', players(st, this.kickAsk)); break;
      case 'settings': h += tvSettings({ code: g.code(), link: g.code() ? g.link() : '', voice: g.voice, phoneFx: g.phoneFx, stat: g.stat, acts: [
        { a: 'switchask', text: 'Switch game' }, live ? { a: 'endask', text: 'End ' + g.word } : { a: 'menu', text: 'Main menu' }, ...(lobby ? [{ a: 'watch', text: "Show a phone's game" }] : [])] }); break;
      default: h += own;
    }
    redraw(this.ui, h);
  }
  private press(b: HTMLButtonElement) {
    const a = b.dataset.a || '', v = b.dataset.v || '';
    if (!tvSetting(a, v)) switch (a) {
      case 'settings': case 'people': this.panel = a; this.kickAsk = ''; break;
      case 'setup': this.panel = a; this.row = v; break;
      case 'endask': this.panel = 'end'; break;
      case 'quit': if (this.g.phase() === 'lobby') { this.g.act('menu', ''); return; } this.panel = 'end'; break;
      case 'switchask': this.panel = 'switch'; this.row = ''; break;
      case 'switchgrp': this.row = v; break;
      case 'panelno': case 'switchno': this.panel = ''; break;
      case 'kick': this.kickAsk = b.dataset.r || ''; break;
      case 'kickno': this.kickAsk = ''; break;
      case 'kickyes': this.kickAsk = ''; this.g.act('kick', b.dataset.r || ''); break;
      default: if (/^(end|resume|fresh|start)$/.test(a)) this.panel = ''; this.g.act(a, v);
    }
    this.draw(true);
  }
}

// ---------- a TV that shows a phone's game ----------
export interface WatchGame { what: string; code(): string; link(): string; blocked(): boolean; voice?: string; /** start showing this room */ show(code: string): void; /** stop */ leave(): void }
export class WatchUi {
  private open = false; private asking = false;
  constructor(public ui: HTMLElement, private g: WatchGame) {
    ui.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (b) this.press(b.dataset.a || '', b.dataset.v || ''); });
    ui.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); this.press('show', ''); } });
    keepWake(ui, () => g.blocked());
  }
  corner() {
    const g = this.g;
    redraw(this.ui, corner(g.blocked(), '', true) + (this.asking ? ask('end', `Stop showing this ${g.what}?`, `It goes on without this TV, on the phones.`, { a: 'panelno', text: 'Keep showing it', cls: 'go' }, { a: 'menu', text: 'Main menu' }) : this.open ? tvSettings({ code: g.code(), link: g.link(), voice: g.voice, acts: [{ a: 'other', text: `Another phone's ${g.what}` }, { a: 'menu', text: 'Main menu' }] }) : ''));
  }
  form(error = '') {
    this.open = this.asking = false;
    redraw(this.ui, `<div class="pnl small" data-panel="watch"><h2>Show a phone's ${this.g.what} here</h2><p>${error ? esc(error) : "Type the room code from the host's phone."}</p>
      <input id="wcode" class="faminp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${esc(this.g.code())}" placeholder="ABCD">
      ${bxs(2, [{ a: 'show', text: 'Show it', cls: 'go' }, { a: 'menu', text: 'Main menu' }])}</div>`);
  }
  private press(a: string, v: string) {
    if (tvSetting(a, v)) { this.corner(); return; }
    switch (a) {
      case 'settings': this.open = true; this.corner(); break;
      case 'quit': this.asking = true; this.corner(); break;
      case 'panelno': this.open = this.asking = false; this.corner(); break;
      case 'menu': location.href = menuHref(); break;
      case 'other': this.g.leave(); this.form(); break;
      case 'show': { const c = cleanCode((document.getElementById('wcode') as HTMLInputElement).value); if (c.length === CODE_LEN) { this.ui.innerHTML = ''; this.g.show(c); this.corner(); } break; }
    }
  }
}
