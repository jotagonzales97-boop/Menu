import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { theme } from './src/config/theme/tokens';
import { themeToCss } from './src/config/theme/css';
import { es } from './src/config/strings/es';

/** Inlines the design tokens as CSS variables: themed first paint, zero extra requests. */
const inlineTheme = (): Plugin => ({
  name: 'inline-theme',
  transformIndexHtml: () => [
    { tag: 'style', children: themeToCss(theme), injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'theme-color', content: theme.color.background }, injectTo: 'head' },
  ],
});

/**
 * Runs inside the offline worker (it is copied there as text, so it cannot use anything from outside).
 * A page left open while a new version went up asks for code that is gone: it gets a line that loads the site again,
 * once (the mark is the one of src/app/recover.ts), instead of waiting for ever.
 */
const code = async ({ request }: { request: Request }): Promise<Response> => {
  const store = await caches.open('code');
  const kept = await store.match(request);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok && !(res.headers.get('content-type') ?? '').includes('html')) {
    await store.put(request, res.clone());
    return res;
  }
  if (request.url.endsWith('.css')) return new Response('', { headers: { 'content-type': 'text/css' } });
  const again = "const k='reloaded-at';if(Date.now()-Number(sessionStorage.getItem(k))<20000)throw new Error('missing');sessionStorage.setItem(k,String(Date.now()));location.reload();export default()=>null";
  return new Response(again, { headers: { 'content-type': 'text/javascript' } });
};

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600, // the three.js chunk is big on purpose; scripts/check-budget.mjs polices it
    rollupOptions: {
      // three.js is big: its own chunk, loaded only by the 3D stage after the first paint.
      output: { manualChunks: (id) => (id.includes('node_modules/three/') ? 'three' : undefined) },
    },
  },
  plugins: [
    preact(),
    inlineTheme(),
    VitePWA({
      registerType: 'autoUpdate',
      // The first visit stores only the light part of every page. Pictures, models and big engines are stored as they are
      // used (and app/offline.ts completes the menu), so nothing heavy competes with the page being opened.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        globIgnores: ['**/three-*.js', '**/page-flip*.js'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          { urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.*\.(js|css)$/.test(url.pathname), handler: code },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: { cacheName: 'files', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 260, purgeOnQuotaError: true } },
          },
        ],
      },
      manifest: {
        name: es.app.name,
        short_name: es.app.name,
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        background_color: theme.color.background,
        theme_color: theme.color.background,
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
