import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages serves this project at /Movie-Recommender/.
// Override with BASE_PATH=/ when deploying to a root domain or a different host.
const base = process.env.BASE_PATH ?? '/Movie-Recommender/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Keep the long-lived framework code in its own chunk so an app change
        // does not invalidate it in users' caches. Route chunks come from the
        // lazy imports in App.tsx.
        codeSplitting: {
          groups: [{ name: 'vendor', test: /[\\/]node_modules[\\/]/ }],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    // Tests must not depend on whatever credential a developer has in
    // .env.local; the suite supplies its own.
    env: { VITE_TMDB_TOKEN: '', VITE_TMDB_PROXY_URL: '' },
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
})
