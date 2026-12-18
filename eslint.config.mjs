import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    // Privacidade: só o módulo discovery lê votos, pela tabela ou pela relação.
    files: ['src/{app,modules,platform}/**/*.{ts,tsx}'],
    ignores: ['src/modules/discovery/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='vote']",
          message: 'Só src/modules/discovery acessa a tabela de votos.',
        },
        {
          selector: "Property[key.name='votes'][value.type=/^(ObjectExpression|Literal)$/]",
          message: 'Só src/modules/discovery inclui a relação de votos em uma consulta.',
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'docs/**',
    'src/generated/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
])
