'use client'

import { canSpoil, tagOf } from '@/modules/catalog/present'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { Button } from '@/ui/button'
import { SpoilerVeil, Tag } from '@/ui/content'
import { languageName } from '@/ui/language'
import type { MatchDetail } from '../matches'
import { EpisodeArt } from './episode-art'

type EpisodeDetailProps = { match: MatchDetail; hideSpoilers: boolean; children?: ReactNode }

/** Um episódio por inteiro, com a mesma proteção contra spoilers do baralho. */
export function EpisodeDetail({ match, children, ...props }: EpisodeDetailProps) {
  const hideSpoilers = props.hideSpoilers && canSpoil(match.form)
  const t = useTranslations('discover')
  const [shown, setShown] = useState(false)
  const hidden = hideSpoilers && !shown
  const language = match.titleLanguage ?? (hidden ? null : match.overviewLanguage)
  return (
    <article className="card episode">
      <div className="card-art">
        {hidden ? <SpoilerVeil label={t('hiddenImage')} /> : <EpisodeArt src={match.image} />}
      </div>
      <div className="card-copy">
        <Tag>{t('tag', tagOf(match))}</Tag>
        <div className="-mr-2 flex items-center justify-between gap-2">
          <h1 className="text-(length:--text-title)" lang={match.titleLanguage ?? undefined}>
            {match.title}
          </h1>
          {children}
        </div>
        <p lang={hidden ? undefined : (match.overviewLanguage ?? undefined)}>
          {hidden ? t('hidden') : (match.overview ?? t('noOverview', { kind: tagOf(match).kind }))}
        </p>
        {language && (
          <p className="text-(length:--text-sm) text-muted">
            {t('original', { language: languageName(language) })}
          </p>
        )}
        {hideSpoilers && (
          <Button className="justify-self-start" onClick={() => setShown(!shown)}>
            {hidden ? t('show') : t('hide')}
          </Button>
        )}
      </div>
    </article>
  )
}
