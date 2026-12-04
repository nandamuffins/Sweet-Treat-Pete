import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the build works from any folder or domain (preview links, custom domain).
export default defineConfig({
  plugins: [react()],
  base: './',
});
