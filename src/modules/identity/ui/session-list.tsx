'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { useToast } from '@/ui/feedback'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'

export type SessionItem = { id: string; device: string; since: string; current: boolean }

export function SessionList({ sessions }: { sessions: SessionItem[] }) {
  const t = useTranslations('security.sessions')
  const toast = useToast()
  const router = useRouter()
  const [busy, setBusy] = useState<string>()
  const [failure, setFailure] = useState<string>()

  const end = async (id?: string) => {
    if (busy) return
    setBusy(id ?? 'others')
    const { code } = id
      ? await callApi(`/account/sessions/${id}`, {}, 'DELETE')
      : await callApi('/auth/revoke-other-sessions')
    setFailure(code)
    setBusy(undefined)
    if (code) return
    toast(id ? t('ended') : t('endedOthers'))
    router.refresh()
  }

  return (
    <>
      <ul className="w-full list-none p-0">
        {sessions.map(({ id, device, since, current }) => (
          <li
            key={id}
            className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-under py-3"
          >
            <span>
              <b>{device}</b>
              <br />
              <span className="text-(length:--text-sm) text-muted">{since}</span>
            </span>
            {current ? (
              <span className="tag">{t('current')}</span>
            ) : (
              <Button
                busy={busy === id}
                aria-label={t('endLabel', { device, since })}
                onClick={() => end(id)}
              >
                {t('end')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Failure code={failure} />
      {sessions.length > 1 && (
        <Button busy={busy === 'others'} onClick={() => end()}>
          {t('endOthers')}
        </Button>
      )}
    </>
  )
}
