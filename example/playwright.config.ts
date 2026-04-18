import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 10_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4123'
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } }
  ],
  webServer: {
    command: 'npm run start',
    port: 4123,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI
  }
});
