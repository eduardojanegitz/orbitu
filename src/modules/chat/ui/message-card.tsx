'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { EpisodeArt } from '@/modules/discovery/ui/episode-art'
import { PlanTime } from '@/modules/planning/ui/plan-time'
import { Status, Tag } from '@/ui/content'
import { cx } from '@/ui/cx'
import type { ChatMessage } from '../messages'

type MessageCardProps = {
  message: ChatMessage
  other: string
  /** Endereço da órbita. */
  orbit: string
  hideSpoilers: boolean
}

const STATE = { PENDING: 'pending', PLANNED: 'planned', COMPLETED: 'completed' } as const

/** Nasce no servidor. O de match não tem hora: ela diria quando alguém votou. */
export function MessageCard({ message, other, orbit, hideSpoilers }: MessageCardProps) {
  const t = useTranslations('chat')
  const ts = useTranslations('planning.states')
  const td = useTranslations('discover')
  const { kind, mine, plan } = message
  const item = message.item!
  const isMatch = kind === 'MATCH'
  const stale = item.active && plan && !plan.current && kind !== 'PLAN_CANCELLED'
  return (
    <div className={cx('chat-card', isMatch && 'match', !item.active && 'inactive')}>
      {isMatch && !hideSpoilers && (
        <div className="thumb">
          <EpisodeArt src={item.image} lazy />
        </div>
      )}
      <div className="grid justify-items-start gap-1">
        {isMatch ? (
          <Tag>{t('match')}</Tag>
        ) : (
          <p>{t(`cards.${kind as 'PLAN_SET'}`, { who: mine ? 'me' : 'other', name: other })}</p>
        )}
        <Link
          className="inline-flex min-h-12 items-center text-(length:--text-lg) font-bold"
          href={`${orbit}/nossos/${item.id}`}
          lang={item.titleLanguage ?? undefined}
        >
          {item.title}
        </Link>
        {isMatch && (
          <p className="text-(length:--text-sm)">
            {td('tag', { season: item.season ?? 0, episode: item.episode ?? 0 })}
          </p>
        )}
        {plan && (
          <p className={cx('font-bold', !plan.current && 'line-through')}>
            <PlanTime startsAt={new Date(plan.startsAt)} />
          </p>
        )}
        {!item.active ? (
          <Status state="inactive" label={ts('inactive')} />
        ) : (
          isMatch && <Status state={STATE[item.experience]} label={ts(item.experience)} />
        )}
        {stale && <p className="text-(length:--text-sm)">{t('stale')}</p>}
      </div>
    </div>
  )
}
