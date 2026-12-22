import { defineConfig, devices } from '@playwright/test'
import { FAKE_KEY, FAKE_PORT, SCHEDULER_SECRET } from './tests/support/fake-ably'
import { TEST_VAPID_KEY } from './tests/support/push-device'
import { BAY, testEnv } from './tests/support/test-env'

const port = 3100 + BAY
const baseURL = `http://localhost:${port}`
const SPEED = '**/speed.spec.ts'
// Medem pelo protocolo do Chrome, ou dependem do push e do service worker dele.
const CHROMIUM = [SPEED, '**/push.spec.ts', '**/reminders.spec.ts', '**/install.spec.ts']

// Onde o Windows não abre o Firefox dos testes, ele roda no contêiner oficial (ADR 0044).
const server = process.env.BROWSER_SERVER
const other = {
  serviceWorkers: 'block' as const,
  ...(server && { connectOptions: { wsEndpoint: server, exposeNetwork: '<loopback>' } }),
}

// Testa o build de produção: a CSP de desenvolvimento é mais permissiva.
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: `test-results/baia-${BAY}`,
  globalSetup: './tests/support/seed-catalog.ts',
  forbidOnly: !!process.env.CI,
  // Cada jornada abre até três navegadores contra um só servidor. Com mais que isto, a máquina
  // satura e o teste toca nos botões antes de a página estar pronta.
  workers: process.env.CI ? undefined : 4,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'], testIgnore: SPEED },
    { name: 'mobile', use: devices['Pixel 7'], testIgnore: SPEED },
    // O motor do iPhone e o do Firefox. O service worker fica desligado: neles, ele esconde dos testes
    // os pedidos que os falsificadores respondem. Fora do Chromium, a prova dele é em aparelho.
    {
      name: 'safari',
      use: { ...devices['iPhone 15'], ...other },
      testIgnore: CHROMIUM,
      timeout: 90_000,
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], ...other },
      testIgnore: CHROMIUM,
      timeout: 90_000,
    },
    // Sozinha, depois dos outros: em máquina dividida, o tempo medido seria o deles. Um pico isolado
    // não se repete em três medições; uma lentidão de verdade, sim.
    {
      name: 'speed',
      use: devices['Pixel 7'],
      testMatch: SPEED,
      dependencies: ['desktop', 'mobile'],
      retries: 2,
    },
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
