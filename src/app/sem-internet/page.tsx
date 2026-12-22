import { headers } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { buttonClass } from '@/ui/button'
import { TwoWorlds } from '@/ui/illustrations'
import { OFFLINE_SCRIPT } from '@/ui/offline'

export async function generateMetadata() {
  return { title: (await getTranslations('offline'))('title') }
}

/**
 * O service worker guarda esta página, sem os scripts do app, e a mostra no lugar da que não abriu.
 * O endereço continua o da página pedida, então recarregar leva a ela. Nada aqui é de alguém.
 */
export default async function OfflinePage() {
  const t = await getTranslations('offline')
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-5 py-10">
      {/* Desenho parado, com o traço do tema: o mascote depende de JavaScript. */}
      <TwoWorlds className="w-56 [--color-on-vivid:var(--color-line)]" />
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <p>{t('body')}</p>
      {/* Um link, e não um botão: sem os scripts do app, nenhum botão ligaria. */}
      <a className={buttonClass('primary')} href="?" data-retry>
        {t('action')}
      </a>
      <script
        data-offline
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: OFFLINE_SCRIPT }}
      />
    </main>
  )
}
