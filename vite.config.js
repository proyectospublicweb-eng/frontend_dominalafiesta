import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5120,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      '/apiproyectoeventos': {
        target: 'http://localhost:3010',
        changeOrigin: true,
        headers: {
          origin: 'http://localhost:5120',
        },
      },
    },
  },
})
