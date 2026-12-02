import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import packageJson from './package.json' with { type: 'json' }

export default defineConfig({
  base: '/LifeTrace/',
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'illustrations/*.svg'],
      manifest: {
        name: '时迹 LifeTrace',
        short_name: '时迹',
        description: '记录生活的点滴，留下时间的轨迹。',
        lang: 'zh-CN',
        theme_color: '#FF9A5B',
        background_color: '#FFF9F3',
        display: 'standalone',
        start_url: '/LifeTrace/',
        scope: '/LifeTrace/',
        icons: [
          {
            src: '/LifeTrace/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
          },
          {
            src: '/LifeTrace/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,png,woff2}'],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
})
