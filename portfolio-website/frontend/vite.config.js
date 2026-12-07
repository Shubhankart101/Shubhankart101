import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  build: {
    // The lazily loaded three.js Explore-mode chunk is ~1 MB before gzip; the main bundle stays small.
    chunkSizeWarningLimit: 1100,
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/testSetup.js',
    globals: true,
    testTimeout: 10000,
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
  },
})
