import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages project sites need the repository name here.
  // Set VITE_BASE=/your-repository-name/ in the build environment if needed.
  base: process.env.VITE_BASE || './',
})
