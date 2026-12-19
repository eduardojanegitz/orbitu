/** Pares de cor usados na interface, com o mínimo da WCAG 2.2 AA. */
export const CONTRAST_PAIRS: [fg: string, bg: string, min: number, use: string][] = [
  ['text', 'bg', 4.5, 'Texto na página'],
  ['text', 'surface', 4.5, 'Texto em cards'],
  ['text-muted', 'bg', 4.5, 'Texto de apoio na página'],
  ['text-muted', 'surface', 4.5, 'Texto de apoio em cards'],
  ['text', 'halo', 4.5, 'Texto sobre o halo'],
  ['text', 'under', 4.5, 'Texto na própria mensagem do chat'],
  ['on-vivid', 'accent', 4.5, 'Texto sobre coral'],
  ['on-vivid', 'highlight', 4.5, 'Texto sobre amarelo'],
  ['on-vivid', 'companion', 4.5, 'Texto sobre lavanda'],
  ['on-vivid', 'vote-no', 4.5, 'Ícone de não curtir'],
  ['danger', 'bg', 4.5, 'Mensagem de erro na página'],
  ['danger', 'surface', 4.5, 'Mensagem de erro em cards'],
  ['on-danger', 'danger-fill', 4.5, 'Texto do botão destrutivo'],
  ['text', 'danger-surface', 4.5, 'Texto em aviso de erro'],
  ['success', 'bg', 4.5, 'Confirmação na página'],
  ['text', 'success-surface', 4.5, 'Texto em aviso de sucesso'],
  ['on-sky', 'sky', 4.5, 'Foco e contornos no céu'],
  ['highlight', 'sky', 3, 'Estrelas no céu'],
  ['companion', 'sky', 3, 'Linhas da constelação'],
  ['line', 'bg', 3, 'Contorno de controles na página'],
  ['line', 'surface', 3, 'Contorno de controles em cards'],
]

type Tokens = Record<string, string>

function parseTokens(css: string): { day: Tokens; night: Tokens } {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const block = (selector: RegExp): Tokens =>
    Object.fromEntries(
      [...(clean.match(selector)?.[1] ?? '').matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [
        m[1]!,
        m[2]!.trim(),
      ]),
    )
  const day = block(/:root\s*{([\s\S]*?)\n}/)
  return { day, night: { ...day, ...block(/\[data-theme=['"]night['"]\]\s*{([\s\S]*?)\n}/) } }
}

function resolve(tokens: Tokens, name: string): string {
  const value = tokens[name]
  if (!value) throw new Error(`Token inexistente: --${name}`)
  const reference = value.match(/^var\(--([\w-]+)\)$/)?.[1]
  return reference ? resolve(tokens, reference) : value
}

function luminance(hex: string): number {
  const channel = (start: number) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

export function contrastRatio(a: string, b: string): number {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

export function auditContrast(css: string) {
  const themes = parseTokens(css)
  return CONTRAST_PAIRS.map(([fg, bg, min, use]) => {
    const measure = (tokens: Tokens) => {
      const pair = { fg: resolve(tokens, `color-${fg}`), bg: resolve(tokens, `color-${bg}`) }
      const ratio = contrastRatio(pair.fg, pair.bg)
      return { ...pair, ratio, passes: ratio >= min }
    }
    return { use, min, day: measure(themes.day), night: measure(themes.night) }
  })
}
export type ContrastRow = ReturnType<typeof auditContrast>[number]
