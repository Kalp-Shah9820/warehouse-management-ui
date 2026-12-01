import { defineConfig, devices } from '@playwright/test';

// The app and the API must already be running: there is no webServer here on purpose.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',

  // The tests share one warehouse, so they run one after the other.
  workers: 1,
  fullyParallel: false,
  // A test that passes only sometimes should be visible as a failure.
  retries: 0,
  forbidOnly: true,

  timeout: 60_000,
  expect: { timeout: 10_000 },

  // Not the default test-results/: that folder is emptied on every run, and it holds summary.md.
  outputDir: 'reports/artifacts',
  reporter: [
    ['list'],
    [
      'json',
      { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'reports/playwright-results.json' },
    ],
    ['html', { open: 'never' }],
  ],

  use: {
    baseURL: process.env.UI_BASE_URL || process.env.BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
