// Prancha das capas novas dos universos prontos (ADR 0049). Protótipo: o app só usa os desenhos
// depois de aprovados. Uso: node docs/prototipos/universos/gerar.mjs
import { writeFileSync } from 'node:fs'

const INK = '#282139'
const CORAL = '#ff7656'
const YELLOW = '#fbcb48'
const LAVENDER = '#b7a1ed'
const CREAM = '#f8efdc'
const line = `stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
const thin = line.replace('"3"', '"2"')
const p = (d, fill = 'none', style = line, extra = '') =>
  `<path d="${d}" fill="${fill}" ${style} ${extra}/>`
const c = (x, y, r, fill, style = line) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${style}/>`
const r = (x, y, w, h, rx, fill, style = line) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${style}/>`
const g = (turn, inside) => `<g transform="rotate(${turn})">${inside}</g>`
// A mesma estrela de quatro pontas de `sparkle`, em src/ui/icons.tsx.
const star = (x, y, s, fill = YELLOW, style = thin) => {
  const k = s * 0.16
  return p(
    `M${x} ${y - s}Q${x + k} ${y - k} ${x + s} ${y}Q${x + k} ${y + k} ${x} ${y + s}Q${x - k} ${y + k} ${x - s} ${y}Q${x - k} ${y - k} ${x} ${y - s}Z`,
    fill,
    style,
  )
}

const GROUPS = {
  Viagens: [
    ['Praia', LAVENDER,
      p('M8 53q24-15 48 0Z', CREAM) +
      g('-14 30 28', p('M30 27v24') + p('M12 27a18 18 0 0 1 36 0Z', YELLOW) + p('M24 27q0-11 6-18 6 7 6 18Z', CORAL, thin)) +
      c(47, 43, 5, CORAL) + p('M8 59q4-4 8 0t8 0 8 0 8 0 8 0 8 0', 'none', thin)],
    ['Cidade grande', YELLOW,
      p('M31.5 14V6') + r(23, 14, 17, 40, 2, LAVENDER) + r(9, 28, 14, 26, 2, CREAM) + r(40, 33, 15, 21, 2, CORAL) +
      p('M28 21h2M34 21h2M28 28h2M34 28h2M28 35h2M34 35h2M28 42h2M34 42h2M14 35h4M14 42h4M45 40h5M45 47h5', 'none', thin) +
      p('M5 54h54') + star(51, 17, 6, CREAM)],
    ['Montanha', CORAL,
      c(49, 17, 7, YELLOW) + p('M27 52 44 26l16 26Z', CREAM) + p('M4 52 25 13l21 39Z', LAVENDER) +
      p('M25 13l-8 15 5-2 3 4 4-4 4 2Z', CREAM) + p('M36 52l8-12 8 12Z', YELLOW) + p('M44 45v7', 'none', thin)],
    ['Cachoeira', YELLOW,
      p('M22 17q10-6 20 0v34H22Z', CREAM) + p('M28 23v18M35 21v10M35 37v8', 'none', thin, `style="stroke:${LAVENDER};stroke-width:3"`) +
      p('M6 53V21q0-8 8-8 10 0 10 8v32Z', CORAL) + p('M40 53V24q0-7 9-7t9 7v29Z', CORAL) +
      p('M12 24h6M46 28h6', 'none', thin) + c(24, 50, 5, CREAM) + c(40, 50, 5, CREAM) + c(32, 52, 6, CREAM) + p('M5 57h54')],
    ['Cidade histórica', LAVENDER,
      p('M32 19V7M28 11h8') + p('M18 54V30l14-11 14 11v24Z', CREAM) +
      r(8, 26, 11, 28, 1, CREAM) + r(45, 26, 11, 28, 1, CREAM) +
      p('M6 26l7.5-11L21 26ZM43 26l7.5-11L58 26Z', CORAL) +
      p('M26 54v-9a6 6 0 0 1 12 0v9Z', CORAL) + c(32, 32, 3.5, YELLOW, thin) + p('M13.5 34v5M50.5 34v5', 'none', thin) + p('M5 54h54')],
  ],
  Comidas: [
    ['Pizza', CORAL,
      p('M11 22q21-10 42 0L32 57Z', YELLOW) + p('M8 20q24-14 48 0l-3 6q-21-10-42 0Z', CREAM) +
      c(25, 32, 4, CORAL, thin) + c(38, 31, 4, CORAL, thin) + c(32, 43, 3.5, CORAL, thin) + star(10, 44, 5, CREAM)],
    ['Lanche', LAVENDER,
      p('M12 48h40v1q0 8-8 8H20q-8 0-8-8Z', YELLOW) + r(9, 40, 46, 8, 4, INK, thin) +
      r(10, 28, 44, 7, 3.5, CORAL) + p('M9 35h46l-6 6-6-4-5 5-6-5-6 5-6-5-6 4Z', CREAM) +
      p('M12 29q0-19 20-19t20 19Z', YELLOW) + p('M23 20l2-1M32 16h2M41 21l-2-1M31 24h2', 'none', thin)],
    ['Macarrão e sopas', YELLOW,
      p('M36 27 55 8M42 28 60 14') + p('M13 33q1-11 19-11t19 11Z', CREAM) + p('M20 32q0-6 6-7M28 32q0-6 6-8M37 32q0-4 5-6', 'none', thin) +
      p('M9 33h46q-2 21-23 21T9 33Z', CORAL) + p('M24 54v4h16v-4', LAVENDER) + p('M14 40q3 0 5 3 3-3 6 0 3-3 6 0 3-3 6 0 3-3 6 0 2-3 6-3', 'none', thin) +
      p('M17 17q-4-4 0-8M26 15q-4-4 0-8', 'none', thin)],
    ['Comida de panela', CORAL,
      p('M14 36H7v7h7M50 36h7v7h-7', CREAM) + p('M13 31h38v15q0 9-9 9H22q-9 0-9-9Z', LAVENDER) +
      p('M10 31q1-11 22-11t22 11Z', YELLOW) + c(32, 17, 3.5, CREAM) + p('M21 40v6q0 2 2 2', 'none', thin) +
      p('M18 14q-4-4 0-8M46 14q-4-4 0-8', 'none', thin)],
    ['Doces', LAVENDER,
      p('M19 32 32 59l13-27Z', YELLOW) + p('M26 34l10 16M38 34 28 50', 'none', thin) +
      c(32, 17, 9.5, CORAL) + c(23, 28, 9, CREAM) + c(41, 28, 9, YELLOW) + p('M20 26v1M25 31v1M38 30v1M43 25v1M30 14v1M35 17v1', 'none', thin) + star(53, 12, 5)],
  ],
  Programas: [
    ['Em casa', LAVENDER,
      p('M13 52v5M51 52v5') + r(13, 17, 38, 26, 8, CORAL) + p('M32 18v18', 'none', thin) + r(16, 36, 32, 14, 3, CORAL) +
      r(6, 30, 12, 23, 6, YELLOW) + r(46, 30, 12, 23, 6, YELLOW) + g('12 27 30', r(21, 24, 13, 13, 3, CREAM, thin)) + star(53, 11, 5)],
    ['Ao ar livre', CORAL,
      p('M17 33V27a15 17 0 0 1 30 0v6') + p('M11 33h42l-4 22H15Z', YELLOW) + p('M15 45h34M24 35l2 20M40 35l-2 20', 'none', thin) +
      p('M9 31h46v5l-7 7-8-7-8 8-8-8-8 7-7-7Z', CREAM) + star(10, 14, 5)],
    ['Eventos', YELLOW,
      g('-12 32 33', p('M6 19h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10Z', LAVENDER) +
      p('M43 22v22', 'none', thin, 'stroke-dasharray="1 5"') + star(25, 33, 10, CREAM)) + star(11, 11, 5, CREAM)],
  ],
  Jogos: [
    ['Tabuleiro', YELLOW,
      p('M6 47l26-9 26 9-26 11Z', CREAM) + p('M19 42.5 45 52.5M45 42.5 19 52.5', 'none', thin) +
      p('M13 47q7-7 6-21h8q-1 14 6 21Z', CORAL) + c(23, 19, 8, CORAL) + p('M36 49q6-6 5-16h7q-1 10 5 16Z', LAVENDER) + c(44.5, 27, 7, LAVENDER)],
    ['Dados', CORAL,
      g('14 44 24', r(33, 11, 23, 23, 5, LAVENDER) + p('M40 18h0M49 27h0', 'none', line, 'style="stroke-width:5"')) +
      g('-10 25 40', r(9, 24, 31, 31, 6, CREAM) + p('M17 32h0M32 32h0M24.5 39.5h0M17 47h0M32 47h0', 'none', line, 'style="stroke-width:5.5"'))],
    ['Cartas', LAVENDER,
      g('-16 24 36', r(10, 13, 26, 38, 4, YELLOW) + star(18, 24, 6, CORAL)) +
      g('10 40 34', r(27, 14, 27, 39, 4, CREAM) + p('M40.5 42c-9-6-10-10-9-13 2-4 7-4 9 0 2-4 7-4 9 0 1 3 0 7-9 13Z', CORAL))],
  ],
}

const svg = (drawing) => `<svg viewBox="0 0 64 64" aria-hidden="true">${drawing}</svg>`
const cover = (background, drawing, kind) =>
  `<span class="${kind}" style="background:${background}">${svg(drawing)}</span>`
const board = (theme) => `<section class="${theme}">
<h1>Capas novas</h1>
<p>Protótipo para avaliar. Cada desenho serve a vários itens do mesmo tipo.</p>
${Object.entries(GROUPS)
  .map(
    ([name, list]) => `<h2>${name}</h2><ul>${list
      .map(
        ([label, background, drawing]) =>
          `<li>${cover(background, drawing, 'big')}<div>${cover(background, drawing, 'small')}<b>${label}</b></div></li>`,
      )
      .join('')}</ul>`,
  )
  .join('')}</section>`

writeFileSync(
  new URL('index.html', import.meta.url),
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Capas dos universos prontos</title><style>
*{box-sizing:border-box}body{margin:0;font:600 17px/1.4 system-ui,sans-serif}
section{padding:32px clamp(16px,4vw,48px)}.day{background:#f8efdc;color:#282139;--l:#282139}.night{background:#1d172b;color:#f8efdc;--l:#f8efdc}
h1{margin:0;font-size:2.2rem}p{margin:8px 0 0}h2{margin:32px 0 12px;padding-top:16px;border-top:3px solid var(--l)}
ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px;padding:0;margin:0;list-style:none}
.big,.small{display:grid;place-items:center;border:3px solid var(--l);overflow:hidden}
.big{aspect-ratio:4/3;border-radius:20px}.big svg{height:82%}.small{width:44px;height:44px;flex:none;border-radius:12px;border-width:2px}.small svg{width:36px}
li div{display:flex;gap:10px;align-items:center;margin-top:8px}
</style>${board('day')}${board('night')}</html>
`,
)
