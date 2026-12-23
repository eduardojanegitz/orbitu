import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { requirePageUser } from '@/modules/identity/current-user'
import { describeDevice, listSessions } from '@/modules/identity/sessions'
import { PasswordSection } from '@/modules/identity/ui/password-section'
import { SessionList } from '@/modules/identity/ui/session-list'
import { TwoFactorSection } from '@/modules/identity/ui/two-factor-section'
import { buttonClass } from '@/ui/button'
import { BackLink } from '@/ui/links'

export async function generateMetadata() {
  return { title: (await getTranslations('security'))('title') }
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
    <h2 className="text-(length:--text-title)">{title}</h2>
    {children}
  </section>
)

export default async function SecurityPage() {
  const user = await requirePageUser()
  const t = await getTranslations('security')
  const format = await getFormatter()
  const sessions = (await listSessions(user.id)).map(({ id, userAgent, createdAt }) => {
    const { browser, system } = describeDevice(userAgent)
    return {
      id,
      device: t('sessions.device', {
        browser: browser ?? t('sessions.unknownBrowser'),
        system: system ?? t('sessions.unknownSystem'),
      }),
      since: t('sessions.since', {
        date: format.dateTime(createdAt, { dateStyle: 'medium', timeStyle: 'short' }),
      }),
      current: id === user.sessionId,
    }
  })
  return (
    <div className="grid gap-10">
      <div>
        <BackLink href="/voce">{t('back')}</BackLink>
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      </div>
      <Section title={t('password.title')}>
        <PasswordSection hasPassword={user.hasPassword} />
      </Section>
      <Section title={t('twoFactor.title')}>
        <TwoFactorSection enabled={user.twoFactorEnabled} hasPassword={user.hasPassword} />
        {user.hasGoogle && <p className="text-muted">{t('twoFactor.google')}</p>}
      </Section>
      <Section title={t('sessions.title')}>
        <p>{t('sessions.body')}</p>
        <SessionList sessions={sessions} />
      </Section>
      <Section title={t('data.title')}>
        <p>{t('data.body')}</p>
        {/* Rota de arquivo: o navegador baixa sem sair da página. */}
        <a className={buttonClass()} href="/api/account/export" download>
          {t('data.download')}
        </a>
      </Section>
      <Section title={t('delete.title')}>
        <p>{t('delete.body')}</p>
        <Link className={buttonClass()} href="/voce/seguranca/excluir">
          {t('delete.open')}
        </Link>
      </Section>
    </div>
  )
}
