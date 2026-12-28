/* End-to-end tests for the public website, run in a real browser against the
   real Worker runtime. WhatsApp itself is replaced by a stand-in page.

   Setup (each in its own terminal):
     1. npm run build:phase1
     2. npx wrangler dev --local --port 4195
     3. npm run test:site */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const B = process.env.SITE_BASE || 'http://127.0.0.1:4195';
const PAGES = ['/', '/about', '/academics', '/admissions', '/student-life', '/gallery', '/calendar', '/news', '/news/new-website', '/news/how-to-enquire', '/news/the-milestone-uniform', '/contact', '/privacy', '/terms'];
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
ok('Menu shows all pages', await menu.locator('nav a').count() === 9);
await phone.keyboard.press('Escape');
await menu.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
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
ok('A visited page opens offline', (await off.locator('h1').textContent().catch(() => '')) === 'Our school');

/* ---------- light and dark ---------- */
const BG = { light: 'rgb(245, 240, 250)', dark: 'rgb(23, 16, 32)' };
const look = p => p.evaluate(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor, bar: document.querySelector('meta[name=theme-color]').content, saved: localStorage.getItem('theme') }));
const is = (s, theme, saved) => s.theme === theme && s.bg === BG[theme] && s.saved === saved;
for (const device of ['light', 'dark']) {
  const c = await browser.newContext({ colorScheme: device, viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const p = watch(await c.newPage());
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  ok(`First visit follows a ${device} device`, is(await look(p), device, null));
  const other = device === 'light' ? 'dark' : 'light';
  await p.locator('.header .theme-btn').click();
  const box = p.locator('.header .theme-pop');
  ok('The header button offers Light, Dark and System default', (await box.getByRole('button').allTextContents()).join() === 'Light,Dark,System default');
  ok('The current choice is marked', await box.getByRole('button', { name: 'System default' }).getAttribute('aria-pressed') === 'true');
  await box.getByRole('button', { name: other === 'dark' ? 'Dark' : 'Light' }).click();
  await p.waitForFunction(t => document.documentElement.dataset.theme === t, other);
  ok(`Choosing ${other} applies and is saved`, is(await look(p), other, other));
  const wrong = [];
  for (const path of PAGES) { await p.goto(B + path, { waitUntil: 'domcontentloaded' }); if (!is(await look(p), other, other)) wrong.push(path); }
  ok(`${other} stays on every page`, !wrong.length, wrong.join());
  // the theme must be set before anything can be painted: with the app's script blocked it still is
  await p.route('**/assets/*.js', r => r.abort());
  const seen = errors.length; await p.goto(B + '/about'); errors.length = seen;
  ok('No flash: the theme is set before the app loads', (await look(p)).theme === other);
  await p.unroute('**/assets/*.js'); await p.goto(B + '/', { waitUntil: 'networkidle' });
  const dock = p.locator('.dock');
  await dock.getByRole('button', { name: 'Change colour theme' }).click();
  await dock.getByRole('button', { name: 'System default' }).click();
  await p.waitForFunction(t => document.documentElement.dataset.theme === t, device);
  ok('System default follows the device again', is(await look(p), device, null));
  await p.emulateMedia({ colorScheme: other });
  await p.waitForFunction(t => document.documentElement.dataset.theme === t, other);
  ok('A change on the device is followed at once', (await look(p)).theme === other);
  await dock.getByRole('button', { name: 'Change colour theme' }).click();
  await p.keyboard.press('Escape');
  ok('Escape closes the choices', await p.locator('.theme-pop').count() === 0);
  await c.close();
}
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = watch(await c.newPage()), tab = watch(await c.newPage());
  await p.goto(B + '/contact', { waitUntil: 'networkidle' }); await tab.goto(B + '/about', { waitUntil: 'networkidle' });
  await p.bringToFront();
  await p.getByRole('button', { name: 'Menu' }).click();
  await p.locator('.menu').getByRole('button', { name: 'Dark' }).click();
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  ok('The phone menu changes the theme', is(await look(p), 'dark', 'dark'));
  await tab.waitForFunction(() => document.documentElement.dataset.theme === 'dark', null, { timeout: 3000 }).catch(() => {});
  ok('Other open tabs change too', (await look(tab)).theme === 'dark');
  await p.getByRole('button', { name: 'Close' }).click();
  ok('The floating WhatsApp button opens the school number', (await p.locator('.dock-wa').getAttribute('href')).includes(NUMBER));
  await p.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await p.waitForFunction(() => document.querySelector('.dock').style.getPropertyValue('--read') > 0.98);
  ok('The scroll ring is full at the bottom', true);
  await p.getByRole('button', { name: 'Back to the top' }).click();
  await p.waitForFunction(() => scrollY === 0);
  ok('The scroll button returns to the top', true);
  await c.close();
}

/* ---------- motion ---------- */
{
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const p = watch(await c.newPage());
  const hidden = () => p.evaluate(() => [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight * .8 && r.bottom > 0 && (getComputedStyle(e).opacity === '0' || e.matches('[data-rv]:not([data-in])')); }).map(e => e.className || e.tagName));
  await p.addInitScript(() => { window.shift = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.shift += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
  await p.goto(B + '/', { waitUntil: 'networkidle' });
  await p.waitForSelector('[data-rv]', { state: 'attached' });
  ok('Nothing on the first screen waits for a scroll', !(await hidden()).filter(x => !/hero/.test(x)).length, (await hidden()).join());
  const stuck = [];
  for (let y = 0; y < await p.evaluate(() => document.documentElement.scrollHeight); y += 600) {
    await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(170);
  }
  await p.waitForTimeout(1500);
  stuck.push(...await p.evaluate(() => [...document.querySelectorAll('[data-rv]')].map(e => e.className || e.tagName)));
  ok('Every reveal finishes and cleans up after itself', !stuck.length, stuck.join());
  ok('Motion never shifts the layout', await p.evaluate(() => window.shift) < 0.01, await p.evaluate(() => window.shift));

  await p.reload({ waitUntil: 'networkidle' });
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await p.waitForTimeout(300);
  await p.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await p.waitForFunction(() => !document.querySelector('[data-rv]'), null, { timeout: 4000 }).catch(() => {});
  ok('A jump down the page leaves nothing hidden behind', await p.evaluate(() => !document.querySelector('[data-rv]')));

  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await p.locator('.header-in > .menu-btn').click();
  const big = p.locator('dialog.menu'); await p.waitForTimeout(1300);
  ok('The full-screen menu opens on a computer too', await big.isVisible() && (await big.boundingBox()).height === 900);
  ok('Focus starts on the menu and Tab stays inside it', await big.evaluate(d => document.activeElement === d));
  await p.keyboard.press('Tab');
  ok('Tab goes to its first link', await big.evaluate(d => d.contains(document.activeElement) && document.activeElement.matches('a')));
  ok('Its decoration never makes it scroll', await big.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth));
  await big.getByRole('button', { name: 'Close' }).click(); await p.waitForTimeout(150);
  ok('Closing plays before the menu goes', await big.evaluate(d => d.open && 'closing' in d.dataset));
  await big.waitFor({ state: 'hidden' });
  ok('The page is handed back after closing', !(await big.evaluate(d => 'closing' in d.dataset)));

  // through the menu, then back and forward
  await p.locator('.header-in > .menu-btn').click();
  await big.getByRole('link', { name: 'Academics' }).click();
  await p.waitForURL('**/academics'); await p.waitForLoadState('networkidle');
  ok('The next page knows the curtain is lifting', await p.evaluate(() => document.documentElement.classList.contains('arriving')));
  await p.goBack(); await p.waitForURL(u => u.pathname === '/'); await p.waitForTimeout(900);
  const clean = () => p.evaluate(() => !document.querySelector('dialog[open]') && !/leaving|curtain-out/.test(document.documentElement.className) && getComputedStyle(document.querySelector('main')).opacity === '1');
  ok('Back returns a clean page', await clean());
  await p.goForward(); await p.waitForURL('**/academics'); await p.waitForTimeout(900);
  ok('Forward does too', await clean());
  await p.goto(B + '/about', { waitUntil: 'networkidle' });
  ok('Opening an address directly has no curtain', await p.evaluate(() => !document.documentElement.classList.contains('arriving')));
  await c.close();

  const quiet = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' });
  const q = watch(await quiet.newPage());
  await q.goto(B + '/', { waitUntil: 'networkidle' }); await q.waitForTimeout(500);
  ok('Reduced motion: nothing is hidden or moving', await q.evaluate(() => !document.querySelector('[data-rv]') && !document.getAnimations().length));
  await q.getByRole('button', { name: 'Menu' }).click(); await q.getByRole('button', { name: 'Close' }).click();
  ok('Reduced motion: the menu closes at once', !(await q.locator('dialog.menu').evaluate(d => d.open)));
  await quiet.close();

  // a browser without page-to-page transitions
  const old = await browser.newContext({ serviceWorkers: 'block' });
  await old.addInitScript(() => { delete window.CSSViewTransitionRule; });
  const o = watch(await old.newPage());
  await o.goto(B + '/about', { waitUntil: 'networkidle' });
  await o.locator('.footer').getByRole('link', { name: 'Academics' }).click();
  await o.waitForTimeout(80); 
  ok('Older browsers draw the curtain too', await o.evaluate(() => document.documentElement.classList.contains('curtain-out')).catch(() => false));
  await o.waitForURL('**/academics'); await o.waitForLoadState('networkidle');
  ok('and it lifts on the next page', await o.evaluate(() => document.documentElement.classList.contains('curtain-in') && !sessionStorage.getItem('curtain')));
  await old.close();
}

{
  // floating buttons, the header and the photo viewer on awkward screens
  const wrong = [];
  await Promise.all([[280, 653], [320, 568], [360, 640], [360, 740], [390, 844], [667, 375], [717, 512], [768, 1024], [1024, 768]].map(async ([width, height]) => {
    const c = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const p = watch(await c.newPage());
    await p.goto(B + '/', { waitUntil: 'networkidle' });
    const at = `${width}x${height}`;
    wrong.push(...await p.evaluate(at => {
      const box = e => e.getBoundingClientRect(), shown = q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility({ visibilityProperty: true }));
      const out = shown('.dock .theme-btn, .dock-wa').flatMap(d => shown('.hero a, .hero button, .header-in a, .header-in button').filter(e => {
        const a = box(d), b = box(e); return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      })).map(e => `${at} covered: ${e.textContent}`);
      const icon = shown('.header-theme')[0], menu = shown('.header-in > .menu-btn')[0];
      if (icon && box(menu).left - box(icon).right > 40) out.push(`${at} theme icon adrift`);
      return out;
    }, at));
    await p.goto(B + '/gallery', { waitUntil: 'networkidle' });
    if (await p.locator('.header-cta').isVisible() && (await p.locator('.header-cta span').boundingBox()).height > 30) wrong.push(`${at} header button wraps`);
    await p.locator('.gal button').first().click();
    const rows = await p.locator('.lightbox-bar button').evaluateAll(b => new Set(b.map(e => Math.round(e.getBoundingClientRect().top))).size);
    if (rows !== 1) wrong.push(`${at} photo buttons on ${rows} lines`);
    await c.close();
  }));
  ok('Nothing is covered, cramped or adrift on awkward screens', !wrong.length, wrong.join('; '));
}

ok('No console errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
process.exit(failed ? 1 : 0);
