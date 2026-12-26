/* FULL BUILD: the public website plus the Phase 2 account pages.
   For the public website alone, see vite.config.phase1.js. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import prerender from './scripts/vite-prerender.mjs';

export default defineConfig({
  plugins: [react(), prerender()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
  build: { rollupOptions: { input: {
    main: 'index.html', admin: 'admin.html', parent: 'parent.html', login: 'login.html',
    acceptInvitation: 'accept-invitation.html', adminPortal: 'admin-portal.html',
  } } },
});
