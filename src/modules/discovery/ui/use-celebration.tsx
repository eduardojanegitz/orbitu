'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { SpoilerVeil, Tag } from '@/ui/content'
import { MatchCelebration } from '@/ui/match-celebration'
import { EpisodeArt } from './episode-art'

type Matched = {
  id: string
  title: string
  season: number | null
  episode: number | null
  image: string | null
  /** A pessoa pediu para esconder spoilers e não abriu este. */
  hidden: boolean
}
type CelebrationProps = { orbitId: string; other: string }

/**
 * Só se chama `celebrate` com a resposta do servidor em mãos (regra 17). Votos rápidos podem
 * render dois matches quase juntos: cada um tem a sua vez.
 */
export function useCelebration({ orbitId, other }: CelebrationProps) {
  const t = useTranslations('discover')
  const [queue, setQueue] = useState<Matched[]>([])
  const now = queue[0]
  const celebrate = (matched: Matched) => setQueue((waiting) => [...waiting, matched])
  const celebration = now && (
    <MatchCelebration
      key={now.id}
      wide
      art={now.hidden ? <SpoilerVeil label={t('hiddenImage')} /> : <EpisodeArt src={now.image} />}
      title={now.title}
      tag={<Tag>{t('tag', { season: now.season ?? 0, episode: now.episode ?? 0 })}</Tag>}
      action={t('match.action')}
      after={
        <Link className="py-2 font-medium" href={`/orbitas/${orbitId}/nossos/${now.id}`}>
          {t('match.plan')}
        </Link>
      }
      onClose={() => setQueue(([, ...rest]) => rest)}
    >
      <p className="max-w-[44ch] font-medium">{t('match.body', { name: other })}</p>
    </MatchCelebration>
  )
  return { celebrate, celebration }
}
