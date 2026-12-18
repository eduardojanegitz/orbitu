'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { OwnVote } from '../own-votes'
import { EpisodeArt } from './episode-art'

type VoteRowProps = { vote: OwnVote; status?: ReactNode; children: ReactNode }

export function VoteRow({ vote, status, children }: VoteRowProps) {
  const t = useTranslations('discover')
  return (
    <li className="vote-row" tabIndex={-1}>
      <div className="thumb">
        <EpisodeArt src={vote.image} lazy />
      </div>
      <div className="min-w-0">
        <h2 lang={vote.titleLanguage ?? undefined}>{vote.title}</h2>
        <p className="text-(length:--text-sm) text-muted">
          {t('tag', { season: vote.season ?? 0, episode: vote.episode ?? 0 })}
        </p>
      </div>
      <div className="row-actions">
        {status}
        {children}
      </div>
    </li>
  )
}
