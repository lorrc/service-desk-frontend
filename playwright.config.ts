import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  expect: { timeout: 10000 },
  use: {
    baseURL: 'http://127.0.0.1:13000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'go run -tags=e2e ./test/e2e',
      cwd: '../service-desk-backend',
      env: { GOCACHE: process.env.GOCACHE || '/tmp/service-desk-e2e-go-cache' },
      url: 'http://127.0.0.1:18080/health/ready',
      timeout: 240000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 40000 },
    },
    {
      command: 'node node_modules/vite/bin/vite.js --mode e2e --host 127.0.0.1 --port 13000 --strictPort',
      env: { VITE_API_URL: 'http://127.0.0.1:18080/api/v1' },
      url: 'http://127.0.0.1:13000',
      timeout: 30000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
  ],
});
