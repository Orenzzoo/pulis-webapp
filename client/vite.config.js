import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('react-router')) return 'vendor-router'
          if (id.includes('react-dom') || id.includes('node_modules/react/')) return 'vendor-react'
          if (id.includes('@supabase/')) return 'vendor-supabase'
          return undefined
        },
      },
    },
  },
})
