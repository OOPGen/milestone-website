/* Renders every public page to its own HTML file.

   build: after Vite writes dist/index.html (used here as the template), each
          route in src/site/routes.jsx is rendered to dist/<route>.html, plus
          404.html, sitemap.xml and robots.txt.
   dev:   the same rendering happens per request, so `npm run dev` matches. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const ENTRY = 'src/site/entry-server.jsx';
const fill = (template, { head, html }) =>
  template.replace('<!--head-->', () => head).replace('<!--page-->', () => html);

export default function prerender() {
  let config;
  return {
    name: 'milestone-prerender',
    configResolved(c) { config = c; },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost').pathname;
        if (req.method !== 'GET' || !(req.headers.accept || '').includes('text/html')) return next();
        try {
          const app = await server.ssrLoadModule('/' + ENTRY);
          if (!app.isRoute(url) && fs.existsSync(path.join(config.root, url))) return next();
          const template = await server.transformIndexHtml(url, fs.readFileSync(path.join(config.root, 'index.html'), 'utf8'));
          res.statusCode = app.isRoute(url) ? 200 : 404;
          res.setHeader('Content-Type', 'text/html');
          res.end(fill(template, app.render(url)));
        } catch (err) { next(err); }
      });
    },

    async closeBundle() {
      if (config.command !== 'build') return;
      const out = path.resolve(config.root, config.build.outDir);
      const cache = path.join(config.root, 'node_modules/.cache/prerender');
      await build({
        configFile: false, root: config.root, logLevel: 'warn', publicDir: false, plugins: [react()],
        build: { ssr: ENTRY, outDir: cache, emptyOutDir: true },
      });
      const app = await import(pathToFileURL(path.join(cache, 'entry-server.js')).href + `?t=${Date.now()}`);
      const template = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
      const write = (name, text) => {
        const file = path.join(out, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
      };
      for (const p of [...app.paths, '/404']) write(p === '/' ? 'index.html' : `${p.slice(1)}.html`, fill(template, app.render(p)));
      write('shell.html', template); // the Worker fills this in with content from Sanity
      write('sitemap.xml', app.sitemap());
      write('robots.txt', app.robots());
      console.log(`✓ prerendered ${app.paths.length} pages`);
    },
  };
}
