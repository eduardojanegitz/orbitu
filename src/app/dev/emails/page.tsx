import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { SiteHeader } from '@/app/site-header'
import type { Email } from '@/platform/email'
import { readEnv } from '@/platform/env'

/** Caixa de entrada local. O modo de captura é recusado na Vercel (env.ts). */
export default async function InboxPage() {
  const { EMAIL_TRANSPORT, MAIL_DIR } = readEnv()
  if (EMAIL_TRANSPORT !== 'capture') notFound()
  const t = await getTranslations('inbox')
  const files = (await readdir(MAIL_DIR).catch(() => [])).sort().reverse().slice(0, 20)
  const emails = await Promise.all(
    files.map(async (file) => {
      const content = await readFile(join(/* turbopackIgnore: true */ MAIL_DIR, file), 'utf8')
      return { file, email: JSON.parse(content) as Email }
    }),
  )
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <main className="grid gap-6 py-8">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{emails.length ? t('body') : t('empty')}</p>
        {emails.map(({ file, email }) => {
          const url = email.text.match(/https?:\/\/\S+/)?.[0]
          return (
            <article key={file} className="border-t-3 border-line pt-4 wrap-anywhere">
              <h2 className="text-(length:--text-title)">{email.subject}</h2>
              <p className="text-muted">{t('to', { to: email.to })}</p>
              <p className="whitespace-pre-line">{email.text}</p>
              {url && (
                <a className="inline-block py-3 font-bold" href={url}>
                  {t('open')}
                </a>
              )}
            </article>
          )
        })}
      </main>
    </div>
  )
}
