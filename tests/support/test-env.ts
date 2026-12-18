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
}

// `npm run test:neon` troca o banco (tests/neon/setup.ts).
if (process.env.NEON_TEST_POOLED) {
  testEnv.DATABASE_URL = process.env.NEON_TEST_POOLED
  testEnv.DATABASE_URL_UNPOOLED = process.env.NEON_TEST_DIRECT!
}

if (process.env.VITEST) Object.assign(process.env, testEnv)
