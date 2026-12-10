import { defineConfig, devices } from '@playwright/test';
const externalBase = process.env.TISA_E2E_BASE_URL;
export default defineConfig({
  testDir: './e2e', workers: 1, fullyParallel: false,
  use: { channel:'chromium', baseURL: externalBase || 'http://127.0.0.1:8099', locale:'en-US', trace:'retain-on-failure' },
  webServer: externalBase ? undefined : { command:'node e2e/server.mjs', url:'http://127.0.0.1:8099/api/v1/ready/', reuseExistingServer:false, timeout:120000 },
  projects: [
    { name:'desktop', use:{...devices['Desktop Chrome']} },
    { name:'mobile', use:{...devices['iPhone 13'], defaultBrowserType:'chromium'} },
    { name:'mobile-rtl', use:{...devices['iPhone 13'], defaultBrowserType:'chromium', locale:'fa-IR'} },
  ],
});
