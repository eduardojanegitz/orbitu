'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button, buttonClass } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Dialog } from '@/ui/feedback'
import type { ChatMessage } from '../messages'
import { REACTION_NAMES, REACTIONS, type ReactionName } from '../rules'

type MessageOptionsProps = {
  orbitId: string
  message: ChatMessage
  onClose: () => void
  /** Depois de mudar no servidor. */
  onChange: (text: string) => void
}

/** Reagir, apagar a própria ou denunciar a da outra pessoa. */
export function MessageOptions({ orbitId, message, onClose, onChange }: MessageOptionsProps) {
  const t = useTranslations('chat')
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const { id, kind, mine, reactions } = message

  const act = async (action: string, body: object, done: string) => {
    if (busy) return
    setBusy(true)
    const { code } = await callApi(`/orbits/${orbitId}/${action}`, body)
    setBusy(false)
    if (code) return setFailure(code)
    onChange(done)
    onClose()
  }
  const react = (name: ReactionName) => {
    const reaction = reactions.mine === name ? null : name
    return act('react', { id, reaction }, t(reaction ? 'reacted' : 'unreacted'))
  }

  return (
    <Dialog
      open
      title={t(deleting ? 'delete.title' : 'react')}
      onClose={onClose}
      actions={
        deleting ? (
          <>
            <Button key="keep" autoFocus onClick={onClose}>
              {t('delete.keep')}
            </Button>
            <Button
              key="confirm"
              variant="danger"
              busy={busy}
              onClick={() => act('delete-message', { id }, t('deleted'))}
            >
              {t('delete.confirm')}
            </Button>
          </>
        ) : (
          <>
            {kind === 'TEXT' && mine && (
              <Button key="open" onClick={() => setDeleting(true)}>
                {t('delete.open')}
              </Button>
            )}
            {kind === 'TEXT' && !mine && (
              <Link className={buttonClass()} href={`/orbitas/${orbitId}/denunciar?mensagem=${id}`}>
                {t('report')}
              </Link>
            )}
            <Button key="close" variant="quiet" onClick={onClose}>
              {t('close')}
            </Button>
          </>
        )
      }
    >
      {deleting ? (
        <p>{t('delete.body')}</p>
      ) : (
        <div className="reactions">
          {REACTION_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              aria-label={t(`reactions.${name}`)}
              aria-pressed={reactions.mine === name}
              onClick={() => react(name)}
            >
              {REACTIONS[name]}
            </button>
          ))}
        </div>
      )}
      <Failure code={failure} />
    </Dialog>
  )
}
