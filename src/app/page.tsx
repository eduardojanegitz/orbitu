import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { Logo } from '@/ui/logo'
import { Mascot } from '@/ui/mascots/mascot'
import { parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { ThemeControl } from '@/ui/theme-control'

// Página provisória. A landing aprovada entra na entrega 1.5.
export default async function Home() {
  const t = await getTranslations('home')
  const preference = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value)
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-5">
      <header className="flex items-center justify-between gap-4">
        <Logo className="h-8 w-auto" />
        <ThemeControl initial={preference} />
      </header>
      <main className="grid flex-1 items-center gap-8 py-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-(length:--text-hero) leading-[.92]">{t('title')}</h1>
          <p className="mt-6 max-w-[42ch] text-(length:--text-lg)">{t('status')}</p>
        </div>
        <div className="flex w-full max-w-80 md:max-w-none">
          <Mascot kind="planet" className="w-1/2" />
          <Mascot kind="star" className="w-1/2" />
        </div>
      </main>
    </div>
  )
}
