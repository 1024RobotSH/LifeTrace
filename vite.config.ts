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
      includeAssets: ['illustrations/*.svg', 'app-icons/final/icon.svg'],
      manifest: {
        name: '时迹 LifeTrace',
        short_name: '时迹',
        description: '记录生活的点滴，留下时间的轨迹。',
        lang: 'zh-CN',
        theme_color: '#FF9A5B', // 来源：DESIGN.md §A --orange
        background_color: '#FFF9F3', // 来源：DESIGN.md §A --canvas
        display: 'standalone',
        start_url: '/LifeTrace/',
        scope: '/LifeTrace/',
        icons: [
          {
            src: '/LifeTrace/app-icons/final/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/LifeTrace/app-icons/final/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/LifeTrace/app-icons/final/maskable-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/LifeTrace/app-icons/final/maskable-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/LifeTrace/app-icons/final/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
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
