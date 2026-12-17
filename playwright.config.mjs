// Tests du site. BASE_URL=https://www.yrpeinture31.com/ pour le site publié,
// sinon un serveur local est lancé automatiquement.
import { defineConfig, devices } from '@playwright/test';
const live = !!process.env.BASE_URL;
export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.mjs/,
  timeout: 60000,
  retries: live ? 1 : 0,
  reporter: [['list'], ['json', { outputFile: 'rapports/tmp/playwright.json' }], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  snapshotPathTemplate: 'tests/reference/{arg}-{projectName}{ext}',
  use: { baseURL: process.env.BASE_URL || 'http://localhost:8034/', screenshot: 'only-on-failure' },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.06, animations: 'disabled' } },
  projects: [
    { name: 'telephone', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'ordinateur', use: { viewport: { width: 1366, height: 900 } } },
  ],
  webServer: live ? undefined : { command: 'node tests/serve.mjs', env: { PORT: '8034' }, port: 8034, reuseExistingServer: true },
});
