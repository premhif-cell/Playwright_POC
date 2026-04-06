const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  timeout: 10 * 60 * 10000,
  expect: { timeout: 150_0000 },
  fullyParallel: false,
  workers: 1,  // Single worker - ALL SPECS RUN ONE BY ONE SEQUENTIALLY
  use: {
    actionTimeout: 190_000,
    navigationTimeout: 69_000,
    headless: false,
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: [
    // Single Edge browser for sequential execution
    {
      name: 'edge',
      use: { channel: 'msedge' },
    },
  ],
  reporter: [
    ['list'],
    ['html', { 
      open: 'never',
      outputFolder: `playwright-report-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)}`
    }],   // HTML report with unique timestamp
    ['./reporters/timing-reporter'],  // Custom timing reporter
  ],
});
