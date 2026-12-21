import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' : indispensable pour que l'application native charge ses fichiers (file://).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist' },
})
