import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { AUTO_THEME_SCRIPT, parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { ToastProvider } from '@/ui/feedback'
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
    // Fora dos buscadores até o lançamento.
    robots: { index: false, follow: false },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const preference = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value)
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <html
      lang={await getLocale()}
      className={`${bricolage.variable} ${dmSans.variable}`}
      data-theme={preference === 'auto' ? 'day' : preference}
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
      </head>
      <body>
        <NextIntlClientProvider>
          <ToastProvider>{children}</ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
