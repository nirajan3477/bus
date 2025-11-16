import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path' // 👈 ADD THIS IMPORT

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: { // 👈 ADD THIS WHOLE SECTION
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})