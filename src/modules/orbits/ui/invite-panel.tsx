'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Dialog, useToast } from '@/ui/feedback'
import { QrCode } from '@/ui/qr-code'
import { ConfirmAction } from './confirm-action'

const never = () => () => {}
const canShare = () => typeof navigator.share === 'function'

/** Ao voltar para a aba, busca o estado atual: a outra pessoa pode ter aceitado. */
function useRefreshOnReturn() {
  const router = useRouter()
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && router.refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [router])
}

type InvitePanelProps = { id: string; url: string; code: string; expires: string }

export function InvitePanel({ id, url, code, expires }: InvitePanelProps) {
  const t = useTranslations('orbits.invite')
  const toast = useToast()
  const router = useRouter()
  const shareable = useSyncExternalStore(never, canShare, () => false)
  useRefreshOnReturn()

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => toast(t('copied')),
      () => toast(t('copyFailed')),
    )
  // Rejeita quando a pessoa fecha a janela do sistema: não é um erro.
  const share = () => navigator.share({ text: t('shareText'), url }).catch(() => {})

  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8">
      <QrCode value={url} label={t('qr')} />
      <div className="grid justify-items-start gap-4">
        <p>
          {t('code')}
          <br />
          <b className="text-(length:--text-title) select-all">{code}</b>
          <br />
          <span className="text-muted">{expires}</span>
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={copy}>
            {t('copy')}
          </Button>
          {shareable && <Button onClick={share}>{t('share')}</Button>}
        </div>
        <ConfirmAction
          quiet
          texts={{
            open: t('cancel'),
            title: t('cancelTitle'),
            body: t('cancelBody'),
            confirm: t('cancelConfirm'),
            keep: t('keep'),
          }}
          path={`/orbits/${id}/invite`}
          method="DELETE"
          onDone={() => {
            toast(t('cancelled'))
            router.refresh()
          }}
        />
      </div>
    </div>
  )
}

export function RenewInviteButton({ id }: { id: string }) {
  const t = useTranslations('orbits.invite')
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [asking, setAsking] = useState(false)
  // O servidor só pergunta quando há votos: eles são de quem convida, e o convite não os revela.
  const renew = async (votes?: 'keep' | 'delete') => {
    setBusy(true)
    const { code } = await callApi(`/orbits/${id}/invite`, { votes })
    setBusy(false)
    if (code === 'VOTES_CHOICE_NEEDED') return setAsking(true)
    setFailure(code)
    setAsking(false)
    if (!code) router.refresh()
  }
  return (
    <div className="grid justify-items-start gap-3">
      <Failure code={failure} />
      <Button variant="primary" busy={busy} onClick={() => renew()}>
        {busy ? t('renewing') : t('renew')}
      </Button>
      <Dialog
        open={asking}
        title={t('votes.title')}
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button autoFocus busy={busy} onClick={() => renew('keep')}>
              {t('votes.keep')}
            </Button>
            <Button variant="danger" busy={busy} onClick={() => renew('delete')}>
              {t('votes.delete')}
            </Button>
          </>
        }
      >
        <p>{t('votes.body')}</p>
      </Dialog>
    </div>
  )
}
