/* End-to-end tests for editing the website: a real browser, the real Worker,
   and a stand-in for Sanity (tests/lib/mock-sanity.mjs).

   Run after a build:  npm run build:phase1 && npm run test:cms */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startWorker } from './lib/worker.mjs';
import { mockSanity } from './lib/mock-sanity.mjs';

const PORT = 4196, B = `http://localhost:${PORT}`, TOKEN = 'mock-token-not-real', EMAIL = 'staff@example.test', PASSWORD = 'correct horse battery';
let failed = 0;
const ok = (name, pass, detail = '') => { if (!pass) failed++; console.log(`${pass ? '  +' : '  ✗ FAIL'} ${name}${pass || detail === '' ? '' : ` (${detail})`}`); };

const cms = await mockSanity({ port: 4197, token: TOKEN });
const vars = { SANITY_PROJECT_ID: 'proj', SANITY_TOKEN: TOKEN, ADMIN_EMAIL: EMAIL, ADMIN_PASSWORD: PASSWORD, SANITY_API_BASE: 'http://127.0.0.1:4197', SANITY_IMAGE_BASE: 'http://127.0.0.1:4197' };
const worker = await startWorker({ port: PORT, store: mkdtempSync(join(tmpdir(), 'cms-')), vars });
const stop = () => { worker.stop(); cms.close(); };
process.on('exit', stop);

const call = (action, { body, cookie, origin = B, method = 'POST', type = 'application/json' } = {}) => fetch(`${B}/api/admin/${action}`, {
  method, headers: { ...(origin && { Origin: origin }), ...(cookie && { Cookie: cookie }), ...(method === 'POST' && { 'Content-Type': type }) }, body: method === 'POST' ? (type === 'application/json' ? JSON.stringify(body ?? {}) : body) : undefined });
const html = async p => (await fetch(B + p)).text();

try {
  /* ---------- who may do what ---------- */
  for (const a of ['save', 'remove', 'discard', 'publish', 'upload']) ok(`Signed out: ${a} is refused`, (await call(a)).status === 401);
  ok('Signed out: unpublished content cannot be read', (await call('content', { method: 'GET' })).status === 401);
  ok('Nothing reached Sanity', !cms.log.some(l => l.startsWith('POST')));
  ok('A wrong password is refused', (await call('login', { body: { email: EMAIL, password: 'wrong' } })).status === 401);
  ok('A wrong email gives the same answer', (await (await call('login', { body: { email: 'x@example.test', password: PASSWORD } })).json()).message === 'The email or password is not right.');
  ok('Another website cannot sign in for you', (await call('login', { origin: 'https://evil.example', body: { email: EMAIL, password: PASSWORD } })).status === 403);
  const began = Date.now();
  const login = await call('login', { body: { email: EMAIL.toUpperCase(), password: PASSWORD } });
  const set = login.headers.get('set-cookie') || '', cookie = set.split(';')[0];
  ok('The right password signs in', login.status === 200);
  ok('The cookie is hidden from scripts and other sites', /HttpOnly/.test(set) && /Secure/.test(set) && /SameSite=Strict/.test(set) && set.startsWith('__Host-'));
  ok('A forged cookie is refused', (await call('content', { method: 'GET', cookie: cookie.slice(0, -4) + 'AAAA' })).status === 401);
  const forged = '__Host-staff=' + btoa(JSON.stringify({ who: EMAIL, until: 9e15 })).replace(/=+$/, '') + '.' + cookie.split('.')[1];
  ok('A longer session cannot be written by hand', (await call('content', { method: 'GET', cookie: forged })).status === 401);
  ok('Another website cannot save, even with the cookie', (await call('save', { cookie, origin: 'https://evil.example' })).status === 403 && (await call('save', { cookie, origin: null })).status === 403);
  const say = async (action, body) => { const r = await call(action, { cookie, body }); return { status: r.status, ...(await r.json()) }; };
  ok('Bad dates are refused by the server', (await say('save', { type: 'schoolEvent', fields: { title: 'x', kind: 'term', start_date: '2027-02-30' } })).fields?.start_date);
  ok('A last day before the first is refused', (await say('save', { type: 'schoolEvent', fields: { title: 'x', kind: 'term', start_date: '2027-02-10', end_date: '2027-02-01' } })).fields?.end_date);
  ok('Unknown kinds of content are refused', (await say('save', { type: 'websiteSetup', fields: {} })).status === 400);
  ok('Hidden documents cannot be reached by id', (await say('remove', { id: 'drafts.x' })).status === 400);
  ok('Photograph addresses cannot be made up', (await say('save', { type: 'galleryPhoto', fields: { photo: 'https://evil.example/x.jpg', caption: 'x', alt: 'x' } })).fields?.photo);
  ok('Files that are not photographs are refused', (await call('upload', { cookie, type: 'image/jpeg', body: 'GIF89a nonsense' })).status === 400);
  const geo = await call('upload', { cookie, type: 'image/jpeg', body: new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 8, 69, 120, 105, 102, 0, 0, 0xff, 0xda, 0, 2, 0, 0]) });
  ok('Location details are taken out of photographs', geo.status === 200 && [...cms.images.values()].every(b => !b.includes('Exif')) && cms.images.size === 1);
  ok('All of that stored nothing', cms.docs.size === 0);

  /* ---------- visitors, before any edit ---------- */
  ok('Before any edit the site shows its starting stories', (await html('/news')).includes('A new home online for Milestone'));
  const page = await html('/');
  ok('No key, password or staff email is in the page', ![TOKEN, PASSWORD, EMAIL].some(s => page.includes(s)) && !/staff-bar|staff-tools|staff-add/.test(page));

  /* ---------- a member of staff ---------- */
  const browser = await chromium.launch();
  const errors = [];
  const watch = p => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/40[0-9]|50[0-9]/.test(m.text()) && errors.push(m.text())); return p; };
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block' });
  const visitor = watch(await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage());
  const p = watch(await ctx.newPage()); p.setDefaultTimeout(8000); visitor.setDefaultTimeout(8000);
  const note = t => p.locator('.staff-note', { hasText: t }).waitFor({ timeout: 9000 }).then(() => true, () => false);
  const seen = async (path, text) => { for (let i = 0; i < 12; i++) { if ((await html(path)).includes(text)) return true; await p.waitForTimeout(2200); } return false; };
  const file = async (color, name) => ({ name, mimeType: 'image/png', buffer: Buffer.from((await p.evaluate(c => { const v = document.createElement('canvas'); v.width = 2600; v.height = 1800; const x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 2600, 1800); return v.toDataURL('image/png').split(',')[1]; }, color)), 'base64') });

  const scripts = []; p.on('request', r => /staff-/.test(r.url()) && scripts.push(r.url()));
  await p.goto(B + '/calendar', { waitUntil: 'networkidle' });
  ok('Visitors never download the editing tools', !scripts.length && !(await p.locator('.staff-bar, .staff-add, .staff-tools').count()));
  await ctx.addCookies([{ name: '__Host-staff', value: cookie.split('=')[1], url: B.replace('http', 'https'), httpOnly: true, secure: true, sameSite: 'Strict' }]);
  await p.getByRole('button', { name: 'Staff sign in' }).click();
  await p.locator('.staff-bar').waitFor();
  ok('Signing in reveals the editing tools', await p.getByRole('button', { name: 'Add a date' }).isVisible());

  await p.getByRole('button', { name: 'Add a date' }).click();
  await p.getByRole('button', { name: 'Publish', exact: true }).click();
  ok('Empty fields are explained', await p.getByText('Please fill in “Title”.').isVisible() && await p.getByText('Please choose the first day.').isVisible());
  const add = async (title, kind, from, to, then) => {
    if (!(await p.locator('.staff-sheet').count())) await p.getByRole('button', { name: 'Add a date' }).click();
    await p.locator('.staff-sheet').getByLabel('Title').fill(title); await p.locator('.staff-sheet').getByLabel(kind).check(); await p.locator('.staff-sheet').getByLabel('First day').fill(from); if (to) await p.locator('.staff-sheet').getByLabel('Last day').fill(to);
    await p.locator('.staff-sheet').getByRole('button', { name: then, exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  };
  const year = new Date().getUTCFullYear() + 1;
  await add('Test opening day', 'Term dates', `${year}-01-12`, `${year}-04-08`, 'Save for later');
  ok('Saving says it is not public yet', await note('Visitors cannot see it until you publish'));
  ok('Staff see it marked as not published', await p.getByText('Not published yet').isVisible());
  ok('Visitors do not', !(await html('/calendar')).includes('Test opening day'));
  await p.getByRole('button', { name: 'As a visitor' }).click(); await p.locator('.staff-add').first().waitFor({ state: 'detached' }).catch(() => {});
  ok('“As a visitor” hides it and every control', !(await p.getByText('Test opening day').count()) && !(await p.locator('.staff-add, .staff-tools').count()));
  await p.getByRole('button', { name: 'Editing' }).click();
  await p.getByRole('button', { name: 'Publish (1)' }).click();
  await p.getByRole('button', { name: 'Publish this change' }).click();
  ok('Publishing reports success', await note('Published. Visitors will see it'));
  ok('Visitors now see the date', await seen('/calendar', 'Test opening day'));
  await add('Test examinations', 'Examinations', `${year}-03-15`, `${year}-03-19`, 'Publish');
  await add('Test sports day', 'School events', `${year}-02-20`, '', 'Publish');
  await add('Test public holiday', 'Holidays', `${year}-04-18`, '', 'Publish');
  await p.getByRole('button', { name: 'Edit date: Test sports day' }).click();
  await p.locator('.staff-sheet').getByLabel('Title').fill('Test sports morning');
  await p.locator('.staff-sheet').press('Escape');
  ok('Closing with unsaved work asks first', await p.getByText('Leave without saving your changes?').isVisible());
  await p.getByRole('button', { name: 'Keep editing' }).click();
  await p.locator('.staff-sheet').getByRole('button', { name: 'Publish', exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  ok('An edited date reaches visitors', await seen('/calendar', 'Test sports morning'));
  await p.getByRole('button', { name: 'Delete date: Test sports morning' }).click();
  await p.locator('.staff-sheet').getByRole('button', { name: 'Delete', exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  ok('A deletion waits for publishing', await p.getByText('Will be removed').isVisible() && (await html('/calendar')).includes('Test sports morning'));
  await p.getByRole('button', { name: 'Keep this date: Test sports morning' }).click(); await note('has been undone');
  ok('and can be undone', !(await p.getByText('Will be removed').count()));

  /* ---------- the calendar for visitors ---------- */
  await visitor.waitForTimeout(100);
  await visitor.goto(B + '/calendar', { waitUntil: 'networkidle' });
  ok('The calendar opens on the month of the next date', (await visitor.locator('.month h2').innerText()) === `January ${year}`);
  await visitor.getByRole('button', { name: 'Examinations' }).click();
  ok('Filters narrow the dates', await visitor.locator('.event').count() === 1);
  await visitor.getByRole('button', { name: 'All dates' }).click();
  await visitor.getByRole('button', { name: 'Next month' }).click(); await visitor.getByRole('button', { name: new RegExp(`^20 February ${year}`) }).click();
  ok('Choosing a day shows what is on', await visitor.locator('.event').count() === 2 && await visitor.getByText(`Showing 20 February ${year}`).isVisible());
  const wide = [];
  for (const w of [280, 320, 390, 600, 768, 1024, 1366]) { await visitor.setViewportSize({ width: w, height: 800 }); if (await visitor.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide.push(w); }
  ok('It fits every screen', !wide.length, wide.join());

  /* ---------- news ---------- */
  await p.goto(B + '/news', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Write a story' }).click();
  await p.locator('.staff-sheet').getByLabel('Headline').fill('Test: <b>Prize giving</b> & more'); await p.locator('.staff-sheet').getByLabel('Short summary').fill('A summary </script><script>window.bad=1</script>'); await p.locator('.staff-sheet').getByLabel('Story').fill('First part.\n\nSecond part.');
  await p.locator('#staff-photo').setInputFiles(await file('#805090', 'one.png')); await p.getByText('Photograph uploaded.').waitFor();
  await p.getByRole('button', { name: 'Preview' }).click();
  const at = '/news/test-b-prize-giving-b-more';
  await p.waitForURL('**' + at); await p.locator('.story-body p', { hasText: 'Second part.' }).waitFor();
  ok('Preview opens the unpublished story', await p.getByText('Not published yet').isVisible());
  ok('Its address does not exist for visitors yet', (await fetch(B + at)).status === 404);
  await p.getByRole('button', { name: 'Publish (1)' }).click(); await p.getByRole('button', { name: 'Publish this change' }).click(); await note('Published.');
  ok('The published story has its own page', await seen(at, 'Second part.') && (await fetch(B + at)).status === 200);
  await visitor.goto(B + at, { waitUntil: 'networkidle' });
  ok('Typed code is shown as text, never run', await visitor.evaluate(() => !window.bad) && (await visitor.locator('h1').innerText()).includes('<b>'));
  ok('Its title and sitemap entry follow', (await visitor.title()).startsWith('Test:') && (await html('/sitemap.xml')).includes(at));
  ok('Its photograph shows', await visitor.locator('.story > img').evaluate(i => i.decode().then(() => i.naturalWidth > 100)));
  ok('The home page lists it first', (await html('/')).indexOf(at) > 0);

  /* ---------- gallery ---------- */
  await p.goto(B + '/gallery', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Add a photograph' }).click();
  await p.locator('.staff-sheet').getByLabel('Caption').fill('Test photograph'); await p.locator('.staff-sheet').getByLabel('Description').fill('A plain square');
  await p.locator('#staff-photo').setInputFiles({ name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  ok('A file that is not a picture is explained', await p.getByText('could not be opened as a photograph').first().waitFor().then(() => true, () => false));
  await p.locator('#staff-photo').setInputFiles(await file('#336699', 'two.png')); await p.getByText('Photograph uploaded.').waitFor();
  await p.locator('.staff-sheet').getByRole('button', { name: 'Publish', exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  ok('A new photograph reaches visitors', await seen('/gallery', 'Test photograph'));
  const first = [...cms.docs.values()].find(d => d.caption === 'Test photograph').photo;
  ok('Uploads are made smaller', /-2200x1523-jpg$/.test(first), first);
  await p.getByRole('button', { name: 'Edit photograph: Test photograph' }).click();
  await p.locator('#staff-photo').setInputFiles(await file('#996633', 'three.png')); await p.getByText('Photograph uploaded.').waitFor();
  await p.locator('.staff-sheet').getByRole('button', { name: 'Publish', exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  const second = [...cms.docs.values()].find(d => d.caption === 'Test photograph').photo;
  ok('Replacing a photograph deletes the old file', second !== first && !cms.images.has(first) && cms.images.has(second));
  await p.getByRole('button', { name: 'Delete photograph: On the playground' }).click(); await p.locator('.staff-sheet').getByRole('button', { name: 'Delete', exact: true }).click(); await p.locator('.staff-sheet').waitFor({ state: 'detached' });
  await p.getByRole('button', { name: 'Publish (1)' }).click(); await p.getByRole('button', { name: 'Publish this change' }).click(); await note('Published.');
  for (let i = 0; i < 12 && (await html('/gallery')).includes('On the playground'); i++) await p.waitForTimeout(2200);
  ok('A deleted photograph leaves the gallery, including the original ones', !(await html('/gallery')).includes('On the playground'));

  /* ---------- when things go wrong ---------- */
  const edit = p.getByRole('button', { name: 'Edit photograph: Test photograph' });
  await edit.click(); await p.locator('.staff-sheet').getByLabel('Caption').fill('Mine');
  const target = [...cms.docs.values()].find(d => d.caption === 'Test photograph'); target._rev = 'changed-by-someone-else';
  await p.getByRole('button', { name: 'Save for later' }).click();
  ok('Two people cannot overwrite each other', await p.locator('.staff-problem', { hasText: 'Someone else has just changed this' }).waitFor().then(() => true, () => false));
  await p.reload({ waitUntil: 'networkidle' });
  cms.down = true;
  await edit.click(); await p.locator('.staff-sheet').getByLabel('Caption').fill('Kept while offline'); await p.getByRole('button', { name: 'Save for later' }).click();
  ok('A failed save says so and keeps the words', await p.locator('.staff-problem', { hasText: 'Nothing was saved' }).waitFor().then(() => true, () => false) && await p.locator('.staff-sheet').getByLabel('Caption').inputValue() === 'Kept while offline');
  await p.waitForTimeout(100);
  ok('Visitors keep the last published page if Sanity is down', (await html('/gallery')).includes('Test photograph'));
  cms.down = false;
  await ctx.clearCookies(); await p.getByRole('button', { name: 'Save for later' }).click();
  ok('An ended session asks for the password and keeps the words', await p.getByRole('heading', { name: 'Please sign in again' }).waitFor().then(() => true, () => false) && await p.locator('#staff-caption').inputValue() === 'Kept while offline');
  await p.locator('#staff-email').fill(EMAIL); await p.locator('#staff-password').fill(PASSWORD); await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.locator('.staff-sheet').first().waitFor({ state: 'detached' });
  ok('After signing in, the save goes through', [...cms.docs.values()].some(d => d.caption === 'Kept while offline'));

  /* ---------- changing the password ---------- */
  await p.waitForTimeout(Math.max(0, 61000 - (Date.now() - began))); // sign-ins are counted per minute
  const NEW = 'four plain garden words';
  ok('Signed out: the password cannot be changed', (await call('password', { body: { current: PASSWORD, next: NEW } })).status === 401);
  const before = (await ctx.cookies()).find(c => c.name === '__Host-staff').value;
  await p.getByRole('button', { name: 'Account' }).click(); await p.getByRole('button', { name: 'Change password' }).click();
  const sheet = p.locator('.staff-sheet'), change = sheet.getByRole('button', { name: 'Change password' });
  await p.locator('#staff-current').fill('not the password'); await p.locator('#staff-next').fill('short'); await p.locator('#staff-again').fill('other'); await change.click();
  ok('Short and mismatched passwords are explained', await sheet.getByText('at least 12 characters').count() > 0 && await sheet.getByText('not the same as the new password').isVisible());
  await p.locator('#staff-next').fill(NEW); await p.locator('#staff-again').fill(NEW); await change.click();
  ok('The present password is needed', await sheet.getByText('This is not the password you use now.').waitFor().then(() => true, () => false));
  await p.locator('#staff-current').fill(PASSWORD); await change.click();
  ok('The password can be changed', await note('Password changed.'));
  await p.reload({ waitUntil: 'networkidle' });
  ok('Whoever changed it stays signed in', await p.locator('.staff-bar').isVisible());
  ok('Everybody else is signed out', (await call('content', { method: 'GET', cookie: `__Host-staff=${before}` })).status === 401);
  ok('The old password no longer works', (await call('login', { body: { email: EMAIL, password: PASSWORD } })).status === 401);
  ok('The new password works', (await call('login', { body: { email: EMAIL, password: NEW } })).status === 200);
  ok('The password never reaches Sanity', !JSON.stringify([...cms.docs.values()]).includes(NEW));

  await p.getByRole('button', { name: 'Account' }).click(); await p.getByRole('button', { name: 'Sign out' }).click(); await p.locator('.staff-bar').waitFor({ state: 'detached' }); await p.waitForLoadState('networkidle');
  ok('Signing out removes the tools', !(await p.locator('.staff-bar, .staff-tools, .staff-add').count()) && await p.getByRole('button', { name: 'Staff sign in' }).isVisible());
  let tries = 0; while (tries < 12 && (await call('login', { body: { email: EMAIL, password: 'guess' + tries } })).status !== 429) tries++;
  ok('Guessing passwords is slowed down', tries < 12, tries);
  ok('No page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
} catch (err) { failed++; console.log('  ✗ FAIL stopped early:', err.message.slice(0, 700)); console.log(worker.log.slice(-900)); }
stop();
console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
process.exit(failed ? 1 : 0);
