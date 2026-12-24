// O vídeo usa as peças do próprio app (mascotes, capas, letreiro, cores), pelo atalho @app.
// O React precisa ser um só: o do vídeo.
import { join } from 'node:path'

/** Os comandos rodam sempre de dentro de `video`; o Remotion não entende import.meta aqui. */
export const RAIZ = process.cwd()

export const usarApp = (config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...config.resolve?.alias,
      '@app': join(RAIZ, '../src'),
      react: join(RAIZ, 'node_modules/react'),
      'react-dom': join(RAIZ, 'node_modules/react-dom'),
    },
  },
})
