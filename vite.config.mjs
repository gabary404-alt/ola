import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      manifest: {
        name: 'OLA · You vs You',
        short_name: 'OLA',
        theme_color: '#6544ed',
        background_color: '#f8f8fd',
        display: 'standalone',
        icons: [192, 512].map((size) => ({
          src: '/icon-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 12500000,
        globPatterns: ['**/*.{js,css,html,svg,jpg,png,webp,bin,woff2,mp4}'],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: { strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'cloud', test: /node_modules[\\/]@supabase/ },
            { name: 'shape', test: /node_modules[\\/]three/ },
          ],
        },
      },
    },
  },
})
