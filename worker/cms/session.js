/* Staff sign-in.

   One staff account, set as Worker secrets (never in this repository):
     ADMIN_EMAIL, ADMIN_PASSWORD (at least 12 characters)
   Staff can then choose another password on the website (password.js).

   A signed-in browser holds a cookie that scripts cannot read, signed with a
   key made from the password, so changing the password signs everybody out. */
import { MIN_PASSWORD } from '../../src/content/cms.js';
import { account } from './password.js';

const COOKIE = '__Host-staff';
const HOURS = 8;
const enc = new TextEncoder();

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function mac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
/* Compares fixed-length digests, so timing says nothing about the length or
   the letters of the real value. */
async function matches(given, real) {
  const once = crypto.randomUUID();
  return same(await mac(once, given), await mac(once, real));
}

const email = env => (env.ADMIN_EMAIL || '').trim().toLowerCase();
export const ready = env => Boolean(env.SANITY_PROJECT_ID && env.SANITY_TOKEN && email(env) && (env.ADMIN_PASSWORD || '').length >= MIN_PASSWORD);
const signingKey = async env => `staff-session|${env.ADMIN_PASSWORD}|${env.SANITY_TOKEN}|${await account(env).round()}`;

export async function passwordIsRight(env, givenEmail, givenPassword) {
  const [a, b] = [await matches(String(givenEmail).trim().toLowerCase(), email(env)), await account(env).isRight(String(givenPassword).slice(0, 500))];
  return a && b;
}

export async function newCookie(env) {
  const body = b64(enc.encode(JSON.stringify({ who: email(env), until: Date.now() + HOURS * 3600e3 })));
  return `${COOKIE}=${body}.${b64(await mac(await signingKey(env), body))}; Path=/; Max-Age=${HOURS * 3600}; HttpOnly; Secure; SameSite=Strict`;
}
export const endCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/** The signed-in member of staff, or null. */
export async function whoIs(request, env) {
  if (!ready(env)) return null;
  const found = (request.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  const [body, seal] = found?.slice(COOKIE.length + 1).split('.') || [];
  if (!body || !seal) return null;
  const key = await signingKey(env); // if this cannot be read, nobody is let in
  try {
    if (!same(await mac(key, body), unb64(seal))) return null;
    const { who, until } = JSON.parse(new TextDecoder().decode(unb64(body)));
    return until > Date.now() && who === email(env) ? { email: who } : null;
  } catch { return null; }
}
