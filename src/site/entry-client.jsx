import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App } from './routes.jsx';

hydrateRoot(document.getElementById('root'), <App path={location.pathname} />);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
