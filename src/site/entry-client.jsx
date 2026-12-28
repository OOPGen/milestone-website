import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App } from './routes.jsx';
import { startingContent } from '../content/cms.js';
import { watchTheme } from './theme.js';
import { startMotion } from './motion.js';

// the Worker sends what is published now; the prebuilt files hold the starting content
const sent = document.getElementById('content');
const content = sent ? JSON.parse(sent.textContent) : startingContent();
hydrateRoot(document.getElementById('root'), <App path={location.pathname} content={content} loadStaff={() => import('./staff/index.jsx')} />);
watchTheme();
// after React has taken over the page, so it never sees the marks this adds
if ('requestIdleCallback' in window) requestIdleCallback(startMotion, { timeout: 400 }); else setTimeout(startMotion, 60);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
