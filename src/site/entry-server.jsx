import React from 'react';
import { renderToString } from 'react-dom/server';
import { App, allRoutes, findRoute } from './routes.jsx';
import { startingContent } from '../content/cms.js';
import { site, contact } from '../siteConfig.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function head(route) {
  const title = route.path === '/' ? route.title : `${route.title} | ${site.name}`;
  const url = site.url + (route.path === '/' ? '/' : route.path);
  const image = `${site.url}/img/social.jpg`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(route.description)}">`,
    !route.hidden && `<link rel="canonical" href="${url}">`,
    (route.hidden || !site.searchable) && '<meta name="robots" content="noindex">',
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:type" content="${route.type || 'website'}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(route.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(`Pupils of ${site.name} in grey and purple tracksuits`)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ];
  if (route.path === '/') {
    // Only facts already shown on the site. Add the street address once confirmed.
    const data = {
      '@context': 'https://schema.org', '@type': 'School', name: site.name, url,
      telephone: contact.phoneHref.replace('tel:', ''), image,
      address: { '@type': 'PostalAddress', streetAddress: '1838 Raylands', addressLocality: 'Gweru', addressCountry: 'ZW' },
    };
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
  }
  return tags.filter(Boolean).join('\n');
}

const start = startingContent();
export const paths = allRoutes(start).map(r => r.path);
export const isRoute = p => !findRoute(p, start).hidden;

export function render(path, content = start) {
  const route = findRoute(path, content);
  return { head: head(route), html: renderToString(<App path={path} content={content} />), status: route.hidden ? 404 : 200 };
}

export const sitemap = (content = start) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allRoutes(content).map(r => r.path).map(p => `  <url><loc>${site.url}${p}</loc></url>`).join('\n')}\n</urlset>\n`;

export const robots = () =>
  ['User-agent: *', 'Allow: /', ...['/api/', '/admin', '/parent', '/login', '/accept-invitation'].map(p => `Disallow: ${p}`), '', `Sitemap: ${site.url}/sitemap.xml`, ''].join('\n');
