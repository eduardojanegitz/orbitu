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
          selector: 'MemberExpression[property.name=/^(vote|favorite)$/]',
          message: 'Só src/modules/discovery acessa votos e favoritos.',
        },
        {
          selector:
            'Property[key.name=/^(votes|favorites)$/][value.type=/^(ObjectExpression|Literal)$/]',
          message: 'Só src/modules/discovery inclui votos ou favoritos em uma consulta.',
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'docs/**',
    'video/**',
    'src/generated/**',
    'playwright-report/**',
    'workers/**/.wrangler/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
])
