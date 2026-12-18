import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  // the server build (scripts/prerender.mjs) only needs the code
  build: isSsrBuild ? { copyPublicDir: false } : undefined,
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8088', changeOrigin: true },
    },
  },
}))
