import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App } from './routes.jsx';
import { watchTheme } from './theme.js';

hydrateRoot(document.getElementById('root'), <App path={location.pathname} />);
watchTheme();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
