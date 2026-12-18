// Unlocking the family pack on the TV. The password is kept on this TV, so it is typed only once.
import { SEALED } from './family-pack';
import { setFamilyPack, FamilyPack } from './engine';

const KEY = 'longrace.familypass';
const bytes = (b: string) => Uint8Array.from(atob(b), c => c.charCodeAt(0));
export const normPass = (p: string) => p.toLowerCase().replace(/[^a-z0-9]/g, '');

export const packPresent = () => !!SEALED.data;
export async function openPack(password: string): Promise<FamilyPack | null> {
  if (!SEALED.data) return null;
  try {
    const c = crypto.subtle;
    const base = await c.importKey('raw', new TextEncoder().encode(normPass(password)), 'PBKDF2', false, ['deriveKey']);
    const key = await c.deriveKey({ name: 'PBKDF2', salt: bytes(SEALED.salt), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await c.decrypt({ name: 'AES-GCM', iv: bytes(SEALED.iv) }, key, bytes(SEALED.data));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch { return null; }
}
/** try a password; on success the pack joins the game and the password is remembered */
export async function unlockFamily(password: string): Promise<boolean> {
  const p = await openPack(password); if (!p) return false;
  setFamilyPack(p); try { localStorage.setItem(KEY, password); } catch { /* */ } return true;
}
export async function unlockSaved(): Promise<boolean> {
  let p = ''; try { p = localStorage.getItem(KEY) || ''; } catch { /* */ }
  return p ? unlockFamily(p) : false;
}
