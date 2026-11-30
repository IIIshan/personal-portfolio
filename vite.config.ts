import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Minimal ambient type so this config type-checks without @types/node.
declare const process: { env: Record<string, string | undefined> }

// Private by default: dev + preview servers bind loopback only.
// Set VITE_HOST explicitly (e.g. inside a container whose published port is
// itself bound to 127.0.0.1 — see docker-compose.yml) to widen the bind.
const HOST = process.env.VITE_HOST ?? '127.0.0.1'

export default defineConfig({
  plugins: [react()],
  server: {
    host: HOST,
    port: 5173,
  },
  preview: {
    host: HOST,
  },
  build: {
    assetsInlineLimit: 0,
  },
})
