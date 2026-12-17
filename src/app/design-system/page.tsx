import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { Catalog } from './catalog'
import { auditContrast } from './contrast'
import './catalog.css'

export const metadata: Metadata = { title: 'Design system' }

// Ferramenta interna, com dados fictícios: não existe em produção.
export default async function DesignSystemPage() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const css = await readFile(path.join(process.cwd(), 'src/ui/styles/tokens.css'), 'utf8')
  const theme = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value)
  return <Catalog contrast={auditContrast(css)} theme={theme} />
}
