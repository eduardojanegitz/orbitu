import { defineConfig, devices } from '@playwright/test'

const port = 3100

// Testa o build de produção: a CSP de desenvolvimento é mais permissiva.
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}/api/health` },
})
