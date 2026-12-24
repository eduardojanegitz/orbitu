import '@app/ui/styles/tokens.css'
import { loadFont as loadDisplay } from '@remotion/google-fonts/BricolageGrotesque'
import { loadFont as loadText } from '@remotion/google-fonts/DMSans'
import { useVideoConfig } from 'remotion'

/** As fontes do app (src/app/layout.tsx). */
const display = loadDisplay('normal', { weights: ['700', '800'], subsets: ['latin', 'latin-ext'] })
const text = loadText('normal', { weights: ['500', '700'], subsets: ['latin', 'latin-ext'] })
export const DISPLAY = `${display.fontFamily}, system-ui, sans-serif`
export const TEXTO = `${text.fontFamily}, system-ui, sans-serif`

export const COR = {
  creme: '#F8EFDC',
  papel: '#FFF9EC',
  lavanda: '#B7A1ED',
  coral: '#FF7656',
  amarelo: '#FBCB48',
  tinta: '#282139',
  noite: '#1D172B',
  noite2: '#382F50',
} as const

export const titulo = (px: number) =>
  ({
    fontFamily: DISPLAY,
    fontWeight: 800,
    fontSize: px,
    lineHeight: 0.98,
    letterSpacing: '-0.04em',
  }) as const
export const texto = (px: number, peso: 500 | 700 = 700) =>
  ({ fontFamily: TEXTO, fontWeight: peso, fontSize: px, lineHeight: 1.25 }) as const

/** Largura, altura e se é o corte em pé. */
export function useTela() {
  const { width: L, height: A } = useVideoConfig()
  return { L, A, v: A > L }
}
