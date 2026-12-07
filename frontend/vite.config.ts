import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  server: {
    port: 5173,
    // Dev proxy fallback when using relative /api paths; app prefers VITE_API_BASE_URL.
    proxy: {
      '/api': {
        target: 'https://lrp-revenue-api.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
