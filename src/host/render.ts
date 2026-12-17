// The TV picture: the night map, the sleighs, the cards and the challenges, drawn on one Canvas 2D.
// Everything is drawn on a 1920x1080 stage that is scaled to fit the screen, so it looks the same on a
// laptop, an Xbox or a projector. Art files from the asset plan replace the drawn placeholders when present.

import qrcode from 'qrcode-generator';
import { State, board, T, stormOdds, standings, teamPlayers, cityName, canStart, Phase } from '../game/engine';
import { W, H, wraps, CITY_INFO } from '../game/board';
import { TEAMS, EVENTS, GIFTS, QUESTIONS } from '../game/content';
import { setMusic, sfx, speak, MusicMode } from './audio';

declare const __ART__: string[];
const ART: string[] = typeof __ART__ !== 'undefined' ? __ART__ : [];
const images = new Map<string, HTMLImageElement>();
function art(id: string): HTMLImageElement | null {
  const f = ART.find(a => a.split('.')[0] === id); if (!f) return null;
  let im = images.get(id);
  if (!im) { im = new Image(); im.src = 'art/' + f; images.set(id, im); }
  return im.complete && im.naturalWidth ? im : null;
}

const C = { bg: '#0E1A33', panel: '#1C2A4A', gold: '#F2B441', ai: '#2FD6C3', snow: '#F4F1EA', dim: '#a9b3c9', land: '#22345c', landEdge: '#3a5288' };
const DISP = 'Fredoka, Nunito, system-ui, sans-serif';
const TEXT = 'Nunito, system-ui, sans-serif';

interface View { s: State; code: string; joinUrl: string; netError: string; online: boolean }

export class Renderer {
  ctx: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0;
  layer: HTMLCanvasElement | null = null; layerArt = false;
  snow = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.4, v: 12 + Math.random() * 30, w: Math.random() * 6.28 }));
  last = performance.now();
  qr: { text: string; canvas: HTMLCanvasElement } | null = null;
  // what we have already reacted to (sounds and speech)
  seenSay = 0; seenPhase = ''; seenLog = ''; hopSeen = -1; tickSeen = -1;
  toastText = ''; toastUntil = 0;
  speechShown: { who: string; text: string; team: number; until: number } | null = null;

  constructor(public cv: HTMLCanvasElement, public view: () => View) {
    this.ctx = cv.getContext('2d')!;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(innerWidth * dpr); this.cv.height = Math.round(innerHeight * dpr);
    this.scale = Math.min(this.cv.width / W, this.cv.height / H);
    this.ox = (this.cv.width - W * this.scale) / 2; this.oy = (this.cv.height - H * this.scale) / 2;
  }
  start() { const loop = () => { this.frame(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  toast(t: string) { this.toastText = t; this.toastUntil = performance.now() + 3000; }
  event(k: 'join' | 'start') { sfx(k === 'join' ? 'join' : 'whoosh'); }

  // ---------- the static board layer ----------
  buildLayer() {
    const boardArt = art('B1_board');
    if (this.layer && this.layerArt === !!boardArt) return;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    if (boardArt) { g.drawImage(boardArt, 0, 0, W, H); }
    else {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a1430'); sky.addColorStop(0.5, '#0E1A33'); sky.addColorStop(1, '#101f3d');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // stars
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(244,241,234,${0.15 + rnd() * 0.5})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * 1.4, 0, 7); g.fill(); }
      // ocean graticule
      g.strokeStyle = 'rgba(120,150,210,.07)'; g.lineWidth = 1;
      for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x, H); g.stroke(); }
      for (let y = 150; y < H; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      // land: soft glow, fill, rim light
      for (const pass of [0, 1, 2]) {
        for (const poly of board.continents) {
          g.beginPath();
          poly.forEach(([x, y], i) => { if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
          g.closePath();
          g.lineJoin = 'round';
          if (pass === 0) { g.shadowColor = 'rgba(242,180,65,.18)'; g.shadowBlur = 30; g.fillStyle = C.land; g.fill(); g.shadowBlur = 0; }
          else if (pass === 1) { const lg = g.createLinearGradient(0, 150, 0, H); lg.addColorStop(0, '#2c4374'); lg.addColorStop(1, '#1e2f55'); g.fillStyle = lg; g.fill(); }
          else { g.strokeStyle = 'rgba(244,241,234,.35)'; g.lineWidth = 2; g.stroke(); }
        }
      }
      // warm town lights scattered on land near cities
      for (const sp of board.spaces) if (sp.kind === 'city') for (let i = 0; i < 14; i++) {
        g.fillStyle = `rgba(242,180,65,${0.25 + rnd() * 0.5})`; g.beginPath(); g.arc(sp.x + (rnd() - 0.5) * 70, sp.y + (rnd() - 0.5) * 50, 0.8 + rnd() * 1.6, 0, 7); g.fill();
      }
    }
    // routes
    g.lineCap = 'round';
    for (const a of board.spaces) for (const b of board.adj[a.id]) {
      if (b < a.id) continue;
      const B = board.spaces[b];
      g.setLineDash([2, 12]); g.lineWidth = 5; g.strokeStyle = 'rgba(242,180,65,.75)';
      if (wraps(board, a.id, b)) {
        const [l, r] = a.x < B.x ? [a, B] : [B, a];
        g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(l.x + W, l.y); g.stroke();
        g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(r.x - W, r.y); g.stroke();
      } else { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(B.x, B.y); g.stroke(); }
    }
    g.setLineDash([]);
    // aurora shortcut links: faint teal arcs
    for (const sp of board.spaces) if (sp.kind === 'aurora' && sp.link! > sp.id) {
      const B = board.spaces[sp.link!];
      g.strokeStyle = 'rgba(47,214,195,.35)'; g.lineWidth = 3; g.setLineDash([10, 10]);
      g.beginPath();
      if (Math.abs(sp.x - B.x) > W / 2) { const [l, r] = sp.x < B.x ? [sp, B] : [B, sp]; g.moveTo(r.x, r.y); g.quadraticCurveTo((r.x + l.x + W) / 2, Math.max(r.y, l.y) + 160, l.x + W, l.y); g.moveTo(l.x, l.y); g.quadraticCurveTo((l.x + r.x - W) / 2, Math.max(r.y, l.y) + 160, r.x - W, r.y); }
      else { g.moveTo(sp.x, sp.y); g.quadraticCurveTo((sp.x + B.x) / 2, Math.max(sp.y, B.y) + 160, B.x, B.y); }
      g.stroke(); g.setLineDash([]);
    }
    for (const sp of board.spaces) drawSpace(g, sp.kind, sp.x, sp.y, sp.name);
    this.layer = c; this.layerArt = !!boardArt;
  }

  // ---------- each frame ----------
  frame() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const v = this.view(), s = v.s, g = this.ctx, wall = Date.now();
    this.react(s, wall);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = C.bg; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    this.buildLayer();
    g.drawImage(this.layer!, 0, 0);
    this.aurora(g, now);
    if (s.phase.k === 'lobby') this.lobby(g, v, now);
    else {
      this.boardLive(g, s, wall, now);
      this.teamCards(g, s, wall);
      this.overlay(g, s, wall, now);
      this.bottomBar(g, s, wall);
    }
    this.snowfall(g, dt);
    if (v.netError) pill(g, W / 2, H - 20, v.netError, '#5a1220', 22);
    if (now < this.toastUntil) pill(g, W / 2, 200, this.toastText, C.panel, 30);
    g.restore();
  }

  // sounds, music and speech when things change
  react(s: State, wall: number) {
    const ph = s.phase;
    let mode: MusicMode = 'calm';
    if (ph.k === 'lobby') mode = 'title';
    else if (ph.k === 'over') mode = 'victory';
    else if (ph.k === 'mini') mode = ph.game === 'tap' ? 'tap' : 'trivia';
    else if (ph.k === 'storm' || (ph.k === 'card' && !EVENTS.find(e => e.id === ph.card)?.good)) mode = 'tense';
    setMusic(mode);
    const key = ph.k + ('team' in ph ? ph.team : '') + (ph.k === 'storm' ? ph.pushes + String(ph.rolling) : '') + (ph.k === 'mini' ? ph.step + ph.qi : '') + (ph.k === 'dice' ? ph.dice.join() : '');
    if (key !== this.seenPhase) {
      this.seenPhase = key;
      switch (ph.k) {
        case 'dice': sfx('dice'); break;
        case 'card': sfx('card'); break;
        case 'storm': if (ph.rolling) sfx(ph.crashed ? 'crash' : 'dice'); else if (!ph.pushes) sfx('storm'); break;
        case 'over': sfx('win'); break;
        case 'miniResult': sfx('cheer'); break;
        case 'banner': if (/gift/.test(ph.text)) sfx('gift'); else if (/AI power/.test(ph.text)) sfx('ai'); break;
        case 'mini': if (ph.step === 'play') sfx('whoosh'); break;
      }
    }
    const lastLog = s.log[s.log.length - 1] || '';
    if (lastLog !== this.seenLog) { if (/delivered/.test(lastLog)) sfx('deliver'); this.seenLog = lastLog; }
    if (ph.k === 'moving') {
      const hop = Math.floor((wall - ph.start) / T.hop);
      if (hop !== this.hopSeen && hop >= 0 && hop < ph.path.length - 1) { this.hopSeen = hop; sfx('hop'); }
    } else this.hopSeen = -1;
    if ('until' in ph && (ph.k === 'mini' && ph.step !== 'reveal' || ph.k === 'question')) {
      const left = Math.ceil((ph.until - wall) / 1000);
      if (left <= 3 && left > 0 && left !== this.tickSeen) { this.tickSeen = left; sfx('tick'); }
    }
    if (s.say && s.say.at !== this.seenSay && wall - s.say.at < 4000) {
      this.seenSay = s.say.at;
      this.speechShown = { who: s.say.who, text: s.say.text, team: s.say.team, until: performance.now() + Math.max(4500, s.say.text.length * 75) };
      speak(s.say.who, s.say.text);
    }
  }

  aurora(g: CanvasRenderingContext2D, now: number) {
    const t = now / 1000;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let x = 0; x <= W; x += 40) { const y = 110 + Math.sin(x / 260 + t * 0.25 + k) * 26 + Math.sin(x / 90 + t * 0.6 + k * 2) * 8; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      for (let x = W; x >= 0; x -= 40) { const y = 40 + Math.sin(x / 300 + t * 0.2 + k) * 30; g.lineTo(x, y); }
      const lg = g.createLinearGradient(0, 30, 0, 150); lg.addColorStop(0, 'rgba(47,214,195,0)'); lg.addColorStop(1, `rgba(47,214,195,${0.05 + k * 0.02})`);
      g.fillStyle = lg; g.fill();
    }
    g.restore();
  }

  snowfall(g: CanvasRenderingContext2D, dt: number) {
    g.fillStyle = 'rgba(244,241,234,.8)';
    for (const f of this.snow) {
      f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 12 * dt;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      g.globalAlpha = 0.35 + f.r / 6; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---------- lobby: title, QR code and teams ----------
  lobby(g: CanvasRenderingContext2D, v: View, now: number) {
    const s = v.s;
    const key = art('A1_keyart');
    if (key) g.drawImage(key, 0, 0, W, H);
    g.fillStyle = key ? 'rgba(14,26,51,.55)' : 'rgba(14,26,51,.84)'; g.fillRect(0, 0, W, H);
    const logo = art('A2_logo');
    if (logo) { const h = 220, w = logo.naturalWidth / logo.naturalHeight * h; g.drawImage(logo, W / 2 - w / 2, 40, w, h); }
    else {
      g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 120px ${DISP}`;
      g.shadowColor = 'rgba(242,180,65,.5)'; g.shadowBlur = 30; g.fillText('The Long Race', W / 2, 165); g.shadowBlur = 0;
      g.fillStyle = C.snow; g.font = `600 34px ${TEXT}`; g.fillText('Christmas Eve · a race around the world', W / 2, 220);
    }
    // QR panel
    const px = 150, py = 290, pw = 560, ph = 640;
    roundRect(g, px, py, pw, ph, 36); g.fillStyle = 'rgba(28,42,74,.95)'; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `600 36px ${DISP}`; g.fillText('Join on your phone', px + pw / 2, py + 62);
    if (v.joinUrl) {
      const qr = this.qrFor(v.joinUrl);
      const size = 380; g.imageSmoothingEnabled = false;
      roundRect(g, px + pw / 2 - size / 2 - 18, py + 90, size + 36, size + 36, 20); g.fillStyle = '#fff'; g.fill();
      g.drawImage(qr, px + pw / 2 - size / 2, py + 108, size, size); g.imageSmoothingEnabled = true;
      g.fillStyle = C.dim; g.font = `600 24px ${TEXT}`; g.fillText('Scan with the camera, or open this and tap the code:', px + pw / 2, py + 545);
      g.fillStyle = C.snow; g.font = `600 22px ${TEXT}`; g.fillText(shortUrl(v.joinUrl), px + pw / 2, py + 578);
      g.fillStyle = C.gold; g.font = `700 44px ${DISP}`; g.fillText('code ' + v.code, px + pw / 2, py + 625);
    } else {
      g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText(v.netError ? 'Phones cannot join yet' : 'Opening a room…', px + pw / 2, py + 300);
    }
    // teams
    const tx = 790, ty = 290, tw = 470, th = 300;
    s.teams.forEach((t, i) => {
      const x = tx + (i % 2) * (tw + 30), y = ty + Math.floor(i / 2) * (th + 40);
      const ps = teamPlayers(s, t.id);
      roundRect(g, x, y, tw, th, 30); g.fillStyle = ps.length || t.bot ? t.color : 'rgba(28,42,74,.9)'; g.fill();
      g.strokeStyle = t.color; g.lineWidth = 4; g.stroke();
      drawSleigh(g, x + tw - 90, y + 70, ps.length || t.bot ? '#fff' : t.color, 1.8, 1, now, ps.length || t.bot ? t.color : C.gold);
      g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 46px ${DISP}`; g.fillText(t.name, x + 28, y + 62);
      g.font = `600 24px ${TEXT}`; g.fillStyle = 'rgba(244,241,234,.85)'; g.fillText('AI companion: ' + t.companion, x + 28, y + 98);
      g.font = `600 30px ${TEXT}`; g.fillStyle = C.snow;
      const names = ps.map(p => p.name + (p.online ? '' : ' (away)'));
      if (t.bot && !ps.length) names.push('Computer');
      if (!names.length) { g.fillStyle = 'rgba(244,241,234,.45)'; g.fillText('Pick this team on your phone', x + 28, y + 160); }
      names.slice(0, 5).forEach((n, k) => g.fillText(n, x + 28 + (k % 2) * 210, y + 150 + Math.floor(k / 2) * 42));
      if (names.length > 5) g.fillText(`+${names.length - 5} more`, x + 238, y + 234);
    });
    const waiting = Object.values(s.players).filter(p => p.team < 0 && p.online);
    g.textAlign = 'center'; g.font = `600 26px ${TEXT}`; g.fillStyle = C.dim;
    const why = canStart(s);
    g.fillText(waiting.length ? `Picking a team: ${waiting.map(p => p.name).join(', ')}` : why ? why : 'Ready! Press Start on the TV or on any phone.', W / 2, 268);
  }
  qrFor(text: string) {
    if (this.qr && this.qr.text === text) return this.qr.canvas;
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), c = document.createElement('canvas'); c.width = c.height = n + 2;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, n + 2, n + 2); x.fillStyle = '#0E1A33';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(k + 1, r + 1, 1, 1);
    this.qr = { text, canvas: c };
    return c;
  }

  // ---------- the live board ----------
  shipPos(s: State, team: number, wall: number): [number, number, number] {
    const t = s.teams[team];
    const m = s.phase.k === 'moving' && s.phase.team === team ? s.phase : (s.moved && s.moved.team === team && wall < s.moved.until ? s.moved : null);
    let at = board.spaces[t.pos];
    if (m) {
      const f = Math.max(0, (wall - m.start) / T.hop);
      const i = Math.min(m.path.length - 1, Math.floor(f)), k = Math.min(1, f - i);
      const a = board.spaces[m.path[i]], b = board.spaces[m.path[Math.min(m.path.length - 1, i + 1)]];
      let bx = b.x; if (Math.abs(b.x - a.x) > W / 2) bx += a.x > b.x ? W : -W;
      const e = k * k * (3 - 2 * k);
      let x = a.x + (bx - a.x) * e; x = ((x % W) + W) % W;
      const y = a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 26;
      return [x, y, bx >= a.x ? 1 : -1];
    }
    // share a space: fan the sleighs out
    const same = s.order.filter(id => s.teams[id].pos === t.pos);
    const idx = same.indexOf(team), n = same.length;
    const ang = n > 1 ? (idx / n) * Math.PI * 2 - Math.PI / 2 : 0, rad = n > 1 ? 26 : 0;
    return [at.x + Math.cos(ang) * rad, at.y + Math.sin(ang) * rad - 8, 1];
  }

  boardLive(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    // delivered presents: a ribbon of the team colour around the city
    for (const id of s.order) {
      const t = s.teams[id];
      t.delivered.forEach(c => {
        const sp = board.spaces[board.cities[c]], k = s.order.indexOf(id);
        g.strokeStyle = t.color; g.lineWidth = 5; g.beginPath(); g.arc(sp.x, sp.y, 30 + k * 6, 0, 7); g.stroke();
      });
    }
    // route choice: show the ways on the board
    const ph = s.phase;
    if (ph.k === 'choose') {
      const t = s.teams[ph.team];
      ph.options.forEach((o, i) => {
        const sp = board.spaces[o.to], pulse = 0.5 + 0.5 * Math.sin(now / 200);
        g.fillStyle = o.advised ? `rgba(47,214,195,${0.35 + pulse * 0.4})` : `rgba(242,180,65,${0.3 + pulse * 0.3})`;
        g.beginPath(); g.arc(sp.x, sp.y, 30, 0, 7); g.fill();
        pill(g, sp.x, sp.y - 50, `${'ABC'[i] || i + 1}: ${o.label}`, o.advised ? '#0d3b3d' : t.color, 24, o.advised ? C.ai : undefined);
      });
    }
    // sleighs, the moving one last (on top)
    const order = s.order.slice().sort((a, b) => ('team' in ph && ph.team === a ? 1 : 0) - ('team' in ph && ph.team === b ? 1 : 0));
    for (const id of order) {
      const t = s.teams[id];
      const [x, y, dir] = this.shipPos(s, id, wall);
      const active = 'team' in ph && ph.team === id;
      if (active) { g.fillStyle = 'rgba(242,180,65,.25)'; g.beginPath(); g.arc(x, y + 4, 40 + Math.sin(now / 250) * 4, 0, 7); g.fill(); }
      drawSleigh(g, x, y + Math.sin(now / 400 + id) * 3, t.color, active ? 1.6 : 1.25, dir, now, C.gold);
    }
  }

  teamCards(g: CanvasRenderingContext2D, s: State, wall: number) {
    const ph = s.phase;
    const xs = [20, 400, 1140, 1520], w = 360, h = 122, y = 10;
    const rank = standings(s);
    s.order.forEach((id, k) => {
      const t = s.teams[id], x = xs[k];
      const active = 'team' in ph && ph.team === id;
      roundRect(g, x, y, w, h, 20); g.fillStyle = 'rgba(14,26,51,.88)'; g.fill();
      g.lineWidth = active ? 5 : 2; g.strokeStyle = active ? C.gold : t.color; g.stroke();
      roundRect(g, x, y, 14, h, 7); g.fillStyle = t.color; g.fill();
      g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 30px ${DISP}`; g.fillText(t.name, x + 28, y + 38);
      g.font = `600 18px ${TEXT}`; g.fillStyle = C.ai; g.fillText(t.companion, x + 28 + g.measureText(t.name).width * 1.55 + 14, y + 36);
      g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `700 22px ${DISP}`; g.fillText(['1st', '2nd', '3rd', '4th'][rank.indexOf(id)] || '', x + w - 14, y + 36);
      // presents: delivered show their city, the rest stay secret
      t.dests.forEach((_, i) => {
        const bx = x + 28 + i * 82, by = y + 52, done = i < t.delivered.length;
        roundRect(g, bx, by, 74, 28, 8); g.fillStyle = done ? C.gold : 'rgba(244,241,234,.08)'; g.fill();
        g.textAlign = 'center'; g.font = `800 15px ${TEXT}`; g.fillStyle = done ? '#2a1a00' : C.dim;
        g.fillText(done ? cityName(t.delivered[i]).split(' ')[0].slice(0, 8) : '🎁 ?', bx + 37, by + 20);
      });
      // AI: charges and reliance
      for (let i = 0; i < 5; i++) { const cx = x + 36 + i * 22, cy = y + 100; g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillStyle = i < t.charges ? C.ai : 'transparent'; g.strokeStyle = C.ai; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
      roundRect(g, x + 150, y + 94, 120, 12, 6); g.fillStyle = 'rgba(244,241,234,.1)'; g.fill();
      roundRect(g, x + 150, y + 94, 120 * t.reliance / 100, 12, 6); g.fillStyle = t.reliance > 60 ? '#a78bfa' : C.ai; g.fill();
      // status
      const st = [t.gifts.length ? '🎁' + t.gifts.length : '', t.skip ? '❄️' : '', t.frozen ? '🧊' : '', t.fog ? '🌫️' : '', t.cap ? '🦌' : '', t.offline ? '📴' : '', t.shield ? '🛡️' : ''].filter(Boolean).join(' ');
      g.textAlign = 'right'; g.font = `600 20px ${TEXT}`; g.fillStyle = C.snow; g.fillText(st, x + w - 12, y + 108);
      const online = teamPlayers(s, id).some(p => p.online);
      if (!online && !t.bot) { g.fillStyle = '#ff9aa8'; g.font = `700 16px ${TEXT}`; g.textAlign = 'right'; g.fillText('no phone', x + w - 14, y + 64); }
    });
  }

  bottomBar(g: CanvasRenderingContext2D, s: State, wall: number) {
    const ph = s.phase;
    let prompt = '', color = C.panel;
    if ('team' in ph) {
      const t = s.teams[ph.team]; color = t.color;
      switch (ph.k) {
        case 'roll': prompt = `${t.name}: tap ROLL on your phone`; break;
        case 'dice': prompt = wall < ph.until ? `${t.name} are rolling…` : ph.canPower ? `${t.name} rolled ${ph.total}. Use ${t.companion}'s power?` : `${t.name} rolled ${ph.total}`; break;
        case 'choose': prompt = `${t.name}: which way? Pick on your phone`; break;
        case 'moving': prompt = `${t.name} are flying`; break;
        case 'storm': prompt = `${t.name}: push through the storm, or land?`; break;
        case 'question': prompt = `${t.name}: answer on your phone`; break;
        case 'card': prompt = `${t.name} drew a card`; break;
      }
      if ('until' in ph && (ph.k === 'roll' || ph.k === 'choose' || ph.k === 'storm' && !ph.rolling)) {
        const len = ph.k === 'roll' ? T.roll : ph.k === 'choose' ? T.choose : T.storm, f = Math.max(0, (ph.until - wall) / len);
        roundRect(g, 30, 1062, 700 * f, 6, 3); g.fillStyle = C.gold; g.fill();
      }
    } else if (ph.k === 'banner') prompt = ph.text;
    else if (ph.k === 'intro') prompt = 'Your secret destinations are on your phones. Deliver them all, then fly home!';
    if (prompt) { roundRect(g, 20, 990, 0, 0, 0); pill(g, 30, 1025, prompt, color, 30, undefined, 'left'); }
    // speech
    const sp = this.speechShown;
    if (sp && performance.now() < sp.until) {
      const x = 1000, y = 960, w = 900, h = 104;
      roundRect(g, x, y, w, h, 24); g.fillStyle = 'rgba(8,30,36,.92)'; g.fill(); g.strokeStyle = C.ai; g.lineWidth = 3; g.stroke();
      drawPortrait(g, sp.who, x + 56, y + h / 2, 40, performance.now());
      g.textAlign = 'left'; g.fillStyle = C.ai; g.font = `700 22px ${DISP}`;
      g.fillText(sp.who + (sp.team >= 0 ? ` · ${s.teams[sp.team].name}` : ''), x + 112, y + 32);
      g.fillStyle = C.snow; g.font = `600 24px ${TEXT}`;
      wrap(g, sp.text, x + 112, y + 62, w - 130, 28, 2);
    }
  }

  // ---------- centre overlays ----------
  overlay(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    const ph = s.phase;
    switch (ph.k) {
      case 'intro': {
        panel(g, 460, 320, 1000, 380);
        center(g, 'The race begins!', 420, 64, C.gold, DISP);
        center(g, 'Check your phone for your secret destinations.', 500, 32);
        center(g, 'Fly through all of them, then home to the North Pole.', 548, 32);
        center(g, 'First team home wins.', 610, 32, C.gold);
        break;
      }
      case 'dice': {
        const t = s.teams[ph.team];
        panel(g, 760, 380, 400, 300, t.color);
        const spinning = wall < ph.until;
        ph.dice.forEach((d, i) => {
          const face = spinning ? 1 + Math.floor((now / 70 + i * 3) % 6) : d;
          drawDie(g, 960 + (i - (ph.dice.length - 1) / 2) * 140, 500, 110, face, spinning ? Math.sin(now / 60 + i) * 0.4 : 0);
        });
        if (!spinning) { center(g, `Move ${ph.total}`, 620, 46, C.gold, DISP); if (ph.note) center(g, ph.note, 660, 22, C.dim); }
        break;
      }
      case 'card': {
        const card = EVENTS.find(e => e.id === ph.card)!, t = s.teams[ph.team];
        const fx = 710, fy = 250, fw = 500, fh = 620;
        const frame = art(card.good ? 'K1_event' : 'K1_event');
        roundRect(g, fx, fy, fw, fh, 30); g.fillStyle = card.good ? '#1d3a2a' : '#3a1a24'; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 6; g.stroke();
        if (frame) g.drawImage(frame, fx, fy, fw, fh);
        const pic = art('K2_' + card.id);
        if (pic) g.drawImage(pic, fx + 50, fy + 120, fw - 100, fw - 100);
        else { g.font = `120px ${TEXT}`; g.textAlign = 'center'; g.fillText(CARD_ICON[card.id] || '✨', 960, fy + 330); }
        center(g, card.title, fy + 80, 50, C.gold, DISP);
        g.fillStyle = C.snow; g.font = `600 28px ${TEXT}`; g.textAlign = 'center'; wrap(g, card.text, 960, fy + 490, fw - 70, 36, 3, 'center');
        if (ph.blocked) { center(g, 'Blocked by the Snow Shield!', fy + fh + 50, 36, C.ai, DISP); }
        else center(g, t.name, fy + fh + 50, 30, t.color, DISP);
        break;
      }
      case 'storm': {
        const t = s.teams[ph.team];
        panel(g, 560, 300, 800, 460, '#6a7da8');
        center(g, '⛈️ Storm!', 370, 60, C.snow, DISP);
        center(g, `${t.name} can push through for extra spaces, or land safely.`, 420, 26, C.dim);
        if (ph.rolling) { const face = wall < ph.until - 500 ? 1 + Math.floor((now / 70) % 6) : ph.die; drawDie(g, 960, 520, 100, face, 0); }
        if (ph.crashed && wall > ph.until - 500) center(g, 'Crash! Blown back 2 spaces', 650, 44, '#ff8a9a', DISP);
        else {
          center(g, `Extra spaces so far: ${ph.banked}`, 640, 40, C.gold, DISP);
          const p = stormOdds(ph.pushes);
          center(g, `MERIDIAN: P(clear sky on the next push) = ${p.toFixed(2)}`, 700, 28, C.ai);
        }
        break;
      }
      case 'question': {
        const q = QUESTIONS[ph.q], t = s.teams[ph.team];
        panel(g, 360, 300, 1200, 520, t.color);
        center(g, `${t.name}: answer right for +2`, 360, 28, C.dim);
        g.fillStyle = C.snow; g.font = `700 46px ${DISP}`; g.textAlign = 'center'; wrap(g, q.q, 960, 430, 1100, 54, 2, 'center');
        q.a.forEach((a, i) => {
          const x = 420 + (i % 2) * 550, y = 530 + Math.floor(i / 2) * 120;
          const reveal = ph.answer >= 0;
          roundRect(g, x, y, 520, 100, 20);
          g.fillStyle = reveal && i === q.ok ? '#1f5a2a' : reveal && i === ph.answer ? '#5a1220' : 'rgba(244,241,234,.08)'; g.fill();
          g.fillStyle = C.snow; g.font = `600 36px ${TEXT}`; g.textAlign = 'center'; g.fillText(a, x + 260, y + 62);
        });
        if (ph.answer < 0) center(g, `${Math.max(0, Math.ceil((ph.until - wall) / 1000))}`, 800, 30, C.gold, DISP);
        break;
      }
      case 'mini': this.mini(g, s, ph, wall, now); break;
      case 'miniResult': {
        panel(g, 460, 260, 1000, 560);
        center(g, ph.game === 'tap' ? 'Tap Race results' : 'Christmas Quiz results', 340, 52, C.gold, DISP);
        const rows = s.order.slice().sort((a, b) => ph.scores[b] - ph.scores[a]);
        rows.forEach((id, i) => {
          const t = s.teams[id], y = 420 + i * 82;
          roundRect(g, 540, y, 840, 66, 18); g.fillStyle = id === ph.winner ? t.color : 'rgba(244,241,234,.08)'; g.fill();
          g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 34px ${DISP}`; g.fillText(t.name, 570, y + 45);
          g.textAlign = 'right'; g.fillText(ph.game === 'tap' ? `${ph.scores[id]} taps each` : `${ph.scores[id]} points each`, 1350, y + 45);
        });
        center(g, ph.winner >= 0 ? `${s.teams[ph.winner].name} win a gift card!` : 'A tie! No prize this time.', 780, 34, C.snow);
        break;
      }
      case 'over': {
        const t = s.teams[ph.winner];
        g.fillStyle = 'rgba(14,26,51,.7)'; g.fillRect(0, 0, W, H);
        const glow = g.createRadialGradient(960, 480, 40, 960, 480, 600); glow.addColorStop(0, t.color + 'aa'); glow.addColorStop(1, 'transparent');
        g.fillStyle = glow; g.fillRect(0, 0, W, H);
        drawSleigh(g, 960, 420 + Math.sin(now / 300) * 10, t.color, 5, 1, now, C.gold);
        center(g, `${t.name} win The Long Race!`, 640, 80, C.gold, DISP);
        center(g, `${t.companion} flew them home to the North Pole.`, 710, 34);
        const rows = standings(s).filter(id => id !== t.id);
        rows.forEach((id, i) => center(g, `${i + 2}. ${s.teams[id].name}: ${s.teams[id].delivered.length} of ${s.teams[id].dests.length} presents`, 780 + i * 44, 30, C.dim));
        center(g, 'Press “New game” in the corner to race again', 1000, 24, C.dim);
        break;
      }
    }
  }

  mini(g: CanvasRenderingContext2D, s: State, ph: Extract<Phase, { k: 'mini' }>, wall: number, now: number) {
    const bgArt = art(ph.game === 'tap' ? 'G2_tapbg' : 'G1_triviabg');
    g.fillStyle = 'rgba(10,18,38,.88)'; g.fillRect(0, 0, W, H);
    if (bgArt) { g.globalAlpha = 0.5; g.drawImage(bgArt, 0, 0, W, H); g.globalAlpha = 1; }
    const left = Math.max(0, Math.ceil((ph.until - wall) / 1000));
    const playing = s.order.filter(id => teamPlayers(s, id).length || s.teams[id].bot);
    if (ph.step === 'intro') {
      center(g, ph.game === 'tap' ? 'Tap Race!' : 'Christmas Quiz!', 360, 110, C.gold, DISP);
      center(g, ph.game === 'tap' ? 'Everybody: tap the big button on your phone as fast as you can.' : 'Everybody answers on their own phone. Quick answers score more.', 470, 36);
      center(g, 'Your team’s score is the average of its players, so small teams can win.', 530, 28, C.dim);
      center(g, String(left), 700, 140, C.snow, DISP);
      return;
    }
    if (ph.game === 'tap') {
      center(g, 'TAP TAP TAP!', 150, 80, C.gold, DISP);
      center(g, String(left), 240, 60, C.snow, DISP);
      playing.forEach((id, i) => {
        const t = s.teams[id], ps = teamPlayers(s, id);
        const avg = ps.length ? ps.reduce((a, p) => a + (ph.taps[p.rid] || 0), 0) / ps.length : (t.bot ? Math.min(60, (wall - ph.start) / 150) : 0);
        const y = 330 + i * 170, x0 = 160, x1 = 1700;
        g.strokeStyle = 'rgba(244,241,234,.2)'; g.setLineDash([6, 14]); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y + 40); g.lineTo(x1, y + 40); g.stroke(); g.setLineDash([]);
        g.fillStyle = C.gold; g.fillRect(x1 + 30, y - 10, 8, 100);
        const x = x0 + Math.min(1, avg / 70) * (x1 - x0);
        drawSleigh(g, x, y + 20, t.color, 2.4, 1, now, C.gold);
        g.textAlign = 'left'; g.fillStyle = t.color; g.font = `700 32px ${DISP}`; g.fillText(t.name, x0, y - 22);
        g.fillStyle = C.snow; g.font = `600 26px ${TEXT}`; g.fillText(Math.round(avg) + ' taps', x0 + 220, y - 22);
      });
      return;
    }
    // quiz
    const q = QUESTIONS[ph.q[ph.qi]];
    center(g, `Question ${ph.qi + 1} of ${ph.q.length}`, 160, 30, C.dim);
    g.fillStyle = C.snow; g.font = `700 60px ${DISP}`; g.textAlign = 'center'; wrap(g, q.q, 960, 260, 1500, 70, 2, 'center');
    q.a.forEach((a, i) => {
      const x = 260 + (i % 2) * 720, y = 420 + Math.floor(i / 2) * 170;
      roundRect(g, x, y, 680, 140, 28);
      g.fillStyle = ph.step === 'reveal' ? (i === q.ok ? '#1f5a2a' : 'rgba(244,241,234,.05)') : ['#7a1020', '#1d5a27', '#8a4a0c', '#4a2a80'][i]; g.fill();
      g.fillStyle = C.snow; g.font = `700 48px ${TEXT}`; g.fillText(a, x + 340, y + 88);
    });
    const total = Object.values(s.players).filter(p => p.team >= 0 && p.online).length;
    if (ph.step === 'play') { center(g, `${Object.keys(ph.answers).length} of ${total} answered · ${left}`, 820, 34, C.gold, DISP); }
    else center(g, 'Answer: ' + q.a[q.ok], 820, 40, '#7ee08a', DISP);
  }
}

// ---------- drawing helpers ----------
// where each city's name sits, so it does not cover a space next to it
const LABEL_AT: Record<string, [number, number, string]> = {
  Reykjavik: [-28, -6, 'right'], London: [-30, -4, 'right'], Paris: [-28, 30, 'right'], Mumbai: [28, 34, 'left'],
  'Mexico City': [-10, 72, 'center'], Cairo: [-28, 8, 'right'], Tokyo: [28, 8, 'left'], Sydney: [-30, 8, 'right'],
  'New York': [0, 50, 'center'], Beijing: [0, 50, 'center'], Nairobi: [28, 8, 'left'], 'Rio de Janeiro': [0, 50, 'center'],
};
const CARD_ICON: Record<string, string> = { tailwind: '🌬️', jetstream: '💨', starnav: '⭐', cocoa: '☕', aurora: '🎁', swap: '🔄', snowman: '⛄', blizzard: '❄️', reindeer: '🦌', fog: '🌫️', hiccup: '💨', lostpresent: '📦', solarflare: '☀️', blackout: '🌑', frozen: '🧊' };

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, edge = C.gold) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40;
  roundRect(g, x, y, w, h, 34); g.fillStyle = 'rgba(20,32,62,.95)'; g.fill(); g.restore();
  roundRect(g, x, y, w, h, 34); g.strokeStyle = edge; g.lineWidth = 4; g.stroke();
}
function center(g: CanvasRenderingContext2D, text: string, y: number, size: number, color = C.snow, font = TEXT) {
  g.textAlign = 'center'; g.fillStyle = color; g.font = `${font === DISP ? 700 : 600} ${size}px ${font}`; g.fillText(text, W / 2, y);
}
function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, size: number, edge?: string, align: 'center' | 'left' = 'center') {
  g.font = `700 ${size}px ${DISP}`;
  const w = g.measureText(text).width + size * 1.4, h = size * 1.7;
  const left = align === 'center' ? x - w / 2 : x;
  roundRect(g, left, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = C.snow; g.textAlign = 'center'; g.fillText(text, left + w / 2, y + size * 0.36);
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number, align: CanvasTextAlign = 'left') {
  g.textAlign = align;
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); n++; line = w; if (n >= maxLines) return; }
    else line = t;
  }
  if (line && n < maxLines) g.fillText(line, x, y + n * lh);
}
function shortUrl(u: string) { return u.replace(/^https?:\/\//, '').replace(/\?.*$/, '').replace(/index\.html$/, ''); }

function drawDie(g: CanvasRenderingContext2D, x: number, y: number, size: number, face: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  roundRect(g, -size / 2, -size / 2, size, size, size * 0.18); g.fillStyle = C.snow; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke();
  const p = size * 0.26, pts: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  g.fillStyle = face === 1 ? '#D7263D' : '#0E1A33';
  for (const [a, b] of pts[face] || []) { g.beginPath(); g.arc(a * p, b * p, size * 0.09, 0, 7); g.fill(); }
  g.restore();
}

// A brass-and-enamel sky-sleigh: half sleigh, half rocket. Placeholder until the S1 sprites arrive.
export function drawSleigh(g: CanvasRenderingContext2D, x: number, y: number, color: string, s: number, dir: number, now: number, trim: string) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  // engine glow
  const fl = 6 + Math.sin(now / 50) * 2;
  const grad = g.createRadialGradient(-24, 0, 1, -24, 0, 14 + fl); grad.addColorStop(0, 'rgba(255,230,150,.95)'); grad.addColorStop(0.5, 'rgba(242,180,65,.6)'); grad.addColorStop(1, 'rgba(242,180,65,0)');
  g.fillStyle = grad; g.beginPath(); g.ellipse(-28 - fl / 2, 0, 10 + fl, 6, 0, 0, 7); g.fill();
  // runner
  g.strokeStyle = trim; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-20, 13); g.lineTo(16, 13); g.quadraticCurveTo(27, 13, 25, 3); g.stroke();
  g.beginPath(); g.moveTo(-11, 13); g.lineTo(-9, 7); g.moveTo(8, 13); g.lineTo(8, 7); g.stroke();
  // body
  g.fillStyle = color; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-23, -5); g.quadraticCurveTo(-25, 7, -15, 8); g.lineTo(15, 8); g.quadraticCurveTo(23, 7, 22, -6); g.quadraticCurveTo(15, -2, 6, -4); g.lineTo(-8, -4); g.quadraticCurveTo(-15, -15, -23, -5); g.closePath(); g.fill(); g.stroke();
  // brass trim and window
  g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, 2); g.lineTo(18, 2); g.stroke();
  g.fillStyle = '#ffe6a6'; g.beginPath(); g.arc(-2, -1, 3, 0, 7); g.fill();
  // little nose cone
  g.fillStyle = trim; g.beginPath(); g.moveTo(22, -6); g.lineTo(29, -9); g.lineTo(23, -2); g.closePath(); g.fill();
  g.restore();
}

function drawSpace(g: CanvasRenderingContext2D, kind: string, x: number, y: number, name?: string) {
  const icon = art('B2_' + ({ present: 'present', event: 'event', storm: 'storm', aurora: 'shortcut', question: 'question', ai: 'ai' } as Record<string, string>)[kind]);
  if (kind === 'pole') {
    g.save(); g.translate(x, y); g.fillStyle = C.gold; g.shadowColor = C.gold; g.shadowBlur = 25;
    g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 34, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 22px ${DISP}`; g.fillText('North Pole', x, y + 58); return;
  }
  if (kind === 'city') {
    g.save(); g.shadowColor = 'rgba(242,180,65,.8)'; g.shadowBlur = 22;
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.restore();
    g.strokeStyle = C.gold; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke();
    // tiny houses
    g.fillStyle = '#7a4a10'; g.fillRect(x - 8, y - 2, 6, 7); g.fillRect(x + 2, y - 4, 6, 9);
    g.font = `700 22px ${DISP}`;
    const [dx, dy, al] = LABEL_AT[name || ''] || [0, 46, 'center'];
    g.textAlign = al as CanvasTextAlign;
    g.lineWidth = 5; g.strokeStyle = 'rgba(14,26,51,.9)'; g.strokeText(name || '', x + dx, y + dy); g.fillStyle = C.snow; g.fillText(name || '', x + dx, y + dy);
    return;
  }
  const col: Record<string, string> = { plain: '#4a5f8e', present: '#b5303f', event: '#6b4fb3', storm: '#56688f', aurora: '#127d74', question: '#2f6ab3', ai: '#0d3b3d' };
  const r = kind === 'plain' ? 9 : 17;
  g.fillStyle = col[kind] || '#4a5f8e'; g.strokeStyle = kind === 'ai' || kind === 'aurora' ? C.ai : 'rgba(244,241,234,.7)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  if (icon) { g.drawImage(icon, x - 15, y - 15, 30, 30); return; }
  g.save(); g.translate(x, y); g.strokeStyle = C.snow; g.fillStyle = C.snow; g.lineWidth = 2;
  switch (kind) {
    case 'present': g.fillStyle = '#fff3'; g.fillRect(-8, -6, 16, 13); g.strokeRect(-8, -6, 16, 13); g.strokeStyle = C.gold; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 7); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); g.beginPath(); g.arc(-3, -8, 3, 0, 7); g.arc(3, -8, 3, 0, 7); g.stroke(); break;
    case 'event': roundRect(g, -6, -9, 12, 18, 2); g.stroke(); g.fillStyle = C.gold; g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 2 : 5, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); break;
    case 'storm': g.beginPath(); g.arc(-4, -2, 5, 0, 7); g.arc(3, -4, 6, 0, 7); g.arc(6, 1, 4, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.moveTo(0, 2); g.lineTo(-3, 9); g.lineTo(1, 8); g.lineTo(-1, 13); g.lineTo(4, 5); g.lineTo(1, 6); g.closePath(); g.fill(); break;
    case 'aurora': g.strokeStyle = '#9ff8ec'; g.lineWidth = 3; g.beginPath(); g.arc(0, 4, 8, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(8, 4); g.lineTo(4, 0); g.moveTo(8, 4); g.lineTo(11, -1); g.stroke(); break;
    case 'question': g.font = `700 22px ${DISP}`; g.textAlign = 'center'; g.fillText('?', 0, 8); break;
    case 'ai': g.strokeStyle = C.ai; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); } g.closePath(); g.stroke(); g.fillStyle = C.ai; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); break;
  }
  g.restore();
}

// AI hologram portraits: art when present (C1/C2), else a drawn teal glyph per character.
function drawPortrait(g: CanvasRenderingContext2D, who: string, x: number, y: number, r: number, now: number) {
  const id = who === 'MERIDIAN' ? 'C1_meridian' : 'C2_' + who.toLowerCase();
  const im = art(id);
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#062a2a'; g.fill(); g.clip();
  if (im) g.drawImage(im, x - r, y - r, r * 2, r * 2);
  else {
    g.strokeStyle = C.ai; g.fillStyle = C.ai; g.lineWidth = 3; g.shadowColor = C.ai; g.shadowBlur = 14;
    const t = now / 600;
    switch (who) {
      case 'MERIDIAN': g.beginPath(); g.ellipse(x, y, r * 0.75, r * 0.3, Math.sin(t) * 0.3, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.35, 0, 7); g.stroke(); break;
      case 'SPRIG': g.beginPath(); g.arc(x, y + 4, r * 0.45, 0, 7); g.stroke(); g.beginPath(); g.arc(x - 6, y, 3, 0, 7); g.arc(x + 6, y, 3, 0, 7); g.fill(); g.fillStyle = '#D7263D'; g.beginPath(); g.arc(x, y - r * 0.5, 5, 0, 7); g.fill(); break;
      case 'BEACON': g.strokeRect(x - 10, y - 4, 20, 22); g.beginPath(); g.arc(x, y - 10, 9 + Math.sin(t * 3) * 1.5, 0, 7); g.stroke(); break;
      case 'RIVET': g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.stroke(); g.strokeRect(x - 12, y - 8, 10, 7); g.strokeRect(x + 2, y - 8, 10, 7); break;
      case 'NOOK': g.beginPath(); g.ellipse(x, y + 3, r * 0.45, r * 0.55, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x - 7, y - 2, 5, 0, 7); g.arc(x + 7, y - 2, 5, 0, 7); g.stroke(); break;
    }
  }
  g.restore();
  g.strokeStyle = C.ai; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
}

export { TEAMS, GIFTS, CITY_INFO };
