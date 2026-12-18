// Locks the family pack so it can live in this public repo: nobody can read it without the password.
// The readable questions are kept outside the repo. To change them:
//   node scripts/seal-family.mjs path/to/family-questions.json "the password"
// This rewrites src/quiz/family-pack.ts. The TV asks for the password once (Family pack button in the lobby).
import { readFileSync, writeFileSync } from 'fs';
import { webcrypto as crypto } from 'crypto';

const [src, password] = process.argv.slice(2);
if (!src || !password) { console.error('usage: node scripts/seal-family.mjs family-questions.json "password"'); process.exit(1); }
const pack = JSON.parse(readFileSync(src, 'utf8'));
for (const k of ['quiz', 'guess', 'order', 'crowd']) if (!Array.isArray(pack[k])) throw new Error('missing ' + k);
const norm = password.toLowerCase().replace(/[^a-z0-9]/g, '');
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(pack))));
const b64 = u => Buffer.from(u).toString('base64');
writeFileSync('src/quiz/family-pack.ts', `// The family pack, locked (AES-GCM, key from the password with PBKDF2). Made by scripts/seal-family.mjs: don't edit.
export const SEALED = { salt: '${b64(salt)}', iv: '${b64(iv)}', data: '${b64(ct)}' };
`);
console.log('sealed', Object.fromEntries(Object.entries(pack).map(([k, v]) => [k, v.length])));
