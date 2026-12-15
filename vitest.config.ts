/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  // @ts-expect-error vitest test config types may differ across versions
  test: {
    globals: true,
    environment: 'jsdom',
    // The R2 media CDN origin photo URLs are recognised by (config/mediaConfig.ts).
    env: { VITE_MEDIA_CDN_URL: 'https://media.test' },
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/tests/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/types/**',
      ],
    },
    // Mock browser APIs
    server: {
      deps: {
        inline: ['@tanstack/react-query'],
      },
    },
  },
  resolve: {
    alias: {
      '@/shared': path.resolve(__dirname, 'src/shared'),
      '@/features': path.resolve(__dirname, 'src/features'),
      '@/hooks': path.resolve(__dirname, 'src/hooks'),
      '@/lib': path.resolve(__dirname, 'src/lib'),
      '@/app': path.resolve(__dirname, 'src/app'),
      '@/i18n': path.resolve(__dirname, 'src/i18n'),
      '@/utils': path.resolve(__dirname, 'utils'),
      '@/context': path.resolve(__dirname, 'context'),
      '@/components': path.resolve(__dirname, 'components'),
      '@/constants': path.resolve(__dirname, 'constants'),
      '@/config': path.resolve(__dirname, 'config'),
      '@': path.resolve(__dirname, '.'),
    },
  },
});
