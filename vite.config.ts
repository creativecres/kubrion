import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  base: '/',
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    cors: true,
  },
  build: {
    emptyOutDir: false,
    copyPublicDir: true,
    chunkSizeWarningLimit: 2500,
  },
  test: {
    // The suite covers the pure `lib/` layer, so no DOM is needed; the few
    // browser APIs used there (localStorage) are stubbed per-test.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
