import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

const site = /^https?:\/\/[^/]+\/?$/.test(process.env.PUBLIC_ORIGIN ?? '') ? process.env.PUBLIC_ORIGIN : undefined;

// A Node server since 2026-11-28 (Hostinger Web Apps, deployed from GitHub; entry file dist/server/entry.mjs).
export default defineConfig({
  site,
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { port: 3810, host: '127.0.0.1' },
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  security: {
    checkOrigin: true,
    // Hostinger serves https in front of the Node server: the X-Forwarded-Host/-Proto it sends are trusted for
    // these hosts only, so the origin check and Astro.url see https://beedenergy.com, not the internal http hop
    allowedDomains: [
      { hostname: 'beedenergy.com', protocol: 'https' },
      { hostname: 'www.beedenergy.com', protocol: 'https' },
    ],
  },
  vite: {
    // Small stylesheets (under 6 KB) go into the page instead of costing a render-blocking request (inlineStylesheets
    // 'auto' asks this function); scripts and every other asset stay external, so the CSP's script-src needs no
    // hashes for bundled code (style-src already allows inline styles).
    // The home page's own stylesheet goes in too (2026-11-30 performance audit): the home is the most visited first
    // view and its headline is the LCP, so one render-blocking request fewer there is worth ~10 KB compressed in its HTML.
    build: { assetsInlineLimit: (file, content) => (file.endsWith('.css') ? content.length < 6 * 1024 || /(^|\/)Home\.[^/]*\.css$/.test(file) : false) },
    server: { watch: { ignored: ['**/research/**', '**/data/**', '**/tools/**', '**/.probes/**'] } },
  },
});
