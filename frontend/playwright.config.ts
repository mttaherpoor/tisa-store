import { defineConfig, devices } from '@playwright/test';
import { randomInt } from 'node:crypto';
process.env.TISA_E2E_CODE ??= String(randomInt(100000, 1000000));
const localBase = `http://127.0.0.1:${process.env.TISA_E2E_PORT || 8099}`;
const externalBase = process.env.TISA_E2E_BASE_URL;
export default defineConfig({
  testDir: './e2e', workers: 1, fullyParallel: false,
  use: { channel:'chromium', baseURL: externalBase || localBase, locale:'en-US', trace:'retain-on-failure' },
  webServer: externalBase ? undefined : { command:'node e2e/server.mjs', url:localBase + '/api/v1/ready/', reuseExistingServer:false, timeout:300000 },
  projects: [
    { name:'desktop', use:{...devices['Desktop Chrome']} },
    { name:'mobile', use:{...devices['iPhone 13'], defaultBrowserType:'chromium'} },
    { name:'mobile-rtl', use:{...devices['iPhone 13'], defaultBrowserType:'chromium', locale:'fa-IR'} },
  ],
});
