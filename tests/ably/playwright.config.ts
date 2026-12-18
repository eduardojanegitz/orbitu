import { defineConfig, devices } from '@playwright/test'
import { testEnv } from '../support/test-env'

const port = 3101
const baseURL = `http://localhost:${port}`

/**
 * Contra o Ably real, com a chave de desenvolvimento do `.env.local`, que o próprio Next carrega.
 * Só roda a pedido: gasta a cota gratuita. Sem rastros nem capturas, que guardariam o token.
 */
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/ably',
  globalSetup: '../support/seed-catalog.ts',
  timeout: 180_000,
  workers: 1,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL, trace: 'off' },
  webServer: {
    command: `npx prisma migrate deploy && npm run start -- -p ${port}`,
    cwd: process.cwd(),
    url: `${baseURL}/api/health`,
    env: { ...testEnv, APP_URL: baseURL },
  },
})
