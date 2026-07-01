import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Served from https://<user>.github.io/globesweeper/ — assets and the service
// worker scope must resolve under this base path. Locally, Vite still serves at /.
export default defineConfig({
  base: '/globesweeper/',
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
        orientation: 'any',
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
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'node',
  },
});
