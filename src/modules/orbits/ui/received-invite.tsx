'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { AchievementKey } from '@/modules/planet/rules'
import { useMoments } from '@/modules/planet/ui/moments'
import { Button, buttonClass } from '@/ui/button'
import { callApi, tokenInAddress } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Notice, Skeleton } from '@/ui/feedback'
import { Step } from '@/ui/step'
import { BlockButton } from './orbit-actions'
import { ReportLink } from './report-link'

export function UnavailableInvite() {
  const t = useTranslations('inviteReceived')
  return (
    <Step title={t('unavailableTitle')}>
      <p>{t('unavailable')}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link className={buttonClass('primary')} href="/orbitas/codigo">
          {t('tryCode')}
        </Link>
        <Link className={buttonClass('quiet')} href="/">
          {t('home')}
        </Link>
      </div>
    </Step>
  )
}

/** Troca o token do endereço por um cookie e sai desta página, sem deixá-la no histórico. */
export function OpenInvite() {
  const t = useTranslations('inviteReceived')
  const [failure, setFailure] = useState<string>()
  useEffect(() => {
    let latest = ''
    const open = async () => {
      const token = (latest = tokenInAddress())
      setFailure(token ? undefined : 'INVITE_UNAVAILABLE')
      if (!token) return
      const { code } = await callApi('/invites/open', { token })
      if (latest !== token) return
      if (code) setFailure(code)
      else location.replace('/convite/aceitar')
    }
    void open()
    // Colar outro link nesta página muda só o trecho depois de "#", sem recarregar.
    addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  }, [])
  if (!failure) return <Skeleton label={t('opening')} />
  if (failure === 'INVITE_UNAVAILABLE' || failure === 'INVALID_INPUT') return <UnavailableInvite />
  return <Failure code={failure} />
}

type DecisionProps = { inviteId: string; signedIn: boolean }

export function InviteDecision({ inviteId, signedIn }: DecisionProps) {
  const t = useTranslations('inviteReceived')
  const router = useRouter()
  const [busy, setBusy] = useState<'accept' | 'decline'>()
  const [failure, setFailure] = useState<string>()
  const showMoments = useMoments()
  const decide = async (choice: 'accept' | 'decline') => {
    if (busy) return
    setBusy(choice)
    const { code, data } = await callApi(`/invites/${choice}`, { inviteId })
    setBusy(undefined)
    if (code) return setFailure(code)
    showMoments((data.earned ?? []) as AchievementKey[])
    router.replace(choice === 'accept' ? `/orbitas/${data.id}` : '/convite/recusado')
  }
  return (
    <div className="grid gap-3">
      <Failure code={failure} />
      {signedIn ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" busy={busy === 'accept'} onClick={() => decide('accept')}>
            {busy === 'accept' ? t('accepting') : t('accept')}
          </Button>
          <Button busy={busy === 'decline'} onClick={() => decide('decline')}>
            {busy === 'decline' ? t('declining') : t('decline')}
          </Button>
        </div>
      ) : (
        <>
          <Link className={buttonClass('primary')} href="/cadastro">
            {t('signUp')}
          </Link>
          <Link className={buttonClass()} href="/entrar">
            {t('signIn')}
          </Link>
          <Button variant="quiet" busy={busy === 'decline'} onClick={() => decide('decline')}>
            {busy === 'decline' ? t('declining') : t('unknown')}
          </Button>
        </>
      )}
    </div>
  )
}

/** Depois de recusar, quem tem conta pode se proteger de quem enviou. */
export function InviterSafety({ name }: { name: string }) {
  const t = useTranslations('inviteReceived')
  const tr = useTranslations('orbits')
  const [blocked, setBlocked] = useState(false)
  return (
    <div className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
      <p>{t('declinedSafety')}</p>
      <div role="status">
        {blocked && (
          <Notice tone="success" title={tr('block.done')}>
            {t('blocked')}
          </Notice>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {!blocked && (
          <BlockButton name={name} path="/invites/block" onDone={() => setBlocked(true)} />
        )}
        <ReportLink href="/convite/denunciar" name={name} />
      </div>
    </div>
  )
}
