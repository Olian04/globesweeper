import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Version is derived from the git commit so it is deterministic: CI builds the
// exact commit that was pushed, so the deployed cache version matches the SHA of
// that commit. BUILD_TIME records the actual build wall-clock (CI time on deploy).
function gitShort(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'dev';
  }
}
const BUILD_TIME = new Date().toISOString();
const BUILD_VERSION = 'gs-' + gitShort();

// Served from https://<user>.github.io/globesweeper/ — assets and the service
// worker scope must resolve under this base path. Locally, Vite still serves at /.
export default defineConfig({
  base: '/globesweeper/',
  define: {
    __BUILD_TIME__: JSON.stringify(BUILD_TIME),
    __BUILD_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.svg'],
      manifest: {
        name: 'Globesweeper',
        short_name: 'Globesweeper',
        description: 'Minesweeper played on the surface of a sphere.',
        theme_color: '#2b2b30',
        background_color: '#d8b48a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/globesweeper/',
        scope: '/globesweeper/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // cacheId becomes part of the SW cache name, so the version shown on the
        // stats screen matches the actual service-worker cache in DevTools.
        cacheId: BUILD_VERSION,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'node',
  },
});
