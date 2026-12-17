'use client'

import { useLayoutEffect } from 'react'
import { applyTheme, parseThemePreference, THEME_COOKIE } from './theme'

const apply = () => {
  const saved = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=(\\w+)`))?.[1]
  applyTheme(parseThemePreference(saved))
}

/** No Auto, o tema acompanha o aparelho. O servidor não sabe qual é, então o navegador corrige. */
export function ThemeFollower() {
  // Sem lista de dependências: vale também quando o servidor reenvia a página.
  useLayoutEffect(apply)
  useLayoutEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [])
  return null
}
