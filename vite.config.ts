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
      // Precache the whole shell: after the first visit the menu works offline.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,webp,avif,woff2,bin}'], navigateFallback: '/index.html' },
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
