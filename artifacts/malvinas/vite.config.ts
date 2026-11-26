import path from 'path';
import { copyFileSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    'PORT environment variable is required but was not provided.',
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;
const iosBuild = process.env.MALVINAS_TARGET === 'ios';

if (!basePath) {
  throw new Error(
    'BASE_PATH environment variable is required but was not provided.',
  );
}

export default defineConfig({
  base: basePath,
  define: {
    __MALVINAS_IOS_BUILD__: JSON.stringify(iosBuild),
  },
  plugins: [
    {
      name: 'malvinas-ios-resources',
      enforce: 'pre',
      transform(code, id) {
        if (iosBuild && id.split('?')[0] === path.resolve(import.meta.dirname, 'src/index.css')) {
          return code.replace(/^@import url\('https:\/\/fonts\.googleapis\.com[^']+'\);\s*/m,
            "@import './ios-fonts.css';\n");
        }
      },
      transformIndexHtml(html) {
        return iosBuild
          ? html.replace(/^\s*<link[^>]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*$/gm, '')
          : html;
      },
      generateBundle() {
        if (!iosBuild) return;
        this.emitFile({
          type: 'asset', fileName: 'ios-build.json',
          source: JSON.stringify({ target: 'ios', localFonts: true }),
        });
        for (const font of ['inter', 'merriweather']) {
          this.emitFile({
            type: 'asset', fileName: `licenses/${font}-OFL.txt`,
            source: readFileSync(path.resolve(import.meta.dirname,
              `node_modules/@fontsource-variable/${font}/LICENSE`), 'utf8'),
          });
        }
      },
      closeBundle() {
        if (!iosBuild) return;
        const output = path.resolve(import.meta.dirname, 'dist/public');
        // Vite copies public/ verbatim. Replace its legacy photo and Android policy too.
        copyFileSync(path.resolve(import.meta.dirname, 'src/assets/default-bg-ios.jpg'),
          path.join(output, 'default-bg.jpg'));
        copyFileSync(path.resolve(import.meta.dirname, 'public/privacy-ios.html'),
          path.join(output, 'privacy.html'));
      },
    },
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    VitePWA({
      disable: iosBuild,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Distancia a Las Malvinas',
        short_name: 'Las Malvinas',
        description: 'Calculá tu distancia a las Islas Malvinas argentinas',
        lang: 'es',
        theme_color: '#74ACDF',
        background_color: '#0D1B2A',
        display: 'standalone',
        orientation: 'portrait',
        start_url: basePath + '/',
        scope: basePath + '/',
        categories: ['utilities', 'lifestyle'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,jpg,webp}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/ipapi\.co\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'ipapi-cache',
              expiration: { maxAgeSeconds: 3600, maxEntries: 5 },
            },
          },
          {
            urlPattern: /^https:\/\/nominatim\.openstreetmap\.org\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'nominatim-cache',
              expiration: { maxAgeSeconds: 86400, maxEntries: 20 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 10, maxAgeSeconds: 2592000 },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@malvinas/background.jpg': path.resolve(import.meta.dirname,
        iosBuild ? 'src/assets/default-bg-ios.jpg' : 'src/assets/default-bg.jpg'),
      ...(iosBuild ? {
        '../assets/arrival-recognition.jpg': path.resolve(import.meta.dirname, 'src/assets/arrival-recognition-ios.jpg'),
        './assets/arrival-recognition.jpg': path.resolve(import.meta.dirname, 'src/assets/arrival-recognition-ios.jpg'),
      } : {}),
      '@': path.resolve(import.meta.dirname, 'src'),
      '@assets': path.resolve(
        import.meta.dirname,
        '..',
        '..',
        'attached_assets',
      ),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
    watch: {
      // Exclude Android Gradle project to avoid spurious HMR reloads
      ignored: ['**/android/**', '**/dist/**'],
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
