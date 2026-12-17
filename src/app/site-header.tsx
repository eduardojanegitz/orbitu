import Link from 'next/link'
import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { getCurrentUser } from '@/modules/identity/current-user'
import { Logo } from '@/ui/logo'
import { parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { ThemeControl } from '@/ui/theme-control'

export async function SiteHeader() {
  const t = await getTranslations('account')
  const user = await getCurrentUser()
  const preference = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value)
  return (
    <header className="flex items-center justify-between gap-4">
      <Link href="/" aria-label={t('home')} className="py-2">
        <Logo className="h-8 w-auto" />
      </Link>
      {/* Com conta, o tema fica em Preferências. */}
      {!user?.registered && <ThemeControl initial={preference} />}
    </header>
  )
}
