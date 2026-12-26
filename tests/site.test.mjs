/* End-to-end tests for the public website, run in a real browser against the
   real Worker runtime. WhatsApp itself is replaced by a stand-in page.

   Setup (each in its own terminal):
     1. npm run build:phase1
     2. npx wrangler dev --local --port 4195
     3. npm run test:site */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const B = process.env.SITE_BASE || 'http://127.0.0.1:4195';
const PAGES = ['/', '/about', '/academics', '/admissions', '/student-life', '/gallery', '/news', '/news/new-website', '/news/how-to-enquire', '/news/the-milestone-uniform', '/contact', '/privacy', '/terms'];
let failed = 0;
const ok = (name, pass, detail = '') => { if (!pass) failed++; console.log(`${pass ? '  +' : '  ✗ FAIL'} ${name}${pass || !detail ? '' : ` (${detail})`}`); };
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

/* ---------- forms: each opens WhatsApp with the answers ---------- */
const NUMBER = readFileSync(new URL('../src/siteConfig.js', import.meta.url), 'utf8').match(/whatsappDigits: '(\d+)'/)[1];
await ctx.route('https://wa.me/**', r => r.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
let opened = 0; ctx.on('page', () => opened++);
const submit = async () => {
  const [tab] = await Promise.all([ctx.waitForEvent('page'), page.locator('form.form button[type=submit]').click()]);
  await tab.waitForURL('https://wa.me/**'); const url = new URL(tab.url()); await tab.close();
  return { to: url.pathname.slice(1), text: url.searchParams.get('text') };
};
await page.goto(B + '/admissions', { waitUntil: 'networkidle' });
const form = page.locator('form.form');
await form.locator('button[type=submit]').click();
ok('Empty form shows errors and opens nothing', await form.locator('.error').count() === 4 && opened === 0, await form.locator('.error').count());
ok('Focus goes to the first error', await page.evaluate(() => document.activeElement.name) === 'parent');
await page.getByLabel('Your name').fill('Test Parent');
await page.getByLabel('Child’s first name').fill('Test');
await page.getByLabel('Child’s age or class').fill('4 years old');
await page.getByLabel('Anything you would like').fill('Fees & times? 100% sure #1\nThank you 😀');
await form.locator('[name=consent]').check();
const sent = await submit();
ok('Enquiry goes to the school number', sent.to === NUMBER, sent.to);
ok('Enquiry carries every answer intact', ['My name: Test Parent', 'Child’s first name: Test', '4 years old', 'Fees & times? 100% sure #1\nThank you 😀'].every(s => sent.text.includes(s)), sent.text);
const note = page.locator('.form-sent');
ok('Page says the parent must still press send', (await note.innerText()).includes('only when you press send'));
ok('Page offers the link again', new URL(await note.getByRole('link', { name: 'Open it here' }).getAttribute('href')).searchParams.get('text') === sent.text);
await page.getByRole('button', { name: 'Change my message' }).click();
ok('Answers are kept for changes', await page.getByLabel('Your name').inputValue() === 'Test Parent');

await page.goto(B + '/contact', { waitUntil: 'networkidle' });
await page.getByLabel('Your name').fill('Visitor'); await page.getByLabel('Your message').fill('Hello there');
await page.locator('[name=consent]').check();
const msg = await submit();
ok('Contact form opens WhatsApp too', msg.to === NUMBER && msg.text.includes('Message: Hello there'));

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
