import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  css: {
    postcss: {
      plugins: [],
    },
  },
  server: {
    port: 5173,
  },
});
