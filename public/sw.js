/* Service worker: the site stays readable on a poor connection.

   Pages are network-first, so visitors always get current content when online
   and the last copy they saw when offline. Fingerprinted assets, photos and
   fonts are cache-first. API calls and account pages are never stored.

   Change VERSION to discard everything cached by an earlier release. (This
   also clears the cache-first copy of the previous website.) */
const VERSION = 'milestone-v7';
const PAGES = /^\/(about|academics|admissions|student-life|gallery|calendar|news(\/[\w-]+)?|contact|privacy|terms)?$/;
const ASSETS = /^\/(assets|img|fonts)\//;

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(['/', '/contact'])).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

const store = (request, response) => {
  if (response.ok && !response.redirected) {
    const copy = response.clone();
    caches.open(VERSION).then(c => c.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (ASSETS.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => store(e.request, r))));
  } else if (e.request.mode === 'navigate' && PAGES.test(url.pathname)) {
    e.respondWith(fetch(e.request).then(r => store(url.pathname, r))
      .catch(async () => (await caches.match(url.pathname)) || (await caches.match('/')) || Response.error()));
  }
});

self.addEventListener('push', e => {
  let data = { title: 'Milestone Junior Level Up Academy', body: 'There is a new announcement from the school.' };
  try { data = { ...data, ...e.data.json() }; } catch { /* keep the default text */ }
  e.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: '/app-icon-192.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/news'));
});
