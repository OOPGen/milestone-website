/* End-to-end tests for the public website, run in a real browser against the
   real Worker runtime, with a local stand-in for the email provider.

   Setup (each in its own terminal):
     1. npm run build:phase1
     2. npm run test:mock
     3. npx wrangler dev --local --port 4195 --var RESEND_API_KEY:test \
          --var RESEND_API_BASE:http://127.0.0.1:4199 --var RATE_LIMIT_MAX:500
     4. npm run test:site */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const B = process.env.SITE_BASE || 'http://127.0.0.1:4195';
const PAGES = ['/', '/about', '/academics', '/admissions', '/student-life', '/gallery', '/news', '/news/new-website', '/news/how-to-enquire', '/news/the-milestone-uniform', '/contact', '/privacy', '/terms'];
// enquiries must reach the inbox that wrangler.toml names
const INBOX = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8').match(/^ENQUIRY_TO = "(.+)"/m)?.[1];
let failed = 0;
const ok = (name, pass, detail = '') => { if (!pass) failed++; console.log(`${pass ? '  +' : '  ✗ FAIL'} ${name}${pass || !detail ? '' : ` (${detail})`}`); };
const mock = p => fetch('http://127.0.0.1:4199' + p);
const mailbox = async () => (await mock('/__received')).json();
const get = p => fetch(B + p, { redirect: 'manual' });

/* ---------- serving ---------- */
for (const [p, status] of [['/nope', 404], ['/news/nope', 404], ['/admin', 404], ['/login.html', 404], ['/api/nope', 404], ['/sitemap.xml', 200], ['/robots.txt', 200], ['/manifest.webmanifest', 200], ['/sw.js', 200], ['/img/social.jpg', 200]]) {
  const r = await get(p); ok(`${p} returns ${status}`, r.status === status, r.status);
}
const old = await get('/privacy.html');
ok('Old /privacy.html address redirects', old.status >= 300 && old.status < 400 && old.headers.get('location').endsWith('/privacy'), old.status);
const map = await (await get('/sitemap.xml')).text();
ok('Sitemap lists every page', PAGES.every(p => map.includes(`${p}</loc>`)));

const browser = await chromium.launch();
const errors = [];
const watch = page => {
  page.on('console', m => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
  page.on('pageerror', e => errors.push(`${page.url()} ${e.message}`));
  return page;
};
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });

/* ---------- every page ---------- */
const titles = new Set(), descriptions = new Set(), links = new Set();
await Promise.all(PAGES.map(async p => {
  const page = watch(await ctx.newPage());
  const res = await page.goto(B + p, { waitUntil: 'networkidle' });
  const info = await page.evaluate(async () => {
    const imgs = [...document.images];
    imgs.forEach(i => { i.loading = 'eager'; });
    await Promise.all(imgs.map(i => i.decode().catch(() => {})));
    const levels = [...document.querySelectorAll('main :is(h1,h2,h3)')].map(h => +h.tagName[1]);
    return {
      title: document.title, description: document.querySelector('meta[name=description]')?.content,
      og: ['title', 'description', 'url', 'image'].every(k => document.querySelector(`meta[property="og:${k}"]`)?.content),
      canonical: document.querySelector('link[rel=canonical]')?.href,
      broken: imgs.filter(i => !i.naturalWidth).map(i => i.src), noAlt: imgs.filter(i => !i.hasAttribute('alt')).length,
      h1: document.querySelectorAll('h1').length, skips: levels.some((l, i) => i && l - levels[i - 1] > 1),
      links: [...document.querySelectorAll('a')].map(a => a.getAttribute('href')),
      unnamed: [...document.querySelectorAll('a,button')].filter(e => !(e.innerText || e.getAttribute('aria-label') || e.textContent).trim() && !e.closest('[aria-hidden]') && !e.hasAttribute('aria-hidden')).length,
      ids: (ids => ids.length - new Set(ids).size)([...document.querySelectorAll('[id]')].map(e => e.id)),
    };
  });
  titles.add(info.title); descriptions.add(info.description);
  info.links.forEach(l => links.add(l));
  const unfinished = await page.evaluate(() => /to be (added|confirmed)|coming soon|\bTBC\b/i.test(document.body.innerText));
  const bad = [unfinished && 'placeholder text', res.status() !== 200 && 'status', !info.og && 'og', !info.canonical && 'canonical', info.broken.length && 'broken images', info.noAlt && 'missing alt', info.h1 !== 1 && 'h1 count', info.skips && 'heading order', info.unnamed && 'unnamed control', info.ids && 'duplicate ids'].filter(Boolean);
  ok(`${p} is sound`, !bad.length, bad.join(', '));
  await page.close();
}));
ok('Page titles are unique', titles.size === PAGES.length);
ok('Descriptions are unique', descriptions.size === PAGES.length);
ok('No empty links', ![...links].some(l => !l || l === '#'));
for (const l of [...links].filter(l => l.startsWith('/'))) {
  const [path, hash] = l.split('#');
  const r = await get(path); const body = await r.text();
  if (r.status !== 200 || (hash && !body.includes(`id="${hash}"`))) ok(`Link ${l} works`, false, r.status);
}
ok(`All ${links.size} distinct links checked`, true);

/* ---------- layout at common widths ---------- */
await Promise.all([320, 360, 390, 430, 600, 768, 900, 1024, 1180, 1280, 1366, 1440, 1920].map(async width => {
  const page = await ctx.newPage(); await page.setViewportSize({ width, height: 800 });
  const wide = [], clash = [];
  for (const p of PAGES) {
    await page.goto(B + p);
    if (await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      // text or controls pushed past the screen edge would be clipped silently
      return document.documentElement.scrollWidth > w || [...document.querySelectorAll('main :is(h1,h2,h3,p,a,button,input,textarea), header a, footer a')].some(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.sr,.trap') && (r.right > w + 1 || r.left < -1); });
    })) wide.push(p);
  }
  // the school name, menu links and buttons must not run into each other
  await page.goto(B + '/');
  clash.push(...await page.evaluate(() => {
    const parts = [...document.querySelectorAll('.header-in :is(.logo-type b, .nav a, .header-cta, .menu-btn)')].map(e => [e.innerText, e.getBoundingClientRect()]).filter(([, r]) => r.width);
    return parts.slice(1).filter(([, r], i) => r.left < parts[i][1].right + 4).map(([t]) => t);
  }));
  ok(`Header items stay apart at ${width}px`, !clash.length, clash.join(', '));
  ok(`No sideways overflow at ${width}px`, !wide.length, wide.join(' ')); await page.close();
}));

/* ---------- mobile menu ---------- */
const phone = watch(await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage());
await phone.goto(B + '/', { waitUntil: 'networkidle' });
await phone.getByRole('button', { name: 'Menu' }).click();
const menu = phone.locator('dialog.menu');
ok('Menu opens', await menu.isVisible());
ok('Menu shows all pages', await menu.locator('nav a').count() === 8);
await phone.keyboard.press('Escape');
ok('Escape closes the menu', !(await menu.evaluate(d => d.open)));
await phone.getByRole('button', { name: 'Menu' }).click();
await menu.getByRole('link', { name: 'Gallery' }).click();
await phone.waitForURL('**/gallery');
ok('Menu navigates', true);
ok('Active page is marked', await phone.locator('.menu [aria-current=page]').textContent() === 'Gallery');

/* ---------- gallery ---------- */
const page = watch(await ctx.newPage());
await page.goto(B + '/gallery', { waitUntil: 'networkidle' });
const all = await page.locator('.gal li').count();
await page.getByRole('button', { name: 'Our team' }).click();
ok('Filter narrows the gallery', await page.locator('.gal li').count() === 2);
await page.getByRole('button', { name: 'All photographs' }).click();
ok('Filter resets', await page.locator('.gal li').count() === all);
await page.locator('.gal button').first().click();
const box = page.locator('dialog.lightbox');
ok('Lightbox opens', await box.isVisible() && (await box.innerText()).includes(`1 of ${all}`));
await page.keyboard.press('ArrowRight');
ok('Arrow key moves on', (await box.innerText()).includes(`2 of ${all}`));
await box.getByRole('button', { name: 'Previous' }).click(); await box.getByRole('button', { name: 'Previous' }).click();
ok('Previous wraps round', (await box.innerText()).includes(`${all} of ${all}`));
await page.keyboard.press('Escape');
ok('Escape closes the lightbox', !(await box.evaluate(d => d.open)));
ok('Focus returns to the photo', await page.evaluate(() => !!document.activeElement.closest('.gal')));

/* ---------- forms ---------- */
await mock('/__reset'); await mock('/__mode/ok');
await page.goto(B + '/admissions', { waitUntil: 'networkidle' });
const form = page.locator('form.form'), send = form.locator('button[type=submit]');
await send.click();
ok('Empty form shows errors', await form.locator('.error').count() === 5, await form.locator('.error').count());
ok('Focus goes to the first error', await page.evaluate(() => document.activeElement.name) === 'parent');
await page.getByLabel('Your name').fill('Test Parent');
await page.getByLabel('Email address').fill('not-an-email');
await page.getByLabel('Child’s first name').fill('Test');
await page.getByLabel('Child’s age or class').fill('4 years old');
await form.locator('[name=consent]').check();
await send.click();
ok('Bad email is refused', (await form.locator('.error').innerText()).includes('valid email') && (await mailbox()).length === 0);
await page.getByLabel('Email address').fill('parent@example.com');

const networkErrors = errors.length; // the failures below log expected console errors
await mock('/__mode/fail'); await send.click();
await form.locator('.form-failed').waitFor();
ok('Failure is reported honestly', (await form.locator('.form-failed').innerText()).includes('has not received it'));
ok('Answers survive a failure', await page.getByLabel('Your name').inputValue() === 'Test Parent');
const wa = await form.getByRole('link', { name: 'Send it on WhatsApp instead' }).getAttribute('href');
ok('WhatsApp fallback carries the answers', decodeURIComponent(wa).includes('4 years old'));
errors.length = networkErrors;

await mock('/__mode/slow'); await send.click();
ok('Button shows loading state', await send.isDisabled() && (await send.innerText()) === 'Sending…');
await page.locator('.form-sent').waitFor();
const mail = await mailbox();
ok('Success appears after delivery', mail.length === 1 && mail[0].to[0] === INBOX && mail[0].reply_to === 'parent@example.com');
await mock('/__mode/ok');

await page.goto(B + '/contact', { waitUntil: 'networkidle' });
await page.getByLabel('Your name').fill('Visitor'); await page.getByLabel('Email address').fill('v@example.com'); await page.getByLabel('Your message').fill('Hello <b>there</b>');
await page.locator('[name=consent]').check(); await page.getByRole('button', { name: 'Send message' }).dblclick().catch(() => {});
await page.locator('.form-sent').waitFor();
const mail2 = await mailbox();
ok('Contact form delivers once, even on a double click', mail2.length === 2, mail2.length);
ok('Submitted markup is escaped in the email', mail2.at(-1).html.includes('&lt;b&gt;'));
await page.getByRole('button', { name: 'Send another message' }).click();
await page.getByLabel('Your name').fill('Bot'); await page.getByLabel('Email address').fill('b@example.com'); await page.getByLabel('Your message').fill('spam'); await page.locator('[name=consent]').check();
await page.evaluate(() => { const f = document.querySelector('form.form'); f.elements.website.value = 'x'; f.requestSubmit(); });
await page.locator('.form-sent').waitFor();
ok('Honeypot messages are dropped', (await mailbox()).length === 2);

/* ---------- without JavaScript, and offline ---------- */
const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
await plain.goto(B + '/about');
ok('Pages read without JavaScript', await plain.getByRole('heading', { name: 'What we value' }).isVisible());
const swCtx = await browser.newContext(); const off = await swCtx.newPage();
await off.goto(B + '/'); await off.evaluate(() => navigator.serviceWorker.ready); await off.waitForTimeout(500);
await off.goto(B + '/about', { waitUntil: 'networkidle' }); await swCtx.setOffline(true);
await off.reload().catch(() => {});
ok('A visited page opens offline', (await off.locator('h1').textContent().catch(() => '')) === 'About Milestone');

ok('No console errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
process.exit(failed ? 1 : 0);
