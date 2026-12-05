import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: process.env.VITE_API_ORIGIN || 'https://profit-max-delta.vercel.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
