'use client'

import { canSpoil, tagOf, type ItemForm } from '@/modules/catalog/present'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { cx } from '@/ui/cx'
import { EpisodeArt } from './episode-art'
import { ForwardIcon } from '@/ui/icons'

export type RowItem = {
  id: string
  title: string
  titleLanguage: string | null
  form: ItemForm
  season: number | null
  episode: number | null
  image: string | null
}
type ItemRowProps = {
  item: RowItem
  hideSpoilers: boolean
  inactive?: boolean
  /** Dentro de uma seção com título próprio, um nível abaixo. */
  level?: 'h2' | 'h3'
  /** Para onde o título leva. */
  href?: string
  children?: ReactNode
}

/** Linha de um item em Talvez, Meus votos e Nossos matches. */
export function ItemRow({
  item,
  hideSpoilers,
  inactive,
  level: Title = 'h2',
  href,
  children,
}: ItemRowProps) {
  const t = useTranslations('discover')
  const [shown, setShown] = useState(false)
  return (
    <li className={cx('item-row', inactive && 'inactive')} tabIndex={-1}>
      <div className="thumb">
        {hideSpoilers && canSpoil(item.form) && !shown ? (
          <button
            type="button"
            aria-label={t('showImageOf', { title: item.title })}
            onClick={(event) => {
              // O botão some junto com o véu: o foco fica na linha.
              event.currentTarget.closest('li')!.focus()
              setShown(true)
            }}
          >
            {t('showImage')}
          </button>
        ) : (
          <EpisodeArt src={item.image} lazy />
        )}
      </div>
      <div className="min-w-0">
        <Title lang={item.titleLanguage ?? undefined}>
          {href ? (
            <Link className="item-link" href={href}>
              {item.title}
              <ForwardIcon />
            </Link>
          ) : (
            item.title
          )}
        </Title>
        <p className="text-(length:--text-sm) text-muted">{t('tag', tagOf(item))}</p>
      </div>
      {children && <div className="row-actions">{children}</div>}
    </li>
  )
}
