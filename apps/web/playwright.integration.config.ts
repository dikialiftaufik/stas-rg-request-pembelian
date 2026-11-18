import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'purchase-revision.integration.spec.ts',
  workers: 1,
  timeout: 90000,
  retries: 0,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        'pnpm --filter @stas/api exec tsx --tsconfig tsconfig.json prisma/purchase-browser-server.ts',
      url: 'http://127.0.0.1:3081/api/v1/health',
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: 'pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
      env: { STAS_API_PROXY: 'http://127.0.0.1:3081' },
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
