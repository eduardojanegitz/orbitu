import { defineConfig } from 'vitest/config'

// Fora do `npm run check`: precisa de um banco descartável no Neon (README). O modo `rehearsal`
// roda a mesma prova no banco local, com atraso de rede artificial.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/neon/*.test.ts'],
    environment: 'node',
    testTimeout: 180_000,
    hookTimeout: 120_000,
    reporters: ['verbose'],
    globalSetup: ['tests/neon/setup.ts'],
    setupFiles: ['tests/support/test-env.ts'],
  },
})
