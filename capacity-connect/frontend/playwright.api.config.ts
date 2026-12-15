import { defineConfig } from '@playwright/test';

/** API-level end-to-end tests run without a browser binary. */
export default defineConfig({
  testDir: './e2e',
  testMatch: /.*api\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.API_BASE_URL || 'http://127.0.0.1:8000/api/v1/',
  },
  projects: [{ name: 'api', use: {} }],
});
