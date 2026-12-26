// The Long Race on the TV: the night map, the sleighs (or planes), the team cards, the cards and challenges,
// MERIDIAN and the companions talking, and Dad's 8-bit head for the big moments. Drawn on one 1920x1080 Canvas 2D
// stage scaled to fit the screen. Adapted from the Dec 16 board game's TV (src/host/render.ts), which is left alone.

import qrcode from 'qrcode-generator';
import { animate, light, pixels, still } from '../light';
import { dropped } from '../dropped';
import { State, board, T, stormOdds, standings, playersOf, cityName, canStart, Phase, wording, remaining, captain, isActive, botName, miniScores, cur } from './engine';
import { W, H, wraps } from './map';
import { TEAMS, GIFTS, WORDS, LENGTHS, SKILLS, card as eventCard, type Theme } from './content';
import { setMusic, sfx, speak, AudioSettings, type MusicMode } from './tv-audio';
import { art } from './art';
import { lineFor, faceAt, faceLength, drawFace, faceImg, talkFor } from './dad';
import { hasAudio } from './audio';

const C = { bg: '#0E1A33', panel: '#1C2A4A', gold: '#F2B441', ai: '#2FD6C3', snow: '#F4F1EA', dim: '#a9b3c9', land: '#22345c', landEdge: '#3a5288' };
const DISP = 'Fredoka, Nunito, system-ui, sans-serif';
const TEXT = 'Nunito, system-ui, sans-serif';

export interface View { s: State; code: string; joinUrl: string; netError: string; offset?: number }

export class Renderer {
  ctx: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0;
  layer: HTMLCanvasElement | null = null; layerKey = '';
  snow = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.4, v: 12 + Math.random() * 30, w: Math.random() * 6.28 }));
  last = performance.now();
  qr: { text: string; canvas: HTMLCanvasElement } | null = null;
  seenSay = 0; seenPhase = ''; seenLog = ''; hopSeen = -1; tickSeen = -1;
  speechShown: { who: string; text: string; team: number; until: number } | null = null;

  /** on a phone with no TV (src/party/older.ts) */
  place: DOMMatrix | null = null;
  constructor(public cv: HTMLCanvasElement, public view: () => View, public quiet = false) {
    this.ctx = cv.getContext('2d')!;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    if (this.place) return;
    const dpr = pixels();
    this.cv.width = Math.round(innerWidth * dpr); this.cv.height = Math.round(innerHeight * dpr);
    this.scale = Math.min(this.cv.width / W, this.cv.height / H);
    this.ox = (this.cv.width - W * this.scale) / 2; this.oy = (this.cv.height - H * this.scale) / 2;
  }
  start() { animate(() => this.frame(), () => this.resize()); }

  // ---------- the static board layer ----------
  buildLayer(theme: Theme) {
    const mapArt = art('R1_map');
    const key = theme + (mapArt ? 'art' : '');
    if (this.layer && this.layerKey === key) return;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    if (mapArt) g.drawImage(mapArt, 0, 0, W, H);
    else {
      const sky = g.createLinearGradient(0, 0, 0, H);
      if (theme === 'xmas') { sky.addColorStop(0, '#0a1430'); sky.addColorStop(0.5, '#0E1A33'); sky.addColorStop(1, '#101f3d'); }
      else { sky.addColorStop(0, '#0b2a44'); sky.addColorStop(0.5, '#10324f'); sky.addColorStop(1, '#0d2a45'); }
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(244,241,234,${(0.15 + rnd() * 0.5) * (theme === 'xmas' ? 1 : 0.4)})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * 1.4, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(120,150,210,.07)'; g.lineWidth = 1;
      for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x, H); g.stroke(); }
      for (let y = 150; y < H; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (const pass of [0, 1, 2]) {
        for (const poly of board.continents) {
          g.beginPath();
          poly.forEach(([x, y], i) => { if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
          g.closePath(); g.lineJoin = 'round';
          if (pass === 0) { g.shadowColor = 'rgba(242,180,65,.18)'; g.shadowBlur = 30; g.fillStyle = C.land; g.fill(); g.shadowBlur = 0; }
          else if (pass === 1) { const lg = g.createLinearGradient(0, 150, 0, H); if (theme === 'xmas') { lg.addColorStop(0, '#2c4374'); lg.addColorStop(1, '#1e2f55'); } else { lg.addColorStop(0, '#2e5a4a'); lg.addColorStop(1, '#244a3e'); } g.fillStyle = lg; g.fill(); }
          else { g.strokeStyle = 'rgba(244,241,234,.35)'; g.lineWidth = 2; g.stroke(); }
        }
      }
      for (const sp of board.spaces) if (sp.kind === 'city') for (let i = 0; i < 14; i++) {
        g.fillStyle = `rgba(242,180,65,${0.25 + rnd() * 0.5})`; g.beginPath(); g.arc(sp.x + (rnd() - 0.5) * 70, sp.y + (rnd() - 0.5) * 50, 0.8 + rnd() * 1.6, 0, 7); g.fill();
      }
    }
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
    for (const sp of board.spaces) if (sp.kind === 'aurora' && sp.link! > sp.id) {
      const B = board.spaces[sp.link!];
      g.strokeStyle = 'rgba(47,214,195,.35)'; g.lineWidth = 3; g.setLineDash([10, 10]);
      g.beginPath();
      if (Math.abs(sp.x - B.x) > W / 2) { const [l, r] = sp.x < B.x ? [sp, B] : [B, sp]; g.moveTo(r.x, r.y); g.quadraticCurveTo((r.x + l.x + W) / 2, Math.max(r.y, l.y) + 160, l.x + W, l.y); g.moveTo(l.x, l.y); g.quadraticCurveTo((l.x + r.x - W) / 2, Math.max(r.y, l.y) + 160, r.x - W, r.y); }
      else { g.moveTo(sp.x, sp.y); g.quadraticCurveTo((sp.x + B.x) / 2, Math.max(sp.y, B.y) + 160, B.x, B.y); }
      g.stroke(); g.setLineDash([]);
    }
    for (const sp of board.spaces) drawSpace(g, sp.kind, sp.x, sp.y, sp.kind === 'pole' ? WORDS[theme].homeShort : sp.name);
    if (light() && theme === 'xmas') this.aurora(g, 0); // the light version's northern lights stand still
    this.layer = c; this.layerKey = key;
  }

  // ---------- each frame ----------
  frame() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const v = this.view(), s = v.s, g = this.ctx, wall = Date.now() + (v.offset || 0);
    if (this.quiet) this.said(s, wall); else this.react(s, wall);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = C.bg; g.fillRect(0, 0, this.cv.width, this.cv.height);
    if (this.place) { g.setTransform(this.place); this.scale = Math.hypot(this.place.a, this.place.b); } else g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    this.buildLayer(s.theme);
    g.drawImage(this.layer!, 0, 0);
    if (s.theme === 'xmas' && !light()) this.aurora(g, now);
    if (s.phase.k === 'lobby') this.lobby(g, v, now);
    else {
      this.boardLive(g, s, wall, now);
      this.teamCards(g, s, wall);
      this.clock(g, s, wall);
      this.overlay(g, s, wall, now);
      this.bottomBar(g, s, wall);
      this.dad(g, s, wall, now);
    }
    if (WORDS[s.theme].snowy) this.snowfall(g, dt);
    if (!v.netError) dropped(g, s.phase.k !== 'lobby' && s.phase.k !== 'over', Object.values(s.players), v.code);
    if (v.netError) pill(g, W / 2, H - 20, v.netError, '#5a1220', 22);
    g.restore();
  }

  /** sounds, music and speech when things change */
  react(s: State, wall: number) {
    const ph = s.phase;
    let mode: MusicMode = 'calm';
    if (ph.k === 'lobby') mode = 'title';
    else if (ph.k === 'over') mode = 'victory';
    else if (ph.k === 'mini') mode = ph.game === 'tap' ? 'tap' : 'trivia';
    else if (ph.k === 'storm') mode = 'tense';
    setMusic(mode);
    const key = ph.k + ('team' in ph ? ph.team : '') + (ph.k === 'storm' ? ph.pushes + String(ph.rolling) : '') + (ph.k === 'mini' ? ph.step + ph.qi : '') + (ph.k === 'dice' ? ph.dice.join() + ph.total : '') + (ph.k === 'question' ? ph.step : '');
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
        case 'question': if (ph.step === 'reveal') sfx(ph.ok ? 'gift' : 'land'); break;
      }
    }
    const lastLog = s.log[s.log.length - 1] || '';
    if (lastLog !== this.seenLog) { if (/delivered/.test(lastLog)) sfx('deliver'); this.seenLog = lastLog; }
    if (ph.k === 'moving') {
      const hop = Math.floor((wall - ph.start) / T.hop);
      if (hop !== this.hopSeen && hop >= 0 && hop < ph.path.length - 1) { this.hopSeen = hop; sfx('hop'); }
    } else this.hopSeen = -1;
    if ('until' in ph && ((ph.k === 'mini' && ph.step === 'play') || (ph.k === 'question' && ph.step === 'ask'))) {
      const left = Math.ceil((ph.until - wall) / 1000);
      if (left <= 3 && left > 0 && left !== this.tickSeen) { this.tickSeen = left; sfx('tick'); }
    }
    if (this.said(s, wall)) speak(s.say!.who, s.say!.text);
  }
  /** the newest line from the host or a companion goes up on the screen. True the first time */
  said(s: State, wall: number): boolean {
    if (!s.say || s.say.at === this.seenSay || wall - s.say.at >= 4000) return false;
    this.seenSay = s.say.at;
    this.speechShown = { who: s.say.who, text: s.say.text, team: s.say.team, until: performance.now() + Math.max(4500, s.say.text.length * 75) };
    return true;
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
    if (light()) { // less than half the flakes, filled together
      g.globalAlpha = 0.65; g.beginPath();
      for (const f of this.snow.slice(0, 60)) { f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 12 * dt; if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; } g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); }
      g.fill(); g.globalAlpha = 1; return;
    }
    for (const f of this.snow) {
      f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 12 * dt;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      g.globalAlpha = 0.35 + f.r / 6; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---------- lobby: title, QR code and the eight teams ----------
  lobby(g: CanvasRenderingContext2D, v: View, now: number) {
    const s = v.s, w = WORDS[s.theme];
    // Attila's sleigh over the world at Christmas, otherwise the map, darkened
    const pic = s.theme === 'xmas' ? art('S0_race') : null; if (pic) g.drawImage(light() ? still('lobby|' + pic.src, W, H, c => c.drawImage(pic, 0, 0, W, H)) : pic, 0, 0, W, H); g.fillStyle = pic ? 'rgba(10,18,40,.3)' : 'rgba(14,26,51,.82)'; g.fillRect(0, 0, W, H);
    const logo = art('R3_logo');
    if (logo) { const h = 200, lw = logo.naturalWidth / logo.naturalHeight * h; g.drawImage(logo, W / 2 - lw / 2, 30, lw, h); }
    else {
      g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `700 110px ${DISP}`;
      if (!light()) { g.shadowColor = 'rgba(242,180,65,.5)'; g.shadowBlur = 30; } g.fillText(w.title, W / 2, 150); g.shadowBlur = 0;
      g.fillStyle = C.snow; g.font = `600 32px ${TEXT}`; g.fillText(w.tagline + ' · teams of 1 to 4', W / 2, 200);
    }
    // QR panel
    const px = 60, py = 270, pw = 560, ph = 660;
    roundRect(g, px, py, pw, ph, 36); g.fillStyle = 'rgba(28,42,74,.95)'; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `600 36px ${DISP}`; g.fillText('Join on your phone', px + pw / 2, py + 62);
    if (v.joinUrl) {
      const qr = this.qrFor(v.joinUrl), size = 380; g.imageSmoothingEnabled = false;
      roundRect(g, px + pw / 2 - size / 2 - 18, py + 90, size + 36, size + 36, 20); g.fillStyle = '#fff'; g.fill();
      g.drawImage(qr, px + pw / 2 - size / 2, py + 108, size, size); g.imageSmoothingEnabled = true;
      g.fillStyle = C.dim; g.font = `600 23px ${TEXT}`; g.fillText('Scan with the camera, or open this and tap the code:', px + pw / 2, py + 548);
      g.fillStyle = C.snow; g.font = `700 27px ${TEXT}`; g.fillText(shortUrl(v.joinUrl), px + pw / 2, py + 582);
      g.fillStyle = C.gold; g.font = `700 50px ${DISP}`; g.fillText('code ' + v.code, px + pw / 2, py + 638);
    } else { g.fillStyle = C.dim; g.font = `600 28px ${TEXT}`; g.fillText(v.netError ? 'Phones cannot join yet' : 'Opening a room…', px + pw / 2, py + 300); }
    // the teams
    const tx = 660, ty = 270, tw = 290, th = 250, gx = 18, gy = 22;
    s.teams.forEach((t, i) => {
      const x = tx + (i % 4) * (tw + gx), y = ty + Math.floor(i / 4) * (th + gy);
      const ps = playersOf(s, t.id), on = ps.length > 0 || t.bot;
      roundRect(g, x, y, tw, th, 26); g.fillStyle = on ? t.color + 'e6' : 'rgba(28,42,74,.8)'; g.fill();
      g.strokeStyle = t.color; g.lineWidth = on ? 5 : 2; g.stroke();
      drawCraft(g, s.theme, x + tw - 50, y + th - 40, on ? '#fff' : t.color, 1.4, 1, now, on ? TEAMS[i].dark : C.gold);
      g.textAlign = 'left'; g.fillStyle = on ? '#fff' : C.snow; g.font = `700 38px ${DISP}`; g.fillText(t.name, x + 20, y + 52);
      g.font = `700 19px ${TEXT}`; g.fillStyle = on ? 'rgba(255,255,255,.85)' : C.ai; g.fillText('AI: ' + t.companion, x + 20, y + 82);
      g.font = `700 25px ${TEXT}`;
      if (t.bot) { g.fillStyle = '#fff'; g.fillText(botName(t), x + 20, y + 130); g.font = `600 24px ${TEXT}`; g.fillText(SKILLS[t.skill].name + ' at questions', x + 20, y + 162); }
      else if (ps.length) ps.forEach((p, k) => { g.fillStyle = p.online ? '#fff' : 'rgba(255,255,255,.55)'; g.fillText(trim(g, p.name + (p.online ? '' : ' (away)'), tw - 40), x + 20, y + 126 + k * 32); });
      else { g.fillStyle = 'rgba(244,241,234,.65)'; g.font = `600 24px ${TEXT}`; g.fillText('Free: pick it on', x + 20, y + 130); g.fillText('your phone', x + 20, y + 158); }
      if (ps.length >= 2) { g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `700 18px ${TEXT}`; g.fillText(ps.length + ' of 4', x + 20, y + th - 20); }
    });
    g.textAlign = 'center'; g.font = `600 26px ${TEXT}`; g.fillStyle = C.dim;
    const why = canStart(s), n = Object.keys(s.players).length;
    g.fillText(why || `${n} player${n === 1 ? '' : 's'} in · ${LENGTHS[s.settings.length].name} race, about ${LENGTHS[s.settings.length].mins} minutes · press Start on the TV or any phone`, 660 + (4 * 290 + 3 * 18) / 2, 245);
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
    const at = board.spaces[t.pos];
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
    const same = s.order.filter(id => s.teams[id].pos === t.pos);
    const idx = same.indexOf(team), n = same.length;
    const ang = n > 1 ? (idx / n) * Math.PI * 2 - Math.PI / 2 : 0, rad = n > 1 ? 22 + n * 3 : 0;
    return [at.x + Math.cos(ang) * rad, at.y + Math.sin(ang) * rad - 8, 1];
  }
  boardLive(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    for (const id of s.order) {
      const t = s.teams[id];
      t.delivered.forEach(c => {
        const sp = board.spaces[board.cities[c]], k = s.order.indexOf(id);
        g.strokeStyle = t.color; g.lineWidth = 4; g.beginPath(); g.arc(sp.x, sp.y, 28 + k * 5, 0, 7); g.stroke();
      });
    }
    const ph = s.phase;
    if (ph.k === 'choose') {
      const t = s.teams[ph.team], tags: [number, number][] = [];
      ph.options.forEach((o, i) => {
        const sp = board.spaces[o.to], pulse = 0.5 + 0.5 * Math.sin(now / 200);
        g.fillStyle = o.advised ? `rgba(47,214,195,${0.35 + pulse * 0.4})` : `rgba(242,180,65,${0.3 + pulse * 0.3})`;
        g.beginPath(); g.arc(sp.x, sp.y, 30, 0, 7); g.fill();
        // ways that start close together get their names one above the other, not on top of each other
        const step = sp.y < 200 ? 50 : -50; let ty = sp.y + step; while (tags.some(([x, y]) => Math.abs(x - sp.x) < 250 && Math.abs(y - ty) < 48)) ty += step; tags.push([sp.x, ty]);
        pill(g, sp.x, ty, `${'ABC'[i] || i + 1}: ${o.label === 'HOME' ? WORDS[s.theme].homeShort : o.label}`, o.advised ? '#0d3b3d' : t.color, 28, o.advised ? C.ai : undefined);
      });
    }
    const order = s.order.slice().sort((a, b) => ('team' in ph && ph.team === a ? 1 : 0) - ('team' in ph && ph.team === b ? 1 : 0));
    for (const id of order) {
      const t = s.teams[id];
      const [x, y, dir] = this.shipPos(s, id, wall);
      const active = 'team' in ph && ph.team === id;
      if (active) { g.fillStyle = 'rgba(242,180,65,.25)'; g.beginPath(); g.arc(x, y + 4, 40 + Math.sin(now / 250) * 4, 0, 7); g.fill(); }
      drawCraft(g, s.theme, x, y + Math.sin(now / 400 + id) * 3, t.color, active ? 1.6 : 1.2, dir, now, C.gold);
    }
  }

  teamCards(g: CanvasRenderingContext2D, s: State, wall: number) {
    const ph = s.phase, n = s.order.length, rank = standings(s);
    const big = n <= 4;
    const w = big ? 360 : 182, h = big ? 122 : 104;
    const xs = big ? [20, 400, 1140, 1520] : [8, 196, 384, 572, 1160, 1348, 1536, 1724];
    s.order.forEach((id, k) => {
      const t = s.teams[id], x = xs[k], y = 8;
      const active = 'team' in ph && ph.team === id;
      roundRect(g, x, y, w, h, 18); g.fillStyle = 'rgba(14,26,51,.9)'; g.fill();
      g.lineWidth = active ? 5 : 2; g.strokeStyle = active ? C.gold : t.color; g.stroke();
      roundRect(g, x, y, 12, h, 6); g.fillStyle = t.color; g.fill();
      g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 ${big ? 30 : 22}px ${DISP}`; g.fillText(t.name, x + (big ? 26 : 20), y + (big ? 36 : 28));
      if (big) { g.font = `700 17px ${TEXT}`; g.fillStyle = C.ai; g.fillText(t.companion, x + 26 + g.measureText(t.name).width * 1.6 + 12, y + 34); }
      g.textAlign = 'right'; g.fillStyle = C.dim; g.font = `700 ${big ? 22 : 18}px ${DISP}`; g.fillText(ordinal(rank.indexOf(id) + 1), x + w - 12, y + (big ? 34 : 26));
      // destinations: delivered show their city, the rest stay secret
      const bw = big ? 74 : Math.floor((w - 30) / Math.max(1, t.dests.length)) - 6;
      t.dests.forEach((_, i) => {
        const bx = x + (big ? 26 : 20) + i * (bw + 6), by = y + (big ? 50 : 40), done = i < t.delivered.length;
        roundRect(g, bx, by, bw, big ? 28 : 24, 8); g.fillStyle = done ? C.gold : 'rgba(244,241,234,.08)'; g.fill();
        g.textAlign = 'center'; g.font = `800 ${big ? 15 : 13}px ${TEXT}`; g.fillStyle = done ? '#2a1a00' : C.dim;
        g.fillText(done ? (big ? cityName(t.delivered[i]).split(' ')[0].slice(0, 8) : '✓') : (s.theme === 'xmas' ? '🎁' : '📦') + (big ? ' ?' : ''), bx + bw / 2, by + (big ? 20 : 17));
      });
      // AI: charges and reliance
      const cy = y + (big ? 100 : 84);
      for (let i = 0; i < 5; i++) { const cx = x + (big ? 34 : 26) + i * (big ? 22 : 16); g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillStyle = i < t.charges ? C.ai : 'transparent'; g.strokeStyle = C.ai; g.lineWidth = 2; const r = big ? 6 : 4.5; g.fillRect(-r, -r, r * 2, r * 2); g.strokeRect(-r, -r, r * 2, r * 2); g.restore(); }
      const rx = x + (big ? 150 : 110), rw = big ? 120 : 60;
      roundRect(g, rx, cy - 6, rw, 12, 6); g.fillStyle = 'rgba(244,241,234,.1)'; g.fill();
      roundRect(g, rx, cy - 6, rw * t.reliance / 100, 12, 6); g.fillStyle = t.reliance > 60 ? '#a78bfa' : C.ai; g.fill();
      if (big) {
        const st = [t.gifts.length ? '🎴' + t.gifts.length : '', t.skip ? '❄️' : '', t.frozen ? '🧊' : '', t.fog ? '🌫️' : '', t.cap ? '🐢' : '', t.offline ? '📴' : '', t.shield ? '🛡️' : '', t.bonusNext ? '🌬️+' + t.bonusNext : ''].filter(Boolean).join(' ');
        g.textAlign = 'right'; g.font = `600 23px ${TEXT}`; g.fillStyle = C.snow; g.fillText(st, x + w - 12, y + 108);
      }
      const away = !t.bot && !playersOf(s, id).some(p => p.online);
      if (away) { g.fillStyle = '#ff9aa8'; g.font = `700 ${big ? 22 : 18}px ${TEXT}`; g.textAlign = 'right'; g.fillText('no phone', x + w - 12, y + (big ? 62 : 50)); }
    });
  }

  clock(g: CanvasRenderingContext2D, s: State, wall: number) {
    if (s.phase.k === 'over' || !s.endsAt) return;
    const left = Math.max(0, s.endsAt - wall);
    const text = s.final ? '⏱ Final round' : `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')} left · round ${s.round}`;
    pill(g, W - 20, 150, text, s.final ? '#7a1020' : 'rgba(14,26,51,.85)', 28, s.final ? C.gold : undefined, 'right');
  }

  bottomBar(g: CanvasRenderingContext2D, s: State, wall: number) {
    const ph = s.phase, w = WORDS[s.theme];
    let prompt = '', color = C.panel;
    if ('team' in ph && ph.team >= 0) {
      const t = s.teams[ph.team], cap = captain(s, t.id), who = cap && playersOf(s, t.id).length > 1 ? ` (${cap.name}'s go)` : '';
      color = t.color;
      switch (ph.k) {
        case 'roll': prompt = `${t.name}${who}: tap ROLL on your phone`; break;
        case 'dice': prompt = wall < ph.until ? `${t.name} are rolling…` : ph.canPower ? `${t.name} rolled ${ph.total}. Use ${t.companion}'s power?` : `${t.name} move ${ph.total}`; break;
        case 'choose': prompt = `${t.name}: which way? Pick on your phone`; break;
        case 'moving': prompt = `${t.name} are flying`; break;
        case 'storm': prompt = `${t.name}: push through the storm, or land?`; break;
        case 'question': prompt = ph.step === 'ask' ? `${t.name}: everyone on the team answers on their phone` : ph.ok ? `${t.name} got it right: 2 more spaces!` : `${t.name} didn't get it`; break;
        case 'card': prompt = `${t.name} drew a card`; break;
        case 'banner': prompt = ph.text; break;
      }
      if ('until' in ph && (ph.k === 'roll' || ph.k === 'choose' || (ph.k === 'storm' && !ph.rolling))) {
        const len = ph.k === 'roll' ? T.roll : ph.k === 'choose' ? T.choose : T.storm, f = Math.max(0, Math.min(1, (ph.until - wall) / len));
        roundRect(g, 30, 1062, 700 * f, 6, 3); g.fillStyle = C.gold; g.fill();
      }
    } else if (ph.k === 'banner') prompt = ph.text;
    else if (ph.k === 'intro') prompt = `Your secret destinations are on your phones. ${cap(w.deliver)} to them all, then fly home!`;
    if (prompt) pill(g, 30, 1025, prompt, color, 30, undefined, 'left');
    const sp = this.speechShown;
    if (sp && performance.now() < sp.until && s.phase.k !== 'over') {
      const x = 1000, y = 916, bw = 900, bh = 104;
      roundRect(g, x, y, bw, bh, 24); g.fillStyle = 'rgba(8,30,36,.92)'; g.fill(); g.strokeStyle = C.ai; g.lineWidth = 3; g.stroke();
      drawPortrait(g, sp.who, x + 56, y + bh / 2, 40, performance.now());
      g.textAlign = 'left'; g.fillStyle = C.ai; g.font = `700 22px ${DISP}`;
      g.fillText(sp.who + (sp.team >= 0 ? ` · ${s.teams[sp.team].name}` : ''), x + 112, y + 32);
      g.fillStyle = C.snow; g.font = `600 26px ${TEXT}`;
      wrap(g, sp.text, x + 112, y + 62, bw - 130, 30, 2);
    }
  }

  // ---------- Dad: his 8-bit head zooms in at the bottom left ----------
  dad(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    const d = s.dad; if (!d) return;
    const rx = lineFor(d.mood, d.team + ':' + d.n, hasAudio, s.theme === 'xmas'), talk = talkFor(rx.text) * 1000;
    const t = wall - d.at; if (t > faceLength(talk) + 1200 || t < 0) return;
    const f = faceAt(t, talk);
    const over = s.phase.k === 'over';
    const x = 24, y = over ? 24 : 640, hw = over ? 150 : 190, hh = over ? 200 : 254;
    g.globalAlpha = f.done ? Math.max(0, 1 - (t - faceLength(talk)) / 1200) : 1;
    if (rx.face) drawFace(g, faceImg(rx.face), x, y, hw, hh, f.size, f.res, f.talking ? Math.sin(now / 90) * 0.05 : 0);
    else { g.font = `${Math.round(160 * f.size)}px serif`; g.textAlign = 'center'; g.fillText(rx.emoji, x + hw / 2, y + hh * 0.7); }
    if (f.size >= 0.9 || f.talking) {
      const bx = x + hw + 14, by = y + 30, bw = over ? 420 : 560, bh = over ? 140 : 150;
      g.fillStyle = '#fff'; roundRect(g, bx, by, bw, bh, 26); g.fill();
      g.beginPath(); g.moveTo(bx, by + 60); g.lineTo(bx - 24, by + 85); g.lineTo(bx, by + 95); g.fill();
      g.fillStyle = '#1a1a1a'; g.font = `700 27px ${TEXT}`; wrap(g, rx.text, bx + 22, by + 46, bw - 44, 34, 3);
      const who = d.team >= 0 ? s.teams[d.team].name : '';
      if (who) { g.fillStyle = '#666'; g.font = `700 24px ${TEXT}`; g.textAlign = 'left'; g.fillText('Dad, to ' + who, bx + 22, by + bh - 12); }
    }
    g.globalAlpha = 1;
  }

  // ---------- centre overlays ----------
  overlay(g: CanvasRenderingContext2D, s: State, wall: number, now: number) {
    const ph = s.phase, w = WORDS[s.theme];
    switch (ph.k) {
      case 'intro': {
        panel(g, 410, 300, 1100, 420);
        center(g, 'The race begins!', 400, 64, C.gold, DISP);
        center(g, 'Check your phone for your secret destinations.', 480, 32);
        center(g, `Fly to all of them, then home to ${w.home}.`, 528, 32);
        center(g, `First team home wins. Or, when the clock runs out, whoever is closest.`, 590, 28, C.gold);
        center(g, `${s.order.length} teams · about ${LENGTHS[s.settings.length].mins} minutes · a challenge for everyone every 2 rounds`, 650, 24, C.dim);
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
        const c = eventCard(ph.card, s.theme), t = s.teams[ph.team];
        const fx = 710, fy = 230, fw = 500, fh = 600;
        roundRect(g, fx, fy, fw, fh, 30); g.fillStyle = c.good ? '#1d3a2a' : '#3a1a24'; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 6; g.stroke();
        g.font = `140px ${TEXT}`; g.textAlign = 'center'; g.fillStyle = C.snow; g.fillText(c.icon, 960, fy + 330);
        center(g, c.title, fy + 80, 50, C.gold, DISP);
        g.fillStyle = C.snow; g.font = `600 30px ${TEXT}`; g.textAlign = 'center'; wrap(g, c.text, 960, fy + 470, fw - 70, 38, 3, 'center');
        if (ph.blocked) center(g, 'Blocked by the shield!', fy + fh + 50, 36, C.ai, DISP);
        else center(g, t.name, fy + fh + 50, 30, t.color, DISP);
        break;
      }
      case 'banner': {
        const t = ph.team >= 0 ? s.teams[ph.team] : null;
        panel(g, 560, 400, 800, 220, t ? t.color : C.gold);
        g.font = `90px ${TEXT}`; g.textAlign = 'center'; g.fillStyle = C.snow; g.fillText(ph.icon, 960, 520);
        g.font = `700 32px ${DISP}`; wrap(g, ph.text, 960, 585, 740, 36, 1, 'center');
        break;
      }
      case 'storm': {
        const t = s.teams[ph.team];
        panel(g, 560, 290, 800, 480, '#6a7da8');
        center(g, '⛈️ Storm!', 360, 60, C.snow, DISP);
        center(g, `${t.name} can push through for extra spaces, or land safely.`, 410, 26, C.dim);
        if (ph.rolling) { const face = wall < ph.until - 500 ? 1 + Math.floor((now / 70) % 6) : ph.die; drawDie(g, 960, 510, 100, face, 0); }
        if (ph.crashed && wall > ph.until - 500) center(g, 'Crash! Blown back 2 spaces', 640, 44, '#ff8a9a', DISP);
        else if (ph.saved && wall > ph.until - 500) center(g, 'Crash... but the shield saved them!', 640, 40, C.ai, DISP);
        else {
          center(g, `Extra spaces so far: ${ph.banked}`, 640, 40, C.gold, DISP);
          center(g, `MERIDIAN: chance the next push is safe = ${Math.round(stormOdds(ph.pushes) * 100)}%`, 700, 28, C.ai);
        }
        break;
      }
      case 'question': {
        const q = wording(s, ph.q), t = s.teams[ph.team], reveal = ph.step === 'reveal';
        panel(g, 330, 270, 1260, 560, t.color);
        center(g, `${t.name}: answer right for 2 more spaces`, 330, 28, C.dim);
        g.fillStyle = C.snow; g.font = `700 44px ${DISP}`; g.textAlign = 'center'; wrap(g, q.q, 960, 400, 1160, 52, 2, 'center');
        const team = playersOf(s, t.id);
        q.a.forEach((a, i) => {
          const x = 390 + (i % 2) * 580, y = 500 + Math.floor(i / 2) * 120;
          roundRect(g, x, y, 560, 100, 20);
          const votes = team.filter(p => ph.answers[p.rid] === i).length + (t.bot && ph.answers['bot'] === i ? 1 : 0);
          g.fillStyle = reveal && i === q.ok ? '#1f5a2a' : reveal && votes ? '#5a1220' : 'rgba(244,241,234,.08)'; g.fill();
          g.fillStyle = C.snow; g.font = `600 ${a.length > 26 ? 28 : 34}px ${TEXT}`; g.textAlign = 'center'; g.fillText(a, x + 280, y + 60);
          if (reveal && votes) { g.font = `700 20px ${TEXT}`; g.textAlign = 'right'; g.fillText('●'.repeat(Math.min(4, votes)), x + 545, y + 28); }
        });
        if (!reveal) {
          const n = t.bot ? ('bot' in ph.answers ? 1 : 0) : team.filter(p => p.rid in ph.answers).length;
          center(g, `${n} of ${t.bot ? 1 : team.filter(p => p.online).length} answered · ${Math.max(0, Math.ceil((ph.until - wall) / 1000))}`, 790, 30, C.gold, DISP);
        } else center(g, ph.ok ? 'Right! 2 more spaces' : 'Not this time', 790, 36, ph.ok ? '#7ee08a' : '#ff8a9a', DISP);
        break;
      }
      case 'mini': this.mini(g, s, ph, wall, now); break;
      case 'miniResult': {
        const rows = s.order.slice().sort((a, b) => ph.scores[b] - ph.scores[a]), rh = Math.min(74, 470 / rows.length);
        panel(g, 460, 200, 1000, 620 + 0);
        center(g, ph.game === 'tap' ? 'Tap Race results' : `${w.quiz} results`, 270, 50, C.gold, DISP);
        rows.forEach((id, i) => {
          const t = s.teams[id], y = 310 + i * rh;
          roundRect(g, 540, y, 840, rh - 10, 16); g.fillStyle = ph.first.includes(id) ? t.color : 'rgba(244,241,234,.08)'; g.fill();
          g.textAlign = 'left'; g.fillStyle = C.snow; g.font = `700 ${Math.round(rh * 0.42)}px ${DISP}`; g.fillText(t.name, 570, y + rh * 0.55);
          g.textAlign = 'right'; g.fillText((ph.first.includes(id) ? '+3 next roll  ' : ph.second.includes(id) ? '🎴 gift card  ' : '') + (ph.game === 'tap' ? `${ph.scores[id]} taps` : `${ph.scores[id]} right`), 1350, y + rh * 0.55);
        });
        center(g, ph.first.length ? 'Each team scores its players’ average, so small teams can win' : 'Nobody scored this time', 790, 24, C.dim);
        break;
      }
      case 'over': {
        const t = s.teams[ph.winner];
        g.fillStyle = 'rgba(14,26,51,.72)'; g.fillRect(0, 0, W, H);
        const shine = (g: CanvasRenderingContext2D) => { const glow = g.createRadialGradient(960, 400, 40, 960, 400, 600); glow.addColorStop(0, t.color + 'aa'); glow.addColorStop(1, 'transparent'); g.fillStyle = glow; g.fillRect(0, 0, W, H); };
        if (light()) g.drawImage(still('win|' + t.color, W, H, shine), 0, 0); else shine(g);
        drawCraft(g, s.theme, 960, 330 + Math.sin(now / 300) * 10, t.color, 5, 1, now, C.gold);
        center(g, `${t.name} win The Long Race!`, 530, 76, C.gold, DISP);
        center(g, ph.byTime ? `Time ran out, and ${t.name} were closest to finishing.` : `${t.companion} flew them home to ${w.home}.`, 595, 32);
        const names = (id: number) => { const ps = playersOf(s, id); return s.teams[id].bot ? 'computer' : ps.map(p => p.name).join(', '); };
        standings(s).forEach((id, i) => {
          const tt = s.teams[id];
          center(g, `${i + 1}. ${tt.name} (${names(id)}): ${tt.delivered.length} of ${tt.dests.length} ${w.parcels}${id === ph.winner && !ph.byTime ? ', home' : `, ${remaining(tt)} spaces to go`}`, 660 + i * 40, i === 0 ? 30 : 26, i === 0 ? C.snow : C.dim);
        });
        break;
      }
    }
  }

  mini(g: CanvasRenderingContext2D, s: State, ph: Extract<Phase, { k: 'mini' }>, wall: number, now: number) {
    const w = WORDS[s.theme];
    g.fillStyle = 'rgba(10,18,38,.9)'; g.fillRect(0, 0, W, H);
    const left = Math.max(0, Math.ceil((ph.until - wall) / 1000));
    if (ph.step === 'intro') {
      center(g, ph.game === 'tap' ? 'Tap Race!' : w.quiz + '!', 360, 110, C.gold, DISP);
      center(g, ph.game === 'tap' ? 'Everybody: tap the big button on your phone as fast as you can.' : 'Three questions. Everybody answers on their own phone.', 470, 36);
      center(g, 'Your team scores its players’ average, so small teams can win. Winners get +3 on their next roll.', 530, 28, C.dim);
      center(g, String(left), 700, 140, C.snow, DISP);
      return;
    }
    if (ph.game === 'tap') {
      center(g, 'TAP TAP TAP!', 120, 76, C.gold, DISP);
      center(g, String(left), 200, 56, C.snow, DISP);
      const scores = miniScores(s, ph), rows = s.order, rh = Math.min(170, 820 / rows.length);
      rows.forEach((id, i) => {
        const t = s.teams[id];
        const avg = t.bot ? Math.min(scores[id], scores[id] * (wall - ph.start) / T.tap) : scores[id];
        const y = 280 + i * rh, x0 = 160, x1 = 1700;
        g.strokeStyle = 'rgba(244,241,234,.2)'; g.setLineDash([6, 14]); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y + 30); g.lineTo(x1, y + 30); g.stroke(); g.setLineDash([]);
        g.fillStyle = C.gold; g.fillRect(x1 + 30, y - 10, 8, Math.min(90, rh - 10));
        const x = x0 + Math.min(1, avg / 70) * (x1 - x0);
        drawCraft(g, s.theme, x, y + 20, t.color, Math.min(2.4, rh / 60), 1, now, C.gold);
        g.textAlign = 'left'; g.fillStyle = t.color; g.font = `700 ${Math.round(Math.min(32, rh * 0.32))}px ${DISP}`; g.fillText(t.name, x0, y - 8);
        g.fillStyle = C.snow; g.font = `600 ${Math.round(Math.min(26, rh * 0.28))}px ${TEXT}`; g.fillText(Math.round(avg) + ' taps', x0 + 220, y - 8);
      });
      return;
    }
    const q = wording(s, ph.q[ph.qi]);
    center(g, `Question ${ph.qi + 1} of ${ph.q.length}`, 160, 30, C.dim);
    g.fillStyle = C.snow; g.font = `700 56px ${DISP}`; g.textAlign = 'center'; wrap(g, q.q, 960, 260, 1500, 66, 2, 'center');
    q.a.forEach((a, i) => {
      const x = 260 + (i % 2) * 720, y = 420 + Math.floor(i / 2) * 170;
      roundRect(g, x, y, 680, 140, 28);
      g.fillStyle = ph.step === 'reveal' ? (i === q.ok ? '#1f5a2a' : 'rgba(244,241,234,.05)') : ['#7a1020', '#1d5a27', '#8a4a0c', '#4a2a80'][i]; g.fill();
      g.fillStyle = C.snow; g.font = `700 ${a.length > 24 ? 36 : 46}px ${TEXT}`; g.fillText(a, x + 340, y + 86);
    });
    const total = Object.values(s.players).filter(p => p.online && s.order.includes(p.team)).length;
    if (ph.step === 'play') center(g, `${Object.keys(ph.answers).length} of ${total} answered · ${left}`, 820, 34, C.gold, DISP);
    else center(g, 'Answer: ' + q.a[q.ok], 820, 40, '#7ee08a', DISP);
  }
}

// ---------- drawing helpers ----------
const LABEL_AT: Record<string, [number, number, string]> = {
  Reykjavik: [-28, -6, 'right'], London: [-30, -4, 'right'], Paris: [-28, 30, 'right'], Mumbai: [28, 34, 'left'],
  'Mexico City': [-10, 72, 'center'], Cairo: [-28, 8, 'right'], Tokyo: [28, 8, 'left'], Sydney: [-30, 8, 'right'],
  'New York': [0, 50, 'center'], Beijing: [0, 50, 'center'], Nairobi: [28, 8, 'left'], 'Rio de Janeiro': [0, 50, 'center'],
};
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function trim(g: CanvasRenderingContext2D, t: string, maxW: number) { while (t.length > 3 && g.measureText(t).width > maxW) t = t.slice(0, -2) + '…'; return t; }
export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, edge = C.gold) {
  if (light()) g.drawImage(still(['panel', w, h].join('|'), w + 100, h + 100, c => { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 40; roundRect(c, 50, 50, w, h, 34); c.fillStyle = 'rgba(20,32,62,.95)'; c.fill(); }), x - 50, y - 50);
  else { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40;
  roundRect(g, x, y, w, h, 34); g.fillStyle = 'rgba(20,32,62,.95)'; g.fill(); g.restore(); }
  roundRect(g, x, y, w, h, 34); g.strokeStyle = edge; g.lineWidth = 4; g.stroke();
}
function center(g: CanvasRenderingContext2D, text: string, y: number, size: number, color = C.snow, font = TEXT) {
  g.textAlign = 'center'; g.fillStyle = color; g.font = `${font === DISP ? 700 : 600} ${size}px ${font}`; g.fillText(text, W / 2, y);
}
function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, size: number, edge?: string, align: 'center' | 'left' | 'right' = 'center') {
  g.font = `700 ${size}px ${DISP}`;
  const w = g.measureText(text).width + size * 1.4, h = size * 1.7;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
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
  if (face > 6) { g.fillStyle = '#0E1A33'; g.font = `700 ${size * 0.55}px ${DISP}`; g.textAlign = 'center'; g.fillText(String(face), 0, size * 0.2); g.restore(); return; }
  g.fillStyle = face === 1 ? '#D7263D' : '#0E1A33';
  for (const [a, b] of pts[face] || []) { g.beginPath(); g.arc(a * p, b * p, size * 0.09, 0, 7); g.fill(); }
  g.restore();
}

/** a sky-sleigh at Christmas, a little propeller plane the rest of the year */
export function drawCraft(g: CanvasRenderingContext2D, theme: Theme, x: number, y: number, color: string, s: number, dir: number, now: number, trim: string) {
  if (theme === 'xmas') { drawSleigh(g, x, y, color, s, dir, now, trim); return; }
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  g.fillStyle = color; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  // body
  g.beginPath(); g.moveTo(-24, -2); g.quadraticCurveTo(-26, 5, -18, 5); g.lineTo(16, 5); g.quadraticCurveTo(25, 3, 24, -2); g.quadraticCurveTo(20, -7, 10, -7); g.lineTo(-14, -6); g.closePath(); g.fill(); g.stroke();
  // tail
  g.beginPath(); g.moveTo(-22, -2); g.lineTo(-27, -14); g.lineTo(-19, -14); g.lineTo(-14, -4); g.closePath(); g.fill(); g.stroke();
  // wing
  g.fillStyle = trim; g.beginPath(); g.ellipse(2, 1, 13, 3.2, 0, 0, 7); g.fill();
  // window and propeller
  g.fillStyle = '#d8f2ff'; g.beginPath(); g.ellipse(14, -3, 4, 2.4, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; const p = Math.sin(now / 30) * 10;
  g.beginPath(); g.moveTo(26, -p); g.lineTo(26, p); g.stroke();
  g.restore();
}
export function drawSleigh(g: CanvasRenderingContext2D, x: number, y: number, color: string, s: number, dir: number, now: number, trim: string) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  const fl = 6 + Math.sin(now / 50) * 2;
  const grad = g.createRadialGradient(-24, 0, 1, -24, 0, 14 + fl); grad.addColorStop(0, 'rgba(255,230,150,.95)'); grad.addColorStop(0.5, 'rgba(242,180,65,.6)'); grad.addColorStop(1, 'rgba(242,180,65,0)');
  g.fillStyle = grad; g.beginPath(); g.ellipse(-28 - fl / 2, 0, 10 + fl, 6, 0, 0, 7); g.fill();
  g.strokeStyle = trim; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-20, 13); g.lineTo(16, 13); g.quadraticCurveTo(27, 13, 25, 3); g.stroke();
  g.beginPath(); g.moveTo(-11, 13); g.lineTo(-9, 7); g.moveTo(8, 13); g.lineTo(8, 7); g.stroke();
  g.fillStyle = color; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-23, -5); g.quadraticCurveTo(-25, 7, -15, 8); g.lineTo(15, 8); g.quadraticCurveTo(23, 7, 22, -6); g.quadraticCurveTo(15, -2, 6, -4); g.lineTo(-8, -4); g.quadraticCurveTo(-15, -15, -23, -5); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, 2); g.lineTo(18, 2); g.stroke();
  g.fillStyle = '#ffe6a6'; g.beginPath(); g.arc(-2, -1, 3, 0, 7); g.fill();
  g.fillStyle = trim; g.beginPath(); g.moveTo(22, -6); g.lineTo(29, -9); g.lineTo(23, -2); g.closePath(); g.fill();
  g.restore();
}
function drawSpace(g: CanvasRenderingContext2D, kind: string, x: number, y: number, name?: string) {
  if (kind === 'pole') {
    g.save(); g.translate(x, y); g.fillStyle = C.gold; g.shadowColor = C.gold; g.shadowBlur = 25;
    g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 34, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
    g.textAlign = 'center'; g.fillStyle = C.snow; g.font = `700 22px ${DISP}`; g.fillText(name || '', x + 120, y + 8); return;
  }
  if (kind === 'city') {
    g.save(); g.shadowColor = 'rgba(242,180,65,.8)'; g.shadowBlur = 22;
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.restore();
    g.strokeStyle = C.gold; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke();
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
/** AI hologram portraits: a drawn teal glyph per character */
function drawPortrait(g: CanvasRenderingContext2D, who: string, x: number, y: number, r: number, now: number) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#062a2a'; g.fill(); g.clip();
  g.strokeStyle = C.ai; g.fillStyle = C.ai; g.lineWidth = 3; if (!light()) { g.shadowColor = C.ai; g.shadowBlur = 14; }
  const t = now / 600;
  switch (who) {
    case 'MERIDIAN': g.beginPath(); g.ellipse(x, y, r * 0.75, r * 0.3, Math.sin(t) * 0.3, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.35, 0, 7); g.stroke(); break;
    case 'SPRIG': g.beginPath(); g.arc(x, y + 4, r * 0.45, 0, 7); g.stroke(); g.beginPath(); g.arc(x - 6, y, 3, 0, 7); g.arc(x + 6, y, 3, 0, 7); g.fill(); g.fillStyle = '#D7263D'; g.beginPath(); g.arc(x, y - r * 0.5, 5, 0, 7); g.fill(); break;
    case 'BEACON': g.strokeRect(x - 10, y - 4, 20, 22); g.beginPath(); g.arc(x, y - 10, 9 + Math.sin(t * 3) * 1.5, 0, 7); g.stroke(); break;
    case 'RIVET': g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.stroke(); g.strokeRect(x - 12, y - 8, 10, 7); g.strokeRect(x + 2, y - 8, 10, 7); break;
    case 'NOOK': g.beginPath(); g.ellipse(x, y + 3, r * 0.45, r * 0.55, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x - 7, y - 2, 5, 0, 7); g.arc(x + 7, y - 2, 5, 0, 7); g.stroke(); break;
    case 'GLINT': g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.2 : r * 0.6, a = t + i * Math.PI / 4; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.stroke(); break;
    case 'PIP': g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.stroke(); g.beginPath(); g.arc(x - 6, y - 3, 4, 0, 7); g.arc(x + 6, y - 3, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 8, 3 + Math.abs(Math.sin(t * 4)) * 2, 0, 7); g.stroke(); break;
    case 'ECHO': for (let k = 1; k <= 3; k++) { g.globalAlpha = 1 - k * 0.25; g.beginPath(); g.arc(x, y, (r * 0.22 * k + (t * 8) % 6), 0, 7); g.stroke(); } g.globalAlpha = 1; break;
    case 'TALLY': g.font = `700 ${r * 0.7}px ${DISP}`; g.textAlign = 'center'; g.fillText(String(Math.floor(t * 2) % 10), x, y + r * 0.25); g.strokeRect(x - r * 0.45, y - r * 0.45, r * 0.9, r * 0.9); break;
  }
  g.restore();
  g.strokeStyle = C.ai; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
}

export { TEAMS, GIFTS, isActive, cur, AudioSettings };
