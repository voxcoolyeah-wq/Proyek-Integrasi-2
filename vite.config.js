import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Diminta Google agar tombol login Google berfungsi di http://localhost.
  server: { headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
  preview: { headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
})
