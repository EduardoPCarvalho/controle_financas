import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins:[react(),VitePWA({registerType:'autoUpdate',manifest:{name:'Meu Dinheiro',short_name:'Dinheiro',start_url:'/',display:'standalone',background_color:'#0d0f14',theme_color:'#0d0f14',lang:'pt-BR'}})],
  test:{environment:'node',setupFiles:['tests/setup.ts']}})
