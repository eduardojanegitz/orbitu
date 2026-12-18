'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { callApi } from '@/ui/client-api'
import { useToast } from '@/ui/feedback'
import { FavoriteIcon } from '@/ui/icons'

type FavoriteButtonProps = { orbitId: string; itemId: string; title: string; initial: boolean }

/** Só de quem marca. A estrela muda depois que o servidor confirma. */
export function FavoriteButton({ orbitId, itemId, title, initial }: FavoriteButtonProps) {
  const t = useTranslations('discover.favorite')
  const toast = useToast()
  const [favorite, setFavorite] = useState(initial)
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    if (busy) return
    setBusy(true)
    const { code } = await callApi(`/orbits/${orbitId}/favorite`, { itemId, favorite: !favorite })
    setBusy(false)
    if (code) return toast(t('failed'))
    setFavorite(!favorite)
  }
  return (
    <button
      type="button"
      className="favorite"
      aria-pressed={favorite}
      aria-busy={busy || undefined}
      aria-label={t('label', { title })}
      onClick={toggle}
    >
      <FavoriteIcon />
    </button>
  )
}
