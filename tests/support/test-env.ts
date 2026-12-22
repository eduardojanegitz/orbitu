// Banco só de testes. Os valores não servem fora da máquina local.
export const testEnv = {
  APP_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://orbitu:orbitu@127.0.0.1:5433/orbitu_test',
  DATABASE_URL_UNPOOLED: 'postgresql://orbitu:orbitu@127.0.0.1:5433/orbitu_test',
  BETTER_AUTH_SECRET: 'segredo-usado-somente-nos-testes-locais',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  EMAIL_TRANSPORT: 'capture',
  MAIL_DIR: '.mail-test',
  // Os testes criam centenas de contas por dia. Os limites têm testes próprios.
  SIGNUP_MODE: 'open',
  SIGNUP_DAILY_MAX: '900000',
  EMAIL_DAILY_MAX: '900000',
}

// `npm run test:neon` troca o banco (tests/neon/setup.ts).
if (process.env.NEON_TEST_POOLED) {
  testEnv.DATABASE_URL = process.env.NEON_TEST_POOLED
  testEnv.DATABASE_URL_UNPOOLED = process.env.NEON_TEST_DIRECT!
}

/**
 * Baia: banco, portas e e-mails próprios, para dois navegadores rodarem ao mesmo tempo. Vazia, é a
 * de sempre. `E2E_BAY=1 npx playwright test --project=safari`.
 */
export const BAY = Number(process.env.E2E_BAY ?? 0)
if (BAY) {
  for (const key of ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'] as const)
    testEnv[key] = testEnv[key].replace(/orbitu_test$/, `orbitu_test_${BAY}`)
  testEnv.MAIL_DIR = `.mail-test-${BAY}`
}

// No build, o Next grava a versão no código (next.config.ts); o Vitest lê a variável.
if (process.env.VITEST) Object.assign(process.env, testEnv, { BUILD_VERSION: 'teste' })
