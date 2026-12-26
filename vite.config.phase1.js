/* PHASE 1 PUBLIC-PREVIEW BUILD CONFIG.

   Deliberately separate from vite.config.js (the full multi-page build,
   used for Phase 2). Only the public site is listed as an entry (its
   pages, including privacy and terms, are prerendered from src/site/routes.jsx) — admin.html, parent.html, login.html and
   accept-invitation.html are NOT included, so they simply do not exist in
   this build's dist/ output. There is nothing to serve at those paths even
   before worker/phase1.js's explicit 404 handling runs.

   Build with:  npm run build:phase1 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import prerender from './scripts/vite-prerender.mjs';

export default defineConfig({
  plugins: [react(), prerender()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
      },
    },
  },
});
