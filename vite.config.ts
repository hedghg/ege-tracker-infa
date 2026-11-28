import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'android' || mode === 'single-html' ? [] : [VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      id: './',
      start_url: './',
      scope: './',
      name: 'Инфа.Трек — подготовка к ЕГЭ',
      short_name: 'Инфа.Трек',
      lang: 'ru',
      display: 'standalone',
      theme_color: '#f9f6fc',
      background_color: '#f9f6fc',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,webp,woff2,txt,xlsx}'],
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      navigateFallback: 'index.html',
    },
  })],
}))
