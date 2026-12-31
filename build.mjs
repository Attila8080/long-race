// Builds the whole game into one HTML file (dist/index.html), plus any art and audio files next to it.
// Adapted from Brinkline's build. Run: npm run build   (add --min to minify)
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, cpSync, existsSync, rmSync } from 'fs';
import { readGames, menuList } from './games.mjs';
import { fingerprint } from './server/fingerprint.mjs';
// RELAY_URL: address of the online relay (set by the deploy workflow). Empty = phones cannot join.
const relay = (process.env.RELAY_URL || '').trim();
// art/ and audio/: files named by the asset plan's IDs (A1_keyart.png, B1_board.png, M2_calm.m4a ...).
// The game looks for the IDs it knows; anything missing falls back to the drawn placeholder.
const list = (dir, re) => (existsSync(dir) ? readdirSync(dir).filter(f => re.test(f)).sort() : []);
const art = list('art', /^[A-Z][0-9]_[a-z0-9_]+\.(png|jpg|webp)$/);
const audio = list('audio', /^[A-Z][0-9]_[a-z0-9_]+\.(m4a|mp3|ogg|wav)$/);
// Older TV browsers (webOS, Tizen, Fire TV, Android TV) run old Chromium: build JS they can run (Chrome 53 = webOS 4).
const TARGET = ['es2017', 'chrome53'];
// Every game is a folder in src/ with a game.json (see games.mjs). The menu, "Switch game", each page and the 404 page all come from those.
const games = readGames();
const define = { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio), __GAMES__: JSON.stringify(menuList(games)) };
const bundle = async entry => (await build({ entryPoints: [entry], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false, define }))
  .outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// CSS for the same old browsers: esbuild lowers what it can (inset, colour syntax), and each min(a, b) gets a plain fallback first.
const oldCss = async c => (await transform(c.replace(/([a-z-]+):min\(([^,()]+),([^()]+)\)/g, '$1:$3;$1:min($2,$3)'), { loader: 'css', target: TARGET })).code;
const css = async f => (existsSync(f) ? oldCss(readFileSync(f, 'utf8')) : '');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const html0 = readFileSync('index.html', 'utf8'), st = html0.indexOf('<style>') + 7, en = html0.indexOf('</style>');
const html = html0.slice(0, st) + await oldCss(html0.slice(st, en)) + await css('src/panel.css') + await css('src/party/board.css') + await css('src/menu/style.css') + html0.slice(en);
mkdirSync('dist', { recursive: true });
for (const [dir, files] of [['art', art], ['audio', audio]]) {
  if (!files.length) continue;
  mkdirSync('dist/' + dir, { recursive: true });
  for (const f of files) copyFileSync(dir + '/' + f, 'dist/' + dir + '/' + f);
}
rmSync('dist/tiles', { recursive: true, force: true }); mkdirSync('dist/tiles');
for (const g of games) if (g.tile) copyFileSync(g.tile, 'dist/tiles/' + g.folder + g.tile.slice(g.tile.lastIndexOf('.')));
for (const g of games) for (const t of g.tiles || []) if (t.tile) copyFileSync(t.tile, `dist/tiles/${g.folder}-${t.id}.webp`);
// the site's front page: the games menu and Xmas Quiz
const js = await bundle('src/main.ts');
writeFileSync('dist/index.html', html.replace('/*BUNDLE*/', () => js));
// every other game: its own page in its own folder (same relay, art and audio folders)
const partyCss = await css('src/party/start.css');
await Promise.all(games.filter(g => g.dir).map(async g => {
  const page = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(g.name)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(g.about)}">`);
  const own = (g.fonts ? `<link href="https://fonts.googleapis.com/css2?family=${g.fonts}&display=swap" rel="stylesheet">\n` : '')
    + '<style>' + (g.party ? partyCss : '') + await css(`src/${g.folder}/style.css`) + '</style>\n</head>';
  const code = await bundle(`src/${g.folder}/main.ts`);
  mkdirSync('dist/' + g.dir, { recursive: true });
  if (existsSync(`src/${g.folder}/public`)) cpSync(`src/${g.folder}/public`, 'dist/' + g.dir, { recursive: true }); // files of its own, served as they are
  writeFileSync(`dist/${g.dir}index.html`, page.replace('</head>', () => own).replace('/*BUNDLE*/', () => code));
}));
// A wrong address inside the site (an old link, a typo, a TV that mangled the path) lands on the games menu, keeping ?tv, ?join=CODE and so on.
writeFileSync('dist/404.html', `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Christmas Games</title><meta name="viewport" content="width=device-width,initial-scale=1">
<script>var p = location.pathname.split('/'), root = '/' + (p[1] || '') + '/', known = ${JSON.stringify(games.filter(g => g.dir).map(g => g.dir.slice(0, -1)))}, g = p[2] && known.indexOf(p[2]) >= 0 ? p[2] + '/' : '';
location.replace(root + g + location.search + location.hash);</script></head>
<body style="background:#0E1A33;color:#fff;font:20px sans-serif;text-align:center;padding-top:20vh"><p>Taking you to the games… <a style="color:#F2B441" href="/long-race/">Tap here</a> if nothing happens.</p></body></html>`);
// which relay code this site goes with, and where it runs: the deploy leaves an unchanged relay alone
if (relay) writeFileSync('dist/relay.txt', fingerprint() + '\n' + relay + '\n');
console.log('built', (js.length / 1024).toFixed(1) + ' KB', relay ? 'relay ' + relay : '(no relay: set RELAY_URL or add ?relay= to the page address)', games.length + ' games', art.length + ' art files', audio.length + ' audio files');
