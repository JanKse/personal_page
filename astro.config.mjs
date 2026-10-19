// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify'
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://janksenak.dev',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/comming_soon'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Never inline scripts so the Content-Security-Policy can use script-src 'self' without 'unsafe-inline'.
    build: { assetsInlineLimit: 0 },
  },
  adapter: netlify(),
});