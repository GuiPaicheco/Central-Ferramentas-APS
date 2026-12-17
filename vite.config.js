import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        cep: fileURLToPath(new URL('./ferramentas/04/index.html', import.meta.url)),
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        risk: fileURLToPath(new URL('./ferramentas/01/index.html', import.meta.url)),
        estoqueVacinas: fileURLToPath(new URL('./ferramentas/estoque-vacinas/index.html', import.meta.url)),
      },
    },
  },
})

