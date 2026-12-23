import Link from 'next/link'
import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { getCurrentUser } from '@/modules/identity/current-user'
import { buttonClass } from '@/ui/button'
import { Tag } from '@/ui/content'
import { SealedVotes } from '@/ui/illustrations'
import { Logo } from '@/ui/logo'
import { searchable } from '@/platform/search'
import { Mascot } from '@/ui/mascots/mascot'
import { parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { ThemeControl } from '@/ui/theme-control'
import { Meeting } from './_landing/meeting'
import { Duo } from '@/ui/poke'
import { TryIt } from './_landing/try-it'
import EPISODES from './fictional-episodes.json'
import './_landing/landing.css'

const CARDS = ['elevador', 'mala', 'despertador'].map((id) => EPISODES.find((e) => e.id === id)!)
const UNIVERSES = ['friends', 'movies', 'series', 'trips', 'foods', 'outings', 'games'] as const

export async function generateMetadata() {
  const t = await getTranslations('meta')
  return { title: { absolute: t('home') }, ...searchable('/') }
}

export default async function Landing() {
  const t = await getTranslations('home')
  const user = await getCurrentUser()
  const theme = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value)
  const action = (
    <Link className={buttonClass('primary')} href={user ? '/orbitas' : '/cadastro'}>
      {user ? t('account') : t('start')}
    </Link>
  )
  return (
    <div className="land">
      <div className="hero">
        <header className="flex min-h-14 items-center justify-between gap-4">
          {/* Com conta, o tema fica em Preferências. */}
          {!user?.registered && <ThemeControl initial={theme} />}
          <Link
            className="ml-auto py-3 font-bold no-underline hover:underline"
            href={user ? '/orbitas' : '/entrar'}
          >
            {user ? t('account') : t('signIn')}
          </Link>
        </header>
        <Logo className="hero-logo" />
        <div className="hero-body">
          <div className="hero-text">
            <h1>{t('title')}</h1>
            <p className="text-(length:--text-lg)">{t('lead')}</p>
            {action}
            <p className="text-(length:--text-sm)">{t('status')}</p>
          </div>
          <Duo planetClassName="hero-planet" starClassName="hero-star" />
        </div>
      </div>

      <main>
        <div className="sides land-vivid">
          <div className="bg-highlight">
            <div>
              <h2>{t('you.title')}</h2>
              <p>{t('you.body')}</p>
            </div>
            <Mascot kind="planet" pose="like" className="side-mascot" />
          </div>
          <div className="bg-accent">
            <div>
              <h2>{t('other.title')}</h2>
              <p>{t('other.body')}</p>
            </div>
            <Mascot kind="star" pose="maybe" className="side-mascot" />
          </div>
        </div>

        <section className="land-section">
          <div className="relative z-1 mb-10 text-center">
            <h2>{t('try.title')}</h2>
            <p className="mt-4">{t('try.body')}</p>
          </div>
          <TryIt episodes={CARDS} />
        </section>

        <section className="land-section land-vivid bg-highlight">
          <h2 className="max-w-[14ch]">{t('match.title')}</h2>
          <p className="mt-4 max-w-[46ch]">{t('match.body')}</p>
          <Meeting />
        </section>

        <section className="land-section grid items-center gap-10 md:grid-cols-[1.3fr_1fr]">
          <div className="grid justify-items-start gap-5">
            <h2>{t('secret.title')}</h2>
            <p className="max-w-[46ch]">{t('secret.body')}</p>
            <Link className={buttonClass()} href="/privacidade">
              {t('secret.link')}
            </Link>
          </div>
          <SealedVotes className="w-full max-w-md justify-self-center" />
        </section>

        <section className="land-section border-t-3 border-line bg-surface">
          <h2>{t('universes.title')}</h2>
          <p className="mt-4 max-w-[46ch]">{t('universes.body')}</p>
          <ul className="universes">
            {UNIVERSES.map((name) => (
              <li key={name}>
                {t(`universes.${name}`)} <Tag>{t('universes.ready')}</Tag>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-[70ch] text-(length:--text-sm) text-muted">
            {t('universes.notice')}
          </p>
        </section>
      </main>

      <footer className="land-section farewell">
        <h2>{t('end')}</h2>
        {action}
        <Link className="py-3" href="/termos">
          {t('terms')}
        </Link>
        <Link className="py-3" href="/privacidade">
          {t('privacy')}
        </Link>
        <Link className="py-3" href="/creditos">
          {t('credits')}
        </Link>
        <div className="flex w-full max-w-sm">
          <Mascot kind="planet" pose="like" className="w-1/2" />
          <Mascot kind="star" pose="like" className="w-1/2" />
        </div>
      </footer>
    </div>
  )
}
