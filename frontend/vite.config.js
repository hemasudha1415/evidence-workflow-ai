import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend-only prototype. When the FastAPI backend is available, requests to
// /api are proxied to it during local development (see src/services/api/config.js
// for the corresponding base URL / mock-mode switch used at runtime).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
