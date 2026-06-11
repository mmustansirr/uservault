import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    // API tests run under node; React component tests under jsdom.
    environment: 'node',
    environmentMatchGlobs: [['src/**', 'jsdom']],
    include: ['api/__tests__/**/*.test.js', 'src/**/*.test.{js,jsx}'],
    setupFiles: ['api/__tests__/setup.js', 'src/test/setup.js'],
  },
});
