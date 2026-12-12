import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendProxy = {
  '/api': {
    target: 'http://localhost:8080',
    changeOrigin: true,
  },
  '/ws': {
    target: 'ws://localhost:8080',
    ws: true,
    changeOrigin: true,
  },
  '/healthz': {
    target: 'http://localhost:8080',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['outtakes-suitable-chowder.ngrok-free.dev'],
    proxy: backendProxy,
  },
  preview: {
    allowedHosts: ['outtakes-suitable-chowder.ngrok-free.dev'],
    proxy: backendProxy,
  },
});
