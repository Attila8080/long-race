// Builds the whole game into one HTML file (dist/index.html), plus any art and audio files next to it.
// Adapted from Brinkline's build. Run: npm run build   (add --min to minify)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync } from 'fs';
// RELAY_URL: address of the online relay (set by the deploy workflow). Empty = phones cannot join.
const relay = (process.env.RELAY_URL || '').trim();
// art/ and audio/: files named by the asset plan's IDs (A1_keyart.png, B1_board.png, M2_calm.m4a ...).
// The game looks for the IDs it knows; anything missing falls back to the drawn placeholder.
const list = (dir, re) => (existsSync(dir) ? readdirSync(dir).filter(f => re.test(f)).sort() : []);
const art = list('art', /^[A-Z][0-9]_[a-z0-9_]+\.(png|jpg|webp)$/);
const audio = list('audio', /^[A-Z][0-9]_[a-z0-9_]+\.(m4a|mp3|ogg|wav)$/);
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('index.html', 'utf8');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html.replace('/*BUNDLE*/', () => js));
for (const [dir, files] of [['art', art], ['audio', audio]]) {
  if (!files.length) continue;
  mkdirSync('dist/' + dir, { recursive: true });
  for (const f of files) copyFileSync(dir + '/' + f, 'dist/' + dir + '/' + f);
}
// 1000 to 1: a separate game on its own page, /1000/ (same relay, art and audio folders)
const r2 = await build({ entryPoints: ['src/thousand/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js2 = r2.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page2 = html.replace(/<title>[^<]*<\/title>/, '<title>1000 to 1</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="1000 to 1: a puzzle show for up to 8 players. Every puzzle has been put to 1,000 people. How many got it right?">')
  .replace('</head>', () => '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,600&display=swap" rel="stylesheet">\n<style>' + readFileSync('src/thousand/style.css', 'utf8') + '</style>\n</head>');
mkdirSync('dist/1000', { recursive: true });
writeFileSync('dist/1000/index.html', page2.replace('/*BUNDLE*/', () => js2));
// Dad's Snakes and Ladders: a third game on its own page, /snakes/ (same relay, art and audio folders)
const r3 = await build({ entryPoints: ['src/snakes/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js3 = r3.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page3 = html.replace(/<title>[^<]*<\/title>/, "<title>Dad's Snakes & Ladders</title>")
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Dad\'s Snakes and Ladders: up to 8 players, phones are the dice, with questions, jokers and Dad\'s 8-bit head.">')
  .replace('</head>', () => '<style>' + readFileSync('src/snakes/style.css', 'utf8') + '</style>\n</head>');
mkdirSync('dist/snakes', { recursive: true });
writeFileSync('dist/snakes/index.html', page3.replace('/*BUNDLE*/', () => js3));
// The Long Race: game four, on its own page, /race/. Not linked from any menu until Attila approves it.
const r4 = await build({ entryPoints: ['src/race/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js4 = r4.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page4 = html.replace(/<title>[^<]*<\/title>/, '<title>The Long Race</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="The Long Race: a race around the world for up to 8 teams. Phones are the controllers, the TV shows the map.">')
  .replace('</head>', () => '<style>' + readFileSync('src/race/style.css', 'utf8') + '</style>\n</head>');
mkdirSync('dist/race', { recursive: true });
writeFileSync('dist/race/index.html', page4.replace('/*BUNDLE*/', () => js4));
console.log('built', (js.length / 1024).toFixed(1) + ' KB', relay ? 'relay ' + relay : '(no relay: set RELAY_URL or add ?relay= to the page address)', art.length + ' art files', audio.length + ' audio files');
