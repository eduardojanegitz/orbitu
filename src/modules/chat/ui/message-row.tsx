'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useTimeZone } from '@/modules/planning/ui/plan-time'
import { Button } from '@/ui/button'
import { ChatBubble } from '@/ui/content'
import { cx } from '@/ui/cx'
import { Failure } from '@/ui/failure'
import { MoreIcon } from '@/ui/icons'
import type { ChatMessage } from '../messages'
import { REACTIONS } from '../rules'
import { MessageCard } from './message-card'
import type { Outgoing } from './outbox'

type MessageRowProps = {
  message: ChatMessage
  other: string
  /** Endereço da órbita. */
  orbit: string
  hideSpoilers: boolean
  onOptions: (message: ChatMessage) => void
}

export function MessageRow({ message, onOptions, ...card }: MessageRowProps) {
  const t = useTranslations('chat')
  const format = useFormatter()
  const timeZone = useTimeZone() ?? undefined
  const { seq, kind, mine, text, sentAt, reactions } = message
  const isText = kind === 'TEXT'
  const deleted = isText && text === null
  const author = mine ? t('you') : card.other
  const time = sentAt && format.dateTime(new Date(sentAt), { timeStyle: 'short', timeZone })
  return (
    <li data-seq={seq} tabIndex={-1} className={cx('message', mine && isText && 'mine')}>
      <div className="message-row">
        {isText ? (
          <ChatBubble mine={mine}>
            <span className="sr-only">{t('said', { name: author })}</span>
            {deleted ? <em>{t('gone')}</em> : text}
          </ChatBubble>
        ) : (
          <MessageCard message={message} {...card} />
        )}
        {!deleted && (
          <button
            type="button"
            className="message-more"
            aria-haspopup="dialog"
            aria-label={isText ? t('options', { name: author, time: time! }) : t('optionsCard')}
            onClick={() => onOptions(message)}
          >
            <MoreIcon />
          </button>
        )}
      </div>
      <p className="message-meta">
        {(['mine', 'theirs'] as const).map((whose) => {
          const reaction = reactions[whose]
          return (
            reaction && (
              <span key={whose} className="reaction">
                <span aria-hidden="true">{REACTIONS[reaction]}</span>
                <span className="sr-only">{t(`reactions.${reaction}`)}</span>
                {whose === 'mine' ? t('you') : card.other}
              </span>
            )
          )
        })}
        {time && <time dateTime={sentAt}>{time}</time>}
      </p>
    </li>
  )
}

type WaitingRowProps = { message: Outgoing; onRetry: () => void; onDiscard: () => void }

/** A caminho, ou que não chegou. */
export function WaitingRow({ message, onRetry, onDiscard }: WaitingRowProps) {
  const t = useTranslations('chat')
  return (
    <li className="message mine">
      <div className="message-row">
        <ChatBubble mine>{message.text}</ChatBubble>
      </div>
      {message.status === 'failed' ? (
        <div className="grid justify-items-end gap-3 pt-2">
          <Failure code={message.code} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button onClick={onRetry}>{t('retry')}</Button>
            <Button variant="quiet" onClick={onDiscard}>
              {t('discard')}
            </Button>
          </div>
        </div>
      ) : (
        <p className="message-meta">{t(message.status)}</p>
      )}
    </li>
  )
}
