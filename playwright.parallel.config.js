const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  timeout: 10 * 60 * 10000,
  expect: { timeout: 150_0000 },
  fullyParallel: true,
  workers: 12,  // Total 12 workers (4 specs × 3 Edge browsers - ALL PARALLEL)
  use: {
    actionTimeout: 190_000,
    navigationTimeout: 69_000,
    headless: false,
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: [
    // 3 Edge browser instances for parallel execution
    {
      name: 'edge-1',
      use: { channel: 'msedge' },
    },
    {
      name: 'edge-2',
      use: { channel: 'msedge' },
    },
    {
      name: 'edge-3',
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
