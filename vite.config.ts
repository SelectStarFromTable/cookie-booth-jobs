import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Must match your GitHub repository name (e.g., https://<user>.github.io/cookie-booth-jobs/)
const REPO_BASE = '/cookie-booth-jobs/';

export default defineConfig({
  base: REPO_BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Cookie Booth Jobs',
        short_name: 'Booth Jobs',
        description: 'Fairly assign Girl Scout cookie booth roles.',
        theme_color: '#00ae58',
        background_color: '#fdfcf0',
        display: 'standalone',
        scope: REPO_BASE,
        start_url: REPO_BASE,
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
