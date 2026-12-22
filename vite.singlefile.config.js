// Separate config ONLY for building a single-file standalone preview.
// The normal deploy build (vite.config.js / `npm run build`) is untouched.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  publicDir: false,
  build: {
    outDir: '/tmp/inclineiq-single-dist',
    emptyOutDir: true,
    assetsInlineLimit: 100000000, // inline every imported image/font as data URI
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: 10000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true, // one JS chunk, no vendor splits
      },
    },
  },
})
