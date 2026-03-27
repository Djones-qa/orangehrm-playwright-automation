import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // The walkthrough suite hits dozens of pages and scrolls/records screenshots.
  // The previous 60s cap routinely killed the browser mid-test, causing
  // "Target page/context/browser has been closed" cascades. Give each test
  // more breathing room to finish its long loops.
  timeout: 300000, // 5 minutes per test
  retries: 1,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    // Run headed locally, headless in CI (no X server available).
    headless: !!process.env.CI,
    screenshot: 'on',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
    actionTimeout: 30000,
    navigationTimeout: 120000, // some OrangeHRM pages are slow to load
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
