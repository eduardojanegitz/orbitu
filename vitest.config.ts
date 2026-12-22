import { defineConfig } from 'vitest/config'

const shared = { resolve: { tsconfigPaths: true } }

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['tests/unit/setup.ts'],
        },
      },
      {
        ...shared,
        test: {
          name: 'integration',
          // Cada arquivo abre até 10 conexões, e o banco local aceita 100: mais que 8 juntos esgota.
          maxWorkers: 8,
          // A máquina do GitHub é mais lenta, e cada senha custa um hash caro de propósito.
          testTimeout: 20_000,
          include: ['tests/integration/**/*.test.ts'],
          environment: 'node',
          globalSetup: ['tests/support/test-database.ts'],
          setupFiles: ['tests/support/test-env.ts', 'tests/support/background.ts'],
        },
      },
    ],
  },
})
