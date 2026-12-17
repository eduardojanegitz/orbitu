import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getCurrentUser } from '@/modules/identity/current-user'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'
import { SiteHeader } from './site-header'

// Página provisória. A landing aprovada entra na entrega 1.5.
export default async function Home() {
  const t = await getTranslations('home')
  const user = await getCurrentUser()
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-5">
      <SiteHeader />
      <main className="grid flex-1 items-center gap-8 py-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-(length:--text-hero) leading-[.92]">{t('title')}</h1>
          <p className="mt-6 max-w-[42ch] text-(length:--text-lg)">{t('status')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {user ? (
              <Link className={buttonClass('primary')} href="/orbitas">
                {t('account')}
              </Link>
            ) : (
              <>
                <Link className={buttonClass('primary')} href="/cadastro">
                  {t('signUp')}
                </Link>
                <Link className={buttonClass()} href="/entrar">
                  {t('signIn')}
                </Link>
              </>
            )}
          </div>
          <Link className="mt-4 inline-block py-3" href="/privacidade">
            {t('privacy')}
          </Link>
        </div>
        <div className="flex w-full max-w-80 md:max-w-none">
          <Mascot kind="planet" className="w-1/2" />
          <Mascot kind="star" className="w-1/2" />
        </div>
      </main>
    </div>
  )
}
