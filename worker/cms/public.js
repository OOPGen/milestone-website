/* Pages that show staff content are drawn here, so visitors and search engines
   get what is published now without a new release of the website. Until Sanity
   is connected, the prebuilt files are served exactly as before. */
import { SETUP_ID, assemble, pair, startingContent, today } from '../../src/content/cms.js';
import { render, sitemap } from '../../src/site/entry-server.jsx';
import { imageBase, published } from './sanity.js';

const FRESH = 20e3; // ms before asking Sanity again
let last = null; // { at, docs, pages }
let shell = null;

export const forget = () => { if (last) last.at = 0; };
export const isContentPage = path => ['/', '/news', '/gallery', '/calendar', '/sitemap.xml'].includes(path) || path.startsWith('/news/');
const connected = env => Boolean(env.SANITY_PROJECT_ID && env.SANITY_TOKEN);

async function content(env) {
  if (!last || Date.now() - last.at > FRESH) {
    try { last = { at: Date.now(), docs: await published(env), pages: new Map() }; } catch (err) {
      console.error('cms: using the last known content:', err.message);
      // Never fall back to the built-in content here: it may hold a photograph
      // or story that staff have since taken down.
      if (!last) return { posts: [], events: [], gallery: [], today: today(), offline: true };
    }
  }
  return last.docs.some(d => d._id === SETUP_ID) ? assemble(pair(last.docs), { imageBase: imageBase(env) }) : startingContent(today());
}

export async function page(request, env, path) {
  if (!connected(env) || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
  const url = new URL(request.url);
  if (url.pathname !== '/' && url.pathname.endsWith('/')) return Response.redirect(url.origin + path + url.search, 307);

  const now = await content(env);
  if (path === '/sitemap.xml') return new Response(sitemap(now), { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=300' } });

  if (!shell) {
    const res = await env.ASSETS.fetch(new URL('/shell', url));
    if (!res.ok) return env.ASSETS.fetch(request);
    shell = { text: await res.text(), headers: [...res.headers].filter(([k]) => /^(x-|referrer|permissions|strict)/i.test(k)) };
  }
  // drawing a page takes work, so each is kept until the content is read again
  const kept = last?.pages.get(path);
  const { head, html, status } = kept || render(path, now);
  if (!kept && last && status === 200) last.pages.set(path, { head, html, status });
  const data = `<script id="content" type="application/json">${JSON.stringify(now).replace(/</g, '\\u003c')}</script>`;
  const body = shell.text.replace('<!--head-->', () => head).replace('<!--page-->', () => html).replace('</body>', () => `${data}</body>`);
  const headers = new Headers(shell.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  return new Response(request.method === 'HEAD' ? null : body, { status: now.offline && path !== '/' ? 503 : status, headers });
}
