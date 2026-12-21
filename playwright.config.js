import { defineConfig, devices } from '@playwright/test';

// SITE_URL задаёт адрес опубликованного сайта; без него проверяется локальная сборка из dist.
// SITE_PATH=teplyy/ проверяет в ней тёплый вариант.
const baseURL = process.env.SITE_URL ?? 'http://127.0.0.1:8123/' + (process.env.SITE_PATH ?? '');

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  reporter: 'line',
  use: { baseURL, locale: 'ru-RU' },
  projects: [
    { name: 'chrome', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'safari', use: devices['Desktop Safari'] },
    { name: 'iphone', use: devices['iPhone 13'] },
    { name: 'android', use: devices['Pixel 5'] },
  ],
  webServer: process.env.SITE_URL ? undefined : { command: 'node tests/serve.js', url: baseURL, reuseExistingServer: true },
});
