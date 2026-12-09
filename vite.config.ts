import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O GitHub Pages serve o site em https://<usuario>.github.io/fast-tennis-rh/
export default defineConfig({ plugins: [react()], base: './' })
