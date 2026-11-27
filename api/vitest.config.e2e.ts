import { defineConfig } from 'vitest/config';
import { E2E_ENV } from './test/e2e.env.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: E2E_ENV,
    globalSetup: './test/global-setup.ts',
    // Все файлы работают с одной тестовой базой и чистят её перед каждым тестом — запускаем по очереди
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});
