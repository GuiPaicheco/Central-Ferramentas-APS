import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: ({ name }) => name === 'risk'
          ? 'assets/central-tool-01-[hash].js'
          : 'assets/[name]-[hash].js',
      },
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        risk: fileURLToPath(new URL('./ferramentas/01/index.html', import.meta.url)),
      },
    },
  },
})

