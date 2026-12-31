// Records the host's lines from lines.ts with Google's text-to-speech, and levels them: node src/cold/voices.mjs [name_number ...]
// Writes audio/C4_cold_intro_1.m4a and so on (needs ffmpeg, and a key in GEMINI_API_KEY unless the network adds one). Lines already there are skipped
// unless named. The lines and nothing else are sent.
import { build } from 'esbuild';
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), MODEL = process.env.TTS_MODEL || 'gemini-3.1-flash-tts-preview';
const js = (await build({ entryPoints: [join(ROOT, 'src/cold/lines.ts')], bundle: true, write: false, format: 'esm' })).outputFiles[0].text;
const { LINES, clipOf } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const VOICE = process.env.VOICE || 'Algieba', HOW = 'a very grand, elderly English aristocrat with received pronunciation, deep, velvety and dry, amused, slightly sinister, hosting a mystery evening at his castle, at a natural unhurried pace';
const only = process.argv.slice(2);
const todo = Object.entries(LINES).flatMap(([k, a]) => a.map((t, i) => ({ t, f: clipOf(k, i) }))).filter(l => (only.length ? only.some(o => l.f.endsWith('_' + o)) : !existsSync(join(ROOT, 'audio', l.f + '.m4a'))));
const post = body => new Promise(ok => { const p = spawn('curl', ['-s', '-m', '60', '-H', 'content-type: application/json', '-H', 'x-goog-api-key: ' + (process.env.GEMINI_API_KEY || 'none'), '-d', '@-', `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`]); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('close', () => { try { ok(JSON.parse(o)); } catch { ok({}); } }); p.stdin.end(JSON.stringify(body)); });
let bad = 0;
async function one(l) {
  for (let n = 0; n < 3; n++) {
    const j = await post({ contents: [{ parts: [{ text: `Read this aloud as ${HOW}: ${l.t}` }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } } });
    const p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData);
    if (p) {
      // no silence at either end, and every line as loud as the next
      const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5,aresample=32000', '-c:a', 'aac', '-b:a', '56k', '-movflags', '+faststart', join(ROOT, 'audio', l.f + '.m4a')], { input: Buffer.from(p.inlineData.data, 'base64') });
      if (!r.status) { console.log(l.f); return; } console.log(String(r.stderr));
    } else if (n === 2) console.log(l.f, JSON.stringify(j).slice(0, 300));
    await new Promise(r => setTimeout(r, 4000 * (n + 1)));
  } bad++;
}
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); }));
// the screens wait for him to finish, so they need to know how long each recording is
const long = f => Math.round(1000 * +String(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(ROOT, 'audio', f)]).stdout));
writeFileSync(join(ROOT, 'src/cold/said.ts'), "// How long each of Sir Antlers' recordings lasts, in thousandths of a second. Written by voices.mjs, so that the screens can wait for him\nexport const SAID: Record<string, number> = {\n" + readdirSync(join(ROOT, 'audio')).filter(f => f.startsWith('C4_cold_')).sort().map(f => `  ${f.slice(8, -4)}: ${long(f)},\n`).join('') + '};\n');
if (bad) { console.log(bad + ' not made'); process.exit(1); }
