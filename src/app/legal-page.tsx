import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { TERMS_VERSION } from '@/modules/identity/rules'
import { readEnv } from '@/platform/env'
import { SiteHeader } from './site-header'
import { buttonClass } from '@/ui/button'

type Section = { title: string; body: string[]; list?: string[] }

/** Termos e privacidade: o resumo primeiro, depois o texto inteiro. Sem mascote nem humor. */
export async function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const t = await getTranslations('legal')
  const text = await getTranslations(kind)
  const { OPERATOR_NAME: name, CONTACT_EMAIL: email } = readEnv()
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <main className="grid max-w-[65ch] gap-8 py-8 lg:py-14">
        <div>
          <h1 className="text-(length:--text-heading)">{text('title')}</h1>
          <p className="mt-2 text-muted">
            {t('version', { date: TERMS_VERSION.split('-').reverse().join('/') })}
          </p>
        </div>
        <p className="notice bg-halo">
          <b>{t('draftTitle')}</b>
          <br />
          {t('draft')}
        </p>
        <section>
          <h2 className="text-(length:--text-title)">{t('summary')}</h2>
          <List items={text.raw('summary') as string[]} />
        </section>
        {(text.raw('sections') as Section[]).map(({ title, body, list }) => (
          <section key={title}>
            <h2 className="text-(length:--text-title)">{title}</h2>
            {body.map((paragraph) => (
              <p key={paragraph} className="mt-2">
                {paragraph}
              </p>
            ))}
            {list && <List items={list} />}
          </section>
        ))}
        <section>
          <h2 className="text-(length:--text-title)">{t('contact.title')}</h2>
          {name && email ? (
            <>
              <p className="mt-2">{t('contact.who', { name })}</p>
              <p className="mt-2 wrap-anywhere">
                {t.rich('contact.write', {
                  email,
                  mail: (chunks) => <a href={`mailto:${email}`}>{chunks}</a>,
                })}
              </p>
            </>
          ) : (
            <p className="mt-2">{t('contact.pending')}</p>
          )}
        </section>
        <Link
          className={`${buttonClass()} justify-self-start`}
          href={kind === 'terms' ? '/privacidade' : '/termos'}
        >
          {t(kind === 'terms' ? 'toPrivacy' : 'toTerms')}
        </Link>
      </main>
    </div>
  )
}

const List = ({ items }: { items: string[] }) => (
  <ul className="mt-2 grid list-disc gap-2 pl-5">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
)
