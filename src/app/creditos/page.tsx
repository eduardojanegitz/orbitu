import { getTranslations } from 'next-intl/server'
import { searchable } from '@/platform/search'
import { SiteHeader } from '../site-header'
import { BackLink } from '@/ui/links'
import { buttonClass } from '@/ui/button'

export async function generateMetadata() {
  return { title: (await getTranslations('credits'))('title'), ...searchable('/creditos') }
}

const SECTIONS = ['tmdb', 'brands', 'fonts'] as const

export default async function CreditsPage() {
  const t = await getTranslations('credits')
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <main className="grid max-w-[65ch] gap-8 py-8 lg:py-14">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        {SECTIONS.map((key) => (
          <section key={key}>
            <h2 className="text-(length:--text-title)">{t(`${key}.title`)}</h2>
            <p className="mt-2">{t(`${key}.body`)}</p>
          </section>
        ))}
        {/* Logotipo oficial, sem mudança. As cores claras dele pedem fundo escuro nos dois temas. */}
        <p className="notice justify-self-start bg-(--color-on-vivid)">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG pequeno, sem o que otimizar */}
          <img src="/tmdb.svg" alt="TMDB" width={185} height={24} className="max-w-full" />
        </p>
        {/* Texto exigido pelo TMDB, no idioma em que ele o define. */}
        <p lang="en" className="notice bg-halo">
          {t('tmdbNotice')}
        </p>
        <a className={buttonClass()} href="https://www.themoviedb.org/" rel="noreferrer">
          {t('tmdbLink')}
        </a>
        <BackLink href="/">{t('home')}</BackLink>
      </main>
    </div>
  )
}
