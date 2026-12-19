import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const page = (p) => fileURLToPath(new URL(p, import.meta.url))

// Two pages: the public website (/) and the admin dashboard (/admin/).
// `npm run build:single` inlines the public website into one HTML file (no admin).
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'single' && viteSingleFile()],
  // Supabase settings can be named VITE_* or NEXT_PUBLIC_* in .env
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  build: {
    rollupOptions: {
      input: mode === 'single' ? page('./index.html') : { main: page('./index.html'), admin: page('./admin/index.html') },
    },
  },
}))
