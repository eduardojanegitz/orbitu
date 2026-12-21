import { defineConfig, devices } from '@playwright/test'
import { FAKE_KEY, FAKE_PORT, SCHEDULER_SECRET } from './tests/support/fake-ably'
import { TEST_VAPID_KEY } from './tests/support/push-device'
import { testEnv } from './tests/support/test-env'

const port = 3100
const baseURL = `http://localhost:${port}`

// Testa o build de produção: a CSP de desenvolvimento é mais permissiva.
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/support/seed-catalog.ts',
  forbidOnly: !!process.env.CI,
  // Cada jornada abre até três navegadores contra um só servidor. Com mais que isto, a máquina
  // satura e o teste toca nos botões antes de a página estar pronta.
  workers: process.env.CI ? undefined : 4,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: [
    { command: 'node tests/support/fake-ably.ts', url: `http://localhost:${FAKE_PORT}/ready` },
    {
      command: `npx prisma migrate deploy && npm run start -- -p ${port}`,
      url: `${baseURL}/api/health`,
      env: {
        ...testEnv,
        APP_URL: baseURL,
        ABLY_API_KEY: FAKE_KEY,
        ABLY_TEST_PORT: String(FAKE_PORT),
        VAPID_PRIVATE_KEY: TEST_VAPID_KEY,
        PUSH_TEST_PORT: String(FAKE_PORT),
        SCHEDULER_URL: `http://localhost:${FAKE_PORT}`,
        SCHEDULER_SECRET,
        // Vazio vence o `.env` local: testes nunca chamam o TMDB de verdade.
        TMDB_API_TOKEN: '',
      },
    },
  ],
})
