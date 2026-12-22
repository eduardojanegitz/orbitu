'use client'

import { useTranslations } from 'next-intl'
import { useState, useSyncExternalStore } from 'react'
import { Button } from './button'
import { askInstall, dismissInstall, readInstall, watchInstall } from './install'

const useInstall = () => useSyncExternalStore(watchInstall, readInstall, () => undefined)

/** Como instalar neste aparelho: um botão onde o navegador deixa, o passo a passo onde não. */
export function InstallGuide() {
  const t = useTranslations('install')
  const state = useInstall()
  const [accepted, setAccepted] = useState(false)
  // Reserva o espaço até o aparelho responder.
  if (!state) return <div className="min-h-24" />
  if (accepted || state === 'installed')
    return (
      <p className="notice" role="status">
        {t(accepted ? 'accepted' : 'installed')}
      </p>
    )
  if (state === 'prompt')
    return (
      <Button
        className="justify-self-start"
        variant="primary"
        onClick={async () => setAccepted(await askInstall())}
      >
        {t('action')}
      </Button>
    )
  if (state === 'menu') return <p>{t('menu')}</p>
  return (
    <div className="grid gap-3">
      <ol className="grid list-decimal gap-2 pl-6">
        <li>{t('apple.share')}</li>
        <li>{t('apple.add')}</li>
        <li>{t('apple.open')}</li>
      </ol>
      <p className="text-muted">{t('apple.hint')}</p>
    </div>
  )
}

const TOUCH = '(pointer: coarse)'
const watchTouch = (onChange: () => void) => {
  const touch = matchMedia(TOUCH)
  touch.addEventListener('change', onChange)
  return () => touch.removeEventListener('change', onChange)
}

/** O convite, só em aparelho de toque que ainda não instalou nem dispensou. */
export function InstallInvite() {
  const t = useTranslations('install')
  const state = useInstall()
  const touch = useSyncExternalStore(
    watchTouch,
    () => matchMedia(TOUCH).matches,
    () => false,
  )
  const [closed, setClosed] = useState(false)
  // Pelo menu, o navegador pode nem oferecer: quem quiser acha o caminho em Você.
  if (closed || !touch || !state || state === 'installed' || state === 'menu') return null
  const dismiss = () => {
    dismissInstall()
    setClosed(true)
  }
  return (
    <section className="notice grid gap-3" aria-labelledby="install-title">
      <h2 id="install-title" className="text-(length:--text-title)">
        {t('title')}
      </h2>
      <p>{t('body')}</p>
      <InstallGuide />
      <Button className="justify-self-start" onClick={dismiss}>
        {t('dismiss')}
      </Button>
    </section>
  )
}
