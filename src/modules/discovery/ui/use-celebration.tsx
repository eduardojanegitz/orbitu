'use client'

import { tagOf, type ItemForm } from '@/modules/catalog/present'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import type { AchievementKey } from '@/modules/planet/rules'
import { useMoments } from '@/modules/planet/ui/moments'
import { SpoilerVeil, Tag } from '@/ui/content'
import { MatchCelebration } from '@/ui/match-celebration'
import { EpisodeArt } from './episode-art'
import { buttonClass } from '@/ui/button'

type Matched = {
  id: string
  title: string
  form: ItemForm
  season: number | null
  episode: number | null
  image: string | null
  /** A pessoa pediu para esconder spoilers e não abriu este. */
  hidden: boolean
}
type CelebrationProps = { orbitId: string; other: string }

/**
 * Só se chama `celebrate` com a resposta do servidor em mãos (regra 17). Votos rápidos podem
 * render dois matches quase juntos: cada um tem a sua vez. As conquistas de quem votou esperam o
 * último match fechar.
 */
export function useCelebration({ orbitId, other }: CelebrationProps) {
  const t = useTranslations('discover')
  const [queue, setQueue] = useState<Matched[]>([])
  const showMoments = useMoments()
  const open = useRef(0)
  const held = useRef<AchievementKey[]>([])
  const now = queue[0]
  const settle = () => {
    if (open.current) return
    showMoments(held.current)
    held.current = []
  }
  const celebrate = (matched: Matched | null, earned: readonly AchievementKey[]) => {
    held.current.push(...earned)
    if (matched) {
      open.current++
      setQueue((waiting) => [...waiting, matched])
    }
    settle()
  }
  const celebration = now && (
    <MatchCelebration
      key={now.id}
      wide
      art={now.hidden ? <SpoilerVeil label={t('hiddenImage')} /> : <EpisodeArt src={now.image} />}
      title={now.title}
      tag={<Tag>{t('tag', tagOf(now))}</Tag>}
      action={t('match.action')}
      after={
        <Link className={buttonClass()} href={`/orbitas/${orbitId}/nossos/${now.id}`}>
          {t('match.plan')}
        </Link>
      }
      onClose={() => {
        open.current--
        setQueue(([, ...rest]) => rest)
        settle()
      }}
    >
      <p className="max-w-[44ch] font-medium">
        {t('match.body', { name: other, kind: tagOf(now).kind })}
      </p>
    </MatchCelebration>
  )
  return { celebrate, celebration }
}
