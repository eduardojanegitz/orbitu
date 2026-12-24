// Quadros soltos, para revisar: node scripts/quadros.mjs 30 120 | node scripts/quadros.mjs --vertical 30 120
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'
import { RAIZ, usarApp } from './webpack.mjs'

const vertical = process.argv.includes('--vertical')
const quadros = process.argv.slice(2).map(Number).filter(Number.isFinite)
const serveUrl = await bundle({ entryPoint: join(RAIZ, 'src/index.ts'), webpackOverride: usarApp })
const puppeteerInstance = await openBrowser('chrome')
const id = vertical ? 'Vertical' : 'Divulgacao'
const composition = await selectComposition({ serveUrl, id, puppeteerInstance })
mkdirSync(join(RAIZ, 'out/quadros'), { recursive: true })
await Promise.all(
  [0, 1, 2, 3].map(async (n) => {
    for (const frame of quadros.filter((_, i) => i % 4 === n))
      await renderStill({
        composition,
        serveUrl,
        frame,
        puppeteerInstance,
        output: join(RAIZ, `out/quadros/${vertical ? 'v' : 'h'}${frame}.jpg`),
        imageFormat: 'jpeg',
        jpegQuality: 80,
        scale: 0.4,
      })
  }),
)
await puppeteerInstance.close({ silent: true })
