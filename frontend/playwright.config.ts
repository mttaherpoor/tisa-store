import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', workers: 1, fullyParallel: false,
  use: { channel:'chromium', baseURL: 'http://127.0.0.1:8099', locale:'en-US', trace:'retain-on-failure' },
  webServer: { command:'node e2e/server.mjs', url:'http://127.0.0.1:8099/api/v1/ready/', reuseExistingServer:false, timeout:120000 },
  projects: [
    { name:'desktop', use:{...devices['Desktop Chrome']} },
    { name:'mobile', use:{...devices['iPhone 13'], defaultBrowserType:'chromium'} },
    { name:'mobile-rtl', use:{...devices['iPhone 13'], defaultBrowserType:'chromium', locale:'fa-IR'} },
  ],
});
