import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { MomentProvider } from '@/modules/planet/ui/moments'
import { readEnv } from '@/platform/env'
import { MOTION_COOKIE, motionValue, parseReduceMotion } from '@/ui/motion'
import { HAPTICS_COOKIE, onValue, parseOn, SOUND_COOKIE } from '@/ui/sound'
import { AUTO_THEME_SCRIPT, parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { EARLY_TAP_SCRIPT } from '@/ui/early-tap'
import { INSTALL_SCRIPT } from '@/ui/install'
import { ToastProvider } from '@/ui/feedback'
import { ThemeFollower } from '@/ui/theme-follower'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-bricolage',
})
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return {
    title: { default: t('title'), template: `%s | ${t('title')}` },
    description: t('description'),
    metadataBase: new URL(readEnv().APP_URL),
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: t('title'),
      title: t('home'),
      description: t('shareDescription'),
    },
    twitter: { card: 'summary_large_image' },
    // Fora dos buscadores. Só as páginas públicas mudam isso, com `searchable` (ADR 0048).
    robots: { index: false, follow: false },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies()
  const preference = parseThemePreference(jar.get(THEME_COOKIE)?.value)
  const reduceMotion = parseReduceMotion(jar.get(MOTION_COOKIE)?.value)
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <html
      lang={await getLocale()}
      className={`${bricolage.variable} ${dmSans.variable}`}
      data-theme={preference === 'auto' ? 'day' : preference}
      data-motion={motionValue(reduceMotion)}
      data-sound={onValue(parseOn(jar.get(SOUND_COOKIE)?.value))}
      data-haptics={onValue(parseOn(jar.get(HAPTICS_COOKIE)?.value))}
      suppressHydrationWarning
    >
      <head>
        {preference === 'auto' && (
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: AUTO_THEME_SCRIPT }}
          />
        )}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: `${EARLY_TAP_SCRIPT};${INSTALL_SCRIPT}` }}
        />
      </head>
      <body>
        <NextIntlClientProvider>
          <ThemeFollower />
          <ToastProvider>
            <MomentProvider>{children}</MomentProvider>
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
