import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// IMPORTANTE para GitHub Pages: base debe coincidir con el nombre del repo
export default defineConfig({
  plugins: [react()],
  base: '/automatizacion-it/',
})
