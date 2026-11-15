import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'JLPT Crunch — N5 to N3',
        short_name: 'JLPT Crunch',
        description: 'Kana, vocab, kanji, grammar, reading, listening and mock tests from N5 to N3.',
        theme_color: '#b91c1c',
        background_color: '#0f1115',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}', 'data/*.json', 'data/kanjivg/*.json'],
        globIgnores: ['data/audio/**'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.includes('/data/'), handler: 'StaleWhileRevalidate', options: { cacheName: 'jlpt-data', expiration: { maxEntries: 5000 } } },
          { urlPattern: ({ url }) => /fonts\.(googleapis|gstatic)\.com/.test(url.hostname), handler: 'CacheFirst', options: { cacheName: 'fonts', expiration: { maxEntries: 60 } } },
        ],
      },
    }),
  ],
  server: { host: true },
  preview: { host: true },
});
