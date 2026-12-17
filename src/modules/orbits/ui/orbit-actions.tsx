'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useToast } from '@/ui/feedback'
import { ConfirmAction } from './confirm-action'

/** Sai da órbita que acabou e mostra o aviso na lista. */
function useLeave() {
  const toast = useToast()
  const router = useRouter()
  return (text: string) => {
    toast(text)
    router.replace('/orbitas')
    router.refresh()
  }
}

export function EndButton({ id, name }: { id: string; name: string }) {
  const t = useTranslations('orbits.end')
  const leave = useLeave()
  return (
    <ConfirmAction
      texts={{
        open: t('open'),
        title: t('title', { name }),
        body: t('body'),
        confirm: t('confirm'),
        keep: t('keep'),
      }}
      path={`/orbits/${id}/end`}
      onDone={() => leave(t('done'))}
    />
  )
}

/** Desfazer antes do aceite é o mesmo encerramento, sem ninguém do outro lado. */
export function DiscardButton({ id }: { id: string }) {
  const t = useTranslations('orbits.discard')
  const leave = useLeave()
  return (
    <ConfirmAction
      quiet
      texts={{
        open: t('open'),
        title: t('title'),
        body: t('body'),
        confirm: t('confirm'),
        keep: t('keep'),
      }}
      path={`/orbits/${id}/end`}
      onDone={() => leave(t('done'))}
    />
  )
}

type BlockProps = { name: string; path: string; onDone?: () => void }

export function BlockButton({ name, path, onDone }: BlockProps) {
  const t = useTranslations('orbits.block')
  const leave = useLeave()
  return (
    <ConfirmAction
      texts={{
        open: t('open', { name }),
        title: t('title', { name }),
        body: t('body'),
        confirm: t('confirm'),
        keep: t('keep'),
      }}
      path={path}
      onDone={onDone ?? (() => leave(t('done')))}
    />
  )
}
