'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { SpoilerVeil } from '@/ui/content'
import { coverOf } from '@/ui/cover-names'
import { UniverseCover } from '@/ui/universe-cover'

/**
 * A imagem inteira, sem recorte, direto do TMDB e sem dizer de que página veio (ADR 0018). Item de
 * universo da órbita mostra a capa desenhada (ADR 0039).
 */
export function EpisodeArt({ src, lazy }: { src: string | null; lazy?: boolean }) {
  const t = useTranslations('discover')
  const [broken, setBroken] = useState(false)
  const cover = coverOf(src)
  if (cover) return <UniverseCover name={cover} className="size-full" />
  if (!src || broken) return <SpoilerVeil label={t('noImage')} />
  return (
    // O otimizador do Next copiaria a imagem para o nosso servidor e gastaria cota.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={780}
      height={439}
      referrerPolicy="no-referrer"
      loading={lazy ? 'lazy' : undefined}
      draggable={false}
      onError={() => setBroken(true)}
      className="size-full bg-companion object-contain"
    />
  )
}
