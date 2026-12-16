import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['Logobarberia.svg'],
      manifest: {
        name: 'Style ZerØ | Barber Studio',
        short_name: 'Style ZerØ',
        description: 'Reserva tu turno en Style ZerØ',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'es',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api(?:\/|$)/]
      }
    })
  ],
  server: {
    proxy: {
      "/api": "http://localhost:3000"
    }
  }
})