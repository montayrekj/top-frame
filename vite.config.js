import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const THEME = '#FFFFFF';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'TopFrame — Your best post, picked',
        short_name: 'TopFrame',
        description: 'Pick your best photos and get caption & song suggestions for Instagram.',
        id: '/app/', // stable identity: existing home-screen installs keep working
        start_url: '/curate/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: THEME,
        background_color: THEME,
        categories: ['photo', 'social', 'productivity'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
        // Marketing photos aren't needed offline; the HEIC converter (~3 MB) loads on demand only.
        globIgnores: ['landing/**', '**/heic-to-*.js'],
        // Offline: app routes fall back to the app shell; the API always needs the network.
        navigateFallback: '/curate/index.html',
        navigateFallbackAllowlist: [/^\/curate/],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        landing: 'index.html',
        curate: 'curate/index.html',
        legacyApp: 'app/index.html', // redirect: /app/ → /curate/
      },
    },
  },
  resolve: {
    // `src/platform/foo` resolves to foo.web.js here; Metro picks foo.native.js in a future RN app.
    extensions: ['.web.js', '.web.jsx', '.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'],
  },
  server: {
    port: 5173,
    host: true, // reachable from a phone on the same Wi-Fi for testing
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
