import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate', includeAssets: ['icons/apple-touch-icon.png'],
    manifest: { name: 'Meu Dinheiro', short_name: 'Dinheiro', description: 'Controle financeiro pessoal, com dados só no seu aparelho', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait', background_color: '#0d0f14', theme_color: '#0d0f14', lang: 'pt-BR',
      icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
    workbox: { globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'], navigateFallback: 'index.html' } })],
  test: { environment: 'node', setupFiles: ['tests/setup.ts'] }})
