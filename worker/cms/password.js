/* The password staff choose on the website, kept in the Worker's own private
   storage (one small Durable Object). Only a slow, salted hash is stored.

   The newest choice wins: a password chosen here replaces ADMIN_PASSWORD, and
   setting a new ADMIN_PASSWORD in Cloudflare replaces the one chosen here. That
   second route is how the owner lets somebody back in who forgot theirs. */
import { DurableObject } from 'cloudflare:workers';

const enc = new TextEncoder();
const bytes = n => crypto.getRandomValues(new Uint8Array(n));

/** 600,000 rounds of PBKDF2, in steps because Workers allows 100,000 at a time. */
async function slowHash(password, salt) {
  let out = enc.encode(password);
  for (let i = 0; i < 6; i++) {
    const key = await crypto.subtle.importKey('raw', out, 'PBKDF2', false, ['deriveBits']);
    out = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
  }
  return out;
}
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

export class StaffAccount extends DurableObject {
  /** The chosen password, unless ADMIN_PASSWORD has been changed since. */
  async #chosen() {
    const saved = await this.ctx.storage.get('password');
    if (!saved) return null;
    return same(await slowHash(this.env.ADMIN_PASSWORD, saved.ownerSalt), saved.ownerHash) ? saved : null;
  }

  async isRight(given) {
    const saved = await this.#chosen();
    const salt = saved?.salt || bytes(16);
    return same(await slowHash(given, salt), saved?.hash || await slowHash(this.env.ADMIN_PASSWORD, salt));
  }

  async choose(password) {
    const salt = bytes(16), ownerSalt = bytes(16);
    const hash = await slowHash(password, salt), ownerHash = await slowHash(this.env.ADMIN_PASSWORD, ownerSalt);
    await this.ctx.storage.put({ password: { salt, hash, ownerSalt, ownerHash }, round: crypto.randomUUID() });
  }

  /** Part of the key that signs sessions. New after each change, so everybody
      who was signed in has to sign in again. */
  async round() { return (await this.ctx.storage.get('round')) || ''; }
}

export const account = env => env.STAFF.get(env.STAFF.idFromName('staff'));
