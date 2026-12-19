// Gera os arquivos de ícone e a imagem de compartilhamento. Rodar só se o símbolo mudar:
// node docs/brand/simbolo/gerar.mjs
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const [INK, CREAM, CORAL, YELLOW, LAVENDER] = [
  '#282139',
  '#F8EFDC',
  '#FF7656',
  '#FBCB48',
  '#B7A1ED',
]
const STAR =
  'M50.5 35.600Q51.940 47.360 59.500 49.6Q51.940 51.840 50.5 63.600Q49.060 51.840 41.500 49.6Q49.060 47.360 50.5 35.600Z'

/** Dois mundos que se cruzam. `small`: abaixo de 48 px, sem a estrela e com traço mais grosso. */
const symbol = ({ small = false, scale = small ? 1.03 : 0.92 } = {}) => {
  const line = `fill="none" stroke="${INK}" stroke-width="${small ? 7 : 5}"`
  const star = `<path d="${STAR}" transform="rotate(14 50.5 49.6)" fill="${INK}"/>`
  return `<g transform="translate(50 50) scale(${scale}) translate(-48 -51.5)"><clipPath id="a"><circle cx="35" cy="55" r="29"/></clipPath><circle cx="35" cy="55" r="29" fill="${CORAL}"/><circle cx="64" cy="45" r="26" fill="${LAVENDER}"/><circle cx="64" cy="45" r="26" fill="${CREAM}" clip-path="url(#a)"/><circle cx="35" cy="55" r="29" ${line}/><circle cx="64" cy="45" r="26" ${line}/>${small ? '' : star}</g>`
}
const svg = (content, attributes = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${attributes}>${content}</svg>`

const browser = await chromium.launch()
const shoot = async (html, width, height, path) => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`)
  await page.addScriptTag({ path: 'docs/brand/rodada-2/brand.js' })
  await page.evaluate(async () => {
    const slot = document.querySelector('#logo')
    if (slot) slot.innerHTML = window.eval('logo()')
    await document.fonts.ready
  })
  const image = await page.screenshot({ path, omitBackground: true })
  await page.close()
  return image
}

writeFileSync('src/app/icon.svg', svg(symbol({ small: true })) + '\n')

// Fundo até a borda: o iOS arredonda sozinho.
await shoot(
  svg(`<rect width="100" height="100" fill="${YELLOW}"/>${symbol()}`, ' width="180"'),
  180,
  180,
  'src/app/apple-icon.png',
)

// Instalação no celular. O Android recorta o `maskable`: o símbolo fica na área segura.
for (const [name, size, scale] of [
  ['icon-192', 192, 0.92],
  ['icon-512', 512, 0.92],
  ['icon-maskable', 512, 0.7],
])
  await shoot(
    svg(
      `<rect width="100" height="100" fill="${YELLOW}"/>${symbol({ scale })}`,
      ` width="${size}"`,
    ),
    size,
    size,
    `public/${name}.png`,
  )

// O ICO aceita um PNG dentro: cabeçalho de 22 bytes e a imagem.
const png = await shoot(svg(symbol({ small: true }), ' width="32"'), 32, 32)
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header.writeUInt8(32, 6)
header.writeUInt8(32, 7)
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(png.length, 14)
header.writeUInt32LE(22, 18)
writeFileSync('src/app/favicon.ico', Buffer.concat([header, png]))

await shoot(
  `<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&display=block" rel="stylesheet">
  <div style="width:1200px;height:630px;background:${YELLOW};color:${INK};position:relative;overflow:hidden">
    <div style="position:absolute;right:-40px;top:20px;width:620px">${svg(symbol())}</div>
    <div id="logo" style="position:absolute;left:64px;top:70px;width:540px"></div>
    <p style="position:absolute;left:64px;bottom:64px;width:560px;font:800 66px/1 'Bricolage Grotesque';letter-spacing:-.035em">Dois mundos. Infinitas descobertas.</p>
  </div>`,
  1200,
  630,
  'src/app/opengraph-image.png',
)
await browser.close()
