import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', ['text', { file: 'coverage.txt' }], 'lcov', 'cobertura'],
      reportsDirectory: '.logs',
      thresholds: {
        100: true,
      },
    },
  },
});
