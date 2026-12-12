import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development the API runs on :4000; proxying avoids CORS entirely
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Date helpers depend on the local timezone; pin it so tests behave the same everywhere
    env: { TZ: 'Asia/Kolkata' },
  },
});
