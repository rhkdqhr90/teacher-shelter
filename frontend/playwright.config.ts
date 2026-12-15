import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3131';
const channel = process.env.PLAYWRIGHT_CHROMIUM_CHANNEL;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'], channel },
    },
  ],
  webServer: {
    command: process.env.PLAYWRIGHT_SKIP_BUILD
      ? 'node tests/start-standalone.mjs'
      : 'pnpm build && node tests/start-standalone.mjs',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 240000,
  },
});
