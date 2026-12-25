// Builds the whole game into one HTML file (dist/index.html), plus any art and audio files next to it.
// Adapted from Brinkline's build. Run: npm run build   (add --min to minify)
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync } from 'fs';
// RELAY_URL: address of the online relay (set by the deploy workflow). Empty = phones cannot join.
const relay = (process.env.RELAY_URL || '').trim();
// art/ and audio/: files named by the asset plan's IDs (A1_keyart.png, B1_board.png, M2_calm.m4a ...).
// The game looks for the IDs it knows; anything missing falls back to the drawn placeholder.
const list = (dir, re) => (existsSync(dir) ? readdirSync(dir).filter(f => re.test(f)).sort() : []);
const art = list('art', /^[A-Z][0-9]_[a-z0-9_]+\.(png|jpg|webp)$/);
const audio = list('audio', /^[A-Z][0-9]_[a-z0-9_]+\.(m4a|mp3|ogg|wav)$/);
// Older TV browsers (webOS, Tizen, Fire TV, Android TV) run old Chromium: build JS they can run (Chrome 53 = webOS 4).
const TARGET = ['es2017', 'chrome53'];
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// CSS for the same old browsers: esbuild lowers what it can (inset, colour syntax), and each min(a, b) gets a plain fallback first.
const oldCss = async c => (await transform(c.replace(/([a-z-]+):min\(([^,()]+),([^()]+)\)/g, '$1:$3;$1:min($2,$3)'), { loader: 'css', target: TARGET })).code;
const html0 = readFileSync('index.html', 'utf8'), st = html0.indexOf('<style>') + 7, en = html0.indexOf('</style>');
const css_thousand = await oldCss(readFileSync('src/thousand/style.css', 'utf8')), css_snakes = await oldCss(readFileSync('src/snakes/style.css', 'utf8')), css_race = await oldCss(readFileSync('src/race/style.css', 'utf8'));
const html = html0.slice(0, st) + await oldCss(html0.slice(st, en)) + html0.slice(en);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html.replace('/*BUNDLE*/', () => js));
for (const [dir, files] of [['art', art], ['audio', audio]]) {
  if (!files.length) continue;
  mkdirSync('dist/' + dir, { recursive: true });
  for (const f of files) copyFileSync(dir + '/' + f, 'dist/' + dir + '/' + f);
}
// 1000 to 1: a separate game on its own page, /1000/ (same relay, art and audio folders)
const r2 = await build({ entryPoints: ['src/thousand/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js2 = r2.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page2 = html.replace(/<title>[^<]*<\/title>/, '<title>1000 to 1</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="1000 to 1: a puzzle show for up to 8 players. Every puzzle has been put to 1,000 people. How many got it right?">')
  .replace('</head>', () => '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,600&display=swap" rel="stylesheet">\n<style>' + readFileSync('src/thousand/style.css', 'utf8') + '</style>\n</head>');
mkdirSync('dist/1000', { recursive: true });
writeFileSync('dist/1000/index.html', page2.replace('/*BUNDLE*/', () => js2));
// Dad's Snakes and Ladders: a third game on its own page, /snakes/ (same relay, art and audio folders)
const r3 = await build({ entryPoints: ['src/snakes/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js3 = r3.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page3 = html.replace(/<title>[^<]*<\/title>/, "<title>Dad's Snakes & Ladders</title>")
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Dad\'s Snakes and Ladders: up to 8 players, phones are the dice, with questions, jokers and Dad\'s 8-bit head.">')
  .replace('</head>', () => '<style>' + css_snakes + '</style>\n</head>');
mkdirSync('dist/snakes', { recursive: true });
writeFileSync('dist/snakes/index.html', page3.replace('/*BUNDLE*/', () => js3));
// The Long Race: game four, on its own page, /race/. Not linked from any menu until Attila approves it.
const r4 = await build({ entryPoints: ['src/race/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js4 = r4.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page4 = html.replace(/<title>[^<]*<\/title>/, '<title>The Long Race</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="The Long Race: a race around the world for up to 8 teams. Phones are the controllers, the TV shows the map.">')
  .replace('</head>', () => '<style>' + css_race + '</style>\n</head>');
mkdirSync('dist/race', { recursive: true });
writeFileSync('dist/race/index.html', page4.replace('/*BUNDLE*/', () => js4));
// Mistletoe Manor: a whodunnit on its own page, /mystery/, on the shared TV-and-phones layer in src/party/.
const r5 = await build({ entryPoints: ['src/mystery/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js5 = r5.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css_mystery = await oldCss(readFileSync('src/party/start.css', 'utf8') + readFileSync('src/mystery/style.css', 'utf8'));
const page5 = html.replace(/<title>[^<]*<\/title>/, '<title>Mistletoe Manor</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Mistletoe Manor: a country-house whodunnit for up to 8 detectives. The TV is the board, your phone holds your secret cards.">')
  .replace('</head>', () => '<link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&display=swap" rel="stylesheet">\n<style>' + css_mystery + '</style>\n</head>');
mkdirSync('dist/mystery', { recursive: true });
writeFileSync('dist/mystery/index.html', page5.replace('/*BUNDLE*/', () => js5));
// Champions: a team quiz on its own page, /champions/, on the same party layer.
const r6 = await build({ entryPoints: ['src/champions/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js6 = r6.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css_champions = await oldCss(readFileSync('src/party/start.css', 'utf8') + readFileSync('src/champions/style.css', 'utf8'));
const page6 = html.replace(/<title>[^<]*<\/title>/, '<title>Champions</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Champions: a team quiz for up to 8 players. Vote for your champion, bet in secret, win the board. Phones are the controllers.">')
  .replace('</head>', () => '<link href="https://fonts.googleapis.com/css2?family=Bowlby+One&display=swap" rel="stylesheet">\n<style>' + css_champions + '</style>\n</head>');
mkdirSync('dist/champions', { recursive: true });
writeFileSync('dist/champions/index.html', page6.replace('/*BUNDLE*/', () => js6));
// Mince Words: a word-guessing game on its own page, /mince/, on the same party layer.
const rMince = await build({ entryPoints: ['src/mince/main.ts'], bundle: true, format: 'iife', target: TARGET, minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const jsMince = rMince.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css_mince = await oldCss(readFileSync('src/party/start.css', 'utf8') + readFileSync('src/mince/style.css', 'utf8'));
const pageMince = html.replace(/<title>[^<]*<\/title>/, '<title>Mince Words</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Mince Words: a Christmas word-guessing game for up to 8 players, in teams or solo. Phones are the controllers, the TV shows the letters.">')
  .replace('</head>', () => '<link href="https://fonts.googleapis.com/css2?family=Lilita+One&display=swap" rel="stylesheet">\n<style>' + css_mince + '</style>\n</head>');
mkdirSync('dist/mince', { recursive: true });
writeFileSync('dist/mince/index.html', pageMince.replace('/*BUNDLE*/', () => jsMince));
// A wrong address inside the site (an old link, a typo, a TV that mangled the path) lands on the games menu, keeping ?tv, ?join=CODE and so on.
writeFileSync('dist/404.html', `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Christmas Games</title><meta name="viewport" content="width=device-width,initial-scale=1">
<script>var p = location.pathname.split('/'), root = '/' + (p[1] || '') + '/', known = ['1000', 'snakes', 'race', 'mystery', 'champions', 'mince'], g = p[2] && known.indexOf(p[2]) >= 0 ? p[2] + '/' : '';
location.replace(root + g + location.search + location.hash);</script></head>
<body style="background:#0E1A33;color:#fff;font:20px sans-serif;text-align:center;padding-top:20vh"><p>Taking you to the games… <a style="color:#F2B441" href="/long-race/">Tap here</a> if nothing happens.</p></body></html>`);
console.log('built', (js.length / 1024).toFixed(1) + ' KB', relay ? 'relay ' + relay : '(no relay: set RELAY_URL or add ?relay= to the page address)', art.length + ' art files', audio.length + ' audio files');
