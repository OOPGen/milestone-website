/* The password chosen on the website, and the owner's way back in.
   Run after a build:  npm run build:phase1 && npm run test:password */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startWorker } from './lib/worker.mjs';

const port = 4193, B = `http://localhost:${port}`, email = 'staff@example.test', store = mkdtempSync(join(tmpdir(), 'pw-'));
const FIRST = 'first owner password', CHOSEN = 'chosen on the website', SECOND = 'second owner password';
let failed = 0, worker;
const ok = (name, pass) => { if (!pass) failed++; console.log(`${pass ? '  +' : '  ✗ FAIL'} ${name}`); };
const start = async password => { await worker?.stop(); worker = await startWorker({ port, store, vars: { SANITY_PROJECT_ID: 'proj', SANITY_TOKEN: 'mock', SANITY_API_BASE: 'http://127.0.0.1:9', ADMIN_EMAIL: email, ADMIN_PASSWORD: password } }); };
const post = (action, body, cookie) => fetch(`${B}/api/admin/${action}`, { method: 'POST', headers: { Origin: B, 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: JSON.stringify(body) });
const signIn = password => post('login', { email, password });
const cookieOf = r => r.headers.get('set-cookie').split(';')[0];
const who = async cookie => (await (await fetch(`${B}/api/admin/session`, { headers: { Cookie: cookie } })).json()).email;

try {
  await start(FIRST);
  const cookie = cookieOf(await signIn(FIRST));
  ok('Too short is refused by the server', (await post('password', { current: FIRST, next: 'short' }, cookie)).status === 400);
  const res = await post('password', { current: FIRST, next: CHOSEN }, cookie), kept = cookieOf(res);
  ok('A new password is accepted', res.status === 200 && await who(kept) === email && await who(cookie) === null);
  await start(FIRST);
  ok('It still holds after the website is published again', await who(kept) === email && (await signIn(CHOSEN)).status === 200);
  ok('and the first one stays off', (await signIn(FIRST)).status === 401);
  await start(SECOND);
  ok('A new ADMIN_PASSWORD signs everybody out', await who(kept) === null);
  ok('and lets the owner back in', (await signIn(SECOND)).status === 200);
  ok('and turns off the one chosen on the website', (await signIn(CHOSEN)).status === 401);
} catch (err) { failed++; console.log('  ✗ FAIL stopped early:', err.message, worker?.log.slice(-600)); }
await worker?.stop();
console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
process.exit(failed ? 1 : 0);
