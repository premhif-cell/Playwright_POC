const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  timeout: 10 * 60 * 10000,
  expect: { timeout: 150_0000 },
  fullyParallel: false,  // Disable parallel execution
  workers: 1,            // Run tests sequentially
  use: {
    actionTimeout: 190_000,
    navigationTimeout: 69_000,
    headless: false,
    trace: 'on',         // Capture trace for all tests
    video: 'on',         // Record video for all tests
    screenshot: 'only-on-failure',  // Capture screenshots
  },
  projects: [
    // 3 Edge browser instances for parallel execution
    // {
    //   name: 'edge-1',
    //   use: { channel: 'msedge' },
    // },
    // {
    //   name: 'edge-2',
    //   use: { channel: 'msedge' },
    // },
    // {
    //   name: 'edge-3',
    //   use: { channel: 'msedge' },
    // },
    {
      name: 'edge',
      use: { channel: 'msedge' },
    },
    // {
    //   name: 'chrome-2',
    //   use: { channel: 'chrome' },
    // },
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
